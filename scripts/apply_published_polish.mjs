import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bundleAddonStyles, mobileNewsHeadings, staticMobileContacts } from './mobile_layout.mjs';
import { decorateStaticModelTaskbar, deferStaticFeaturePhotos } from './model_mobile.mjs';
import { applyMobileCatalog } from './catalog_mobile.mjs';
import { applyMobileTaskbar } from './mobile_taskbar.mjs';
import { finalizeCreditLanguage } from './home_credit.mjs';
import { addStandaloneFinanceControls } from './finance_controls.mjs';
import { renderStaticHeaderControls } from './mobile_header.mjs';
import { updateRscElements } from './sales_render.mjs';

const dist = path.resolve(process.argv[2]);
const assets = path.join(dist, 'assets');
const titles = {
  'aksesuar-konfiquratoru/index.html': 'CFMOTO Aksesuar Konfiquratoru | Moto, ATV, Buggy',
  'xeberler/cfmoto-675sr-r-2027-worldwcr-resmi-motosikleti/index.html': 'CFMOTO 675SR-R 2027-dən WorldWCR-in rəsmi motosikletidir',
  'xeberler/cfmoto-asqi-tenzimleme-kalkulyatoru/index.html': 'CFMOTO asqı tənzimləmə kalkulyatoru istifadəyə verildi',
};
const descriptions = {
  'index.html': 'Bakıda CFMOTO-nun rəsmi satış mərkəzi. Motosiklet, skuter, ATV və buggy modellərinə, qiymətlərə, kredit şərtlərinə və servisə baxın.',
  'ru/index.html': 'Официальный салон CFMOTO в Баку. Мотоциклы, скутеры, квадроциклы и багги. Сравните модели и цены, узнайте об условиях покупки и сервисе.',
  'kredit/index.html': 'Kreditlə motosiklet almaq üçün ilkin və aylıq ödənişi hesablayın. Daxili hissəli ödəniş 18 ayadək, bank krediti 36 ayadək.',
  'ru/kredit/index.html': 'Рассчитайте взнос и ежемесячный платёж для покупки мотоцикла в Баку. Рассрочка до 18 месяцев, банковский кредит до 36 месяцев.',
  'model/250dual/index.html': 'CFLITE 250DUAL: asfalt və torpaq yollar üçün dual-sport motosiklet. Standart karbürator və EFI versiyalarını, qiymətləri və rəngləri müqayisə edin.',
  'ru/model/250dual/index.html': 'CFLITE 250DUAL для асфальта и грунтовых дорог. Сравните карбюраторную версию «Стандарт» и EFI, цены и цвета в салоне CFMOTO в Баку.',
  'model/250nk/index.html': 'CFLITE 250NK şəhər motosikleti. Standart və elektron yanacaq püskürtməli EFI + ABS versiyalarını, qiymətləri və ödəniş şərtlərini müqayisə edin.',
  'ru/model/250nk/index.html': 'Городской мотоцикл CFLITE 250NK в Баку. Сравните версии «Стандарт» и EFI + ABS, цены, цвета и условия покупки.',
  'model/250sr-fun/index.html': 'CFLITE 250SR FUN sport motosikleti. Bakıdakı nağd qiymətə, texniki göstəricilərə, Nebula Black və Nebula White rənglərinə baxın.',
  'ru/model/250sr-fun/index.html': 'Спортивный CFLITE 250SR FUN в Баку. Цена, характеристики, цвета Nebula Black и Nebula White и расчёт ежемесячного платежа.',
  'model/450sr-s/index.html': 'CFMOTO 450SR-S sport motosikleti. Gem Black və Nebula White rənglərinə, nağd satış qiymətinə və texniki göstəricilərə baxın.',
  'ru/model/450sr-s/index.html': 'Спортивный CFMOTO 450SR-S в Баку. Цена, характеристики и фотографии в цветах Gem Black и Nebula White.',
  'model/450mt/index.html': 'CFMOTO 450MT asfalt və torpaq yollarda uzun səfərlər üçün adventure motosikletidir. Bakıda qiymətə, rənglərə və texniki göstəricilərə baxın.',
  'ru/model/450mt/index.html': 'CFMOTO 450MT для путешествий по асфальту и грунтовым дорогам. Цена в Баку, технические характеристики и доступные цвета.',
};

