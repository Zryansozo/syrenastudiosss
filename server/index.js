import { createApp } from './app.js';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { connectDatabase, indexReceipts } from './database.js';
import { configureMail, drainMail } from './mail.js';
import { backup, backupDirectory } from './backups.js';

const mail = configureMail(process.env);
const dir = backupDirectory(process.env.BACKUP_DIR);
const { client, db, receipts } = await connectDatabase();
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4000);
const server = createServer(createApp(db));
try {
  await indexReceipts(receipts);
  server.listen(port, host);
  await once(server, 'listening');
} catch (error) {
  await client.close();
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${port} on ${host} is already in use. If the receipt server is running, open its /contact page or check /api/health.`);
  process.exit(1);
}
console.info('Receipt API listening on port', server.address().port);
if (!mail) console.warn('SMTP_HOST is unset. Mail will stay queued until SMTP is configured.');
let stopping = false;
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
async function close() {
  if (stopping) return;
  stopping = true;
  timers.forEach(clearInterval);
  await new Promise(resolve => server.close(resolve));
  await Promise.allSettled(tasks);
  await client.close();
}
process.once('SIGINT', close);
process.once('SIGTERM', close);
