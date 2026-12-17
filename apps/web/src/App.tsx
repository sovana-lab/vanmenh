import { Suspense, useCallback, useEffect, useState } from 'react';
import { ChunkErrorBoundary } from './components/ChunkErrorBoundary';
import { EastApp } from './east/EastApp';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { useRouteHead } from './lib/routeHead';
import { resolveRoute, WEST_APP_PATH, type AppRoute } from './lib/router';
import { scrollWithReducedMotion } from './lib/scroll';

// Lazy-loaded strictly on /en/west* so 0 KB of WestApp or west.css enters the East bundle
const WestApp = lazyWithRetry(() => import('./west/WestApp'));

function resolveWindowRoute(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const resolved = resolveRoute(
    window.location.pathname,
    window.location.search,
    window.location.hash,
  );
  if (resolved.redirectUrl) {
    window.history.replaceState(null, '', resolved.redirectUrl);
  }
  return resolved.route;
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveWindowRoute());
  useRouteHead(route);

  const applyPath = useCallback((nextPath?: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (nextPath) {
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (current !== nextPath) {
        if (replace) {
          window.history.replaceState(null, '', nextPath);
        } else {
          window.history.pushState(null, '', nextPath);
        }
      }
    }
    const nextRoute = resolveWindowRoute();
    setRoute(nextRoute);
    scrollWithReducedMotion(window, { top: 0 });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveWindowRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (route === 'west') {
    return (
      <ChunkErrorBoundary fallbackTitle="Không thể tải không gian Chiêm Tinh Phương Tây">
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              style={{
                minHeight: '100dvh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#0a0e18',
                color: '#f3efe4',
                fontFamily: 'system-ui, sans-serif',
              }}
            >
              Loading Sovana West Astrolabe…
            </div>
          }
        >
          <WestApp onSwitchToEast={() => applyPath('/')} />
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  return (
    <EastApp
      route={route}
      onNavigatePath={applyPath}
      onOpenWest={() => applyPath(WEST_APP_PATH)}
    />
  );
}

export { App as RootRouter };
export default App;
