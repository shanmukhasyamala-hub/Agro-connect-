import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createInitialPlatformState } from './src/data/seedData';
import {
  buildEquipmentFromApprovedSubmission,
  calculateBookingCost,
} from './src/utils/agroLogic';
import type {
  BookingRecord,
  BookingStatus,
  EquipmentItem,
  OwnerOnboardingSubmission,
  PlatformState,
  UserProfile,
} from './src/types/agro';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const DATA_FILE = path.join(DATA_DIR, 'agro-connect-state.json');

function loadState(): PlatformState {
  const initial = createInitialPlatformState();
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PlatformState>;
      if (parsed && Array.isArray(parsed.equipment) && Array.isArray(parsed.bookings)) {
        return {
          ...initial,
          ...parsed,
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          serviceRequests: Array.isArray(parsed.serviceRequests) ? parsed.serviceRequests : [],
          wholesaleQuotes: Array.isArray(parsed.wholesaleQuotes) ? parsed.wholesaleQuotes : [],
          contactInquiries: Array.isArray(parsed.contactInquiries) ? parsed.contactInquiries : [],
        };
      }
    }
  } catch (err) {
    console.warn('Resetting Agro Connect state due to unreadable store:', err);
  }
  saveState(initial);
  return initial;
}

function saveState(state: PlatformState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist state file:', err);
  }
}

