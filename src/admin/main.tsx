import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '../fonts';
import '../index.css';
import './admin.css';
import { isConnected } from './config';

const Gate = lazy(() => import('./Gate'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isConnected ? (
      <BrowserRouter basename="/admin"><Suspense fallback={null}><Gate /></Suspense></BrowserRouter>
    ) : (
      <main className="cms-message">
        <h1>Edit the website</h1>
        <p>The editor is not connected to Firebase yet. The steps are in docs/cms.md.</p>
      </main>
    )}
  </StrictMode>,
);
