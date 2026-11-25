import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/newsreader/700.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { ensureSovanaBrowserData } from './lib/engineBridge';
import './styles/theme.css';

async function bootstrap(): Promise<void> {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root element #root not found in index.html');
  }

  let initError: Error | null = null;
  try {
    await ensureSovanaBrowserData();
  } catch (err) {
    initError = err instanceof Error ? err : new Error(String(err));
  }

  createRoot(rootEl).render(
    <StrictMode>
      <AppErrorBoundary
        initialError={initError}
        onReset={() => {
          window.location.reload();
        }}
      >
        <App />
      </AppErrorBoundary>
    </StrictMode>,
  );
}

void bootstrap();
