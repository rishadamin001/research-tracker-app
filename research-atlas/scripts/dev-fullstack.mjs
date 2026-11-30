import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('../', import.meta.url));
const backend = fileURLToPath(new URL('../backend/', import.meta.url));
const children = new Set();
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.connected) child.send('shutdown');
    else child.kill();
  }
}
function start(args, cwd, ipc = false) {
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: ipc ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit',
  });
  children.add(child);
  child.once('error', () => stop(1));
  child.once('exit', (code) => {
    children.delete(child);
    stop(code ?? 1);
  });
}
process.once('SIGINT', () => stop(0));
process.once('SIGTERM', () => stop(0));
process.once('disconnect', () => stop(0));
start(['--env-file-if-exists=.env', '--import', 'tsx', 'src/server.ts'], backend, true);
start(['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], app);
