import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts';
import '../index.css';
import PreviewSite from './PreviewSite';

createRoot(document.getElementById('root')!).render(<StrictMode><PreviewSite /></StrictMode>);
