import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { descendants, render } from './sales_render.mjs';
import { bankMonths, financeControlsSource, financeLabels } from './finance_controls.mjs';

export function shareHomeCalculator(source, locale) {
  const state = source.match(/,T=w\.find\(e=>e\.name===h\).*?(?=;function F\(e\))/s)?.[0];
  const handlers = source.match(/function F\(e\)\{.*?(?=function L\(e\))/s)?.[0];
  const rules = source.match(/const q=e=>[^;]+rateForMonths=[^;]+;/)?.[0];
  const view = source.match(/\(0,c\.jsxs\)\(`div`,\{className:`calculator`,.*?\(0,c\.jsx\)\(`a`,\{className:`calc-top-link`,[^}]+\}\)\]\}\)/s)?.[0];
  const whatsapp = source.match(/\bu=`(https:\/\/wa\.me\/\d+)`/)?.[1];
  assert(state && handlers && rules && view && whatsapp, `${locale}: missing homepage calculator inputs`);
  const modeStart = view.indexOf('(0,c.jsx)(`div`,{className:`mode-switch`');
  const modeEnd = view.indexOf(',(0,c.jsxs)(`label`', modeStart);
  const modeView = view.slice(modeStart, modeEnd);
  const keys = modeView.match(/children:\[(`[^`]+`,`[^`]+`)\]\.map/)?.[1];
  const bankKey = keys?.split(',')[1];
  const lowDeposit = rules.split(',INTEREST_RATES')[0];
  const depositMath = 'interestRate=srOffer?0:rateForMonths(j),financedWithInterest=N*(1+interestRate),P=financedWithInterest/j';
  const sliderEnd = 'onChange:e=>S(Number(e.target.value))})';
  assert(modeStart >= 0 && modeEnd > modeStart && keys && state.includes(depositMath) && view.includes(sliderEnd), `${locale}: missing shared calculator controls`);
  const sharedView = view.replace(modeView, `financeModeButtons(c,{className:'mode-switch',current:_,keys:[${keys}],desktop:[${keys}],labels:financeCopy,select:F})`)
    .replace('className:`calculator`,', 'className:`calculator`,"data-calculator-kind":isBank?"bank":"internal",')
    .replace(sliderEnd, `${sliderEnd},financeTermButtons(c,isBank?${JSON.stringify(bankMonths)}:srOffer?[12]:D?[6,12]:[6,12,18],j,S,financeCopy,'finance-mobile-months')`);

  // Use the published calculator's model rules, settings handlers and view in
  // both pages. The homepage still owns its React state and hydration.
  const factory = `${financeControlsSource}
  const financeCopy=${JSON.stringify(financeLabels(locale))};
  function renderHomeCalculator(c,a,w,o,u,[h,_,y,x],[g,v,b,S]) {
    ${lowDeposit};
    const isBank=_===${bankKey};
    const ${state.slice(1).replace(depositMath, '{financed:financedWithInterest,monthly:P}=paymentForBalance(N,j,srOffer)')};
    ${handlers}
    return ${sharedView};
  }`;
  const updated = source.replace(state, '').replace(handlers, '').replace(rules, '')
    .replace(view, 'renderHomeCalculator(c,a,w,o,u,[h,_,y,x],[g,v,b,S])')
    .replace(/(?=function f\(\)\{)/, () => `${factory}\n`);
  return { source: updated, factory, whatsapp };
}

