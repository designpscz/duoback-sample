// Adds two closed, stitched END-PANEL seams to the Q1 headrest GLB.
// The reference's C-shaped side panel is sewn all the way around: front, top,
// bottom and rear return. These are not two open lines painted on the front.
// The side-panel rear is relieved into the reference's C section; its front
// outline, outer width/height, mounting parts and rig transforms stay intact.
// Run once with: node tools/add-q1-headrest-stitching.cjs [path/to/q1-black.glb]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const MARKER = 'q1FrontEndStitching';

async function main() {
  const THREE = await import('./vendor/three.module.mjs');
  const file = path.resolve(process.argv[2] || path.join(root, 'assets/models/q1-black.glb'));
  const source = fs.readFileSync(file);
  assert.equal(source.readUInt32LE(0), 0x46546c67);
  const jsonLength = source.readUInt32LE(12);
  const gltf = JSON.parse(source.toString('utf8', 20, 20 + jsonLength));
  if (gltf.nodes.some(n => n.extras?.[MARKER] === 2)) {
    console.log('Closed end-panel stitching is already present; left the GLB unchanged.');
    return;
  }
  assert(!gltf.nodes.some(n => n.extras?.[MARKER]), 'Regenerate from the unmodified source, rather than retaining the old open front stitches');
  const originalBin = source.subarray(28 + jsonLength);
  const headIndex = gltf.nodes.findIndex(n => n.name === 'Headrest | sculpted black front and wrapped sides');
  assert(headIndex >= 0, 'Q1 headrest mesh must exist');
  const headNode = gltf.nodes[headIndex];
  assert(!headNode.matrix && !headNode.translation && !headNode.rotation && !headNode.scale,
    'The headrest uses model-space vertices; do not silently apply a different transform');
  const primitive = gltf.meshes[headNode.mesh].primitives[0];
  const createDecoder = require('../assets/vendor/three/addons/libs/draco/gltf/draco_wasm_wrapper.js');
  const draco = await createDecoder({ wasmBinary: fs.readFileSync(path.join(root, 'assets/vendor/three/addons/libs/draco/gltf/draco_decoder.wasm')) });
  function decodeGeometry(primitive) {
    const extension = primitive.extensions.KHR_draco_mesh_compression;
    const decoder = new draco.Decoder(), buffer = new draco.DecoderBuffer(), decoded = new draco.Mesh();
    const view = gltf.bufferViews[extension.bufferView];
    const encoded = originalBin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    buffer.Init(encoded, encoded.length);
    const status = decoder.DecodeBufferToMesh(buffer, decoded);
    assert(status.ok(), status.error_msg());
    const floats = new draco.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(decoded, decoder.GetAttributeByUniqueId(decoded, extension.attributes.POSITION), floats);
    const positions = Float32Array.from({ length: floats.size() }, (_, i) => floats.GetValue(i));
    const face = new draco.DracoInt32Array(), indices = [];
    for (let i = 0; i < decoded.num_faces(); i++) {
      decoder.GetFaceFromMesh(decoded, i, face);
      indices.push(face.GetValue(0), face.GetValue(1), face.GetValue(2));
    }
    for (const o of [floats, face, decoded, buffer, decoder]) draco.destroy(o);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingBox();
    return geometry;
  }
  const sourceGeometry = decodeGeometry(primitive);
  const originalBounds = sourceGeometry.boundingBox.clone();
  // A padded C-shaped extrusion, including rounded tips and sewn end panels.
  // Keep the existing headrest's overall X/Y/Z envelope and mounting origin.
  const profile = [], arc = 64, cap = 16, angle = 0.82, radius = 0.072, padding = 0.010;
  function polar(theta, r) { return new THREE.Vector2(Math.sin(theta) * r, Math.cos(theta) * r); }
  for (let i = 0; i <= arc; i++) profile.push(polar(-angle + 2 * angle * i / arc, radius + padding));
  const top = polar(angle, radius), bottom = polar(-angle, radius);
  const nt = polar(angle, 1), tt = new THREE.Vector2(Math.cos(angle), -Math.sin(angle));
  const nb = polar(-angle, 1), tb = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
  for (let i = 1; i <= cap; i++) { const a = Math.PI * i / cap; profile.push(top.clone().addScaledVector(nt, padding * Math.cos(a)).addScaledVector(tt, padding * Math.sin(a))); }
  const innerTop = profile.length - 1;
  for (let i = 1; i <= arc; i++) profile.push(polar(angle - 2 * angle * i / arc, radius - padding));
  const innerBottom = profile.length - 1;
  for (let i = 1; i < cap; i++) { const a = Math.PI * i / cap; profile.push(bottom.clone().addScaledVector(nb, -padding * Math.cos(a)).addScaledVector(tb, -padding * Math.sin(a))); }
  const N = profile.length, rings = 64, raw = [], triangles = [];
  function ringPoint(u, i) {
    const p = profile[i], shoulder = Math.pow(Math.abs(u), 6);
    return new THREE.Vector3(u, p.x * (1 - 0.18 * shoulder), 0.06 + (p.y - 0.06) * (1 - 0.10 * shoulder) + 0.004 * u * u);
  }
  for (let r = 0; r <= rings; r++) for (let i = 0; i < N; i++) raw.push(...ringPoint(r / rings * 2 - 1, i).toArray());
  for (let r = 0; r < rings; r++) for (let i = 0; i < N; i++) {
    const a = r * N + i, b = r * N + (i + 1) % N;
    triangles.push(a, a + N, b + N, a, b + N, b);
  }
  const capTriangles = THREE.ShapeUtils.triangulateShape(profile.map(p => new THREE.Vector2(p.y, p.x)), []);
  for (const side of [-1, 1]) {
    const offset = raw.length / 3;
    for (let i = 0; i < N; i++) raw.push(...ringPoint(side, i).toArray());
    for (const t of capTriangles) triangles.push(...(side < 0 ? t : [...t].reverse()).map(i => i + offset));
  }
  const rawMin = new THREE.Vector3(Infinity, Infinity, Infinity), rawMax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (let i = 0; i < raw.length; i += 3) { const p = new THREE.Vector3(raw[i], raw[i + 1], raw[i + 2]); rawMin.min(p); rawMax.max(p); }
  function toModel(p) {
    return new THREE.Vector3(...['x', 'y', 'z'].map(axis => THREE.MathUtils.lerp(originalBounds.min[axis], originalBounds.max[axis], (p[axis] - rawMin[axis]) / (rawMax[axis] - rawMin[axis]))));
  }
  const geometry = new THREE.BufferGeometry();
  const vertices = [];
  for (let i = 0; i < raw.length; i += 3) vertices.push(...toModel(new THREE.Vector3(raw[i], raw[i + 1], raw[i + 2])).toArray());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.setIndex(triangles);
  geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  const positions = geometry.attributes.position.array, indices = geometry.index.array;
  const perimeterNode = gltf.nodes.find(n => n.name?.startsWith('Headrest | wrapped perimeter stitching'));
  const trim = [];
  for (let i = 0; i <= 64; i++) trim.push(toModel(ringPoint(i / 32 - 1, innerTop)));
  for (let i = innerTop + 1; i <= innerBottom; i++) trim.push(toModel(ringPoint(1, i)));
  for (let i = 1; i <= 64; i++) trim.push(toModel(ringPoint(1 - i / 32, innerBottom)));
  for (let i = innerBottom - 1; i > innerTop; i--) trim.push(toModel(ringPoint(-1, i)));
  const perimeterGeometry = perimeterNode && new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trim, true, 'centripetal'), 384, 0.0006, 8, true);
  const head = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  head.updateMatrixWorld(true);
  const bounds = geometry.boundingBox;
  const endX = bounds.max.x - 0.013;
  const normalAttribute = geometry.attributes.normal;
  function sectionAt(x) {
    const points = new Map();
    const key = p => p.toArray().map(v => v.toFixed(6)).join(',');
    function remember(p, normal) {
      const id = key(p);
      if (!points.has(id)) points.set(id, { point: p, normal: normal.clone(), next: new Set() });
      else points.get(id).normal.add(normal);
      return id;
    }
    for (let i = 0; i < indices.length; i += 3) {
      const hits = [];
      for (let edge = 0; edge < 3; edge++) {
        const ai = indices[i + edge], bi = indices[i + (edge + 1) % 3];
        const a = new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, ai);
        const b = new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, bi);
        if ((a.x <= x && b.x > x) || (b.x <= x && a.x > x)) {
          const t = (x - a.x) / (b.x - a.x);
          const normal = new THREE.Vector3().fromBufferAttribute(normalAttribute, ai)
            .lerp(new THREE.Vector3().fromBufferAttribute(normalAttribute, bi), t).normalize();
          hits.push(remember(a.lerp(b, t), normal));
        }
      }
      if (hits.length === 2 && hits[0] !== hits[1]) {
        points.get(hits[0]).next.add(hits[1]); points.get(hits[1]).next.add(hits[0]);
      }
    }
    assert(points.size > 100, 'End panel needs a full mesh cross-section');
    for (const p of points.values()) { assert.equal(p.next.size, 2, 'End-panel perimeter must be closed'); p.normal.normalize(); }
    const first = points.keys().next().value, ordered = [];
    let previous = null, id = first;
    do {
      const p = points.get(id); ordered.push(p);
      const next = [...p.next].find(candidate => candidate !== previous);
      previous = id; id = next;
      assert(ordered.length <= points.size, 'End-panel traversal must return to its beginning');
    } while (id !== first);
    assert.equal(ordered.length, points.size, 'Use the complete, connected side-panel contour');
    // The polygonal section lies exactly on the triangulated cushion, including
    // its concave rear return; a smoothed spline can overshoot that return.
    const curve = new THREE.CurvePath();
    for (let i = 0; i < ordered.length; i++) curve.add(new THREE.LineCurve3(ordered[i].point, ordered[(i + 1) % ordered.length].point));
    return { curve, points: ordered };
  }
  function surfaceAt(section, t) {
    const p = section.curve.getPointAt((t + 1) % 1);
    let nearest = section.points[0], distance = Infinity;
    for (const sample of section.points) {
      const d = sample.point.distanceToSquared(p);
      if (d < distance) { distance = d; nearest = sample; }
    }
    return { point: p, normal: nearest.normal.clone() };
  }
  const parts = [Buffer.from(originalBin)];
  let byteLength = originalBin.length;
  function addAccessor(array, type, componentType, target, range) {
    const padding = (4 - byteLength % 4) % 4;
    if (padding) { parts.push(Buffer.alloc(padding)); byteLength += padding; }
    const data = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    const bufferView = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: data.length, target });
    parts.push(data); byteLength += data.length;
    const index = gltf.accessors.length;
    gltf.accessors.push({ bufferView, componentType, count: array.length / (type === 'VEC3' ? 3 : 1), type, ...range });
    return index;
  }
  function material(name, rgb, roughness) {
    const index = gltf.materials.length;
    gltf.materials.push({ name, pbrMetallicRoughness: { baseColorFactor: [...rgb, 1], metallicFactor: 0, roughnessFactor: roughness } });
    return index;
  }
  function replaceGeometry(meshIndex, g) {
    g.computeBoundingBox();
    const b = g.boundingBox;
    gltf.meshes[meshIndex].primitives = [{ attributes: {
      POSITION: addAccessor(new Float32Array(g.attributes.position.array), 'VEC3', 5126, 34962, { min: b.min.toArray(), max: b.max.toArray() }),
      NORMAL: addAccessor(new Float32Array(g.attributes.normal.array), 'VEC3', 5126, 34962)
    }, indices: addAccessor(new Uint32Array(g.index.array), 'SCALAR', 5125, 34963), material: gltf.meshes[meshIndex].primitives[0].material, mode: 4 }];
  }
  replaceGeometry(headNode.mesh, geometry);
  headNode.extras = { ...headNode.extras, q1EndPanelProfile: 'C-section-v2' };
  if (perimeterGeometry) replaceGeometry(perimeterNode.mesh, perimeterGeometry);
  const threadMat = material('Q1 headrest | end-panel lockstitch', [0.022, 0.022, 0.024], 0.82);
  const seamMat = material('Q1 headrest | end-panel welt', [0.006, 0.006, 0.0065], 0.89);
  function appendMesh(name, pieces, materialIndex, details) {
    const vertices = [], normals = [], triangles = [];
    for (const piece of pieces) {
      const offset = vertices.length / 3;
      vertices.push(...piece.attributes.position.array);
      normals.push(...piece.attributes.normal.array);
      for (const index of piece.index.array) triangles.push(index + offset);
      piece.dispose();
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    vertices.forEach((v, i) => { assert(Number.isFinite(v)); min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
    const mesh = gltf.meshes.length;
    gltf.meshes.push({ name, primitives: [{ attributes: {
      POSITION: addAccessor(new Float32Array(vertices), 'VEC3', 5126, 34962, { min, max }),
      NORMAL: addAccessor(new Float32Array(normals), 'VEC3', 5126, 34962)
    }, indices: addAccessor(new Uint32Array(triangles), 'SCALAR', 5125, 34963), material: materialIndex, mode: 4 }] });
    const nodeIndex = gltf.nodes.length;
    gltf.nodes.push({ name, mesh, extras: { [MARKER]: 2, surface: 'end-panel boundary', closed: true, ...details } });
    const parent = gltf.nodes.find(n => n.children?.includes(headIndex));
    (parent ? parent.children : gltf.scenes[gltf.scene || 0].nodes).push(nodeIndex);
    return { name, vertices: vertices.length / 3, triangles: triangles.length / 3, bounds: { min, max } };
  }
  const report = [];
  for (const side of [-1, 1]) {
    const boundary = sectionAt(side * endX);
    const row = sectionAt(side * (endX - 0.0013));
    const samples = [], N = 256;
    for (let i = 0; i < N; i++) {
      const surface = surfaceAt(boundary, i / N);
      samples.push(surface.point.addScaledVector(surface.normal, 0.00035));
    }
    const seam = new THREE.CatmullRomCurve3(samples, true, 'centripetal');
    const length = row.curve.getLength(), count = Math.round(length / 0.0027);
    const stitches = [], pitch = length / count, stitchLength = pitch * 0.63;
    for (let n = 0; n < count; n++) {
      const stitch = [];
      for (let i = 0; i <= 4; i++) {
        const t = (n * pitch + stitchLength * i / 4) / length;
        const { point, normal } = surfaceAt(row, t);
        // Each thread rises slightly between its two stitch holes.
        stitch.push(point.addScaledVector(normal, 0.00025 + Math.sin(i / 4 * Math.PI) * 0.00028));
      }
      stitches.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stitch), 4, 0.00023, 8, false));
    }
    const label = side < 0 ? 'left' : 'right';
    report.push(appendMesh(`Headrest | ${label} closed end-panel welt`, [new THREE.TubeGeometry(seam, N, 0.00038, 8, true)], seamMat, { side: label, perimeterMM: seam.getLength() * 1000 }));
    report.push(appendMesh(`Headrest | ${label} end-panel lockstitches`, stitches, threadMat, { side: label, stitchCount: stitches.length, pitchMM: pitch * 1000 }));
  }
  const binPadding = (4 - byteLength % 4) % 4;
  if (binPadding) { parts.push(Buffer.alloc(binPadding)); byteLength += binPadding; }
  gltf.buffers[0].byteLength = byteLength;
  const bin = Buffer.concat(parts);
  assert(bin.subarray(0, originalBin.length).equals(originalBin), 'Original compressed model bytes must be unchanged');
  const rawJSON = Buffer.from(JSON.stringify(gltf));
  const json = Buffer.concat([rawJSON, Buffer.alloc((4 - rawJSON.length % 4) % 4, 0x20)]);
  const header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + json.length + bin.length, 8);
  header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  binHeader.writeUInt32LE(bin.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([header, json, binHeader, bin]));
  console.log(JSON.stringify({ file, profile: 'padded C-section with closed end panels', added: report }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
