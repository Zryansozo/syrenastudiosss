import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { acceptReceipt } from './receipts.js';

export function createApp(db, env = process.env) {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUSTED_PROXY_IPS) app.set('trust proxy', env.TRUSTED_PROXY_IPS.split(',').map(ip => ip.trim()));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', async (_req, res) => {
    await db.command({ ping: 1 });
    res.json({ status: 'ready' });
  });
  app.post('/api/receipts', rateLimit({
    windowMs: 15 * 60000, limit: 15, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Too many submissions. Please try again later.' },
  }), express.json({ limit: '24kb' }), async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Send a JSON project slip.' });
    const status = await acceptReceipt(db.collection('receipts'), req.body);
    res.status(status).json({ reference: req.body.reference, status: 'accepted' });
  });
  app.use('/api', (_req, res) => res.sendStatus(404));
  if ((env.NODE_ENV || 'production') === 'production') {
    const dist = fileURLToPath(new URL('../dist/', import.meta.url));
    app.use(express.static(dist));
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }));
  }
  app.use((error, _req, res, _next) => {
    const status = error.status >= 400 && error.status < 500 ? error.status : 503;
    if (status === 503) console.error('Receipt API unavailable', error.name);
    const message = status === 503 ? 'Receipt service unavailable. Try again shortly.' :
      status === 409 ? 'This submission key already belongs to another brief.' : 'Check the details on your project slip.';
    res.status(status).json({ error: message });
  });
  return app;
}
