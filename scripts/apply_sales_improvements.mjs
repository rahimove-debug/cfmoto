// The imported snapshot remains complete for the existing category/SEO build.
// This final, deterministic step updates the public HTML and its client modules
// together, then gives the module graph new URLs for returning visitors.
import fs from 'node:fs';
import { usedMotorcycles, usedHome } from './used_motorcycles.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { componentModule, homeModule, readModelFinanceVariants, render } from './sales_render.mjs';
import { campaignFinance, campaignHome } from './november_sr_campaign.mjs';
import { mediaAt, patchClientImages, publishedImageUrls, writeClientMedia } from './site_media.mjs';
import { contactProps, mobileCopy, newsWords } from './mobile_layout.mjs';
import { addMobileModelHero, addStandaloneMobileModelHero } from './model_mobile.mjs';
import { taskbarComponent } from './mobile_taskbar.mjs';
import { applyHomeRail } from './home_mobile.mjs';
import { addMobileCreditCalculator, shareHomeCalculator } from './home_credit.mjs';
import { addModelFinanceControls, prepareStandaloneFinance } from './finance_controls.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const assets = path.join(dist, 'assets');
const newModelSlug = '550cl-c';
const launchHeroImage = '/gallery/550cl-c-road.webp';
const featured = [newModelSlug, '800mt-x', '750sr-s', '450mt', '150sc', 'aura-150', 'cforce-c5', 'cforce-c6-pro', 'z10'];
const motorcyclePriority = [newModelSlug, '675sr-r', '750sr-s', '675nk', '800mt-x', '450sr-s'];
const read = file => fs.readFileSync(file, 'utf8');
const write = (file, text) => fs.writeFileSync(file, text);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const replace = (source, from, to, label) => {
  assert(source.includes(from), `Missing ${label} anchor`);
  return source.replace(from, to);
};
const walk = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(folder, item.name)) : path.join(folder, item.name));
const originalModules = Object.fromEntries(fs.readdirSync(assets).filter(name => name.endsWith('.js')).map(name => [name, read(path.join(assets, name))]));
const usedInventory = JSON.parse(read(path.join(root, 'scripts/used_motorcycles.json')));
const readSize = mediaAt(dist);
const englishTerms = JSON.stringify(['Sport Racing', 'Utility ATV', 'Cruiser', 'CFMOTO Azerbaijan']);
const catalogue = componentModule(path.join(assets, 'ProductMegaMenu-CfmotoHomeNewsV6.js')).n;
const launchModel = catalogue.find(model => model.slug === newModelSlug);
assert(launchModel && Number.isFinite(launchModel.price), 'Missing homepage launch model or price');
const cataloguePrices = new Map(catalogue.map(({ slug, price, listPrice }) => [slug, { price, listPrice }]));

// The same imported catalog feeds the cards on each page and the comparators.
// Make every active menu render 250NK from the existing, verified card asset.
for (const name of Object.keys(originalModules).filter(name => name.startsWith('ProductMegaMenu-'))) {
  const cardSource = 'src:e.image.replace(`/models/`,`/models/cards/`)';
  const cardImage = 'src:e.slug===`250nk`?`/models/cards/250nk.webp`:e.image.replace(`/models/`,`/models/cards/`)';
  let menu = replace(originalModules[name], cardSource, cardImage, name + ' card image');
  menu = menu.replace(/\{slug:\x60([^\x60]+)\x60,[^{}]*\}/g, (record, slug) => {
    const prices = cataloguePrices.get(slug);
    assert(prices, `No catalogue prices for ${slug} in ${name}`);
    const approved = `,price:${JSON.stringify(prices.price)}${prices.listPrice ? `,listPrice:${prices.listPrice}` : ''}`;
    return record.replace(/,listPrice:\d+/g, '').replace(/,price:(?:null|[\d.e+-]+)/, () => approved);
  });
  menu = menu.replace(/(\.[a-z]+)\)\(\x60h3\x60,\{children:e\.name\}\)/, '$1)(`strong`,{className:`mega-model-name`,children:e.name})');
  menu = menu.replace(/(\(0,(\w+)\.jsxs\)\(\x60span\x60,\{children:\[)e\.segment/, (_, prefix, jsx) =>
    prefix + englishTerms + '.includes(e.segment)?' + jsx + '.jsx(`span`,{lang:`en`,children:e.segment}):e.segment');
  const used = usedMotorcycles[name.includes('Russian') ? 'ru' : 'az'];
  const catalogAction = '(0,u.jsxs)(r,{href:a===';
  const usedAction = `(0,u.jsxs)("a",{href:${JSON.stringify(used.path)},onClick:_,children:[${JSON.stringify(used.name)},(0,u.jsx)("span",{"aria-hidden":"true",children:"↗"})]})`;
  menu = replace(menu, catalogAction, usedAction + ',' + catalogAction, name + ' used motorcycle link');
  write(path.join(assets, name), menu);
}

writeClientMedia(dist);
for (const name of Object.keys(originalModules).filter(name => /^(ProductMegaMenu|page-Cfmoto|ModelColorSelector|ModelGallery|ModelSpecs)/.test(name))) {
  const file = path.join(assets, name);
  write(file, patchClientImages(publishedImageUrls(read(file))));
}

function addFinanceVariantSelector(source, language) {
  const label = JSON.stringify(language === 'ru' ? 'Версия' : 'Versiya');
  source = replace(source, 'function o({model:e,price:t,type:n,whatsapp:o})',
    'function o({model:e,price:basePrice,type:n,whatsapp:o,variants})', `${language} finance props`);
  source = replace(source, ',m=srPrice?', `,
    [variantIndex,setVariantIndex]=(0,r.useState)(0),
    selectedVariant=variants?.[variantIndex],
    t=selectedVariant?.price??basePrice,
    m=srPrice?`, `${language} finance selected price`);
  const paymentTabs = '(0,i.jsxs)(`div`,{className:`model-finance-tabs`,role:`tablist`';
  const selector = `variants?.length>1&&(0,i.jsxs)(\`div\`,{
    className:\`model-calc-field\`,
    children:[
      (0,i.jsx)(\`div\`,{className:\`model-calc-label\`,children:${label}}),
      (0,i.jsx)(\`div\`,{
        className:\`model-finance-tabs\`,role:\`group\`,"aria-label":${label},
        children:variants.map((variant,index)=>(0,i.jsx)(\`button\`,{
          type:\`button\`,"aria-pressed":index===variantIndex,className:index===variantIndex?\`active\`:\`\`,
          onClick:()=>setVariantIndex(index),children:variant.label
        },variant.id))
      })
    ]
  }),`;
  source = replace(source, paymentTabs, selector + paymentTabs, `${language} finance selector`);
  return replace(source, '${e}', '${e}${selectedVariant ? ` (${selectedVariant.label})` : ``}', `${language} finance quote model`);
}

// The navigation/language controllers used to insert children before React
// hydrated model pages. Author those same controls in both render sources.
function modelHeader(html, language, slug) {
  const ru = language === 'ru';
  const element = (tag, props) => ['$', tag, null, props];
  const alternate = element('a', { href: `${ru ? '' : '/ru'}/model/${slug}/`, lang: ru ? 'az' : 'ru', hrefLang: ru ? 'az' : 'ru', children: ru ? 'AZ' : 'RU' });
  const current = element('span', { 'aria-current': 'page', children: ru ? 'RU' : 'AZ' });
  const switcher = element('nav', { className: 'language-switcher', 'aria-label': ru ? 'Выбор языка' : 'Dil seçimi', children: ru ? [alternate, current] : [current, alternate] });
  const button = element('button', { className: 'menu-button', type: 'button', 'aria-label': ru ? 'Открыть меню' : 'Menyunu aç', 'aria-expanded': 'false', 'aria-controls': 'site-primary-navigation', children: [element('span', {}), element('span', {})] });
  const toTree = node => Array.isArray(node) && node[0] === '$'
    ? { tag: node[1], props: { ...node[3], children: toTree(node[3].children) } }
    : Array.isArray(node) ? node.map(toTree) : node;
  html = html.replace(/<!-- CFMOTO:LANGUAGE:START -->.*?<!-- CFMOTO:LANGUAGE:END -->/gs, '');
  let visibleHeaders = 0;
  html = html.replace(/<header class="site-header detail-header">.*?<\/header>/gs, header => {
    visibleHeaders++;
    return header.replace('class="main-nav detail-nav"', 'class="main-nav detail-nav" id="site-primary-navigation"')
      .replace('</header>', render(toTree(switcher)) + render(toTree(button)) + '</header>');
  });
  let payloadHeaders = 0;
  const visit = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node) && node[0] === '$' && node[1] === 'header' && node[3]?.className === 'site-header detail-header') {
      const nav = node[3].children.find(child => child?.[1] === 'nav');
      nav[3].id = 'site-primary-navigation';
      node[3].children.push(switcher, button);
      payloadHeaders++;
      return;
    }
    Object.values(node).forEach(visit);
  };
  html = html.replace(/(__VINEXT_RSC_CHUNKS__\.push\()("(?:\\.|[^"\\])*")(\))/g, (_, before, value, after) => {
    const chunk = JSON.parse(value).split('\n').map(line => {
      const match = line.match(/^([0-9a-f]+:)([\[{].*)$/);
      if (!match) return line;
      const node = JSON.parse(match[2]);
      visit(node);
      return match[1] + JSON.stringify(node);
    }).join('\n');
    return before + JSON.stringify(chunk).replaceAll('<', '\\u003c') + after;
  });
  assert(visibleHeaders === 1 && payloadHeaders === 1, `${language} ${slug} model header parity`);
  return html;
}

