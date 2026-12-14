import { useState } from 'react';
import { api, cloudRecord } from '@/lib/api/client';
import type { Project } from '@/lib/model';
import { projectFingerprint } from './LocalSaveStatus';
import type { useCloudProjects } from './useCloudProjects';

type Preview = {
  local: Project; remote: Project; revision: number; digest: string; changed: boolean;
};

export function SyncReview({ local, sync, apply }: {
  local: Project; sync: ReturnType<typeof useCloudProjects>; apply: (before: Project, after: Project) => Promise<void>;
}) {
  const [preview, show] = useState<Preview>();
  const { owner, links, act, busy, remember, refresh, setMessage } = sync;
  const link = links[local.id];
  async function check(signal: AbortSignal) {
    const row = await api('/projects/' + link.id, cloudRecord, {owner,signal});
    if (signal.aborted) return;
    if (row.id !== link.id || row.revision < link.revision) throw Error('Could not verify the online revision.');
    const remote = { ...row.data, id:local.id };
    const changed = !link.digest || await projectFingerprint(local) !== link.digest;
    const digest = await projectFingerprint(remote);
    if (signal.aborted) return;
    await refresh(signal);
    if (!signal.aborted) show({local,remote,changed,digest,revision:row.revision});
  }
  const current = preview?.local === local && preview.revision > link.revision ? preview : undefined;
  return <div>
    <button className="text-button" disabled={busy} onClick={() => void act(check)}>Check updates for {local.title}</button>
    {preview?.local === local && preview.revision === link.revision && <p>Already on revision {link.revision}.</p>}
    {current && <article>
      <strong>Online revision {current.revision} · {current.remote.title}</strong>
      <p>Local / online papers {local.papers.length} / {current.remote.papers.length} · searches {local.searches.length} / {current.remote.searches.length}</p>
      {current.changed ? <p role="alert">Both copies need review. Restore the online project as a separate copy below to keep your local edits.</p> :
        <button className="button secondary" disabled={busy} onClick={() => void act(async signal => {
          await apply(local, current.remote);
          if (signal.aborted) return;
          remember({[local.id]:{id:link.id,revision:current.revision,digest:current.digest}});
          setMessage('Applied revision ' + current.revision + ' on this device.');
        })}>Apply online revision {current.revision}</button>}
      <button className="text-button" onClick={() => show(undefined)}>Keep local version</button>
    </article>}
  </div>;
}
