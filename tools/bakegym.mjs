// Receives the gym's shapes from the game, for tools/bakegym.py. Only this computer can reach it, and it takes one file and stops.
//   node tools/bakegym.mjs somewhere/gym.pack     then, in the game opened with ?test&unbaked, from the browser's console:
//   fetch('http://127.0.0.1:8152', { method: 'POST', body: (await import('/baked.js')).pack(__game.here.root.userData.fixed, __game.here.root.userData.fine, KITS) })
//   where KITS is every solid mesh of the beam, bars, trampolines, pit and springboard as they stand: they cast shadows, and their own light comes from the air
import http from 'node:http'; import fs from 'node:fs';
const to = process.argv[2], own = 'http://localhost:8151'; if (!to) throw new Error('Where should gym.pack go?');
const s = http.createServer((q, r) => { r.setHeader('access-control-allow-origin', own); if (q.headers.origin !== own || q.method !== 'POST') { r.writeHead(403); return r.end(); } const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { fs.writeFileSync(to, Buffer.concat(b)); r.end('ok'); console.log('saved', fs.statSync(to).size); s.close(); }); });
s.listen(8152, '127.0.0.1'); setTimeout(() => process.exit(1), 300000).unref();
