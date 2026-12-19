import {useStudyLabels} from '@/components/guided/studyLabels';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import { getInstallState, mayRecommendInstall, promptAppInstall, recordInstallRecommendation, subscribeToInstall } from '@/lib/appInstall';

export function InstallRecommendation({ enabled }: { enabled: boolean }) {
  const studyLabel=useStudyLabels();
  const state = useSyncExternalStore(subscribeToInstall, getInstallState);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (enabled && state === 'available' && mayRecommendInstall() && recordInstallRecommendation()) setVisible(true);
  }, [enabled, state]);

  if (!enabled || !visible || state !== 'available') return null;
  return <section className="panel" aria-label={studyLabel("Take Research Atlas with you")}>
    <h2>{studyLabel("Take Research Atlas with you")}</h2>
    <p>Install Research Atlas for quick access from your home screen.</p>
    <div className="button-row">
      <button type="button" className="button secondary" onClick={() => { setVisible(false); void promptAppInstall(); }}><Download size={16} aria-hidden="true" />{studyLabel("Install app")}</button>
      <button type="button" className="button secondary" onClick={() => setVisible(false)}>{studyLabel("Maybe later")}</button>
    </div>
  </section>;
}

export function InstallApp() {
  const studyLabel=useStudyLabels();
  const state = useSyncExternalStore(subscribeToInstall, getInstallState);
  const [notice, setNotice] = useState('');

  async function install() {
    const result = await promptAppInstall();
    setNotice(result === 'unavailable' ? 'Use your browser’s installation menu to continue.' : '');
  }

  return <section className="panel" aria-labelledby="install-atlas-title">
    <h2 id="install-atlas-title">{studyLabel("Install Research Atlas")}</h2>
    <p>Open the workspace from your home screen or desktop. Live literature searches and external links need an internet connection.</p>
    {state === 'available' && <button type="button" className="button secondary" onClick={install}><Download size={16} />{studyLabel("Install app")}</button>}
    {state === 'installed' && <p role="status">{studyLabel("Research Atlas is installed in this browser.")}</p>}
    {state === 'manual' && <p>Look for <strong>{studyLabel("Install app")}</strong> or <strong>{studyLabel("Add to Home Screen")}</strong> in your browser menu. On iPhone or iPad, use Safari’s <strong>Share → Add to Home Screen</strong>.</p>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
