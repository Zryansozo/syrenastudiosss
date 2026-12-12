import { createApp } from './app.js';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { connectDatabase, indexReceipts } from './database.js';
import { ensureLocalDatabase } from './local-db.js';
import { configureMail, drainMail } from './mail.js';
import { backup, backupDirectory } from './backups.js';

const mail = configureMail(process.env);
const dir = backupDirectory(process.env.BACKUP_DIR);
let stopping = false;
let shutdown;
const localDb = await ensureLocalDatabase(process.env, (code, signal, detail) => {
  if (stopping) return;
  console.error(`Syrena MongoDB exited unexpectedly (code ${code ?? signal}).`, detail.join(' | '));
  if (shutdown) shutdown(1);
  else process.exit(1);
});

let client, db, receipts;
try {
  ({ client, db, receipts } = await connectDatabase());
} catch (error) {
  await localDb.stop();
  throw error;
}

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4000);
const server = createServer(createApp(db));
try {
  await indexReceipts(receipts);
  server.listen(port, host);
  await once(server, 'listening');
} catch (error) {
  await localDb.stop(client);
  await client.close();
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${port} on ${host} is already in use. If the receipt server is running, open its /contact page or check /api/health.`);
  process.exit(1);
}
console.info('Receipt API listening on port', server.address().port);
if (host === '127.0.0.1' || host === 'localhost') {
  console.info(`Open http://${host}:${server.address().port} (Ctrl+C to stop server and local DB)`);
}
if (!mail) console.warn('SMTP_HOST is unset. Mail will stay queued until SMTP is configured.');
const timers = [], tasks = new Set();
function repeat(name, interval, fn) {
  let active = false;
  const run = () => {
    if (active || stopping) return;
    active = true;
    const task = fn().catch(error => console.error(name, 'failed', error.name, error.code || ''))
      .finally(() => { active = false; tasks.delete(task); });
    tasks.add(task);
  };
  timers.push(setInterval(run, interval));
  run();
}
if (mail) repeat('Mail worker', 3000, () => drainMail(receipts, mail, () => stopping));
repeat('Receipt backup', 3600000, () => backup(receipts, dir, true));
let closePromise;
function close(exitCode = 0) {
  if (closePromise) return closePromise;
  stopping = true;
  if (exitCode) process.exitCode = exitCode;
  closePromise = (async () => {
    timers.forEach(clearInterval);
    if (server.listening) {
      const closed = new Promise(resolve => server.close(resolve));
      server.closeIdleConnections?.();
      await closed;
    }
    await Promise.allSettled(tasks);
    await localDb.stop(client);
    await client.close();
  })();
  return closePromise;
}
shutdown = close;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.once(signal, () => { close(0); });
}
