// 果冻消消乐 · 本地网页服务（gzip + 缓存头）
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8099);
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.png':'image/png', '.webp':'image/webp',
  '.jpg':'image/jpeg', '.css':'text/css; charset=utf-8', '.txt':'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '';
  let p = decodeURIComponent(rawUrl.split('?')[0]);
  if (p === '/') p = '/index.html';
  const isJsonp = rawUrl.includes('callback=');
  const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }

  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}).end('not found'); return; }
    const ext = path.extname(file).toLowerCase();
    const type = TYPES[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    const headers = {
      'Content-Type': isJsonp ? 'application/javascript; charset=utf-8' : type,
      // HTML 每次都问服务器（保证更新即时生效），静态资源长缓存
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=604800',
      'Access-Control-Allow-Origin': '*'
    };
    // JSONP：把 JSON 包进回调函数
    if (isJsonp) {
      const m = rawUrl.match(/callback=([A-Za-z0-9_]+)/);
      const cb = m ? m[1] : 'callback';
      const body = cb + '(' + JSON.stringify(JSON.parse(data.toString('utf8'))) + ');';
      headers['Content-Type'] = 'application/javascript; charset=utf-8';
      res.writeHead(200, headers);
      res.end(body);
      return;
    }
    const accept = String(req.headers['accept-encoding'] || '');
    const compressible = /text|json|javascript|html/.test(type) && data.length > 1024;
    if (compressible && accept.includes('gzip')) {
      zlib.gzip(data, { level: 6 }, (e, gz) => {
        if (e) { res.writeHead(200, headers); res.end(data); return; }
        headers['Content-Encoding'] = 'gzip';
        headers['Vary'] = 'Accept-Encoding';
        res.writeHead(200, headers);
        res.end(gz);
      });
      return;
    }
    res.writeHead(200, headers);
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('果冻消消乐网页版: http://127.0.0.1:' + PORT);
});
