// Audit the final deployment, not the imported snapshot. No network requests.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.argv[2] || path.join(root, 'dist'));
const origin = 'https://cfmoto.az';
const read = file => fs.readFileSync(file, 'utf8');
const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(item =>
  item.isDirectory() ? walk(path.join(directory, item.name)) : path.join(directory, item.name));
const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)]
  .map(([, key, value]) => [key.toLowerCase(), value.replaceAll('&amp;', '&')]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(match => attributes(match[0]));
const publicFiles = walk(dist);
const htmlFiles = publicFiles.filter(file => file.endsWith('/index.html'));
const usedUnits = JSON.parse(read(path.join(root, 'scripts/used_motorcycles.json')));
const usedRoutes = ['/ikinci-el-motosikletler/', '/ru/motocikly-s-probegom/'];
const pages = new Map();
const schemas = [];
const localFile = url => {
  const pathname = decodeURIComponent(new URL(url, origin).pathname);
  const file = path.join(dist, pathname);
  assert(file.startsWith(dist + path.sep) || file === dist, `Path escapes published root: ${url}`);
  return pathname.endsWith('/') ? path.join(file, 'index.html') : file;
};

for (const file of htmlFiles) {
  const relative = path.relative(dist, file);
  const expected = origin + '/' + relative.replace(/index\.html$/, '');
  const html = read(file);
  const links = tags(html, 'link');
  const canonical = links.filter(link => link.rel === 'canonical').map(link => link.href);
  assert.deepEqual(canonical, [expected], `${relative}: exactly one self canonical`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert(title, `${relative}: title missing`);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1, `${relative}: one primary heading`);
  const metadata = tags(html, 'meta');
  const content = key => metadata.find(meta => (meta.name || meta.property) === key)?.content;
  const ru = relative.startsWith('ru/');
  const usedPath = usedRoutes[ru ? 1 : 0];
  const header = html.match(/<header [^>]*class="site-header[^"]*"[^>]*>.*?<\/header>/s)?.[0] || '';
  assert.equal(tags(header, 'a').filter(a => a.href === usedPath).length, 1, `${relative}: used motorcycle menu entry`);
  if (/^(?:motosiklet|ru\/motocikly)\/index\.html$/.test(relative)) {
    assert(tags(html, 'a').some(a => a.class === 'used-entry' && a.href === usedPath), `${relative}: visible used catalogue entry`);
  }
  if (relative === 'index.html' || relative === 'ru/index.html') {
    const featured = usedUnits.filter(b => b.photos?.length).slice(0, 4);
    const section = html.match(/<section class="home-used" id="ikinci-el"[^>]*>.*?<\/section>/s)?.[0];
    assert.equal(Boolean(section), Boolean(featured.length), relative + ' used inventory visibility');
    if (section) {
      const models = html.match(/<section class="model-section section" id="modeller"[^>]*>.*?<\/section>/s)?.[0];
      assert(models && html.includes(models + section), `${relative}: used listings follow the new-model section`);
      assert(header.includes('href="#ikinci-el"') && section.includes('href="' + usedPath + '"'));
      const units = [...section.matchAll(/<a class="home-used-bike"[^>]*>.*?<\/a>/gs)].map(m => m[0]);
      assert.deepEqual(units.map(a => tags(a, 'a')[0].href), featured.map(b => usedPath + '#' + b.slug));
      for (const [i, bike] of featured.entries()) {
        assert.equal(tags(units[i], 'img')[0].src, bike.cardPhoto || bike.photos[0]);
        assert(units[i].includes(bike.model.replace(/^CFMOTO /, '')));
        for (const v of [bike.year, bike.km, bike.price]) {
          if (v != null) assert(units[i].replaceAll(' ', '').includes(String(v)), bike.slug);
        }
      }
    }
  }
  if (expected === origin + usedPath) {
    assert.equal(content('og:url'), expected);
    assert.equal(content('og:title'), title);
    assert(html.includes('data-keep-search=""') && html.includes(`href="${usedRoutes[ru ? 0 : 1]}"`));
    assert(html.includes('"@type":"CollectionPage"') && !html.includes('"@type":"Offer"'));
    assert.equal((html.match(/<article [^>]*class="used-unit/g) || []).length, usedUnits.length);
    const cards = [...html.matchAll(/<article id="([\w-]+)" class="used-unit[^"]*">.*?<\/article>/gs)];
    for (const bike of usedUnits) {
      const card = cards.find(match => match[1] === bike.slug)?.[0];
      assert(card && html.includes(`href="#${bike.slug}"`), `${relative}: used listing ${bike.slug}`);
      assert.deepEqual(tags(card, 'img').map(photo => photo.src), bike.photos || []);
      const originals = tags(card, 'a').map(a => a.href).filter(href => href.startsWith('/gallery/used/'));
      assert.deepEqual(originals, bike.originals || bike.photos || []);
      assert(originals.every(url => fs.existsSync(localFile(url))));
      const chat = tags(card, 'a').find(a => a['data-contact-area'] === 'sales');
      const prefill = new URL(chat.href).searchParams.get('text').replaceAll(' ', '');
      assert(prefill.includes(expected + '#' + bike.slug) && prefill.includes(bike.model));
      for (const value of [bike.year, bike.km, bike.price]) if (value != null) {
        assert(card.replaceAll(' ', '').includes('>' + value) && prefill.includes(String(value)), bike.slug);
      }
    }
    const prompt = html.match(/<div class="used-controls".*?<\/div>/s)?.[0];
    assert(prompt?.includes('data-model') && prompt.includes('data-budget'));
    const link = tags(prompt, 'a')[0];
    const url = new URL(link.href);
    assert.equal(url.origin + url.pathname, 'https://wa.me/994512332484');
    assert.equal(link['data-contact-area'], 'sales');
    assert(url.searchParams.get('text').includes(ru ? 'с пробегом' : 'İkinci əl'));
    assert.equal(tags(html, 'a').filter(a => a.href === link.href).length, 4, 'All four general contacts use the same prefill');
  }
  if (relative === 'ru/index.html') {
    for (const key of ['og:image:alt', 'twitter:image:alt']) {
      assert(content(key)?.includes('Мотоцикл'), `${relative}: Russian social image text missing`);
    }
  }
  if (/^(?:aksesuar-konfiquratoru|ru\/konfigurator-aksessuarov)\/index\.html$/.test(relative)) {
    for (const channel of ['og', 'twitter']) {
      assert.equal(content(`${channel}:title`), title, `${relative}: ${channel} title differs from page title`);
      assert.equal(content(`${channel}:description`), content('description'), `${relative}: ${channel} description differs from page description`);
      if (relative.startsWith('ru/')) {
        const image = content(`${channel}:image`);
        assert(image?.startsWith(`${origin}/gallery/`) && fs.existsSync(localFile(image)), `${relative}: Russian social image missing`);
        assert.equal(content(`${channel}:image:type`), 'image/webp', `${relative}: Russian social image type`);
      }
    }
  }
  for (const meta of metadata) {
    if (/^(robots|googlebot)$/i.test(meta.name || '')) {
      assert(!/\b(noindex|none)\b/i.test(meta.content || ''), `${relative}: indexing blocked`);
    }
  }
  for (const alternate of links.filter(link => link.rel === 'alternate' && link.hreflang)) {
    assert(alternate.href.startsWith(origin + '/'), `${relative}: wrong alternate origin`);
    assert(fs.existsSync(localFile(alternate.href)), `${relative}: missing alternate ${alternate.href}`);
  }
  // Module URLs are rewritten in the final sales step. Catch missing imports
  // and local CSS/JS/model routes introduced by any subsequent transformation.
  for (const element of [...links, ...tags(html, 'script'), ...tags(html, 'a')]) {
    const url = element.src || element.href;
    if (!url || !url.startsWith('/') || url.startsWith('//')) continue;
    const pathname = new URL(url, origin).pathname;
    if (/\.(js|css)$/.test(pathname) || /^(\/ru)?\/model\//.test(pathname)) {
      assert(fs.existsSync(localFile(url)), `${relative}: broken local dependency ${url}`);
    }
  }
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gs)) {
    schemas.push([relative, JSON.parse(match[1])]);
  }
  pages.set(expected, { relative, links });
}

const sitemap = read(path.join(dist, 'sitemap.xml'));
const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.equal(new Set(listed).size, listed.length, 'Duplicate sitemap URLs');
assert.deepEqual([...listed].sort(), [...pages.keys()].sort(), 'Sitemap must list every final canonical page exactly once');
const sitemapNodes = [...sitemap.matchAll(/<url>(.*?)<\/url>/gs)].map(match => match[1]);
assert.equal(sitemapNodes.length, listed.length, 'Every sitemap URL must have one node');
for (const node of sitemapNodes) {
  const location = node.match(/<loc>(.*?)<\/loc>/)?.[1];
  const lastmods = [...node.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map(match => match[1]);
  assert.equal(lastmods.length, 1, `${location}: exactly one sitemap lastmod`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(lastmods[0]), `${location}: ISO sitemap lastmod`);
  assert(Number.isFinite(Date.parse(`${lastmods[0]}T00:00:00Z`)), `${location}: valid sitemap lastmod`);
}
for (const [url, page] of pages) {
  for (const alternate of page.links.filter(link => link.rel === 'alternate' && link.hreflang !== 'x-default' && link.hreflang)) {
    const target = pages.get(alternate.href);
    assert(target?.links.some(link => link.rel === 'alternate' && link.href === url), `${page.relative}: non-reciprocal language link`);
  }
}
const configuratorUrl = `${origin}/aksesuar-konfiquratoru/`;
const russianConfiguratorUrl = `${origin}/ru/konfigurator-aksessuarov/`;
const configuratorAlternates = pages.get(configuratorUrl)?.links
  .filter(link => link.rel === 'alternate' && link.hreflang)
  .map(link => [link.hreflang, link.href]);
assert.deepEqual(configuratorAlternates, [['az', configuratorUrl], ['ru', russianConfiguratorUrl], ['x-default', configuratorUrl]],
  'Configurator must publish reciprocal AZ/RU and x-default hreflang');
const robots = read(path.join(dist, 'robots.txt'));
assert(!/^Disallow:\s*\/\s*$/m.test(robots), 'robots.txt blocks the entire site');
assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`), 'robots.txt sitemap missing');
assert(!/X-Robots-Tag:\s*.*\b(noindex|none)\b/i.test(read(path.join(dist, '_headers'))), 'Published headers block indexing');

let products = 0;
function inspectSchema(value, relative) {
  if (!value || typeof value !== 'object') return;
  if (/^ru\/novosti\/[^/]+\/index\.html$/.test(relative) && value['@type'] === 'BreadcrumbList') {
    assert.equal(value.itemListElement.find(item => item.position === 1)?.item, `${origin}/ru/`, `${relative}: Russian home breadcrumb`);
  }
  if (value['@type'] === 'Product') {
    products++;
    const offer = value.offers;
    assert(offer?.['@type'] === 'Offer', `${relative}: Product offer missing`);
    assert.equal(offer.priceCurrency, 'AZN', `${relative}: Product currency`);
    const slug = offer.url?.match(/\/model\/([^/]+)\/$/)?.[1];
    if (slug === 'cforce-c6-pro') {
      assert.equal(String(offer.price), '16900', `${relative}: C6 preorder price`);
      assert.equal(offer.availability, 'https://schema.org/PreOrder', `${relative}: C6 preorder availability`);
      assert.equal(offer.validFrom, undefined, `${relative}: C6 offer start date must not be invented`);
      assert.equal(offer.priceValidUntil, undefined, `${relative}: C6 offer end date must not be invented`);
    }
    if (slug === '550cl-c') {
      assert.equal(String(offer.price), '12590', `${relative}: 550CL-C price`);
      assert.equal(offer.availability, 'https://schema.org/OutOfStock', `${relative}: 550CL-C availability`);
    }
    if (slug === 'zeeho-ez4') assert.equal(offer.validFrom, '2026-10-27', `${relative}: EZ4 offer start`);
    if (['675sr-r', '750sr-s'].includes(slug)) assert.equal(offer.priceValidUntil, '2026-12-31', `${relative}: SR campaign expiry`);
    if (slug === '450cl-c') assert.equal(offer.priceValidUntil, '2027-01-31', `${relative}: 450CL-C campaign expiry`);
    if (slug === '800mt-x') assert.equal(offer.priceValidUntil, undefined, `${relative}: stock-limited campaign has no stated expiry`);
    for (const [key, previousDefault] of [['validFrom', '2026-09-09'], ['priceValidUntil', '2027-09-01']]) {
      const date = offer[key];
      if (date === undefined) continue;
      assert.notEqual(date, previousDefault, `${relative}: legacy default ${key}`);
      assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().startsWith(date), `${relative}: invalid ${key}`);
    }
    if (offer.validFrom && offer.priceValidUntil) assert(offer.validFrom <= offer.priceValidUntil, `${relative}: offer starts after expiry`);
    if (relative.startsWith('ru/novosti/')) assert(offer.url?.startsWith(`${origin}/ru/model/`), `${relative}: Russian product offer URL`);
    assert(pages.has(offer.url), `${relative}: offer destination is not canonical`);
  }
  Object.values(value).forEach(child => inspectSchema(child, relative));
}
schemas.forEach(([relative, schema]) => inspectSchema(schema, relative));
assert(products >= 100, 'Missing localized Product schemas');

const redirects = new Map(read(path.join(dist, '_redirects')).split('\n')
  .filter(line => line.trim() && !line.startsWith('#')).map(line => {
    const [source, destination, status] = line.trim().split(/\s+/);
    assert.equal(status, '301', `Legacy redirect must be permanent: ${source}`);
    const target = new URL(destination, origin);
    assert(pages.has(target.origin + target.pathname), `Redirect target missing: ${source} -> ${destination}`);
    return [source, destination];
  }));
// Independent fixture from the GSC email, not derived from the generator map.
const oldCredit = encodeURI('/qi\u0307ymət-hi\u0307ssəvi\u0307-ödəni\u0307ş');
for (const source of [oldCredit, oldCredit + '/', encodeURI('/qiymət-hissəvi-ödəniş'), encodeURI('/qiymət-hissəvi-ödəniş/')]) {
  assert.equal(redirects.get(source), '/kredit/', `Missing traffic-bearing credit redirect: ${source}`);
}
const oldMotorcycle = encodeURI('/motosi\u0307klet');
for (const source of [oldMotorcycle, oldMotorcycle + '/']) {
  assert.equal(redirects.get(source), '/motosiklet/', `Missing legacy motorcycle redirect: ${source}`);
}
for (const locale of ['', '/ru']) {
  const categoryPaths = locale ? ['/ru/motocikly/', '/ru/kvadrocikly/', '/ru/buggy/'] : ['/motosiklet/', '/kvadrosikl/', '/buggy/'];
  const linked = new Set(categoryPaths.flatMap(category => tags(read(localFile(category)), 'a')
    .map(link => link.href).filter(href => href?.startsWith(`${locale}/model/`))));
  assert.equal(linked.size, 51, `${locale || 'az'}: every model must have a full-category link`);
  for (const href of linked) assert(pages.has(origin + href), `Category model route is not canonical: ${href}`);
}
console.log(`Published SEO audit passed: ${pages.size} final canonical pages, reciprocal languages, sitemap, assets, ${products} Product offers, ${redirects.size} redirects and full AZ/RU category coverage.`);
