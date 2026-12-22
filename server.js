import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

const DEFAULT_ORIGIN =
  'https://ais-pre-anpwtfvwon3nccjqkybomq-151148198467.asia-east1.run.app';

const app = express();
app.set('trust proxy', true);
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

let cachedIndexHtml = '';
try {
  cachedIndexHtml = fs.readFileSync(indexPath, 'utf8');
} catch {
  cachedIndexHtml = '';
}

function resolveRequestOrigin(req) {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(protoHeader)
    ? protoHeader[0]
    : (protoHeader || req.protocol || 'https').split(',')[0].trim();
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = Array.isArray(hostHeader)
    ? hostHeader[0]
    : String(hostHeader || '').split(',')[0].trim();
  if (
    !host ||
    !/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(host) ||
    /^localhost|^127\.0\.0\.1|^0\.0\.0\.0/.test(host)
  ) {
    return DEFAULT_ORIGIN;
  }
  return `${proto}://${host}`;
}

// Serve static assets first (images, audio, manifest, robots, sitemap, JS/CSS)
app.use(express.static(distDir, { index: false, maxAge: '1d' }));

// Dynamically sync canonical & OpenGraph/WhatsApp absolute URLs to the active host
app.use((req, res) => {
  if (!cachedIndexHtml) {
    try {
      cachedIndexHtml = fs.readFileSync(indexPath, 'utf8');
    } catch {
      res.status(404).send('Build output missing. Run npm run build first.');
      return;
    }
  }
  const origin = resolveRequestOrigin(req);
  const html =
    origin === DEFAULT_ORIGIN
      ? cachedIndexHtml
      : cachedIndexHtml.replaceAll(DEFAULT_ORIGIN, origin);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.send(html);
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
