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
 * Safely merges partial SiteContent updates without clobbering untouched hero, banner, or vertical fields.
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
  };
}
