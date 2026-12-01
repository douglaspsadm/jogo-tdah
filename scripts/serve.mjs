import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.PORT || 4173);

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export function createStaticServer(rootDir = ROOT) {
  const resolvedRoot = path.resolve(rootDir);
  const realRoot = fs.realpathSync(resolvedRoot);
  return http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    let decodedUrl = cleanUrl;
    try {
      decodedUrl = decodeURIComponent(cleanUrl);
    } catch {
      res.writeHead(400, SECURITY_HEADERS);
      res.end('Bad Request');
      return;
    }
    const relPath = decodedUrl === '/' ? 'index.html' : decodedUrl.replace(/^\/+/, '');
    const fullPath = path.resolve(resolvedRoot, relPath);

    if (fullPath !== resolvedRoot && !fullPath.startsWith(resolvedRoot + path.sep)) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end('Forbidden');
      return;
    }

    fs.realpath(fullPath, (realErr, realTarget) => {
      if (realErr) {
        res.writeHead(404, SECURITY_HEADERS);
        res.end('Not found');
        return;
      }
      if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
        res.writeHead(403, SECURITY_HEADERS);
        res.end('Forbidden');
        return;
      }

      fs.readFile(realTarget, (err, data) => {
        if (err) {
          res.writeHead(404, SECURITY_HEADERS);
          res.end('Not found');
          return;
        }
        const ext = path.extname(realTarget);
        res.writeHead(200, {
          ...SECURITY_HEADERS,
          'Content-Type': MIME[ext] || 'application/octet-stream',
        });
        res.end(data);
      });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createStaticServer(ROOT);
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Trilha do Foco disponível em http://127.0.0.1:${PORT}`);
  });
}
