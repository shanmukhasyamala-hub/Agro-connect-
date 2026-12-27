import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { createInitialPlatformState } from '../data/seedData';
import { buildEquipmentFromApprovedSubmission, calculateBookingCost } from '../utils/agroLogic';
import { mergeSiteContent } from '../utils/adminEditLogic';
import {
  buildEquipmentFromWholesaleOffer,
  buildProductFromWholesaleOffer,
  formatFirebaseWriteError,
  mapWholesaleCategoryToVertical,
  mergeCollectionWithSeeds,
  stripUndefinedDeep,
} from '../utils/firestoreSync';
import { isDataUrl } from '../utils/firebaseMedia';
import type {
  AgriOrderRecord,
  AgriProduct,
  BookingRecord,
  BookingStatus,
  ContactInquiryRecord,
  EquipmentItem,
  FarmerServiceItem,
  OwnerOnboardingSubmission,
  PlatformState,
  SellerPartner,
  ServiceRequestRecord,
  SiteContent,
  UserProfile,
  WholesaleOfferCategory,
  WholesaleOfferRecord,
  WholesaleQuoteRecord,
} from '../types/agro';
import type { CreateBookingPayload } from '../components/BookingModal';

export interface ToastNotice {
  id: number;
  message: string;
  variant: 'success' | 'error';
}

const VERTICAL_DEFAULT_IMAGES: Record<AgriProduct['vertical'], string> = {
  seeds: '/src/assets/images/agri_seeds_pack_1798127840222.jpg',
  fertilizers: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg',
  'crop-protection': '/src/assets/images/crop_protection_bottles_1798127841962.jpg',
  organic: '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg',
};

const DEFAULT_SERVICE_IMAGE = '/src/assets/images/farmer_drone_soil_service_1798127843955.jpg';

export interface SubmitWholesaleOfferPayload {
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  village: string;
  mandal: string;
  category: WholesaleOfferCategory;
  productName: string;
  availableBulkQty: string;
  wholesalePrice: number;
  unitLabel: string;
  moq: string;
  photoUrl: string;
  notes: string;
}

