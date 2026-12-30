import webConfig from '../../firebase.web.json';

/** Works with a test database on this computer instead of the real one */
export const isDemo = import.meta.env.VITE_CMS_DEMO === '1';
export const firebaseConfig = isDemo ? { projectId: 'demo-ella', apiKey: 'demo', authDomain: 'demo-ella.firebaseapp.com' } : webConfig;
export const isConnected = firebaseConfig.projectId !== '';
