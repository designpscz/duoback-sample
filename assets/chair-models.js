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
    if (s.family === 'classic') return buildD2500(s, c);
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

  let d2500Weave;
  function d2500Fabric(material, across, along) {
    if (!d2500Weave) {
      const size = 128, pixels = new Uint8Array(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const warpOnTop = ((x >> 2) + (y >> 2)) % 2 === 0;
          const thread = warpOnTop ? x % 4 : y % 4;
          const shade = [207, 231, 247, 226][thread] + (x * 13 + y * 7) % 7;
          const i = (y * size + x) * 4;
          pixels[i] = pixels[i + 1] = pixels[i + 2] = shade;
          pixels[i + 3] = 255;
        }
      }
      d2500Weave = new THREE.DataTexture(pixels, size, size);
      d2500Weave.wrapS = d2500Weave.wrapT = THREE.RepeatWrapping;
      d2500Weave.colorSpace = THREE.SRGBColorSpace;
      d2500Weave.magFilter = THREE.LinearFilter;
      d2500Weave.minFilter = THREE.LinearMipmapLinearFilter;
      d2500Weave.generateMipmaps = true;
      d2500Weave.anisotropy = 8;
    }
    const texture = d2500Weave.clone();
    texture.repeat.set(across, along);
    texture.userData.own = true;
    texture.needsUpdate = true;
    material.map = material.bumpMap = texture;
    material.bumpScale = 0.00038;
    material.roughness = 0.89;
    material.needsUpdate = true;
  }

  function buildD2500(s, c) {
    const group = new THREE.Group(), A = {}, m = materials(c);
    group.name = 'D2500G-DAS';
    const seatY = s.seatH;
    const rearShell = std('#333439', 0.61);
    const bracketFinish = std('#363739', 0.57, 0.12);
    const mountFinish = std('#252629', 0.69);
    const edgeFinish = std('#434548', 0.53);
    const stitching = std('#25262a', 0.94);
    const leather = std(c.head || c.back, 0.62);
    const backY = seatY + 0.050;
    const backZ = -s.seatD / 2 + 0.055;
    const adjusterZ = -0.048;
    const back = new THREE.Group();
    back.name = 'D2500 dual back and adjuster';
    back.position.set(0, backY, backZ);
    group.add(back);

    function add(parent, object, name, x = 0, y = 0, z = 0) {
      object.name = name;
      object.position.set(x, y, z);
      if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; }
      parent.add(object);
      return object;
    }

    // The photographed shells and upholstery share a perimeter. Model each
    // face with the same outline so there is no gap around the curved edge.
    function mould(parent, outline, center, depth, material, name, reverse = false) {
      const positions = [], uv = [], indices = [], rings = 32, count = outline.length;
      const bounds = new THREE.Box2().setFromPoints(outline), span = bounds.getSize(new THREE.Vector2());
      function vertex(x, y, radius) {
        positions.push(x, y, depth(x, y, radius));
        uv.push((x - bounds.min.x) / span.x, (y - bounds.min.y) / span.y);
      }
      function triangle(a, b, c) { indices.push(a, reverse ? c : b, reverse ? b : c); }
      for (let j = 0; j < rings; j++) {
        // Cosine spacing gives the rounded outer edge more vertices.
        const radius = Math.cos(j / rings * Math.PI / 2);
        for (let i = 0; i < count; i++) {
          const p = outline[i];
          vertex(THREE.MathUtils.lerp(center.x, p.x, radius), THREE.MathUtils.lerp(center.y, p.y, radius), radius);
          if (j + 1 === rings) continue;
          const a = j * count + i, b = j * count + (i + 1) % count;
          triangle(a, b, a + count);
          triangle(b, b + count, a + count);
        }
      }
      vertex(center.x, center.y, 0);
      const last = (rings - 1) * count;
      for (let i = 0; i < count; i++) triangle(last + i, last + (i + 1) % count, rings * count);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return add(parent, new THREE.Mesh(geo, material), name);
    }

    function perimeter(shape, count = 112) {
      const points = shape.getSpacedPoints(count).slice(0, -1);
      return THREE.ShapeUtils.isClockWise(points) ? points.reverse() : points;
    }
    function extrude(shape, thickness, bevel, material) {
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: thickness, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20
      });
      geometry.translate(0, 0, -thickness / 2);
      return new THREE.Mesh(geometry, material);
    }
    function slab(shape, thickness, bevel, material) {
      const part = extrude(shape, thickness, bevel, material);
      part.rotation.x = -Math.PI / 2;
      return part;
    }

    // Smooth rectangular sections along a bent centre line, used for the
    // flattened uprights visible in the side and rear photographs.
    function support(curve, width, depth, material, acrossBinormal = false) {
      const lengthSteps = 44, sides = 20, frames = curve.computeFrenetFrames(lengthSteps, false);
      const positions = [], indices = [];
      for (let j = 0; j <= lengthSteps; j++) {
        const t = j / lengthSteps, p = curve.getPointAt(t);
        const right = acrossBinormal ? frames.binormals[j] : frames.normals[j];
        const normal = right.clone().cross(frames.tangents[j]);
        for (let i = 0; i < sides; i++) {
          const angle = 2 * Math.PI * i / sides;
          const squircle = (v) => Math.sign(v) * Math.abs(v) ** 0.48;
          const q = p.clone().addScaledVector(right, width(t) * squircle(Math.cos(angle)) / 2)
            .addScaledVector(normal, depth(t) * squircle(Math.sin(angle)) / 2);
          positions.push(q.x, q.y, q.z);
          if (j < lengthSteps) {
            const a = j * sides + i, b = j * sides + (i + 1) % sides;
            indices.push(a, a + sides, b, b, a + sides, b + sides);
          }
        }
      }
      const end = lengthSteps * sides;
      for (let i = 1; i < sides - 1; i++) indices.push(0, i, i + 1, end, end + i + 1, end + i);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return new THREE.Mesh(geometry, material);
    }

    const pad = new THREE.Shape();
    pad.moveTo(0.018, 0.047);
    pad.bezierCurveTo(0.011, 0.078, 0.010, 0.256, 0.020, 0.322);
    pad.bezierCurveTo(0.025, 0.356, 0.045, 0.383, 0.078, 0.382);
    pad.bezierCurveTo(0.133, 0.383, 0.158, 0.365, 0.172, 0.312);
    pad.bezierCurveTo(0.188, 0.263, 0.205, 0.158, 0.202, 0.104);
    pad.bezierCurveTo(0.198, 0.038, 0.172, 0.006, 0.114, 0.001);
    pad.bezierCurveTo(0.058, -0.006, 0.027, -0.003, 0.018, 0.047);
    const padOutline = perimeter(pad);
    const padWidth = s.back.pw / 0.205, padHeight = s.back.ph / 0.385;
    function padEdge(x, y) {
      const v = y / s.back.ph;
      return 0.048 * Math.exp(-((v - 0.36) ** 2) / 0.054) - 0.029 * v - 0.018 * (1 - v) ** 6
        + 0.10 * (Math.abs(x) - 0.104);
    }
    function padFront(x, y, r) { return padEdge(x, y) + 0.029 * Math.sqrt(1 - r * r); }
    function padRear(x, y, r) {
      const offset = (y / s.back.ph - 0.39) / 0.24;
      const lumbarShell = 0.016 * Math.exp(-(offset ** 2));
      return padEdge(x, y) - (0.019 + lumbarShell) * Math.sqrt(1 - r * r);
    }
    // Find the mould's radius at a point between the centre and its perimeter.
    // This lets the hidden front of each mount follow the actual shell curve.
    function radiusAt(x, y, center, outline) {
      const dx = x - center.x, dy = y - center.y;
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length];
        const ex = b.x - a.x, ey = b.y - a.y;
        const area = (a.x - center.x) * ey - (a.y - center.y) * ex;
        if (area <= 0) continue;
        const radius = (dx * ey - dy * ex) / area;
        const along = ((a.x - center.x) * dy - (a.y - center.y) * dx) / area;
        if (along >= -1e-6 && along <= radius + 1e-6) return Math.min(1, radius);
      }
      return 0;
    }
    d2500Fabric(m.back, 4.5, 8.2);
    for (const side of [-1, 1]) {
      const outline = padOutline.map(p => new THREE.Vector2(side * p.x * padWidth, p.y * padHeight));
      if (side < 0) outline.reverse();
      const center = new THREE.Vector2(side * 0.103 * padWidth, 0.176 * padHeight);
      // Each half slides sideways along the adjustment plate (see rig in products.js).
      const half = add(back, new THREE.Group(), `D2500 back half ${side < 0 ? 'x-' : 'x+'}`);
      mould(half, outline, center, padFront, m.back, 'D2500 convex textile back pad');
      mould(half, outline, center, padRear, rearShell, 'D2500 contoured rear shell', true);
      const seam = outline.map(p => {
        const q = center.clone().lerp(p, 0.986);
        return V(q.x, q.y, padRear(q.x, q.y, 0.986) - 0.0005);
      });
      const stitch = add(half, tube(seam, 0.0012, stitching, true, 160), 'D2500 back upholstery welt');
      stitch.castShadow = false;
      const mount = box(0.046, 0.112, 0.023, mountFinish, 0.005);
      const position = mount.geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const x = side * 0.137 + position.getX(i), y = 0.138 + position.getY(i);
        const front = padRear(x, y, radiusAt(x, y, center, outline)) + 0.003;
        const t = position.getZ(i) / 0.023 + 0.5;
        position.setXYZ(i, x, y, THREE.MathUtils.lerp(adjusterZ + 0.001, front, t));
      }
      mount.geometry.computeVertexNormals();
      add(half, mount, 'D2500 curved shell mount');
    }

    const spinePath = [V(0, seatY - 0.105, -0.076), V(0, seatY - 0.115, backZ - 0.021),
      V(0, seatY - 0.084, backZ - 0.074), V(0, backY + 0.095, backZ + adjusterZ - 0.003),
      V(0, backY + 0.155, backZ + adjusterZ - 0.001), V(0, backY + 0.234, backZ - 0.061)];
    const spineCurve = new THREE.CatmullRomCurve3(spinePath, false, 'centripetal');
    add(group, support(spineCurve, () => 0.046, () => 0.022, bracketFinish), 'D2500 bent rear load support');
    const plate = new THREE.Shape();
    plate.moveTo(-0.168, 0.117);
    plate.quadraticCurveTo(-0.189, 0.120, -0.187, 0.151);
    plate.quadraticCurveTo(-0.190, 0.181, -0.168, 0.181);
    plate.bezierCurveTo(-0.100, 0.179, -0.036, 0.195, 0, 0.190);
    plate.bezierCurveTo(0.042, 0.194, 0.106, 0.179, 0.168, 0.181);
    plate.quadraticCurveTo(0.191, 0.182, 0.187, 0.151);
    plate.quadraticCurveTo(0.188, 0.120, 0.162, 0.117);
    plate.bezierCurveTo(0.080, 0.108, 0.041, 0.126, 0.034, 0.094);
    plate.bezierCurveTo(0.028, 0.062, -0.028, 0.062, -0.034, 0.094);
    plate.bezierCurveTo(-0.044, 0.126, -0.086, 0.110, -0.168, 0.117);
    add(back, extrude(plate, 0.013, 0.003, bracketFinish), 'D2500 rear adjustment plate', 0, 0, adjusterZ);
    for (const [x, y, radius] of [[-0.148, 0.149, 0.023], [0, 0.112, 0.028], [0.148, 0.149, 0.023]]) {
      const collar = add(back, cyl(radius + 0.003, radius + 0.003, 0.005, edgeFinish, 48), 'D2500 adjustment knob collar', x, y, adjusterZ - 0.010);
      collar.rotation.x = Math.PI / 2;
      const knob = add(back, cyl(radius * 0.94, radius * 0.81, 0.013, m.dark, 48), 'D2500 rear adjustment knob', x, y, adjusterZ - 0.017);
      knob.rotation.x = -Math.PI / 2;
    }

    const headY = backY + s.back.ph + s.headGap + s.headH / 2;
    const headZ = backZ - 0.049;
    const head = new THREE.Group();
    head.name = 'D2500 flexible head cushion';
    head.position.set(0, headY, headZ);
    group.add(head);
    const headShape = new THREE.Shape();
    const hw = s.headW / 2, hh = s.headH / 2;
    headShape.moveTo(0, hh);
    headShape.bezierCurveTo(hw * 0.35, hh, hw * 0.60, hh, hw * 0.73, hh * 0.91);
    headShape.bezierCurveTo(hw * 0.91, hh * 0.80, hw, hh * 0.19, hw, -hh * 0.32);
    headShape.bezierCurveTo(hw, -hh * 0.73, hw * 0.89, -hh * 0.85, hw * 0.61, -hh * 0.93);
    headShape.bezierCurveTo(hw * 0.43, -hh * 0.98, hw * 0.20, -hh, 0, -hh);
    headShape.bezierCurveTo(-hw * 0.20, -hh, -hw * 0.43, -hh * 0.98, -hw * 0.61, -hh * 0.93);
    headShape.bezierCurveTo(-hw * 0.89, -hh * 0.85, -hw, -hh * 0.73, -hw, -hh * 0.32);
    headShape.bezierCurveTo(-hw, hh * 0.19, -hw * 0.91, hh * 0.80, -hw * 0.73, hh * 0.91);
    headShape.bezierCurveTo(-hw * 0.60, hh, -hw * 0.35, hh, 0, hh);
    const headOutline = perimeter(headShape, 144), origin = new THREE.Vector2();

    function headEdge(x, y) {
      const height = y / hh, across = x / hw;
      return 0.021 - 0.021 * height * height - 0.016 * height + 0.006 * across * across;
    }
    function headContactDepth(x, y, radius) {
      const across = x / hw;
      const roll = (1 - radius ** 3) ** 0.425;
      // Bow the contact face across its full width and roll it into the sewn ends.
      const padding = 0.033 + 0.020 * across * across;
      return headEdge(x, y) + padding * roll;
    }
    function headRearDepth(x, y, radius) {
      const upper = Math.max(0, y / hh);
      return headEdge(x, y) - (0.025 + 0.010 * upper) * (1 - radius * radius) ** 0.425;
    }
    const headFront = mould(head, headOutline, origin, headContactDepth, leather, 'D2500 leather headrest face');
    const headBack = mould(head, headOutline, origin, headRearDepth, leather, 'D2500 headrest back upholstery', true);
    const coverOutline = headOutline.map(point => new THREE.Vector2(point.x * 0.90, point.y * 0.83));
    mould(head, coverOutline, origin, (x, y, radius) => {
      const shellDepth = headRearDepth(x, y, radiusAt(x, y, origin, headOutline));
      return shellDepth - 0.003 * Math.sqrt(1 - radius ** 12) - 0.0005;
    }, rearShell, 'D2500 headrest back shell', true);

    function seamX(y) {
      const height = y / hh;
      const upper = Math.max(0, height), lower = Math.min(0, height);
      // The side panel reaches the upper roll and ends above the padded lower lip.
      return hw * (0.87 - 0.105 * height - 0.115 * upper * upper + 0.11 * lower * lower);
    }
    for (const surface of [headFront, headBack]) {
      const position = surface.geometry.attributes.position;
      const colors = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        const distanceFromSeam = Math.abs(position.getX(i)) - seamX(position.getY(i));
        const sidePanel = THREE.MathUtils.smoothstep(distanceFromSeam, -0.002, 0.004);
        colors.fill(1 - 0.09 * sidePanel, i * 3, i * 3 + 3);
      }
      surface.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    leather.vertexColors = true;

    // Join the actual triangle intersections. A polar sort cuts across the
    // recessed side of a crescent and can place stitches off the surface.
    function endPanelContour(side, inset = 0) {
      const crossings = new Map(), a = V(), b = V();
      function crossing(point) {
        const key = `${point.y.toFixed(6)},${point.z.toFixed(6)}`;
        if (!crossings.has(key)) crossings.set(key, { point, neighbours: new Set() });
        return crossings.get(key);
      }
      for (const surface of [headFront, headBack]) {
        const { position } = surface.geometry.attributes;
        const index = surface.geometry.index.array;
        for (let i = 0; i < index.length; i += 3) {
          const hit = [];
          for (let edge = 0; edge < 3; edge++) {
            a.fromBufferAttribute(position, index[i + edge]);
            b.fromBufferAttribute(position, index[i + (edge + 1) % 3]);
            const start = side * a.x - seamX(a.y) + inset;
            const end = side * b.x - seamX(b.y) + inset;
            if ((start < 0) === (end < 0)) continue;
            hit.push(crossing(a.clone().lerp(b, start / (start - end))));
          }
          if (hit.length === 2 && hit[0] !== hit[1]) {
            hit[0].neighbours.add(hit[1]);
            hit[1].neighbours.add(hit[0]);
          }
        }
      }
      const start = crossings.values().next().value, points = [], visited = new Set();
      let previous, current = start;
      while (current && !visited.has(current)) {
        visited.add(current);
        points.push(current.point);
        const next = [...current.neighbours].find((point) => point !== previous);
        previous = current; current = next;
      }
      const area = THREE.ShapeUtils.area(points.map(({ y, z }) => new THREE.Vector2(y, z)));
      if (area < 0) points.reverse();
      return new THREE.CatmullRomCurve3(points, true, 'centripetal');
    }

    const thread = std('#54545b', 0.9);
    for (const side of [-1, 1]) {
      const label = side < 0 ? 'left' : 'right';
      const contour = endPanelContour(side);
      const welt = add(head, new THREE.Mesh(new THREE.TubeGeometry(contour, 192, 0.00048, 8, true), stitching), `D2500 ${label} headrest end-panel seam`);
      welt.castShadow = welt.receiveShadow = false;

      const stitchLine = endPanelContour(side, 0.0016);
      const length = stitchLine.getLength(), count = Math.round(length / 0.0026);
      const stitches = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.00020, length / count * 0.52, 3, 6), thread, count);
      const pose = new THREE.Object3D(), up = V(0, 1, 0), tangent = V(), outward = V();
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        stitchLine.getTangentAt(t, tangent);
        outward.set(0, tangent.z, -tangent.y).normalize();
        stitchLine.getPointAt(t, pose.position).addScaledVector(outward, 0.00022);
        pose.quaternion.setFromUnitVectors(up, tangent);
        pose.updateMatrix();
        stitches.setMatrixAt(i, pose.matrix);
      }
      stitches.instanceMatrix.needsUpdate = true;
      add(head, stitches, `D2500 ${label} headrest lockstitches`);
      stitches.castShadow = stitches.receiveShadow = false;
    }
    const headPivotY = headY - 0.010, headPivotZ = headZ - 0.0065;
    const neckPath = [V(0, backY + 0.170, backZ - 0.064), V(0, backY + 0.267, backZ - 0.089),
      V(0, backY + 0.345, headZ - 0.058), V(0, headY - 0.045, headZ - 0.041), V(0, headPivotY, headPivotZ - 0.003)];
    const neckCurve = new THREE.CatmullRomCurve3(neckPath, false, 'centripetal');
    const neckDepth = 0.017;
    const neck = add(group, support(neckCurve, t => THREE.MathUtils.lerp(0.028, 0.043, t), () => neckDepth, m.frame), 'D2500 curved headrest spine');
    // Seat the rounded release button on the front of the curved spine.
    const releaseAt = 0.638, tangent = neckCurve.getTangentAt(releaseAt);
    const faceNormal = V(1, 0, 0).cross(tangent);
    const release = add(neck, new THREE.Group(), 'D2500 headrest height release');
    release.position.copy(neckCurve.getPointAt(releaseAt)).addScaledVector(faceNormal, neckDepth / 2 - 0.0004);
    release.rotation.x = Math.atan2(tangent.z, tangent.y);
    const buttonProfile = new THREE.Shape(roundedSection(0.011, -0.008, 0.008, 0.0032).map(([x, y]) => new THREE.Vector2(x, y)));
    add(release, extrude(buttonProfile, 0.0024, 0.0007, edgeFinish), 'D2500 headrest release rim');
    add(release, extrude(buttonProfile, 0.0014, 0.0005, m.dark), 'D2500 headrest release seam', 0, 0, 0.0011).scale.set(0.91, 0.90, 1);
    add(release, extrude(buttonProfile, 0.0020, 0.0005, m.frame), 'D2500 headrest release button', 0, 0, 0.0017).scale.set(0.82, 0.80, 1);
    add(group, box(0.043, 0.021, 0.013, rearShell, 0.004), 'D2500 headrest hinge', 0, headPivotY, headPivotZ);
    // The socket stays on the rear support; the rail inside the spine shows when the headrest is raised.
    add(group, box(0.050, 0.066, 0.030, mountFinish, 0.005), 'D2500 headrest socket', 0, backY + 0.214, backZ - 0.0735).rotation.x = -0.24;
    add(group, rod(V(0, backY + 0.200, backZ - 0.0717), V(0, backY + 0.325, backZ - 0.1024), 0.006, edgeFinish), 'D2500 headrest rail').position.set(0, backY + 0.2625, backZ - 0.0871);

    const cushion = new THREE.Group();
    cushion.name = 'D2500 seat cushion';
    cushion.rotation.x = -Math.PI / 2;
    cushion.position.set(0, seatY - 0.037, 0.012);
    group.add(cushion);
    const seatShape = new THREE.Shape();
    const sx = s.seatW / 2, sd = s.seatD / 2;
    seatShape.moveTo(0, -sd);
    seatShape.bezierCurveTo(sx * 0.76, -sd, sx, -sd * 0.99, sx, -sd * 0.55);
    seatShape.bezierCurveTo(sx * 1.02, -sd * 0.03, sx * 0.95, sd * 0.61, sx * 0.76, sd * 0.84);
    seatShape.bezierCurveTo(sx * 0.54, sd * 1.05, -sx * 0.54, sd * 1.05, -sx * 0.76, sd * 0.84);
    seatShape.bezierCurveTo(-sx * 0.95, sd * 0.61, -sx * 1.02, -sd * 0.03, -sx, -sd * 0.55);
    seatShape.bezierCurveTo(-sx, -sd * 0.99, -sx * 0.76, -sd, 0, -sd);
    const seatOutline = perimeter(seatShape, 144);
    d2500Fabric(m.seat, 9.2, 9.0);
    // Keep the cushion thick close to its front edge, with a tighter roll into the welt.
    const seatRoll = r => Math.sqrt(1 - r ** 7);
    mould(cushion, seatOutline, origin, (x, y, r) => 0.039 * seatRoll(r) - 0.004 * Math.exp(-12 * r * r), m.seat, 'D2500 waterfall seat top');
    mould(cushion, seatOutline, origin, (x, y, r) => -0.034 * seatRoll(r), m.seat, 'D2500 curved upholstered seat underside', true);
    add(group, box(s.seatW * 0.83, 0.018, s.seatD * 0.86, rearShell, 0.008), 'D2500 seat backing pan', 0, seatY - 0.071, 0.003);
    add(group, box(0.145, 0.018, 0.286, bracketFinish, 0.004), 'D2500 longitudinal slide plate', 0, seatY - 0.083, 0.026);
    for (const side of [-1, 1]) add(group, box(0.021, 0.017, 0.255, m.dark, 0.004), 'D2500 seat slide guide', side * 0.054, seatY - 0.095, 0.051);

    const armY = seatY + 0.148;
    // Skin a stack of sections with equal point counts, then close both ends.
    function loft(rows, material) {
      const count = rows[0].length, positions = [], indices = [];
      for (const row of rows) for (const p of row) positions.push(p.x, p.y, p.z);
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < count; i++) {
        const a = j * count + i, b = j * count + (i + 1) % count;
        indices.push(a, b, a + count, b, b + count, a + count);
      }
      for (const [row, flip] of [[rows[0], false], [rows[rows.length - 1], true]]) {
        const start = positions.length / 3; // own vertices keep the rim crisp
        for (const p of row) positions.push(p.x, p.y, p.z);
        for (let i = 1; i < count - 1; i++) indices.push(start, start + (flip ? i : i + 1), start + (flip ? i + 1 : i));
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return new THREE.Mesh(geometry, material);
    }
    // Rounded rectangle [across, forward] from `rear` to `front`, seen from above.
    function roundedSection(half, rear, front, radius, steps = 7) {
      const points = [];
      for (const [x, z, start] of [[half - radius, front - radius, 0], [-half + radius, front - radius, 1], [-half + radius, rear + radius, 2], [half - radius, rear + radius, 3]])
        for (let i = 0; i <= steps; i++) {
          const angle = (start + i / steps) * Math.PI / 2;
          points.push([x + radius * Math.cos(angle), z + radius * Math.sin(angle)]);
        }
      return points;
    }
    // Arm, from the product photographs: one smooth sleeve runs from the pad down past the cushion edge and flares
    // into the pad; a curved release trigger sits in a notch at its front; an L-foot carries it from under the seat.
    // `h` is the distance below the pad. The axis matches the arm slider direction in products.js.
    const padBottom = armY - 0.0085, seamY = seatY - 0.042, sleeveLength = padBottom - seamY;
    const sleeveHalf = 0.0145, sleeveRear = -0.025, sleeveFront = 0.025, notch = 0.034;
    const axis = (side, h) => V(side * (0.282 - h * 0.0515), padBottom - h, -0.045 - h * 0.2423);
    const fillet = (radius, h) => h >= radius ? 0 : radius - Math.sqrt(radius * radius - (radius - h) ** 2);
    const notchFront = h => sleeveFront - 0.011 + 0.039 * (1 - Math.sqrt(1 - Math.min(1, (notch - h) / 0.030) ** 2));
    function sleeveRow(side, h, front, inset = 0) {
      const p = axis(side, h), flare = fillet(0.013, h);
      return roundedSection(sleeveHalf + flare - inset, sleeveRear - fillet(0.024, h) + inset, front - inset, 0.0085 + flare * 0.6 - inset * 0.7)
        .map(([x, z]) => V(p.x + x, p.y, p.z + z));
    }
    const trigger = new THREE.Shape(), leanZ = h => -h * 0.2423;
    trigger.moveTo(sleeveFront - 0.011 + leanZ(notch), -notch + 0.0008);
    for (let i = 0; i <= 16; i++) { const h = notch - 0.0008 - (notch - 0.0048) * i / 16; trigger.lineTo(notchFront(h) - 0.001 + leanZ(h), -h); }
    trigger.lineTo(sleeveFront + 0.027 + leanZ(0.004), -0.004);
    trigger.lineTo(sleeveFront + 0.025 + leanZ(0.015), -0.015);
    for (let i = 1; i <= 14; i++) { // finger side: a concave sweep back to the front of the sleeve
      const angle = i / 14 * Math.PI / 2, h = 0.015 + 0.0182 * (1 - Math.cos(angle));
      trigger.lineTo(sleeveFront - 0.0005 + 0.0255 * (1 - Math.sin(angle)) + leanZ(h), -h);
    }
    trigger.closePath();

    for (const side of [-1, 1]) {
      const flangeX = sx * 0.79;
      const flangeZ = -sd * 0.39;
      add(group, box(0.072, 0.019, 0.086, mountFinish, 0.006), 'D2500 arm-to-pan flange',
        side * (flangeX - 0.024), seatY - 0.074, flangeZ);
      // L-foot: out from under the seat, round the corner and up to the seam.
      const seam = axis(side, sleeveLength), footY = seatY - 0.079, bend = 0.029, cornerX = side * seam.x - bend - 0.0005;
      const foot = [[flangeX - 0.030, footY, 0, 0], [cornerX - 0.020, footY, 0, 0.1]];
      for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; foot.push([cornerX + bend * Math.sin(a), footY + bend * (1 - Math.cos(a)), a, 0.2 + 0.8 * i / 12]); }
      // The last two rows step inside the sleeve, so the seam reads as a fine dark groove.
      foot.push([side * seam.x, seamY - 0.0007, Math.PI / 2, 1], [side * seam.x, seamY - 0.0004, Math.PI / 2, 1, 0.0016], [side * seam.x, seamY + 0.0030, Math.PI / 2, 1, 0.0020]);
      const footRows = foot.map(([x, y, angle, t, inset = 0]) => roundedSection(THREE.MathUtils.lerp(0.0090, sleeveHalf, t) - inset, sleeveRear + inset, sleeveFront - inset, 0.0085 - inset)
        .map(([across, z]) => V(side * (x + across * Math.sin(angle)), y - across * Math.cos(angle), seam.z + z)));
      if (side > 0) footRows.reverse(); // keeps the faces pointing outwards on both sides
      add(group, loft(footRows, m.arm), 'D2500 tapered arm upright and return');
      // Fixed rail inside the sleeve, seen only while the arm is raised.
      add(group, loft([0.030, sleeveLength + 0.004].map(h => sleeveRow(side, h, sleeveFront, 0.004)), bracketFinish), 'D2500 tapered arm upright rail');

      const rise = add(group, new THREE.Group(), `D2500 arm slider ${side < 0 ? 'x-' : 'x+'}`);
      const upper = Array.from({ length: 25 }, (_, i) => sleeveRow(side, notch * (i / 24) ** 1.7, notchFront(notch * (i / 24) ** 1.7)));
      add(rise, loft(upper, m.arm), 'D2500 arm sleeve neck');
      add(rise, loft([notch, sleeveLength - 0.0008, sleeveLength].map((h, i) => sleeveRow(side, h, sleeveFront, i === 2 ? 0.0008 : 0)), m.arm), 'D2500 arm sleeve');
      const release = add(rise, extrude(trigger, 0.0250, 0.0009, std('#4a4c50', 0.42)), 'D2500 arm release trigger', axis(side, notch / 2).x, padBottom, -0.045);
      release.rotation.y = -Math.PI / 2;
      // Squared pad with rounded corners; its sides slope in towards a narrower top.
      const padRows = [[0.0035, 0.0085], [0.0012, 0.0080], [0, 0.0062], [0.0004, 0.0048], [0.0062, -0.0050], [0.0078, -0.0070], [0.0105, -0.0082], [0.0150, -0.0087], [0.0240, -0.0089]]
        .map(([inset, drop]) => roundedSection(0.0485 - inset, -0.112 + inset, 0.102 - inset, 0.0245 - inset * 0.7, 10).map(([x, z]) => V(side * 0.282 + x, armY - drop, z)));
      add(rise, loft(padRows.reverse(), m.armpad), 'D2500 thin padded arm top');
    }

    const carriage = add(group, box(0.157, 0.039, 0.17, bracketFinish, 0.010), 'D2500 self-tension tilt housing', 0, seatY - 0.105, -0.018);
    const controls = [
      { name: 'seat slide', side: -1, pivotHeight: -0.102, pivotZ: 0.032, gripHeight: -0.109, gripZ: 0.065 },
      { name: 'height lever', side: 1, pivotHeight: -0.110, pivotZ: 0.036, gripHeight: -0.119, gripZ: 0.064 },
      { name: 'tilt lock', side: 1, pivotHeight: -0.101, pivotZ: -0.066, gripHeight: -0.114, gripZ: -0.082 }
    ];
    for (const control of controls) {
      const { name, side, pivotHeight, pivotZ, gripHeight, gripZ } = control;
      const pivot = add(carriage, cyl(0.012, 0.012, 0.029, m.dark, 36), `D2500 ${name} pivot`,
        side * 0.076, seatY + pivotHeight - carriage.position.y, pivotZ - carriage.position.z);
      pivot.rotation.z = Math.PI / 2;
      const gripY = seatY + gripHeight;
      add(group, tube([V(side * 0.074, seatY + pivotHeight, pivotZ), V(side * 0.131, gripY + 0.004, gripZ - 0.010),
        V(side * 0.174, gripY, gripZ), V(side * 0.210, gripY, gripZ)], 0.0045, m.dark), `D2500 ${name} shaft`);
      const grip = add(group, box(0.064, 0.010, 0.025, m.armpad, 0.004), `D2500 ${name} grip`, side * 0.205, gripY, gripZ);
      grip.rotation.y = side * 0.13;
    }

    const hubY = 0.190, baseRadius = 0.309;
    add(group, cyl(0.031, 0.041, 0.057, m.base, 48), 'D2500 central base hub', 0, hubY - 0.018, 0);
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Group(), angle = i * Math.PI * 2 / 5;
      spoke.rotation.y = angle;
      group.add(spoke);
      const profile = new THREE.Shape();
      profile.moveTo(0.027, hubY);
      profile.quadraticCurveTo(0.053, hubY + 0.005, 0.079, hubY - 0.004);
      profile.lineTo(baseRadius, 0.093);
      profile.lineTo(baseRadius, 0.063);
      profile.lineTo(baseRadius - 0.024, 0.067);
      profile.lineTo(0.037, 0.137);
      profile.closePath();
      const leg = extrude(profile, 0.032, 0.003, m.base);
      leg.rotation.y = -Math.PI / 2;
      add(spoke, leg, 'D2500 tapered base spoke');
      add(spoke, box(0.028, 0.036, 0.040, m.dark, 0.007), 'D2500 caster swivel fork', 0, 0.053, baseRadius - 0.005);
      for (const side of [-1, 1]) {
        const wheel = add(spoke, cyl(0.029, 0.029, 0.015, m.rubber, 48), 'D2500 caster tyre', side * 0.012, 0.029, baseRadius);
        wheel.rotation.z = Math.PI / 2;
        const rim = add(spoke, cyl(0.0255, 0.0255, 0.003, edgeFinish, 48), 'D2500 caster rim', side * 0.019, 0.029, baseRadius);
        rim.rotation.z = Math.PI / 2;
        const cap = add(spoke, cyl(0.020, 0.020, 0.002, m.base, 48), 'D2500 caster hub cap', side * 0.021, 0.029, baseRadius);
        cap.rotation.z = Math.PI / 2;
      }
      if (i === 1) anchor(spoke, A, 'caster', V(0.022, 0.045, baseRadius), V(1, 0.5, 0.3));
    }
    add(group, cyl(0.021, 0.023, 0.061, m.base, 48), 'D2500 gas cylinder sleeve', 0, 0.216, 0);
    const socketY = carriage.position.y - 0.019;
    add(carriage, cyl(0.018, 0.015, 0.023, bracketFinish, 48), 'D2500 gas piston socket', 0, socketY - carriage.position.y, -carriage.position.z);
    const columnTop = socketY + 0.004;
    add(group, cyl(0.012, 0.012, columnTop - 0.24, m.chrome, 48), 'D2500 exposed gas piston', 0, (columnTop + 0.24) / 2, 0);
    anchor(group, A, 'headrest', V(0.045, headY + 0.010, headZ + 0.036), V(0.15, 0.1, 1));
    anchor(back, A, 'dualback', V(-0.11, 0.245, 0.063), V(0, 0.1, 1));
    anchor(group, A, 'mech', V(0.222, seatY - 0.112, -0.070), V(1, 0.2, 0.4)); // 틸트 고정 레버 손잡이
    anchor(group, A, 'arm', V(0.283, armY + 0.011, 0.008), V(0.5, 1, 0.3));
    anchor(group, A, 'seatfront', V(-0.095, seatY - 0.052, sd + 0.013), V(0, -0.1, 1));
    anchor(group, A, 'seat', V(0.105, seatY - 0.002, 0.113), V(0, 1, 0.4));
    return { group, A };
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
