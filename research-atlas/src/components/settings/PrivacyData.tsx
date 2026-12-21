import {useGuided} from '../guided/context';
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
  const {bn,help}=useGuided();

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
      setStorage(bn ? [(persistent===true?'ব্রাউজার তথ্য ধরে রাখবে।':persistent===false?'ব্রাউজার তথ্য সরাতে পারে। ব্যাকআপ রাখুন।':'সুরক্ষার তথ্য পাওয়া যায়নি।'),estimate?.usage==null?'':`ব্যবহার প্রায় ${(estimate.usage / 1048576).toFixed(2)} এমবি।`].join(' '):`${status}${usage}`);
    } catch { setStorage(bn?'জায়গার তথ্য পাওয়া যায়নি। আলাদা ব্যাকআপ রাখুন।':'Storage details are unavailable. Download a backup to keep a separate copy.'); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><span className="eyebrow">{bn?"আপনার কাজের জায়গা":"YOUR WORKSPACE"}</span><h1>{bn?"গোপনীয়তা ও তথ্য":"Privacy & data"}</h1><p>{bn?"কী ব্রাউজারে থাকে আর খোঁজার সময় কী পাঠানো হয় দেখুন।":"See what stays in your browser and what is shared when you use a scholarly lookup."}</p></div></div>
    {help&&<p lang="bn">প্রকল্প এই ব্রাউজারে থাকে। অনুসন্ধানের শব্দ বাইরে যায়। ডিভাইস বদলানোর আগে ব্যাকআপ নিন।</p>}
    <section className="panel"><h2><LockKeyhole size={18} aria-hidden="true" /> {bn?"এই ডিভাইসে যা থাকে":"Stored on this device"}</h2>
      <p>{bn?"প্রকল্প, বাছাইয়ের সিদ্ধান্ত, প্রমাণের নোট, খসড়া, বাজেট ও পছন্দ এই ব্রাউজারে থাকে। সাইন ইন বাধ্যতামূলক নয়। অ্যাটলাস ব্যবহার বিশ্লেষণ করে না। প্রকাশিত সাইট খুললে হোস্ট GitHub Pages-এর সঙ্গে যোগাযোগ হয়।":"Projects, screening decisions, evidence notes, drafts, budgets, and preferences are stored in this browser. Atlas has no required sign-in or app analytics. Opening the published site contacts its host, GitHub Pages."}</p>
      <details className="mobile-privacy-detail" open={mobile ? undefined : true}>
        <summary>{bn?"অনুসন্ধান, খসড়া ও তথ্য ফেরানোর নিয়ম":"Search, draft and recovery details"}</summary>
      <p>{bn?"লাইব্রেরির নাম দেওয়া সংগ্রহের বাছাইয়ের শর্ত ব্রাউজারে থাকে। সংগ্রহের মেনু থেকে মুছুন। প্রকল্প ছাড়া গবেষণাপত্র খুঁজলে শেষ ৫০টি অনুসন্ধানের শব্দ, ফিল্টার ও সেবাদাতার উত্তরের বিবরণ ব্রাউজারে থাকে। মুছতে গবেষণাপত্র খোঁজার পাতায় আগের অনুসন্ধান মুছুন। প্রকল্পের অনুসন্ধান প্রকল্প ও তার ব্যাকআপে থাকে।":"Named Library collections save filter criteria in this browser. Remove them from the collection controls. Paper search without a project keeps the last 50 search records in this browser, including entered terms, filters, and provider response details. Use Clear search history in Paper search to remove them. Project search logs stay with the project and its backup."}</p>
      <p>{bn?"প্রমাণের পাতায় প্রতি প্রকল্পের শেষ উৎস অনুসন্ধান ও বাছাইয়ের ফিল্টার ব্রাউজারে থাকে। এগুলো সরাতে উৎসের ফিল্টার সাফ করুন বা প্রকল্প মুছুন।":"Evidence Desk remembers each project's last source search and screening filter in this browser. Clear source filters or delete the project to remove those settings."}</p>
      <p>{bn?"আমার প্রকল্প পাতায় এই ব্রাউজারে আপনার বেছে নেওয়া ব্যাকআপ ফাইল শেষবার সফলভাবে যাচাইয়ের সময় দেখায়।":"My projects shows the time of the last successful backup file check in this browser. The date applies to the copy you selected."}</p>
      <p>{bn?"অ্যাটলাস যাত্রার সিদ্ধান্ত, সংরক্ষিত গবেষণাপত্রের তথ্য ও অনুসন্ধান ব্রাউজারে থাকে। প্রকল্পে না নেওয়া পর্যন্ত এই খসড়া প্রকল্পের ব্যাকআপে যায় না। জার্নাল মেলানোর খসড়া নির্বাচিত প্রকল্পে থাকে। নিজে পাঠানো প্রশ্ন ও যাচাইয়ের জন্য বেছে নেওয়া ISSN-ই শুধু OpenAlex-এ যায়।":"Atlas Journey stores draft decisions, saved paper records and submitted search history in this browser. Your draft stays separate from project backups until you transfer it to a project. Journal Match drafts stay in the selected project; only your explicitly submitted query and requested ISSN lookups go to OpenAlex."}</p>
      <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setClearJourney(true)}>{bn?"অ্যাটলাস যাত্রার খসড়া মুছুন":"Clear Atlas Journey draft"}</button>
      {journeyNotice && <p role="status">{journeyNotice}</p>}
      {clearJourney && <AtlasDialog title={bn?"অ্যাটলাস যাত্রার খসড়া মুছবেন?":"Clear Atlas Journey draft?"} closeLabel={bn?"বন্ধ করুন":"Close"} onClose={() => setClearJourney(false)} description={bn?"এই ব্রাউজার থেকে খসড়া সিদ্ধান্ত, বাছাই করা গবেষণাপত্র ও অনুসন্ধান মুছবে। প্রকল্প ও ব্যাকআপ থাকবে।":"This removes the draft decisions, selected papers and search history from this browser. Projects and backups are kept."}>
        <div className="button-row"><button className="button secondary" data-initial-focus onClick={() => setClearJourney(false)}>{bn?"খসড়া রাখুন":"Keep draft"}</button><button className="button danger" onClick={() => {
          try {
            localStorage.removeItem(journeyKey); sessionStorage.removeItem(beginnerSessionKey);
            setJourneyNotice(bn?'খসড়া মুছেছে।':'Atlas Journey draft cleared.');
          } catch { setJourneyNotice(bn?'তথ্য মোছা যায়নি।':'Browser storage could not be cleared.'); }
          setClearJourney(false);
        }}>{bn?"খসড়া মুছুন":"Clear draft"}</button></div>
      </AtlasDialog>}
      <p>{bn?"প্রশ্নের খসড়া, সংরক্ষিত পরিবর্তন ও প্রকল্পের সীমিত ইতিহাস এখানে থাকে। লাইব্রেরি এখানেই উৎসগুলো সাজায়। মোট ১০ এমবির মধ্যে সর্বোচ্চ আটটি পুরোনো কপি থাকে। মুছে দেওয়া প্রকল্প বা ব্যক্তিগত নোটও প্রতিস্থাপন বা মোছার আগে পর্যন্ত সেগুলোতে থাকতে পারে। আমার প্রকল্প থেকে দেখুন বা মুছুন। ব্রাউজারের সাইটের তথ্য মুছলেও এগুলো মুছে যাবে। ডিভাইসের বাইরে আর কোনো কপি এতে তৈরি হয় না।":"Question drafts, committed revisions, and bounded project history stay on this device. Atlas Library groups project references locally. Recovery snapshots retain up to eight earlier workspaces within a shared 10 MB limit; they can contain deleted projects and earlier private notes until rotated out or cleared. Review or clear snapshots under My projects. Clearing this site’s browser data also removes them. They are not off-device backups."}</p>
      <h3>{bn?"পিডিএফ ও পাতার নোট":"PDFs and page notes"}</h3><p>{bn?"পিডিএফ ও তার প্রতিটি পাতার নোট ব্রাউজারে থাকে। আলাদা কপির জন্য রিডার থেকে নোট ডাউনলোড করুন। নোট কেবল ওই নির্দিষ্ট ফাইলের সঙ্গে যুক্ত। প্রকল্পের ব্যাকআপে এগুলো থাকে না।":"PDF attachments and Atlas Reader page notes are stored in this browser. Download saved notes in Reader to keep a separate copy. Notes belong to the exact PDF file, and project backups do not include them."}</p>
      </details>
      {import.meta.env.VITE_ACCOUNT_FEATURES_ENABLED==='true' && <><h3>{bn?"ইচ্ছা করলে অনলাইনে রাখুন":"Optional online storage"}</h3><p>{bn?"সাইন ইন খুললেই Google-এর সঙ্গে যোগাযোগ হয়। সাইন ইন করলে অ্যাটলাস সার্ভারে পরিচয় ও বাতিলযোগ্য সেশন থাকে। নিজে আপলোড বা অনলাইনে রাখা প্রকল্পই কেবল ব্যক্তিগত সার্ভার স্টোরেজে যায়। সার্ভার পরিচালকের পক্ষে ফাইল পড়া সম্ভব। অ্যাকাউন্ট মুছলে সক্রিয় রেকর্ড মোছে। ডাউনলোড, স্থানীয় কপি ও আলাদা ব্যাকআপ নিজ নিজ নিয়মে থাকে।":"Opening sign-in contacts Google. After sign-in the Atlas server keeps your account identity and a revocable session. Only projects you explicitly upload or save online are sent to private server storage. The server operator can technically read those files. Account deletion removes the active server records. Downloaded exports, device copies and independent backups have their own retention."}</p></>}
      <h3>{bn?"অনুসন্ধানে যা পাঠানো হয়":"Sent when you use a lookup"}</h3>
      {import.meta.env.VITE_SUPABASE_AUTH_ENABLED === 'true' && <><h3>{bn?"Google দিয়ে প্রবেশ ও ব্যক্তিগত প্রোফাইল":"Google sign-in and private profile"}</h3><p>{bn?"Google ও Supabase আপনার নাম, ইমেইল, Google আইডি ও ছবির তথ্য প্রক্রিয়া করে। Supabase সেশন সামলায় ও অন্য ডিভাইসে ব্যবহারের জন্য প্রোফাইলের পরিবর্তন রাখে। আমার প্রোফাইল থেকে কপি নিন বা এই ব্রাউজারের কাজ আড়াল করুন। প্রকল্প, সাম্প্রতিক কাজ ও পাঠ এই ডিভাইসেই থাকে।":"Google and Supabase process your name, email, Google ID and avatar information. Supabase manages your sessions. Supabase saves your profile edits for use across devices. Export your profile or hide this browser’s activity from My Profile. Projects, recent project history and lessons stay on this device."}</p><p>{bn?"সাইন আউট বা ব্রাউজারের তথ্য মুছলেও অনলাইন প্রোফাইল থাকে। এই সাইটে নিজে অ্যাকাউন্ট মোছার সুবিধা নেই।":"Signing out and clearing browser data leave your online profile intact. Self-service account deletion is unavailable on this site."}</p></>}
      <ul>
        <li>{bn?"প্রকল্পের বাজেট ও দরপত্র প্রকল্পের ব্যাকআপে থাকে। অনলাইনে প্রকল্প পাঠালে এগুলোও যায়। প্রমাণ খুঁজতে কেবল পর্যালোচিত শব্দ পাঠান।":"Budgets and quotations stay with the project, including in backups and any project upload you choose. Review cost search terms before sending them to the named source."}</li>
        <li>{bn?"রেফারেন্স ম্যানেজার ডিভাইসে কাজ করে। খুঁজলে শুধু DOI Crossref-এ বা PMID Europe PMC-তে পাঠানো হয়। সম্পূর্ণ ব্যাকআপে রেফারেন্স ও সংশোধন থাকে।":"Reference Manager works on this device. Look up sends the entered DOI to Crossref or PMID to Europe PMC. Full backups include standalone references, corrections and collections."}</li>
        <li>{bn?"খোঁজার শব্দ ও প্রযোজ্য ফিল্টার নির্বাচিত OpenAlex, Europe PMC বা Crossref-এ যায়। প্রকাশ্য সারসংক্ষেপের তথ্য উৎসের সঙ্গে রাখা হতে পারে।":"Literature keywords and supported filters go to the provider you select: OpenAlex, Europe PMC or Crossref. Results can include public abstract metadata saved with a reference."}</li>
        <li>{bn?"সম্পর্কিত গবেষণা, জার্নাল ও উন্মুক্ত কপি খুঁজতে কাজের পরিচিতি ও জার্নালের ISSN যায় OpenAlex-এ। উৎসের বিবরণ যাচাই করতে DOI যায় Crossref-এ।":"Work identifiers and journal ISSNs go to OpenAlex for related-work, journal and open-access lookups. DOIs go to Crossref for bibliographic checks."}</li>
        <li>{bn?"Google Scholar, PubMed, ResearchGate ও Semantic Scholar-এর অনুসন্ধান লিংক খুললে খোঁজার কথাটি পাঠানো হয়। ফল আমদানি হয় না। অন্য লিংকে সেবাদাতার সাইট খোলে। ক্যালেন্ডার লিংকে আপনার নির্বাচিত অনুষ্ঠানের তথ্য যায়।":"Google Scholar, PubMed, ResearchGate and Semantic Scholar search links send your query when you open their sites; they do not import results. Other external links open the provider’s site. Calendar links send the event details you choose to add."}</li>
      </ul>
      <p>{bn?"গবেষক ও প্রতিষ্ঠানের নাম ও ফিল্টার OpenAlex বা ROR-এ যায়। অনলাইন পরামর্শ চালু রাখলে লেখা শব্দ OpenAlex-এ যায়। সম্মেলন খুঁজতে প্রকাশ্য তালিকা ডাউনলোড হয়। আপনার ট্র্যাকার ও যাচাইতালিকা ব্রাউজারেই থাকে।":"Scholar searches send names, institution queries and filters to OpenAlex or ROR. Optional online search suggestions send typed terms to OpenAlex. Conference Finder downloads a public catalogue. Your tracker and checklists stay in this browser."}</p>
      <p>{bn?"খোঁজার সময় ব্যক্তিগত নোট, অংশগ্রহণকারীর পরিচয় বা পাণ্ডুলিপির লেখা দেবেন না। ডাউনলোড ও ব্যাকআপে ব্যক্তিগত নোট থাকতে পারে।":"Keep private notes, participant identifiers, and manuscript text out of scholarly searches. Downloaded backups and exports can contain your private project notes."}</p>
      <p>{bn?"এই সংস্করণে ব্যবহার বিশ্লেষণ, বিজ্ঞাপনের ট্র্যাকার বা বিপণনের কুকি নেই। Europe PMC-সহ বাইরের সেবাদাতারা নিজস্ব গোপনীয়তা ও তথ্য রাখার নিয়ম মানে। তারা আইপি ঠিকানা ও ব্রাউজারের বিবরণ পায় এবং দেশের বাইরেও তথ্য প্রক্রিয়া করতে পারে। ব্যক্তিগত নোট ও খসড়া কৃত্রিম বুদ্ধিমত্তা বা নথি রূপান্তরের সেবায় পাঠানো হয় না।":"Atlas does not use product analytics, advertising trackers, or marketing cookies in this release. External services, including Europe PMC, apply their own privacy and retention policies and receive ordinary connection information such as IP address and browser details. Their processing may take place outside your country. Private notes and section drafts are not sent to an AI or document-conversion service."}</p>
      <h3>{bn?"অন্য সেবার নীতি":"Third-party policies"}</h3><div className="button-row"><External href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">{bn?"GitHub-এর গোপনীয়তা":"GitHub privacy"}</External><External href="https://openalex.org/OpenAlex_privacy_policy.pdf">{bn?"OpenAlex-এর গোপনীয়তা":"OpenAlex privacy"}</External><External href="https://www.crossref.org/privacy/">{bn?"Crossref-এর গোপনীয়তা":"Crossref privacy"}</External></div>
      <h3>{bn?"তথ্য রাখা ও মোছা":"Deletion and retention"}</h3><p>{bn?"আমার প্রকল্প থেকে প্রকল্প মুছুন। ব্রাউজারে সাইটের তথ্য মুছলে এই ঠিকানার কাজ ও পছন্দ মুছবে। ডাউনলোড করা ব্যাকআপ নিজে না মোছা পর্যন্ত থাকবে। উদ্ধার করার মতো কেন্দ্রীয় কপি অ্যাটলাস রাখে না। প্রকাশ্য সাইটে অ্যাটলাসের নিজস্ব লগ সার্ভার নেই। হোস্ট ও অনুসন্ধান সেবার নিজস্ব নীতি আছে।":"Use My projects to delete a project. Browser site-data controls remove this origin’s workspace and preferences; downloaded backups remain on your device until you delete them. Atlas has no central copy of your research to recover. This public deployment has no Atlas-operated logging server; hosting and lookup providers apply their own policies."}</p>
    </section>
    <section className="panel"><h2><Database size={18} aria-hidden="true" /> {bn?"ব্যাকআপ ও ব্রাউজারের জায়গা":"Backups and browser storage"}</h2>
      <BackupStatus date={backupDate} />
      <div className="button-row"><button type="button" className="button" onClick={onBackup}><Download size={16} aria-hidden="true" /> {bn?"ব্যাকআপ ডাউনলোড করুন":"Download backup"}</button>
        <button type="button" className="button secondary" onClick={() => void checkStorage(false)} disabled={busy}>{bn?"জায়গা যাচাই করুন":"Check storage"}</button>
        <button type="button" className="button secondary" onClick={() => void checkStorage(true)} disabled={busy || !navigator.storage?.persist}>{bn?"তথ্য ধরে রাখার অনুরোধ করুন":"Ask browser to protect storage"}</button></div>
      {storage && <p role="status">{storage}</p>}
      <p>{bn?"হিসাবটি ক্যাশসহ এই সাইটের সব স্থানীয় তথ্যের। সুরক্ষার সিদ্ধান্ত ব্রাউজারের। প্রকল্প সাধারণ ব্রাউজার স্টোরেজে থাকে। গোপন বাক্য দিয়ে কপি সুরক্ষিত করতে":"The estimate covers this site’s browser storage, including cached files. Storage protection is a browser decision. Your working projects use normal browser storage. To protect a downloaded copy with a passphrase, open"} <a href="#projects">{bn?"আমার প্রকল্প":"My projects"}</a> {bn?"থেকে এনক্রিপ্ট করা ব্যাকআপ ডাউনলোড করুন।":"and choose Download encrypted backup."}</p>
      <h3>{bn?"ডিভাইস বা ওয়েব ঠিকানা বদলাবেন?":"Moving to another device or website address?"}</h3><ol><li>{bn?"আগে এখান থেকে ব্যাকআপ নিন।":"Download a backup here before you leave."}</li><li>{bn?"নতুন ঠিকানায় অ্যাটলাস খুলে আমার প্রকল্প → ব্যাকআপ আমদানি বাছুন।":"Open Research Atlas at your destination and choose My projects → Import backup."}</li><li>{bn?"উৎস, প্রকল্প ও তথ্যসূত্রের সংখ্যা যাচাই করে নতুন কপি হিসেবে আনুন।":"Review the source, project and reference counts, then import as new copies."}</li></ol><p>{bn?"প্রতিটি সাইটের তথ্য আলাদা। নতুন ডোমেইন পুরোনো ঠিকানার প্রকল্প পড়তে পারে না। এখন ডোমেইন বদলের কোনো ব্যবস্থা করা নেই।":"Each website origin has separate storage. A new domain cannot read projects saved at the old address. No domain move is currently configured."}</p>
    </section>
    <section className="panel" aria-labelledby="atlas-about"><h2 id="atlas-about">{bn?"রিসার্চ অ্যাটলাস পরিচিতি":"About Research Atlas"}</h2>
      <p>{bn?'সংস্করণ':'Version'} {appVersion}</p>
      {buildCommit && <p>{bn?"বিল্ড কমিট":"Build commit"} <code style={{overflowWrap:'anywhere'}}>{buildCommit}</code></p>}
      <p>{bn?"১৮ ডিসেম্বর ২০২৬ হালনাগাদ। রক্ষণাবেক্ষণ ও নীতির পরিবর্তন দেখুন":"Updated 18 December 2026. Research Atlas is maintained through the"} <External href="https://github.com/rishadamin001/research-tracker-app">{bn?"rishadamin001/research-tracker-app সংগ্রহশালায়":"rishadamin001/research-tracker-app repository"}</External>{bn?'।':'. Policy changes are recorded there.'}</p><p><a href="#terms">{bn?"শর্ত ও সীমা":"Terms & limitations"}</a> · <a href="#support">{bn?"সহায়তা ও পুনরুদ্ধার":"Support & recovery"}</a></p><p>{bn?"সহায়তা বা গোপনীয়তা নিয়ে প্রশ্ন থাকলে সংগ্রহশালার প্রকাশ্য সহায়তা পাতায় শুধু সাধারণ বিবরণ দিন। অংশগ্রহণকারীর তথ্য, ব্যক্তিগত ব্যাকআপ, পাণ্ডুলিপি বা পরিচয় দেবেন না।":"For support or privacy questions, use the repository’s public support channel with a general description only. Do not post participant data, private backups, manuscripts, or identifying details."}</p><PrivacyContact /></section>
  </>;
}