function mountCreditCalculator(calculator, startingState, factory, format, whatsapp, catalog) {
  const select = calculator.querySelector('select');
  const buttons = [...calculator.querySelectorAll('.mode-switch button')];
  const ranges = [...calculator.querySelectorAll('input[type="range"]')];
  const amounts = calculator.querySelectorAll('.range-line strong');
  const quickTerms = calculator.querySelector('.finance-mobile-months');
  const result = calculator.querySelector('.calc-result');
  const monthly = result.querySelector('strong').firstChild;
  const totals = result.querySelectorAll('p');
  const quote = calculator.querySelector('.button.primary');
  const note = calculator.querySelector('.calc-note');
  const models = catalog.map(([name, slug, type, engineClass, price]) => ({ name, slug, type, engineClass, price }));
  const state = [...startingState];
  const setters = state.map((_, index) => value => { state[index] = value; });
  const jsx = (tag, props) => ({ tag, props });
  const runtime = { jsx, jsxs: jsx };
  let controls;

  function update() {
    const { props } = factory(runtime, models, models, format, whatsapp, state, setters);
    const [, modes, model, depositLabel, deposit, termLabel, term, quick, summary, offer, help] = props.children;
    controls = { modes: modes.props.children, model: model.props.children[1], ranges: [deposit, term], months: quick.props.children };
    calculator.dataset.calculatorKind = props['data-calculator-kind'];
    select.value = controls.model.props.value;
    controls.modes.forEach(({ props }, index) => {
      const active = props.className === 'active';
      buttons[index].classList.toggle('active', active);
      buttons[index].setAttribute('aria-pressed', String(active));
    });
    controls.ranges.forEach(({ props }, index) => {
      const range = ranges[index];
      Object.assign(range, { min: props.min, max: props.max, step: props.step, disabled: props.disabled, value: props.value });
    });
    const buttonsByTerm = new Map([...quickTerms.children].map(button => [Number(button.dataset.termChoice), button]));
    const termNodes = controls.months.map(({ props }) => {
      const month = props['data-term-choice'];
      const button = buttonsByTerm.get(month) || document.createElement('button');
      button.type = 'button';
      button.dataset.termChoice = month;
      button.className = props.className;
      button.setAttribute('aria-pressed', String(props['aria-pressed']));
      button.textContent = props.children.join('');
      return button;
    });
    if (quickTerms.childElementCount !== termNodes.length || termNodes.some((button, index) => button !== quickTerms.children[index])) {
      quickTerms.replaceChildren(...termNodes);
    }
    const amount = label => label.props.children[1].props.children.join('');
    amounts[0].textContent = amount(depositLabel);
    amounts[1].textContent = amount(termLabel);
    const [, payment, debt, total] = summary.props.children;
    monthly.textContent = payment.props.children[0];
    totals[0].textContent = debt.props.children.join('');
    totals[1].textContent = total.props.children.join('');
    quote.href = offer.props.href;
    note.textContent = help.props.children;
  }

  update();
  return (input, index, value) => {
    if (input === 'mode') controls.modes[index].props.onClick();
    else if (input === 'range') controls.ranges[index].props.onChange({ target: { value } });
    else if (input === 'month') controls.months.find(button => button.props['data-term-choice'] === index)?.props.onClick();
    else controls.model.props.onChange({ target: { value } });
    update();
  };
}

function prepareCreditCalculator(root, moduleUrl) {
  const select = root.querySelector('select');
  const buttons = [...root.querySelectorAll('.mode-switch button')];
  const ranges = [...root.querySelectorAll('input[type="range"]')];
  const quote = root.querySelector('.button.primary');
  const status = root.querySelector('.credit-load-error');
  const originalQuote = quote.getAttribute('href');
  const startingState = [select.value, buttons.find(button => button.classList.contains('active')).dataset.calculatorMode,
    ...ranges.map(range => Number(range.value))];
  const queued = [];
  let applyChange, loading;

  const load = () => {
    if (applyChange || loading) return;
    status.hidden = true;
    loading = import(moduleUrl).then(module => {
      applyChange = module.default(root, startingState);
      for (const change of queued.splice(0)) applyChange(...change);
      root.removeAttribute('aria-busy');
    }).catch(() => {
      queued.length = 0;
      loading = undefined;
      root.removeAttribute('aria-busy');
      [select.value, , ranges[0].value, ranges[1].value] = startingState;
      quote.setAttribute('href', originalQuote);
      status.hidden = false;
    });
  };
  const submit = (...change) => {
    if (applyChange) return applyChange(...change);
    queued.push(change);
    root.setAttribute('aria-busy', 'true');
    quote.removeAttribute('href');
    load();
  };
  buttons.forEach((button, index) => button.addEventListener('click', () => submit('mode', index)));
  ranges.forEach((range, index) => range.addEventListener('input', () => submit('range', index, range.value)));
  select.addEventListener('change', () => submit('model', 0, select.value));
  root.querySelector('.finance-mobile-months').addEventListener('click', event => {
    const choice = event.target.closest('[data-term-choice]');
    if (choice) submit('month', Number(choice.dataset.termChoice));
  });
  root.addEventListener('focusin', load);
}

