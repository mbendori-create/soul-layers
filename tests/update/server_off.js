// Stand-in for GitHub Pages under /soul-layers/: a tiny versioned page with the real hosting snippet,
// the real manifest and icons, and a switchable sw.js (old or new) to test updates and the upgrade.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const APP = process.env.APP || path.resolve(__dirname, '../../app'), HERE = __dirname;
let off = false, ver = 1, sw = process.env.SW || 'new';
const CC = process.env.CC || 'no-cache';
const probe = `(function(){
  let top = false; try{ top = window.top === window; }catch(e){}
  if(!top || !(location.protocol==='https:' || /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname))) return;
  fetch('manifest.webmanifest', {method:'HEAD', cache:'no-store'}).then(r => { if(r.ok) document.getElementById('mf').setAttribute('href', 'manifest.webmanifest'); }).catch(() => {});
  if('serviceWorker' in navigator) fetch('sw.js', {method:'HEAD', cache:'no-store'}).then(r => { if(r.ok) navigator.serviceWorker.register('sw.js').catch(() => {}); }).catch(() => {});
})();`;
const page = v => `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="manifest" href="manifest.webmanifest"><link rel="manifest" id="mf" href="data:application/manifest+json,%7B%7D"><title>t</title></head><body data-ver="${v}">VERSION ${v}<script>${probe}</script></body></html>`;
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/__setver') { ver = +u.searchParams.get('v'); res.end('ok'); return; }
  if (u.pathname === '/__off') { off = u.searchParams.get('v') === '1'; res.end('ok'); return; }
  if (off && u.pathname.startsWith('/soul-layers')) { res.writeHead(404, {'Content-Type': 'text/html'}); res.end('<h1>404</h1>'); return; }
  if (u.pathname === '/__setsw') { sw = u.searchParams.get('f'); res.end('ok'); return; }
  if (u.pathname === '/soul-layers') { res.writeHead(301, {'Location': '/soul-layers/'}); res.end(); return; }
  if (u.pathname === '/soul-layers/' || u.pathname === '/soul-layers/index.html') {
    const body = page(ver), etag = '"' + crypto.createHash('md5').update(body).digest('hex') + '"';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, {'ETag': etag, 'Cache-Control': CC}); res.end(); return; }
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': CC, 'ETag': etag, 'Vary': 'Accept-Encoding'});
    res.end(req.method === 'HEAD' ? undefined : body); return;
  }
  if (u.pathname === '/soul-layers/sw.js') {
    res.writeHead(200, {'Content-Type': 'application/javascript', 'Cache-Control': CC});
    res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(sw === 'old' ? path.join(HERE, 'sw_old.js') : path.join(APP, 'sw.js'))); return;
  }
  const m = u.pathname.match(/^\/soul-layers\/(manifest\.webmanifest|icon-192\.png|icon-512\.png|icon-maskable-512\.png|apple-touch-icon\.png|favicon-64\.png)$/);
  if (m) {
    const type = m[1].endsWith('.png') ? 'image/png' : 'application/manifest+json';
    res.writeHead(200, {'Content-Type': type, 'Cache-Control': CC});
    res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(path.join(APP, m[1]))); return;
  }
  res.writeHead(404); res.end('nf');
}).listen(+process.env.PORT, 'localhost', () => console.log('PORT', process.env.PORT, 'sw', sw));