let state: PlatformState = loadState();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Full state bootstrap
  app.get('/api/state', (_req, res) => {
    res.json(state);
  });

  // Reset demo data if needed
  app.post('/api/reset', (_req, res) => {
    state = createInitialPlatformState();
    saveState(state);
    res.json(state);
  });

  // Create a booking request or online payment booking
  app.post('/api/bookings', (req, res) => {
    const body = req.body as Partial<BookingRecord>;
    const eq = state.equipment.find((e) => e.id === body.equipmentId);
    if (!eq) {
      return res.status(404).json({ error: 'Equipment not found' });
    }
    if (!body.farmerName?.trim() || !body.farmerPhone?.trim() || !body.agreedDamageTerms) {
      return res.status(400).json({ error: 'Missing required farmer details or agreement consent' });
    }

    const durationUnit = body.durationUnit ?? 'days';
    const quantity = Math.max(1, Number(body.quantity ?? 1));
    const fuelPolicy = body.fuelPolicy ?? 'excluded';
    const operatorPolicy = body.operatorPolicy ?? 'with_operator';
    const paymentMethod = body.paymentMethod ?? 'request_only';

    const breakdown = calculateBookingCost({
      hourlyRate: eq.hourlyRate ?? 450,
      dailyRate: eq.dailyRate ?? 1200,
      acreRate: eq.acreRate ?? 750,
      unit: durationUnit,
      quantity,
      fuelPolicy,
      estimatedFuelPerHour: eq.estimatedFuelPerHour,
      operatorPolicy,
      operatorHourlyRate: eq.operatorHourlyRate,
      operatorDailyRate: eq.operatorDailyRate,
    });

    const newBooking: BookingRecord = {
      id: `BK-2026-${Math.floor(105 + Math.random() * 890)}`,
      equipmentId: eq.id,
      equipmentTitle: eq.title,
      equipmentImage: eq.images[0] ?? '',
      ownerName: eq.ownerName,
      ownerVerified: eq.ownerVerified,
      farmerName: body.farmerName.trim(),
      farmerPhone: body.farmerPhone.trim(),
      village: body.village?.trim() || eq.village,
      mandal: body.mandal?.trim() || eq.mandal,
      startDate: body.startDate || '2026-12-26',
      endDate: body.endDate || '2026-12-26',
      durationUnit,
      quantity,
      fuelPolicy,
      operatorPolicy,
      paymentMethod,
      agreedDamageTerms: true,
      breakdown,
      ownerConfirmedRate: breakdown.unitRate,
      status: paymentMethod === 'request_only' ? 'pending_owner' : 'paid',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      notes: body.notes?.trim() || '',
    };

    state.bookings = [newBooking, ...state.bookings];
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        title: paymentMethod === 'request_only' ? 'Booking Request Sent' : 'Payment Received & Booked',
        message: `${eq.title} requested by ${newBooking.farmerName} (${newBooking.village}).`,
        timeLabel: 'Just now',
        read: false,
        targetView: 'equipment',
      },
      ...state.notifications,
    ];
    saveState(state);
    return res.status(201).json({ booking: newBooking, state });
  });

  // Update booking status or owner confirmed rate
  app.patch('/api/bookings/:id', (req, res) => {
    const { id } = req.params;
    const { status, ownerConfirmedRate } = req.body as {
      status?: BookingStatus;
      ownerConfirmedRate?: number;
    };

    const idx = state.bookings.findIndex((b) => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const existing = state.bookings[idx];
    const nextStatus = status ?? existing.status;
    let nextBreakdown = existing.breakdown;
    let nextRate = existing.ownerConfirmedRate;

    if (typeof ownerConfirmedRate === 'number' && ownerConfirmedRate > 0) {
      nextRate = ownerConfirmedRate;
      const baseAmount = ownerConfirmedRate * existing.quantity;
      const totalPayable = baseAmount + existing.breakdown.fuelCharge + existing.breakdown.operatorCharge;
      nextBreakdown = {
        ...existing.breakdown,
        unitRate: ownerConfirmedRate,
        baseAmount,
        totalPayable,
        ownerCommissionOnCompletion: Math.round(baseAmount * 0.05),
      };
    }

    state.bookings[idx] = {
      ...existing,
      status: nextStatus,
      ownerConfirmedRate: nextRate,
      breakdown: nextBreakdown,
    };

    // Increment equipment completed rentals if transitioning to completed
    if (existing.status !== 'completed' && nextStatus === 'completed') {
      state.equipment = state.equipment.map((eq) =>
        eq.id === existing.equipmentId
          ? { ...eq, completedRentals: eq.completedRentals + 1 }
          : eq
      );
    }

    saveState(state);
    return res.json({ booking: state.bookings[idx], state });
  });

  // Submit Tractor Owner 4-Step Onboarding
  app.post('/api/onboarding', (req, res) => {
    const payload = req.body as Omit<OwnerOnboardingSubmission, 'id' | 'submittedAt' | 'status'>;
    if (!payload.ownerName?.trim() || !payload.tractorMakeModel?.trim() || !payload.digitalSignature?.trim()) {
      return res.status(400).json({ error: 'Incomplete owner onboarding submission' });
    }

    const submission: OwnerOnboardingSubmission = {
      ...payload,
      id: `SUB-${Math.floor(410 + Math.random() * 580)}`,
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'pending',
    };

    state.ownerSubmissions = [submission, ...state.ownerSubmissions];
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        title: 'New Tractor Owner Verification',
        message: `${submission.ownerName} submitted ${submission.tractorMakeModel} (${submission.village}) for RC approval.`,
        timeLabel: 'Just now',
        read: false,
        targetView: 'admin',
      },
      ...state.notifications,
    ];
    saveState(state);
    return res.status(201).json({ submission, state });
  });

  // Admin approve or request changes on an owner onboarding submission
  app.patch('/api/admin/approvals/:id', (req, res) => {
    const { id } = req.params;
    const { decision, adminNote } = req.body as {
      decision: 'verified' | 'changes_requested';
      adminNote?: string;
    };

    const idx = state.ownerSubmissions.findIndex((s) => s.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const sub = state.ownerSubmissions[idx];
    let linkedEquipmentId = sub.linkedEquipmentId;

    if (decision === 'verified') {
      if (!linkedEquipmentId) {
        linkedEquipmentId = `eq-verified-${sub.id.toLowerCase()}`;
        const newEquipment = buildEquipmentFromApprovedSubmission(sub, linkedEquipmentId);
        state.equipment = [newEquipment, ...state.equipment];
      } else {
        state.equipment = state.equipment.map((eq) =>
          eq.id === linkedEquipmentId ? { ...eq, ownerVerified: true } : eq
        );
      }

      state.notifications = [
        {
          id: `not-${Date.now()}`,
          title: 'Verified Owner Badge Issued',
          message: `${sub.ownerName}'s ${sub.tractorMakeModel} is now live with a Verified Owner badge.`,
          timeLabel: 'Just now',
          read: false,
          targetView: 'home',
        },
        ...state.notifications,
      ];
    } else if (linkedEquipmentId) {
      state.equipment = state.equipment.map((eq) =>
        eq.id === linkedEquipmentId ? { ...eq, ownerVerified: false } : eq
      );
    }

    state.ownerSubmissions[idx] = {
      ...sub,
      status: decision,
      adminNote: adminNote?.trim() || '',
      linkedEquipmentId,
    };

    saveState(state);
    return res.json({ submission: state.ownerSubmissions[idx], state });
  });

  // Toggle verified status or availability directly on catalog equipment
  app.patch('/api/equipment/:id', (req, res) => {
    const { id } = req.params;
    const patch = req.body as Partial<EquipmentItem>;
    const idx = state.equipment.findIndex((e) => e.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Equipment not found' });
    }
    state.equipment[idx] = { ...state.equipment[idx], ...patch };
    saveState(state);
    return res.json({ equipment: state.equipment[idx], state });
  });

  // Register a new Farmer or Dealer account
  app.post('/api/register', (req, res) => {
    const body = req.body as Partial<UserProfile>;
    if (!body.name?.trim() || !body.phone?.trim() || !body.role) {
      return res.status(400).json({ error: 'Name, phone, and role are required' });
    }
    const user: UserProfile = {
      id: `usr-${Date.now()}`,
      name: body.name.trim(),
      role: body.role,
      phone: body.phone.trim(),
      village: body.village?.trim() || 'Chinnakodur',
      mandal: body.mandal?.trim() || 'Siddipet Mandal',
      district: body.district?.trim() || 'Siddipet',
      verified: body.role === 'farmer',
      rating: 5.0,
      completedCount: 0,
      crops: body.crops ?? [],
      dealershipName: body.dealershipName,
      gstNumber: body.gstNumber,
      brandsStocked: body.brandsStocked ?? [],
    };
    state.users = [user, ...state.users];
    saveState(state);
    return res.status(201).json({ user, state });
  });

  // Add crop category in Admin Catalog Management
  app.post('/api/admin/crops', (req, res) => {
    const { crop } = req.body as { crop?: string };
    const clean = crop?.trim();
    if (!clean) return res.status(400).json({ error: 'Crop name required' });
    if (!state.cropCategories.includes(clean)) {
      state.cropCategories = [...state.cropCategories, clean];
      saveState(state);
    }
    return res.json({ cropCategories: state.cropCategories, state });
  });

  // Mark notifications read
  app.post('/api/notifications/read', (_req, res) => {
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    saveState(state);
    res.json({ state });
  });

  // Place Agri-Input Store Order (Seeds, Fertilizers, Crop Protection, Organic)
  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: string;
      phone?: string;
      village?: string;
      mandal?: string;
      paymentMethod?: 'cod' | 'upi' | 'card';
      items?: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
      total?: number;
    };
    if (!body.customerName?.trim() || !body.phone?.trim() || !Array.isArray(body.items) || body.items.length === 0) {
      return res.status(400).json({ error: 'Customer details and at least one cart item are required' });
    }
    const order = {
      id: `ORD-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      customerName: body.customerName.trim(),
      phone: body.phone.trim(),
      village: body.village?.trim() || 'Chinnakodur',
      mandal: body.mandal?.trim() || 'Siddipet Mandal',
      paymentMethod: body.paymentMethod ?? 'cod',
      items: body.items,
      total: Number(body.total ?? 0),
      status: 'Confirmed — Preparing Dispatch' as const,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    state.orders = [order, ...state.orders];
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        title: `Order ${order.id} Confirmed`,
        message: `${order.items.length} agri-input item(s) scheduled for dispatch to ${order.village}.`,
        timeLabel: 'Just now',
        read: false,
        targetView: 'seeds',
      },
      ...state.notifications,
    ];
    saveState(state);
    return res.status(201).json({ order, state });
  });

  // Book Farmer Service (Soil Testing, Drone Spraying, Labor, Agronomy, Logistics)
  app.post('/api/service-requests', (req, res) => {
    const body = req.body as {
      serviceId?: string;
      serviceTitle?: string;
      farmerName?: string;
      phone?: string;
      village?: string;
      mandal?: string;
      acreage?: number;
      preferredDate?: string;
      notes?: string;
    };
    if (!body.serviceTitle?.trim() || !body.farmerName?.trim() || !body.phone?.trim()) {
      return res.status(400).json({ error: 'Service, farmer name, and phone are required' });
    }
    const reqRecord = {
      id: `SRV-2026-${Math.floor(200 + Math.random() * 799)}`,
      serviceId: body.serviceId || 'srv-custom',
      serviceTitle: body.serviceTitle.trim(),
      farmerName: body.farmerName.trim(),
      phone: body.phone.trim(),
      village: body.village?.trim() || 'Chinnakodur',
      mandal: body.mandal?.trim() || 'Siddipet Mandal',
      acreage: Math.max(1, Number(body.acreage ?? 1)),
      preferredDate: body.preferredDate || '2026-12-27',
      notes: body.notes?.trim() || '',
      status: 'Scheduled' as const,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    state.serviceRequests = [reqRecord, ...state.serviceRequests];
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        title: 'Farmer Service Booked',
        message: `${reqRecord.serviceTitle} scheduled for ${reqRecord.farmerName} (${reqRecord.village}).`,
        timeLabel: 'Just now',
        read: false,
        targetView: 'services',
      },
      ...state.notifications,
    ];
    saveState(state);
    return res.status(201).json({ serviceRequest: reqRecord, state });
  });

  // Submit Wholesale / B2B Quote Inquiry
  app.post('/api/wholesale-quotes', (req, res) => {
    const body = req.body as {
      organizationName?: string;
      orgType?: 'FPO / Cooperative' | 'Agri Input Shop' | 'Large Estate / Farm' | 'District Distributor';
      contactName?: string;
      phone?: string;
      gstNumber?: string;
      mandal?: string;
      categoryInterest?: string;
      estimatedOrderValue?: string;
      notes?: string;
    };
    if (!body.organizationName?.trim() || !body.contactName?.trim() || !body.phone?.trim()) {
      return res.status(400).json({ error: 'Organization name, contact name, and phone are required' });
    }
    const quote = {
      id: `B2B-2026-${Math.floor(100 + Math.random() * 899)}`,
      organizationName: body.organizationName.trim(),
      orgType: body.orgType ?? 'FPO / Cooperative',
      contactName: body.contactName.trim(),
      phone: body.phone.trim(),
      gstNumber: body.gstNumber?.trim().toUpperCase() || 'PENDING-GST',
      mandal: body.mandal?.trim() || 'Siddipet Mandal',
      categoryInterest: body.categoryInterest?.trim() || 'Mixed Seeds & Fertilizers',
      estimatedOrderValue: body.estimatedOrderValue?.trim() || '₹1.5 Lakh – ₹5 Lakh',
      notes: body.notes?.trim() || '',
      status: 'Under B2B Review' as const,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    state.wholesaleQuotes = [quote, ...state.wholesaleQuotes];
    saveState(state);
    return res.status(201).json({ quote, state });
  });

  // Submit Contact Us Inquiry
  app.post('/api/contact', (req, res) => {
    const body = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      mandal?: string;
      topic?: string;
      message?: string;
    };
    if (!body.name?.trim() || !body.message?.trim()) {
      return res.status(400).json({ error: 'Name and message are required' });
    }
    const inquiry = {
      id: `INQ-2026-${Math.floor(100 + Math.random() * 899)}`,
      name: body.name.trim(),
      phone: body.phone?.trim() || '',
      email: body.email?.trim() || '',
      mandal: body.mandal?.trim() || 'Siddipet Mandal',
      topic: body.topic?.trim() || 'General Support',
      message: body.message.trim(),
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    state.contactInquiries = [inquiry, ...state.contactInquiries];
    saveState(state);
    return res.status(201).json({ inquiry, state });
  });

  // Multi-method Authentication (Google, Phone OTP, Email/Password)
  app.post('/api/auth', (req, res) => {
    const body = req.body as {
      provider?: 'google' | 'phone' | 'email';
      name?: string;
      email?: string;
      phone?: string;
      intent?: UserProfile['intent'];
      role?: UserProfile['role'];
      mandal?: string;
    };
    const role = body.role ?? 'farmer';
    const user: UserProfile = {
      id: `usr-${Date.now()}`,
      name: body.name?.trim() || (body.email ? body.email.split('@')[0] : 'Local Farmer'),
      role,
      intent: body.intent,
      authProvider: body.provider ?? 'phone',
      email: body.email?.trim(),
      phone: body.phone?.trim() || '+91 98480 61234',
      village: 'Chinnakodur',
      mandal: body.mandal || 'Siddipet Mandal',
      district: 'Siddipet',
      verified: role !== 'owner',
      rating: 4.9,
      completedCount: 0,
    };
    state.users = [user, ...state.users];
    saveState(state);
    return res.status(201).json({ user, state });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Agro Connect server running on http://localhost:${PORT}`);
  });
}

startServer();
