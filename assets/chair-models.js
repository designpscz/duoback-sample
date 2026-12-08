/* Photo-referenced construction. Units are metres; these are not manufacturing CAD.
 * Sources and per-product observations: assets/model-references.json.
 * A classic-script factory keeps the studio usable when opened directly from disk.
 */
window.createChairBuilders = function ({ THREE, V, box, cyl, rod, tube, anchor, std, fab, meshMat }) {
  const buildQ1 = window.createQ1Builder({ THREE, V, box, cyl, rod, anchor, std, fab });
  function cushion(w, h, d, mat, vertical = false) {
    const geo = new THREE.SphereGeometry(1, 64, 36), pos = geo.attributes.position;
    const power = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
    for (let i = 0; i < pos.count; i++) {
      const x = power(pos.getX(i), 0.48), y = power(pos.getY(i), 0.48), z = power(pos.getZ(i), 0.48);
      // Broad, upholstered surfaces, with a rounded waterfall edge and narrowed rear.
      if (vertical) pos.setXYZ(i, x * w / 2 * (0.94 + 0.06 * Math.cos(y * Math.PI)), y * h / 2, z * d / 2 + 0.018 * x * x);
      else pos.setXYZ(i, x * w / 2 * (0.96 + 0.04 * z), y * h / 2 - (y > 0 ? 0.008 * (1 - x * x) * (1 - z * z) : 0), z * d / 2);
    }
    geo.computeVertexNormals(); const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
  }

  // The mesh and the moulded rim share one surface and one outline. Rounded
  // corners are part of the surface, so no rectangular mesh pokes past the rim.
  function panel(w, h, material, frame, profile = {}, rim = 0.018) {
    const group = new THREE.Group(), N = 48, M = 44, corner = Math.min(0.047, h * 0.22);
    const surface = (u, v) => {
      const y = v * h;
      const width = THREE.MathUtils.lerp(profile.bottom || 0.9, profile.top || 1, v)
        - (profile.waist || 0) * Math.exp(-Math.pow((v - 0.3) / 0.22, 2));
      const edge = Math.min(y, h - y), q = Math.max(0, corner - edge);
      const inset = corner - Math.sqrt(Math.max(0, corner * corner - q * q));
      const x = u * (w * width / 2 - inset);
      const z = (profile.cup || 0.045) * u * u
        + (profile.lumbar || 0) * Math.exp(-Math.pow((v - 0.22) / 0.23, 2))
        - (profile.sweep || 0.015) * v * v;
      return V(x, y, z);
    };
    const verts = [], uv = [], ids = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const v = surface(i / N * 2 - 1, j / M); verts.push(v.x, v.y, v.z); uv.push(i / N, j / M);
      if (i < N && j < M) { const a = j * (N + 1) + i; ids.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ids); geo.computeVertexNormals();
    if (material.alphaMap) material.alphaMap.repeat.set(w / 0.0036, h / 0.0036);
    const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; group.add(mesh);
    const edge = [];
    for (let i = 0; i <= N; i++) edge.push(surface(-1 + 2 * i / N, 0));
    for (let j = 1; j <= M; j++) edge.push(surface(1, j / M));
    for (let i = N - 1; i >= 0; i--) edge.push(surface(-1 + 2 * i / N, 1));
    for (let j = M - 1; j > 0; j--) edge.push(surface(-1, j / M));
    const rimMesh = tube(edge, rim, frame, true, 240); rimMesh.scale.z = 0.9; group.add(rimMesh);
    return group;
  }

  function materials(c) {
    return {
      frame: std(c.frame, 0.5), base: std(c.base || c.frame, 0.46), alu: std('#c8cbce', 0.23, 0.88),
      arm: std(c.arm || c.frame, 0.5), armpad: std(c.armpad || '#252628', 0.8),
      seat: fab(c.seat), back: fab(c.back), head: fab(c.head || c.back), lumbar: fab(c.lumbar || c.back),
      dark: std('#222326', 0.6), chrome: std('#d0d2d4', 0.21, 0.95), rubber: std('#191a1c', 0.9)
    };
  }

  function base(g, A, s, m) {
    const sh = s.seatH, sw = s.seatW, sd = s.seatD;
    if (s.base === 'sled') {
      // D-043W: continuous cantilever runners, not four independent legs.
      for (const k of [-1, 1]) {
        const x = k * (sw / 2 - 0.025);
        const runner = tube([V(x, sh - 0.07, -0.12), V(x, sh - 0.12, 0.17), V(x, 0.09, 0.25), V(x, 0.018, 0.18), V(x, 0.018, -0.23), V(x, 0.07, -0.26), V(x, sh - 0.09, -0.18)], 0.012, m.chrome, false, 90);
        // The long floor section is flat; the spline must not sag below it.
        const positions = runner.geometry.attributes.position;
        for (let i=0;i<positions.count;i++) positions.setY(i,Math.max(0.008,positions.getY(i)));
        runner.geometry.computeVertexNormals(); g.add(runner);
        for (const z of [-0.18, 0.15]) { const foot = box(0.03, 0.012, 0.055, m.rubber, 0.005); foot.position.set(x, 0.009, z); g.add(foot); }
      }
      g.add(rod(V(-sw / 2 + 0.025, 0.03, -0.22), V(sw / 2 - 0.025, 0.03, -0.22), 0.011, m.chrome));
      anchor(g, A, 'base', V(sw / 2 - 0.02, 0.035, 0.1), V(1, 1, 0)); return;
    }
    const bm = s.metalBase ? m.alu : m.base, radius = s.baseRadius || 0.305;
    const hub = cyl(0.047, 0.059, 0.082, bm); hub.position.y = 0.13; g.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5, dir = V(Math.sin(a), 0, Math.cos(a)), tan = V(Math.cos(a), 0, -Math.sin(a));
      // Tapered cast spokes: wide at the hub, narrow at the caster.
      const points = [V(-0.036, 0.149, 0.035), V(0.036, 0.149, 0.035), V(-0.02, 0.091, radius), V(0.02, 0.091, radius), V(-0.032, 0.111, 0.035), V(0.032, 0.111, 0.035), V(-0.018, 0.064, radius), V(0.018, 0.064, radius)];
      const geo = new THREE.BufferGeometry().setFromPoints(points); geo.setIndex([0,2,1,1,2,3,4,5,6,5,7,6,0,4,2,4,6,2,1,3,5,3,7,5,2,6,3,3,6,7,0,1,4,1,5,4]); geo.computeVertexNormals();
      const leg = new THREE.Mesh(geo, bm); leg.rotation.y = a; leg.castShadow = true; g.add(leg);
      const tip = dir.clone().multiplyScalar(radius);
      const fork = box(0.035, 0.046, 0.052, m.dark, 0.012); fork.position.copy(tip).setY(0.057); fork.rotation.y = a; g.add(fork);
      for (const k of [-1, 1]) {
        const wheel = cyl(0.029, 0.029, 0.017, m.rubber, 32); wheel.quaternion.setFromUnitVectors(V(0,1,0), tan); wheel.position.copy(tip).addScaledVector(tan, k * 0.013).setY(0.029); g.add(wheel);
        if (s.metalBase) { const cap = cyl(0.018, 0.018, 0.001, m.alu); cap.quaternion.copy(wheel.quaternion); cap.position.copy(wheel.position).addScaledVector(tan, k * 0.009); g.add(cap); }
      }
      if (i === 1) anchor(g, A, 'caster', tip.clone().setY(0.05), dir.clone().setY(0.4));
      if (i === 0) anchor(g, A, 'base', dir.clone().multiplyScalar(0.19).setY(0.13), V(0,1,1));
    }
    const outer = cyl(0.034, 0.038, 0.115, m.dark); outer.position.y = 0.226; g.add(outer);
    const gasH = sh - 0.09 - 0.283; const gas = cyl(0.019, 0.019, gasH, m.chrome); gas.position.y = 0.283 + gasH / 2; g.add(gas);
    const mech = box(0.23, 0.055, 0.26, m.dark, 0.018); mech.position.set(0, sh - 0.09, -0.025); g.add(mech);
    g.add(rod(V(0.08, sh - 0.085, 0), V(0.25, sh - 0.11, 0.08), 0.006, m.dark));
    const lever = box(0.07, 0.017, 0.034, m.dark, 0.008); lever.position.set(0.25, sh - 0.11, 0.08); lever.rotation.z = -0.2; g.add(lever);
    const knob = cyl(0.03, 0.027, 0.045, m.dark); knob.position.set(0, sh - 0.13, 0.1); g.add(knob);
    anchor(g, A, 'mech', V(0.26, sh - 0.1, 0.08), V(1,0,1));
  }

  function dualBack(parent, bt, m) {
    for (const k of [-1, 1]) {
      const shell = cushion(bt.pw + 0.008, bt.ph + 0.008, 0.035, m.frame, true); shell.position.set(k * (bt.pw / 2 + 0.012), bt.ph / 2 + 0.03, -0.025); shell.rotation.set(0, -k * 0.18, -k * 0.065); parent.add(shell);
      const pad = cushion(bt.pw, bt.ph, 0.062, m.back, true); pad.position.copy(shell.position); pad.position.z += 0.028; pad.rotation.copy(shell.rotation); parent.add(pad);
      const joint = cyl(0.025, 0.025, 0.05, m.dark); joint.rotation.x = Math.PI / 2; joint.position.set(k * (bt.pw / 2 + 0.012), bt.ph * 0.52, -0.065); parent.add(joint);
    }
    parent.add(rod(V(-0.135, bt.ph * 0.52, -0.085), V(0.135, bt.ph * 0.52, -0.085), 0.014, m.frame));
    const stem = box(0.055, bt.ph * 0.7, 0.032, m.frame, 0.01); stem.position.set(0, bt.ph * 0.35, -0.085); parent.add(stem);
  }

  function buildChair(s, c) {
    if (s.family === 'q' && s.seatType !== 'mesh') return buildQ1(s, c);
    if (s.floor) return buildFloorChair(s, c);
    const g = new THREE.Group(), A = {}, m = materials(c), sh = s.seatH, sw = s.seatW, sd = s.seatD;
    base(g, A, s, m);
    if (s.seatType === 'mesh') {
      const seat = panel(sw, sd, meshMat(c.seat), m.frame, { bottom: 0.88, top: 1, cup: 0.018, lumbar: 0, sweep: 0 }, 0.022);
      seat.rotation.x = -Math.PI / 2; seat.position.set(0, sh - 0.016, sd / 2); g.add(seat);
      for (const k of [-1,1]) g.add(tube([V(k * sw * 0.43, sh - 0.028, sd * 0.38), V(k * sw * 0.47, sh - 0.05, 0), V(k * sw * 0.42, sh - 0.04, -sd * 0.4)], 0.015, m.frame));
    } else {
      const shell = cushion(sw + 0.005, 0.04, sd, m.frame); shell.position.set(0, sh - 0.061, 0); g.add(shell);
      const seat = cushion(sw, 0.072, sd, m.seat); seat.position.set(0, sh - 0.031, 0.008); g.add(seat);
    }
    anchor(g, A, 'seat', V(0.1, sh + 0.006, 0.1), V(0,1,0.4));
    anchor(g, A, 'seatfront', V(-0.12, sh - 0.03, sd / 2 + 0.008), V(-0.2,0,1));
    const bt = s.back, by = sh + (s.backOffset || 0.015), bz = -sd / 2 + 0.025;
    const back = new THREE.Group(); back.position.set(0, by, bz); back.rotation.x = -(s.recline || 0.105); g.add(back);
    let H;
    if (bt.type === 'dual') {
      H = bt.ph + 0.045; dualBack(back, bt, m);
      anchor(back, A, 'dualback', V(0.13, bt.ph * 0.66, 0.065), V(0.3,0,1));
      anchor(back, A, 'cover', V(-0.13, bt.ph * 0.36, 0.065), V(-0.3,0,1));
    } else if (bt.type === 'ergo') {
      // D300 has two independent lower mesh wings beneath the upper back.
      H = 0.635;
      const upper = panel(0.445, 0.355, meshMat(c.back), m.frame, {bottom:0.91,top:1,cup:0.045,sweep:0.025}, 0.019); upper.position.y = 0.28; back.add(upper);
      for (const k of [-1,1]) {
        const wing = panel(0.188, 0.235, meshMat(c.back), m.frame, {bottom:0.9,top:0.95,cup:0.022,lumbar:0.025}, 0.015); wing.position.set(k * 0.107, 0.022, 0.035); wing.rotation.y = -k * 0.15; back.add(wing);
        back.add(tube([V(k*0.12,0.02,-0.045),V(k*0.18,0.24,-0.07),V(k*0.14,0.38,-0.07),V(k*0.09,0.52,-0.035)],0.016,m.frame));
      }
      back.add(tube([V(0,0,-0.08),V(0,0.19,-0.11),V(0,0.34,-0.095),V(0,0.56,-0.05)],0.023,m.frame));
      anchor(back,A,'lumbar',V(0.12,0.16,0.085),V(0.3,0,1)); anchor(back,A,'back',V(-0.1,0.47,0.03),V(0,0,1));
    } else {
      H = bt.h;
      const isBravo = s.family === 'bravo', isTone = s.family === 'tone';
      const edgeMaterial = isBravo ? m.frame : std(c.back, 0.7);
      back.add(panel(bt.w, H, meshMat(c.back, !isBravo), edgeMaterial, {
        bottom: isBravo ? 0.78 : (isTone ? 1 : 0.88), top: isTone ? 0.82 : 1,
        waist: isBravo ? 0 : 0.07, cup: bt.bend || 0.045, lumbar: isBravo ? 0.02 : 0.035, sweep: 0.025
      }, isBravo ? 0.018 : 0.012));
      if (isBravo) {
        for (const k of [-1,1]) back.add(tube([V(k*0.13,0.025,-0.045),V(k*0.15,H*0.35,-0.065),V(k*0.14,H*0.72,-0.06),V(k*0.14,H-0.018,-0.02)],0.014,m.frame));
      } else if (isTone) {
        const ring = [];
        for (let i=0;i<72;i++) { const a=i/72*Math.PI*2; ring.push(V(Math.cos(a)*0.2,0.15+Math.sin(a)*0.115,-0.04)); }
        back.add(tube(ring,0.021,m.frame,true,110));
        const lumbar=cushion(0.2,0.073,0.032,m.lumbar,true); lumbar.position.set(0,0.15,-0.025); back.add(lumbar);
      } else {
        // Q-series rear Y support follows the lower S-curve of the upholstered mesh.
        for (const k of [-1,1]) back.add(tube([V(0,0.01,-0.055),V(k*0.1,H*0.2,-0.075),V(k*0.17,H*0.43,-0.03)],0.015,m.frame));
      }
      if (bt.lumbar && !isTone) {
        const lp = cushion(bt.w * (isBravo ? 0.59 : 0.5), isBravo ? 0.125 : 0.07, 0.04, m.lumbar, true); lp.position.set(0,H*0.27,isBravo ? 0.018 : -0.035); back.add(lp);
      }
      anchor(back,A,'back',V(-bt.w*0.22,H*0.65,0.03),V(-0.1,0,1));
      if (bt.lumbar) anchor(back,A,'lumbar',V(0.09,H*0.27,0.065),V(0.2,0,1));
    }
    g.add(tube([V(0,sh-0.08,-0.07),V(0,sh-0.09,-sd/2),V(0,by+0.04,bz-0.07),V(0,by+0.2,bz-0.085)],0.022,m.frame,false,60));
    if (s.headrest) {
      const ht = s.headH || (s.headrest === 'mesh' ? 0.17 : 0.115), hw = s.headW || 0.265, gap = s.headGap || 0.045;
      const post = box(0.035, 0.16, 0.024, m.frame, 0.006); post.position.set(0,H+gap-0.025,-0.035); back.add(post);
      if (s.headrest === 'mesh') {
        const head = panel(hw,ht,meshMat(c.head||c.back),m.frame,{bottom:1,top:0.94,cup:0.027,sweep:0},0.014); head.position.set(0,H+gap,0.015); head.rotation.x=0.12; back.add(head);
      } else {
        const shell=cushion(hw+0.005,ht+0.005,0.052,m.frame,true); shell.position.set(0,H+gap+ht/2,-0.012); shell.rotation.x=0.12; back.add(shell);
        const head=cushion(hw,ht,0.075,m.head,true); head.position.copy(shell.position); head.position.z+=0.025; head.rotation.copy(shell.rotation); back.add(head);
      }
      anchor(back,A,'headrest',V(0.075,H+gap+ht*0.6,0.07),V(0.2,0.2,1));
    }
    if (s.arms) {
      const isQ = s.family === 'q', isTone = s.family === 'tone';
      for (const k of [-1,1]) {
        const x=k*(sw/2+0.045), ay=sh+(isTone?0.195:0.22), rear=isQ ? -0.13 : -0.045;
        g.add(tube([V(k*sw*0.32,sh-0.085,rear),V(x*0.96,sh-0.08,rear),V(x,sh-0.035,rear),V(x,ay-0.014,rear+0.035)],isQ?0.021:0.023,m.arm,false,64));
        const arm = cushion(isTone?0.083:0.078,0.027,isTone?0.21:0.25,m.armpad); arm.position.set(x,ay,isTone?0.025:0.005); g.add(arm);
        if (!isQ&&!isTone) { const sleeve=box(0.031,0.13,0.045,m.dark,0.008); sleeve.position.set(x,ay-0.09,rear-0.04);g.add(sleeve); const button=box(0.012,0.026,0.024,m.dark,0.004);button.position.set(x+k*0.021,ay-0.045,rear-0.04);g.add(button); }
        if(k===1) anchor(g,A,'arm',V(x,ay+0.018,0.06),V(0.5,1,0.3));
      }
    }
    g.userData.productFamily=s.family; return {group:g,A};
  }

  function buildFloorChair(s,c) {
    const g=new THREE.Group(),A={},m=materials(c);
    const shell=cushion(0.46,0.035,0.49,m.frame);shell.position.set(0,0.027,0.035);g.add(shell);
    const seat=cushion(0.45,0.06,0.47,m.seat);seat.position.set(0,0.065,0.045);g.add(seat);
    const back=new THREE.Group();back.position.set(0,0.1,-0.17);back.rotation.x=-0.18;g.add(back);
    dualBack(back,{pw:0.185,ph:0.34},m);
    for(const k of [-1,1])g.add(tube([V(k*0.19,0.035,0.17),V(k*0.2,0.035,-0.17),V(k*0.2,0.1,-0.21),V(k*0.18,0.28,-0.235)],0.014,m.frame));
    const hinge=cyl(0.026,0.026,0.05,m.frame);hinge.rotation.z=Math.PI/2;hinge.position.set(0.2,0.1,-0.18);g.add(hinge);
    anchor(back,A,'back',V(0.13,0.24,0.06),V(0.2,0.1,1));anchor(g,A,'hinge',V(0.22,0.1,-0.18),V(1,0.3,0));anchor(g,A,'seat',V(-0.1,0.1,0.15),V(0,1,0.3));
    // 좌우 등판(서포터), 등판 각도, 철제 프레임, 앞쪽 손잡이 구멍
    anchor(back,A,'support',V(-0.13,0.12,0.06),V(-0.3,0,1));anchor(back,A,'angle',V(0,0.36,0.03),V(0,1,0.25));
    anchor(g,A,'frame',V(0.195,0.035,0.12),V(1,0.4,0.4));anchor(g,A,'handle',V(0,0.03,0.28),V(0,0.3,1));
    return {group:g,A};
  }
  return {buildChair};
};
