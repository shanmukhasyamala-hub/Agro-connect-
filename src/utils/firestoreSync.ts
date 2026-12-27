import type {
  AgriProduct,
  AgriProductVertical,
  EquipmentItem,
  WholesaleOfferCategory,
  WholesaleOfferRecord,
} from '../types/agro';

/**
 * Recursively removes keys with `undefined` values so Firestore setDoc never rejects
 * with "Unsupported field value: undefined".
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Merges live Firestore documents over deterministic seed defaults:
 * - Any seed item whose ID is in `deletedIds` is removed.
 * - Any remote Firestore document with the same ID as a seed item overrides the seed item.
 * - Newly created remote Firestore documents appear first (sorted newest-first by updatedAtMs/createdAt if available).
 */
export function mergeCollectionWithSeeds<T extends { id: string }>(
  seeds: T[],
  remoteDocs: T[],
  deletedIds: string[] = []
): T[] {
  const deletedSet = new Set(deletedIds);
  const remoteById = new Map<string, T>();
  for (const docItem of remoteDocs) {
    if (docItem && typeof docItem.id === 'string' && !deletedSet.has(docItem.id)) {
      remoteById.set(docItem.id, docItem);
    }
  }

  const seedIdSet = new Set(seeds.map((s) => s.id));
  const createdRemote: T[] = [];
  for (const docItem of remoteDocs) {
    if (docItem && typeof docItem.id === 'string' && !seedIdSet.has(docItem.id) && !deletedSet.has(docItem.id)) {
      createdRemote.push(docItem);
    }
  }

  const mergedSeeds: T[] = [];
  for (const seed of seeds) {
    if (deletedSet.has(seed.id)) continue;
    const override = remoteById.get(seed.id);
    mergedSeeds.push(override ? { ...seed, ...override } : seed);
  }

  return [...createdRemote, ...mergedSeeds];
}

/**
 * Maps Firebase Firestore / Storage write failures into clear, actionable error messages
 * so permission errors never fail silently.
 */
export function formatFirebaseWriteError(err: unknown, actionLabel: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : '';

  if (code.includes('permission-denied') || rawMessage.toLowerCase().includes('permission')) {
    return `${actionLabel} failed (permission-denied). Update Firestore rules in agro-connect-68954 to allow writes for saivardhan0016@gmail.com.`;
  }
  if (code.includes('unauthenticated')) {
    return `${actionLabel} failed (unauthenticated). Sign in as Admin (saivardhan0016@gmail.com) and try again.`;
  }
  if (code.includes('unavailable') || code.includes('network')) {
    return `${actionLabel} failed — network unavailable. Check your internet connection and retry.`;
  }
  if (rawMessage) {
    return rawMessage;
  }
  return `${actionLabel} failed to sync with Firebase${code ? ` (${code})` : ''}.`;
}

export function mapWholesaleCategoryToVertical(
  category: WholesaleOfferCategory
): AgriProductVertical | null {
  switch (category) {
    case 'Seeds':
      return 'seeds';
    case 'Fertilizers':
      return 'fertilizers';
    case 'Crop Protection':
      return 'crop-protection';
    case 'Organic Products':
      return 'organic';
    case 'Equipment / Implements':
      return null;
  }
}

export function buildProductFromWholesaleOffer(
  offer: WholesaleOfferRecord,
  retailPrice: number
): Partial<AgriProduct> {
  const vertical = mapWholesaleCategoryToVertical(offer.category) ?? 'seeds';
  const safeRetail = Math.max(1, Math.round(retailPrice));
  const safeWholesale = Math.max(1, Math.round(offer.wholesalePrice));
  return {
    id: `prd-ws-${offer.id.toLowerCase()}`,
    vertical,
    name: offer.productName.trim(),
    brand: offer.businessName.trim(),
    subCategory:
      vertical === 'seeds'
        ? 'Certified'
        : vertical === 'fertilizers'
          ? 'Soil Nutrition'
          : vertical === 'crop-protection'
            ? 'Crop Care'
            : 'Organic Inputs',
    crops: ['Paddy', 'Cotton', 'Maize'],
    price: safeRetail,
    mrp: Math.max(safeRetail, Math.round(safeRetail * 1.1)),
    packSize: offer.unitLabel.trim() || 'Standard Pack',
    unitLabel: offer.unitLabel.trim() || 'per unit',
    moqBulk: Math.max(5, Number.parseInt(offer.moq, 10) || 10),
    bulkPrice: safeWholesale,
    verifiedBrand: true,
    rating: 4.9,
    reviewCount: 1,
    inStock: true,
    image: offer.photoUrl.trim(),
    summary:
      offer.notes.trim() ||
      `Direct wholesale supply sourced from ${offer.businessName} (${offer.village}, ${offer.mandal}). Available bulk stock: ${offer.availableBulkQty}.`,
    sellerName: 'Agro Connect Direct Warehouse',
    sellerVillage: offer.village,
    sellerMandal: offer.mandal,
    sellerVerified: true,
  };
}

export function buildEquipmentFromWholesaleOffer(
  offer: WholesaleOfferRecord,
  retailPrice: number
): Partial<EquipmentItem> {
  const safeRetail = Math.max(1000, Math.round(retailPrice));
  return {
    id: `eq-ws-${offer.id.toLowerCase()}`,
    title: offer.productName.trim(),
    brand: offer.businessName.trim(),
    model: offer.productName.trim(),
    horsepower: 45,
    year: 2026,
    mode: 'buy',
    category: 'Tillage',
    condition: 'New',
    salePrice: safeRetail,
    ownerName: 'Agro Connect Direct Warehouse',
    ownerPhone: offer.phone.trim(),
    ownerVerified: true,
    village: offer.village.trim() || 'Siddipet Town Yard',
    mandal: offer.mandal.trim() || 'Siddipet Mandal',
    district: 'Siddipet',
    availability: 'For Sale',
    images: offer.photoUrl.trim() ? [offer.photoUrl.trim()] : [],
    description:
      offer.notes.trim() ||
      `Verified wholesale equipment supplied by ${offer.businessName} (${offer.availableBulkQty} available).`,
  };
}