export interface AppDataContextValue {
  state: PlatformState;
  toast: ToastNotice | null;
  showToast: (message: string, variant?: 'success' | 'error') => void;
  dismissToast: () => void;
  // Products CRUD
  createProduct: (payload: Partial<AgriProduct>) => Promise<AgriProduct>;
  updateProduct: (productId: string, patch: Partial<AgriProduct>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  // Equipment CRUD
  createEquipment: (payload: Partial<EquipmentItem>) => Promise<EquipmentItem>;
  updateEquipment: (equipmentId: string, patch: Partial<EquipmentItem>) => Promise<void>;
  deleteEquipment: (equipmentId: string) => Promise<void>;
  // Farmer Services CRUD
  createService: (payload: Partial<FarmerServiceItem>) => Promise<FarmerServiceItem>;
  updateService: (serviceId: string, patch: Partial<FarmerServiceItem>) => Promise<void>;
  deleteService: (serviceId: string) => Promise<void>;
  // Sellers CRUD
  createSeller: (payload: Partial<SellerPartner>) => Promise<SellerPartner>;
  updateSeller: (sellerId: string, patch: Partial<SellerPartner>) => Promise<void>;
  deleteSeller: (sellerId: string) => Promise<void>;
  // Inline Site Sections (Hero, Banner, Page Headers, Contact, About, Wholesale)
  updateSiteContent: (patch: Partial<SiteContent>) => Promise<void>;
  // Wholesale Supply Offers (Sell to Agro Connect)
  submitWholesaleOffer: (payload: SubmitWholesaleOfferPayload) => Promise<WholesaleOfferRecord>;
  reviewWholesaleOffer: (
    offerId: string,
    decision: 'approved' | 'rejected',
    retailPrice?: number
  ) => Promise<void>;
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

function sortByNewest<T extends { createdAt?: string; submittedAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ka = a.createdAt || a.submittedAt || '';
    const kb = b.createdAt || b.submittedAt || '';
    return kb.localeCompare(ka);
  });
}

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const seedState = useMemo(() => createInitialPlatformState(), []);

  // Remote Firestore live snapshots (single cloud source of truth across all devices)
  const [remoteProducts, setRemoteProducts] = useState<AgriProduct[]>([]);
  const [remoteEquipment, setRemoteEquipment] = useState<EquipmentItem[]>([]);
  const [remoteServices, setRemoteServices] = useState<FarmerServiceItem[]>([]);
  const [remoteSellers, setRemoteSellers] = useState<SellerPartner[]>([]);
  const [remoteBookings, setRemoteBookings] = useState<BookingRecord[]>([]);
  const [remoteSubmissions, setRemoteSubmissions] = useState<OwnerOnboardingSubmission[]>([]);
  const [remoteOrders, setRemoteOrders] = useState<AgriOrderRecord[]>([]);
  const [remoteServiceRequests, setRemoteServiceRequests] = useState<ServiceRequestRecord[]>([]);
  const [remoteWholesaleQuotes, setRemoteWholesaleQuotes] = useState<WholesaleQuoteRecord[]>([]);
  const [remoteWholesaleOffers, setRemoteWholesaleOffers] = useState<WholesaleOfferRecord[]>([]);
  const [remoteContactInquiries, setRemoteContactInquiries] = useState<ContactInquiryRecord[]>([]);
  const [remoteSiteContent, setRemoteSiteContent] = useState<Partial<SiteContent> | null>(null);
  const [remoteCropCategories, setRemoteCropCategories] = useState<string[] | null>(null);
  const [users, setUsers] = useState<UserProfile[]>(() => seedState.users);

  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, variant: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, variant });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
      },
      variant === 'error' ? 6000 : 3400
    );
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  // Subscribe to real-time Firestore collections via onSnapshot so every edit syncs across devices
  useEffect(() => {
    if (!db) return;
    const unsubscribers: Array<() => void> = [];

    const listenCollection = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      sortNewest = false
    ) => {
      if (!db) return;
      const unsub = onSnapshot(
        collection(db, colName),
        (snapshot) => {
          const docs = snapshot.docs.map((d) => ({
            ...(d.data() as Record<string, unknown>),
            id: d.id,
          })) as T[];
          setter(sortNewest ? sortByNewest(docs as Array<T & { createdAt?: string; submittedAt?: string }>) : docs);
        },
        (err) => {
          console.warn(`[Agro Connect] Firestore onSnapshot(${colName}) error:`, err);
        }
      );
      unsubscribers.push(unsub);
    };

    listenCollection<AgriProduct>('products', setRemoteProducts);
    listenCollection<EquipmentItem>('equipment', setRemoteEquipment);
    listenCollection<FarmerServiceItem>('services', setRemoteServices);
    listenCollection<SellerPartner>('sellers', setRemoteSellers);
    listenCollection<BookingRecord>('bookings', setRemoteBookings, true);
    listenCollection<OwnerOnboardingSubmission>('ownerSubmissions', setRemoteSubmissions, true);
    listenCollection<AgriOrderRecord>('orders', setRemoteOrders, true);
    listenCollection<ServiceRequestRecord>('serviceRequests', setRemoteServiceRequests, true);
    listenCollection<WholesaleQuoteRecord>('wholesaleQuotes', setRemoteWholesaleQuotes, true);
    listenCollection<WholesaleOfferRecord>('wholesaleOffers', setRemoteWholesaleOffers, true);
    listenCollection<ContactInquiryRecord>('contactInquiries', setRemoteContactInquiries, true);

    const unsubSite = onSnapshot(
      doc(db, 'siteContent', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteContent> & { cropCategories?: string[] };
          setRemoteSiteContent(data);
          if (Array.isArray(data.cropCategories) && data.cropCategories.length > 0) {
            setRemoteCropCategories(data.cropCategories);
          }
        }
      },
      (err) => {
        console.warn('[Agro Connect] Firestore onSnapshot(siteContent/main) error:', err);
      }
    );
    unsubscribers.push(unsubSite);

    return () => {
      unsubscribers.forEach((fn) => fn());
    };
  }, []);

  const siteContent = useMemo(
    () => mergeSiteContent(seedState.siteContent, remoteSiteContent),
    [seedState.siteContent, remoteSiteContent]
  );

  const deletedIds = siteContent.deletedSeedIds ?? [];

  const state: PlatformState = useMemo(
    () => ({
      equipment: mergeCollectionWithSeeds(seedState.equipment, remoteEquipment, deletedIds),
      agriProducts: mergeCollectionWithSeeds(seedState.agriProducts, remoteProducts, deletedIds),
      farmerServices: mergeCollectionWithSeeds(seedState.farmerServices, remoteServices, deletedIds),
      sellers: mergeCollectionWithSeeds(seedState.sellers, remoteSellers, deletedIds),
      bookings: mergeCollectionWithSeeds(seedState.bookings, remoteBookings, deletedIds),
      ownerSubmissions: mergeCollectionWithSeeds(
        seedState.ownerSubmissions,
        remoteSubmissions,
        deletedIds
      ),
      users,
      notifications: seedState.notifications,
      cropCategories: remoteCropCategories ?? seedState.cropCategories,
      orders: remoteOrders,
      serviceRequests: remoteServiceRequests,
      wholesaleQuotes: remoteWholesaleQuotes,
      wholesaleOffers: remoteWholesaleOffers,
      contactInquiries: remoteContactInquiries,
      siteContent,
    }),
    [
      seedState,
      remoteEquipment,
      remoteProducts,
      remoteServices,
      remoteSellers,
      remoteBookings,
      remoteSubmissions,
      users,
      remoteCropCategories,
      remoteOrders,
      remoteServiceRequests,
      remoteWholesaleQuotes,
      remoteWholesaleOffers,
      remoteContactInquiries,
      siteContent,
      deletedIds,
    ]
  );

  // Strict Firestore writer helper — never silently swallows permission failures
  const writeFirestoreDoc = useCallback(
    async (
      collectionName: string,
      docId: string,
      data: Record<string, unknown>,
      actionLabel: string,
      merge = true
    ): Promise<void> => {
      if (!db) {
        const msg = `${actionLabel} failed: Firebase Firestore is not initialized.`;
        showToast(msg, 'error');
        throw new Error(msg);
      }
      try {
        const clean = stripUndefinedDeep({
          ...data,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, collectionName, docId), clean, { merge });
      } catch (err) {
        const msg = formatFirebaseWriteError(err, actionLabel);
        showToast(msg, 'error');
        throw new Error(msg);
      }
    },
    [showToast]
  );

  const deleteFirestoreDocAndTombstone = useCallback(
    async (collectionName: string, docId: string, actionLabel: string): Promise<void> => {
      if (!db) {
        const msg = `${actionLabel} failed: Firebase Firestore is not initialized.`;
        showToast(msg, 'error');
        throw new Error(msg);
      }
      try {
        await deleteDoc(doc(db, collectionName, docId));
        await setDoc(
          doc(db, 'siteContent', 'main'),
          {
            deletedSeedIds: arrayUnion(docId),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        const msg = formatFirebaseWriteError(err, actionLabel);
        showToast(msg, 'error');
        throw new Error(msg);
      }
    },
    [showToast]
  );

  const assertNoBase64Images = (urls: Array<string | undefined>) => {
    for (const url of urls) {
      if (isDataUrl(url)) {
        const msg =
          'Images must be uploaded to Firebase Storage or linked via HTTPS URL (base64 images cannot be stored in Firestore).';
        showToast(msg, 'error');
        throw new Error(msg);
      }
    }
  };

  // --- PRODUCTS CRUD ---
  const createProduct = useCallback(
    async (payload: Partial<AgriProduct>): Promise<AgriProduct> => {
      assertNoBase64Images([payload.image]);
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

      await writeFirestoreDoc('products', newProduct.id, { ...newProduct }, 'Adding product');
      showToast('Saved to Firebase & updated live across all devices');
      return newProduct;
    },
    [writeFirestoreDoc, showToast]
  );

  const updateProduct = useCallback(
    async (productId: string, patch: Partial<AgriProduct>): Promise<void> => {
      assertNoBase64Images([patch.image]);
      const existing = state.agriProducts.find((p) => p.id === productId);
      const mergedDoc = existing ? { ...existing, ...patch, id: productId } : { ...patch, id: productId };
      await writeFirestoreDoc('products', productId, mergedDoc as Record<string, unknown>, 'Saving product');
      showToast('Saved to Firebase & updated live across all devices');
    },
    [state.agriProducts, writeFirestoreDoc, showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<void> => {
      await deleteFirestoreDocAndTombstone('products', productId, 'Deleting product');
      showToast('Product removed live across all devices');
    },
    [deleteFirestoreDocAndTombstone, showToast]
  );

  // --- EQUIPMENT CRUD ---
  const createEquipment = useCallback(
    async (payload: Partial<EquipmentItem>): Promise<EquipmentItem> => {
      assertNoBase64Images(payload.images ?? []);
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
        ownerPhone: payload.ownerPhone?.trim() || '',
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

      await writeFirestoreDoc('equipment', newEq.id, { ...newEq }, 'Adding equipment');
      showToast('Saved to Firebase & updated live across all devices');
      return newEq;
    },
    [writeFirestoreDoc, showToast]
  );

  const updateEquipment = useCallback(
    async (equipmentId: string, patch: Partial<EquipmentItem>): Promise<void> => {
      assertNoBase64Images(patch.images ?? []);
      const existing = state.equipment.find((eq) => eq.id === equipmentId);
      const mergedDoc = existing ? { ...existing, ...patch, id: equipmentId } : { ...patch, id: equipmentId };
      await writeFirestoreDoc('equipment', equipmentId, mergedDoc as Record<string, unknown>, 'Saving equipment');
      showToast('Saved to Firebase & updated live across all devices');
    },
    [state.equipment, writeFirestoreDoc, showToast]
  );

  const deleteEquipment = useCallback(
    async (equipmentId: string): Promise<void> => {
      await deleteFirestoreDocAndTombstone('equipment', equipmentId, 'Deleting equipment');
      showToast('Equipment removed live across all devices');
    },
    [deleteFirestoreDocAndTombstone, showToast]
  );

  // --- FARMER SERVICES CRUD ---
  const createService = useCallback(
    async (payload: Partial<FarmerServiceItem>): Promise<FarmerServiceItem> => {
      assertNoBase64Images([payload.image]);
      const baseRate = Math.max(1, Number(payload.baseRate ?? 350));
      const unit = payload.unit?.trim() || 'acre';
      const newService: FarmerServiceItem = {
        id: payload.id || `srv-${Date.now()}`,
        title: payload.title?.trim() || 'New Field Service',
        category: payload.category || 'Agronomy Advisory',
        baseRate,
        unit,
        rateLabel: payload.rateLabel?.trim() || `₹${baseRate.toLocaleString('en-IN')} / ${unit}`,
        turnaround: payload.turnaround?.trim() || 'Within 24 hours',
        mandalsCovered: payload.mandalsCovered?.trim() || 'Siddipet & Gajwel Mandals',
        providerName: payload.providerName?.trim() || 'Agro Connect Field Team',
        providerPhone: payload.providerPhone?.trim() || undefined,
        verified: payload.verified !== false,
        image: payload.image?.trim() || DEFAULT_SERVICE_IMAGE,
        description:
          payload.description?.trim() ||
          'Verified on-farm agricultural service coordinated through Agro Connect.',
        highlights:
          payload.highlights && payload.highlights.length > 0
            ? payload.highlights
            : ['Verified local team', 'Transparent per-unit pricing'],
      };

      await writeFirestoreDoc('services', newService.id, { ...newService }, 'Adding service');
      showToast('Farmer service saved to Firebase & updated live');
      return newService;
    },
    [writeFirestoreDoc, showToast]
  );

  const updateService = useCallback(
    async (serviceId: string, patch: Partial<FarmerServiceItem>): Promise<void> => {
      assertNoBase64Images([patch.image]);
      const existing = state.farmerServices.find((s) => s.id === serviceId);
      const mergedDoc = existing ? { ...existing, ...patch, id: serviceId } : { ...patch, id: serviceId };
      await writeFirestoreDoc('services', serviceId, mergedDoc as Record<string, unknown>, 'Saving service');
      showToast('Farmer service saved to Firebase & updated live');
    },
    [state.farmerServices, writeFirestoreDoc, showToast]
  );

  const deleteService = useCallback(
    async (serviceId: string): Promise<void> => {
      await deleteFirestoreDocAndTombstone('services', serviceId, 'Deleting service');
      showToast('Farmer service removed live across all devices');
    },
    [deleteFirestoreDocAndTombstone, showToast]
  );

  // --- SELLERS & VERIFIED PARTNERS CRUD ---
  const createSeller = useCallback(
    async (payload: Partial<SellerPartner>): Promise<SellerPartner> => {
      assertNoBase64Images([payload.photo]);
      const newSeller: SellerPartner = {
        id: payload.id || `sel-${Date.now()}`,
        name: payload.name?.trim() || 'New Verified Partner',
        businessType: payload.businessType || 'Authorized Dealer',
        village: payload.village?.trim() || 'Chinnakodur',
        mandal: payload.mandal?.trim() || 'Siddipet Mandal',
        district: payload.district?.trim() || 'Siddipet',
        phone: payload.phone?.trim() || '',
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

      await writeFirestoreDoc('sellers', newSeller.id, { ...newSeller }, 'Adding seller partner');
      showToast('Seller partner saved to Firebase & updated live');
      return newSeller;
    },
    [writeFirestoreDoc, showToast]
  );

  const updateSeller = useCallback(
    async (sellerId: string, patch: Partial<SellerPartner>): Promise<void> => {
      assertNoBase64Images([patch.photo]);
      const existing = state.sellers.find((s) => s.id === sellerId);
      const mergedDoc = existing ? { ...existing, ...patch, id: sellerId } : { ...patch, id: sellerId };
      await writeFirestoreDoc('sellers', sellerId, mergedDoc as Record<string, unknown>, 'Updating seller');

      if (patch.status === 'approved' && patch.verified) {
        showToast('Seller approved & Verified Partner badge synced live');
      } else if (patch.status === 'rejected') {
        showToast('Seller status updated to Rejected');
      } else {
        showToast('Seller saved to Firebase & updated live');
      }
    },
    [state.sellers, writeFirestoreDoc, showToast]
  );

  const deleteSeller = useCallback(
    async (sellerId: string): Promise<void> => {
      await deleteFirestoreDocAndTombstone('sellers', sellerId, 'Deleting seller');
      showToast('Seller partner removed live across all devices');
    },
    [deleteFirestoreDocAndTombstone, showToast]
  );

  // --- LIVE SITE SECTIONS (HERO, BANNER, HEADERS, CONTACT, ABOUT, WHOLESALE) ---
  const updateSiteContent = useCallback(
    async (patch: Partial<SiteContent>): Promise<void> => {
      assertNoBase64Images([
        patch.homeHero?.heroImage,
        patch.aboutContent?.primaryPhoto,
        patch.aboutContent?.secondaryPhoto,
        patch.wholesaleContent?.warehousePhoto,
      ]);
      const merged = mergeSiteContent(state.siteContent, patch);
      await writeFirestoreDoc(
        'siteContent',
        'main',
        { ...merged },
        'Saving section content',
        true
      );
      showToast('Section saved to Firebase & updated live across all devices');
    },
    [state.siteContent, writeFirestoreDoc, showToast]
  );

  // --- WHOLESALE SUPPLY OFFERS ("SELL TO AGRO CONNECT") ---
  const submitWholesaleOffer = useCallback(
    async (payload: SubmitWholesaleOfferPayload): Promise<WholesaleOfferRecord> => {
      assertNoBase64Images([payload.photoUrl]);
      const offer: WholesaleOfferRecord = {
        id: `WSO-2026-${Math.floor(100 + Math.random() * 899)}`,
        businessName: payload.businessName.trim(),
        contactPerson: payload.contactPerson.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        village: payload.village.trim() || 'Siddipet',
        mandal: payload.mandal.trim() || 'Siddipet Mandal',
        category: payload.category,
        productName: payload.productName.trim(),
        availableBulkQty: payload.availableBulkQty.trim(),
        wholesalePrice: Math.max(1, Number(payload.wholesalePrice)),
        unitLabel: payload.unitLabel.trim() || 'per bag',
        moq: payload.moq.trim() || '10 units',
        photoUrl: payload.photoUrl.trim(),
        notes: payload.notes.trim(),
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };

      await writeFirestoreDoc('wholesaleOffers', offer.id, { ...offer }, 'Submitting wholesale supply offer');
      showToast(`Wholesale supply offer ${offer.id} submitted to Agro Connect`);
      return offer;
    },
    [writeFirestoreDoc, showToast]
  );

  const reviewWholesaleOffer = useCallback(
    async (
      offerId: string,
      decision: 'approved' | 'rejected',
      retailPrice?: number
    ): Promise<void> => {
      const offer = state.wholesaleOffers.find((o) => o.id === offerId);
      if (!offer) return;

      let publishedItemId = offer.publishedItemId;
      let finalRetailPrice = retailPrice;

      if (decision === 'approved') {
        const computedRetail =
          typeof retailPrice === 'number' && retailPrice > 0
            ? Math.round(retailPrice)
            : Math.round(offer.wholesalePrice * 1.15);
        finalRetailPrice = computedRetail;

        const vertical = mapWholesaleCategoryToVertical(offer.category);
        if (vertical) {
          const productPayload = buildProductFromWholesaleOffer(offer, computedRetail);
          const created = await createProduct(productPayload);
          publishedItemId = created.id;
        } else {
          const equipmentPayload = buildEquipmentFromWholesaleOffer(offer, computedRetail);
          const created = await createEquipment(equipmentPayload);
          publishedItemId = created.id;
        }
      }

      const updatedOffer: WholesaleOfferRecord = {
        ...offer,
        status: decision,
        retailPrice: finalRetailPrice,
        publishedItemId,
      };
      await writeFirestoreDoc(
        'wholesaleOffers',
        offerId,
        { ...updatedOffer },
        'Updating wholesale offer'
      );

      showToast(
        decision === 'approved'
          ? `Offer approved & published live at ₹${(finalRetailPrice ?? 0).toLocaleString('en-IN')}`
          : `Wholesale supply offer ${offerId} rejected`
      );
    },
    [state.wholesaleOffers, createProduct, createEquipment, writeFirestoreDoc, showToast]
  );

  // --- OWNER APPROVALS ---
  const approveSubmission = useCallback(
    async (
      submissionId: string,
      decision: 'verified' | 'changes_requested' | 'rejected',
      adminNote?: string
    ): Promise<void> => {
      const sub = state.ownerSubmissions.find((s) => s.id === submissionId);
      if (!sub) return;

      let linkedEquipmentId = sub.linkedEquipmentId;
      if (decision === 'verified') {
        if (!linkedEquipmentId) {
          linkedEquipmentId = `eq-verified-${sub.id.toLowerCase()}`;
          const newEq = buildEquipmentFromApprovedSubmission(sub, linkedEquipmentId);
          await writeFirestoreDoc('equipment', newEq.id, { ...newEq }, 'Publishing verified tractor');
        } else {
          await updateEquipment(linkedEquipmentId, { ownerVerified: true });
        }
      } else if (linkedEquipmentId) {
        await updateEquipment(linkedEquipmentId, { ownerVerified: false });
      }

      const nextSub: OwnerOnboardingSubmission = {
        ...sub,
        status: decision,
        adminNote: adminNote?.trim() || '',
        linkedEquipmentId,
      };
      await writeFirestoreDoc('ownerSubmissions', submissionId, { ...nextSub }, 'Updating owner approval');

      showToast(
        decision === 'verified'
          ? 'Owner approved & Verified Badge synced live'
          : 'Owner application status updated'
      );
    },
    [state.ownerSubmissions, writeFirestoreDoc, updateEquipment, showToast]
  );

  const addCropCategory = useCallback(
    async (crop: string): Promise<void> => {
      const clean = crop.trim();
      if (!clean) return;
      const nextList = state.cropCategories.includes(clean)
        ? state.cropCategories
        : [...state.cropCategories, clean];
      await writeFirestoreDoc(
        'siteContent',
        'main',
        { cropCategories: nextList },
        'Saving crop category',
        true
      );
      showToast(`Added crop category "${clean}"`);
    },
    [state.cropCategories, writeFirestoreDoc, showToast]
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

      await writeFirestoreDoc('bookings', newBooking.id, { ...newBooking }, 'Submitting booking');
      showToast('Booking request submitted');
      return newBooking;
    },
    [state.equipment, writeFirestoreDoc, showToast]
  );

  const updateBooking = useCallback(
    async (
      bookingId: string,
      patch: { status?: BookingStatus; ownerConfirmedRate?: number }
    ): Promise<void> => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return;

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

      const nextBooking: BookingRecord = {
        ...target,
        status: nextStatus,
        ownerConfirmedRate: nextRate,
        breakdown: nextBreakdown,
      };
      await writeFirestoreDoc('bookings', bookingId, { ...nextBooking }, 'Updating booking');

      if (target.status !== 'completed' && nextStatus === 'completed') {
        const eq = state.equipment.find((e) => e.id === target.equipmentId);
        if (eq) {
          await updateEquipment(eq.id, { completedRentals: eq.completedRentals + 1 });
        }
      }

      showToast('Booking updated live');
    },
    [state.bookings, state.equipment, writeFirestoreDoc, updateEquipment, showToast]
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
      await writeFirestoreDoc('ownerSubmissions', submission.id, { ...submission }, 'Submitting owner onboarding');
      showToast('Owner onboarding submitted for Admin verification');
      return submission;
    },
    [writeFirestoreDoc, showToast]
  );

  const registerUser = useCallback(
    async (payload: Partial<UserProfile>): Promise<UserProfile> => {
      const user: UserProfile = {
        id: `usr-${Date.now()}`,
        name: payload.name?.trim() || 'Agro Connect Member',
        role: payload.role || 'farmer',
        phone: payload.phone?.trim() || '',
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
      setUsers((prev) => [user, ...prev]);
      showToast('Registration received');
      return user;
    },
    [showToast]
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
      await writeFirestoreDoc('orders', order.id, { ...order }, 'Placing order');
      showToast(`Order ${order.id} confirmed`);
      return order;
    },
    [writeFirestoreDoc, showToast]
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
      await writeFirestoreDoc('serviceRequests', record.id, { ...record }, 'Scheduling service');
      showToast(`Service ${record.id} scheduled`);
      return record;
    },
    [writeFirestoreDoc, showToast]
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
      await writeFirestoreDoc('wholesaleQuotes', quote.id, { ...quote }, 'Submitting wholesale quote');
      showToast('Wholesale quote submitted');
      return quote;
    },
    [writeFirestoreDoc, showToast]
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
      await writeFirestoreDoc('contactInquiries', inquiry.id, { ...inquiry }, 'Sending contact message');
      showToast('Message received by Agro Connect Desk');
      return inquiry;
    },
    [writeFirestoreDoc, showToast]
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
        createService,
        updateService,
        deleteService,
        createSeller,
        updateSeller,
        deleteSeller,
        updateSiteContent,
        submitWholesaleOffer,
        reviewWholesaleOffer,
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
