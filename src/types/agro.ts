export type UserRole = 'farmer' | 'owner' | 'dealer' | 'admin';

export type UserIntent = 'buying' | 'renting' | 'selling_renting_out' | 'dealer_wholesale';

export type ListingMode = 'rent' | 'buy';

export type MachineryCategory =
  | 'Utility Tractors'
  | 'Row Crop'
  | 'Compact'
  | 'Tillage'
  | 'Harvest'
  | 'Seed Drills'
  | 'Sprayers';

export type AvailabilityStatus = 'Available Today' | 'Available Tomorrow' | 'Booked' | 'For Sale';

export type VerificationStatus = 'verified' | 'pending' | 'changes_requested' | 'rejected';

export type DurationUnit = 'hours' | 'days' | 'acres';

export type FuelPolicy = 'included' | 'excluded';

export type OperatorPolicy = 'with_operator' | 'self_drive';

export type BookingStatus = 'pending_owner' | 'owner_confirmed' | 'paid' | 'completed' | 'cancelled';

export type PaymentMethod = 'request_only' | 'upi' | 'card' | 'netbanking';

export type AgriProductVertical = 'seeds' | 'fertilizers' | 'crop-protection' | 'organic';

export type AppView =
  | 'home'
  | 'about'
  | 'seeds'
  | 'fertilizers'
  | 'crop-protection'
  | 'equipment'
  | 'organic'
  | 'services'
  | 'wholesale'
  | 'become-dealer'
  | 'contact'
  | 'admin';

export interface MandalOption {
  id: string;
  name: string;
  district: string;
  state: string;
  centerLabel: string;
  villages: string[];
}

export type SellerVertical = AgriProductVertical | 'equipment';

export interface SellerPartner {
  id: string;
  name: string;
  businessType: 'Authorized Dealer' | 'FPO Cooperative' | 'Seed House' | 'Equipment Partner';
  village: string;
  mandal: string;
  district: string;
  phone: string;
  gstNumber?: string;
  verified: boolean;
  status: 'approved' | 'pending' | 'rejected';
  verticals: SellerVertical[];
  photo: string;
  rating: number;
  description: string;
}

export interface ProductSellerOffer {
  sellerId: string;
  sellerName: string;
  businessType: SellerPartner['businessType'];
  village: string;
  mandal: string;
  phone: string;
  verified: boolean;
  price: number;
  inStock: boolean;
  deliveryNote: string;
}

export interface AgriProduct {
  id: string;
  vertical: AgriProductVertical;
  name: string;
  brand: string;
  subCategory: string;
  crops: string[];
  price: number;
  mrp: number;
  packSize: string;
  unitLabel: string;
  moqBulk: number;
  bulkPrice: number;
  verifiedBrand: boolean;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  image: string;
  summary: string;
  // Seller / Partner attribution
  sellerId?: string;
  sellerName?: string;
  sellerVillage?: string;
  sellerMandal?: string;
  sellerVerified?: boolean;
  // Vertical-specific specifications
  seedType?: 'Hybrid' | 'Certified' | 'Open-Pollinated';
  germinationRate?: string;
  fertilizerType?: 'Organic' | 'Chemical' | 'Water-Soluble' | 'Micronutrient';
  applicationRate?: string;
  soilSuitability?: string;
  targetPest?: string;
  safetyDosage?: string;
  organicCertification?: string;
}

export interface CartItem {
  product: AgriProduct;
  quantity: number;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  amountToFreeDelivery: number;
  total: number;
}

export interface AgriOrderRecord {
  id: string;
  customerName: string;
  phone: string;
  village: string;
  mandal: string;
  paymentMethod: 'cod' | 'upi' | 'card';
  items: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
  total: number;
  status: 'Confirmed — Preparing Dispatch' | 'Dispatched';
  createdAt: string;
}

