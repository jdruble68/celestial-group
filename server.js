const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8090;
const ROOT = path.resolve(__dirname);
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

// Explicit allowlists — prevents serving server.js, .git/*, package.json, etc.
const PUBLIC_FILES = new Set([
  '/website/index.html',
  '/capability-statement.html'
]);

const SHOP_FILES = new Set([
  '/index.html',
  '/styles.css',
  '/data.js',
  '/app.js',
  '/code-updates.json'
]);

function isAllowedPublicAsset(normPath) {
  if (!normPath.startsWith('/assets/')) return false;
  const rel = normPath.slice('/assets/'.length);
  // Single-segment filename only, no subdirectories or dotfiles
  if (!rel || rel.includes('/') || rel.startsWith('.')) return false;
  const ext = path.extname(rel).toLowerCase();
  return ['.svg', '.png', '.jpg', '.ico'].includes(ext);
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function checkBasicAuth(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const idx = decoded.indexOf(':');
  if (idx === -1) return false;
  const user = decoded.slice(0, idx);
  const pass = decoded.slice(idx + 1);
  return safeEqual(user, SHOP_USER) && safeEqual(pass, SHOP_PASS);
}

const server = http.createServer((req, res) => {
  let rawPath = '/';
  try {
    rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad Request');
  }

  // Block null bytes, backslashes, and path traversal segments immediately
  if (rawPath.includes('\0') || rawPath.includes('\\') || rawPath.split('/').includes('..')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Forbidden');
  }

  let normPath = path.posix.normalize(rawPath);
  if (!normPath.startsWith('/')) normPath = '/' + normPath;

  // Railway healthcheck endpoint
  if (normPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, service: 'celestial-group-panelshop-os' }));
  }

  // Redirect "/" to public website when deployed on Railway (or PUBLIC_HOME=true)
  if (PUBLIC_HOME && normPath === '/') {
    res.writeHead(302, { Location: '/website/' });
    return res.end();
  }

  // Clean route aliases
  if (normPath === '/shop' || normPath === '/shop/') {
    normPath = '/index.html';
  } else if (normPath === '/website') {
    res.writeHead(302, { Location: '/website/' });
    return res.end();
  } else if (normPath.endsWith('/')) {
    normPath += 'index.html';
  }

  const isPublic = PUBLIC_FILES.has(normPath) || isAllowedPublicAsset(normPath);
  const isShop = SHOP_FILES.has(normPath);

  // Reject anything not on the explicit public or shop allowlist (blocks .git, server.js, etc.)
  if (!isPublic && !isShop) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }

  // Enforce Basic Auth on all shop routes when SHOP_USER & SHOP_PASS are set
  if (AUTH_ENABLED && isShop && !checkBasicAuth(req)) {
    res.writeHead(401, {
      'WWW-Authenticate': 'Basic realm="Celestial Group LLC - PanelShop OS"',
      'Content-Type': 'text/plain'
    });
    return res.end('Authentication required.');
  }

  const filePath = path.resolve(ROOT, normPath.slice(1));
  if (!filePath.startsWith(ROOT + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Celestial Group LLC - PanelShop OS running on http://localhost:${PORT}`);
  console.log(`  Public Website:        /website/ ${PUBLIC_HOME ? '(also default "/")' : ''}`);
  console.log(`  Capability Statement:  /capability-statement.html`);
  console.log(`  PanelShop OS App:      /shop ${AUTH_ENABLED ? '(Basic Auth ENABLED)' : '(Open - local mode)'}`);
});
