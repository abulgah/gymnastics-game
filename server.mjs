// npm start, then open http://localhost:8150
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = process.env.PORT ?? 8150, types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const at = (u) => u.startsWith('/shared/') ? u : u.startsWith('/three/addons/') ? '/node_modules/three/examples/jsm/' + u.slice(14) : u.startsWith('/three/') ? '/node_modules/three/build/' + u.slice(7) : '/client' + (u === '/' ? '/index.html' : u);
http.createServer((q, r) => { const f = path.join(root, path.normalize(at(decodeURIComponent(q.url.split('?')[0])))); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('Not found'); } r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(d); }); }).listen(port, () => console.log('Stick the Landing: http://localhost:' + port));
