import { useGuided } from '../guided/context';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { JournalMetrics as MetricRecord } from '@/lib/model';
import { checkJournalMetrics } from '@/lib/providers';
import { JournalSourceMetrics } from './JournalSourceMetrics';

export function JournalMetrics({ value, onChange }: {
  value: MetricRecord | undefined;
  onChange: (metrics: MetricRecord | undefined) => void;
}) {
  const {bn} = useGuided();
  const [issn, setIssn] = useState(value?.issn ?? '');
  const [candidate, setCandidate] = useState<MetricRecord>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    setBusy(true);
    setCandidate(undefined);
    setError('');
    try {
      const result = await checkJournalMetrics(issn, controller.signal);
      if (request.current === controller) setCandidate(result);
    } catch (failure) {
      if (request.current !== controller) return;
      const message = failure instanceof Error && failure.name !== 'ZodError' ? failure.message : 'OpenAlex could not supply readable journal data.';
      setError(controller.signal.aborted ? 'The lookup timed out. Please try again.' : message);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return <section className="recommendation" aria-label={bn?"উদ্ধৃতির সূচক":"Journal citation metrics"}>
    <h3>{bn?"র‍্যাঙ্ক, উদ্ধৃতি ও ফি তুলনা":"Compare journal rankings, citations and fees"}</h3>
    <p>{bn?"প্রকাশকের পাতা থেকে ISSN দিন। রাখার আগে নাম মিলিয়ে নিন।":"Enter the journal’s print or online ISSN from the publisher’s page. Check the returned title before saving the match."}</p>
    <form onSubmit={lookup}>
      <label className="field">
        <span>{bn?"জার্নালের ISSN":"Journal ISSN"}</span>
        <input maxLength={16} value={issn} onChange={event => { setIssn(event.target.value); setCandidate(undefined); setError(''); }} disabled={busy} placeholder="0028-0836" required />
      </label>
      <button className="button secondary" disabled={busy || !issn.trim()}>{busy ? (bn?"খুঁজছি…":"Looking up journal…") : (bn?"সূচক দেখুন":"Look up journal metrics")}</button>
    </form>
    {error && <p className="error" role="alert">{bn?'ISSN ও সংযোগ দেখে আবার চেষ্টা করুন।':error}</p>}
    {candidate ? (
      <div aria-label={bn?"মিলে যাওয়া জার্নাল":"Journal match"}>
        <JournalSourceMetrics value={candidate} />
        <button type="button" className="button" onClick={() => { onChange(candidate); setCandidate(undefined); }}>{bn?"এই জার্নাল নিন":"Use matched journal"}</button>
      </div>
    ) : value && (
      <div>
        <JournalSourceMetrics value={value} />
        <button type="button" className="text-button" onClick={() => onChange(undefined)}>{bn?"রাখা সূচক মুছুন":"Clear saved metrics"}</button>
      </div>
    )}
  </section>;
}
