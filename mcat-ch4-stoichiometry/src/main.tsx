import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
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