export interface FarmerServiceItem {
  id: string;
  title: string;
  category: 'Soil Testing' | 'Drone Spraying' | 'Farm Labor' | 'Agronomy Advisory' | 'Transport & Logistics';
  rateLabel: string;
  baseRate: number;
  unit: string;
  turnaround: string;
  mandalsCovered: string;
  providerName: string;
  providerPhone?: string;
  verified: boolean;
  image: string;
  description: string;
  highlights: string[];
}

export type WholesaleOfferCategory =
  | 'Seeds'
  | 'Fertilizers'
  | 'Crop Protection'
  | 'Organic Products'
  | 'Equipment / Implements';

export interface WholesaleOfferRecord {
  id: string;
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
  status: 'pending' | 'approved' | 'rejected';
  retailPrice?: number;
  publishedItemId?: string;
  createdAt: string;
}

export interface ServiceRequestRecord {
  id: string;
  serviceId: string;
  serviceTitle: string;
  farmerName: string;
  phone: string;
  village: string;
  mandal: string;
  acreage: number;
  preferredDate: string;
  notes: string;
  status: 'Scheduled' | 'Pending Dispatch';
  createdAt: string;
}

export interface WholesaleQuoteRecord {
  id: string;
  organizationName: string;
  orgType: 'FPO / Cooperative' | 'Agri Input Shop' | 'Large Estate / Farm' | 'District Distributor';
  contactName: string;
  phone: string;
  gstNumber: string;
  mandal: string;
  categoryInterest: string;
  estimatedOrderValue: string;
  notes: string;
  status: 'Under B2B Review';
  createdAt: string;
}

export interface ContactInquiryRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  mandal: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface EquipmentItem {
  id: string;
  title: string;
  brand: string;
  model: string;
  horsepower: number;
  year: number;
  mode: ListingMode;
  category: MachineryCategory;
  condition?: 'New' | 'Used — Certified';
  hourlyRate?: number;
  dailyRate?: number;
  acreRate?: number;
  salePrice?: number;
  operatorDailyRate: number;
  operatorHourlyRate: number;
  fuelIncludedDefault: boolean;
  estimatedFuelPerHour: number;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  ownerType: 'owner' | 'dealer';
  ownerVerified: boolean;
  dealerGst?: string;
  rating: number;
  completedRentals: number;
  village: string;
  mandal: string;
  district: string;
  distanceKm: number;
  deliveryAvailable: boolean;
  availability: AvailabilityStatus;
  availableDates: string[];
  crops: string[];
  implements: string[];
  useTags: string[];
  images: string[];
  description: string;
  registrationNo: string;
  mapCoords: { x: number; y: number };
  geoCoords?: { lat: number; lng: number };
  featured?: boolean;
}

export interface BookingCostBreakdown {
  baseAmount: number;
  unitRate: number;
  quantity: number;
  unit: DurationUnit;
  fuelCharge: number;
  fuelNote: string;
  operatorCharge: number;
  operatorNote: string;
  totalPayable: number;
  agreedCommissionPercent: number;
  ownerCommissionOnCompletion: number;
}

export interface BookingRecord {
  id: string;
  equipmentId: string;
  equipmentTitle: string;
  equipmentImage: string;
  ownerName: string;
  ownerVerified: boolean;
  farmerName: string;
  farmerPhone: string;
  village: string;
  mandal: string;
  startDate: string;
  endDate: string;
  durationUnit: DurationUnit;
  quantity: number;
  fuelPolicy: FuelPolicy;
  operatorPolicy: OperatorPolicy;
  paymentMethod: PaymentMethod;
  agreedDamageTerms: boolean;
  breakdown: BookingCostBreakdown;
  ownerConfirmedRate: number;
  status: BookingStatus;
  createdAt: string;
  notes?: string;
}

