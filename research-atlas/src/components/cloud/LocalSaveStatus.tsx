import { useEffect, useState } from 'react';
import { projectSchema, type Project } from '@/lib/model';

export async function projectFingerprint(project: Project) {
  const bytes = new TextEncoder().encode(JSON.stringify(projectSchema.parse(project)));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

type Props = {
  project: Project;
  expectedDigest?: string;
  newerOnlineRevision: boolean;
};

export function LocalSaveStatus({ project, expectedDigest, newerOnlineRevision }: Props) {
  const [check, setCheck] = useState<{ project: Project; digest: string }>();
  useEffect(() => {
    let current = true;
    if (expectedDigest) {
      projectFingerprint(project)
        .then((digest) => {
          if (current) setCheck({ project, digest });
        })
        .catch(() => {
          if (current) setCheck(undefined);
        });
    }
    return () => {
      current = false;
    };
  }, [project, expectedDigest]);

  if (newerOnlineRevision) return <p>Conflict requires review. The online revision has changed.</p>;
  if (!expectedDigest || check?.project !== project) return <p>Online comparison pending.</p>;
  return (
    <p>
      {check.digest === expectedDigest
        ? 'Matches the last verified online save.'
        : 'Local changes not uploaded.'}
    </p>
  );
}
