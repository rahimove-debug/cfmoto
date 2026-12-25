import assert from 'node:assert/strict';
import { usedMotorcycles } from './used_motorcycles.mjs';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Shared by static HTML, the Vinext component export and the Next configurator.
// All markup here is build-time copy. No customer input is interpolated.
const instagram = '<a href="https://www.instagram.com/cfmoto_azerbaijan/" target="_blank" rel="noreferrer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>Instagram</a>';

export const salesPhone = 'tel:+994125709766';
export function salesWhatsApp(locale, message) {
  message ??= locale === 'ru' ? 'Здравствуйте! Меня интересует модель CFMOTO.' : 'Salam, CFMOTO modeli ilə maraqlanıram.';
  return 'https://wa.me/994512332484?text=' + encodeURIComponent(message);
}

export function mobileCopy(locale) {
  const ru = locale === 'ru';
  const phone = `<a href="${salesPhone}" data-contact-area="sales">+994 12 570 97 66</a>`;
  const address = '<a href="https://maps.app.goo.gl/onFPjWTaXRN92rDfA" data-contact-area="sales" target="_blank" rel="noreferrer">'
    + (ru ? 'проспект Бабека, 188, Баку' : 'Babək prospekti 188, Bakı') + '</a>';
  const hours = '<span>' + (ru ? 'Ежедневно 10:00–19:00' : 'Hər gün 10:00–19:00') + '</span>';
  const whatsapp = `<a data-contact-area="sales" href="${salesWhatsApp(locale)}" target="_blank" rel="noreferrer">WhatsApp</a>`;
  return {
    menu: phone + address,
    footer: phone + whatsapp + address + hours + instagram,
    footerExtras: hours + instagram,
    suspension: '<span class="wide-nav-label">' + (ru ? 'Подвеска' : 'Asqı') + '</span>'
      + '<span class="mobile-nav-label">' + (ru ? 'Калькулятор подвески' : 'Asqı kalkulyatoru') + '</span>',
  };
}

export function contactProps(place, html) {
  return { className: 'mobile-' + place + '-contact', dangerouslySetInnerHTML: { __html: html } };
}

export function staticMobileContacts(html, locale) {
  const copy = mobileCopy(locale);
  const block = (place, content) => '<div class="mobile-' + place + '-contact">' + content + '</div>';
  html = html.replace(/(<nav\b[^>]*class="main-nav[^"]*"[^>]*>)([\s\S]*?)(<\/nav>)/, (_, open, links, close) => {
    const existing = /(<a\b[^>]*href="[^"]*(?:asqi-kalkulyatoru|kalkulyator-podveski)\/?"[^>]*>)[^<]*(<\/a>)/;
    if (existing.test(links)) links = links.replace(existing, '$1' + copy.suspension + '$2');
    else {
      const href = locale === 'ru' ? '/ru/kalkulyator-podveski/' : '/asqi-kalkulyatoru/';
      links = links.replace(/(<a\b[^>]*href="[^"]*kredit[^"]*"[^>]*>.*?<\/a>)/, '$1<a href="' + href + '" data-suspension-entry="true">' + copy.suspension + '</a>');
    }
    const used = usedMotorcycles[locale];
    const entry = `<a href="${used.path}">${used.name}<span aria-hidden="true">↗</span></a>`;
    // Standard category/news pages and the four hand-authored model headers.
    links = links.replace(/(<div class="unified-products-panel"><a [^>]*>.*?<\/a>)/s, '$1' + entry)
      .replace(/(<aside class="mega-categories"[^>]*>.*?<\/button>)(?=<a )/s, '$1' + entry);
    return open + links + block('menu', copy.menu) + close;
  });
  const footer = block('footer', copy.footer) + '</footer>';
  return html.includes('</footer>') ? html.replace('</footer>', footer)
    : html.replace('</body>', '<footer class="mobile-only-footer">' + footer + '</body>');
}

// Split visible text nodes only. Space, punctuation, links and metadata survive.
export function newsWords(text) {
  return text.replace(/[\p{L}\d]+(?:-[\p{L}\d]+)+/gu, word => {
    const stem = word.split('-')[0];
    return /\d|[a-z][A-Z]|^[A-Z]{2,}$/.test(stem) ? '<span class="news-word">' + word + '</span>' : word;
  });
}

export function mobileNewsHeadings(html) {
  return html.replace(/(<h([123])\b[^>]*>)([\s\S]*?)(<\/h\2>)/g, (_, open, level, title, close) =>
    open + title.split(/(<[^>]+>)/).map((token, i) => i % 2 ? token : newsWords(token)).join('') + close);
}

export function bundleAddonStyles(html, assets, prefix, required) {
  return html.replace(/<head\b[^>]*>.*?<\/head>/s, head => {
    // Leave the framework CSS links intact for hydration. The add-ons use the
    // same asset directory and are applied in source order.
    const links = [...head.matchAll(/<link rel="stylesheet" href="\/assets\/((?!index-Cfmoto)[\w.-]+\.css)(?:\?[^"]+)?"\s*\/?>/g)];
    assert(links.some(link => link[1] === required), `Missing ${required}`);
    const css = links.map(([, file]) => {
      const source = fs.readFileSync(path.join(assets, file), 'utf8').replace(/^\uFEFF/, '');
      assert(!/@(?:charset|import)\b/i.test(source), `Cannot safely bundle ${file}`);
      return source.replace(/\/\*(?!!)[\s\S]*?\*\//g, '').trim();
    }).join('\n')
      .split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g)
      .map((part, index) => index % 2 ? part : part.replace(/\s+/g, ' ')
        .replace(/\s*([{},;])\s*/g, '$1').replace(/:\s+/g, ':').replaceAll(';}', '}'))
      .join('');
    const revision = createHash('sha256').update(css).digest('hex').slice(0, 12);
    const bundle = `${prefix}-addons-${revision}.css`;
    const output = path.join(assets, bundle);
    if (!fs.existsSync(output)) fs.writeFileSync(output, css);

    head = head.replace(links[0][0], `<link rel="stylesheet" href="/assets/${bundle}" data-cfmoto-bundles="language-v3"/>`);
    for (const [link] of links.slice(1)) head = head.replace(link, '');
    return head;
  });
}
