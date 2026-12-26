import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { createInitialPlatformState } from '../data/seedData';
import { buildEquipmentFromApprovedSubmission, calculateBookingCost } from '../utils/agroLogic';
import { mergeSiteContent } from '../utils/adminEditLogic';
import type {
  AgriOrderRecord,
  AgriProduct,
  BookingRecord,
  BookingStatus,
  ContactInquiryRecord,
  EquipmentItem,
  OwnerOnboardingSubmission,
  PlatformState,
  SellerPartner,
  ServiceRequestRecord,
  SiteContent,
  UserProfile,
  WholesaleQuoteRecord,
} from '../types/agro';
import type { CreateBookingPayload } from '../components/BookingModal';

const STORAGE_KEY = 'agro_connect_app_data_v2';

export interface ToastNotice {
  id: number;
  message: string;
}

const VERTICAL_DEFAULT_IMAGES: Record<AgriProduct['vertical'], string> = {
  seeds: '/src/assets/images/agri_seeds_pack_1798127840222.jpg',
  fertilizers: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg',
  'crop-protection': '/src/assets/images/crop_protection_bottles_1798127841962.jpg',
  organic: '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg',
};

function mergeWithInitial(raw: Partial<PlatformState> | null | undefined): PlatformState {
  const initial = createInitialPlatformState();
  if (!raw || typeof raw !== 'object') return initial;
  return {
    ...initial,
    ...raw,
    equipment:
      Array.isArray(raw.equipment) && raw.equipment.length > 0 ? raw.equipment : initial.equipment,
    agriProducts:
      Array.isArray(raw.agriProducts) && raw.agriProducts.length > 0
        ? raw.agriProducts
        : initial.agriProducts,
    sellers:
      Array.isArray(raw.sellers) && raw.sellers.length > 0 ? raw.sellers : initial.sellers,
    bookings: Array.isArray(raw.bookings) ? raw.bookings : initial.bookings,
    ownerSubmissions: Array.isArray(raw.ownerSubmissions)
      ? raw.ownerSubmissions
      : initial.ownerSubmissions,
    users: Array.isArray(raw.users) && raw.users.length > 0 ? raw.users : initial.users,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : initial.notifications,
    cropCategories:
      Array.isArray(raw.cropCategories) && raw.cropCategories.length > 0
        ? raw.cropCategories
        : initial.cropCategories,
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    serviceRequests: Array.isArray(raw.serviceRequests) ? raw.serviceRequests : [],
    wholesaleQuotes: Array.isArray(raw.wholesaleQuotes) ? raw.wholesaleQuotes : [],
    contactInquiries: Array.isArray(raw.contactInquiries) ? raw.contactInquiries : [],
    siteContent: mergeSiteContent(initial.siteContent, raw.siteContent),
  };
}

function readLocalState(): PlatformState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlatformState>;
    return mergeWithInitial(parsed);
  } catch {
    return null;
  }
}

function writeLocalState(next: PlatformState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues safely
  }
}

