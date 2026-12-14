/* 수납장 안에 꽂아 두는 소품 책. 단위는 m. 제목은 지어낸 일반 단어이며 실제 책·상표가 아니다.
 * 파일을 바로 열어도 동작하도록 다른 모델 파일처럼 일반 스크립트로 둔다.
 */
window.createShelfBooks = function ({ THREE, std, canvasTex }) {
  const COVER = 0.0022, labels = {};

  // 책등 글자: 위에서 아래로 읽히게 세로로 눕혀 쓴다. 한 번 만든 글자는 계속 다시 쓴다.
  function label(title, ink, t, h) {
    return labels[title] ??= canvasTex(Math.round(512 * t / h), 512, (g, w, H) => {
      g.translate(w / 2, H / 2); g.rotate(Math.PI / 2);
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = w * 0.5;
      g.font = `700 ${size}px Arial, sans-serif`;
      size = Math.min(size, size * H * 0.62 / g.measureText(title).width);
      g.font = `700 ${size}px Arial, sans-serif`;
      g.fillText(title, 0, 0);
      g.globalAlpha = 0.7;
      for (const k of [-1, 1]) g.fillRect(k * H * 0.43 - 1.5, -w * 0.3, 3, w * 0.6);
    });
  }

  // 원점은 책 앞면(책등)의 왼쪽 아래. [두께, 높이, 깊이(mm), 표지 색, 글자 색, 제목]
  function book([tmm, hmm, dmm, color, ink, title], paper) {
    const t = tmm / 1000, h = hmm / 1000, d = dmm / 1000, r = Math.min(0.005, t * 0.3), g = new THREE.Group();
    // ㄷ자 표지(책등 모서리는 둥글게)를 위로 뽑고 그 사이에 속지를 끼운다.
    const s = new THREE.Shape();
    s.moveTo(0, d); s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0); s.lineTo(t - r, 0); s.quadraticCurveTo(t, 0, t, r); s.lineTo(t, d);
    s.lineTo(t - COVER, d); s.lineTo(t - COVER, COVER); s.lineTo(COVER, COVER); s.lineTo(COVER, d); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }); geo.rotateX(-Math.PI / 2);
    const cover = new THREE.Mesh(geo, std(color, 0.72)); cover.castShadow = cover.receiveShadow = true;
    const pd = d - COVER - 0.004, pages = new THREE.Mesh(new THREE.BoxGeometry(t - COVER * 2, h - 0.008, pd), paper);
    pages.position.set(t / 2, h / 2, -COVER - pd / 2); pages.receiveShadow = true;
    const text = new THREE.Mesh(new THREE.PlaneGeometry(t - r, h), new THREE.MeshStandardMaterial({ map: label(title, ink, t, h), transparent: true, roughness: 0.7 }));
    text.position.set(t / 2, h / 2, 0.0004);
    g.add(cover, pages, text); g.name = 'Shelf book';
    return g;
  }

  // 한 칸을 채운다. left: 왼쪽부터 세워 꽂을 책, lean: 그 옆에 기대 놓을 책(angle도), right: 오른쪽 끝에 붙일 책
  return function fillShelf(parent, { x0, x1, y, z, left = [], lean = [], angle = 10, right = [] }) {
    const paper = std('#efe9dc', 0.95), GAP = 0.0008;
    const put = (b, x, tilt = 0) => {
      const o = book(b, paper); o.position.set(x, y, z - (b[1] % 7) * 0.0015); o.rotation.z = tilt; parent.add(o);
    };
    let x = x0 + GAP;
    for (const b of left) { put(b, x); x += b[0] / 1000 + GAP; }
    const a = THREE.MathUtils.degToRad(angle);
    lean.forEach((b, i) => { if (!i) x += b[1] / 1000 * Math.sin(a); put(b, x, a); x += (b[0] / 1000 + GAP) / Math.cos(a); });
    x = x1 - GAP;
    for (const b of [...right].reverse()) { x -= b[0] / 1000; put(b, x); x -= GAP; }
  };
};
