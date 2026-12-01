import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { App } from './app/App';

// The installed app's name and shortcuts follow the phone's language.
if ((navigator.language ?? '').toLowerCase().startsWith('es'))
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', '/manifest.es.webmanifest');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
