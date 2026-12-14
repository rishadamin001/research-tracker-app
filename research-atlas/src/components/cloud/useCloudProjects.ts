import { verifyUpload } from './verifyUpload';
import { useCloudSession } from './useCloudSession';
import { useState } from 'react';
import { z } from 'zod';
import { AccountError, api, cloudRecord, projectList, type Account } from '@/lib/api/client';
import { projectSchema, type Project } from '@/lib/model';

import { projectFingerprint } from './LocalSaveStatus';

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
export type Props = {
  user: Account;
  csrf: string;
  projects: Project[];
  canRestore: boolean;
  applySync?: (before: Project, after: Project) => Promise<void>;
  restore: (p: Project) => Project;
  onUser: (p: Account) => void;
  onExpired: () => void;
};

export function useCloudProjects({ user, csrf, projects, onExpired }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [review, setReview] = useState<Project[]>([]);
  const [consent, setConsent] = useState(false);
  const [links, setLinks] = useState(() => readLinks(user.id));
  const [remove, setRemove] = useState('');
  const [conflict, setConflict] = useState<Project>();
  const owner = user.id;
  const session = useCloudSession(owner, onExpired);
  const { refresh, setMessage } = session;
  function remember(entries: Links) {
    const next = { ...links, ...readLinks(owner), ...entries };
    setLinks(next);
    try {
      localStorage.setItem(linkKey(owner), JSON.stringify(next));
    } catch {
      /* Current session still tracks the revision. */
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
      const verified = await verifyUpload(rows, review, options);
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
  return {
    ...session, selected, setSelected, review, setReview, consent, setConsent, links, remove, setRemove,
    conflict, setConflict, owner, remember, reviewSelection, upload, update
  };
}
