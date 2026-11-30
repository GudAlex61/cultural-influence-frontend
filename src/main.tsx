import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { ARTWORK_PUBLIC_DEMO, artworkAssetUrl } from './config/artwork-environment';
import { Provider } from 'react-redux';
import { artworkStore } from './store';
import 'bootstrap/dist/css/bootstrap.min.css';
import './artwork_excerpts.css';
import { ArtworkExcerptsApp } from './ArtworkExcerptsApp';

// Pages has no SPA server: hash routes survive direct links and F5 on static hosting.
const Router = ARTWORK_PUBLIC_DEMO ? HashRouter : BrowserRouter;
createRoot(document.getElementById('root')!).render(
  <StrictMode><Provider store={artworkStore}><Router><ArtworkExcerptsApp /></Router></Provider></StrictMode>,
);
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(artworkAssetUrl('artwork-sw.js'))
      .catch((error: unknown) => console.error('Регистрация PWA:', error));
  });
}