export function addMobileCreditCalculator(html, tree, models, format, shared, locale, assets) {
  const ru = locale === 'ru';
  const calculator = descendants(tree, node => node.props?.className === 'calculator')[0];
  const options = descendants(calculator, node => node.tag === 'option');
  assert.equal(options.length, 49, `${locale}: credit calculator options`);
  const records = options.map(option => {
    const { name, slug, type, engineClass, price } = models.find(model => model.name === option.props.value);
    return [name, slug, type, engineClass, price];
  });
  for (const button of descendants(calculator, node => node.tag === 'button')) {
    button.props.type = 'button';
    button.props['aria-pressed'] = String(button.props.className === 'active');
  }
  const result = descendants(calculator, node => node.props?.className === 'calc-result')[0];
  result.props.children[1].props['aria-live'] = 'polite';
  const quote = descendants(calculator, node => node.props?.className === 'button primary full')[0];
  quote.props['data-contact-area'] = 'finance';
  calculator.props.children.push({ tag: 'p', props: { className: 'credit-load-error', hidden: true, role: 'status', children:
    ru ? 'Не удалось загрузить калькулятор. Попробуйте ещё раз.' : 'Kalkulyator yüklənmədi. Yenidən cəhd edin.' } });

  const hero = /<section class="content-hero">.*?<\/section>/s;
  assert(hero.test(html) && html.includes('<main>'), `${locale}: missing credit hero`);
  const slot = `<div class="credit-calculator-slot">${render(calculator)}</div>`;
  const program = `${shared.factory}\nexport default (root, state) => (${mountCreditCalculator.toString()})(root,state,renderHomeCalculator,${format.toString()},${JSON.stringify(shared.whatsapp)},${JSON.stringify(records)});`;
  const revision = createHash('sha256').update(program).digest('hex').slice(0, 12);
  const file = `credit-tools/calculator-${locale}-${revision}.js`;
  fs.mkdirSync(path.join(assets, 'credit-tools'), { recursive: true });
  fs.writeFileSync(path.join(assets, file), program);
  const module = `<script type="module">
    const screen = matchMedia('(max-width: 767px)');
    const enable = () => (${prepareCreditCalculator.toString()})(document.getElementById('kredit-kalkulyator'), ${JSON.stringify('/assets/' + file)});
    if (screen.matches) enable(); else screen.addEventListener('change', enable, { once: true });
  </script>`;
  const cta = /(<div class="cta-box"><div><h2>[^<]+<\/h2>)<p>([^<]+)<\/p>(<\/div><div class="cta-actions">)(<a class="button primary"[^>]+>[^<]+<\/a>)/;
  assert(cta.test(html), `${locale}: missing credit calculator call to action`);
  const mobileCopy = ru ? 'Выберите модель и измените условия в калькуляторе выше.' : 'Modeli seçib ödəniş şərtlərini yuxarıdakı kalkulyatorda dəyişin.';
  const mobileLabel = ru ? 'Открыть калькулятор' : 'Kalkulyatoru aç';
  return html.replace('<main>', '<main class="mobile-credit-page" id="top">')
    .replace(hero, match => match + slot)
    .replace(cta, (_, title, paragraph, end, button) => `${title}<p><span class="credit-wide-copy">${paragraph}</span><span class="credit-inline-copy">${mobileCopy}</span></p>${end}${button.replace('button primary', 'button primary credit-wide-copy')}<a class="button primary credit-inline-copy" href="#kredit-kalkulyator">${mobileLabel}</a>`)
    .replace('</head>', '<link rel="stylesheet" href="/assets/mobile-credit.css"/></head>')
    .replace('</body>', module + '</body>');
}

export function finalizeCreditLanguage(html, locale) {
  const runtime = /<script\b[^>]*src="\/assets\/language-switcher-v4-sales-[a-f0-9]+\.js"[^>]*><\/script>/;
  assert(runtime.test(html), `${locale}: missing credit language switcher`);
  const ru = locale === 'ru';
  const alternate = ru ? '<a href="/kredit/" lang="az" hreflang="az">AZ</a>' : '<a href="/ru/kredit/" lang="ru" hreflang="ru">RU</a>';
  const current = `<span aria-current="page">${locale.toUpperCase()}</span>`;
  return html.replace(runtime, `<nav class="language-switcher" aria-label="${ru ? 'Выбор языка' : 'Dil seçimi'}">${ru ? alternate + current : current + alternate}</nav>`);
}
