import assert from 'node:assert/strict';
import { render } from './sales_render.mjs';

export const bankMonths = [3, 6, 12, 18, 24, 36];

export function financeLabels(locale) {
  return locale === 'ru'
    ? { modes: ['Внутренняя рассрочка', 'Банковский кредит'], method: 'Способ оплаты', term: 'Срок', unit: ' мес.' }
    : { modes: ['Daxili hissəli ödəniş', 'Bank krediti'], method: 'Ödəniş növü', term: 'Müddət', unit: ' ay' };
}

export function financeModeButtons(jsx, { className, current, keys, desktop, labels, select, tabs = false }) {
  return jsx.jsxs('div', { className, role: tabs ? 'tablist' : 'group', 'aria-label': labels.method,
    children: keys.map((key, index) => {
      const active = current === key;
      const label = labels.modes[index];
      const content = desktop[index] === label ? label : [
        jsx.jsx('span', { className: 'finance-mode-wide', children: desktop[index] }),
        jsx.jsx('span', { className: 'finance-mode-mobile', children: label }),
      ];
      return jsx.jsx('button', { type: 'button', className: active ? 'active' : '',
        'data-calculator-mode': key, ...(tabs ? { role: 'tab', 'aria-selected': active } : { 'aria-pressed': active }),
        onClick: () => select(key), children: content }, key);
    }),
  });
}

export function financeTermButtons(jsx, months, current, select, labels, className = 'month-options') {
  return jsx.jsx('div', { className, role: 'group', 'aria-label': labels.term,
    children: months.map(month => jsx.jsxs('button', { type: 'button', className: current === month ? 'active' : '',
      'aria-pressed': current === month, 'data-term-choice': month,
      onClick: select && (() => select(month)), children: [month, labels.unit] }, month)),
  });
}

export function paymentForBalance(balance, months, interestFree) {
  const interestRate = interestFree ? 0 : months <= 6 ? .08 : months <= 12 ? .15 : .23;
  const financed = balance * (1 + interestRate);
  return { interestRate, financed, monthly: financed / months };
}

export const financeControlsSource = [financeModeButtons, financeTermButtons, paymentForBalance].map(fn => fn.toString()).join('\n');

export function addModelFinanceControls(source, locale) {
  const labels = JSON.stringify(financeLabels(locale));
  const types = '(0,i.jsxs)(`div`,{className:`model-finance-tabs`,role:`tablist`';
  const start = source.indexOf(types);
  const end = source.indexOf(',(0,i.jsxs)(`div`,{className:`model-calc-field`', start);
  assert(start >= 0 && end > start, `${locale}: model finance modes`);
  const modeView = source.slice(start, end);
  const names = [...modeView.matchAll(/children:(srPrice\?"[^"]+":`[^`]+`|`[^`]+`)\}\)/g)].map(match => match[1]);
  assert.equal(names.length, 2, `${locale}: model finance mode labels`);
  const terms = /\(0,i\.jsx\)\(`div`,\{className:`month-options`,children:g\.map\(e=>\(0,i\.jsxs\)\(`button`,\{[^}]+\},e\)\)\}\)/;
  assert(terms.test(source), `${locale}: model term choices`);
  const payment = 'interestRate=srPrice&&c===`internal`?0:rateForMonths(u),financed=n*(1+interestRate);return{downPayment:e,financed,monthly:financed/u,interestRate}';
  assert(source.includes(payment), `${locale}: model payment calculation`);
  const commonModes = `financeModeButtons(i,{className:'model-finance-tabs',current:c,keys:['internal','bank'],desktop:[${names.join(',')}],labels:financeCopy,select:v,tabs:true})`;
  return source.replace(modeView, commonModes)
    .replace(terms, 'financeTermButtons(i,g,u,d,financeCopy)')
    .replace(payment, 'details=paymentForBalance(n,u,srPrice&&c===`internal`);return{downPayment:e,...details}')
    .replace(/(?=function o\()/, () => `${financeControlsSource}\nconst financeCopy=${labels};\n`);
}

export function prepareStandaloneFinance(root, range) {
  const options = [...root.querySelectorAll('.finance-bank-choices button')];
  const sync = () => {
    for (const item of options) {
      const active = item.dataset.termChoice === range.value;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    }
  };
  for (const item of options) item.addEventListener('click', () => {
    range.value = item.dataset.termChoice;
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return sync;
}

export function addStandaloneFinanceControls(html, locale) {
  const jsx = (tag, props) => ({ tag, props });
  const bank = /<label\b[^>]*data-bank-term-wrap[^>]*>.*?<\/label>/s;
  if (!bank.test(html)) return html;
  const choices = financeTermButtons({ jsx, jsxs: jsx }, bankMonths, 36, null,
    financeLabels(locale), 'finance-mobile-months finance-bank-choices');
  return html.replace(bank, label => label + render(choices))
    .replace(/(<button\b[^>]*\bdata-finance-mode="internal"[^>]*>)([^<]+)(<\/button>)/,
      (tag, open, title, close) => title === financeLabels(locale).modes[0] ? tag :
        `${open}<span class="finance-mode-wide">${title}</span><span class="finance-mode-mobile">${financeLabels(locale).modes[0]}</span>${close}`)
    .replace(/(<div\b[^>]*data-internal-terms[^>]*>\s*<span>[^<]*<\/span>)<div>/,
      (_, title) => `${title}<div class="finance-month-buttons" role="group" aria-label="${financeLabels(locale).term}">`)
    .replace(/(<button\b[^>]*\bdata-term="[\d]+"[^>]*)(>)/g,
      (_, open, end) => `${open} aria-pressed="${open.includes('is-active')}"${end}`);
}
