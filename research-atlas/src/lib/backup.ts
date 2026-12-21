import { scholarBookmarksSchema, type ScholarBookmark } from './scholar-bookmarks';
import { referenceManagerSchema, type ReferenceManager } from './reference-manager';
import { z } from 'zod';
import { retainedReferencesSchema, type RetainedReference } from './atlas-library';
import { parseBackup, projectSchema, type Project } from './model';
import type { Preferences } from './preferences';
import { hasDetailedBudget } from './storage-format';

import { version as appVersion } from '../../package.json';
export { appVersion };
export const backupLimitBytes = 10_000_000;
const preferencesSchema = z.object({
  textSize: z.enum(['small','standard','large']).optional(),
  theme: z.enum(['light', 'dark', 'system']), density: z.enum(['comfortable', 'compact']),
  motion: z.enum(['system', 'off']), openTasksOnly: z.boolean(),
  interfaceMode: z.enum(['guided', 'expert']).optional(),
  questRewards:z.boolean().optional(), questCelebrations:z.boolean().optional(),
  autoTours: z.boolean().optional(), contextHelp: z.boolean().optional(), showNavigator: z.boolean().optional(), compactResults: z.boolean().optional(),
});
const originSchema = z.string().max(1200).refine(value => {
  if (value === 'unknown') return true;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && url.origin === value; }
  catch { return false; }
});
const payloadSchema = z.object({
  format: z.literal('research-atlas-backup'), backupVersion: z.literal([2, 3, 4, 5, 6, 7]), schemaVersion: z.literal(1),
  appVersion: z.string().min(1).max(40), createdAt: z.iso.datetime(), sourceOrigin: originSchema,
  projectCount: z.number().int().min(0).max(100), projects: z.array(projectSchema).max(100),
  preferences: preferencesSchema.optional(), retained: retainedReferencesSchema.optional(), bookmarks: scholarBookmarksSchema.optional(),
  manager: referenceManagerSchema.optional(),
});
const envelopeSchema = payloadSchema.extend({ checksum: z.string().regex(/^sha256:[0-9a-f]{64}$/) }).strict();
export type BackupManifest = {
  backupVersion: 1 | 2 | 3 | 4 | 5 | 6 | 7; scholarBookmarkCount?: number; retainedReferenceCount?: number; standaloneReferenceCount?: number;
  appVersion: string; createdAt: string; sourceOrigin: string;
  projectCount: number; paperCount: number; screeningEventCount: number; evidenceClaimCount: number; notebookNoteCount: number;
  integrity: 'verified' | 'legacy-unchecked'; preferencesIncluded: boolean;
};
export type ImportedBackup = { projects: Project[]; retained?: RetainedReference[]; bookmarks?: ScholarBookmark[]; manager?: ReferenceManager; manifest: BackupManifest; preferences?: Preferences };

