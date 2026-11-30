import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createProject } from '../../src/lib/model';
import { privateRoot } from '../src/storage/private-files.ts';
import { JsonResearchStore } from '../src/storage/research-store.ts';

test('the private directory rejects a linked ancestor before creating any child', async t => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-root-test-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  const target = join(root, 'target');
  const alias = join(root, 'alias');
  await mkdir(target, {mode:0o700});
  await symlink(target, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(privateRoot(join(alias, 'child')));
  await assert.rejects(access(join(target, 'child')), {code:'ENOENT'});
});

test('a shared POSIX directory cannot become an account store', {skip:process.platform === 'win32'}, async t => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-shared-test-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  await chmod(root, 0o755);
  await assert.rejects(privateRoot(root), /0700/);
  await assert.rejects(access(join(root, '.instance.lock')), {code:'ENOENT'});
});

test('writer exclusion, atomic revision conflict, owner isolation, restart and recovery', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'atlas-store-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const a = randomUUID(),
    b = randomUUID();
  const lock = await privateRoot(root);
  await assert.rejects(privateRoot(root));
  const store = new JsonResearchStore(root);
  const project = createProject('Synthetic sleep study');
  const [record] = await store.createCopies(a, [project]);
  const writes = await Promise.allSettled(
    ['One', 'Two'].map((title) => store.update(a, record.id, 1, { ...project, title })),
  );
  assert.equal(writes.filter((w) => w.status === 'fulfilled').length, 1);
  assert(writes.some((w) => w.status === 'rejected' && w.reason.status === 409));
  assert.deepEqual(await store.list(b), []);
  await assert.rejects(store.remove(b, record.id, 2), { status: 404 });
  await lock.release();
  const second = await privateRoot(root);
  const restarted = new JsonResearchStore(root);
  assert.equal((await restarted.list(a))[0].revision, 2);
  const file = join(root, 'projects-' + a + '.json');
  await writeFile(file, 'damaged');
  await assert.rejects(restarted.createCopies(a, [project]), { status: 503 });
  assert.equal(await readFile(file, 'utf8'), 'damaged');
  await restarted.restorePrevious(a);
  assert.deepEqual((await restarted.list(a))[0].data, project);
  await restarted.erase(a);
  assert.deepEqual(await restarted.list(a), []);
  await second.release();
});
