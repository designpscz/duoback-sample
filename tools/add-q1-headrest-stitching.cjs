// Adds two closed, stitched END-PANEL seams to the Q1 headrest GLB.
// The reference's C-shaped side panel is sewn all the way around: front, top,
// bottom and rear return. These are not two open lines painted on the front.
// Original cushion geometry, mounting parts and rig transforms stay intact.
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
  if (gltf.nodes.some(n => n.extras?.[MARKER] === 7)) {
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
  const geometry = decodeGeometry(primitive);
  const positions = geometry.attributes.position.array, indices = geometry.index.array;
  const head = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  head.updateMatrixWorld(true);
  const bounds = geometry.boundingBox;
  const endX = bounds.max.x - 0.005;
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
    const polygon = new THREE.CurvePath();
    for (let i = 0; i < ordered.length; i++) polygon.add(new THREE.LineCurve3(ordered[i].point, ordered[(i + 1) % ordered.length].point));
    // Remove tiny triangulation corners, then re-seat every sample on the
    // original leather. Smoothing alone would leave a floating outline.
    let samples = Array.from({ length: 128 }, (_, i) => polygon.getPoint(i / 128));
    for (let pass = 0; pass < 6; pass++) samples = samples.map((p, i) => p.clone().multiplyScalar(0.5)
      .addScaledVector(samples[(i + 127) % 128], 0.25).addScaledVector(samples[(i + 1) % 128], 0.25));
    return { curve: new THREE.CatmullRomCurve3(samples, true, 'centripetal'), side: Math.sign(x), x };
  }
  const ray = new THREE.Raycaster();
  let maxSurfaceCorrection = 0;
  function surfaceAt(section, t) {
    const p = section.curve.getPointAt((t + 1) % 1);
    ray.set(new THREE.Vector3(section.side * (bounds.max.x + 0.01), p.y, p.z), new THREE.Vector3(-section.side, 0, 0));
    const hit = ray.intersectObject(head, false)[0];
    assert(hit, 'Smoothed seam must remain seated on the cushion');
    const correction = Math.abs(hit.point.x - section.x);
    maxSurfaceCorrection = Math.max(maxSurfaceCorrection, correction);
    assert(correction < 0.0015, 'Keep the approved end-panel placement');
    return { point: hit.point, normal: (hit.normal || hit.face.normal).clone().normalize() };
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
  const threadMat = material('Q1 headrest | end-panel lockstitch', [0.022, 0.022, 0.024], 0.82);
  const seamMat = material('Q1 headrest | end-panel welt', [0.008, 0.008, 0.009], 0.72);
  const foldMat = gltf.materials.length;
  gltf.materials.push({ ...structuredClone(gltf.materials[primitive.material]), name: 'Q1 headrest | folded leather edge' });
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
    gltf.nodes.push({ name, mesh, extras: { [MARKER]: 7, surface: 'end-panel boundary', closed: true, ...details } });
    const parent = gltf.nodes.find(n => n.children?.includes(headIndex));
    (parent ? parent.children : gltf.scenes[gltf.scene || 0].nodes).push(nodeIndex);
    return { name, vertices: vertices.length / 3, triangles: triangles.length / 3, bounds: { min, max } };
  }
  const report = [];
  function leatherEdge(section, width, height, lateralOffset, lift) {
    const vertices = [], triangles = [], N = 768, radial = 12;
    let outward;
    for (let i = 0; i <= N; i++) {
      const t = (i % N) / N, { point, normal } = surfaceAt(section, t);
      const tangent = section.curve.getTangentAt(t).normalize();
      const across = new THREE.Vector3().crossVectors(tangent, normal).normalize();
      if (across.x * section.side < 0) across.negate();
      if (i === 0) outward = across.clone();
      for (let j = 0; j <= radial; j++) {
        const angle = j / radial * Math.PI * 2;
        vertices.push(...point.clone().addScaledVector(across, lateralOffset + Math.cos(angle) * width)
          .addScaledVector(normal, lift + Math.sin(angle) * height).toArray());
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      triangles.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const edge = new THREE.BufferGeometry();
    edge.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    edge.setIndex(triangles); edge.computeVertexNormals();
    if (new THREE.Vector3().fromBufferAttribute(edge.attributes.normal, 0).dot(outward) < 0) {
      for (let i = 0; i < triangles.length; i += 3) [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2], triangles[i + 1]];
      edge.setIndex(triangles); edge.computeVertexNormals();
    }
    // Duplicate UV-free tube vertices share the same smooth shading at both
    // joins, so the closed seam has no visible lighting break.
    const normals = edge.attributes.normal;
    function joinNormals(a, b) {
      const n = new THREE.Vector3().fromBufferAttribute(normals, a)
        .add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize();
      normals.setXYZ(a, n.x, n.y, n.z); normals.setXYZ(b, n.x, n.y, n.z);
    }
    for (let j = 0; j <= radial; j++) joinNormals(j, N * (radial + 1) + j);
    for (let i = 0; i <= N; i++) joinNormals(i * (radial + 1), i * (radial + 1) + radial);
    return edge;
  }
  for (const side of [-1, 1]) {
    const row = sectionAt(side * (endX - 0.0013));
    const length = row.curve.getLength(), count = Math.round(length / 0.0027);
    const stitches = [], pitch = length / count, stitchLength = pitch * 0.63;
    for (let n = 0; n < count; n++) {
      const stitch = [];
      for (let i = 0; i <= 8; i++) {
        const t = (n * pitch + stitchLength * i / 8) / length;
        const { point, normal } = surfaceAt(row, t);
        // Each thread rises slightly between its two stitch holes.
        stitch.push(point.addScaledVector(normal, 0.00014 + Math.sin(i / 8 * Math.PI) * 0.00018));
      }
      stitches.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stitch), 8, 0.00017, 12, false));
    }
    const label = side < 0 ? 'left' : 'right';
    // Keep the approved stitch row fixed. Its adjacent leather roll shares
    // that same surface path, touching the thread instead of outlining a
    // separate panel farther away. The roll stands slightly above the leather.
    report.push(appendMesh(`Headrest | ${label} closed end-panel welt`, [leatherEdge(row, 0.00010, 0.00009, 0.00012, 0.00003)], seamMat, { side: label, perimeterMM: row.curve.getLength() * 1000 }));
    report.push(appendMesh(`Headrest | ${label} folded leather edge`, [leatherEdge(row, 0.00048, 0.00038, 0.00060, 0.00018)], foldMat, { side: label, widthMM: 0.96, riseMM: 0.56, touchesStitchRow: true }));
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
  console.log(JSON.stringify({ file, profile: 'raised leather piping touching the unchanged stitch row', maxSurfaceCorrectionMM: maxSurfaceCorrection * 1000, added: report }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
