import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Publish the checked guest build only. Reject unexpected files even if another
// verification step accidentally leaves its fixtures in the output directory.
const root = fileURLToPath(new URL('../out/', import.meta.url));
const directories = new Set(['assets', 'data', 'publisher-marks', 'research-tools']);
const files = [
  /^(?:_headers|index\.html|sw\.js|manifest\.webmanifest|app-icon-(?:192|512)\.png)$/,
  /^assets\/[\w.-]+-[\w-]{8,}\.(?:js|css)$/,
  /^data\/journal-quartiles-\d+\.json$/,
  /^publisher-marks\/[\w-]+\.svg$/,
  /^research-tools\/[\w-]+\.png$/,
];

async function inspect(directory = '') {
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = directory ? directory + '/' + entry.name : entry.name;
    if (entry.isDirectory() && directories.has(path)) {
      await inspect(path);
      continue;
    }
    assert.ok(entry.isFile() && files.some(pattern => pattern.test(path)), 'Unexpected Pages file: ' + path);
    if (path.endsWith('.js')) {
      const source = await readFile(join(root, path), 'utf8');
      assert.doesNotMatch(source, /synthetic\.apps\.googleusercontent\.com|accounts\.google\.com\/gsi\/client|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/);
    }
  }
}

await inspect();
await import('./check-production-policy.mjs');
console.log('Verified guest-only Pages files.');