export interface AppDataContextValue {
  state: PlatformState;
  toast: ToastNotice | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
  // Products CRUD
  createProduct: (payload: Partial<AgriProduct>) => Promise<AgriProduct>;
  updateProduct: (productId: string, patch: Partial<AgriProduct>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  // Equipment CRUD
  createEquipment: (payload: Partial<EquipmentItem>) => Promise<EquipmentItem>;
  updateEquipment: (equipmentId: string, patch: Partial<EquipmentItem>) => Promise<void>;
  deleteEquipment: (equipmentId: string) => Promise<void>;
  // Sellers CRUD
  createSeller: (payload: Partial<SellerPartner>) => Promise<SellerPartner>;
  updateSeller: (sellerId: string, patch: Partial<SellerPartner>) => Promise<void>;
  deleteSeller: (sellerId: string) => Promise<void>;
  // Inline Site Sections (Hero, Banner, Page Headers)
  updateSiteContent: (patch: Partial<SiteContent>) => Promise<void>;
  // Owner Approvals & Crops
  approveSubmission: (
    submissionId: string,
    decision: 'verified' | 'changes_requested' | 'rejected',
    adminNote?: string
  ) => Promise<void>;
  addCropCategory: (crop: string) => Promise<void>;
  // Bookings & Marketplace Workflows
  createBooking: (payload: CreateBookingPayload) => Promise<BookingRecord>;
  updateBooking: (
    bookingId: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => Promise<void>;
  submitOnboarding: (
    payload: Omit<OwnerOnboardingSubmission, 'id' | 'submittedAt' | 'status'>
  ) => Promise<OwnerOnboardingSubmission>;
  registerUser: (payload: Partial<UserProfile>) => Promise<UserProfile>;
  placeOrder: (payload: {
    customerName: string;
    phone: string;
    village: string;
    mandal: string;
    paymentMethod: 'cod' | 'upi' | 'card';
    items: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
    total: number;
  }) => Promise<AgriOrderRecord>;
  bookService: (payload: {
    serviceId: string;
    serviceTitle: string;
    farmerName: string;
    phone: string;
    village: string;
    mandal: string;
    acreage: number;
    preferredDate: string;
    notes: string;
  }) => Promise<ServiceRequestRecord>;
  submitWholesaleQuote: (payload: {
    organizationName: string;
    orgType: WholesaleQuoteRecord['orgType'];
    contactName: string;
    phone: string;
    gstNumber: string;
    mandal: string;
    categoryInterest: string;
    estimatedOrderValue: string;
    notes: string;
  }) => Promise<WholesaleQuoteRecord>;
  submitContact: (payload: {
    name: string;
    phone: string;
    email: string;
    mandal: string;
    topic: string;
    message: string;
  }) => Promise<ContactInquiryRecord>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlatformState>(
    () => readLocalState() ?? createInitialPlatformState()
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hasLocalEditsRef = useRef<boolean>(readLocalState() !== null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  // Best-effort Firestore sync that never throws if rules deny writes
  const syncSnapshotToFirestore = useCallback((next: PlatformState) => {
    if (!db) return;
    void setDoc(
      doc(db, 'platform_catalog', 'state'),
      {
        agriProducts: next.agriProducts,
        equipment: next.equipment,
        sellers: next.sellers,
        ownerSubmissions: next.ownerSubmissions,
        bookings: next.bookings,
        cropCategories: next.cropCategories,
        siteContent: next.siteContent,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    ).catch(() => {
      // Firestore rules may reject client writes during testing; localStorage + React Context already hold live truth.
    });
  }, []);

  const commitState = useCallback(
    (updater: (prev: PlatformState) => PlatformState): PlatformState => {
      let updatedSnapshot = state;
      setState((prev) => {
        const next = updater(prev);
        updatedSnapshot = next;
        hasLocalEditsRef.current = true;
        writeLocalState(next);
        syncSnapshotToFirestore(next);
        return next;
      });
      return updatedSnapshot;
    },
    [state, syncSnapshotToFirestore]
  );

  // Hydrate on mount: prefer existing local edits, else try Express /api/state and Firestore safely
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (hasLocalEditsRef.current) return;

      // Try Firestore catalog first if readable
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'platform_catalog', 'state'));
          if (active && snap.exists() && !hasLocalEditsRef.current) {
            const fsData = snap.data() as Partial<PlatformState>;
            const merged = mergeWithInitial(fsData);
            setState(merged);
            writeLocalState(merged);
            return;
          }
        } catch {
          // Ignore Firestore permission errors cleanly
        }
      }

      // Fallback to Express backend state
      try {
        const res = await fetch('/api/state');
        if (active && res.ok && !hasLocalEditsRef.current) {
          const serverData = (await res.json()) as Partial<PlatformState>;
          const merged = mergeWithInitial(serverData);
          setState(merged);
        }
      } catch {
        // Keep seeded initial state
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  // --- PRODUCTS CRUD ---
  const createProduct = useCallback(
    async (payload: Partial<AgriProduct>): Promise<AgriProduct> => {
      const vertical: AgriProduct['vertical'] = payload.vertical || 'seeds';
      const price = Math.max(1, Number(payload.price ?? 450));
      const mrp = Math.max(price, Number(payload.mrp ?? Math.round(price * 1.12)));
      const newProduct: AgriProduct = {
        id: payload.id || `prd-${Date.now()}`,
        vertical,
        name: payload.name?.trim() || 'New Agricultural Input',
        brand: payload.brand?.trim() || 'Agro Connect Certified',
        subCategory: payload.subCategory?.trim() || 'Certified',
        crops:
          payload.crops && payload.crops.length > 0 ? payload.crops : ['Paddy', 'Cotton'],
        price,
        mrp,
        packSize: payload.packSize?.trim() || '5 kg Pack',
        unitLabel: payload.unitLabel?.trim() || 'per pack',
        moqBulk: Math.max(5, Number(payload.moqBulk ?? 10)),
        bulkPrice: Math.max(1, Number(payload.bulkPrice ?? Math.round(price * 0.9))),
        verifiedBrand: payload.verifiedBrand !== false,
        rating: Number(payload.rating ?? 4.8),
        reviewCount: Number(payload.reviewCount ?? 1),
        inStock: payload.inStock !== false,
        image: payload.image?.trim() || VERTICAL_DEFAULT_IMAGES[vertical],
        summary:
          payload.summary?.trim() ||
          'Batch-verified agricultural input supplied through Agro Connect authorized depots.',
        sellerId: payload.sellerId,
        sellerName: payload.sellerName?.trim() || undefined,
        sellerVillage: payload.sellerVillage?.trim() || undefined,
        sellerMandal: payload.sellerMandal?.trim() || undefined,
        sellerVerified: payload.sellerVerified,
        seedType: payload.seedType,
        germinationRate: payload.germinationRate,
        fertilizerType: payload.fertilizerType,
        applicationRate: payload.applicationRate,
        soilSuitability: payload.soilSuitability,
        targetPest: payload.targetPest,
        safetyDosage: payload.safetyDosage,
        organicCertification: payload.organicCertification,
      };

      commitState((prev) => ({
        ...prev,
        agriProducts: [newProduct, ...prev.agriProducts],
      }));

      void fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct),
      }).catch(() => undefined);

      showToast('Updated live on website');
      return newProduct;
    },
    [commitState, showToast]
  );

  const updateProduct = useCallback(
    async (productId: string, patch: Partial<AgriProduct>): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        agriProducts: prev.agriProducts.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
      }));

      void fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => undefined);

      showToast('Updated live on website');
    },
    [commitState, showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        agriProducts: prev.agriProducts.filter((p) => p.id !== productId),
      }));

      void fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      }).catch(() => undefined);

      showToast('Product removed from live catalog');
    },
    [commitState, showToast]
  );

  // --- EQUIPMENT CRUD ---
  const createEquipment = useCallback(
    async (payload: Partial<EquipmentItem>): Promise<EquipmentItem> => {
      const mode = payload.mode === 'buy' ? 'buy' : 'rent';
      const newEq: EquipmentItem = {
        id: payload.id || `eq-adm-${Date.now()}`,
        title: payload.title?.trim() || 'New Tractor Listing',
        brand: payload.brand?.trim() || 'Mahindra',
        model: payload.model?.trim() || payload.title?.trim() || 'Utility Model',
        horsepower: Math.max(15, Number(payload.horsepower ?? 47)),
        year: Number(payload.year ?? 2025),
        mode,
        category: payload.category || 'Utility Tractors',
        condition: mode === 'buy' ? payload.condition || 'New' : undefined,
        hourlyRate: mode === 'rent' ? Math.max(100, Number(payload.hourlyRate ?? 480)) : undefined,
        dailyRate: mode === 'rent' ? Math.max(300, Number(payload.dailyRate ?? 1350)) : undefined,
        acreRate: mode === 'rent' ? Math.max(200, Number(payload.acreRate ?? 750)) : undefined,
        salePrice: mode === 'buy' ? Math.max(10000, Number(payload.salePrice ?? 680000)) : undefined,
        operatorDailyRate: mode === 'rent' ? Number(payload.operatorDailyRate ?? 550) : 0,
        operatorHourlyRate: mode === 'rent' ? Number(payload.operatorHourlyRate ?? 80) : 0,
        fuelIncludedDefault: Boolean(payload.fuelIncludedDefault),
        estimatedFuelPerHour: mode === 'rent' ? 220 : 0,
        ownerId: `adm-own-${Date.now()}`,
        ownerName: payload.ownerName?.trim() || 'Agro Connect Verified Partner',
        ownerPhone: payload.ownerPhone?.trim() || '+91 98480 12000',
        ownerType: mode === 'buy' ? 'dealer' : 'owner',
        ownerVerified: payload.ownerVerified !== false,
        rating: 4.9,
        completedRentals: 0,
        village: payload.village?.trim() || 'Chinnakodur',
        mandal: payload.mandal?.trim() || 'Siddipet Mandal',
        district: payload.district?.trim() || 'Siddipet',
        distanceKm: Number(payload.distanceKm ?? 3.2),
        deliveryAvailable: true,
        availability: payload.availability || (mode === 'buy' ? 'For Sale' : 'Available Today'),
        availableDates: mode === 'buy' ? ['Ready for Delivery'] : ['Today', 'Tomorrow'],
        crops:
          payload.crops && payload.crops.length > 0 ? payload.crops : ['Paddy', 'Cotton', 'Maize'],
        implements:
          payload.implements && payload.implements.length > 0
            ? payload.implements
            : ['Rotavator (6 ft)', '9-Tyne Cultivator'],
        useTags: mode === 'buy' ? ['Dealer Verified', 'Ready Stock'] : ['Admin Verified', 'Ready'],
        images:
          payload.images && payload.images.length > 0
            ? payload.images
            : ['/src/assets/images/mahindra_red_tractor_1798126544845.jpg'],
        description:
          payload.description?.trim() ||
          'Verified agricultural machinery listed via Agro Connect Operations.',
        registrationNo:
          payload.registrationNo?.trim() || `TS-36-AC-${Math.floor(1000 + Math.random() * 8999)}`,
        mapCoords: { x: 44, y: 46 },
        geoCoords: payload.geoCoords || {
          lat: 18.108 + (Math.random() - 0.5) * 0.05,
          lng: 78.855 + (Math.random() - 0.5) * 0.05,
        },
        featured: true,
      };

      commitState((prev) => ({
        ...prev,
        equipment: [newEq, ...prev.equipment],
      }));

      void fetch('/api/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEq),
      }).catch(() => undefined);

      showToast('Updated live on website');
      return newEq;
    },
    [commitState, showToast]
  );

  const updateEquipment = useCallback(
    async (equipmentId: string, patch: Partial<EquipmentItem>): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        equipment: prev.equipment.map((eq) => (eq.id === equipmentId ? { ...eq, ...patch } : eq)),
      }));

      void fetch(`/api/equipment/${encodeURIComponent(equipmentId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => undefined);

      showToast('Updated live on website');
    },
    [commitState, showToast]
  );

  const deleteEquipment = useCallback(
    async (equipmentId: string): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        equipment: prev.equipment.filter((eq) => eq.id !== equipmentId),
      }));

      void fetch(`/api/equipment/${encodeURIComponent(equipmentId)}`, {
        method: 'DELETE',
      }).catch(() => undefined);

      showToast('Equipment listing removed');
    },
    [commitState, showToast]
  );

  // --- SELLERS & VERIFIED PARTNERS CRUD ---
  const createSeller = useCallback(
    async (payload: Partial<SellerPartner>): Promise<SellerPartner> => {
      const newSeller: SellerPartner = {
        id: payload.id || `sel-${Date.now()}`,
        name: payload.name?.trim() || 'New Verified Partner',
        businessType: payload.businessType || 'Authorized Dealer',
        village: payload.village?.trim() || 'Chinnakodur',
        mandal: payload.mandal?.trim() || 'Siddipet Mandal',
        district: payload.district?.trim() || 'Siddipet',
        phone: payload.phone?.trim() || '+91 98480 12000',
        gstNumber: payload.gstNumber?.trim() || '',
        verified: payload.verified !== false,
        status: payload.status || 'approved',
        verticals:
          payload.verticals && payload.verticals.length > 0 ? payload.verticals : ['seeds'],
        photo: payload.photo?.trim() || VERTICAL_DEFAULT_IMAGES.seeds,
        rating: Number(payload.rating ?? 4.8),
        description:
          payload.description?.trim() ||
          'Verified local agricultural partner supplying genuine inputs & equipment.',
      };

      commitState((prev) => ({
        ...prev,
        sellers: [newSeller, ...prev.sellers],
      }));

      void fetch('/api/sellers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSeller),
      }).catch(() => undefined);

      showToast('Seller partner added and updated live');
      return newSeller;
    },
    [commitState, showToast]
  );

  const updateSeller = useCallback(
    async (sellerId: string, patch: Partial<SellerPartner>): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        sellers: prev.sellers.map((s) => (s.id === sellerId ? { ...s, ...patch } : s)),
      }));

      void fetch(`/api/sellers/${encodeURIComponent(sellerId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => undefined);

      if (patch.status === 'approved' && patch.verified) {
        showToast('Seller approved & Verified Partner badge issued');
      } else if (patch.status === 'rejected') {
        showToast('Seller status updated to Rejected');
      } else {
        showToast('Changes saved and updated live');
      }
    },
    [commitState, showToast]
  );

  const deleteSeller = useCallback(
    async (sellerId: string): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        sellers: prev.sellers.filter((s) => s.id !== sellerId),
      }));

      void fetch(`/api/sellers/${encodeURIComponent(sellerId)}`, {
        method: 'DELETE',
      }).catch(() => undefined);

      showToast('Seller partner removed');
    },
    [commitState, showToast]
  );

  // --- LIVE SITE SECTIONS (HERO, BANNER, VERTICAL HEADERS) ---
  const updateSiteContent = useCallback(
    async (patch: Partial<SiteContent>): Promise<void> => {
      commitState((prev) => ({
        ...prev,
        siteContent: mergeSiteContent(prev.siteContent, patch),
      }));

      void fetch('/api/site-content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => undefined);

      showToast('Updated live on website');
    },
    [commitState, showToast]
  );

  // --- OWNER APPROVALS ---
  const approveSubmission = useCallback(
    async (
      submissionId: string,
      decision: 'verified' | 'changes_requested' | 'rejected',
      adminNote?: string
    ): Promise<void> => {
      commitState((prev) => {
        const sub = prev.ownerSubmissions.find((s) => s.id === submissionId);
        if (!sub) return prev;
        let linkedEquipmentId = sub.linkedEquipmentId;
        let nextEquipment = prev.equipment;

        if (decision === 'verified') {
          if (!linkedEquipmentId) {
            linkedEquipmentId = `eq-verified-${sub.id.toLowerCase()}`;
            const newEq = buildEquipmentFromApprovedSubmission(sub, linkedEquipmentId);
            nextEquipment = [newEq, ...prev.equipment];
          } else {
            nextEquipment = prev.equipment.map((eq) =>
              eq.id === linkedEquipmentId ? { ...eq, ownerVerified: true } : eq
            );
          }
        } else if (linkedEquipmentId) {
          nextEquipment = prev.equipment.map((eq) =>
            eq.id === linkedEquipmentId ? { ...eq, ownerVerified: false } : eq
          );
        }

        return {
          ...prev,
          equipment: nextEquipment,
          ownerSubmissions: prev.ownerSubmissions.map((s) =>
            s.id === submissionId
              ? { ...s, status: decision, adminNote: adminNote?.trim() || '', linkedEquipmentId }
              : s
          ),
        };
      });

      void fetch(`/api/admin/approvals/${encodeURIComponent(submissionId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, adminNote }),
      }).catch(() => undefined);

      showToast(
        decision === 'verified'
          ? 'Owner approved & Verified Badge issued live'
          : 'Owner application status updated'
      );
    },
    [commitState, showToast]
  );

  const addCropCategory = useCallback(
    async (crop: string): Promise<void> => {
      const clean = crop.trim();
      if (!clean) return;
      commitState((prev) => ({
        ...prev,
        cropCategories: prev.cropCategories.includes(clean)
          ? prev.cropCategories
          : [...prev.cropCategories, clean],
      }));
      void fetch('/api/admin/crops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop: clean }),
      }).catch(() => undefined);
      showToast(`Added crop category "${clean}"`);
    },
    [commitState, showToast]
  );

  // --- BOOKINGS ---
  const createBooking = useCallback(
    async (payload: CreateBookingPayload): Promise<BookingRecord> => {
      const eq = state.equipment.find((e) => e.id === payload.equipmentId);
      const breakdown = calculateBookingCost({
        hourlyRate: eq?.hourlyRate ?? 450,
        dailyRate: eq?.dailyRate ?? 1200,
        acreRate: eq?.acreRate ?? 750,
        unit: payload.durationUnit,
        quantity: Math.max(1, payload.quantity),
        fuelPolicy: payload.fuelPolicy,
        estimatedFuelPerHour: eq?.estimatedFuelPerHour ?? 220,
        operatorPolicy: payload.operatorPolicy,
        operatorHourlyRate: eq?.operatorHourlyRate ?? 80,
        operatorDailyRate: eq?.operatorDailyRate ?? 550,
      });

      const newBooking: BookingRecord = {
        id: `BK-2026-${Math.floor(105 + Math.random() * 890)}`,
        equipmentId: payload.equipmentId,
        equipmentTitle: eq?.title || 'Tractor Booking',
        equipmentImage: eq?.images[0] || '',
        ownerName: eq?.ownerName || 'Verified Owner',
        ownerVerified: eq?.ownerVerified ?? true,
        farmerName: payload.farmerName.trim(),
        farmerPhone: payload.farmerPhone.trim(),
        village: payload.village.trim() || eq?.village || 'Chinnakodur',
        mandal: payload.mandal.trim() || eq?.mandal || 'Siddipet Mandal',
        startDate: payload.startDate,
        endDate: payload.endDate,
        durationUnit: payload.durationUnit,
        quantity: Math.max(1, payload.quantity),
        fuelPolicy: payload.fuelPolicy,
        operatorPolicy: payload.operatorPolicy,
        paymentMethod: payload.paymentMethod,
        agreedDamageTerms: true,
        breakdown,
        ownerConfirmedRate: breakdown.unitRate,
        status: payload.paymentMethod === 'request_only' ? 'pending_owner' : 'paid',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        notes: payload.notes?.trim() || '',
      };

      commitState((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
      }));

      void fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);

      showToast('Booking request submitted');
      return newBooking;
    },
    [commitState, showToast, state.equipment]
  );

  const updateBooking = useCallback(
    async (
      bookingId: string,
      patch: { status?: BookingStatus; ownerConfirmedRate?: number }
    ): Promise<void> => {
      commitState((prev) => {
        const target = prev.bookings.find((b) => b.id === bookingId);
        if (!target) return prev;
        const nextStatus = patch.status ?? target.status;
        let nextBreakdown = target.breakdown;
        let nextRate = target.ownerConfirmedRate;

        if (typeof patch.ownerConfirmedRate === 'number' && patch.ownerConfirmedRate > 0) {
          nextRate = patch.ownerConfirmedRate;
          const baseAmount = patch.ownerConfirmedRate * target.quantity;
          const totalPayable =
            baseAmount + target.breakdown.fuelCharge + target.breakdown.operatorCharge;
          nextBreakdown = {
            ...target.breakdown,
            unitRate: patch.ownerConfirmedRate,
            baseAmount,
            totalPayable,
            ownerCommissionOnCompletion: Math.round(baseAmount * 0.05),
          };
        }

        const nextEquipment =
          target.status !== 'completed' && nextStatus === 'completed'
            ? prev.equipment.map((eq) =>
                eq.id === target.equipmentId
                  ? { ...eq, completedRentals: eq.completedRentals + 1 }
                  : eq
              )
            : prev.equipment;

        return {
          ...prev,
          equipment: nextEquipment,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId
              ? { ...b, status: nextStatus, ownerConfirmedRate: nextRate, breakdown: nextBreakdown }
              : b
          ),
        };
      });

      void fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => undefined);

      showToast('Booking updated live');
    },
    [commitState, showToast]
  );

  const submitOnboarding = useCallback(
    async (
      payload: Omit<OwnerOnboardingSubmission, 'id' | 'submittedAt' | 'status'>
    ): Promise<OwnerOnboardingSubmission> => {
      const submission: OwnerOnboardingSubmission = {
        ...payload,
        id: `SUB-${Math.floor(410 + Math.random() * 580)}`,
        submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: 'pending',
      };
      commitState((prev) => ({
        ...prev,
        ownerSubmissions: [submission, ...prev.ownerSubmissions],
      }));
      void fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast('Owner onboarding submitted for Admin verification');
      return submission;
    },
    [commitState, showToast]
  );

  const registerUser = useCallback(
    async (payload: Partial<UserProfile>): Promise<UserProfile> => {
      const user: UserProfile = {
        id: `usr-${Date.now()}`,
        name: payload.name?.trim() || 'Agro Connect Member',
        role: payload.role || 'farmer',
        phone: payload.phone?.trim() || '+91 98480 00000',
        village: payload.village?.trim() || 'Chinnakodur',
        mandal: payload.mandal?.trim() || 'Siddipet Mandal',
        district: payload.district?.trim() || 'Siddipet',
        verified: payload.role === 'farmer',
        rating: 5.0,
        completedCount: 0,
        crops: payload.crops ?? [],
        dealershipName: payload.dealershipName,
        gstNumber: payload.gstNumber,
        brandsStocked: payload.brandsStocked ?? [],
      };
      commitState((prev) => ({
        ...prev,
        users: [user, ...prev.users],
      }));
      void fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast('Registration received');
      return user;
    },
    [commitState, showToast]
  );

  const placeOrder = useCallback(
    async (payload: {
      customerName: string;
      phone: string;
      village: string;
      mandal: string;
      paymentMethod: 'cod' | 'upi' | 'card';
      items: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
      total: number;
    }): Promise<AgriOrderRecord> => {
      const order: AgriOrderRecord = {
        id: `ORD-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        customerName: payload.customerName.trim(),
        phone: payload.phone.trim(),
        village: payload.village.trim() || 'Chinnakodur',
        mandal: payload.mandal.trim() || 'Siddipet Mandal',
        paymentMethod: payload.paymentMethod,
        items: payload.items,
        total: payload.total,
        status: 'Confirmed — Preparing Dispatch',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      commitState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
      }));
      void fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast(`Order ${order.id} confirmed`);
      return order;
    },
    [commitState, showToast]
  );

  const bookService = useCallback(
    async (payload: {
      serviceId: string;
      serviceTitle: string;
      farmerName: string;
      phone: string;
      village: string;
      mandal: string;
      acreage: number;
      preferredDate: string;
      notes: string;
    }): Promise<ServiceRequestRecord> => {
      const record: ServiceRequestRecord = {
        id: `SRV-2026-${Math.floor(200 + Math.random() * 799)}`,
        serviceId: payload.serviceId,
        serviceTitle: payload.serviceTitle,
        farmerName: payload.farmerName.trim(),
        phone: payload.phone.trim(),
        village: payload.village.trim() || 'Chinnakodur',
        mandal: payload.mandal.trim() || 'Siddipet Mandal',
        acreage: Math.max(1, payload.acreage),
        preferredDate: payload.preferredDate,
        notes: payload.notes.trim(),
        status: 'Scheduled',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      commitState((prev) => ({
        ...prev,
        serviceRequests: [record, ...prev.serviceRequests],
      }));
      void fetch('/api/service-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast(`Service ${record.id} scheduled`);
      return record;
    },
    [commitState, showToast]
  );

  const submitWholesaleQuote = useCallback(
    async (payload: {
      organizationName: string;
      orgType: WholesaleQuoteRecord['orgType'];
      contactName: string;
      phone: string;
      gstNumber: string;
      mandal: string;
      categoryInterest: string;
      estimatedOrderValue: string;
      notes: string;
    }): Promise<WholesaleQuoteRecord> => {
      const quote: WholesaleQuoteRecord = {
        id: `B2B-2026-${Math.floor(100 + Math.random() * 899)}`,
        organizationName: payload.organizationName.trim(),
        orgType: payload.orgType,
        contactName: payload.contactName.trim(),
        phone: payload.phone.trim(),
        gstNumber: payload.gstNumber.trim().toUpperCase() || 'PENDING-GST',
        mandal: payload.mandal.trim() || 'Siddipet Mandal',
        categoryInterest: payload.categoryInterest.trim(),
        estimatedOrderValue: payload.estimatedOrderValue.trim(),
        notes: payload.notes.trim(),
        status: 'Under B2B Review',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      commitState((prev) => ({
        ...prev,
        wholesaleQuotes: [quote, ...prev.wholesaleQuotes],
      }));
      void fetch('/api/wholesale-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast('Wholesale quote submitted');
      return quote;
    },
    [commitState, showToast]
  );

  const submitContact = useCallback(
    async (payload: {
      name: string;
      phone: string;
      email: string;
      mandal: string;
      topic: string;
      message: string;
    }): Promise<ContactInquiryRecord> => {
      const inquiry: ContactInquiryRecord = {
        id: `INQ-2026-${Math.floor(100 + Math.random() * 899)}`,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        mandal: payload.mandal.trim() || 'Siddipet Mandal',
        topic: payload.topic.trim(),
        message: payload.message.trim(),
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      commitState((prev) => ({
        ...prev,
        contactInquiries: [inquiry, ...prev.contactInquiries],
      }));
      void fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => undefined);
      showToast('Message received by Agro Connect Desk');
      return inquiry;
    },
    [commitState, showToast]
  );

  return (
    <AppDataContext.Provider
      value={{
        state,
        toast,
        showToast,
        dismissToast,
        createProduct,
        updateProduct,
        deleteProduct,
        createEquipment,
        updateEquipment,
        deleteEquipment,
        createSeller,
        updateSeller,
        deleteSeller,
        updateSiteContent,
        approveSubmission,
        addCropCategory,
        createBooking,
        updateBooking,
        submitOnboarding,
        registerUser,
        placeOrder,
        bookService,
        submitWholesaleQuote,
        submitContact,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside an AppDataProvider');
  }
  return ctx;
}
