// 더블클릭용 HTML을 만든다: npm run build → 듀오백_3D_제품스튜디오.html
// 브라우저는 더블클릭으로 연 페이지에서 .glb와 모듈 파일을 읽지 못하므로, 모두 한 파일 안에 넣는다.
// 사이트(GitHub Pages)는 이 파일을 쓰지 않고 index.html과 assets/를 그대로 쓴다.
const fs = require('node:fs'), path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, f));
const text = (f) => read(f).toString('utf8');
const types = { '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const data = (f, body = read(f)) => `data:${types[path.extname(f)]};base64,${Buffer.from(body).toString('base64')}`;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');

const vendor = 'assets/vendor/three/', draco = vendor + 'addons/libs/draco/gltf/';
const images = [...new Set([...text('assets/products.js').matchAll(/['"`](images\/[^'"`]+)['"`]/g)].map((m) => m[1]))];
const models = [...new Set([...text('assets/products.js').matchAll(/glb: '([^']+)'/g)].map((m) => m[1]))];
const assets = {};
for (const f of [...models, draco + 'draco_wasm_wrapper.js', draco + 'draco_decoder.wasm']) assets[f] = data(f);

// data: 주소의 모듈은 상대 경로를 쓸 수 없어서, 라이브러리끼리의 참조를 import map 이름으로 바꾼다.
const imports = { three: data(vendor + 'build/three.module.min.js') };
const addModule = (name) => {
  const key = 'three/addons/' + name;
  if (imports[key]) return;
  const body = text(vendor + 'addons/' + name).replace(/(from\s+')(\.[^']+)(')/g, (_, a, rel, b) => {
    const dep = path.posix.join(path.posix.dirname(name), rel); addModule(dep); return a + 'three/addons/' + dep + b;
  });
  imports[key] = data(name, body);
};

let html = text('index.html');
for (const [, name] of html.matchAll(/from 'three\/addons\/([^']+)'/g)) addModule(name);
const swap = (re, fn) => { if (!re.test(html)) throw new Error('index.html에서 찾을 수 없음: ' + re); re.lastIndex = 0; html = html.replace(re, fn); };
swap(/<script type="importmap">[\s\S]*?<\/script>/, () => `<script>window.__ASSETS=${JSON.stringify(assets)};</script>\n<script type="importmap">${JSON.stringify({ imports })}</script>`);
swap(/<link rel="stylesheet" href="(assets\/[^"?]+)[^"]*">/g, (_, f) => `<style>${text(f)}</style>`);
swap(/<script src="(assets\/[^"?]+)[^"]*"><\/script>/g, (_, f) => {
  let s = text(f);
  for (const i of images) s = s.split(i).join(data(i));
  return `<script>${safe(s)}</script>`;
});
swap(/src="(images\/[^"?]+)[^"]*"/g, (_, f) => `src="${data(f)}"`);
const left = html.match(/(?:src|href)="(?:assets|images)\/[^"]*"/);
if (left) throw new Error('파일 안에 넣지 못한 항목: ' + left[0]);

const output = path.join(__dirname, '듀오백_3D_제품스튜디오.html');
fs.writeFileSync(output, html);
console.log(`더블클릭용 HTML: ${output} (${(Buffer.byteLength(html) / 1048576).toFixed(1)} MB, 모델 ${models.length}개)`);
