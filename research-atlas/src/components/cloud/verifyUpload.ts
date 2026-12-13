import { api, cloudRecord, type OnlineProject } from '@/lib/api/client';
import type { Project } from '@/lib/model';
import { projectFingerprint } from './LocalSaveStatus';

export async function verifyUpload(
  rows: OnlineProject[], review: Project[], options: { owner: string; csrf: string; signal: AbortSignal },
) {
  if (rows.length !== review.length) throw new Error();
  const verified: Record<string, { id: string; revision: number; digest: string }> = {};
  for (const [index, row] of rows.entries()) {
    const record = await api('/projects/' + row.id, cloudRecord, options);
    if (JSON.stringify(record.data) !== JSON.stringify(review[index])) throw new Error();
    verified[review[index].id] = {
      id: record.id,
      revision: record.revision,
      digest: await projectFingerprint(record.data),
    };
  }
  return verified;
}
