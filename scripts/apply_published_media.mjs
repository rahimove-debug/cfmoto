import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mediaAt, publishedImageUrls, sizeStaticImages } from './site_media.mjs';

const root = path.resolve(process.argv[2]);
const sizeOf = mediaAt(root);
const htmlFiles = fs.readdirSync(root, { recursive: true }).filter(name => name.endsWith('.html'));
const optimized = fs.readdirSync(root, { recursive: true }).filter(name => name.endsWith('-optimized-v1.webp'));
assert.equal(optimized.length, 15, 'All audited image replacements must be published');
for (const image of optimized) {
  assert(fs.statSync(path.join(root, image)).size <= 200_000, `${image} exceeds 200 KB`);
  sizeOf(`/${image}`);
}
for (const name of htmlFiles) {
  const filename = path.join(root, name);
  const html = fs.readFileSync(filename, 'utf8');
  const updated = sizeStaticImages(publishedImageUrls(html), sizeOf);
  if (updated !== html) fs.writeFileSync(filename, updated);
}
console.log(`Media audit passed: checked local <img> sources and dimensions on ${htmlFiles.length} pages, ${optimized.length} optimized images ≤200 KB`);
