import './app/schema-policy';
import { createRoot } from 'react-dom/client';
import Atlas from './components/workspace/Atlas';
import { initAppInstall } from './lib/appInstall';
import { restoreDeletionReturn } from './lib/auth/supabase';
import './app/globals.css';
import './app/workspace.css';
import './app/polish.css';
import './components/workspace/beginner-entry.css';
import './app/interface.css';
import './app/atlas-editorial.css';
import './app/mobile.css';
import './components/workspace/responsive-workspace.css';
import './components/workspace/refined-academic.css';
import './components/workspace/interactive-controls.css';

if (import.meta.env.VITE_DELETION_PREVIEW === 'true') restoreDeletionReturn();
initAppInstall();
createRoot(document.getElementById('root')!).render(<Atlas />);
