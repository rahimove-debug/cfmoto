import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { componentModule, descendants, homeModule, readModelFinanceVariants, readRscRows, render } from './sales_render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const assets = path.join(dist, 'assets');
const read = file => fs.readFileSync(file, 'utf8');
const manifest = JSON.parse(read(path.join(dist, 'sales-build.json')));
const featuredSlugs = ['550cl-c', '800mt-x', '750sr-s', '450mt', '150sc', 'aura-150', 'cforce-c5', 'cforce-c6-pro', 'z10'];
assert.deepEqual(manifest.featured, featuredSlugs, 'Published homepage model order');
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const hasClass = (node, name) => node.props?.className?.split(' ').includes(name);

for (const [locale, files] of Object.entries(manifest.locales)) {
  const { tree, models } = homeModule(assets, files.page, files.menu);
  const html = read(path.join(dist, files.home));
  assert.equal(html.match(/<main>.*?<\/main>/s)?.[0], render(tree), `${locale} home HTML/client parity`);
  const cards = descendants(tree, node => hasClass(node, 'model-card'));
  assert.equal(cards.length, featuredSlugs.length, `${locale} featured model count`);
  assert.equal(new Set(cards.map(card => text(descendants(card, node => node.tag === 'h3')[0]))).size, featuredSlugs.length);
  const launchBadge = descendants(cards[0], node => hasClass(node, 'badge'))[0];
  assert.equal(text(launchBadge), locale === 'az' ? 'Yeni model' : 'Новая модель', `${locale} 550CL-C launch badge`);
  const select = descendants(tree, node => node.tag === 'select')[0];
  const options = descendants(select, node => node.tag === 'option');
  assert.equal(options.length, 49, `${locale} full calculator catalog`);
  assert.equal(models.length, 51, `${locale} full catalogue`);
  assert.equal(models.filter(model => model.slug === 'zeeho-ez4').length, 1, `${locale} EZ4 catalogue entry`);
  const c6 = models.find(model => model.slug === 'cforce-c6-pro');
  assert(c6, `${locale} C6 preorder catalogue entry`);
  assert.equal(c6.price, 16900, `${locale} C6 confirmed preorder price`);
  assert.equal(c6.financeEligible, false, `${locale} C6 remains outside unconfirmed finance`);
  assert.equal(options.filter(option => option.props.value === c6.name).length, 0, `${locale} C6 excluded from finance calculator`);
  const cruiser = models.filter(model => model.slug === '550cl-c');
  assert.equal(cruiser.length, 1, `${locale} 550CL-C catalogue entry`);
  assert.equal(cruiser[0].price, 12590, `${locale} 550CL-C retail price`);
  assert.equal(cruiser[0].financeEligible, false, `${locale} upcoming 550CL-C finance status`);
  assert(!options.some(option => option.props.value === cruiser[0].name), `${locale} 550CL-C excluded from finance calculator`);
  assert.equal(options.filter(option => option.props.value === 'ZEEHO EZ4').length, 1, `${locale} EZ4 finance option`);
  assert.equal(options.filter(option => option.props.value === '500SR').length, 1);
  assert.equal(models.find(model => model.slug === '150sc').price, 5490, 'User-confirmed 150SC price');
  const fullLinks = descendants(tree, node => hasClass(node, 'catalog-links'))[0];
  assert.equal(descendants(fullLinks, node => node.tag === 'a').length, 3);
  const categoryPaths = locale === 'az' ? ['/motosiklet/', '/kvadrosikl/', '/buggy/'] : ['/ru/motocikly/', '/ru/kvadrocikly/', '/ru/buggy/'];
  const hero = descendants(tree, node => hasClass(node, 'category-hero'))[0];
  const topAnchor = descendants(tree, node => hasClass(node, 'home-top-anchor'))[0];
  assert.equal(topAnchor.props.id, 'top');
  assert.equal(hero.props.id, undefined, `${locale} desktop hero no longer owns the shared anchor`);
  const heroLinks = descendants(hero, node => node.tag === 'a' && hasClass(node, 'primary'));
  assert.deepEqual(heroLinks.map(link => link.props.href), categoryPaths, `${locale} hero opens full categories`);
  const launchPath = locale === 'az' ? '/model/550cl-c/' : '/ru/model/550cl-c/';
  const firstBanner = descendants(hero, node => hasClass(node, 'category-hero-panel'))[0];
  assert(hasClass(firstBanner, 'category-hero-moto') && hasClass(firstBanner, 'active'), `${locale} initial motorcycle banner`);
  assert.equal(firstBanner.props.style['--hero-image'], 'url(/gallery/550cl-c-road.webp)', `${locale} official 550CL-C banner photo`);
  assert.equal(text(descendants(firstBanner, node => node.tag === 'h1')[0]), '550CL-C', `${locale} first banner heading`);
  const launchOffer = descendants(firstBanner, node => hasClass(node, 'category-hero-launch'))[0];
  assert.equal(launchOffer.props.href, launchPath, `${locale} first banner model link`);
  assert(text(launchOffer).includes('12,590 AZN'), `${locale} first banner price`);
  const mobileEntry = descendants(tree, node => hasClass(node, 'home-mobile-entry'))[0];
  assert(mobileEntry, `${locale} mobile sales entry`);
  assert.equal(descendants(tree, node => node.tag === 'h1').length, 1, `${locale} keeps one semantic h1`);
  const mobileTitle = descendants(mobileEntry, node => hasClass(node, 'home-mobile-title'))[0];
  assert.equal(mobileTitle.props.role, 'heading');
  assert.equal(mobileTitle.props['aria-level'], 1);
  assert.equal(text(mobileTitle), locale === 'az' ? 'CFMOTO Azərbaycan' : 'CFMOTO Азербайджан');
  const mobileIntro = descendants(mobileEntry, node => hasClass(node, 'home-mobile-intro'))[0];
  assert(mobileIntro, `${locale} compact catalogue intro`);
  assert(text(mobileIntro).includes(locale === 'az' ? 'Motosiklet, skuter, ATV və buggy' : 'мотоциклы, скутеры, квадроциклы и багги'));
  assert.equal(descendants(mobileEntry, node => hasClass(node, 'home-mobile-visual')).length, 0, `${locale} mobile visual intro removed`);
  assert.equal(descendants(mobileEntry, node => hasClass(node, 'home-mobile-primary')).length, 0, `${locale} mobile intro CTA removed`);
  assert.equal(descendants(mobileEntry, node => hasClass(node, 'home-mobile-whatsapp')).length, 0, `${locale} mobile intro WhatsApp row removed`);
  assert.equal(descendants(mobileEntry, node => hasClass(node, 'home-mobile-categories')).length, 0, `${locale} mobile category row removed`);
  const campaignModel = models.find(model => model.slug === '800mt-x');
  assert.equal(campaignModel.price, 17900, `${locale} 800MT-X cash price`);
  assert.equal(campaignModel.listPrice, 19900, `${locale} 800MT-X list price`);
  const mtxCard = cards.find(card => text(card).includes('800MT-X'));
  assert(text(mtxCard).includes('19,900') && text(mtxCard).includes('17,900'), `${locale} 800MT-X card prices`);
  assert(text(mtxCard).includes('2,000'), `${locale} 800MT-X card savings`);
  const mobileCampaign = descendants(mobileEntry, node => hasClass(node, 'home-mobile-campaign'))[0];
  assert.equal(mobileCampaign.props.href, launchPath, `${locale} first mobile banner model link`);
  assert(hasClass(mobileCampaign, 'home-mobile-launch'), `${locale} mobile launch photo style`);
  assert(text(mobileCampaign).includes('550CL-C · 12,590 AZN'), `${locale} first mobile banner model and price`);
  const taskbar = descendants(tree, node => hasClass(node, 'home-mobile-taskbar'))[0];
  assert(taskbar, `${locale} mobile taskbar`);
  const taskbarLinks = descendants(taskbar, node => node.tag === 'a');
  assert.equal(taskbarLinks.length, 4, `${locale} quick actions`);
  assert.deepEqual(taskbarLinks.map(link => link.props.href).slice(0, 3), ['#modeller', '#kredit-kalkulyator', 'tel:+994125709766']);
  assert.equal(taskbarLinks[2].props['data-contact-area'], 'sales');
  const taskWhatsapp = taskbarLinks.at(-1);
  assert(taskWhatsapp.props.href.startsWith('https://wa.me/994512332484?text='));
  assert.equal(taskWhatsapp.props['data-contact-area'], 'sales');
  const filterLabels = locale === 'az'
    ? ['Hamısı', 'Motosiklet', 'Skuter', 'Kvadrosikl', 'Buggy']
    : ['Все', 'Мотоцикл', 'Скутер', 'Квадроцикл', 'Багги'];
  const filterRow = descendants(tree, node => hasClass(node, 'filter-row'))[0];
  const filterButtons = descendants(filterRow, node => node.tag === 'button');
  assert.deepEqual(filterButtons.map(text), filterLabels, `${locale} model filter order`);
  assert.equal(filterButtons.filter(button => button.props['aria-selected']).length, 1, `${locale} one selected model filter`);
  assert.equal(text(filterButtons.find(button => button.props['aria-selected'])), filterLabels[0], `${locale} default model filter`);

  const scooterSlugs = ['150sc', 'aura-150', 'zeeho-ez4'];
  const motorcycleType = locale === 'az' ? 'Motosiklet' : 'Мотоцикл';
  const scooterSegment = locale === 'az' ? 'Scooter' : 'Скутер';
  const scooterLabel = filterLabels[2];
  const motorcycleLabel = filterLabels[1];
  const cardSlugs = selectedTree => descendants(selectedTree, node => hasClass(node, 'model-card'))
    .map(card => descendants(card, node => node.tag === 'a' && hasClass(node, 'model-visual'))[0].props.href.split('/').filter(Boolean).at(-1));
  const scooterModels = models.filter(model => model.segment === scooterSegment);
  assert.deepEqual(Array.from(scooterModels, model => model.slug).sort(), scooterSlugs.slice().sort(), `${locale} scooter catalogue membership`);
  assert(scooterModels.every(model => model.type === motorcycleType), `${locale} scooters preserve motorcycle finance type`);
  const scooterTree = homeModule(assets, files.page, files.menu, [false, 'moto', scooterLabel]).tree;
  assert.deepEqual(cardSlugs(scooterTree).sort(), scooterSlugs.slice().sort(), `${locale} scooter filter cards`);
  const selectedScooterButtons = descendants(descendants(scooterTree, node => hasClass(node, 'filter-row'))[0], node => node.tag === 'button' && node.props['aria-selected']);
  assert.equal(selectedScooterButtons.length, 1, `${locale} one selected scooter filter`);
  assert.equal(text(selectedScooterButtons[0]), scooterLabel, `${locale} scooter filter selected state`);
  const motorcycleTree = homeModule(assets, files.page, files.menu, [false, 'moto', motorcycleLabel]).tree;
  const motorcycleSlugs = cardSlugs(motorcycleTree);
  const motorcyclePrioritySlugs = ['550cl-c', '675sr-r', '750sr-s', '675nk', '800mt-x', '450sr-s'];
  assert.deepEqual(motorcycleSlugs.slice(0, motorcyclePrioritySlugs.length), motorcyclePrioritySlugs, `${locale} priority motorcycle order`);
  assert.equal(motorcycleSlugs.length, models.filter(model => model.type === motorcycleType).length - scooterSlugs.length, `${locale} motorcycle filter count`);
  assert.equal(new Set(motorcycleSlugs).size, motorcycleSlugs.length, `${locale} motorcycle filter has no duplicates`);
  assert(scooterSlugs.every(slug => !motorcycleSlugs.includes(slug)), `${locale} scooter cards excluded from motorcycle filter`);
  const selectedMotorcycleButtons = descendants(descendants(motorcycleTree, node => hasClass(node, 'filter-row'))[0], node => node.tag === 'button' && node.props['aria-selected']);
  assert.equal(selectedMotorcycleButtons.length, 1, `${locale} one selected motorcycle filter`);
  assert.equal(text(selectedMotorcycleButtons[0]), motorcycleLabel, `${locale} motorcycle filter selected state`);
  assert.deepEqual(cardSlugs(tree), featuredSlugs, `${locale} compact catalogue featured order`);

  // ATV and Buggy filters remain complete after the scooter split.
  for (const category of filterLabels.slice(3)) {
    const filtered = homeModule(assets, files.page, files.menu, [false, 'moto', category]).tree;
    const filteredCards = descendants(filtered, node => hasClass(node, 'model-card'));
    assert.equal(filteredCards.length, models.filter(model => model.type === category).length, `${locale} complete ${category} filter`);
  }

  const internalExamples = [
    { slug: '150sc', down: 20, monthly: '421', total: '6,149' },
    { slug: '675sr-r', down: 40, monthly: '774.50', total: '15,490' },
    { slug: '750sr-s', down: 40, monthly: '845', total: '16,900' },
    { slug: 'z10', down: 50, monthly: '2,199', total: '49,343' },
  ];
  for (const example of internalExamples) {
    const model = models.find(model => model.slug === example.slug);
    const props = { model: model.name, price: model.price, type: model.type, whatsapp: 'https://wa.me/994512332484' };
    const finance = componentModule(path.join(assets, files.finance)).default(props);
    const slider = descendants(finance, node => node.tag === 'input')[0];
    assert.equal(slider.props.min, example.down);
    const result = text(descendants(finance, node => hasClass(node, 'model-calc-result'))[0]);
    assert(result.includes(example.monthly), `${locale} ${example.slug} monthly result`);
    assert(text(descendants(finance, node => hasClass(node, 'finance-total'))[0]).includes(example.total), `${locale} ${example.slug} total includes down payment`);
    const file = path.join(dist, locale === 'az' ? 'model' : 'ru/model', example.slug, 'index.html');
    assert(read(file).includes(render(finance)), `${locale} ${example.slug} initial finance parity`);

    const bank = componentModule(path.join(assets, files.finance), {}, ['bank', 36, 10]).default(props);
    assert.equal(descendants(bank, node => node.tag === 'input')[0].props.min, 10);
    assert.equal(descendants(bank, node => hasClass(node, 'finance-total')).length, 1, `${locale} estimated bank total is visible`);
    assert(text(descendants(bank, node => hasClass(node, 'finance-total'))[0]).includes(locale === 'az' ? 'Təxmini' : 'Примерная'), `${locale} bank total is explicitly estimated`);
    assert(descendants(bank, node => node.tag === 'button').some(button => text(button) === (locale === 'az' ? '36 ay' : '36 мес.')), `${locale} 36-month bank option`);
    if (example.slug !== 'z10') {
      const note = text(descendants(bank, node => hasClass(node, 'model-finance-note'))[0]);
      assert(note.includes(locale === 'az' ? 'tələb olunmur' : 'не требуется'), `${locale} no A-license condition for bank`);
      assert(!note.includes(locale === 'az' ? 'gəlirin göstərilməsi tələb olunur' : 'подтверждение дохода за последние'), 'No internal requirements on bank tab');
    }
  }

  // EZ4 participates in the homepage calculator as an explicitly confirmed
  // 40% motorcycle, while its standalone model page remains outside the React
  // model-page adapter.
  const ez4Model = models.find(model => model.slug === 'zeeho-ez4');
  const ez4Props = { model: ez4Model.name, price: ez4Model.price, type: ez4Model.type, whatsapp: 'https://wa.me/994512332484' };
  const ez4Internal = componentModule(path.join(assets, files.finance), {}, ['internal', 18, 40]).default(ez4Props);
  assert.equal(descendants(ez4Internal, node => node.tag === 'input')[0].props.min, 40, `${locale} EZ4 internal down payment`);
  assert(descendants(ez4Internal, node => node.tag === 'button').some(button => text(button) === (locale === 'az' ? '18 ay' : '18 мес.')), `${locale} EZ4 18-month internal term`);
  assert(text(descendants(ez4Internal, node => hasClass(node, 'model-calc-result'))[0]).includes('118'), `${locale} EZ4 18-month internal payment`);
  assert(text(descendants(ez4Internal, node => hasClass(node, 'finance-total'))[0]).includes('3,289'), `${locale} EZ4 internal total`);
  const ez4Bank = componentModule(path.join(assets, files.finance), {}, ['bank', 36, 10]).default(ez4Props);
  assert.equal(descendants(ez4Bank, node => node.tag === 'input')[0].props.min, 10, `${locale} EZ4 bank down payment`);
  assert(text(descendants(ez4Bank, node => hasClass(node, 'model-calc-result'))[0]).includes('89'), `${locale} EZ4 36-month bank payment`);
  assert(text(descendants(ez4Bank, node => hasClass(node, 'finance-total'))[0]).includes('3,488'), `${locale} EZ4 bank total`);

  // Bank interest must be charged to the post-down-payment balance using the
  // same term tiers as internal finance. 150SC: 5,490 AZN, 10% down = 4,941
  // AZN remaining before interest. The hard-coded totals prevent a regression
  // back to charging interest on the cash price or omitting it entirely.
  const bankTierModel = models.find(model => model.slug === '150sc');
  const bankTierProps = { model: bankTierModel.name, price: bankTierModel.price, type: bankTierModel.type, whatsapp: 'https://wa.me/994512332484' };
  const bankTiers = [
    { months: 6, monthly: '889', total: '5,885', rate: '8%' },
    { months: 12, monthly: '474', total: '6,231', rate: '15%' },
    { months: 18, monthly: '338', total: '6,626', rate: '23%' },
    { months: 36, monthly: '169', total: '6,626', rate: '23%' },
  ];
  for (const tier of bankTiers) {
    const bank = componentModule(path.join(assets, files.finance), {}, ['bank', tier.months, 10]).default(bankTierProps);
    const result = text(descendants(bank, node => hasClass(node, 'model-calc-result'))[0]);
    const total = text(descendants(bank, node => hasClass(node, 'finance-total'))[0]);
    assert(result.includes(tier.monthly), `${locale} ${tier.months}-month bank payment uses ${tier.rate} on remaining balance`);
    assert(total.includes(tier.total), `${locale} ${tier.months}-month bank total uses ${tier.rate} on remaining balance`);
    assert(result.includes(tier.rate), `${locale} ${tier.months}-month bank copy identifies ${tier.rate} tier`);
  }

  // Every React calculator must match its model, not just the selected examples.
  for (const model of models.filter(model => !['500sr', 'zeeho-ez4', 'cforce-c6-pro', '550cl-c'].includes(model.slug))) {
    const file = path.join(dist, locale === 'az' ? 'model' : 'ru/model', model.slug, 'index.html');
    const modelHtml = read(file);
    const financeFile = path.join(assets, files.finance);
    const props = { model: model.name, price: model.price, type: model.type, whatsapp: 'https://wa.me/994512332484' };
    if (model.slug === '250nk') {
      props.variants = readModelFinanceVariants(modelHtml);
      const carbLabel = locale === 'az' ? 'Standart' : 'Стандарт';
      assert.deepEqual(props.variants, [
        { id: 'carb', label: carbLabel, price: 4790 },
        { id: 'efi-abs', label: 'EFI + ABS', price: 5490 },
      ], `${locale} CFLITE 250NK finance prices from page data`);
      const cases = [
        { states: ['internal', 12, 20, 0], label: carbLabel, cash: '4,790', down: '958', monthly: '367', total: '5,365' },
        { states: ['internal', 12, 20, 1], label: 'EFI + ABS', cash: '5,490', down: '1,098', monthly: '421', total: '6,149' },
        { states: ['bank', 36, 10, 1], label: 'EFI + ABS', cash: '5,490', down: '549', monthly: '169', total: '6,626' },
      ];
      for (const example of cases) {
        const calculator = componentModule(financeFile, {}, example.states).default(props);
        const byClass = name => descendants(calculator, node => hasClass(node, name))[0];
        const variantControl = descendants(calculator, node => hasClass(node, 'model-finance-tabs') && node.props.role === 'group')[0];
        const buttons = descendants(variantControl, node => node.tag === 'button');
        assert.deepEqual(buttons.map(text), [carbLabel, 'EFI + ABS']);
        assert.deepEqual(buttons.filter(node => node.props['aria-pressed']).map(text), [example.label]);
        assert(text(byClass('model-calc-head')).includes(`${example.cash} AZN`));
        assert(text(byClass('model-calc-summary')).includes(`${example.down} AZN`));
        assert(text(byClass('model-calc-result')).includes(`${example.monthly} AZN`));
        assert(text(byClass('finance-total')).includes(`${example.total} AZN`));
        const quote = descendants(calculator, node => node.tag === 'a')[0];
        assert(new URL(quote.props.href).searchParams.get('text').includes(`CFLITE 250NK (${example.label})`));
      }
    }
    const finance = componentModule(financeFile).default(props);
    assert(modelHtml.includes(render(finance)), `${locale} ${model.slug} finance HTML/client parity`);
    const header = modelHtml.match(/<header class="site-header detail-header">.*?<\/header>/s)?.[0];
    assert.equal(header?.match(/class="menu-button"/g)?.length, 1, 'Model menu button is server-rendered');
    assert.equal(header?.match(/class="language-switcher"/g)?.length, 1, 'Model language switcher is server-rendered');
    assert(!modelHtml.includes('<!-- CFMOTO:LANGUAGE:START -->'), 'No duplicate body switcher');
    const rows = readRscRows(modelHtml);
    const main = JSON.parse(rows.find(row => row.startsWith('1:')).slice(2));
    const rscHeader = main[3].children.find(node => node?.[1] === 'header');
    assert.equal(rscHeader[3].children.length, 4, 'Model header has identical hydrated controls');
    const [brand, nav, switcher, button] = rscHeader[3].children;
    assert.equal(nav[3].id, 'site-primary-navigation');
    assert.equal(switcher[3].className, 'language-switcher');
    assert.equal(button[3].className, 'menu-button');
    assert.equal(button[3]['aria-controls'], nav[3].id);
  }
  const credit = read(path.join(dist, locale === 'az' ? 'kredit/index.html' : 'ru/kredit/index.html'));
  assert(credit.includes(locale === 'az' ? '36 ayadək' : '36 месяцев'));
  assert(credit.includes('finance-eligibility'));
  assert(!html.includes(locale === 'az' ? '35 ayadək' : '35 месяцев'));

  const standaloneHtml = read(path.join(dist, locale === 'az' ? 'model/500sr/index.html' : 'ru/model/500sr/index.html'));
  assert(standaloneHtml.includes(locale === 'az' ? 'faiz cədvəli qalıq borca tətbiq olunur' : 'к остатку долга применяется та же шкала процентов'), `${locale} 500SR bank balance note`);
  assert(standaloneHtml.includes(`data-internal-total-label="${locale === 'az' ? 'Ümumi ödəniş · ilkin ödəniş daxil' : 'Всего к оплате · включая первоначальный взнос'}"`), `${locale} 500SR internal total label`);
  assert(standaloneHtml.includes(`data-bank-total-label="${locale === 'az' ? 'Təxmini ümumi ödəniş · ilkin ödəniş daxil' : 'Примерная общая сумма · включая первоначальный взнос'}"`), `${locale} 500SR bank total label`);
  assert(standaloneHtml.includes(`<span data-installment-total-label>${locale === 'az' ? 'Ümumi ödəniş · ilkin ödəniş daxil' : 'Всего к оплате · включая первоначальный взнос'}</span>`), `${locale} 500SR starts with internal total label`);
  const ez4Html = read(path.join(dist, locale === 'az' ? 'model/zeeho-ez4/index.html' : 'ru/model/zeeho-ez4/index.html'));
  assert(ez4Html.includes('2,890 AZN'), `${locale} EZ4 confirmed cash price`);
  assert(!ez4Html.includes('class="model-calculator"') && ez4Html.includes('id="odenis"') && ez4Html.includes('data-ez4-finance'), `${locale} EZ4 standalone calculator`);
  assert(ez4Html.includes('data-down type="range" min="40" max="80" step="5" value="40"'), `${locale} EZ4 standalone 40% down payment`);
  assert(ez4Html.includes('data-bank-term type="range" min="3" max="36" step="1" value="36"'), `${locale} EZ4 standalone 36-month bank term`);
  assert(ez4Html.includes('<span data-monthly>118</span>') && ez4Html.includes('<strong data-installment-total>3,289</strong>'), `${locale} EZ4 standalone initial calculation`);
  assert(/\/assets\/ez4-finance-v1-sales-[a-f0-9]{12}\.js/.test(ez4Html), `${locale} fingerprinted EZ4 finance module`);
}

