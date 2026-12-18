import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Publish the checked guest build only. Reject unexpected files even if another
// verification step accidentally leaves its fixtures in the output directory.
const root = fileURLToPath(new URL('../out/', import.meta.url));
const portraits = JSON.parse(await readFile(new URL('../src/lib/portraits-v1.json', import.meta.url), 'utf8'));
assert.ok(portraits.length <= 50);
const directories = new Set(['assets', 'data', 'publisher-marks', 'research-tools']);
const files = [
  /^(?:_headers|index\.html|sw\.js|manifest\.webmanifest|social-preview\.jpg|app-icon-(?:192|512)\.png)$/,
  /^assets\/[\w.-]+-[\w-]{8,}\.(?:js|css)$/,
  /^data\/ccfddl-LICENSE\.txt$/,
  /^data\/conferences-v1\.json$/,
  /^data\/journal-quartiles-\d+\.json$/,
  ...portraits.map(({id,asset}) => {
    assert.match(id, /^A[0-9]+$/);
    assert.equal(asset, 'data/' + id + '.jpg');
    return new RegExp('^data/' + id + '[.]jpg$');
  }),
  /^data\/scholar-bengio\.jpg$/,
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
const html = await readFile(join(root, 'index.html'), 'utf8');
const canonical = 'https://rishadamin001.github.io/research-tracker-app/';
assert.doesNotMatch(html, /assets\/(?:ManuscriptEntry|ManuscriptEditor|WritingStudio|AtlasPdfPage|pdf\.worker\.min)-/);
assert.equal(html.match(/<link rel="canonical" href="([^"]+)">/)?.[1], canonical);
for (const property of ['og:title', 'og:description', 'og:image', 'og:url']) {
  assert.ok(html.includes('property="' + property + '"'), property + ' missing');
}
assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
assert.equal(html.match(/property="og:image" content="([^"]+)"/)?.[1], canonical + 'social-preview.jpg');
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '');
assert.equal(schema['@type'], 'WebApplication');
assert.equal(schema.url, canonical);
assert.equal(schema.isAccessibleForFree, true);
const preview = await readFile(join(root, 'social-preview.jpg'));
assert.equal(preview.readUInt16BE(0), 0xffd8);
assert.ok(preview.length < 200_000);
for (const asset of ['data/scholar-bengio.jpg', ...portraits.map(item => item.asset)]) {
const portrait = await readFile(join(root, asset));
assert.equal(portrait.readUInt16BE(0), 0xffd8);
assert.ok(portrait.length < 50_000);
}
await import('./check-production-policy.mjs');
console.log('Verified guest-only Pages files.');
