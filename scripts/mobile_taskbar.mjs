import assert from 'node:assert/strict';
import { usedMotorcycles } from './used_motorcycles.mjs';
import { salesPhone, salesWhatsApp } from './mobile_layout.mjs';
import { render } from './sales_render.mjs';

const paths = {
  models: 'M3.5 3.5h7v7h-7z M13.5 3.5h7v7h-7z M3.5 13.5h7v7h-7z M13.5 13.5h7v7h-7z',
  credit: 'M3 5h18v14H3z M3 10h18 M6 15h4',
  phone: 'M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-1.5 2.5a13 13 0 0 1-8-8L9 8 7 3z',
  whatsapp: 'M5 18 3.5 21l3.9-1.1A9 9 0 1 0 5 18z M8.7 8.2c-1 1.2 0 3.3 1.7 5 1.7 1.7 4 2.5 5.1 1.5 M8.7 8.2l1.5 2-1 1m6.3 3.5-2-1.5-1 .9',
  accessory: 'M4 8h16v12H4z M9 8V5h6v3 M4 12h16 M10 12v3h4v-3',
};

const node = (tag, props) => ({ tag, props });

export function taskbarIcon(type) {
  const svg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[type]}"/></svg>`;
  return node('span', { className: 'taskbar-icon', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: svg } });
}

function taskbar(locale, onHome) {
  const ru = locale === 'ru';
  const home = ru ? '/ru/' : '/';
  const link = (type, label, props) => node('a', { ...props, children: [taskbarIcon(type), node('span', { children: label })] });
  return node('nav', { className: 'home-mobile-taskbar', 'aria-label': ru ? 'Быстрые действия' : 'Sürətli keçidlər', children: [
    link('models', ru ? 'Модели' : 'Modellər', { href: (onHome ? '' : home) + '#modeller' }),
    link('credit', ru ? 'Кредит' : 'Kredit', { href: onHome ? '#kredit-kalkulyator' : home + 'kredit/' }),
    link('phone', ru ? 'Позвонить' : 'Zəng', { href: salesPhone, 'data-contact-area': 'sales' }),
    link('whatsapp', 'WhatsApp', { href: salesWhatsApp(locale), target: '_blank', rel: 'noreferrer', 'data-contact-area': 'sales' }),
  ] });
}

// The static export and both client bundles render the same links and icons.
export function taskbarComponent(locale, runtime, onHome = false) {
  function jsx({ tag, props }) {
    const { children, ...attrs } = props;
    const args = Object.entries(attrs).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`);
    if (Array.isArray(children)) args.push(`children:[${children.map(jsx).join(',')}]`);
    else if (children) args.push(`children:${JSON.stringify(children)}`);
    return `(0,${runtime}.${Array.isArray(children) ? 'jsxs' : 'jsx'})(${JSON.stringify(tag)},{${args.join(',')}})`;
  }
  return jsx(taskbar(locale, onHome));
}

const configurator = /^(?:aksesuar-konfiquratoru|ru\/konfigurator-aksessuarov)\/index\.html$/;
const model = /^(?:ru\/)?model\/[^/]+\/index\.html$/;
const staticTaskbar = /^(?:(?:motosiklet|kvadrosikl|buggy|kredit|servis|ru\/(?:motocikly|kvadrocikly|buggy|kredit|servis))|(?:xeberler|ru\/novosti)(?:\/[^/]+)?)\/index\.html$/;

export function applyMobileTaskbar(html, name) {
  const locale = name.startsWith('ru/') ? 'ru' : 'az';
  const isConfigurator = configurator.test(name);
  const used = usedMotorcycles[locale];
  const isUsed = '/' + name === used.path + 'index.html';
  if (!isConfigurator && !isUsed && !model.test(name) && !staticTaskbar.test(name) && !/^(?:ru\/)?index\.html$/.test(name)) return html;

  if (isConfigurator || isUsed || staticTaskbar.test(name)) {
    const anchor = isConfigurator ? '</main><!--/$-->' : '</body>';
    assert(html.includes(anchor), `${name}: missing bottom bar anchor`);
    const bar = render(taskbar(locale, false));
    html = html.replace(anchor, isConfigurator ? anchor + bar : bar + anchor);
    if (isUsed) html = html.replaceAll(salesWhatsApp(locale), salesWhatsApp(locale, used.request + ' ' + used.details));
  }

  // The configurator owns a static site header around its React app. Give the
  // Russian header the same link it used to receive after the page loaded.
  if (isConfigurator && locale === 'ru') {
    html = html.replace('href="/asqi-kalkulyatoru/" data-suspension-entry="true">Asqı</a>',
      'href="/ru/kalkulyator-podveski/" data-suspension-entry="true">Подвеска</a>');
  }
  const suspensionPath = locale === 'ru' ? '/ru/kalkulyator-podveski/' : '/asqi-kalkulyatoru/';
  const headerNav = html.match(/<nav\b[^>]*class="main-nav\b[^"]*"[^>]*>.*?<\/nav>/s)?.[0];
  if (headerNav?.includes(`href="${suspensionPath}"`)) {
    // The static and hydrated menus already contain the locale-specific link.
    html = html.replace(/<script\b[^>]*src="\/assets\/suspension-entry-v1-sales-[a-f0-9]+\.js"[^>]*><\/script>/, '');
  }

  const viewport = /(<meta\b[^>]*name="viewport"[^>]*content=")([^"]+)(")/;
  const value = html.match(viewport)?.[2];
  assert(value, `${name}: missing viewport metadata`);
  return html.replace(viewport, '$1$2, viewport-fit=cover$3')
    .replaceAll(`\\"name\\":\\"viewport\\",\\"content\\":\\"${value}\\"`,
      `\\"name\\":\\"viewport\\",\\"content\\":\\"${value}, viewport-fit=cover\\"`);
}