const service = read(path.join(dist, 'servis/index.html'));
assert(service.includes("contact_area:declaredArea||(serviceContact?'service':'sales')"), 'Declared service area is respected');
const css = read(path.join(assets, 'sales-improvements-v1.css'));
assert(css.includes('.product-copy .hero-actions .button.primary'));
assert(css.includes('.product-copy .hero-actions .accessory-model-cta'));
const mobileCss = read(path.join(assets, 'mobile-home-sales-v1.css'));
assert(mobileCss.includes('.home-mobile-entry'));
assert(mobileCss.includes('.home-mobile-campaign'));
assert(mobileCss.includes('.home-mobile-intro'));
assert(mobileCss.includes('.home-mobile-title'));
assert(mobileCss.includes('#modeller.model-section'));
assert(!mobileCss.includes('.home-mobile-visual'));
assert(!mobileCss.includes('url("/gallery/800mt-x-1.webp")'));
assert(!mobileCss.includes('url("/gallery/550cl-c-road.webp")'));
assert(mobileCss.includes('url("/assets/catalog/550cl-c-v1.webp")'));
assert(!mobileCss.includes('.home-mobile-categories'));
const sharedMobileCss = read(path.join(assets, 'audit-accessibility-v2.css'));
assert(sharedMobileCss.includes(':is(.quick-whatsapp,.whatsapp)'));
const standaloneFinance = fs.readdirSync(assets).find(name => /^500sr-finance-v1-sales-[a-f0-9]{12}\.js$/.test(name));
assert(standaloneFinance, 'Fingerprint for 500SR finance module');
const standaloneFinanceSource = read(path.join(assets, standaloneFinance));
assert(standaloneFinanceSource.includes('const rateForMonths=months=>months<=6?.08:months<=12?.15:.23;'), '500SR bank rate tiers');
assert(standaloneFinanceSource.includes('const debt=balance*(1+rateForMonths(months));'), '500SR bank interest applies to remaining balance');
assert(standaloneFinanceSource.includes("mode==='bank'?root.dataset.bankTotalLabel:root.dataset.internalTotalLabel"), '500SR total label follows finance mode');
assert(standaloneFinanceSource.includes("toggle(root.querySelector('[data-installment-total-row]'),false);"), '500SR bank total remains visible');
const ez4StandaloneFinance = fs.readdirSync(assets).find(name => /^ez4-finance-v1-sales-[a-f0-9]{12}\.js$/.test(name));
assert(ez4StandaloneFinance, 'Fingerprint for EZ4 finance module');
const ez4StandaloneFinanceSource = read(path.join(assets, ez4StandaloneFinance));
assert(ez4StandaloneFinanceSource.includes('const rateForMonths=months=>months<=6?.08:months<=12?.15:.23;'), 'EZ4 finance rate tiers');
assert(ez4StandaloneFinanceSource.includes('const debt=balance*(1+rateForMonths(months));'), 'EZ4 interest applies to remaining balance');
assert(ez4StandaloneFinanceSource.includes('down.min=bank?"10":"40";'), 'EZ4 mode-specific down payment');
assert(ez4StandaloneFinanceSource.includes('installmentTotal.textContent=format.format(paid+debt);'), 'EZ4 total includes down payment');
assert.equal(manifest.bankMaxMonths, 36);
console.log('Sales audit passed: AZ/RU homepage parity, 51 catalogue models, 49 calculator models, 94 React model-page states, C6 preorder exclusion and EZ4 40%/18-month finance');
