import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import store from './store';
import AppRoutes from './routes/AppRoutes';
import ToastContainer from './components/ToastContainer';
import InstallAppPrompt from './components/InstallAppPrompt';
import ThemeSync from './components/ThemeSync';
import './index.css';

const hasFirebaseConfig = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  import.meta.env.VITE_FIREBASE_STORAGE_BUCKET &&
  import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID &&
  import.meta.env.VITE_FIREBASE_APP_ID
);

if (hasFirebaseConfig) {
  import('./services/firebase');
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Failed to register LakshyaCo PWA service worker', error);
    });
  });
}

// The platform is light-only. Clear any preference saved by older builds.
localStorage.removeItem('darkMode');
document.documentElement.classList.remove('dark');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ThemeSync />
        <AppRoutes />
        <ToastContainer />
        <InstallAppPrompt />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
