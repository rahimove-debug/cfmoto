// Shared by static HTML, the Vinext component export and the Next configurator.
// All markup here is build-time copy. No customer input is interpolated.
const instagram = '<a href="https://www.instagram.com/cfmoto_azerbaijan/" target="_blank" rel="noreferrer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>Instagram</a>';

export function mobileCopy(locale) {
  const ru = locale === 'ru';
  const phone = '<a href="tel:+994125709766" data-contact-area="sales">+994 12 570 97 66</a>';
  const address = '<a href="https://maps.app.goo.gl/onFPjWTaXRN92rDfA" data-contact-area="sales" target="_blank" rel="noreferrer">'
    + (ru ? 'проспект Бабека, 188, Баку' : 'Babək prospekti 188, Bakı') + '</a>';
  const hours = '<span>' + (ru ? 'Ежедневно 10:00–19:00' : 'Hər gün 10:00–19:00') + '</span>';
  const message = ru ? 'Здравствуйте! Меня интересует модель CFMOTO.' : 'Salam, CFMOTO modeli ilə maraqlanıram.';
  const whatsapp = '<a data-contact-area="sales" href="https://wa.me/994512332484?text=' + encodeURIComponent(message) + '" target="_blank" rel="noreferrer">WhatsApp</a>';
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
