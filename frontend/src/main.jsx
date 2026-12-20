import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { applyAccentPreset, getSavedAccentPreset } from './utils/accent';

// Apply saved runtime accent ramp using literal OKLCH values (BoardUI rule)
applyAccentPreset(getSavedAccentPreset());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
