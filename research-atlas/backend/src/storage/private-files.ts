import { lstat, mkdir, open, readFile, realpath, rename, rm } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { unavailable } from '../errors.ts';

export function absent(error: unknown) {
  return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
}

export async function privateRoot(directory: string) {
  const root = resolve(directory);
  const repository = fileURLToPath(new URL('../../../../', import.meta.url));
  const withinRepo = relative(repository, root);
  if (root === dirname(root) || !(withinRepo.startsWith('..' + sep) || isAbsolute(withinRepo))) {
    throw new Error('Choose a private data directory outside the repository.');
  }
  // Inspect the nearest existing ancestor before creating any children.
  let ancestor = root;
  for (;;) {
    try {
      const info = await lstat(ancestor);
      if (!info.isDirectory() || info.isSymbolicLink() || relative(ancestor, await realpath(ancestor)) !== '')
        throw unavailable();
      break;
    } catch (error) {
      if (!absent(error)) throw error;
      ancestor = dirname(ancestor);
    }
  }
  await mkdir(root, { recursive: true, mode: 0o700 });
  const rootInfo = await lstat(root);
  if (relative(root, await realpath(root)) !== '' || rootInfo.isSymbolicLink())
    throw unavailable();
  if (process.platform !== 'win32' && (rootInfo.uid !== process.getuid?.() || (rootInfo.mode & 0o077) !== 0)) {
    throw new Error('DATA_DIR must belong to the service user and allow access only to that user (0700).');
  }
  const lockPath = join(root, '.instance.lock');
  const lock = await open(lockPath, 'wx', 0o600);
  try {
    await lock.writeFile(String(process.pid));
    await lock.sync();
  } finally {
    await lock.close();
  }
  return { root, release: () => rm(lockPath) };
}

export async function readPrivate(path: string): Promise<string | undefined> {
  try {
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > 32 * 1024 * 1024)
      throw unavailable();
    return await readFile(path, 'utf8');
  } catch (error) {
    if (absent(error)) return undefined;
    throw unavailable();
  }
}

export async function writeAtomic(path: string, value: string) {
  const dir = dirname(path);
  const temp = join(dir, '.' + basename(path) + '.' + randomUUID() + '.tmp');
  const fd = await open(temp, 'wx', 0o600);
  try {
    try {
      await fd.writeFile(value);
      await fd.sync();
    } finally {
      await fd.close();
    }
    await rename(temp, path);
    if (process.platform !== 'win32') {
      const parent = await open(dir, 'r');
      try {
        await parent.sync();
      } finally {
        await parent.close();
      }
    }
  } finally {
    await rm(temp, { force: true });
  }
}

export class KeyedQueue {
  private readonly pending = new Map<string, Promise<void>>();
  async run<T>(key: string, action: () => Promise<T>): Promise<T> {
    const prior = this.pending.get(key) ?? Promise.resolve();
    const result = prior.then(action);
    const tail = result.then(
      () => {},
      () => {},
    );
    this.pending.set(key, tail);
    try {
      return await result;
    } finally {
      if (this.pending.get(key) === tail) this.pending.delete(key);
    }
  }
}