function canonical(value: unknown, depth = 0): string {
  // Existing records use shallow, fixed schemas. Bound the work for unknown
  // fields in an imported envelope while still checking its original values.
  if (depth > 64) throw Error('This backup contains records nested too deeply. Your projects have not changed.');
  if (Array.isArray(value)) return `[${value.map(item => canonical(item, depth + 1)).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).filter(key => object[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonical(object[key], depth + 1)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function checksum(value: unknown) {
  if (!globalThis.crypto?.subtle) throw Error('This browser cannot verify backup integrity. Open Research Atlas over HTTPS or on localhost.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)));
  return `sha256:${Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

type BackupOptions = Omit<ImportedBackup, 'projects' | 'manifest'> & { sourceOrigin?: string; createdAt?: string };
export async function createBackup(projects: Project[], options: BackupOptions = {}) {
  const payload = payloadSchema.parse({
    format: 'research-atlas-backup', schemaVersion: 1, appVersion,
    backupVersion: hasDetailedBudget(projects) ? 7 : options.manager ? 6 : options.bookmarks?.length ? 5 : options.retained?.length ? 4 : 3,
    manager: options.manager,
    bookmarks: options.bookmarks?.length ? options.bookmarks : undefined,
    retained: options.retained?.length ? options.retained : undefined,
    createdAt: options.createdAt ?? new Date().toISOString(), sourceOrigin: options.sourceOrigin ?? 'unknown',
    projectCount: projects.length, projects, preferences: options.preferences,
  });
  const envelope = { ...payload, checksum: await checksum(payload) };
  if (new TextEncoder().encode(JSON.stringify(envelope, null, 2)).length > backupLimitBytes) {
    throw Error('This workspace exceeds the 10 MB backup limit. Export protocols and references separately, then reduce large notes before making a portable backup.');
  }
  return envelope;
}

function counts(projects: Project[]) {
  const papers = projects.flatMap(project => project.papers);
  return { projectCount: projects.length, paperCount: papers.length,
    notebookNoteCount: projects.reduce((count, project) => count + (project.notebookNotes?.length ?? 0), 0),
    screeningEventCount: papers.reduce((count, paper) => count + (paper.screeningEvents?.length ?? 0), 0),
    evidenceClaimCount: papers.reduce((count, paper) => count + (paper.evidenceClaims?.length ?? 0), 0) };
}

export async function parseBackupFile(raw: string): Promise<ImportedBackup> {
  if (new TextEncoder().encode(raw).length > backupLimitBytes) throw Error('This backup exceeds the 10 MB import limit.');
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw Error('This is not a valid Research Atlas JSON backup. Your projects have not changed.'); }
  if (parsed && typeof parsed === 'object' && !('backupVersion' in parsed)) {
    if ('manager' in parsed) throw Error('This backup has an invalid Library section.');
    const legacy = parseBackup(raw);
    if (hasDetailedBudget(legacy.projects)) throw Error('A detailed budget requires a version 7 backup.');
    return { projects: legacy.projects, manifest: { ...counts(legacy.projects), backupVersion: 1, appVersion: 'Not recorded',
      createdAt: legacy.exportedAt, sourceOrigin: 'Not recorded in version 1', integrity: 'legacy-unchecked', preferencesIncluded: false } };
  }
  const result = envelopeSchema.safeParse(parsed);
  if (!result.success) throw Error('This is not a valid Research Atlas backup. Your projects have not changed.');
  // Verify the original serialized values before defaults/migrations can alter them.
  const { checksum: supplied, ...original } = parsed as Record<string, unknown>;
  if (await checksum(original) !== supplied) throw Error('Backup integrity check failed. The file may be incomplete or changed. Your projects have not changed.');
  const data = result.data;
  if (hasDetailedBudget(data.projects) !== (data.backupVersion === 7)) throw Error('This backup version does not match its budget records.');
  if ((data.backupVersion < 7 && (data.manager !== undefined) !== (data.backupVersion === 6))
    || (data.backupVersion < 6 && (data.bookmarks !== undefined) !== (data.backupVersion === 5))
    || (data.backupVersion < 5 && (data.retained !== undefined) !== (data.backupVersion === 4))) throw Error('This backup has an invalid Library section.');
  if (data.projectCount !== data.projects.length) throw Error('The backup project count does not match its records. Your projects have not changed.');
  const ids = data.projects.map(project => project.id);
  if (new Set(ids).size !== ids.length) throw Error('The backup contains repeated project identifiers. Your projects have not changed.');
  return { projects: data.projects, retained: data.retained, bookmarks: data.bookmarks, manager: data.manager, preferences: data.preferences,
    manifest: { ...counts(data.projects), backupVersion: data.backupVersion, retainedReferenceCount: data.retained?.length,
      scholarBookmarkCount: data.bookmarks?.length, standaloneReferenceCount: data.manager?.standalone.length, appVersion: data.appVersion, createdAt: data.createdAt,
      sourceOrigin: data.sourceOrigin, integrity: 'verified', preferencesIncluded: data.preferences !== undefined } };
}
