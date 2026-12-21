import assert from 'node:assert/strict';
import test from 'node:test';
import { projectFingerprint } from '../src/components/cloud/LocalSaveStatus';
import { cloudRecord } from '../src/lib/api/client';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { emptyBudget, type ResearchBudget } from '../src/lib/budget-model';
import { createEncryptedBackup, openEncryptedBackup } from '../src/lib/encrypted-backup';
import { createProject, projectSchema } from '../src/lib/model';
import { emptyManager } from '../src/lib/reference-manager';
import { detailedBudget } from '../src/lib/research-plan';
import { decodeWorkspace, prepareProjectMutation, WorkspaceRecoveryRequiredError } from '../src/lib/storage';
import { workspaceVersionForSave } from '../src/lib/storage-format';

const manager = { ...emptyManager, collections: [{ id: 'collection', name: 'Reading', keys: [] }] };
const budget: ResearchBudget = {
  ...emptyBudget, available: '50.00',
  lines: [{ id: 'travel', name: 'Trip', unit: 'ticket', category: 'Travel', indirect: false,
    quantity: '2', currency: 'USD', unitCost: '5.50', evidenceId: 'quote', notes: 'দুইটি টিকিট',
    high: { unitCost: '6.00' }, low: { quantity: '1' },
    rate: { from: 'USD', to: 'BDT', value: '100.001', source: 'Example', origin: 'manual', date: '2026-11-01' } }],
  evidence: [{ id: 'quote', kind: 'quote', assessment: 'comparable', currency: 'USD',
    amount: '5.50', title: 'Local fare', unit: 'ticket', date: '2026-11-01', region: 'Dhaka', meaning: 'Single trip' }],
  rules: [{ id: 'reserve', name: 'Reserve', kind: 'contingency', percent: '5', categories: ['Travel'], assumption: 'Allow for delays' }],
};

function example() {
  const project = createProject('Research plan');
  project.researchPlan.budget = structuredClone(budget);
  return project;
}

test('legacy amounts stay untouched until promotion, then both backup formats preserve detailed budgets and manager data', async () => {
  const legacy = createProject('Existing research');
  legacy.researchPlan.budget = { travel: 56.75, study: 0 };
  const old = await createBackup([legacy], { manager });
  assert.equal(old.backupVersion, 6);
  const [restored] = (await parseBackupFile(JSON.stringify(old))).projects;
  assert.deepEqual(restored.researchPlan.budget, legacy.researchPlan.budget);
  const migrated = detailedBudget(restored.researchPlan);
  assert.equal(migrated.lines.find(line => line.id === 'legacy-travel')?.unitCost, '56.75');
  assert.equal(migrated.lines.find(line => line.id === 'legacy-study')?.unitCost, '0');
  restored.researchPlan.budget = migrated;
  restored.id = crypto.randomUUID();
  const projects = [legacy, restored, example()];
  const plain = await createBackup(projects, { manager });
  assert.equal(plain.backupVersion, 7);
  const encrypted = await createEncryptedBackup(projects, 'fixture passphrase', { manager });
  for (const result of [await parseBackupFile(JSON.stringify(plain)), await openEncryptedBackup(encrypted, 'fixture passphrase')]) {
    assert.equal(result.manifest.backupVersion, 7);
    assert.deepEqual(result.projects, projects);
    assert.deepEqual(result.manager, manager);
    assert.deepEqual(detailedBudget(result.projects[1].researchPlan), migrated);
  }
  await assert.rejects(parseBackupFile(JSON.stringify(plain).replace('100.001', '100.002')), /integrity check/);
});

test('the last detailed project stays recoverable after deletion and restoring a pre-budget snapshot', () => {
  const project = example(), legacy = createProject('Legacy');
  assert.equal(workspaceVersionForSave([legacy], 8, true, false), 9);
  assert.equal(workspaceVersionForSave([legacy], 9, false, false), 9);
  assert.equal(workspaceVersionForSave([legacy, project], 9, true, false), 10);
  const current = decodeWorkspace({ schemaVersion: 10, revision: 5, projects: [legacy, project], manager });
  const change = prepareProjectMutation(current, { kind: 'remove', id: project.id }, []);
  const snapshot = change.requiredSnapshots!.at(-1)!;
  assert.deepEqual(snapshot.projects[1].researchPlan.budget, budget);
  assert.deepEqual(snapshot.manager, manager);
  assert.equal(workspaceVersionForSave(change.projects, 10, true, false), 10);
  assert.equal(workspaceVersionForSave([legacy], 10, false, false), 10);
  assert.deepEqual(decodeWorkspace({ schemaVersion: 10, ...snapshot }), current);
});

test('a project-only backup requires v7, and unsupported future budget data survives in read-only recovery', async () => {
  const project = example();
  const backup = await createBackup([project]);
  assert.equal(backup.backupVersion, 7);
  assert.deepEqual((await parseBackupFile(JSON.stringify(backup))).projects, [project]);
  await assert.rejects(parseBackupFile(JSON.stringify({ schemaVersion: 1, projects: [project], exportedAt: backup.createdAt })), /version 7/);
  const unknown = { ...project, researchPlan: { ...project.researchPlan, budget: { ...budget, version: 3 } } };
  const raw = { schemaVersion: 10, revision: 9, projects: [createProject('Readable'), unknown] };
  const opened = decodeWorkspace(raw);
  assert.equal(opened.projects.length, 1);
  assert.deepEqual(JSON.parse(opened.recovery!.rawJson), raw);
  assert.throws(() => prepareProjectMutation(opened, { kind: 'remove', id: opened.projects[0].id }, []), WorkspaceRecoveryRequiredError);
});

test('the account transfer schema and sync fingerprint include budget-only edits', async () => {
  const project = example();
  const record = cloudRecord.parse({ id: crypto.randomUUID(), revision: 5,
    createdAt: project.createdAt, updatedAt: project.updatedAt, data: JSON.parse(JSON.stringify(project)) });
  assert.deepEqual(record.data, project);
  assert.equal(await projectFingerprint(record.data), await projectFingerprint(project));
  project.researchPlan.budget = { ...budget, available: '51.00' };
  assert.deepEqual(projectSchema.parse(project), project);
  assert.notEqual(await projectFingerprint(record.data), await projectFingerprint(project));
});
