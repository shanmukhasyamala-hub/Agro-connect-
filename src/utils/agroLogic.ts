import type {
  BookingCostBreakdown,
  BookingRecord,
  DurationUnit,
  EquipmentItem,
  FuelPolicy,
  ListingMode,
  OperatorPolicy,
  OwnerOnboardingSubmission,
} from '../types/agro';

export const PLATFORM_COMMISSION_RATE = 0.05; // 5% strictly on completed bookings

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export interface BookingCalcParams {
  hourlyRate: number;
  dailyRate: number;
  acreRate?: number;
  unit: DurationUnit;
  quantity: number;
  fuelPolicy: FuelPolicy;
  estimatedFuelPerHour: number;
  operatorPolicy: OperatorPolicy;
  operatorHourlyRate: number;
  operatorDailyRate: number;
}

export function calculateBookingCost(params: BookingCalcParams): BookingCostBreakdown {
  const quantity = Math.max(1, Math.floor(params.quantity || 1));

  let unitRate = params.dailyRate;
  let equivalentHours = quantity * 8;
  let equivalentDays = quantity;

  if (params.unit === 'hours') {
    unitRate = params.hourlyRate;
    equivalentHours = quantity;
    equivalentDays = Math.max(1, Math.ceil(quantity / 8));
  } else if (params.unit === 'acres') {
    unitRate = params.acreRate ?? Math.round(params.hourlyRate * 1.6);
    equivalentHours = Math.max(1, Math.round(quantity * 1.5));
    equivalentDays = Math.max(1, Math.ceil(quantity / 5));
  }

  const baseAmount = unitRate * quantity;

  const fuelCharge =
    params.fuelPolicy === 'included' ? Math.round(params.estimatedFuelPerHour * equivalentHours) : 0;

  const fuelNote =
    params.fuelPolicy === 'included'
      ? `Diesel included (~${equivalentHours} hrs estimate)`
      : 'Excluded — Diesel borne by renter on field';

  const operatorCharge =
    params.operatorPolicy === 'with_operator'
      ? params.unit === 'hours'
        ? params.operatorHourlyRate * quantity
        : params.operatorDailyRate * equivalentDays
      : 0;

  const operatorNote =
    params.operatorPolicy === 'with_operator'
      ? params.unit === 'hours'
        ? `Experienced driver (${formatINR(params.operatorHourlyRate)}/hr)`
        : `Experienced driver (${formatINR(params.operatorDailyRate)}/day)`
      : 'Self-drive by renter (valid tractor license required)';

  const totalPayable = baseAmount + fuelCharge + operatorCharge;
  const ownerCommissionOnCompletion = Math.round(baseAmount * PLATFORM_COMMISSION_RATE);

  return {
    baseAmount,
    unitRate,
    quantity,
    unit: params.unit,
    fuelCharge,
    fuelNote,
    operatorCharge,
    operatorNote,
    totalPayable,
    agreedCommissionPercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
    ownerCommissionOnCompletion,
  };
}

export interface MachineryFilterCriteria {
  query?: string;
  mode?: 'all' | ListingMode;
  category?: string;
  mandal?: string;
  maxDistanceKm?: number;
  verifiedOnly?: boolean;
}

