import { useGuided } from '../guided/context';
import { External } from '@/components/shared/External';
import { safeUrl } from '@/lib/model';
import type { Journal } from '@/components/workspace/execution-workspace-types';

export const journalChecks = [
  { id: 'identity', note:'নাম, প্রকাশক ও ISSN', label: 'Checked the title, publisher, and ISSN against an authoritative source' },
  { id: 'scope', note:'বিষয় ও নিয়ম', label: 'Read the journal scope and article requirements' },
  { id: 'fees', note:'ফি, মুদ্রা ও ছাড়', label: 'Checked fees, currency, and any waiver policy' },
  { id: 'review', note:'সম্পাদক, পর্যালোচনা ও সংরক্ষণ', label: 'Checked the review policy, editorial board, and archiving' },
];

export function VenueAssessment({ journal }: { journal: Journal }) {
  const {bn} = useGuided();
  const metrics = journal.metrics;
  const warnings = [
    ...(journal.url && !safeUrl(journal.url) ? [(bn?"প্রকাশকের ঠিকানা সংশোধন করুন।":"The entered website address is not a usable HTTP(S) link. Confirm the official publisher address.")] : []),
    ...(metrics && journal.title.trim().toLocaleLowerCase() !== metrics.title.trim().toLocaleLowerCase()
      ? [(bn?"নাম আলাদা। প্রকাশক ও ISSN মিলিয়ে নিন।":"The shortlist name differs from the matched metadata title. This may be an abbreviation; compare the title, publisher and ISSN before relying on the match.")] : []),
  ];
  const unknowns = [
    ...(!metrics ? [(bn?"পরিচয় রাখা হয়নি।":"A provider match for the journal identity has not been saved.")] : []),
    ...(!metrics?.journalQuartile ? [(bn?"কোয়ার্টাইল অজানা।":"A matched journal quartile is unavailable.")] : []),
    ...(!metrics?.journalFee ? [(bn?"ফি অজানা মানে বিনা মূল্যে নয়।":"The author publication fee is unknown; missing data does not mean free.")] : []),
    ...journalChecks.filter(check => !journal.checks.includes(check.id)).map(check => bn? "বাকি · "+check.note:`Not recorded: ${check.label.replace(/^Checked /, '').replace(/^Read /, 'read ')}.`),
  ];
  return <section className="venue-assessment" aria-label={`${bn?"যাচাই":"Assessment of"} ${journal.title || 'journal candidate'}`}>
    <h3>{bn?"তথ্য ও সতর্কতা":"Facts, warning signals, and unknowns"}</h3>
    <div className="guidance-group">
      <h4>{bn?"তথ্য ও উৎস":"Metadata facts and their source"}</h4>
      {metrics ? <><p>{bn?"OpenAlex-এ মিল":"OpenAlex match:"} <strong>{metrics.title}</strong> · ISSN {metrics.issn}. {bn?"সংগ্রহ":"Retrieved"} {new Date(metrics.checkedAt).toLocaleDateString()}.</p>
        <External href={metrics.sourceId}>{bn?"উৎস দেখুন":"Inspect the matched provider record"}</External>
        <p>{bn?"র‍্যাঙ্ক ও ফি আলাদা উৎসের। নাম মিললেও বৈধতা, সূচি বা মান নিশ্চিত হয় না।":"Rank and fee values above retain their own source. Metadata matching establishes the recorded identity; it does not verify journal legitimacy, indexing claims, or article quality."}</p></>
        : <p>{bn?"মিল পাওয়া যায়নি। নাম ও ঠিকানা আপনার দেওয়া।":"No provider metadata has been matched. The title and website here are your entries."}</p>}
    </div>
    <div className="guidance-group"><h4>{bn?"সতর্কসংকেত":"Warning signals to investigate"}</h4>
      {warnings.length ? <ul>{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul> : <p>{bn?"অমিল ধরা পড়েনি। তবু নিজে যাচাই করুন।":"No automatic mismatch signal was found in these fields. This is not a safety endorsement."}</p>}
      <p>{bn?"নিশ্চিত গ্রহণ, দ্রুত পর্যালোচনা, গোপন ফি ও অপরিচিত কমিটি যাচাই করুন।":"Check claims of guaranteed acceptance, unusually fast review, unexpected fees, or a committee you cannot verify against official sources."}</p>
    </div>
    <div className="guidance-group"><h4>{bn?"যাচাই বাকি":"Unknowns and unfinished checks"}</h4>
      {unknowns.length ? <ul>{unknowns.map(unknown => <li key={unknown}>{unknown}</li>)}</ul> : <p>{bn?"তালিকা রাখা হয়েছে। জমার আগে আবার যাচাই করুন।":"Your checklist entries are recorded. Recheck the current official sources before submission."}</p>}
      <p>{bn?"সূচি, ছাড়, বৈধতা ও গ্রহণ নিশ্চিত নয়। প্রমাণ ও তারিখ লিখুন।":"Any indexing claim, fee waiver, journal legitimacy, and acceptance remain unverified by Atlas. Record your evidence and dates below."}</p>
    </div>
  </section>;
}
