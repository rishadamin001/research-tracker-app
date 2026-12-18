import { deletionEnabled } from '@/lib/auth/deletion-config';
import { PrivacyContact } from './PrivacyContact';
import { useState } from 'react';
import { Database, Download, LockKeyhole } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { journeyKey } from '@/lib/atlas-journey';
import { beginnerSessionKey } from '@/lib/beginner-exploration';
import { External } from '@/components/shared/External';
import { BackupStatus } from './BackupStatus';
import { appVersion } from '@/lib/backup';
import { useMobileViewport } from '@/components/workspace/mobileViewport';

export function PrivacyData({ backupDate, onBackup }: { backupDate: string; onBackup: () => void }) {
  const buildCommit = document.querySelector<HTMLMetaElement>('meta[name="atlas-build-commit"]')?.content;
  const [storage, setStorage] = useState('');
  const [busy, setBusy] = useState(false);
  const [clearJourney, setClearJourney] = useState(false);
  const [journeyNotice, setJourneyNotice] = useState('');
  const mobile = useMobileViewport();

  async function checkStorage(protect: boolean) {
    setBusy(true);
    try {
      const manager = navigator.storage;
      const estimate = await manager?.estimate?.();
      const persistent = protect ? await manager?.persist?.() : await manager?.persisted?.();
      const usage = estimate?.usage == null ? '' : ` Browser estimate for this site: ${(estimate.usage / 1048576).toFixed(2)} MB used${estimate.quota ? ` of ${(estimate.quota / 1048576).toFixed(0)} MB available (${(estimate.usage / estimate.quota * 100).toFixed(1)}%)` : ''}.`;
      const status = persistent === true ? 'The browser reports persistent storage.' : persistent === false
        ? 'The browser can reclaim this site’s storage. Keep a downloaded backup.'
        : 'Storage protection status is unavailable in this browser.';
      setStorage(`${status}${usage}`);
    } catch { setStorage('Storage details are unavailable. Download a backup to keep a separate copy.'); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Privacy &amp; data</h1><p>See what stays in your browser and what is shared when you use a scholarly lookup.</p></div></div>
    <section className="panel"><h2><LockKeyhole size={18} aria-hidden="true" /> Stored on this device</h2>
      <p>Projects, screening decisions, evidence notes, drafts, budgets, and preferences are stored in this browser. Atlas has no required sign-in or app analytics. Opening the published site contacts its host, GitHub Pages.</p>
      <details className="mobile-privacy-detail" open={mobile ? undefined : true}>
        <summary>Search, draft and recovery details</summary>
      <p>Named Library collections save filter criteria in this browser. Remove them from the collection controls. Paper search without a project keeps the last 50 search records in this browser, including entered terms, filters, and provider response details. Use Clear search history in Paper search to remove them. Project search logs stay with the project and its backup.</p>
      <p>Evidence Desk remembers each project's last source search and screening filter in this browser. Clear source filters or delete the project to remove those settings.</p>
      <p>My projects shows the time of the last successful backup file check in this browser. The date applies to the copy you selected.</p>
      <p>Atlas Journey stores draft decisions, saved paper records and submitted search history in this browser. Your draft stays separate from project backups until you transfer it to a project. Journal Match drafts stay in the selected project; only your explicitly submitted query and requested ISSN lookups go to OpenAlex.</p>
      <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setClearJourney(true)}>Clear Atlas Journey draft</button>
      {journeyNotice && <p role="status">{journeyNotice}</p>}
      {clearJourney && <AtlasDialog title="Clear Atlas Journey draft?" onClose={() => setClearJourney(false)} description="This removes the draft decisions, selected papers and search history from this browser. Projects and backups are kept.">
        <div className="button-row"><button className="button secondary" data-initial-focus onClick={() => setClearJourney(false)}>Keep draft</button><button className="button danger" onClick={() => {
          try {
            localStorage.removeItem(journeyKey); sessionStorage.removeItem(beginnerSessionKey);
            setJourneyNotice('Atlas Journey draft cleared.');
          } catch { setJourneyNotice('Browser storage could not be cleared.'); }
          setClearJourney(false);
        }}>Clear draft</button></div>
      </AtlasDialog>}
      <p>Question drafts, committed revisions, and bounded project history stay on this device. Atlas Library groups project references locally. Recovery snapshots retain up to eight earlier workspaces within a shared 10 MB limit; they can contain deleted projects and earlier private notes until rotated out or cleared. Review or clear snapshots under My projects. Clearing this site’s browser data also removes them. They are not off-device backups.</p>
      <h3>PDFs and page notes</h3><p>PDF attachments and Atlas Reader page notes are stored in this browser. Download saved notes in Reader to keep a separate copy. Notes belong to the exact PDF file, and project backups do not include them.</p>
      </details>
      {import.meta.env.VITE_ACCOUNT_FEATURES_ENABLED==='true' && <><h3>Optional online storage</h3><p>Opening sign-in contacts Google. After sign-in the Atlas server keeps your account identity and a revocable session. Only projects you explicitly upload or save online are sent to private server storage. The server operator can technically read those files. Account deletion removes the active server records. Downloaded exports, device copies and independent backups have their own retention.</p></>}
      <h3>Sent when you use a lookup</h3>
      {import.meta.env.VITE_SUPABASE_AUTH_ENABLED === 'true' && <><h3>Google sign-in and private profile</h3><p>Google and Supabase process your name, email, Google ID and avatar information. Supabase manages your sessions. Supabase saves your profile edits for use across devices. Export your profile or hide this browser’s activity from My Profile. Projects, recent project history and lessons stay on this device.</p><p>Signing out and clearing browser data leave your online profile intact. {deletionEnabled ? <a href="#account-deletion">Delete account</a> : 'Self-service account deletion is unavailable on this site.'}</p></>}
      <ul>
        <li>Literature keywords and supported filters go to the provider you select: OpenAlex, Europe PMC or Crossref. Results can include public abstract metadata saved with a reference.</li>
        <li>Work identifiers and journal ISSNs go to OpenAlex for related-work, journal and open-access lookups. DOIs go to Crossref for bibliographic checks.</li>
        <li>Google Scholar, PubMed, ResearchGate and Semantic Scholar search links send your query when you open their sites; they do not import results. Other external links open the provider’s site. Calendar links send the event details you choose to add.</li>
      </ul>
      <p>Scholar searches send names, institution queries and filters to OpenAlex or ROR. Optional online search suggestions send typed terms to OpenAlex. Conference Finder downloads a public catalogue. Your tracker and checklists stay in this browser.</p>
      <p>Keep private notes, participant identifiers, and manuscript text out of scholarly searches. Downloaded backups and exports can contain your private project notes.</p>
      <p>Atlas does not use product analytics, advertising trackers, or marketing cookies in this release. External services, including Europe PMC, apply their own privacy and retention policies and receive ordinary connection information such as IP address and browser details. Their processing may take place outside your country. Private notes and section drafts are not sent to an AI or document-conversion service.</p>
      <h3>Third-party policies</h3><div className="button-row"><External href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy</External><External href="https://openalex.org/OpenAlex_privacy_policy.pdf">OpenAlex privacy</External><External href="https://www.crossref.org/privacy/">Crossref privacy</External></div>
      <h3>Deletion and retention</h3><p>Use My projects to delete a project. Browser site-data controls remove this origin’s workspace and preferences; downloaded backups remain on your device until you delete them. Atlas has no central copy of your research to recover. This public deployment has no Atlas-operated logging server; hosting and lookup providers apply their own policies.</p>
    </section>
    <section className="panel"><h2><Database size={18} aria-hidden="true" /> Backups and browser storage</h2>
      <BackupStatus date={backupDate} />
      <div className="button-row"><button type="button" className="button" onClick={onBackup}><Download size={16} aria-hidden="true" /> Download backup</button>
        <button type="button" className="button secondary" onClick={() => void checkStorage(false)} disabled={busy}>Check storage</button>
        <button type="button" className="button secondary" onClick={() => void checkStorage(true)} disabled={busy || !navigator.storage?.persist}>Ask browser to protect storage</button></div>
      {storage && <p role="status">{storage}</p>}
      <p>The estimate covers this site’s browser storage, including cached files. Storage protection is a browser decision. Your working projects use normal browser storage. To protect a downloaded copy with a passphrase, open <a href="#projects">My projects</a> and choose Download encrypted backup.</p>
      <h3>Moving to another device or website address?</h3><ol><li>Download a backup here before you leave.</li><li>Open Research Atlas at your destination and choose My projects → Import backup.</li><li>Review the source, project and reference counts, then import as new copies.</li></ol><p>Each website origin has separate storage. A new domain cannot read projects saved at the old address. No domain move is currently configured.</p>
    </section>
    <section className="panel" aria-labelledby="atlas-about"><h2 id="atlas-about">About Research Atlas</h2>
      <p>Version {appVersion}</p>
      {buildCommit && <p>Build commit <code style={{overflowWrap:'anywhere'}}>{buildCommit}</code></p>}
      <p>Updated 18 December 2026. Research Atlas is maintained through the <External href="https://github.com/rishadamin001/research-tracker-app">rishadamin001/research-tracker-app repository</External>. Policy changes are recorded there.</p><p><a href="#terms">Terms &amp; limitations</a> · <a href="#support">Support &amp; recovery</a></p><p>For support or privacy questions, use the repository’s public support channel with a general description only. Do not post participant data, private backups, manuscripts, or identifying details.</p><PrivacyContact /></section>
  </>;
}