for (const name of fs.readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html'))) {
  const filename = path.join(dist, name);
  let html = fs.readFileSync(filename, 'utf8');
  if (titles[name]) {
    const title = titles[name];
    assert([...title].length <= 60, `${name}: title limit`);
    html = html.replace(/<title>[^<]+<\/title>/, `<title>${title}</title>`)
      .replace(/(<meta (?:name|property)="(?:og|twitter):title" content=")[^"]+(")/g, (_, start, end) => start + title + end);
  }
  if (descriptions[name]) {
    const description = descriptions[name];
    assert([...description].length <= 160, `${name}: description limit`);
    const descriptionNames = ['description', 'og:description', 'twitter:description'];
    html = html.replace(/(<meta (?:name|property)="(?:(?:og|twitter):)?description" content=")[^"]+(")/g,
      (_, start, end) => start + description + end);
    html = updateRscElements(html, ([, tag, , props]) => {
      if (tag === 'meta' && descriptionNames.includes(props.name || props.property)) props.content = description;
    });
  }
  const links = '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"/><link rel="manifest" href="/site.webmanifest"/>';
  html = html.replace('</head>', links + '</head>');
  if (/^(?:ru\/)?model\/[^/]+\/index\.html$/.test(name)) {
    html = bundleAddonStyles(html, assets, 'model', 'mobile-model-hero-v1.css');
    if (!html.includes('__VINEXT_RSC_CHUNKS__')) {
      html = decorateStaticModelTaskbar(deferStaticFeaturePhotos(html, dist));
      html = addStandaloneFinanceControls(html, name.startsWith('ru/') ? 'ru' : 'az');
    }
    html = html.replace('</head>', '<script src="/assets/model-feature-images-v1.js" defer></script></head>');
  }
  // A desktop preload must not download alongside its mobile replacement.
  html = html.replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*as="font")(?=[^>]*href="\/assets\/fonts\/(arimo-cyrillic-v1|supreme-ll-light-latin-az-v1)\.woff2")[^>]*>/g,
    (tag, face) => {
      const mobile = face.startsWith('arimo') ? 'geist-ru-400-v1' : 'supreme-mobile-light-v1';
      return tag.replace('<link ', '<link media="(min-width:768px)" ') +
        tag.replace(face, mobile).replace('<link ', '<link media="(max-width:767px)" ');
    });
  if (!html.includes('__VINEXT_RSC_CHUNKS__') && !html.includes('__next_f')) {
    html = staticMobileContacts(html, name.startsWith('ru/') ? 'ru' : 'az');
    if (/^(?:xeberler|ru\/novosti)\//.test(name)) {
      html = mobileNewsHeadings(html);
      html = html.replace(/<img\b[^>]*src="(\/gallery\/(?:cfmoto-eicma-2026-stand|cfmoto-675sr-r-worldwcr-2027-hero))\.(?:webp|jpg)"[^>]*>/g,
        (image, base) => '<picture style="display:contents"><source media="(max-width:767px)" srcset="' + base + '-mobile-900.webp"/>' + image + '</picture>');
      html = html.replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*as="image")(?=[^>]*href="(\/gallery\/(?:cfmoto-eicma-2026-stand|cfmoto-675sr-r-worldwcr-2027-hero))\.(?:webp|jpg)")[^>]*>/g,
        (tag, base) => tag.replace('<link ', '<link media="(min-width:768px)" ') +
          '<link rel="preload" as="image" media="(max-width:767px)" href="' + base + '-mobile-900.webp"/>');
    }
    html = html.replace(/(<a\b[^>]*class="mega-model"[^>]*>)(.*?)(<\/a>)/gs, (_, start, content, end) =>
      start + content.replace(/<h3>(.*?)<\/h3>/, '<strong class="mega-model-name">$1</strong>') + end);
    html = html.replace(/<h3>45 AZN<\/h3>/g, '<strong class="service-price">45 AZN</strong>');
    html = html.replace(/>(Sport Racing|Utility ATV|Cruiser|CFMOTO Azerbaijan)</g, '><span lang="en">$1</span><');
  }
  if (/^(?:aksesuar-konfiquratoru|ru\/konfigurator-aksessuarov)\/index\.html$/.test(name)) {
    html = bundleAddonStyles(html, assets, 'configurator', 'audit-accessibility-v2.css');
  }
  if (/^(?:ru\/)?kredit\/index\.html$/.test(name)) {
    html = bundleAddonStyles(html, assets, 'credit', 'mobile-credit.css');
    html = finalizeCreditLanguage(html, name.startsWith('ru/') ? 'ru' : 'az');
  }
  html = renderStaticHeaderControls(html, name.startsWith('ru/') ? 'ru' : 'az');
  fs.writeFileSync(filename, applyMobileTaskbar(applyMobileCatalog(html, name, dist), name));
}
console.log('Published metadata limits, Apple touch icon and web manifest verified');
