import assert from 'node:assert/strict';
import { staticMobileContacts } from './mobile_layout.mjs';

export const siteHeaderBlock = /<!-- CFMOTO:UNIFIED-NAV:HEADER:START -->.*?<!-- CFMOTO:UNIFIED-NAV:HEADER:END -->/s;
const header = /<header\b[^>]*class="site-header\b[^"]*"[^>]*>.*?<\/header>/s;
const languageScript = /<script\b[^>]*src="\/assets\/language-switcher-v4(?:-sales-[a-f0-9]+)?\.js"[^>]*><\/script>/;
const switcherBlock = /<nav class="language-switcher"[^>]*>.*?<\/nav>/s;

export function siteLanguageSwitcher(locale, alternate, keepSearch = false) {
  const ru = locale === 'ru';
  const lang = ru ? 'az' : 'ru';
  const other = `<a href="${alternate}" lang="${lang}" hreflang="${lang}"${keepSearch ? ' data-keep-search=""' : ''}>${lang.toUpperCase()}</a>`;
  const current = `<span aria-current="page">${locale.toUpperCase()}</span>`;
  return `<nav class="language-switcher" aria-label="${ru ? 'Выбор языка' : 'Dil seçimi'}">${ru ? other + current : current + other}</nav>`;
}

export function renderStaticHeaderControls(html, locale) {
  const existing = html.match(header)?.[0];
  if (!existing) return html;
  const runtime = html.match(languageScript)?.[0];
  if (html.includes('__VINEXT_RSC_CHUNKS__')) {
    // Vinext already renders the switcher and its SEO alternate links.
    return runtime && switcherBlock.test(existing) && /hreflang="x-default"/.test(html) ? html.replace(runtime, '') : html;
  }
  if (html.includes('__next_f')) return html;
  const target = runtime?.match(/\bdata-counterpart="(\/(?!\/)[^\"]*)"/)?.[1];
  if (runtime && !target && !switcherBlock.test(existing)) return html;
  let updated = existing.replace(languageScript, '');
  if (target && !switcherBlock.test(updated)) {
    const language = siteLanguageSwitcher(locale, target);
    updated = updated.replace(/(?=<button\b[^>]*class="menu-button")|(?=<\/header>)/, () => language);
  }
  if (!updated.includes('class="menu-button"')) {
    const label = locale === 'ru' ? 'Открыть меню' : 'Menyunu aç';
    updated = updated.replace(/(<nav\b[^>]*class="main-nav\b[^\"]*"[^>]*)(>)/,
      (_, tag, end) => /\bid=/.test(tag) ? tag + end : `${tag} id="site-primary-navigation"${end}`);
    const menu = `<button class="menu-button" type="button" aria-label="${label}" aria-expanded="false" aria-controls="site-primary-navigation"><span></span><span></span></button>`;
    updated = updated.replace('</header>', menu + '</header>');
  }
  html = html.replace(existing, () => updated);
  return runtime ? html.replace(languageScript, '') : html;
}

export function configuratorHeader(template, locale, alternate) {
  const block = template.match(siteHeaderBlock)?.[0];
  assert(block, `${locale}: shared header template missing`);
  const language = siteLanguageSwitcher(locale, alternate, true);
  const controls = switcherBlock.test(block) ? block.replace(switcherBlock, language) : block.replace(languageScript, language);
  assert(controls.includes(language), `${locale}: configurator header language control missing`);
  const content = staticMobileContacts(controls, locale).replace(/<!-- CFMOTO:UNIFIED-NAV:HEADER:(?:START|END) -->\s*/g, '');
  return { className: 'configurator-site-navigation', dangerouslySetInnerHTML: { __html: content } };
}
