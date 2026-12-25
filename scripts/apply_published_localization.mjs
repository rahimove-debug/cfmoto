import assert from 'node:assert/strict';
import { usedMotorcycles, usedPage } from './used_motorcycles.mjs';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  configuratorPath, configuratorTitle, configuratorDescription, russianConfiguratorPath, russianCategories,
  translateConfigurator,
} from './configurator_ru_copy.mjs';
import { mediaAt, publishedImageUrls } from './site_media.mjs';
import { russianProductDescription, russianProductName } from './catalog_ru_copy.mjs';
import { contactProps, mobileCopy, salesPhone, salesWhatsApp } from './mobile_layout.mjs';
import { taskbarComponent } from './mobile_taskbar.mjs';
import { configuratorHeader, siteHeaderBlock, siteLanguageSwitcher } from './mobile_header.mjs';

const root = path.resolve(process.argv[2]);
const origin = 'https://cfmoto.az';
const russianNews = '/ru/novosti/';
const news = '/xeberler/';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, text) => {
  const fullPath = path.join(root, file);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, text);
};
const pageFile = route => `${route}index.html`;
const articleCopy = JSON.parse(fs.readFileSync(new URL('./news_ru_copy.json', import.meta.url), 'utf8'));
const checksum = text => createHash('sha256').update(text).digest('hex').slice(0, 16);
const languages = new Map([[configuratorPath, russianConfiguratorPath]]);

function alternates(az, ru, xml = false) {
  const prefix = xml ? 'xhtml:' : '';
  return Object.entries({ az, ru, 'x-default': az }).map(([lang, route]) =>
    `<${prefix}link rel="alternate" hreflang="${lang}" href="${origin}${route}"/>`).join('');
}

function setAlternates(html, own, az, ru) {
  html = html.replace(/<link rel="alternate" hreflang="(?:az|ru|x-default)"[^>]*>\s*/gi, '');
  const canonical = /<link rel="canonical" href="[^"]+"\s*\/?>/g;
  assert.equal([...html.matchAll(canonical)].length, 1, `${own} must have exactly one canonical`);
  html = html.replace(canonical, `<link rel="canonical" href="${origin}${own}"/>${alternates(az, ru)}`);
  const switcher = siteLanguageSwitcher(own === az ? 'az' : 'ru', own === az ? ru : az);
  html = html.replace(/<nav class="language-switcher"[^>]*>.*?<\/nav>/s, switcher);
  return html.replace(/\\"rel\\":\\"canonical\\",\\"href\\":\\"[^"\\]+\\"\}\]/, canonicalNode => {
    const next = Object.entries({ az, ru, 'x-default': az }).map(([lang, route]) => JSON.stringify([
      '$', 'link', `cfmoto-hreflang-${lang}`, { rel: 'alternate', hrefLang: lang, href: origin + route },
    ]).replaceAll('"', '\\"')).join(',');
    return canonicalNode + ',' + next;
  });
}

