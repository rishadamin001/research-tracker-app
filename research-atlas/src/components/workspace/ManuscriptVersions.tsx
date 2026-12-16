import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { versionLimit, type Project } from '@/lib/model';
import { compareVersion, restoreVersion, saveVersion } from '@/lib/manuscript-versions';
import './manuscript-versions.css';

type Props = {
  project: Project;
  update: (patch: Partial<Project>) => void;
  restore: (copy: Project) => void;
  blocked: boolean;
  full: boolean;
  saveState: string;
};

export function ManuscriptVersions(props: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="button secondary small" aria-label="Manuscript versions" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <History size={16} aria-hidden="true" /> Versions
    </button>
    {open && <AtlasDialog title="Manuscript versions" sheet onClose={() => setOpen(false)}>
      <VersionPanel {...props} />
    </AtlasDialog>}
  </>;
}

function VersionPanel({ project, update, restore, blocked, full, saveState }: Props) {
  const versions = project.manuscriptVersions ?? [];
  const [name, setName] = useState('');
  const [selected, select] = useState('');
  const [removing, setRemoving] = useState(false);
  const version = versions.find(item => item.id === selected) ?? versions[0];
  const changes = useMemo(() => version && compareVersion(project, version), [project, version]);
  const atLimit = versions.length >= versionLimit;
  return <div className="version-panel">
    <p role="status">{saveState} · {versions.length} of {versionLimit} versions</p>
    {blocked && <p>Resolve pending edits or local storage issues before changing versions.</p>}
    {atLimit ? <p>Remove a version to save another.</p> : <form onSubmit={event => {
      event.preventDefault();
      if (!name.trim() || blocked) return;
      const manuscriptVersions = saveVersion(project, name);
      update({ manuscriptVersions });
      select(manuscriptVersions[0].id);
      setName('');
      setRemoving(false);
    }}>
      <label className="field">Version name<input value={name} maxLength={80} placeholder="Before supervisor review"
        onChange={event => setName(event.target.value)} /></label>
      <button className="button" disabled={blocked || !name.trim()}>Save version</button>
    </form>}
    {version && <>
      <label className="field">Compare with current draft
        <select value={version.id} onChange={event => { select(event.target.value); setRemoving(false); }}>
          {versions.map(item => <option key={item.id} value={item.id}>{item.name} · {new Date(item.savedAt).toLocaleString()}</option>)}
        </select>
      </label>
      <p>Restoring creates a new project with the saved manuscript, citations and evidence links. The copy uses your current project data for everything else. The original keeps its versions.</p>
      {full && <p>Free a project slot before restoring.</p>}
      <div className="button-row">
        <button className="button" disabled={blocked || full} onClick={() => restore(restoreVersion(project, version))}>Restore as new project</button>
        {removing ? <>
          <button className="button danger" disabled={blocked} onClick={() => {
            update({ manuscriptVersions: versions.filter(item => item.id !== version.id) });
            setRemoving(false);
          }}>Confirm removal</button>
          <button className="text-button" onClick={() => setRemoving(false)}>Cancel</button>
        </> : <button className="text-button" disabled={blocked} onClick={() => setRemoving(true)}>Remove version</button>}
      </div>
      <h3>Section text and headings</h3>
      {!changes?.length && <p>No text or heading changes.</p>}
      {changes?.map(({ id, before, after }) => <div className="version-change" key={id}>
        <div><strong>Saved · {before?.title ?? 'Absent'}</strong><p><ChangedText text={before?.body} other={after?.body} /></p></div>
        <div><strong>Current · {after?.title ?? 'Absent'}</strong><p><ChangedText text={after?.body} other={before?.body} /></p></div>
      </div>)}
    </>}
  </div>;
}

// Mark one contiguous range per section, keeping long sections linear in size.
function ChangedText({ text = '', other = '' }: { text?: string; other?: string }) {
  if (!text || text === other) return text || '—';
  const left = Array.from(text), right = Array.from(other);
  const limit = Math.min(left.length, right.length);
  let start = 0, end = 0;
  while (start < limit && left[start] === right[start]) start++;
  while (end < limit - start && left.at(-end - 1) === right.at(-end - 1)) end++;
  const stop = left.length - end;
  return <>{left.slice(0, start).join('')}<mark>{left.slice(start, stop).join('')}</mark>{left.slice(stop).join('')}</>;
}
