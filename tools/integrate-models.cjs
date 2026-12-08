const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'index.html');
let html = fs.readFileSync(file, 'utf8');
html = html.replace('<script src="assets/products.js"></script>', '<script src="assets/products.js"></script>\n<script src="assets/chair-models.js"></script>');
const start = html.indexOf('/* 곡면 메쉬 패널');
const end = html.indexOf('/* =====================================================================\n   4. 제품 빌더');
if (start < 0 || end < start) throw new Error('Chair builder markers not found');
html = html.slice(0, start) + 'const { buildChair } = window.createChairBuilders({ THREE, V, box, cyl, rod, tube, anchor, std, fab, meshMat });\n\n' + html.slice(end);
const sideStart = html.indexOf("  if (s.type === 'side') {");
const sideEnd = html.indexOf('  const top = box(W, T, D', sideStart);
html = html.slice(0, sideStart) + `  if (s.type === 'side') {
    // LS1: independently tilting main leaf, level side leaf, two uprights,
    // flat feet and manual adjustment knobs. No wheels on the reference model.
    const mainW = W * 0.7, smallW = W - mainW - 0.008;
    for (const k of [-1, 1]) {
      const x = k * (W / 2 - 0.12);
      const foot = box(0.065, 0.019, 0.48, m.frame, 0.008); foot.position.set(x, 0.016, 0); g.add(foot);
      for (const z of [-0.19, 0.19]) { const f = box(0.055, 0.007, 0.045, m.rubber, 0.003); f.position.set(x, 0.004, z); g.add(f); }
      const outer = box(0.045, 0.43, 0.052, m.frame, 0.006); outer.position.set(x, 0.24, 0); g.add(outer);
      const inner = box(0.033, H - 0.43, 0.039, m.frame, 0.004); inner.position.set(x, (H + 0.39) / 2 - 0.025, 0); g.add(inner);
      const knob = cyl(0.025, 0.025, 0.023, m.dark); knob.rotation.x = Math.PI / 2; knob.position.set(x, 0.43, 0.039); g.add(knob);
      const support = box(0.04, 0.027, D * 0.75, m.frame, 0.006); support.position.set(x, H - 0.045, 0); g.add(support);
      if (k === 1) anchor(g, A, 'column', V(x + 0.03, 0.46, 0.035), V(1, 0, 1));
      if (k === -1) anchor(g, A, 'foot', V(x, 0.025, 0.21), V(-0.2, 1, 1));
    }
    const cross = box(W - 0.24, 0.028, 0.035, m.frame, 0.005); cross.position.set(0, H - 0.065, -0.02); g.add(cross);
    const leaf = new THREE.Group(); leaf.position.set(-W / 2 + mainW / 2, H - 0.012, 0); leaf.rotation.x = s.tilt; g.add(leaf);
    leaf.add(box(mainW, 0.02, D, m.top, 0.008));
    const lip = box(mainW * 0.85, 0.023, 0.012, m.frame, 0.004); lip.position.set(0, 0.016, D / 2 - 0.018); leaf.add(lip);
    const small = box(smallW, 0.02, D, m.top, 0.008); small.position.set(W / 2 - smallW / 2, H - 0.012, 0); g.add(small);
    const pivot = cyl(0.026, 0.026, 0.03, m.dark); pivot.rotation.z = Math.PI / 2; pivot.position.set(-W / 2 + 0.105, H - 0.045, 0); g.add(pivot);
    anchor(leaf, A, 'top', V(0.05, 0.015, 0.02), V(0, 1, 0.3));
    return { group: g, A };
  }

` + html.slice(sideEnd);
// Explicitly distinguish estimated model bounds from verified product dimensions.
html = html.replace('<label>크기 <small>cm</small></label>', '<label>모델 크기 <small>cm</small></label>');
html = html.replace('가로 × 세로(깊이) × 높이</p>', '가로 × 깊이 × 높이 · 사진 기반 추정</p>');
html = html.replace('제품 사진 참고 3D 샘플 모델', '공식 제품 사진 기준 · 외형 재구성');
html = html.replace('실제 서비스에서는 CAD·실측 기반 GLB 모델로 교체됩니다.', '사진에서 확인한 제품별 구조와 비율을 반영했습니다. 실측·CAD와 일치하는 모델은 아닙니다.');
// Owned mesh alpha textures must also be disposed on colour/product switches.
html = html.replace('if (o.material.map && o.material.map.userData.own) o.material.map.dispose();', "for (const key of ['map', 'alphaMap']) if (o.material[key]?.userData.own) o.material[key].dispose();");
fs.writeFileSync(file, html);
