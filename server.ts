import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const CONFIG_PATH = path.resolve(__dirname, 'firebase-applet-config.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

let cachedCerts: Record<string, string> = {};
let certsExpiry = 0;

function getFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return String(parsed.projectId || '');
  } catch {
    return '';
  }
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpiry && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = certs;
  certsExpiry = Date.now() + maxAgeSec * 1000;
  return certs;
}

async function verifyFirebaseIdToken(token: string | undefined): Promise<{ uid: string; email: string } | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    const projectId = getFirebaseProjectId();
    if (!projectId || header.alg !== 'RS256' || !header.kid) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec
    ) {
      return null;
    }

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuffer = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(cert, sigBuffer)) return null;

    if (!payload.email_verified || typeof payload.email !== 'string') return null;
    return { uid: payload.sub, email: payload.email.toLowerCase() };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      next();
    },
    express.static(UPLOAD_DIR)
  );

  // Unlimited-size chunked binary image upload (verified Firebase authenticated users)
  app.post(
    '/api/upload/chunk',
    express.raw({ type: '*/*', limit: '10mb' }),
    async (req, res) => {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
      const verifiedUser = await verifyFirebaseIdToken(token);
      if (!verifiedUser) {
        res.status(401).json({ error: 'Verified Firebase sign-in required to upload images.' });
        return;
      }

      const uploadId = String(req.query.uploadId || '');
      const chunkIndex = Number(req.query.chunkIndex);
      const totalChunks = Number(req.query.totalChunks);
      const rawExt = String(req.query.ext || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const safeExt = rawExt === 'jpeg' ? 'jpg' : rawExt || 'jpg';

      if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
        res.status(400).json({ error: 'Invalid upload identifier.' });
        return;
      }
      if (
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        chunkIndex < 0 ||
        totalChunks < 1 ||
        chunkIndex >= totalChunks
      ) {
        res.status(400).json({ error: 'Invalid upload chunk parameters.' });
        return;
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty image upload chunk.' });
        return;
      }

      const tempPath = path.join(UPLOAD_DIR, `tmp_${uploadId}.part`);
      try {
        if (chunkIndex === 0) {
          fs.writeFileSync(tempPath, req.body);
        } else {
          if (!fs.existsSync(tempPath)) {
            res.status(400).json({ error: 'Upload session expired or missing initial chunk.' });
            return;
          }
          fs.appendFileSync(tempPath, req.body);
        }

        if (chunkIndex === totalChunks - 1) {
          const filename = `${crypto.randomUUID()}.${safeExt}`;
          fs.renameSync(tempPath, path.join(UPLOAD_DIR, filename));
          res.json({ url: `/uploads/${filename}` });
          return;
        }

        res.json({ ok: true, chunkIndex });
      } catch (err) {
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to store uploaded image.',
        });
      }
    }
  );

  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Legacy data-URL image upload endpoint (no size limit)
  app.post('/api/upload', async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verifiedUser = await verifyFirebaseIdToken(token);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Verified Firebase sign-in required to upload images.' });
      return;
    }

    const dataUrl = String(req.body?.dataUrl || '');
    const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Invalid image format.' });
      return;
    }
    const rawExt = match[1].toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt || 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    const filename = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
    res.json({ url: `/uploads/${filename}` });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DRAGONS FC server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
