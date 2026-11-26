import './styles/fonts.css';
import '@fontsource/lxgw-wenkai-tc/vietnamese-400.css';
import '@fontsource/lxgw-wenkai-tc/latin-400.css';
import '@fontsource/lxgw-wenkai-tc/latin-ext-400.css';
import '@fontsource/lxgw-wenkai-tc/vietnamese-700.css';
import '@fontsource/lxgw-wenkai-tc/latin-700.css';
import '@fontsource/lxgw-wenkai-tc/latin-ext-700.css';
import '@fontsource/water-brush/vietnamese-400.css';
import '@fontsource/water-brush/latin-400.css';
import '@fontsource/water-brush/latin-ext-400.css';
import '@fontsource/jetbrains-mono/vietnamese-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { applySacredThemeToDocument, readStoredTheme } from './lib/theme';
import './styles/theme.css';

applySacredThemeToDocument(readStoredTheme(), false);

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
