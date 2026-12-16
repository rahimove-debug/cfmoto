import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentModule, modelPageMarkup, updateRscElements } from './sales_render.mjs';
import { mediaAt, mobileModelImage, publishedImageUrls } from './site_media.mjs';
import { contactProps, mobileCopy } from './mobile_layout.mjs';
import { deferredFeaturePhoto } from './model_mobile.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const assets = path.join(dist, 'assets');
const read = file => fs.readFileSync(file, 'utf8');
const manifest = JSON.parse(read(path.join(dist, 'sales-build.json')));
const main = /<main class="model-page">.*?<\/main>/s;
const campaignRelated = new Set(['800mt-x', 'z10-4', '450cl-c', '450cl-c-bobber']);
const priceText = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const element = (tag, props) => ['$', tag, null, props];
const readSize = mediaAt(dist);
const englishTerms = new Set(['Sport Racing', 'Utility ATV', 'Cruiser', 'CFMOTO Azerbaijan']);

function updateRelatedCard(props, model, locale) {
  const photo = props.children[0]?.[3]?.children?.[3];
  if (photo?.src?.startsWith('/models/')) {
    const image = photo.src.replace('/models/', '/models/cards/');
    if (fs.existsSync(path.join(dist, image))) Object.assign(photo, { src: image, decoding: 'async', fetchPriority: 'low' });
  }
  if (model?.listPrice && campaignRelated.has(model.slug)) {
    const price = props.children.find(child => child[1] === 'p')[3];
    price.className = 'campaign-menu-price';
    const campaign = locale === 'ru' ? 'Акция' : 'Kampaniya';
    price.children = [
      element('del', { children: `${priceText.format(model.listPrice)} AZN` }),
      element('span', { children: `${priceText.format(model.price)} AZN · ${campaign}` }),
      ' ', element('b', { children: '↗︎' }),
    ];
  }
}

const audit = process.argv.includes('--audit');
let checked = 0;
for (const [locale, files] of Object.entries(manifest.locales)) {
  const mobile = mobileCopy(locale);
  const models = new Map(componentModule(path.join(assets, files.menu)).n.map(model => [model.slug, model]));
  const folder = path.join(dist, locale === 'ru' ? 'ru/model' : 'model');
  for (const slug of fs.readdirSync(folder)) {
    const filename = path.join(folder, slug, 'index.html');
    let html = read(filename);
    if (!html.includes('__VINEXT_RSC_CHUNKS__')) continue;
    const markup = html.match(main)?.[0];
    assert(markup, `${locale}/${slug}: missing model HTML`);
    if (!audit) {
      html = publishedImageUrls(html);
      html = html.replace(/<link\b(?=[^>]*as="image")(?=[^>]*href="(\/models\/[^"]+\.webp)")[^>]*>/g, (tag, src) => {
        const responsive = mobileModelImage(src, readSize(src)[0]);
        return responsive ? tag.replace('<link ', '<link imagesrcset="' + responsive.srcSet + '" imagesizes="' + responsive.sizes + '" ') : tag;
      });
      // The product metadata audit owns the visible schema, including stable
      // offer dates and URLs. Use the same schema in the initial React tree.
      const schema = publishedImageUrls(markup).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];
      assert(schema, `${locale}/${slug}: missing Product JSON-LD`);
      const featurePhotos = new WeakSet();
      html = updateRscElements(html, ([, tag, key, props]) => {
        if (tag === 'div' && props.className === 'model-feature-image') {
          const children = props.children?.[0] === '$' ? [props.children] : props.children || [];
          for (const child of children) {
            if (child?.[1] === 'img' && child[3].loading === 'lazy') featurePhotos.add(child[3]);
          }
        }
        if (tag === 'script' && props.type === 'application/ld+json' && props.dangerouslySetInnerHTML?.__html.includes('"@type":"Product"')) {
          props.dangerouslySetInnerHTML.__html = schema;
        }
        if (tag === 'img' && props.src === '/assets/cfmoto-logo-transparent-v1.svg') {
          Object.assign(props, { width: 159, height: 34 });
        } else if (tag === 'img') {
          const size = readSize(props.src);
          if (size) {
            props.width ??= size[0];
            props.height ??= size[1];
            if (!props.srcSet) Object.assign(props, mobileModelImage(props.src, size[0]));
            if (featurePhotos.has(props)) Object.assign(props, deferredFeaturePhoto(props, size[0]));
          }
        }
        if (/^\/(?:ru\/)?model\/[\w-]+$/.test(props.href || '')) props.href += '/';
        if (typeof props.children === 'string' && englishTerms.has(props.children)) props.lang = 'en';
        if (Array.isArray(props.children) && props.children.includes(' CFMOTO Azerbaijan')) {
          props.children = props.children.flatMap(child => child === ' CFMOTO Azerbaijan'
            ? [' ', element('span', { lang: 'en', children: 'CFMOTO Azerbaijan' })] : [child]);
        }
        if (locale === 'ru' && typeof props.href === 'string') {
          props.href = props.href.replace('/aksesuar-konfiquratoru/', '/ru/konfigurator-aksessuarov/')
            .replace('/xeberler/', '/ru/novosti/');
        }
        if (tag === 'nav' && props.className === 'main-nav detail-nav') {
          const href = locale === 'ru' ? '/ru/kalkulyator-podveski/' : '/asqi-kalkulyatoru/';
          const credit = props.children.findIndex(child => child?.[3]?.href?.includes('kredit'));
          assert(credit >= 0, `${locale}/${slug}: credit link missing from navigation`);
          const link = element('a', { href, 'data-suspension-entry': 'true', dangerouslySetInnerHTML: { __html: mobile.suspension } });
          const existing = props.children.findIndex(child => child?.[3]?.href === href);
          if (existing < 0) props.children.splice(credit + 1, 0, link);
          else props.children[existing] = link;
          props.children.push(element('div', contactProps('menu', mobile.menu)));
        }
        if (tag === 'footer') props.children.splice(-1, 0, element('div', contactProps('footer', mobile.footer)));
        if (props.className === 'related-card') updateRelatedCard(props, models.get(key), locale);
        if (locale === 'ru' && /^800mt-(?:x|explore)$/.test(slug) && tag === 'strong' && props.children === 'Touring') {
          props.children = 'Туристический';
        }
      });
      html = html.replace(main, () => modelPageMarkup(assets, html));
      fs.writeFileSync(filename, html);
    } else {
      assert.equal(markup, modelPageMarkup(assets, html), `${locale}/${slug}: published model differs from initial client render`);
    }
    checked++;
  }
}
assert.equal(checked, 94, 'All React model routes must be included in the hydration check');
console.log(`Model hydration ${audit ? 'audit passed' : 'rendered'} for ${checked} routes`);
