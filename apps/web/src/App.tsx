import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { EastApp } from './east/EastApp';
import { resolveRoute, WEST_APP_PATH, type AppRoute } from './lib/router';

// Lazy-loaded strictly on /en/west* so 0 KB of WestApp or west.css enters the East bundle
const WestApp = lazy(() => import('./west/WestApp'));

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <Suspense
        fallback={
          <div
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
