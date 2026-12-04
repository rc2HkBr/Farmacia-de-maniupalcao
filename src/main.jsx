import React from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from './utils/theme.js';
import { migrateLegacyKeys } from './utils/storageKeys.js';
import { App } from './App.jsx';

migrateLegacyKeys();
initTheme();

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker.getRegistration('/').then((registration) => {
      if (registration?.active?.scriptURL === new URL('/sw.js', window.location.origin).href) {
        return registration.unregister();
      }
    }).catch(() => {});
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}

createRoot(document.getElementById('root')).render(<App />);
