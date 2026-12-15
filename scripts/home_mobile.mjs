import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function observeModelPhotos() {
  const rail = document.getElementById('home-model-rail');
  if (!rail) return;
  rail.scrollLeft = 0;
  const pictures = rail.querySelectorAll('source[data-home-photo]');
  const reveal = source => { source.srcset = source.dataset.homePhoto; };
  if (!('IntersectionObserver' in window)) {
    pictures.forEach(reveal);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < 0.08) continue;
      const source = entry.target.parentElement.querySelector('source[data-home-photo]');
      if (source) reveal(source);
      observer.unobserve(entry.target);
    }
  }, { root: rail, threshold: 0.08 });
  pictures.forEach(source => observer.observe(source.parentElement.querySelector('img')));
  return () => observer.disconnect();
}

export function applyHomeRail(source, assets, locale, links) {
  const ru = locale === 'ru';
  const thumbnails = new Set(fs.readdirSync(path.join(assets, 'catalog'))
    .filter(file => file.endsWith('-v1.webp')).map(file => file.replace(/-v1\.webp$/, '')));
  // The alt text is a template literal with its own closing brace.
  const image = /imageElement\(c\.jsx,\{src:e\.image\.replace\(`\/models\/`,`\/models\/cards\/`\),alt:.*?fetchPriority:`low`\}\)(?=,e\.badge)/;
  assert(image.test(source), `${locale}: missing home card photo`);
  assert(source.includes('className:`model-grid`,children:C.map(e=>'), `${locale}: missing home model rail`);
  const mobile = '(max-width:767px)';
  const placeholder = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const pictureFactory = `const homeThumbnails=new Set(${JSON.stringify([...thumbnails])});
function homeCardPhoto(c, image, index) {
  const filename=image.props.src.split('/').at(-1).split('?')[0].replace(/\\.webp$/, '');
  if(!homeThumbnails.has(filename)) return image;
  const thumbnail='/assets/catalog/'+filename+'-v1.webp';
  return (0,c.jsxs)('picture',{style:{display:'contents'},children:[
    index>=2 && (0,c.jsx)('source',{media:${JSON.stringify(mobile + ' and (scripting:enabled)')},srcSet:${JSON.stringify(placeholder)},'data-home-photo':thumbnail}),
    (0,c.jsx)('source',{media:${JSON.stringify(mobile)},srcSet:thumbnail}),image
  ]});
}`;
  const rail = 'className:`model-grid`,id:`home-model-rail`,role:`region`,"aria-label":'
    + JSON.stringify(ru ? 'Модели CFMOTO' : 'CFMOTO modelləri') + ',children:C.map((e,index)=>';
  const options = `(0,c.jsxs)(\`details\`,{className:\`home-all-models\`,children:[(0,c.jsx)(\`summary\`,{children:${JSON.stringify(ru ? 'Все модели' : 'Bütün modellər')}}),(0,c.jsxs)(\`div\`,{className:\`catalog-links\`,children:[${links}]})]})`;
  const note = '(0,c.jsxs)(`p`,{className:`catalog-note`';
  assert(source.includes(note), `${locale}: missing home catalog note`);
  return source.replace(image, expr => `homeCardPhoto(c,${expr},index)`)
    .replace('className:`model-grid`,children:C.map(e=>', rail)
    .replace(note, `${options},${note}`)
    .replace('return(0,c.jsxs)(`main`,', `(0,s.useEffect)(${observeModelPhotos.toString()},[p]);\nreturn(0,c.jsxs)(\`main\`,`)
    .replace(/(?=function f\(\)\{)/, `${pictureFactory}\n`);
}
