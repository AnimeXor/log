import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// only the subsets the content uses: Latin, Latin-ext (symbols such as ≈ and →) and Greek (Σ, α, β)
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/inter/greek-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-ext-500.css';
import '@fontsource/inter/greek-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-ext-600.css';
import '@fontsource/inter/greek-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-ext-700.css';
import '@fontsource/inter/greek-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/inter/latin-ext-800.css';
import '@fontsource/inter/greek-800.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/archivo/latin-ext-700.css';
import '@fontsource/archivo/latin-800.css';
import '@fontsource/archivo/latin-ext-800.css';
import './styles/global.css';
import { App } from './App';
import { StoreProvider } from './shell/store';
import { AppBoundary } from './shell/AppBoundary';
import { bootHot } from './shell/hot';

bootHot(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppBoundary>
        <StoreProvider>
          <App />
        </StoreProvider>
      </AppBoundary>
    </StrictMode>,
  ),
);
