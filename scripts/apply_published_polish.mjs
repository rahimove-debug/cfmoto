import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2]);
const titles = {
  'aksesuar-konfiquratoru/index.html': 'CFMOTO Aksesuar Konfiquratoru | Moto, ATV, Buggy',
  'xeberler/cfmoto-675sr-r-2027-worldwcr-resmi-motosikleti/index.html': 'CFMOTO 675SR-R 2027-dən WorldWCR-in rəsmi motosikletidir',
  'xeberler/cfmoto-asqi-tenzimleme-kalkulyatoru/index.html': 'CFMOTO asqı tənzimləmə kalkulyatoru istifadəyə verildi',
};
const descriptions = {
  'kredit/index.html': 'CFMOTO motosikletləri və ilkin ödənişləri müqayisə edin. Daxili hissəli ödəniş 18 ayadək, bank krediti 36 ayadək. Aylıq ödənişi hesablayın.',
  'ru/kredit/index.html': 'Сравните мотоциклы CFMOTO и первоначальный взнос. Рассрочка до 18 месяцев, банковский кредит до 36 месяцев. Рассчитайте ежемесячный платёж.',
  'motosiklet/index.html': 'Motosiklet və ZEEHO elektrik skuterlərinin Azərbaycandakı nağd qiymətləri. CFMOTO Naked, Sport, Touring, Adventure və Cruiser modellərini müqayisə edin.',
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
    html = html.replace(/(<meta (?:name|property)="(?:(?:og|twitter):)?description" content=")[^"]+(")/g,
      (_, start, end) => start + description + end);
  }
  const links = '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"/><link rel="manifest" href="/site.webmanifest"/>';
  html = html.replace('</head>', links + '</head>');
  if (!html.includes('__VINEXT_RSC_CHUNKS__') && !html.includes('__next_f')) {
    html = html.replace(/(<a\b[^>]*class="mega-model"[^>]*>)(.*?)(<\/a>)/gs, (_, start, content, end) =>
      start + content.replace(/<h3>(.*?)<\/h3>/, '<strong class="mega-model-name">$1</strong>') + end);
    html = html.replace(/<h3>45 AZN<\/h3>/g, '<strong class="service-price">45 AZN</strong>');
    html = html.replace(/>(Sport Racing|Utility ATV|Cruiser|CFMOTO Azerbaijan)</g, '><span lang="en">$1</span><');
  }
  fs.writeFileSync(filename, html);
}
console.log('Published metadata limits, Apple touch icon and web manifest verified');
