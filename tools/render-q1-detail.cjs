// Rebuild detail-page demonstration frames with the production Q1 model.
// node tools/render-q1-detail.cjs <output-directory> [port]
// Open the printed URL, inspect previews, then press Render all videos.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2]);
const port = Number(process.argv[3]) || 5202;
fs.mkdirSync(out, { recursive: true });
const modelSHA256 = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/models/q1-black.glb'))).digest('hex');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && u.pathname === '/__frame') {
    const name = u.searchParams.get('name');
    if (!/^(height|angle|tilt|preview)\/[a-z0-9-]+\.png$/.test(name || '')) { res.writeHead(403); return res.end(); }
    const chunks = [];
    req.on('data', b => chunks.push(b)).on('end', () => {
      const file = path.join(out, name); fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.concat(chunks)); res.end('ok');
    }); return;
  }
  if (req.method === 'POST' && u.pathname === '/__complete') {
    const chunks = []; req.on('data', b => chunks.push(b)).on('end', () => {
      const report = { ...JSON.parse(Buffer.concat(chunks)), modelSHA256 };
      fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(report, null, 2));
      console.log('Completed:', report.clips); res.end('ok');
    }); return;
  }
  const file = path.resolve(root, '.' + decodeURIComponent(u.pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (error, data) => {
    if (!error && file === path.join(root, 'index.html')) {
      let html = data.toString('utf8').replace('if (!onScreen) return;', 'if (!onScreen || window.__Q1_CAPTURING) return;');
      const end = html.lastIndexOf('</script>');
      html = html.slice(0, end) + '\n' + fs.readFileSync(path.join(__dirname, 'q1-detail-capture.js'), 'utf8') + html.slice(end);
      data = Buffer.from(html);
    }
    res.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(error ? 'Not found' : data);
  });
}).listen(port, '127.0.0.1', () => console.log(`Q1 detail renderer: http://127.0.0.1:${port}/index.html?view&pdp#q1`));