function russianSiteLinks(html) {
  return html.replace(/\/aksesuar-konfiquratoru\/(?=["'`\\?#<])/g, russianConfiguratorPath)
    .replaceAll(news, russianNews);
}

function configureTitle(html) {
  return html.replaceAll('CFMOTO Aksesuar Konfiquratoru: Moto, ATV və Buggy | CFMOTO Azerbaijan', configuratorTitle)
    .replaceAll('Moto, ATV və Buggy üçün aksesuar konfiquratoru | CFMOTO Azərbaycan', configuratorTitle)
    .replaceAll('CFMOTO modelini seç, uyğun aksesuar paketini qur və satış komandası ilə paylaş.', configuratorDescription);
}

function localizeConfiguratorSocialImage(html) {
  // The AZ preview contains Azerbaijani lettering. Use the existing official
  // CFMOTO top-case photo for Russian sharing and keep the declared size in sync.
  const image = '/gallery/800mt-x-2.webp';
  const size = mediaAt(root)(image);
  assert(size, 'Russian configurator preview image missing');
  const [width, height] = size;
  html = html.replace(/https:\/\/cfmoto\.az\/aksesuar-konfiquratoru\/(?:opengraph|twitter)-image\.png\?[\da-f]+/g, origin + image);
  for (const [channel, attribute] of [['og', 'property'], ['twitter', 'name']]) {
    for (const [property, previous, next] of [['type', 'image/png', 'image/webp'], ['width', '1200', width], ['height', '630', height]]) {
      const key = `${channel}:image:${property}`;
      html = html.replace(`${attribute}="${key}" content="${previous}"`, `${attribute}="${key}" content="${next}"`)
        .replace(String.raw`\"${attribute}\":\"${key}\",\"content\":\"${previous}\"`, String.raw`\"${attribute}\":\"${key}\",\"content\":\"${next}\"`);
    }
  }
  return html;
}

const configuratorHeaders = {
  az: configuratorHeader(read('/kredit/index.html'), 'az', russianConfiguratorPath),
  ru: configuratorHeader(russianSiteLinks(read('/ru/kredit/index.html')), 'ru', configuratorPath),
};

function mobileConfiguratorCurrency(source) {
  const page = /(function ep\(\{[^\n]*?\}\)\{)let n,d/;
  assert(page.test(source), 'Missing configurator pricing component');
  return source.replaceAll('" ₼"', 'cfCurrency')
    .replaceAll(' ₼`', '${cfCurrency}`')
    .replaceAll('cfWhatsAppAccessoryLine(e,es)', 'cfWhatsAppAccessoryLine(e,es,cfCurrency)')
    .replace(page, (_, start) => `${start}
      const [cfCurrency,cfSetCurrency]=(0,s.useState)(()=>typeof window!=='undefined'&&matchMedia('(max-width: 767px)').matches?' AZN':' ₼');
      (0,s.useEffect)(()=>{const mobile=matchMedia('(max-width: 767px)');const refresh=()=>cfSetCurrency(mobile.matches?' AZN':' ₼');mobile.addEventListener('change',refresh);return()=>mobile.removeEventListener('change',refresh)},[]);
      let n,d`);
}

function addConfiguratorLanguage(source, ru) {
  const alternate = ru ? configuratorPath : russianConfiguratorPath;
  const lang = ru ? 'az' : 'ru';
  const control = `(0,o.jsx)("a",{className:"configurator-language",href:${JSON.stringify(alternate)}+(typeof window==='undefined'?'':window.location.search),lang:"${lang}",hrefLang:"${lang}",children:"${lang.toUpperCase()}"}),`;
  const anchor = 'className:"nav-actions",children:[';
  assert(source.includes(anchor), 'Missing configurator language control anchor');
  const footer = 'className:"footer-contact",children:[';
  assert(source.includes(footer), 'Missing configurator footer contacts');
  const locale = ru ? 'ru' : 'az';
  const extras = contactProps('footer', mobileCopy(locale).footerExtras);
  const page = /(function em\(\)\{return)(\(0,o\.jsx\)\(s\.Suspense,.*?\))\}(?=function eu\(\))/s;
  assert(page.test(source), 'Missing configurator page boundary');
  const navigation = '(0,o.jsx)("div",{className:"configurator-site-navigation",dangerouslySetInnerHTML:{__html:globalThis.cfmotoConfiguratorHeader||""}})';
  return mobileConfiguratorCurrency(source).replace(anchor, anchor + control)
    .replace(footer, footer + '(0,o.jsx)("div",' + JSON.stringify(extras) + '),')
    .replace(page, (_, start, configurator) => `${start}(0,o.jsxs)(o.Fragment,{children:[${navigation},${configurator},${taskbarComponent(locale, 'o')}]})}`);
}

const azShell = configureTitle(read(pageFile(configuratorPath))).replace(/,\[\\"\$\\",\\"link\\",\\"cfmoto-hreflang-(?:az|ru|x-default)\\",\{[^}]+\}\]/g, '');
const configBundle = azShell.match(/\/aksesuar-konfiquratoru\/_next\/static\/chunks\/app\/page-cfmoto-improvements-[\da-f]+\.js/)[0];
const source = read(configBundle);
const azBundle = addConfiguratorLanguage(source, false);
let ruBundle = translateConfigurator(source)
  .replaceAll('"az-AZ"', '"ru-RU"')
  .replaceAll('"inLanguage":"az"', '"inLanguage":"ru"')
  .replaceAll(`${origin}${configuratorPath}`, `${origin}${russianConfiguratorPath}`)
  .replaceAll(`"${configuratorPath}"`, `"${russianConfiguratorPath}"`)
  .replaceAll(`${origin}/model/`, `${origin}/ru/model/`)
  .replaceAll('href:"/"', 'href:"/ru/"')
  .replaceAll(`"item":"${origin}/"`, `"item":"${origin}/ru/"`);

for (const url of new Set([...ruBundle.matchAll(/"catalogUrl":"([^"]+)"/g)].map(match => match[1]))) {
  const data = JSON.parse(read(url));
  const accessories = data.accessories.map(item => ({
    ...item, category: russianCategories[item.category] ?? item.category,
    name: russianProductName(item.name),
    description: russianProductDescription(translateConfigurator(item.description), item.name),
    image: publishedImageUrls(item.image),
  }));
  const content = JSON.stringify({ ...data, accessories });
  const localizedUrl = `${configuratorPath}catalog/${data.modelId}.ru.${checksum(content)}.json`;
  write(localizedUrl, content);
  ruBundle = ruBundle.replaceAll(url, localizedUrl);
}
ruBundle = addConfiguratorLanguage(publishedImageUrls(ruBundle), true);

const languageCss = '.configurator-language{display:inline-grid;place-items:center;min-width:44px;min-height:44px;padding:0 6px;font-size:12px;font-weight:700}';
const languageCssUrl = `/assets/configurator-language-${checksum(languageCss)}.css`;
write(languageCssUrl, languageCss);
const assetsDir = path.posix.dirname(configBundle);
function writeConfigurator(locale, bundle, shell) {
  new vm.Script(bundle);
  const filename = `page-cfmoto-configurator-${locale}-${checksum(bundle)}.js`;
  write(`${assetsDir}/${filename}`, bundle);
  const own = locale === 'ru' ? russianConfiguratorPath : configuratorPath;
  const header = configuratorHeaders[locale];
  const localized = setAlternates(shell, own, configuratorPath, russianConfiguratorPath)
    .replace(siteHeaderBlock, () => `<div class="${header.className}">${header.dangerouslySetInnerHTML.__html}</div><script>globalThis.cfmotoConfiguratorHeader=document.currentScript.previousElementSibling.innerHTML;</script>`)
    .replaceAll(path.posix.basename(configBundle), filename)
    .replace('</head>', `<link rel="stylesheet" href="${languageCssUrl}"/></head>`);
  write(pageFile(own), localized);
}
writeConfigurator('az', azBundle, azShell);
writeConfigurator('ru', ruBundle, localizeConfiguratorSocialImage(translateConfigurator(azShell))
  .replaceAll('lang="az"', 'lang="ru"').replaceAll('\\"lang\\":\\"az\\"', '\\"lang\\":\\"ru\\"')
  .replaceAll('"inLanguage":"az"', '"inLanguage":"ru"')
  .replaceAll('content="CFMOTO Azərbaycan"', 'content="CFMOTO Азербайджан"')
  .replaceAll(String.raw`\"content\":\"CFMOTO Azərbaycan\"`, String.raw`\"content\":\"CFMOTO Азербайджан\"`)
  .replaceAll('az_AZ', 'ru_RU')
  .replaceAll(`"item":"${origin}/"`, `"item":"${origin}/ru/"`)
  .replace(/\/aksesuar-konfiquratoru\/(?=["\\#])/g, russianConfiguratorPath)
  .replaceAll('supreme-ll-light-latin-az-v1.woff2', 'arimo-cyrillic-v1.woff2'));

const newsFolder = path.join(root, news);
const slugs = fs.readdirSync(newsFolder, { withFileTypes: true }).filter(dir => dir.isDirectory()).map(dir => dir.name);
assert.equal(slugs.length, 8, 'All eight AZ news articles must have a Russian version');

const block = /<!-- CFMOTO:UNIFIED-NAV:HEADER:START -->.*?<!-- CFMOTO:UNIFIED-NAV:HEADER:END -->/s;
const russianHeader = read(pageFile('/ru/kredit/')).match(block)[0];
const splitTags = /(<(?:[^>"']|"[^"]*"|'[^']*')*>)/gs;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: '\u00a0' };
const decode = value => value.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (token, code) =>
  code.startsWith('#') ? String.fromCodePoint(code[1] === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))) : (entities[code] ?? token));
const translate = value => articleCopy[value] ?? value;
function translatedHtml(content) {
  return content.split(splitTags).map((part, index) => {
    if (index % 2 === 0) {
      const text = decode(part.trim());
      return translate(text) !== text ? part.replace(part.trim(), () => escape(translate(text))) : part;
    }
    return part.replace(/(\b(?:aria-label|alt|title|content)=")([^"]*)(")/g, (tag, start, value, end) => {
      const text = decode(value);
      return translate(text) === text ? tag : `${start}${escape(translate(text))}${end}`;
    });
  }).join('');
}

function translateNewsSchema(value) {
  if (typeof value === 'string') return translate(value);
  if (Array.isArray(value)) return value.map(translateNewsSchema);
  if (value && typeof value === 'object') {
    const localized = Object.fromEntries(Object.entries(value).map(([key, val]) => [key, translateNewsSchema(val)]));
    if (localized.inLanguage) localized.inLanguage = 'ru';
    if (localized['@type'] === 'BreadcrumbList') {
      const home = localized.itemListElement.find(item => item.position === 1);
      if (home?.item === `${origin}/`) home.item = `${origin}/ru/`;
    }
    if (['Product', 'Offer'].includes(localized['@type']) && localized.url?.startsWith(`${origin}/model/`)) {
      localized.url = localized.url.replace(`${origin}/model/`, `${origin}/ru/model/`);
    }
    return localized;
  }
  return value;
}

for (const slug of ['', ...slugs]) {
  const tail = slug ? `${slug}/` : '';
  const az = news + tail;
  const ru = russianNews + tail;
  languages.set(az, ru);
  const azPage = read(pageFile(az));
  assert(articleCopy[decode(azPage.match(/<title>(.*?)<\/title>/s)[1])], `${az}: missing Russian metadata title`);
  write(pageFile(az), setAlternates(azPage, az, az, ru));
  let localized = translatedHtml(azPage)
    .replace(block, russianHeader.replace(/<nav class="language-switcher".*?<\/nav>/s,
      `<nav class="language-switcher" aria-label="Выбор языка"><a href="${az}" lang="az" hreflang="az">AZ</a><span aria-current="page">RU</span></nav>`))
    .replaceAll('lang="az"', 'lang="ru"')
    .replace(`href="${az}" lang="ru" hreflang="az"`, `href="${az}" lang="az" hreflang="az"`)
    .replaceAll('content="az_AZ"', 'content="ru_RU"')
    .replaceAll('supreme-ll-light-latin-az-v1.woff2', 'arimo-cyrillic-v1.woff2')
    .replace(/href="\/(?:model\/|motosiklet\/|kvadrosikl\/|buggy\/|servis\/|asqi-kalkulyatoru\/|model-muqayisesi\/|"|#)/g, value =>
      value.replace('href="/', 'href="/ru/').replace('/motosiklet/', '/motocikly/')
        .replace('/kvadrosikl/', '/kvadrocikly/').replace('/asqi-kalkulyatoru/', '/kalkulyator-podveski/')
        .replace('/model-muqayisesi/', '/sravnenie-modeley/'));
  localized = russianSiteLinks(localized).replace(`href="${ru}" lang="az" hreflang="az"`, `href="${az}" lang="az" hreflang="az"`);
  localized = localized.replaceAll(encodeURIComponent(origin + az), encodeURIComponent(origin + ru))
    .replace(/<script type="application\/ld\+json">(.*?)<\/script>/gs, (_, json) =>
      `<script type="application/ld+json">${JSON.stringify(translateNewsSchema(JSON.parse(json))).replaceAll('<', '\\u003c')}</script>`);
  write(pageFile(ru), setAlternates(localized, ru, az, ru));
}

// Existing localized static pages and standalone model pages share these links.
for (const name of fs.readdirSync(path.join(root, 'ru'), { recursive: true })) {
  if (!name.endsWith('index.html') || /^(novosti|konfigurator-aksessuarov)\//.test(name)) continue;
  const filename = `/ru/${name}`;
  write(filename, russianSiteLinks(read(filename)));
}

// Reuse each localized category shell after site links have been translated.
const units = JSON.parse(fs.readFileSync(new URL('./used_motorcycles.json', import.meta.url), 'utf8'));
const usedAz = usedMotorcycles.az.path;
const usedRu = usedMotorcycles.ru.path;
for (const [locale, used] of Object.entries(usedMotorcycles)) {
  const shell = read(pageFile(used.catalog));
  const alternate = locale === 'az' ? usedRu : usedAz;
  const rendered = usedPage(shell, locale, units, origin, salesPhone, message => salesWhatsApp(locale, message));
  const controls = siteLanguageSwitcher(locale, alternate, true);
  const page = setAlternates(rendered, used.path, usedAz, usedRu)
    .replace(/<script\b[^>]*src="\/assets\/language-switcher-v4[^"]*\.js"[^>]*><\/script>/, controls);
  assert(page.includes(`href="${alternate}"`), `${locale}: used language switch missing`);
  write(pageFile(used.path), page);
}

let sitemap = read('sitemap.xml');
const usedNodes = [usedAz, usedRu].map(route =>
  `<url><loc>${origin}${route}</loc>${alternates(usedAz, usedRu, true)}</url>`).join('\n  ');
sitemap = sitemap.replace('</urlset>', `  ${usedNodes}\n</urlset>`);
for (const [az, ru] of languages) {
  const loc = `<loc>${origin}${az}</loc>`;
  let found = false;
  sitemap = sitemap.replace(/<url>.*?<\/url>/gs, node => {
    if (!node.includes(loc)) return node;
    found = true;
    const lastmod = node.match(/<lastmod>[^<]+<\/lastmod>/)?.[0] ?? '';
    const tags = alternates(az, ru, true);
    return `<url>${loc}${lastmod}${tags}</url>\n  <url><loc>${origin}${ru}</loc>${tags}</url>`;
  });
  assert(found, `${az}: source URL is missing from sitemap`);
}
write('sitemap.xml', sitemap);
console.log(`Localized configurator and ${slugs.length} Russian articles; ${languages.size} reciprocal AZ/RU sitemap pairs`);
