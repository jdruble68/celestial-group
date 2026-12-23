const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8090;
const ROOT = __dirname;
const SHOP_USER = process.env.SHOP_USER || '';
const SHOP_PASS = process.env.SHOP_PASS || '';
const AUTH_ENABLED = Boolean(SHOP_USER && SHOP_PASS);
// On Railway (or when PUBLIC_HOME=true), "/" redirects to the public company website "/website/"
const PUBLIC_HOME = process.env.PUBLIC_HOME === 'true' || Boolean(process.env.RAILWAY_ENVIRONMENT);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

// Public paths accessible without login even when SHOP_USER / SHOP_PASS are set
function isPublicPath(urlPath) {
  return (
    urlPath === '/health' ||
    urlPath === '/website' ||
    urlPath.startsWith('/website/') ||
    urlPath === '/capability-statement.html' ||
    urlPath.startsWith('/assets/')
  );
}

function checkBasicAuth(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const idx = decoded.indexOf(':');
  if (idx === -1) return false;
  const user = decoded.slice(0, idx);
  const pass = decoded.slice(idx + 1);
  return user === SHOP_USER && pass === SHOP_PASS;
}

const server = http.createServer((req, res) => {
  let urlPath = '/';
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  // Railway healthcheck endpoint
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, service: 'celestial-group-panelshop-os' }));
  }

  // Redirect "/" to public website when deployed on Railway (or PUBLIC_HOME=true)
  if (PUBLIC_HOME && urlPath === '/') {
    res.writeHead(302, { Location: '/website/' });
    return res.end();
  }

  // Support "/shop" alias for PanelShop OS
  if (urlPath === '/shop' || urlPath === '/shop/') {
    urlPath = '/index.html';
  }
  if (urlPath === '/website') {
    res.writeHead(302, { Location: '/website/' });
    return res.end();
  }

  // Protect PanelShop OS routes when SHOP_USER & SHOP_PASS are configured
  if (AUTH_ENABLED && !isPublicPath(urlPath)) {
    if (!checkBasicAuth(req)) {
      res.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="Celestial Group LLC — PanelShop OS"',
        'Content-Type': 'text/plain'
      });
      return res.end('Authentication required.');
    }
  }

  if (urlPath.endsWith('/')) urlPath += 'index.html';

  const filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Celestial Group LLC — PanelShop OS running on http://localhost:${PORT}`);
  console.log(`  Public Website:        /website/ ${PUBLIC_HOME ? '(also default "/")' : ''}`);
  console.log(`  Capability Statement:  /capability-statement.html`);
  console.log(`  PanelShop OS App:      /shop ${AUTH_ENABLED ? '(Basic Auth ENABLED)' : '(Open — local mode)'}`);
});
