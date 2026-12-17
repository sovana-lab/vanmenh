import './styles/fonts.css';
import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { initZeroPiiAnalytics } from './lib/analytics';
import { recordSanctuaryEvent, updateSanctuaryDiag } from './lib/stageAnchor';
import { applyReadingPrefsToDocument, readStoredReadingPrefs } from './lib/readingPrefs';
import { applySacredThemeToDocument, readStoredTheme } from './lib/theme';
import './styles/print.css';

// One-shot recovery if an already-open Zalo/Safari tab hits a stale lazy chunk hash after deploy
const PRELOAD_RELOAD_KEY = 'vanmenh.preloadReloaded.v1';
window.addEventListener('vite:preloadError', (event) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    if (window.sessionStorage.getItem(PRELOAD_RELOAD_KEY) !== '1') {
      window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
      event.preventDefault();
      recordSanctuaryEvent('vite:preloadError', 'Reloading once to fetch updated chunk');
      window.location.reload();
    }
  } catch {
    // Storage unavailable: let the error surface to ChunkErrorBoundary without a reload loop
  }
});

// Clear one-shot reload flag once boot succeeds cleanly
try {
  window.sessionStorage.removeItem(PRELOAD_RELOAD_KEY);
} catch {
  // Ignore private-mode storage denials
}

// Log loaded local font families into zero-network diagnostics once ready
if (typeof document !== 'undefined' && document.fonts?.ready) {
  void document.fonts.ready.then(() => {
    const loaded = new Set<string>();
    document.fonts.forEach((f) => {
      if (f.status === 'loaded') {
        loaded.add(f.family.replace(/^['"]|['"]$/g, ''));
      }
    });
    updateSanctuaryDiag({ fontsLoaded: [...loaded].sort() });
  });
}

applySacredThemeToDocument(readStoredTheme(), false);
applyReadingPrefsToDocument(readStoredReadingPrefs(), false);
initZeroPiiAnalytics();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <AppErrorBoundary
      onReset={() => {
        window.location.reload();
      }}
    >
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const registerSw = () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Non-fatal in private browsing or restricted WebViews
    });
  };
  if (document.readyState === 'complete') {
    registerSw();
  } else {
    window.addEventListener('load', registerSw, { once: true });
  }
}
