import type { AppView } from '../types/agro';

export const VIEW_TO_PATH: Record<AppView, string> = {
  home: '/',
  about: '/about',
  seeds: '/seeds',
  fertilizers: '/fertilizers',
  'crop-protection': '/crop-protection',
  equipment: '/equipment',
  organic: '/organic',
  services: '/services',
  wholesale: '/wholesale',
  'become-dealer': '/become-dealer',
  contact: '/contact',
  admin: '/admin',
};

const PATH_TO_VIEW: Record<string, AppView> = Object.entries(VIEW_TO_PATH).reduce(
  (acc, [view, path]) => {
    acc[path] = view as AppView;
    return acc;
  },
  {} as Record<string, AppView>
);

export function normalizePathname(pathname: string): string {
  const raw = (pathname || '/').split('?')[0].split('#')[0].trim().toLowerCase();
  if (!raw || raw === '/') return '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.length > 1 ? withLeading.replace(/\/+$/, '') : '/';
}

export function getPathForView(view: AppView): string {
  return VIEW_TO_PATH[view] ?? '/';
}

/**
 * Resolves any URL pathname to an AppView.
 * Implements catch-all fallback (path="*") returning 'home' so unmatched paths never render a blank screen.
 */
export function parseRoutePathname(pathname: string): { view: AppView; matched: boolean } {
  const normalized = normalizePathname(pathname);
  const direct = PATH_TO_VIEW[normalized];
  if (direct) {
    return { view: direct, matched: true };
  }
  return { view: 'home', matched: false };
}
