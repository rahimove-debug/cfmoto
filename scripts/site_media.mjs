import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const optimized = [
  '/official-800mtx-hero.webp',
  '/gallery/z10-4-1.webp', '/gallery/cforce-c4-1.webp', '/gallery/450mt-2.webp',
  '/gallery/cforce-c4-3.webp', '/gallery/cforce1000-mv-1.webp',
  '/gallery/cfmoto-eicma-2026-550mt-x.jpg', '/gallery/cfmoto-eicma-2026-v4sr-rr-carbon-black.jpg',
  ...['race', 'moto2-podium', 'moto3-podium', 'hero'].map(name => `/gallery/quiles-sachsenring-2026-${name}.jpg`),
  ...['performance', 'talent'].map(name => `/gallery/cfmoto-brembo-partnership-${name}.jpg`),
  '/models/aura-150-ivory-white-official-v1.png',
];

export function publishedImageUrls(text) {
  for (const image of optimized) {
    text = text.replaceAll(image, image.replace(/\.[^.]+$/, '-optimized-v1.webp'));
  }
  return text;
}

function sizeOfFile(filename) {
  const bytes = fs.readFileSync(filename);
  if (bytes.toString('ascii', 1, 4) === 'PNG') return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes.toString('ascii', 8, 12) === 'WEBP') {
    const format = bytes.toString('ascii', 12, 16);
    if (format === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (format === 'VP8L') {
      const size = bytes.readUInt32LE(21);
      return [1 + (size & 0x3fff), 1 + ((size >>> 14) & 0x3fff)];
    }
    if (format === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let offset = 2; offset + 8 < bytes.length && bytes[offset] === 0xff;) {
      const type = bytes[offset + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(type)) {
        return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
      }
      offset += 2 + bytes.readUInt16BE(offset + 2);
    }
  }
  if (filename.endsWith('.svg')) {
    const viewBox = bytes.toString().match(/\bviewBox="[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)"/);
    if (viewBox) return [Number(viewBox[1]), Number(viewBox[2])];
  }
  return undefined;
}

function localPath(url) {
  if (typeof url !== 'string' || !/^(?:https:\/\/cfmoto\.az)?\/(?!\/)/.test(url)) return undefined;
  return decodeURIComponent(url.replace(/^https:\/\/cfmoto\.az/, '').split(/[?#]/)[0]);
}

export function mediaAt(root) {
  const sizes = new Map();
  return url => {
    const relative = localPath(url);
    if (!relative) return undefined;
    if (!sizes.has(relative)) {
      const filename = path.join(root, relative);
      assert(fs.existsSync(filename), `Missing local image ${relative}`);
      const size = sizeOfFile(filename);
      assert(size?.every(value => value > 0), `Could not read dimensions of ${relative}`);
      sizes.set(relative, size);
    }
    return sizes.get(relative);
  };
}

export function mobileModelImage(source, width) {
  // The C5 gallery and its hero contain the same side view at the same scale.
  const original = source === '/gallery/cforce-c5-1.webp' ? '/models/cforce-c5.webp' : source;
  const mobileVariants = [
    '/models/450mt.webp',
    '/gallery/450mt-1.webp',
    '/models/cforce-c5.webp',
    '/models/700mt-nebula-white-official-v1.webp',
    '/models/cflite-230-dual-zephyr-blue-official-v1.webp',
  ];
  if (!mobileVariants.includes(original)) return;
  const small = original.replace('.webp', '-mobile-900.webp');
  return { srcSet: small + ' 900w, ' + source + ' ' + width + 'w', sizes: '(max-width: 767px) 100vw, ' + width + 'px' };
}

function imageElement(jsx, props, key) {
  const source = props.src?.split(/[?#]/)[0];
  const size = source && sizes[source];
  const responsive = size && !props.srcSet && mobileModelImage(source, size[0]);
  if (responsive) props = { ...props, ...responsive };
  if (!size || (props.width && props.height)) return jsx('img', props, key);
  return jsx('img', { ...props, width: props.width || size[0], height: props.height || size[1] }, key);
}

export function writeClientMedia(root) {
  const sizes = {};
  const readSize = mediaAt(root);
  for (const folder of ['gallery', 'models']) {
    for (const name of fs.readdirSync(path.join(root, folder), { recursive: true }).sort()) {
      if (!/\.(?:webp|png|jpe?g)$/i.test(name) || name.endsWith('-mobile-900.webp')) continue;
      const url = `/${folder}/${name}`;
      if (publishedImageUrls(url) === url) sizes[url] = readSize(url);
    }
  }
  for (const url of ['/assets/cfmoto-logo-transparent-v1.svg', '/cfmoto-logo-black.png']) sizes[url] = readSize(url);
  const script = `const sizes = ${JSON.stringify(sizes)};\n${mobileModelImage.toString()}\nexport ${imageElement.toString()}\n`;
  fs.writeFileSync(path.join(root, 'assets', 'site-image-dimensions.js'), script);
}

export function patchClientImages(source) {
  const imageJsx = /\(0,([\w$]+)\.jsx\)\(`img`,/g;
  if (!imageJsx.test(source)) return source;
  return 'import { imageElement } from "./site-image-dimensions.js";\n' + source.replace(imageJsx, 'imageElement($1.jsx,');
}

export function sizeStaticImages(html, readSize) {
  return html.replace(/<img\b(?:[^'">]|"[^"]*"|'[^']*')*>/gi, tag => {
    const url = tag.match(/\ssrc=(?:"([^"]+)"|'([^']+)')/i)?.slice(1).find(Boolean)?.replaceAll('&amp;', '&');
    const size = readSize(url);
    if (!size) return tag;
    const [width, height] = size;
    let attributes = '';
    if (!/\swidth=/i.test(tag)) attributes += ` width="${width}"`;
    if (!/\sheight=/i.test(tag)) attributes += ` height="${height}"`;
    return tag.replace(/\/?\s*>$/, end => attributes + end);
  });
}
