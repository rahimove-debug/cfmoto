// Render the initial state of the exported React components without changing
// their event handlers. Used by the build and parity audit, never by browsers.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const imageFactories = new Map();

export function componentModule(file, extra = {}, states = []) {
  let stateIndex = 0;
  const hooks = {
    useState: value => [states[stateIndex++] ?? (typeof value === 'function' ? value() : value), () => {}],
    useMemo: fn => fn(), useEffect: () => {}, useRef: value => ({ current: value }),
  };
  const Fragment = Symbol('Fragment');
  const jsx = (type, props) => {
    if (typeof type === 'function') return type(props);
    if (type === Fragment) return props.children;
    return { tag: type, props: props || {} };
  };
  const context = {
    e: value => value, t: () => hooks, n: () => ({ Fragment, jsx, jsxs: jsx }),
    r: props => jsx('a', props), ...extra,
  };
  vm.createContext(context);
  const input = fs.readFileSync(file, 'utf8');
  const imageModule = input.match(/from "\.\/(site-image-dimensions[^"/]*\.js)"/);
  if (imageModule) {
    const filename = path.join(path.dirname(file), imageModule[1]);
    if (!imageFactories.has(filename)) {
      const factory = fs.readFileSync(filename, 'utf8').replace('export function', 'function');
      imageFactories.set(filename, vm.runInNewContext(`${factory}\nimageElement`, {}, { filename }));
    }
    context.imageElement = imageFactories.get(filename);
  }
  const source = input.replace(/import[^;]+;/g, '').replace(/export\{([^}]+)\};?/, (_, entries) => {
    const pairs = entries.split(',').map(entry => {
      const [name, alias = name] = entry.trim().split(/\s+as\s+/);
      return `${JSON.stringify(alias)}:${name}`;
    });
    return `;exports={${pairs.join(',')}};`;
  });
  vm.runInContext(source, context, { timeout: 3000, filename: file });
  return context.exports;
}

const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const escapeAttribute = value => escapeText(value).replaceAll('"', '&quot;');
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const booleanAttrs = new Set(['checked', 'disabled', 'hidden', 'multiple', 'selected', 'autoFocus', 'required', 'readOnly']);
const aliases = { className: 'class', htmlFor: 'for', tabIndex: 'tabindex', fetchPriority: 'fetchpriority', dateTime: 'datetime', crossOrigin: 'crossorigin', charSet: 'charset', hrefLang: 'hreflang' };

export function render(node, selectedValue) {
  if (node == null || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return children(node, selectedValue);
  if (typeof node !== 'object') return escapeText(node);
  const { tag, props = {} } = node;
  if (typeof tag !== 'string') throw new Error('Could not render an exported component to an HTML tag');
  if (tag === 'select') selectedValue = props.value;
  let attrs = '';
  for (let [key, value] of Object.entries(props)) {
    if (key === 'children' || key === 'dangerouslySetInnerHTML' || key === 'key' || key === 'ref' || key.startsWith('on') || value == null || (tag === 'select' && key === 'value')) continue;
    if (booleanAttrs.has(key)) { if (value) attrs += ` ${key.toLowerCase()}=""`; continue; }
    if (key === 'style') value = Object.entries(value).map(([k, v]) => `${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}:${v}`).join(';');
    attrs += ` ${aliases[key] || key}="${escapeAttribute(value)}"`;
  }
  if (tag === 'option' && props.value === selectedValue) attrs += ' selected=""';
  if (voidTags.has(tag)) return `<${tag}${attrs}/>`;
  const content = props.dangerouslySetInnerHTML?.__html ?? children([props.children], selectedValue);
  return `<${tag}${attrs}>${content}</${tag}>`;
}

function children(values, selectedValue) {
  let textBefore = false;
  return values.flat(Infinity).filter(value => value != null && typeof value !== 'boolean').map(value => {
    const isText = typeof value !== 'object';
    const separator = textBefore && isText ? '<!-- -->' : '';
    textBefore = isText;
    return separator + render(value, selectedValue);
  }).join('');
}

export function descendants(node, predicate, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) { node.forEach(child => descendants(child, predicate, found)); return found; }
  if (predicate(node)) found.push(node);
  descendants(node.props?.children, predicate, found);
  return found;
}

export function readRscRows(html) {
  return [...html.matchAll(/__VINEXT_RSC_CHUNKS__\.push\(("(?:\\.|[^"\\])*")\)/g)]
    .flatMap(match => JSON.parse(match[1]).split('\n'));
}

export function updateRscElements(html, update) {
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value) && value[0] === '$') update(value);
    Object.values(value).forEach(visit);
  }
  return html.replace(/(__VINEXT_RSC_CHUNKS__\.push\()("(?:\\.|[^"\\])*")(\))/g, (_, before, value, after) => {
    const chunk = JSON.parse(value).split('\n').map(line => {
      const row = line.match(/^([0-9a-f]+:)([\[{].*)$/);
      if (!row) return line;
      const data = JSON.parse(row[2]);
      visit(data);
      return row[1] + JSON.stringify(data);
    }).join('\n');
    return before + JSON.stringify(chunk).replaceAll('<', '\\u003c') + after;
  });
}

export function modelPageMarkup(assets, html) {
  const moduleNames = [...html.matchAll(/rel="modulepreload" href="\/assets\/([^"/]+\.js)"/g)].map(match => match[1]);
  const loader = moduleNames.find(file => file.startsWith('index-Cfmoto'));
  const source = fs.readFileSync(`${assets}/${loader}`, 'utf8');
  const rows = new Map(readRscRows(html).filter(line => /^[\da-f]+:/.test(line)).map(line => {
    const separator = line.indexOf(':');
    return [line.slice(0, separator), line.slice(separator + 1)];
  }));
  function resolve(value) {
    if (typeof value === 'string') {
      if (value.startsWith('$$')) return value.slice(1);
      if (value === '$undefined') return undefined;
      const ref = value.match(/^\$L([\da-f]+)$/);
      if (ref) return resolve(JSON.parse(rows.get(ref[1])));
      return value;
    }
    if (Array.isArray(value) && value[0] === '$') {
      const [, tag, , input] = value;
      const props = resolve(input);
      if (!tag.startsWith('$L')) return { tag, props };
      const moduleId = JSON.parse(rows.get(tag.slice(2)).slice(1))[0];
      const file = source.match(new RegExp(`${moduleId}"?:async\\(\\)=>\\{let e=await Z\\(\\(\\)=>import\\(\`\\./([^\`]+)\``))?.[1];
      if (!file) throw new Error(`Model component ${moduleId} is missing from ${loader}`);
      if (file.startsWith('link-')) return { tag: 'a', props };
      return componentModule(`${assets}/${file}`).default(props);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }

  return render(resolve(JSON.parse(rows.get('1'))));
}

export function readModelFinanceVariants(html) {
  const row = readRscRows(html).find(line => line.includes('"className":"model-finance-section section"'));
  if (!row) return;
  const section = JSON.parse(row.slice(row.indexOf(':') + 1));
  return section[3].children.find(child => Array.isArray(child?.[3]?.variants))?.[3].variants;
}

export function homeModule(assets, pageFile, menuFile, states = []) {
  const menu = componentModule(`${assets}/${menuFile}`);
  const page = componentModule(`${assets}/${pageFile}`, { i: menu.default, a: menu.n, o: menu.t }, states);
  return { tree: page.default(), models: menu.n };
}
