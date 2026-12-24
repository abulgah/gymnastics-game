import { spawn } from 'node:child_process';
// npm start, then open http://localhost:8151
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = process.env.PORT ?? 8151, types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const at = (u) => u.startsWith('/shared/') ? u : u.startsWith('/three/addons/') ? '/node_modules/three/examples/jsm/' + u.slice(14) : u.startsWith('/three/fonts/') ? '/node_modules/three/examples/fonts/' + u.slice(13) : u.startsWith('/three/') ? '/node_modules/three/build/' + u.slice(7) : '/client' + (u === '/' ? '/index.html' : u);
const packed = new Map();
const server = http.createServer((q, r) => { const f = path.join(root, path.normalize(at(decodeURIComponent(q.url.split('?')[0])))); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('Not found'); } const kind = { 'content-type': types[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }; if (/\.(js|css|html|json|glb)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] ?? '')) { const { mtimeMs } = fs.statSync(f), had = packed.get(f); if (had?.mtimeMs !== mtimeMs) packed.set(f, { mtimeMs, z: zlib.gzipSync(d) }); r.writeHead(200, { ...kind, 'content-encoding': 'gzip' }); return r.end(packed.get(f).z); } const part = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? ''); /* video is asked for in pieces */ if (part && +part[1] < d.length) { const a = +part[1], b = Math.min(d.length - 1, part[2] ? +part[2] : d.length - 1); r.writeHead(206, { ...kind, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${d.length}` }); return r.end(d.subarray(a, b + 1)); } r.writeHead(200, kind); r.end(d); }); });
const local = process.argv.includes('--open');
const show = (url) => {
  if (process.platform !== 'win32') return;
  const browser = spawn('explorer.exe', [url], { stdio: 'ignore' });
  browser.on('error', () => console.log('Open ' + url + ' in your browser.'));
  browser.unref();
};
server.on('error', err => {
  if (err.code === 'EADDRINUSE' && local) { show('http://127.0.0.1:' + port + '/'); return console.log('The game is already running. Opening it.'); }
  console.error(err.code === 'EADDRINUSE' ? 'Port already in use. Close the previous game window and try again.' : err.message);
  process.exitCode = 1;
});
server.listen(port, local ? '127.0.0.1' : undefined, () => {
  const url = 'http://' + (local ? '127.0.0.1' : 'localhost') + ':' + server.address().port + '/';
  console.log('Stick the Landing: ' + url);
  if (local) show(url);
});
