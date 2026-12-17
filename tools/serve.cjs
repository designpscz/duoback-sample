const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT) || 5174;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.webp': 'image/webp', '.mp4': 'video/mp4' };
http.createServer((req, res) => {
  const name = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!name.startsWith(root + path.sep) && name !== root) { res.writeHead(403); res.end(); return; }
  const file = name === root ? path.join(root, 'index.html') : name;
  fs.readFile(file, (error, data) => {
    const head = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    // 영상은 브라우저가 필요한 구간만 나눠 달라고 한다 (반복 재생에 필요).
    const range = !error && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (range && Number(range[1]) < data.length) {
      const from = Number(range[1]), to = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
      res.writeHead(206, { ...head, 'Content-Range': `bytes ${from}-${to}/${data.length}` }); res.end(data.subarray(from, to + 1)); return;
    }
    res.writeHead(error ? 404 : 200, head); res.end(error ? 'Not found' : data);
  });
}).listen(port, '0.0.0.0', () => console.log('Duoback studio: http://localhost:' + port));