const locales = {
  az: {
    home: 'index.html', page: 'page-CfmotoHomeNewsV6.js', menu: 'ProductMegaMenu-CfmotoHomeNewsV6.js', finance: 'ModelFinance-CfmotoFinanceFixV12.js',
    all: 'Hamısı', motorcycle: 'Motosiklet', scooter: 'Skuter', scooterSegment: 'Scooter',
    oldModelFilters: ['Hamısı', 'Motosiklet', 'Kvadrosikl', 'Buggy'],
    modelFilters: ['Hamısı', 'Motosiklet', 'Skuter', 'Kvadrosikl', 'Buggy'],
    oldCatalogNote: ' aktual model · Hər modelin ayrıca məlumat səhifəsi mövcuddur.',
    catalogNote: ' seçilmiş model. Tam model sırasına kateqoriyalar üzrə baxın.',
    categoryNote: ' model. Kateqoriyanın bütün modelləri göstərilir.',
    catalogLabel: 'Tam model sırası',
    newModelBadge: 'Yeni model',
    launchDescription: '526 cc kruizer · Tezliklə satışda',
    launchAction: 'Modelə bax',
    categories: [['Motosikletlər', '/motosiklet/'], ['Kvadrosikllər', '/kvadrosikl/'], ['Buggy və UTV', '/buggy/']],
    oldCashLabel: 'Yekun nağd qiymət', cashLabel: 'Nağd qiymət', totalLabel: 'Ümumi ödəniş · ilkin ödəniş daxil', bankTotalLabel: 'Təxmini ümumi ödəniş · ilkin ödəniş daxil', surchargeLabel: 'Hissəli ödəniş üzrə əlavə məbləğ', bankSurchargeLabel: 'Bank krediti üzrə təxmini əlavə məbləğ',
    oldEligibility: 'A kateqoriyalı sürücülük vəsiqəsi tələb olunur. Zəmanət: 2 il və ya 24.000 km.',
    internalEligibility: 'Daxili hissəli ödəniş üçün A kateqoriyası və son 6 ay üzrə gəlirin göstərilməsi tələb olunur. Gəlirin rəsmi olması şərt deyil.',
    bankEligibility: 'Bank krediti üçün A kateqoriyalı sürücülük vəsiqəsi tələb olunmur. Sənədlər və yekun təsdiq bankın şərtlərinə əsasən müəyyən olunur.',
    warranty: 'Zəmanət: 2 il və ya 24.000 km.',
    bankMode: 'Bank krediti', internalMode: 'Daxili hissəli',
    oldHomeNote: 'Daxili ödəniş faizləri: 6 ay 8%, 12 ay 15%, 18 ay 23%. Faiz ilkin ödənişdən sonra qalan borca tətbiq olunur.',
    bankNote: 'Bank hesablamasında daxili ödənişlə eyni faiz cədvəli qalıq borca tətbiq olunur: 6 ayadək 8%, 12 ayadək 15%, 12 aydan çox 23%. Bank komissiyası daxil deyil; yekun təsdiq bank tərəfindən verilir.',
    creditRoute: 'kredit/index.html', creditHeading: 'Alış üçün tələb olunan məlumatlar', internalHeading: 'Daxili hissəli ödəniş', bankHeading: 'Bank krediti',
    mobile: {
      aria: 'CFMOTO mobil giriş', eyebrow: 'RƏSMİ CFMOTO AZƏRBAYCAN',
      catalogEyebrow: 'RƏSMİ NÜMAYƏNDƏ', title: 'CFMOTO Azərbaycan',
      summary: 'Motosiklet, skuter, ATV və buggy modellərinə və qiymətlərinə bax.',
      primary: 'Modellərə və qiymətlərə bax', whatsapp: 'WhatsApp-da təklif al',
      categoriesLabel: 'Məhsul kateqoriyaları',
      categories: [['Motosiklet', '/motosiklet/'], ['ATV', '/kvadrosikl/'], ['Buggy', '/buggy/']],
    },
  },
  ru: {
    home: 'ru/index.html', page: 'page-CfmotoRussianV7.js', menu: 'ProductMegaMenu-CfmotoRussianV7.js', finance: 'ModelFinance-CfmotoRussianV7.js',
    all: 'Все', motorcycle: 'Мотоцикл', scooter: 'Скутер', scooterSegment: 'Скутер',
    oldModelFilters: ['Все', 'Мотоцикл', 'Квадроцикл', 'Багги'],
    modelFilters: ['Все', 'Мотоцикл', 'Скутер', 'Квадроцикл', 'Багги'],
    oldCatalogNote: ' актуальных моделей · У каждой модели есть отдельная страница с информацией.',
    catalogNote: ' избранных моделей. Полный модельный ряд — в разделах каталога.',
    categoryNote: ' моделей. Показаны все модели выбранной категории.',
    catalogLabel: 'Полный модельный ряд',
    newModelBadge: 'Новая модель',
    launchDescription: 'Круизер 526 см³ · Скоро в продаже',
    launchAction: 'О модели',
    categories: [['Мотоциклы', '/ru/motocikly/'], ['Квадроциклы', '/ru/kvadrocikly/'], ['Багги и UTV', '/ru/buggy/']],
    oldCashLabel: 'Итоговая цена при оплате наличными', cashLabel: 'Цена при оплате наличными', totalLabel: 'Всего к оплате · включая первоначальный взнос', bankTotalLabel: 'Примерная общая сумма · включая первоначальный взнос', surchargeLabel: 'Переплата по рассрочке', bankSurchargeLabel: 'Примерная переплата по банковскому кредиту',
    oldEligibility: 'Требуется водительское удостоверение категории A. Гарантия: 2 года или 24 000 км.',
    internalEligibility: 'Для внутренней рассрочки нужны водительское удостоверение категории A и подтверждение дохода за последние 6 месяцев. Официальное трудоустройство не обязательно.',
    bankEligibility: 'Для банковского кредита водительское удостоверение категории A не требуется. Документы и окончательное решение определяются условиями банка.',
    warranty: 'Гарантия: 2 года или 24 000 км.',
    bankMode: 'Банковский кредит', internalMode: 'Внутренняя рассрочка',
    oldHomeNote: 'Проценты по рассрочке: 6 месяцев — 8%, 12 месяцев — 15%, 18 месяцев — 23%. Проценты начисляются на остаток после первоначального взноса.',
    bankNote: 'При банковском расчёте к остатку долга применяется та же шкала процентов, что и для рассрочки: до 6 месяцев — 8%, до 12 месяцев — 15%, свыше 12 месяцев — 23%. Банковская комиссия не включена; окончательное решение принимает банк.',
    creditRoute: 'ru/kredit/index.html', creditHeading: 'Что нужно для покупки', internalHeading: 'Внутренняя рассрочка', bankHeading: 'Банковский кредит',
    mobile: {
      aria: 'Мобильная главная CFMOTO', eyebrow: 'ОФИЦИАЛЬНЫЙ CFMOTO АЗЕРБАЙДЖАН',
      catalogEyebrow: 'ОФИЦИАЛЬНЫЙ ДИЛЕР', title: 'CFMOTO Азербайджан',
      summary: 'Сравните модели и цены на мотоциклы, скутеры, квадроциклы и багги.',
      primary: 'Смотреть модели и цены', whatsapp: 'Получить предложение в WhatsApp',
      categoriesLabel: 'Категории техники',
      categories: [['Мотоциклы', '/ru/motocikly/'], ['Квадроциклы', '/ru/kvadrocikly/'], ['Багги', '/ru/buggy/']],
    },
  },
};

