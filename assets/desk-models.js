/* 책상류 코드 모델 (단위 m)
 * - 롱코 싱글슬림 모션데스크(family: 'ronco'): 화면에 나오는 모델
 * - DB114 · LS1 · 수납장: GLB를 못 불러왔을 때만 쓰는 대체 모델
 * chair-models.js처럼 일반 스크립트로 둔다.
 */
window.createDeskBuilders = function ({ THREE, V, mk, box, cyl, rod, tube, rrShape, anchor, std, woodTex, canvasTex }) {
  function buildRoncoDesk(s, c) {
    const group = new THREE.Group(), A = {};
    const { W, D, H } = s;
    // 높이를 바꾸면 함께 오르내리는 부품(상판·바깥 기둥·컨트롤러·액세서리)은 lift에 넣는다.
    // 높이 시뮬레이션은 모델을 다시 만들지 않고 lift.position.y만 옮긴다(updateDeskHeight).
    // 바닥 발·글라이드·안쪽 기둥은 group에 그대로 둔다.
    const lift = new THREE.Group(); lift.name = 'RONCO lift'; lift.userData.H0 = H; group.add(lift);
    const underside = H - 0.015, front = D / 2, rear = -front;
    const legX = (s.frameWidths[Math.round(W * 1000)] / 1000 - 0.052) / 2;
    const legZ = -0.038;
    const frame = std(c.frame, 0.41, 0.12), glide = std('#292c2d', 0.65);
    const plastic = std('#1d1f22', 0.45), panel = std('#121416', 0.35), steel = std('#a4a8a9', 0.29, 0.7);
    const place = (m, x, y, z, parent = lift) => { m.position.set(x, y, z); parent.add(m); return m; };
    const roundedExtrusion = (shape, height, bevel, materials) => mk(new THREE.ExtrudeGeometry(shape, {
      depth: height - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: 2, curveSegments: 8
    }), materials);
    const flat = (shape, height, bevel, mat, x, y, z) => {
      const m = roundedExtrusion(shape, height, bevel, mat);
      m.rotation.x = -Math.PI / 2;
      return place(m, x, y + bevel, z);
    };
    const ringShape = (w, d, corner, wall) => {
      const shape = rrShape(w, d, corner);
      shape.holes.push(new THREE.Path(rrShape(w - 2 * wall, d - 2 * wall, corner - wall).getPoints(8)));
      return shape;
    };

    // Rounded corners in plan, with a small edge bevel on the 15 mm board.
    const topFace = c.wood ? new THREE.MeshStandardMaterial({ map: woodTex(c.top), roughness: 0.51 }) : std(c.top, 0.55);
    const topEdge = std(c.wood ? '#624b3b' : c.top, 0.55);
    const top = flat(rrShape(W - 0.0024, D - 0.0024, 0.018), 0.015, 0.0012, [topFace, topEdge], 0, underside, 0);
    top.name = 'RONCO tabletop';
    const { position, uv } = top.geometry.attributes;
    const face = top.geometry.groups[0];
    for (let i = face.start; i < face.start + face.count; i++) uv.setXY(i, position.getX(i) / W + 0.5, position.getY(i) / D + 0.5);
    anchor(lift, A, 'top', V(-W * 0.12, H, 0.08), V(0, 1, 0.65));

    const footY = 0.011, footH = 0.024, innerTop = 0.633, shellH = 0.582;
    const shellBase = underside - 0.008 - shellH;
    place(box(legX * 2, 0.031, 0.045, frame, 0.003), 0, underside - 0.015, legZ);
    for (const k of [-1, 1]) {
      const x = k * legX;
      place(box(0.16, 0.009, 0.39, frame, 0.004), x - k * 0.035, underside - 0.004, legZ + 0.028);
      place(box(0.058, footH, 0.52, frame, 0.004), x, footY + footH / 2, legZ + 0.026, group);
      for (const z of [-0.237, 0.213]) {
        place(cyl(0.019, 0.018, 0.009, glide), x, 0.0045, legZ + 0.026 + z, group);
        place(cyl(0.007, 0.007, 0.005, steel), x, 0.010, legZ + 0.026 + z, group);
      }
      const inner = place(box(0.043, innerTop - footY - footH, 0.053, frame, 0.0025), x, (innerTop + footY + footH) / 2, legZ, group);
      inner.name = 'RONCO inner column';
      const shell = flat(ringShape(0.0508, 0.0628, 0.004, 0.0017), shellH, 0.0006, frame, x, shellBase, legZ);
      shell.name = 'RONCO outer column';
      flat(ringShape(0.0504, 0.0624, 0.004, 0.0032), 0.009, 0.0005, frame, x, shellBase - 0.003, legZ);
      place(box(0.052, 0.0085, 0.064, frame, 0.002), x, underside - 0.004, legZ);
      const screw = place(cyl(0.0026, 0.0026, 0.0014, steel, 12), x, shellBase + 0.011, legZ + 0.0318);
      screw.rotation.x = Math.PI / 2;
    }
    anchor(lift, A, 'column', V(legX, shellBase + 0.052, legZ + 0.033), V(0.3, 0, 1));

    const control = new THREE.Group();
    place(control, W / 2 - 0.13, underside - 0.017, front - 0.006);
    control.rotation.x = 0.19;
    place(box(0.126, 0.008, 0.06, plastic, 0.002), W / 2 - 0.13, underside - 0.004, front - 0.034);
    place(box(0.126, 0.025, 0.026, plastic, 0.003), 0, 0, -0.014, control);
    place(box(0.12, 0.02, 0.003, panel, 0.001), 0, 0, 0, control);
    const drawDisplay = (height) => (ctx, w, h) => {
      ctx.fillStyle = '#141618'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#21272a'; ctx.fillRect(15, 15, 116, 50);
      ctx.font = '35px monospace'; ctx.fillStyle = '#d4dcd8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(height * 100)), 73, 41);
      ['▲', '▼', '1', '2', '3', 'M'].forEach((label, i) => ctx.fillText(label, 164 + 58 * i, 41));
    };
    const controlsTex = canvasTex(512, 80, drawDisplay(H));
    controlsTex.userData.own = true;
    // 컨트롤러 화면의 높이 숫자만 다시 그린다.
    lift.userData.setDisplay = (height) => {
      drawDisplay(height)(controlsTex.image.getContext('2d'), controlsTex.image.width, controlsTex.image.height);
      controlsTex.needsUpdate = true;
    };
    place(new THREE.Mesh(new THREE.PlaneGeometry(0.116, 0.018), new THREE.MeshBasicMaterial({ map: controlsTex })), 0, 0, 0.0016, control);
    anchor(control, A, 'control', V(0, 0, 0.002), V(0, 0, 1));

    const motor = new THREE.Group(), motorX = legX - 0.034, motorZ = legZ + 0.053;
    place(motor, motorX, underside - 0.024, motorZ);
    motor.rotation.z = 0.29;
    place(box(0.045, 0.045, 0.05, plastic, 0.006), 0, 0, 0, motor);
    place(box(0.042, 0.107, 0.043, plastic, 0.008), 0, -0.065, 0, motor);
    for (const dx of [-0.013, 0, 0.013]) place(box(0.003, 0.069, 0.004, panel, 0.001), dx, -0.065, 0.021, motor);
    lift.add(tube([V(motorX - 0.018, underside - 0.034, motorZ), V(motorX - 0.054, underside - 0.058, motorZ + 0.045),
      V(motorX - 0.067, underside - 0.009, front - 0.13), V(control.position.x, underside - 0.010, front - 0.056)], 0.0026, plastic, false, 24));

    // Pivoting cup holder with open side walls and a slotted bottom.
    const cupX = -W / 2 - 0.048, cupZ = front - 0.081, cupTop = underside - 0.009, cupBase = cupTop - 0.066;
    place(box(0.103, 0.01, 0.039, plastic, 0.004), -W / 2 + 0.025, underside - 0.005, cupZ);
    place(cyl(0.015, 0.017, 0.014, plastic), -W / 2 + 0.013, underside - 0.009, cupZ);
    flat(ringShape(0.099, 0.098, 0.023, 0.006), 0.012, 0.0012, plastic, cupX, cupTop - 0.009, cupZ);
    flat(ringShape(0.093, 0.092, 0.022, 0.007), 0.009, 0.0012, plastic, cupX, cupBase, cupZ);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const rib = box(0.018, 0.058, 0.008, plastic, 0.0025);
      rib.rotation.y = -x * z * Math.PI / 4;
      place(rib, cupX + x * 0.038, cupBase + 0.034, cupZ + z * 0.039);
    }
    place(cyl(0.011, 0.011, 0.007, plastic), cupX, cupBase + 0.005, cupZ);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      lift.add(tube([V(cupX, cupBase + 0.005, cupZ), V(cupX + 0.023 * Math.cos(a - 0.4), cupBase + 0.005, cupZ + 0.023 * Math.sin(a - 0.4)),
        V(cupX + 0.043 * Math.cos(a), cupBase + 0.005, cupZ + 0.043 * Math.sin(a))], 0.0035, plastic, false, 12));
    }
    anchor(lift, A, 'cup', V(cupX, cupTop - 0.01, cupZ + 0.049), V(-0.4, 0.2, 1));

    const clipX = -0.13, clipY = underside + 0.004;
    place(box(0.154, 0.016, 0.009, plastic, 0.0035), clipX, clipY, rear - 0.003);
    lift.add(tube([V(clipX - 0.068, clipY, rear - 0.005), V(clipX - 0.056, clipY, rear - 0.025),
      V(clipX, clipY, rear - 0.032), V(clipX + 0.056, clipY, rear - 0.025), V(clipX + 0.068, clipY, rear - 0.005)], 0.004, plastic, false, 24));
    for (let i = -2; i <= 2; i++) place(box(0.005, 0.008, 0.019, plastic, 0.0015), clipX + i * 0.022, clipY, rear - 0.012);
    anchor(lift, A, 'clip', V(clipX, clipY, rear - 0.035), V(0, 0.2, -1));

    const hookX = legX - 0.072, hookZ = 0.128, hookY = underside - 0.009;
    place(box(0.042, 0.005, 0.034, frame, 0.0015), hookX, hookY, hookZ);
    lift.add(tube([V(hookX - 0.013, hookY, hookZ + 0.01), V(hookX - 0.013, hookY - 0.041, hookZ + 0.014),
      V(hookX - 0.01, hookY - 0.054, hookZ + 0.04), V(hookX, hookY - 0.037, hookZ + 0.061),
      V(hookX + 0.01, hookY - 0.054, hookZ + 0.04), V(hookX + 0.013, hookY - 0.041, hookZ + 0.014),
      V(hookX + 0.013, hookY, hookZ + 0.01)], 0.0023, steel, false, 32));
    anchor(lift, A, 'hook', V(hookX, hookY - 0.049, hookZ + 0.055), V(0.1, -0.3, 1));

    return { group, A };
  }

  function buildDesk(s, c) {
    if (s.family === 'ronco') return buildRoncoDesk(s, c);
    const g = new THREE.Group(), A = {};
    const m = {
      top: c.wood ? new THREE.MeshStandardMaterial({ map: woodTex(c.top), roughness: 0.55 }) : std(c.top, 0.55),
      frame: std(c.frame, 0.35, 0.3), dark: std('#1f2022', 0.5), rubber: std('#18191a', 0.8),
      led: new THREE.MeshBasicMaterial({ color: '#1fa497' })
    };
    const { W, D, H } = s, T = 0.025;

    if (s.type === 'cabinet') {
      // GLB를 못 불러왔을 때만 쓰는 단순 상자 모델
      const body = box(W, H, D, m.frame, 0.006); body.position.y = H / 2; g.add(body);
      anchor(g, A, 'door', V(-W * 0.25, H * 0.35, D / 2), V(0, 0, 1));
      anchor(g, A, 'frame', V(W / 2 - 0.02, H * 0.85, D / 2), V(0.7, 0, 1));
      anchor(g, A, 'handle', V(0.03, H * 0.55, D / 2), V(0, 0, 1));
      return { group: g, A };
    }

    if (s.type === 'side') {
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

    const top = box(W, T, D, m.top, 0.006); top.position.y = H - T / 2; g.add(top);
    anchor(g, A, 'top', V(-W * 0.22, H + 0.002, D * 0.12), V(0, 1, 0.35));

    if (s.type === 'motion') {
      const xs = W / 2 - 0.12;
      for (const k of [-1, 1]) {
        const x = k * xs;
        const foot = box(0.07, 0.035, D * 0.92, m.frame, 0.012); foot.position.set(x, 0.0255, 0); g.add(foot);
        for (const z of [-D * 0.42, D * 0.42]) { const lv = cyl(0.018, 0.02, 0.008, m.rubber); lv.position.set(x, 0.004, z); g.add(lv); }
        const colTop = H - T - 0.03, colH = colTop - 0.043;
        const oh = Math.min(0.46, colH * 0.62);
        const outer = box(0.078, oh, 0.052, m.frame, 0.006); outer.position.set(x, 0.043 + oh / 2, 0); g.add(outer);
        const ih = colH - oh + 0.04;
        const inner = box(0.066, ih, 0.044, m.frame, 0.005); inner.position.set(x, colTop - ih / 2, 0); g.add(inner);
        const brk = box(0.06, 0.03, D * 0.8, m.frame, 0.006); brk.position.set(x, H - T - 0.015, 0); g.add(brk);
        if (k === 1) anchor(g, A, 'column', V(x + 0.04, 0.043 + oh * 0.7, 0.02), V(1, 0, 0.7));
        if (k === -1) anchor(g, A, 'foot', V(x, 0.045, D * 0.46), V(-0.2, 0.4, 1));
      }
      const cb = box(xs * 2 - 0.07, 0.05, 0.028, m.frame, 0.006); cb.position.set(0, H - T - 0.045, -D * 0.12); g.add(cb);
      const ctl = box(0.13, 0.022, 0.06, m.dark, 0.006); ctl.position.set(W / 2 - 0.32, H - T - 0.011, D / 2 - 0.045); g.add(ctl);
      for (let i = 0; i < 3; i++) { const b = box(0.016, 0.004, 0.012, m.led); b.position.set(W / 2 - 0.355 + i * 0.03, H - T - 0.0215, D / 2 - 0.022); g.add(b); }
      anchor(g, A, 'control', V(W / 2 - 0.32, H - T - 0.028, D / 2 - 0.02), V(0, -0.4, 1));
    } else {
      const ix = W / 2 - 0.035, iz = D / 2 - 0.035, lh = H - T;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const l = box(0.03, lh, 0.03, m.frame, 0.004); l.position.set(sx * ix, lh / 2, sz * iz); g.add(l);
        const f = cyl(0.014, 0.016, 0.008, m.rubber); f.position.set(sx * ix, 0.004, sz * iz); g.add(f);
      }
      for (const sz of [-1, 1]) { const a = box(W - 0.07, 0.04, 0.018, m.frame, 0.004); a.position.set(0, lh - 0.02, sz * iz); g.add(a); }
      for (const sx of [-1, 1]) { const a = box(0.018, 0.04, D - 0.07, m.frame, 0.004); a.position.set(sx * ix, lh - 0.02, 0); g.add(a); }
      anchor(g, A, 'leg', V(ix + 0.016, lh * 0.5, iz), V(1, 0, 0.8));
      anchor(g, A, 'foot', V(-ix, 0.02, iz + 0.018), V(-0.2, 0.4, 1));
      // 상판 모서리 · 앞 엣지 · 상판 오른쪽 뒤 · 옆 프레임
      anchor(g, A, 'corner', V(W / 2 - 0.012, H, D / 2 - 0.012), V(0.6, 0.6, 1));
      anchor(g, A, 'edge', V(W * 0.12, H - T / 2, D / 2), V(0, 0, 1));
      anchor(g, A, 'top2', V(W * 0.28, H + 0.002, -D * 0.22), V(0, 1, 0.2));
      anchor(g, A, 'frame', V(-ix, lh * 0.88, iz + 0.016), V(0, 0, 1));
      if (s.tray) {
        const tr = box(W * 0.55, 0.012, 0.12, m.frame, 0.004); tr.position.set(0, lh - 0.12, -iz + 0.07); g.add(tr);
        const lipb = box(W * 0.55, 0.06, 0.008, m.frame, 0.003); lipb.position.set(0, lh - 0.093, -iz + 0.13); g.add(lipb);
        for (const sx of [-1, 1]) g.add(rod(V(sx * W * 0.26, lh - 0.12, -iz + 0.02), V(sx * W * 0.26, lh, -iz + 0.02), 0.005, m.frame));
        anchor(g, A, 'tray', V(W * 0.12, lh - 0.06, -iz + 0.14), V(0, -0.5, 1));
      }
    }
    return { group: g, A };
  }

  return { buildDesk };
};
