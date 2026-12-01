import React from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from '../utils/theme.js';
import { AdminApp } from './AdminApp.jsx';

initTheme();

createRoot(document.getElementById('admin-root')).render(<AdminApp />);
