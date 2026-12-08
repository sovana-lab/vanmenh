export type AppRoute = 'landing' | 'studio' | 'agents' | 'west';

export const EAST_STUDIO_PATH = '/vi/east';
export const WEST_APP_PATH = '/en/west';

export function normalizePathname(pathname: string): string {
  const cleaned = pathname.trim().replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function hasLegacyStudioParams(search: string, hash: string): boolean {
  const s = search.trim().replace(/^\?/, '');
  if (s) {
    const sp = new URLSearchParams(s);
    if (
      sp.has('tab') ||
      sp.has('step') ||
      sp.has('realm') ||
      sp.has('demo') ||
      sp.has('y') ||
      sp.has('name') ||
      sp.has('loc')
    ) {
      return true;
    }
  }
  const h = hash.trim().replace(/^[#?]+/, '');
  if (h) {
    const hp = new URLSearchParams(h);
    if (
      hp.has('name') ||
      hp.has('y') ||
      hp.has('step') ||
      hp.has('realm') ||
      hp.has('tab') ||
      hp.has('loc')
    ) {
      return true;
    }
  }
  return false;
}

export function resolveRoute(
  pathname: string,
  search = '',
  hash = '',
): { route: AppRoute; redirectUrl: string | null } {
  const norm = normalizePathname(pathname);
  const lower = norm.toLowerCase();

  if (lower === '/agents') {
    return { route: 'agents', redirectUrl: null };
  }

  if (lower === WEST_APP_PATH || lower.startsWith(`${WEST_APP_PATH}/`)) {
    return { route: 'west', redirectUrl: null };
  }

  if (lower === EAST_STUDIO_PATH || lower.startsWith(`${EAST_STUDIO_PATH}/`)) {
    return { route: 'studio', redirectUrl: null };
  }

  if (lower === '/app' || lower.startsWith('/app/')) {
    const suffix = norm.slice('/app'.length);
    return {
      route: 'studio',
      redirectUrl: `${EAST_STUDIO_PATH}${suffix}${search}${hash}`,
    };
  }

  if (lower === '/' && hasLegacyStudioParams(search, hash)) {
    return {
      route: 'studio',
      redirectUrl: `${EAST_STUDIO_PATH}${search}${hash}`,
    };
  }

  return { route: 'landing', redirectUrl: null };
}

export function navigateApp(path: string, replace = false): void {
  if (typeof window === 'undefined') return;
  if (replace) {
    window.history.replaceState(null, '', path);
  } else {
    window.history.pushState(null, '', path);
  }
  if (typeof PopStateEvent === 'function') {
    window.dispatchEvent(new PopStateEvent('popstate'));
  } else {
    window.dispatchEvent(new Event('popstate'));
  }
}
