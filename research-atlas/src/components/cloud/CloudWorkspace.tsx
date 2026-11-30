import { useCallback, useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  AccountError,
  accountExport,
  api,
  cloudRecord,
  projectList,
  userSchema,
  type Account,
  type OnlineProject,
} from '@/lib/api/client';
import { projectSchema, type Project } from '@/lib/model';
import { download } from '@/lib/storage';
import './account-storage.css';
import { LocalSaveStatus, projectFingerprint } from './LocalSaveStatus';

const linkSchema = z.record(
  z.string(),
  z.object({ id: z.uuid(), revision: z.int().positive(), digest: z.string().optional() }),
);
type Links = z.infer<typeof linkSchema>;
const linkKey = (owner: string) => 'atlas-online-links:' + owner;
function readLinks(owner: string): Links {
  try {
    return linkSchema.parse(JSON.parse(localStorage.getItem(linkKey(owner)) ?? '{}'));
  } catch {
    return {};
  }
}
type Props = {
  user: Account;
  csrf: string;
  projects: Project[];
  canRestore: boolean;
  restore: (p: Project) => Project;
  onUser: (p: Account) => void;
  onExpired: () => void;
};

export function CloudWorkspace({ user, csrf, projects, canRestore, restore, onUser, onExpired }: Props) {
  const [list, setList] = useState<OnlineProject[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [review, setReview] = useState<Project[]>([]);
  const [consent, setConsent] = useState(false);
  const [links, setLinks] = useState(() => readLinks(user.id));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState('');
  const [conflict, setConflict] = useState<Project>();
  const [verifiedList, setVerifiedList] = useState(false);
  const lifetime = useRef(new AbortController());
  const pending = useRef(false);
  const owner = user.id;
  const refresh = useCallback(
    async (signal: AbortSignal) => {
      const rows = await api('/projects', projectList, { owner, signal });
      if (!signal.aborted) {
        setList(rows);
        setVerifiedList(true);
      }
    },
    [owner],
  );
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    refresh(controller.signal).catch((err) => {
      if (controller.signal.aborted) return;
      setMessage(err instanceof Error ? err.message : 'Online projects could not be loaded.');
      if (err instanceof AccountError && err.code === 'AUTH_REQUIRED') onExpired();
    });
    return () => controller.abort();
  }, [refresh, onExpired]);
  function remember(entries: Links) {
    const next = { ...links, ...readLinks(owner), ...entries };
    setLinks(next);
    try {
      localStorage.setItem(linkKey(owner), JSON.stringify(next));
    } catch {
      /* Current session still tracks the revision. */
    }
  }
  async function act(work: (signal: AbortSignal) => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    const signal = lifetime.current.signal;
    try {
      await work(signal);
    } catch (e) {
      if (signal.aborted) return;
      if (
        e instanceof AccountError &&
        (e.code === 'AUTH_REQUIRED' || e.code === 'ACCOUNT_CHANGED' || e.code === 'CSRF')
      )
        onExpired();
      setMessage(e instanceof Error ? e.message : 'The online operation could not be confirmed.');
    } finally {
      pending.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }
  async function reviewSelection() {
    const chosen = projects.filter((p) => selected.includes(p.id));
    if (!chosen.length) return;
    // Review stays entirely on the device until the user confirms the transfer.
    setReview(chosen.map((p) => projectSchema.parse(p)));
    setConsent(false);
    setConflict(undefined);
    setMessage('');
  }
  async function upload(signal: AbortSignal) {
    if (!consent || !review.length) return;
    const options = { owner, csrf, signal };
    const rows = await api('/backup/import', projectList, {
      ...options,
      method: 'POST',
      body: { projects: review, confirm: true },
    });
    setReview([]);
    setSelected([]);
    setConsent(false);
    try {
      if (rows.length !== review.length) throw new Error();
      const verified: Links = {};
      for (const [index, row] of rows.entries()) {
        const record = await api('/projects/' + row.id, cloudRecord, options);
        if (JSON.stringify(record.data) !== JSON.stringify(review[index])) throw new Error();
        verified[review[index].id] = {
          id: record.id,
          revision: record.revision,
          digest: await projectFingerprint(record.data),
        };
      }
      if (signal.aborted) return;
      remember(verified);
      setMessage(
        'Saved online and verified ' + rows.length + ' project(s). Your local copies are still available.',
      );
    } catch {
      if (!signal.aborted)
        setMessage(
          'The server accepted the upload, but the copies could not all be verified. Refresh the online list before uploading again.',
        );
    }
    await refresh(signal);
  }
  async function update(project: Project, signal: AbortSignal) {
    const link = links[project.id];
    try {
      const data = projectSchema.parse(project);
      const record = await api('/projects/' + link.id, cloudRecord, {
        owner,
        csrf,
        signal,
        method: 'PUT',
        body: { project: data, expectedRevision: link.revision },
      });
      if (record.id !== link.id || JSON.stringify(record.data) !== JSON.stringify(data))
        throw new Error('Could not verify the saved project.');
      if (signal.aborted) return;
      remember({
        [project.id]: {
          id: record.id,
          revision: record.revision,
          digest: await projectFingerprint(record.data),
        },
      });
      setConflict(undefined);
      setMessage('Saved online at revision ' + record.revision + '.');
      await refresh(signal);
    } catch (e) {
      if (!signal.aborted && e instanceof AccountError && e.code === 'REVISION_CONFLICT') {
        setConflict(project);
        await refresh(signal);
      }
      throw e;
    }
  }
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
