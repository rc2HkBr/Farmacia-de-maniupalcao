import React from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from './utils/theme.js';
import { App } from './App.jsx';

initTheme();

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(<App />);