export interface OwnerOnboardingSubmission {
  id: string;
  ownerName: string;
  phone: string;
  village: string;
  mandal: string;
  district: string;
  tractorMakeModel: string;
  horsepower: number;
  year: number;
  registrationNo: string;
  implements: string[];
  hourlyRate: number;
  dailyRate: number;
  fuelIncludedDefault: boolean;
  operatorDailyRate: number;
  rcDocumentName: string;
  rcDocumentPreview: string;
  tractorPhotoName: string;
  tractorPhotoPreview: string;
  agreementClauses: {
    priceAndAvailability: boolean;
    fuelAndOperatorUpfront: boolean;
    damageAndAccidents: boolean;
    cancellationAndRefund: boolean;
    commissionOnlyOnCompletion: boolean;
  };
  digitalSignature: string;
  submittedAt: string;
  status: VerificationStatus;
  adminNote?: string;
  linkedEquipmentId?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  intent?: UserIntent;
  firebaseRole?: 'Buying' | 'Renting' | 'Selling' | 'Dealer';
  authProvider?: 'google' | 'phone' | 'email';
  email?: string;
  photoURL?: string;
  phone: string;
  village: string;
  mandal: string;
  district: string;
  verified: boolean;
  rating: number;
  completedCount: number;
  crops?: string[];
  dealershipName?: string;
  gstNumber?: string;
  brandsStocked?: string[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  read: boolean;
  targetView?: AppView;
}

export interface TrustStatItem {
  title: string;
  subtitle: string;
}

export interface VerticalHeaderContent {
  title: string;
  subtitle: string;
  trustNote: string;
}

export interface ContactInfoContent {
  eyebrow: string;
  headline: string;
  subtext: string;
  topBarHelpline: string;
  helplinePhone: string;
  helplineCaption: string;
  whatsappNumber: string;
  whatsappCaption: string;
  supportEmail: string;
  emailCaption: string;
  helpdeskHours: string;
  officeName: string;
  officeAddressLine1: string;
  officeAddressLine2: string;
}

export interface AboutStatItem {
  value: string;
  label: string;
}

export interface AboutContent {
  eyebrow: string;
  headline: string;
  storyParagraph1: string;
  storyParagraph2: string;
  primaryPhoto: string;
  secondaryPhoto: string;
  stats: AboutStatItem[];
  operationsTitle: string;
  operationsSubtitle: string;
}

export interface WholesaleTierItem {
  tier: string;
  moq: string;
  discount: string;
  credit: string;
  logistics: string;
}

export interface WholesaleContent {
  eyebrow: string;
  headline: string;
  subtext: string;
  warehousePhoto: string;
  highlights: { title: string; subtitle: string }[];
  tiers: WholesaleTierItem[];
}

export type EditableVerticalKey = AgriProductVertical | 'equipment';

export interface SiteContent {
  homeHero: {
    eyebrow: string;
    headline: string;
    subtext: string;
    heroImage: string;
    trustStats: TrustStatItem[];
  };
  homeBanner: {
    eyebrow: string;
    headline: string;
    subtext: string;
  };
  verticalHeaders: Record<EditableVerticalKey, VerticalHeaderContent>;
  contactInfo: ContactInfoContent;
  aboutContent: AboutContent;
  wholesaleContent: WholesaleContent;
  deletedSeedIds?: string[];
}

export interface PlatformState {
  equipment: EquipmentItem[];
  agriProducts: AgriProduct[];
  farmerServices: FarmerServiceItem[];
  sellers: SellerPartner[];
  bookings: BookingRecord[];
  ownerSubmissions: OwnerOnboardingSubmission[];
  users: UserProfile[];
  notifications: AppNotification[];
  cropCategories: string[];
  orders: AgriOrderRecord[];
  serviceRequests: ServiceRequestRecord[];
  wholesaleQuotes: WholesaleQuoteRecord[];
  wholesaleOffers: WholesaleOfferRecord[];
  contactInquiries: ContactInquiryRecord[];
  siteContent: SiteContent;
}