export function filterMachinery(
  items: EquipmentItem[],
  criteria: MachineryFilterCriteria
): EquipmentItem[] {
  const q = (criteria.query ?? '').trim().toLowerCase();

  return items.filter((item) => {
    if (criteria.mode && criteria.mode !== 'all' && item.mode !== criteria.mode) {
      return false;
    }

    if (criteria.mandal && criteria.mandal !== 'All Mandals' && item.mandal !== criteria.mandal) {
      return false;
    }

    if (
      typeof criteria.maxDistanceKm === 'number' &&
      criteria.maxDistanceKm > 0 &&
      item.distanceKm > criteria.maxDistanceKm
    ) {
      return false;
    }

    if (criteria.verifiedOnly && !item.ownerVerified) {
      return false;
    }

    if (criteria.category && criteria.category !== 'All') {
      const cat = criteria.category.toLowerCase();
      if (cat === 'rent') {
        if (item.mode !== 'rent') return false;
      } else if (cat === 'buy' || cat === 'for sale') {
        if (item.mode !== 'buy') return false;
      } else if (cat === 'tractors' || cat === 'all tractors') {
        const isTractor =
          item.category === 'Utility Tractors' ||
          item.category === 'Row Crop' ||
          item.category === 'Compact';
        if (!isTractor) return false;
      } else if (cat === 'harvesters' || cat === 'harvest') {
        if (item.category !== 'Harvest') return false;
      } else if (cat === 'tillers & rotavators' || cat === 'tillers' || cat === 'rotavators' || cat === 'tillage') {
        const isTillage =
          item.category === 'Tillage' ||
          item.implements.some((imp) => imp.toLowerCase().includes('rotavator') || imp.toLowerCase().includes('tiller'));
        if (!isTillage) return false;
      } else {
        if (item.category.toLowerCase() !== cat) return false;
      }
    }

    if (q) {
      const searchable = [
        item.title,
        item.brand,
        item.model,
        item.category,
        item.village,
        item.mandal,
        item.district,
        item.ownerName,
        ...item.crops,
        ...item.implements,
        ...item.useTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    return true;
  });
}

export interface OnboardingDraft {
  ownerName: string;
  phone: string;
  village: string;
  mandal: string;
  district: string;
  tractorMakeModel: string;
  horsepower: string;
  year: string;
  registrationNo: string;
  implements: string[];
  hourlyRate: string;
  dailyRate: string;
  fuelIncludedDefault: boolean;
  operatorDailyRate: string;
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
}

export function validateOwnerOnboardingStep(
  step: 1 | 2 | 3 | 4,
  draft: OnboardingDraft
): string[] {
  const errors: string[] = [];

  if (step === 1) {
    if (!draft.ownerName.trim()) errors.push('Enter the tractor owner full name.');
    const digits = draft.phone.replace(/\D/g, '');
    if (digits.length < 10) errors.push('Enter a valid 10-digit mobile number.');
    if (!draft.village.trim()) errors.push('Enter your village name.');
    if (!draft.mandal.trim()) errors.push('Select your mandal.');
    if (!draft.district.trim()) errors.push('Enter your district.');
  }

  if (step === 2) {
    if (!draft.tractorMakeModel.trim()) errors.push('Enter tractor make and model.');
    const hp = Number(draft.horsepower);
    if (!Number.isFinite(hp) || hp < 15 || hp > 150) {
      errors.push('Horsepower must be between 15 and 150 HP.');
    }
    const yr = Number(draft.year);
    if (!Number.isFinite(yr) || yr < 1995 || yr > 2027) {
      errors.push('Enter a valid manufacture year.');
    }
    if (!draft.registrationNo.trim()) {
      errors.push('Enter tractor registration number (e.g. TS-36-AG-4821).');
    }
    const hourly = Number(draft.hourlyRate);
    const daily = Number(draft.dailyRate);
    if (!Number.isFinite(hourly) || hourly <= 0) errors.push('Enter a valid hourly rental rate.');
    if (!Number.isFinite(daily) || daily <= 0) errors.push('Enter a valid daily rental rate.');
    if (draft.implements.length === 0) {
      errors.push('Select or add at least one available implement.');
    }
  }

  if (step === 3) {
    if (!draft.rcDocumentName.trim()) {
      errors.push('Upload the Tractor Registration Certificate (RC).');
    }
    if (!draft.tractorPhotoName.trim()) {
      errors.push('Upload at least one clear tractor & implement photograph.');
    }
  }

  if (step === 4) {
    const clauses = draft.agreementClauses;
    if (
      !clauses.priceAndAvailability ||
      !clauses.fuelAndOperatorUpfront ||
      !clauses.damageAndAccidents ||
      !clauses.cancellationAndRefund ||
      !clauses.commissionOnlyOnCompletion
    ) {
      errors.push('All 5 digital owner agreement clauses must be acknowledged.');
    }
    if (draft.digitalSignature.trim().length < 3) {
      errors.push('Type your full name as your digital signature.');
    }
  }

  return errors;
}

export interface AdminCommissionSummary {
  completedBookingsCount: number;
  activeBookingsCount: number;
  cancelledBookingsCount: number;
  completedGrossVolume: number;
  earnedCommissionTotal: number;
  pendingProjectedCommission: number;
}

export function calculateAdminCommissionSummary(
  bookings: BookingRecord[]
): AdminCommissionSummary {
  let completedBookingsCount = 0;
  let activeBookingsCount = 0;
  let cancelledBookingsCount = 0;
  let completedGrossVolume = 0;
  let earnedCommissionTotal = 0;
  let pendingProjectedCommission = 0;

  for (const b of bookings) {
    if (b.status === 'completed') {
      completedBookingsCount += 1;
      completedGrossVolume += b.breakdown.totalPayable;
      earnedCommissionTotal += b.breakdown.ownerCommissionOnCompletion;
    } else if (b.status === 'cancelled') {
      cancelledBookingsCount += 1;
    } else {
      activeBookingsCount += 1;
      pendingProjectedCommission += b.breakdown.ownerCommissionOnCompletion;
    }
  }

  return {
    completedBookingsCount,
    activeBookingsCount,
    cancelledBookingsCount,
    completedGrossVolume,
    earnedCommissionTotal,
    pendingProjectedCommission,
  };
}

export function buildEquipmentFromApprovedSubmission(
  sub: OwnerOnboardingSubmission,
  newId: string
): EquipmentItem {
  const parts = sub.tractorMakeModel.trim().split(/\s+/);
  const brand = parts[0] || 'Mahindra';
  const model = parts.slice(1).join(' ') || sub.tractorMakeModel;

  return {
    id: newId,
    title: sub.tractorMakeModel.trim(),
    brand,
    model,
    horsepower: sub.horsepower,
    year: sub.year,
    mode: 'rent',
    category: sub.horsepower >= 50 ? 'Row Crop' : 'Utility Tractors',
    hourlyRate: sub.hourlyRate,
    dailyRate: sub.dailyRate,
    acreRate: Math.round(sub.hourlyRate * 1.5),
    operatorDailyRate: sub.operatorDailyRate || 600,
    operatorHourlyRate: Math.round((sub.operatorDailyRate || 600) / 8),
    fuelIncludedDefault: sub.fuelIncludedDefault,
    estimatedFuelPerHour: 240,
    ownerId: `owner-${sub.id}`,
    ownerName: sub.ownerName,
    ownerPhone: sub.phone,
    ownerType: 'owner',
    ownerVerified: true,
    rating: 5.0,
    completedRentals: 0,
    village: sub.village,
    mandal: sub.mandal,
    district: sub.district,
    distanceKm: 2.1,
    deliveryAvailable: true,
    availability: 'Available Today',
    availableDates: ['Today', 'Tomorrow', 'In 2 Days', 'This Weekend'],
    crops: ['Paddy', 'Cotton', 'Maize'],
    implements: sub.implements,
    useTags: [sub.implements[0] || 'Multi-Purpose Tillage', 'Verified Local Owner'],
    images: [
      sub.tractorPhotoPreview || '/src/assets/images/mahindra_red_tractor_1798126544845.jpg',
    ],
    description: `Newly verified ${sub.year} ${sub.tractorMakeModel} (${sub.horsepower} HP) based in ${sub.village}, ${sub.mandal}. Registration ${sub.registrationNo} verified by Agro Connect admin team.`,
    registrationNo: sub.registrationNo,
    mapCoords: { x: 46, y: 42 },
    featured: true,
  };
}

export const FREE_DELIVERY_THRESHOLD_INR = 2500;
export const STANDARD_RURAL_DELIVERY_FEE_INR = 95;

export function calculateCartSummary(items: { product: { price: number }; quantity: number }[]) {
  let itemCount = 0;
  let subtotal = 0;
  for (const entry of items) {
    const qty = Math.max(0, Math.floor(entry.quantity));
    itemCount += qty;
    subtotal += entry.product.price * qty;
  }
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : STANDARD_RURAL_DELIVERY_FEE_INR;
  const amountToFreeDelivery =
    subtotal >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : Math.max(0, FREE_DELIVERY_THRESHOLD_INR - subtotal);

  return {
    itemCount,
    subtotal,
    deliveryFee,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD_INR,
    amountToFreeDelivery,
    total: subtotal + deliveryFee,
  };
}

export function filterAgriProducts<
  T extends {
    vertical: string;
    name: string;
    brand: string;
    subCategory: string;
    crops: string[];
    summary: string;
    seedType?: string;
    fertilizerType?: string;
    targetPest?: string;
    organicCertification?: string;
  },
>(
  products: T[],
  criteria: {
    vertical?: string;
    query?: string;
    crop?: string;
    subCategory?: string;
  }
): T[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  const cropFilter = (criteria.crop ?? 'All').trim().toLowerCase();
  const subFilter = (criteria.subCategory ?? 'All').trim().toLowerCase();

  return products.filter((p) => {
    if (criteria.vertical && criteria.vertical !== 'all' && p.vertical !== criteria.vertical) {
      return false;
    }
    if (cropFilter !== 'all') {
      const hasCrop = p.crops.some((c) => c.toLowerCase() === cropFilter);
      if (!hasCrop) return false;
    }
    if (subFilter !== 'all') {
      const matchSub =
        p.subCategory.toLowerCase() === subFilter ||
        (p.seedType?.toLowerCase() === subFilter) ||
        (p.fertilizerType?.toLowerCase() === subFilter);
      if (!matchSub) return false;
    }
    if (q) {
      const haystack = [
        p.name,
        p.brand,
        p.subCategory,
        p.summary,
        ...p.crops,
        p.seedType ?? '',
        p.fertilizerType ?? '',
        p.targetPest ?? '',
        p.organicCertification ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function resolveIntentRoute(
  intent: 'buying' | 'renting' | 'selling_renting_out' | 'dealer_wholesale'
): { view: 'seeds' | 'equipment' | 'become-dealer' | 'wholesale'; role: 'farmer' | 'owner' | 'dealer'; dealerTrack?: 'owner' | 'dealer' } {
  switch (intent) {
    case 'buying':
      return { view: 'seeds', role: 'farmer' };
    case 'renting':
      return { view: 'equipment', role: 'farmer' };
    case 'selling_renting_out':
      return { view: 'become-dealer', role: 'owner', dealerTrack: 'owner' };
    case 'dealer_wholesale':
      return { view: 'wholesale', role: 'dealer', dealerTrack: 'dealer' };
  }
}

export function validateIndianPhoneOtp(phone: string, otp?: string): { validPhone: boolean; validOtp: boolean } {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  const validPhone = /^[6-9]\d{9}$/.test(normalized);
  const validOtp = otp === undefined ? true : /^\d{6}$/.test(otp.trim());
  return { validPhone, validOtp };
}

