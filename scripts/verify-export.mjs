import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

const root = resolve('out');
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
const origin = 'https://static.example';
const failures = [];
let checked = 0;
await access(resolve(root, 'index.html'));
await access(resolve(root, '.nojekyll'));
for (const removed of ['admin', 'api']) {
  assert.equal(await stat(resolve(root, removed)).then(() => true, () => false), false, `${removed} must not be exported`);
}

async function checkReference(reference, source) {
  if (!reference || /^(#|data:|https?:|\/\/|mailto:|tel:)/.test(reference)) return;
  const sourceUrl = `${origin}${basePath}/${relative(root, source).split(sep).join('/')}`;
  const url = new URL(reference.replaceAll('&amp;', '&'), sourceUrl);
  if (!url.pathname.startsWith(`${basePath}/`)) {
    failures.push(`${relative(root, source)}: outside the Pages path: ${reference}`);
    return;
  }
  const file = resolve(root, `.${decodeURIComponent(url.pathname.slice(basePath.length))}`);
  if (!file.startsWith(`${root}${sep}`) && file !== root) {
    failures.push(`${relative(root, source)}: invalid path: ${reference}`);
    return;
  }
  checked++;
  if (!(await stat(file).then(() => true, () => false))) failures.push(`${relative(root, source)}: missing ${reference}`);
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) { await walk(file); continue; }
    if (!/\.(html|css)$/.test(entry.name)) continue;
    const source = await readFile(file, 'utf8');
    const pattern = entry.name.endsWith('.html') ? /(?:src|href)=["']([^"']+)["']/g : /url\(\s*["']?([^\s"')]+)["']?\s*\)/g;
    for (const match of source.matchAll(pattern)) await checkReference(match[1], file);
  }
}
await walk(root);
assert.equal(failures.length, 0, failures.join('\n'));
console.log(`Static export verified: ${checked} local references, base path ${basePath || '/'}, no admin or API routes.`);
