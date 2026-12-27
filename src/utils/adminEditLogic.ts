import type { EditableVerticalKey, SiteContent, VerticalHeaderContent } from '../types/agro';
import { isAuthorizedAdminEmail } from './firebaseHelpers';

/**
 * Strictly determines whether live inline Admin edit controls (Edit, Delete, Add, Edit Section)
 * may be rendered on the storefront.
 * Normal users, guests, farmers, and dealers ALWAYS receive false.
 */
export function canShowInlineAdminControls(
  email: string | null | undefined,
  adminEditMode: boolean
): boolean {
  return Boolean(adminEditMode) && isAuthorizedAdminEmail(email);
}

/**
 * Cleans up raw auth display names, collapsing duplicated first+last tokens like "Sai Sai" -> "Sai"
 * while preserving normal full names like "Sai Vardhan" or "Ramesh Reddy".
 */
export function normalizeDisplayName(raw: string | null | undefined): string {
  if (!raw) return '';
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const parts = cleaned.split(' ');
  if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    return parts[0];
  }
  return cleaned;
}

/**
 * Safely merges partial SiteContent updates without clobbering untouched hero, banner, vertical,
 * contact, about, wholesale, or deletedSeedIds fields.
 */
export function mergeSiteContent(
  base: SiteContent,
  patch: Partial<SiteContent> | null | undefined
): SiteContent {
  if (!patch) return base;
  const mergedVerticals: Record<EditableVerticalKey, VerticalHeaderContent> = {
    seeds: { ...base.verticalHeaders.seeds, ...(patch.verticalHeaders?.seeds ?? {}) },
    fertilizers: {
      ...base.verticalHeaders.fertilizers,
      ...(patch.verticalHeaders?.fertilizers ?? {}),
    },
    'crop-protection': {
      ...base.verticalHeaders['crop-protection'],
      ...(patch.verticalHeaders?.['crop-protection'] ?? {}),
    },
    organic: { ...base.verticalHeaders.organic, ...(patch.verticalHeaders?.organic ?? {}) },
    equipment: { ...base.verticalHeaders.equipment, ...(patch.verticalHeaders?.equipment ?? {}) },
  };

  const mergedDeletedIds = Array.isArray(patch.deletedSeedIds)
    ? Array.from(new Set(patch.deletedSeedIds.filter((id): id is string => typeof id === 'string')))
    : Array.isArray(base.deletedSeedIds)
      ? [...base.deletedSeedIds]
      : [];

  return {
    homeHero: {
      ...base.homeHero,
      ...(patch.homeHero ?? {}),
      trustStats:
        Array.isArray(patch.homeHero?.trustStats) && patch.homeHero.trustStats.length > 0
          ? patch.homeHero.trustStats.map((stat) => ({ ...stat }))
          : base.homeHero.trustStats.map((stat) => ({ ...stat })),
    },
    homeBanner: {
      ...base.homeBanner,
      ...(patch.homeBanner ?? {}),
    },
    verticalHeaders: mergedVerticals,
    contactInfo: {
      ...base.contactInfo,
      ...(patch.contactInfo ?? {}),
    },
    aboutContent: {
      ...base.aboutContent,
      ...(patch.aboutContent ?? {}),
      stats:
        Array.isArray(patch.aboutContent?.stats) && patch.aboutContent.stats.length > 0
          ? patch.aboutContent.stats.map((s) => ({ ...s }))
          : base.aboutContent.stats.map((s) => ({ ...s })),
    },
    wholesaleContent: {
      ...base.wholesaleContent,
      ...(patch.wholesaleContent ?? {}),
      highlights:
        Array.isArray(patch.wholesaleContent?.highlights) &&
        patch.wholesaleContent.highlights.length > 0
          ? patch.wholesaleContent.highlights.map((h) => ({ ...h }))
          : base.wholesaleContent.highlights.map((h) => ({ ...h })),
      tiers:
        Array.isArray(patch.wholesaleContent?.tiers) && patch.wholesaleContent.tiers.length > 0
          ? patch.wholesaleContent.tiers.map((t) => ({ ...t }))
          : base.wholesaleContent.tiers.map((t) => ({ ...t })),
    },
    deletedSeedIds: mergedDeletedIds,
  };
}
