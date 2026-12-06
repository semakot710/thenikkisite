import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values } = parseArgs({ options: {
  input: { type: 'string' }, output: { type: 'string' }, 'travel-widths': { type: 'string' },
} });
assert(values.input && values.output && values['travel-widths'],
  'Usage: node scripts/pack-panther-sequence.mjs --input frames --output public/panther/walk-v1 --travel-widths 0.5384615385');
const travelInFrameWidths = Number(values['travel-widths']);
assert(travelInFrameWidths > 0 && Number.isFinite(travelInFrameWidths), 'Supply the measured travel over the whole pass.');
const input = resolve(values.input), output = resolve(values.output), publicRoot = resolve('public');
assert(output.startsWith(publicRoot + sep), 'Output must be inside public/.');
const files = (await readdir(input)).filter(name => /^\d+\.png$/.test(name)).sort((a, b) => Number(a.split('.')[0]) - Number(b.split('.')[0]));
assert(files.length >= 48 && files.length <= 180, 'Expected 48–180 numbered transparent PNG frames from one continuous pass.');
const frames = [], hashes = new Set();
for (const name of files) {
  const bytes = await readFile(resolve(input, name));
  const metadata = await sharp(bytes).metadata();
  assert(metadata.hasAlpha, `${name}: transparent RGBA source required.`);
  assert(metadata.width === metadata.height * 2, `${name}: source must have a 2:1 frame.`);
  if (frames.length) assert(metadata.width === frames[0].width, 'Every frame must have the same size and alignment.');
  hashes.add(createHash('sha256').update(bytes).digest('hex'));
  frames.push({ bytes, width: metadata.width });
}
assert(hashes.size > files.length / 2, 'The source does not contain enough distinct animation frames.');
await mkdir(output, { recursive: true });
const manifest = { version: 1, frameCount: frames.length, columns: 2, rows: 2, travelInFrameWidths, variants: [] };
for (const width of [640, 1280]) {
  const height = width / 2, pages = [];
  for (let first = 0; first < frames.length; first += 4) {
    const layers = await Promise.all(frames.slice(first, first + 4).map(async (frame, i) => ({
      input: await sharp(frame.bytes).resize(width, height).png().toBuffer(),
      left: i % 2 * width, top: Math.floor(i / 2) * height,
    })));
    const name = `${width}-${String(first / 4).padStart(2, '0')}.webp`;
    await sharp({ create: { width: width * 2, height: height * 2, channels: 4, background: '#00000000' } })
      .composite(layers).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(resolve(output, name));
    pages.push('/' + relative(publicRoot, resolve(output, name)).split(sep).join('/'));
  }
  manifest.variants.push({ width, height, pages });
}
await writeFile(resolve(output, 'sequence.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Packed ${frames.length} frames; review the pass before assigning its manifest in lib/panther-sequence-config.ts.`);