// User-confirmed bank term; change only credit wording/control bounds, never
// prices or unrelated measurements that happen to contain 35.
function bankTerm(text) {
  return text.replaceAll('35 ayadək', '36 ayadək').replaceAll('35 месяцев', '36 месяцев')
    .replaceAll('24,35]', '24,36]').replaceAll('?35:', '?36:')
    .replaceAll('max="35"', 'max="36"').replaceAll('data-bank-term-value>35<', 'data-bank-term-value>36<')
    .replaceAll('data-bank-term type="range" min="3" max="36" step="1" value="35"', 'data-bank-term type="range" min="3" max="36" step="1" value="36"')
    .replaceAll('Bütün modellər', 'Seçilmiş modellər').replaceAll('Все модели', 'Избранные модели');
}

function applyDesktopLaunch(page, copy, launchPath) {
  const motorcycleBanner = page.match(/\{key:`moto`,number:`01`,type:`[^`]+`,model:`800MT-X`,slug:`800mt-x`,image:`[^`]+`,description:`[^`]+`\}/)?.[0];
  const title = page.match(/className:`category-hero-title`,children:(`[^`]+`)/);
  const eyebrow = page.match(/(className:`category-hero-eyebrow`,children:\[\(0,c\.jsx\)\(`span`,\{\}\),)(`[^`]+`)\]/);
  assert(motorcycleBanner && title && eyebrow, 'Missing the first homepage banner');

  const model = {
    key: 'moto', number: '01', type: copy.motorcycle, model: launchModel.name,
    slug: launchModel.slug, image: launchHeroImage, description: copy.launchDescription,
  };
  const isLaunch = `e.slug===${JSON.stringify(launchModel.slug)}`;
  const featuredLink = '(0,c.jsxs)(r,{className:`category-hero-featured`,';
  const launchLink = `(0,c.jsxs)(r,{
    className:'category-hero-featured category-hero-launch',href:${JSON.stringify(launchPath)},tabIndex:t?0:-1,
    children:[
      (0,c.jsxs)('span',{children:[
        (0,c.jsx)('small',{children:${JSON.stringify(copy.cashLabel)}}),
        (0,c.jsxs)('strong',{children:[o(i.price),' AZN']})
      ]}),
      (0,c.jsx)('span',{children:(0,c.jsx)('strong',{children:${JSON.stringify(copy.launchAction)}})}),
      (0,c.jsx)('b',{'aria-hidden':true,children:'↗︎'})
    ]
  })`;
  page = replace(page, featuredLink, `${isLaunch}?${launchLink}:${featuredLink}`, 'homepage launch offer');
  return page.replace(motorcycleBanner, JSON.stringify(model))
    .replace(title[0], `className:'category-hero-title',children:${isLaunch}?e.model:${title[1]}`)
    .replace(eyebrow[0], `${eyebrow[1]}${isLaunch}?${JSON.stringify(copy.newModelBadge)}:${eyebrow[2]}]`);
}

function mobileHomepageEntry(copy, launchPath) {
  const mobile = copy.mobile;
  return `(0,c.jsxs)('section',{className:'home-mobile-entry','aria-label':${JSON.stringify(mobile.aria)},children:[
    (0,c.jsxs)('a',{className:'home-mobile-campaign home-mobile-launch',href:${JSON.stringify(launchPath)},children:[
      (0,c.jsxs)('span',{children:[
        (0,c.jsx)('small',{children:${JSON.stringify(copy.newModelBadge)}}),
        (0,c.jsxs)('strong',{children:[${JSON.stringify(launchModel.name)},' · ',o(${launchModel.price}),' AZN']})
      ]}),
      (0,c.jsx)('b',{'aria-hidden':true,children:'↗︎'})
    ]}),
    (0,c.jsxs)('div',{className:'home-mobile-intro',children:[
      (0,c.jsx)('small',{className:'home-mobile-kicker',children:${JSON.stringify(mobile.catalogEyebrow)}}),
      (0,c.jsx)('span',{className:'home-mobile-title',role:'heading','aria-level':1,children:${JSON.stringify(mobile.title)}}),
      (0,c.jsx)('p',{children:${JSON.stringify(mobile.summary)}})
    ]})
  ]})`;
}
for (const file of walk(dist).filter(file => /\.(html|js|txt)$/.test(file))) {
  const original = read(file), updated = bankTerm(original);
  if (updated !== original) write(file, updated);
}

for (const [language, copy] of Object.entries(locales)) {
  const menuFile = path.join(assets, copy.menu);
  let menu = read(menuFile);
  const ez4Record = menu.match(/\{slug:`zeeho-ez4`,[^{}]+\}/)?.[0];
  assert(ez4Record, `${language} EZ4 catalogue record`);
  if (!ez4Record.includes('financeEligible:true')) {
    assert(ez4Record.includes('financeEligible:false'), `${language} EZ4 finance eligibility anchor`);
    menu = menu.replace(ez4Record, ez4Record.replace('financeEligible:false', 'financeEligible:true'));
    write(menuFile, menu);
  }

  const financeFile = path.join(assets, copy.finance);
  let finance = read(financeFile);
  finance = replace(finance, `s?\`${copy.oldEligibility}\``, `s?(c===\`bank\`?\`${copy.bankEligibility} ${copy.warranty}\`:\`${copy.internalEligibility} ${copy.warranty}\`)`, `${language} finance eligibility`);
  finance = replace(finance, `children:\`${copy.oldCashLabel}\``, `children:\`${copy.cashLabel}\``, `${language} cash price label`);
  const summaryEnd = '(0,i.jsxs)(`strong`,{children:[a(t),` AZN`]})]})]})';
  const summaryRows = `(0,i.jsxs)(\`strong\`,{children:[a(t),\` AZN\`]})]}),(0,i.jsxs)(\`div\`,{children:[(0,i.jsx)(\`small\`,{children:c===\`bank\`?\`${copy.bankSurchargeLabel}\`:\`${copy.surchargeLabel}\`}),(0,i.jsxs)(\`strong\`,{children:[a(y.financed-(t-y.downPayment)),\` AZN\`]})]}),(0,i.jsxs)(\`div\`,{className:\`finance-total\`,children:[(0,i.jsx)(\`small\`,{children:c===\`bank\`?\`${copy.bankTotalLabel}\`:\`${copy.totalLabel}\`}),(0,i.jsxs)(\`strong\`,{children:[a(y.downPayment+y.financed),\` AZN\`]})]})]})`;
  finance = replace(finance, summaryEnd, summaryRows, `${language} finance totals`);
  finance = campaignFinance(finance, language === 'ru');
  const monthlyAmount = '(srPrice&&c===`internal`?new Intl.NumberFormat(`en-US`,{minimumFractionDigits:y.monthly%1?2:0,maximumFractionDigits:2}).format(y.monthly):a(y.monthly))';
  finance = language === 'ru'
    ? replace(finance, '${u} мес.', '${u} мес., ориентировочный платёж: ${' + monthlyAmount + '} AZN в месяц.', 'Russian model quote')
    : replace(finance, '${u} ay.', '${u} ay, təxmini aylıq ödəniş: ${' + monthlyAmount + '} AZN.', 'Azerbaijani model quote');
  const interestDebt = language === 'ru' ? 'Долг с учётом процентов' : 'Faiz daxil borc';
  const remainder = language === 'ru' ? 'Остаток долга' : 'Qalıq borc';
  finance = replace(finance, ':`' + interestDebt + '`', ':srPrice?`' + remainder + '`:`' + interestDebt + '`', language + ' interest-free debt label');
  finance = addFinanceVariantSelector(finance, language);
  const financeBody = 'return(0,i.jsxs)(`div`,{className:`model-calculator`';
  finance = replace(finance, financeBody, `
  (0,r.useEffect)(()=>{
    const link=document.querySelector('[data-model-bank-quote]');
    if(!link)return;
    const showQuote=()=>{
      l('bank');
      d(Number(link.dataset.bankMonths));
      p(Number(link.dataset.bankDown));
      setVariantIndex(0);
    };
    link.addEventListener('click',showQuote);
    return ()=>link.removeEventListener('click',showQuote);
  },[]);
  ${financeBody}`, `${language} mobile bank quote`);
  finance = addModelFinanceControls(finance, language);
  write(financeFile, finance);

  // The C6 preorder and upcoming 550CL-C stay in the catalogue and menu
  // while the calculator uses only models with confirmed finance terms.
  const pageFile = path.join(assets, copy.page);
  let page = read(pageFile);
  const mobile = mobileCopy(language);
  const contact = (place, content) => '(0,c.jsx)(`div`,' + JSON.stringify(contactProps(place, content)) + ')';
  const navItem = 'l.map(([e,n])=>(0,c.jsx)(`a`,{href:n,onClick:()=>t(!1),children:e},e))';
  const suspensionLink = language === 'ru' ? '/ru/kalkulyator-podveski/' : '/asqi-kalkulyatoru/';
  page = replace(page, navItem, navItem.replace('children:e', '...(n===' + JSON.stringify(suspensionLink) +
    '?{dangerouslySetInnerHTML:{__html:' + JSON.stringify(mobile.suspension) + '}}:{children:e})'), language + ' mobile navigation label');
  const endOfNav = '})]}),(0,c.jsxs)(`button`,{className:`menu-button`';
  // The language controller reuses this node. Rendering it here keeps a slow
  // hydration from racing a later insertion between the nav and its button.
  const alternateLang = language === 'ru' ? 'az' : 'ru';
  const alternate = '(0,c.jsx)("a",' + JSON.stringify({ href: language === 'ru' ? '/' : '/ru/', lang: alternateLang,
    hrefLang: alternateLang, children: alternateLang.toUpperCase() }) + ')';
  const current = '(0,c.jsx)("span",' + JSON.stringify({ 'aria-current': 'page', children: language.toUpperCase() }) + ')';
  const localeLinks = language === 'ru' ? [alternate, current] : [current, alternate];
  const switcher = '(0,c.jsxs)("nav",{className:"language-switcher","aria-label":' +
    JSON.stringify(language === 'ru' ? 'Выбор языка' : 'Dil seçimi') + ',children:[' + localeLinks.join(',') + ']})';
  page = replace(page, endOfNav, '}),' + contact('menu', mobile.menu) + ']}),' + switcher +
    ',(0,c.jsxs)(`button`,{className:`menu-button`', language + ' menu contacts and language control');
  const copyright = '(0,c.jsx)(`small`,{children:`©';
  page = replace(page, copyright, contact('footer', mobile.footer) + ',' + copyright, language + ' footer contacts');
  page = page.replace(/(className:`home-news-copy`[^]*?\(`h3`,\{children:\(0,c\.jsx\)\(`a`,\{href:`[^`]+`,)children:`([^`]+)`/, (_, start, title) =>
    start + 'dangerouslySetInnerHTML:{__html:' + JSON.stringify(newsWords(title)) + '}');
  page = replace(page, 'className:e?`main-nav is-open`:`main-nav`,', 'className:e?`main-nav is-open`:`main-nav`,id:`site-primary-navigation`,', language + ' homepage navigation ID');
  page = replace(page, 'className:`menu-button`,onClick:', 'className:`menu-button`,"aria-controls":`site-primary-navigation`,onClick:', language + ' homepage menu control');
  page = replace(page, '(0,c.jsx)(`h3`,{children:`45 AZN`})', '(0,c.jsx)(`strong`,{className:`service-price`,children:`45 AZN`})', language + ' service price semantics');
  page = replace(page, 'className:`model-type`,children:e.segment', 'className:`model-type`,lang:' + englishTerms + '.includes(e.segment)?`en`:void 0,children:e.segment', language + ' model segment language');
  page = page.replaceAll(',` CFMOTO Azerbaijan`', ',` `,(0,c.jsx)(`span`,{lang:`en`,children:`CFMOTO Azerbaijan`})');
  page = page.replaceAll('children:`CFMOTO Azerbaijan`', 'lang:`en`,children:`CFMOTO Azerbaijan`').replaceAll('lang:`en`,lang:`en`,', 'lang:`en`,');
  const suspensionPath = language === 'ru' ? '/ru/kalkulyator-podveski/' : '/asqi-kalkulyatoru/';
  const suspensionLabel = language === 'ru' ? 'Подвеска' : 'Asqı';
  const navCredit = `[\`${language === 'ru' ? 'Кредит' : 'Kredit'}\`,\`#kredit-kalkulyator\`]`;
  page = replace(page, navCredit, `${navCredit},[\`${suspensionLabel}\`,\`${suspensionPath}\`]`, `${language} authored suspension link`);
  if (language === 'ru') {
    page = page.replaceAll('/aksesuar-konfiquratoru/', '/ru/konfigurator-aksessuarov/');
    page = page.replaceAll('/xeberler/', '/ru/novosti/');
    page = page.replace('l=[[`Аксессуары`', 'l=[[`Новости`,`/ru/novosti/`],[`Аксессуары`');
  }
  page = replace(page, 'style:{"--hero-image":`url(${e.image})`}', 'style:t?{"--hero-image":`url(${e.image})`}:void 0', `${language} inactive hero background`);
  page = replace(page, 'return(0,c.jsxs)(`main`,', `const categoryImageRef=(0,s.useRef)(null);
    const [categoryImageVisible,setCategoryImageVisible]=(0,s.useState)(false);
    (0,s.useEffect)(()=>{
      if(!categoryImageRef.current)return;
      if(!('IntersectionObserver' in window)){setCategoryImageVisible(true);return;}
      const mobile=matchMedia('(max-width: 767px)').matches;
      const observer=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting)return;
        setCategoryImageVisible(true);
        observer.disconnect();
      }, mobile?{rootMargin:'0px 0px -109px 0px'}:undefined);
      observer.observe(categoryImageRef.current);
      return ()=>observer.disconnect();
    },[]);
    return(0,c.jsxs)(\`main\`,`, `${language} lazy category image hook`);
  page = replace(page, 'className:`category-grid`,children:', 'className:`category-grid`,ref:categoryImageRef,children:', language + ' observe both category panels');
  page = replace(page, 'className:`category-panel motorcycles`,children:', 'className:`category-panel motorcycles`,style:categoryImageVisible?{"--category-image":"url(/official-800mtx-hero-optimized-v1.webp)"}:void 0,children:', `${language} lazy category image`);
  const selection = `C=(0,s.useMemo)(()=>p===\`${copy.all}\`?a:a.filter(e=>e.type===p),[p])`;
  const selectionNew = `C=(0,s.useMemo)(()=>{
    const featured=${JSON.stringify(featured)};
    const motorcyclePriority=${JSON.stringify(motorcyclePriority)};
    const ordered=[
      ...featured.map(slug=>a.find(model=>model.slug===slug)),
      ...a.filter(model=>!featured.includes(model.slug))
    ].filter(Boolean);
    const isScooter=model=>model.segment===${JSON.stringify(copy.scooterSegment)};
    if(p===${JSON.stringify(copy.all)}) return ordered.slice(0,featured.length);
    if(p===${JSON.stringify(copy.scooter)}) return ordered.filter(isScooter);
    if(p===${JSON.stringify(copy.motorcycle)}) {
      const motorcycles=ordered.filter(model=>model.type===p&&!isScooter(model));
      return [
        ...motorcyclePriority.map(slug=>motorcycles.find(model=>model.slug===slug)),
        ...motorcycles.filter(model=>!motorcyclePriority.includes(model.slug))
      ].filter(Boolean);
    }
    return ordered.filter(model=>model.type===p);
  },[p])`;
  page = replace(page, selection, selectionNew, `${language} catalog selection`);
  const filterLiteral = labels => `[${labels.map(label => `\`${label}\``).join(',')}]`;
  page = replace(page, `children:${filterLiteral(copy.oldModelFilters)}.map`, `children:${filterLiteral(copy.modelFilters)}.map`, `${language} scooter filter tab`);
  const [motoCategory, atvCategory, buggyCategory] = copy.categories.map(([, href]) => href);
  page = replace(page,
    `href:e.key===\`moto\`?\`${motoCategory}\`:\`#modeller\`,tabIndex:t?0:-1,onClick:e.key===\`moto\`?void 0:()=>m(e.type)`,
    `href:({moto:\`${motoCategory}\`,atv:\`${atvCategory}\`,buggy:\`${buggyCategory}\`})[e.key],tabIndex:t?0:-1`,
    `${language} full-category hero destinations`);
  // The translated snapshot's exact catalog note is read from its component;
  // this preserves compatibility with wording improvements in the importer.
  const notePattern = /\(0,c\.jsxs\)\(`p`,\{className:`catalog-note`,children:\[C\.length,`[^`]+`\]\}\)/;
  assert(notePattern.test(page), `${language} catalog note not found`);
  const links = copy.categories.map(([label, href]) => `(0,c.jsx)(\`a\`,{className:\`button ghost\`,href:\`${href}\`,children:\`${label} →\`})`).join(',');
  page = page.replace(notePattern, `(0,c.jsxs)(\`p\`,{className:\`catalog-note\`,children:[C.length,p===\`${copy.all}\`?\`${copy.catalogNote}\`:\`${copy.categoryNote}\`]}),(0,c.jsxs)(\`nav\`,{className:\`catalog-links\`,\"aria-label\":\`${copy.catalogLabel}\`,children:[${links}]})`);
  const used = usedMotorcycles[language];
  const showcase = usedHome(language, usedInventory, readSize);
  if (showcase) {
    const categories = '(0,c.jsxs)(`section`,{className:`categories section`,id:`kateqoriyalar`,';
    page = replace(page, categories, showcase + ',' + categories, language + ' used listings after the new models');
    const menuItems = 'l.map(([e,n])=>';
    const jump = `(0,c.jsx)("a",{className:"home-used-jump",href:"#ikinci-el",onClick:()=>t(!1),children:${JSON.stringify(used.short)}})`;
    page = replace(page, menuItems, jump + ',' + menuItems, language + ' used section navigation');
    const sectionHead = 'className:`model-section section`,id:`modeller`,children:[';
    page = replace(page, sectionHead, sectionHead + '(0,c.jsx)("h2",{className:"home-new-title",children:' +
      JSON.stringify(language === 'ru' ? 'Новые модели' : 'Yeni modellər') + '}),', language + ' mobile new models heading');
  }
  page = applyHomeRail(page, assets, language, links);
  const modelBadge = 'e.badge&&(0,c.jsx)(`span`,{className:`badge`,children:e.badge})';
  const featuredLaunch = `e.slug===${JSON.stringify(newModelSlug)}`;
  const homepageBadge = `(${featuredLaunch}||e.badge)&&(0,c.jsx)(\`span\`,{className:\`badge\`,children:${featuredLaunch}?${JSON.stringify(copy.newModelBadge)}:e.badge})`;
  page = replace(page, modelBadge, homepageBadge, `${language} homepage launch badge`);
  const homeResult = /\(0,c\.jsxs\)\(`p`,\{children:\[_===`[^`]+`\?`[^`]+`:`[^`]+`,o\(financedWithInterest\),` AZN`\]\}\)/;
  assert(homeResult.test(page), `${language} home result not found`);
  page = page.replace(homeResult, match => `${match},(0,c.jsxs)(\`p\`,{className:\`finance-total\`,children:[_===\`${copy.bankMode}\`?\`${copy.bankTotalLabel}: \`:\`${copy.totalLabel}: \`,o(M+financedWithInterest),\` AZN\`]})`);
  const homeNote = /\(0,c\.jsx\)\(`small`,\{className:`calc-note`,children:_===`[^`]+`\?`[^`]+`:`[^`]+`\}\)/;
  assert(homeNote.test(page), `${language} home finance note not found`);
  page = page.replace(homeNote, `(0,c.jsx)(\`small\`,{className:\`calc-note\`,children:(_===\`${copy.bankMode}\`?\`${copy.bankNote}\`:\`${copy.oldHomeNote}\`)+(T.type===\`${copy.motorcycle}\`?\` \`+(_===\`${copy.bankMode}\`?\`${copy.bankEligibility}\`:\`${copy.internalEligibility}\`):\`\`)})`);
  const heroSection = '(0,c.jsxs)(`section`,{className:`category-hero`,id:`top`';
  const desktopHero = '(0,c.jsxs)(`section`,{className:`category-hero`';
  const topAnchor = '(0,c.jsx)(`span`,{className:`home-top-anchor`,id:`top`,"aria-hidden":`true`})';
  const launchPath = `${language === 'ru' ? '/ru' : ''}/model/${launchModel.slug}/`;
  page = applyDesktopLaunch(page, copy, launchPath);
  page = replace(page, heroSection, `${topAnchor},${mobileHomepageEntry(copy, launchPath)},${taskbarComponent(language, 'c', true)},${desktopHero}`, `${language} mobile sales entry`);
  page = campaignHome(page, language === 'ru');
  const homeDebt = language === 'ru' ? 'Долг с учётом процентов: ' : 'Faiz daxil borc: ';
  const homeRemainder = language === 'ru' ? 'Остаток долга: ' : 'Qalıq borc: ';
  page = replace(page, ':`' + homeDebt + '`', ':srOffer?`' + homeRemainder + '`:`' + homeDebt + '`', language + ' homepage interest-free debt label');
  const monthlyQuote = '${srOffer?new Intl.NumberFormat(`en-US`,{minimumFractionDigits:P%1?2:0,maximumFractionDigits:2}).format(P):o(P)}';
  const homeQuote = language === 'ru'
    ? 'по ${_===`Банковский кредит`?`банковскому кредиту`:`рассрочке`} для ${T.name}. Первоначальный взнос: ${o(M)} AZN (${A}%), срок: ${j} мес., ориентировочный платёж: ' + monthlyQuote + ' AZN в месяц.'
    : '${T.name} üçün ${_===`Bank krediti`?`bank krediti`:`daxili hissəli ödəniş`} barədə təklif almaq istəyirəm. İlkin ödəniş: ${o(M)} AZN (${A}%), müddət: ${j} ay, təxmini aylıq ödəniş: ' + monthlyQuote + ' AZN.';
  const originalQuote = language === 'ru' ? 'по ${_.toLowerCase()} для ${h}.' : '${h} üçün ${_.toLowerCase()} barədə təklif almaq istəyirəm.';
  page = replace(page, originalQuote, homeQuote, language + ' homepage finance quote');
  const creditCalculator = shareHomeCalculator(page, language);
  write(pageFile, creditCalculator.source);

  const { tree, models } = homeModule(assets, copy.page, copy.menu);
  assert(models.length === 51, `${language} full catalog changed`);
  const homeFile = path.join(dist, copy.home);
  let home = read(homeFile);
  assert(/<main>.*?<\/main>/s.test(home), `${language} home main missing`);
  home = home.replace(/<main>.*?<\/main>/s, render(tree));
  const desktopPreload = image => `<link rel="preload" as="image" href="${image}" fetchpriority="high" media="(min-width: 768px)"/>`;
  home = replace(home, desktopPreload('/gallery/800mt-x-1.webp'), desktopPreload(launchHeroImage), `${language} first banner image preload`);
  // The complete catalog remains in category pages; homepage schema must only
  // describe the models actually displayed in its initial selection.
  home = home.replace(/<script type="application\/ld\+json">(.*?)<\/script>/gs, (match, json) => {
    let schema;
    try { schema = JSON.parse(json); } catch { return match; }
    const visit = node => {
      if (!node || typeof node !== 'object') return;
      if (node['@type'] === 'ItemList' && Array.isArray(node.itemListElement) && node.itemListElement.length === models.length) {
        node.itemListElement = featured.map((slug, index) => {
          const item = node.itemListElement.find(item => JSON.stringify(item).includes(`/model/${slug}/`));
          return item ? { ...item, position: index + 1 } : null;
        }).filter(Boolean);
        node.numberOfItems = node.itemListElement.length;
      }
      Object.values(node).forEach(visit);
    };
    visit(schema);
    return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
  });
  write(homeFile, home);

  const modelRoot = path.join(dist, language === 'az' ? 'model' : 'ru/model');
  let modelCount = 0;
  for (const slug of fs.readdirSync(modelRoot)) {
    if (['500sr', 'zeeho-ez4', 'cforce-c6-pro', '550cl-c'].includes(slug)) continue; // Standalone model pages use their own markup.
    const file = path.join(modelRoot, slug, 'index.html');
    let html = read(file);
    const model = models.find(model => model.slug === slug);
    assert(model, `Missing ${language} ${slug} data`);
    const fragment = /<div class="model-calculator">.*?<small class="model-finance-note">.*?<\/small><\/div>/s;
    assert(fragment.test(html), `Missing ${language} ${slug} finance markup`);
    const props = { model: model.name, price: model.price, type: model.type, whatsapp: 'https://wa.me/994512332484' };
    if (slug === '250nk') {
      props.variants = readModelFinanceVariants(html);
      assert(props.variants?.length === 2, `Missing ${language} CFLITE 250NK finance variants in page data`);
    }
    // Instantiate fresh hooks for every model so initial state is independent.
    const component = componentModule(financeFile).default;
    const markup = render(component(props));
    html = html.replace(fragment, markup);
    html = modelHeader(html, language, slug);
    html = addMobileModelHero(html, language, slug, financeFile, props);
    write(file, html);
    modelCount++;
  }
  assert(modelCount === 47, `${language} calculator coverage incomplete`);

  const creditFile = path.join(dist, copy.creditRoute);
  let credit = read(creditFile);
  const internalCreditHeading = language === 'az' ? 'Motosikletlər üçün daxili hissəli ödəniş' : 'Внутренняя рассрочка для мотоциклов';
  const eligibility = `<section class="prose finance-eligibility"><h2>${copy.creditHeading}</h2><h3>${internalCreditHeading}</h3><p>${copy.internalEligibility}</p><h3>${copy.bankHeading}</h3><p>${copy.bankEligibility}</p></section>`;
  credit = replace(credit, '<div class="cta-box">', eligibility + '<div class="cta-box">', `${language} credit eligibility`);
  credit = addMobileCreditCalculator(credit, tree, models, componentModule(menuFile).t, creditCalculator, language, assets);
  write(creditFile, credit);
}

// The separately authored 500SR calculator uses data attributes instead of
// React. Add the same total and eligibility information through that adapter.
for (const [language, copy] of Object.entries(locales)) {
  const file = path.join(dist, language === 'az' ? 'model/500sr/index.html' : 'ru/model/500sr/index.html');
  let html = read(file);
  const anchor = /(<p[^>]*data-bank-note[^>]*>.*?<\/p>)/s;
  assert(anchor.test(html), `${language} 500SR bank note missing`);
  html = html.replace(/(<p[^>]*data-bank-note[^>]*>).*?(<\/p>)/s, `$1${copy.bankNote}$2`);
  html = replace(
    html,
    'data-price="13490"',
    `data-price="13490" data-internal-total-label="${copy.totalLabel}" data-bank-total-label="${copy.bankTotalLabel}"`,
    `${language} 500SR total labels`,
  );
  const total500sr = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(13490 * .4 + 13490 * .6 * 1.23);
  html = html.replace(anchor, `$1<p data-eligibility-internal>${copy.internalEligibility}</p><p class="is-hidden" data-eligibility-bank>${copy.bankEligibility}</p><p class="finance-total" data-installment-total-row><span data-installment-total-label>${copy.totalLabel}</span>: <strong data-installment-total>${total500sr}</strong> AZN</p>`);
  write(file, html);
}
const standaloneFinance = path.join(assets, '500sr-finance-v1.js');
for (const [language, copy] of Object.entries(locales)) {
  for (const slug of ['500sr', 'zeeho-ez4']) {
    const file = path.join(dist, language === 'az' ? 'model' : 'ru/model', slug, 'index.html');
    const model = catalogue.find(item => item.slug === slug);
    const props = { model: model.name, price: model.price, type: model.type, whatsapp: 'https://wa.me/994512332484' };
    write(file, addStandaloneMobileModelHero(read(file), language, slug, path.join(assets, copy.finance), props));
  }
}
let standalone = read(standaloneFinance);
assert(standalone.includes('const rateForMonths=months=>months<=6?.08:months<=12?.15:.23;'), '500SR bank rate resolver');
assert(standalone.includes('const debt=balance*(1+rateForMonths(months));'), '500SR bank balance interest');
standalone = replace(standalone, 'totalDebt.textContent=format.format(debt);', `totalDebt.textContent=format.format(debt);
    root.querySelector('[data-installment-total]').textContent=format.format(paid+debt);
    root.querySelector('[data-installment-total-label]').textContent=mode==='bank'?root.dataset.bankTotalLabel:root.dataset.internalTotalLabel;
    toggle(root.querySelector('[data-installment-total-row]'),false);
    toggle(root.querySelector('[data-eligibility-internal]'),mode==='bank');
    toggle(root.querySelector('[data-eligibility-bank]'),mode!=='bank');`, '500SR totals and eligibility');
write(standaloneFinance, standalone);

for (const name of ['500sr-finance-v1.js', 'ez4-finance-v1.js']) {
  const file = path.join(assets, name);
  let script = read(file);
  const termInput = 'const bankTerm=root.querySelector("[data-bank-term]");';
  script = replace(script, termInput, `${termInput}\n  const syncBankMonths=(${prepareStandaloneFinance.toString()})(root,bankTerm);`, name + ' bank term shortcuts');
  script = replace(script, 'bankTermValue.textContent=bankTerm.value;', 'bankTermValue.textContent=bankTerm.value;\n    syncBankMonths();', name + ' bank term selection');
  script = replace(script, 'termButtons.forEach(item=>item.classList.toggle("is-active",item===button));',
    'termButtons.forEach(item=>{item.classList.toggle("is-active",item===button);item.setAttribute("aria-pressed",String(item===button));});', name + ' term selection accessibility');
  write(file, script);
}

// Fingerprint the full top-level module graph so a cached loader cannot mix
// previous finance/home components with new server-rendered markup.
const moduleFiles = fs.readdirSync(assets).filter(name => name.endsWith('.js'));
const revision = createHash('sha256').update(moduleFiles.sort().map(name => name + read(path.join(assets, name))).join('\n')).digest('hex').slice(0, 12);
const names = Object.fromEntries(moduleFiles.map(name => [name, name.replace(/\.js$/, `-sales-${revision}.js`)]));
const rewriteReferences = text => {
  for (const [name, updated] of Object.entries(names)) text = text.replaceAll(name, updated);
  return text;
};
for (const name of moduleFiles) write(path.join(assets, names[name]), rewriteReferences(read(path.join(assets, name))));
// Open tabs from the previous deployment may still request old module URLs.
// Preserve those originals; all new HTML uses the fingerprinted graph above.
for (const [name, content] of Object.entries(originalModules)) write(path.join(assets, name), content);
const homepageFiles = new Set(Object.values(locales).map(copy => path.join(dist, copy.home)));
const accessibility = read(path.join(assets, 'audit-accessibility-v1.css'))
  .replace('@media (max-width: 580px)', '@media (max-width: 767px)')
  .replaceAll('font-size: 12px;', 'font-size: 13px;');
const mobileCss = accessibility + '\n' + read(path.join(assets, 'mobile-usability.css'));
const financeCss = read(path.join(assets, 'mobile-finance.css'));
for (const name of ['mobile-home-sales-v1.css', 'mobile-credit.css']) {
  const file = path.join(assets, name);
  write(file, read(file) + '\n' + financeCss);
}
const compactCSS = css => css.replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ').replace(/\s*([{},;])\s*/g, '$1').replace(/:\s+/g, ':').replaceAll(';}', '}').trim();
write(path.join(assets, 'audit-accessibility-v2.css'), compactCSS(mobileCss));
write(path.join(assets, 'mobile-model-hero-v1.css'), compactCSS(mobileCss + '\n' + financeCss + '\n' + read(path.join(assets, 'mobile-model-hero.css'))));
for (const file of walk(dist).filter(file => /\.(html|txt)$/.test(file))) {
  let content = rewriteReferences(read(file));
  if (file.endsWith('.html')) {
    const mobileStylesheet = homepageFiles.has(file) ? '<link rel="stylesheet" href="/assets/mobile-home-sales-v1.css"/>' : '';
    const accessibilityFile = /\/model\/[^/]+\/index\.html$/.test(file) ? 'mobile-model-hero-v1.css' : 'audit-accessibility-v2.css';
    content = content.replace('</head>', `<link rel="stylesheet" href="/assets/sales-improvements-v1.css"/>${mobileStylesheet}<link rel="stylesheet" href="/assets/${accessibilityFile}"/></head>`);
  }
  write(file, content);
}
write(path.join(dist, 'sales-build.json'), JSON.stringify({ revision, featured, bankMaxMonths: 36, price150SC: 5490, locales: Object.fromEntries(Object.entries(locales).map(([language, copy]) => [language, { home: copy.home, page: names[copy.page], menu: names[copy.menu], finance: names[copy.finance] }])) }, null, 2));
console.log(`Sales improvements ready: ${featured.length} featured models, 51 catalogue models, 49 calculator options, 102 localized model pages and 94 React calculator pages; revision ${revision}`);
