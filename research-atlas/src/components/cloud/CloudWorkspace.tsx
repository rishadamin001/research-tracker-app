import { SyncReview } from './SyncReview';
import { useCloudProjects, type Props } from './useCloudProjects';
import { z } from 'zod';
import { accountExport, api, cloudRecord, userSchema } from '@/lib/api/client';
import { projectSchema } from '@/lib/model';
import { download } from '@/lib/storage';
import './account-storage.css';
import { LocalSaveStatus, projectFingerprint } from './LocalSaveStatus';

export function CloudWorkspace(props: Props) {
  const sync = useCloudProjects(props);
  const { user, csrf, projects, canRestore, restore, onUser } = props;
  const {
    list, selected, setSelected, review, setReview, consent, setConsent, links, message, setMessage,
    busy, remove, setRemove, conflict, setConflict, verifiedList, owner, refresh, remember, act,
    reviewSelection, upload, update
  } = sync;
  return (
    <section aria-label="Online project storage" className="account-storage">
      <h3>Online storage</h3>
      <p>
        Project edits stay on this device until you save a copy online. Online storage is{' '}
        {user.cloudEnabled ? 'enabled' : 'off'}.
      </p>
      <p role="status">{busy ? 'Contacting the account server…' : message}</p>
      <button
        className="button secondary"
        disabled={busy}
        onClick={() =>
          void act(async (signal) => {
            const changed = await api('/account/storage', userSchema, {
              owner,
              csrf,
              signal,
              method: 'PUT',
              body: { enabled: !user.cloudEnabled },
            });
            if (!signal.aborted) {
              onUser(changed);
              setReview([]);
              setConsent(false);
            }
          })
        }
      >
        {user.cloudEnabled ? 'Turn off online saves' : 'Enable online storage'}
      </button>
      {user.cloudEnabled && projects.length > 0 && (
        <details>
          <summary>Would you like to back up your local projects online?</summary>
          <p>Review projects to send as new online copies. Close this section to keep everything local.</p>
          <fieldset disabled={busy}>
            <legend>Select projects to upload</legend>
            {projects.map((p) => (
              <label className="preference-check" key={p.id}>
                <input
                  type="checkbox"
                  checked={selected.includes(p.id)}
                  onChange={(e) => {
                    setSelected(
                      e.target.checked ? [...selected, p.id] : selected.filter((id) => id !== p.id),
                    );
                    setReview([]);
                  }}
                />
                {p.title} · {p.papers.length} papers
              </label>
            ))}
          </fieldset>
          <button className="button secondary" disabled={busy || !selected.length} onClick={reviewSelection}>
            Review selected projects
          </button>
        </details>
      )}
      {!!review.length && (
        <div className="panel">
          <h4>Confirm online copies</h4>
          <p>
            The Atlas server will receive the complete selected projects, including notes, writing and
            references. Keep an encrypted portable backup from My projects if you need a separate recovery
            copy.
          </p>
          <ul>
            {review.map((p) => (
              <li key={p.id}>
                {p.title} · {p.papers.length} papers · {p.searches.length} searches ·{' '}
                {p.notebookNotes?.length ?? 0} notebook entries
              </li>
            ))}
          </ul>
          <label className="preference-check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I agree
            to send these projects to my account.
          </label>
          <div className="button-row">
            <button
              className="button"
              disabled={!consent || busy || !user.cloudEnabled}
              onClick={() => void act(upload)}
            >
              Upload as new copies
            </button>
            <button className="text-button" disabled={busy} onClick={() => setReview([])}>
              Keep everything local
            </button>
          </div>
        </div>
      )}
      <h3>Online projects</h3>
      <button className="text-button" disabled={busy} onClick={() => void act(refresh)}>
        Refresh online list
      </button>
      {verifiedList && !list.length && <p>No online projects yet.</p>}
      <ul>
        {list.map((row) => {
          const linked = projects.filter((p) => links[p.id]?.id === row.id);
          return (
            <li key={row.id}>
              <strong>{row.title}</strong>
              <p>
                Revision {row.revision} · {row.paperCount} papers · Saved{' '}
                {new Date(row.updatedAt).toLocaleString()}
              </p>
              {props.applySync && linked.map(local => <SyncReview key={local.id} sync={sync} local={local} apply={props.applySync!} />)}
              {linked.map((local) => (
                <LocalSaveStatus
                  key={local.id}
                  project={local}
                  expectedDigest={links[local.id].digest}
                  newerOnlineRevision={links[local.id].revision !== row.revision}
                />
              ))}
              <div className="button-row">
                <button
                  className="button secondary"
                  disabled={busy || !canRestore}
                  onClick={() =>
                    void act(async (signal) => {
                      const item = await api('/projects/' + row.id, cloudRecord, { owner, signal });
                      if (signal.aborted) return;
                      const copy = restore(item.data);
                      remember({
                        [copy.id]: {
                          id: item.id,
                          revision: item.revision,
                          digest: await projectFingerprint(copy),
                        },
                      });
                      setMessage(
                        'Restored as a new local project. It will remain on this device after sign-out.',
                      );
                    })
                  }
                >
                  Restore as a new local copy
                </button>
                {user.cloudEnabled &&
                  linked.map((local) => (
                    <button
                      key={local.id}
                      className="button secondary"
                      disabled={busy}
                      onClick={() => void act((signal) => update(local, signal))}
                    >
                      {linked.length === 1 ? 'Save local edits online' : 'Save edits from ' + local.title}
                    </button>
                  ))}
                <button className="text-button" disabled={busy} onClick={() => setRemove(row.id)}>
                  Delete online copy
                </button>
              </div>
              {remove === row.id && (
                <div>
                  <p>Delete the online copy of {row.title}? Local copies stay on this device.</p>
                  <button
                    className="button secondary"
                    disabled={busy}
                    onClick={() =>
                      void act(async (signal) => {
                        await api('/projects/' + row.id, z.null(), {
                          method: 'DELETE',
                          owner,
                          csrf,
                          signal,
                          body: { expectedRevision: row.revision },
                        });
                        setRemove('');
                        await refresh(signal);
                      })
                    }
                  >
                    Confirm deletion
                  </button>
                  <button className="text-button" onClick={() => setRemove('')}>
                    Cancel
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {conflict && (
        <div role="alert">
          <p>
            Your local edits and the newer online version are both available. Restore the online version as a
            new local copy, or upload your edits separately.
          </p>
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => {
              setReview([projectSchema.parse(conflict)]);
              setConsent(false);
              setConflict(undefined);
            }}
          >
            Review local edits as a separate copy
          </button>
        </div>
      )}
      <p>
        Restoring creates a copy in this browser’s shared local workspace. Anyone using this browser profile
        can open that local copy.
      </p>
      <button
        className="text-button"
        disabled={busy}
        onClick={() =>
          void act(async (signal) => {
            const data = await api('/account/export', accountExport, { owner, signal });
            if (!signal.aborted && data.profile.id === owner)
              download('research-atlas-account.json', JSON.stringify(data, null, 2), 'application/json');
          })
        }
      >
        Export my account data
      </button>
    </section>
  );
}
