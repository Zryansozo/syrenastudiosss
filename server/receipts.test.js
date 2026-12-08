import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import nodemailer from 'nodemailer';
import { createApp } from './app.js';
import { connectDatabase, indexReceipts } from './database.js';
import { deliverOne } from './mail.js';
import { backup, restore } from './backups.js';

test('receipt submission, delivery recovery and backup restore', async t => {
  const name = 'syrena_test_' + randomUUID().replaceAll('-', '');
  const { client, db, receipts } = await connectDatabase({
    MONGODB_URI: process.env.TEST_MONGODB_URI, MONGODB_DB: name,
  });
  const restored = client.db(name + '_restore');
  const dir = await mkdtemp(join(tmpdir(), 'syrena-receipts-'));
  t.after(async () => {
    try { await db.dropDatabase(); await restored.dropDatabase(); }
    finally { await client.close(); await rm(dir, { recursive: true, force: true }); }
  });
  await indexReceipts(receipts);
  const server = createApp(db, { NODE_ENV: 'test' }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const draft = { key: randomUUID(), reference: 'SY-12345678', createdAt: new Date().toISOString(), services: ['web'],
    interest: '', contact: { name: 'Tester', email: 'reader@example.test', message: 'A test brief', phone: '' } };
  const post = body => fetch(base + '/api/receipts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await fetch(base + '/api/health')).status, 200);
  assert.equal((await post({ ...draft, contact: { ...draft.contact, email: 'a@example.test,b@example.test' } })).status, 400);
  assert.equal((await post({ ...draft, services: ['unknown'] })).status, 400);
  const responses = await Promise.all([post(draft), post(draft)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 201]);
  assert.deepEqual(await responses[0].json(), { status: 'accepted', reference: draft.reference });
  assert.equal((await post({ ...draft, services: [] })).status, 409);
  assert.equal(await receipts.countDocuments(), 1);

  const messages = [];
  const sink = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const mail = { from: 'studio@example.test', studio: 'team@example.test',
    transport: { async sendMail(options) { messages.push(await sink.sendMail(options)); } } };
  const failing = { ...mail, transport: { sendMail() { throw Object.assign(new Error('offline'), { code: 'ETIMEDOUT' }); } } };
  const now = new Date();
  await deliverOne(receipts, 'customer', failing, now);
  assert.equal(await deliverOne(receipts, 'customer', mail, now), false);
  const claims = await Promise.all([deliverOne(receipts, 'studio', mail), deliverOne(receipts, 'studio', mail)]);
  assert.deepEqual(claims.sort(), [false, true]);
  assert.deepEqual(messages[0].envelope.to, [mail.studio]);
  assert.match(messages[0].message.toString(), /A test brief/);
  const archive = await backup(receipts, dir);
  assert.equal(await backup(receipts, dir, true), undefined);
  const bad = join(dir, 'incomplete.gz');
  await writeFile(bad, gzipSync('{"format":"syrena-receipts-v1"}\n'));
  await assert.rejects(restore(restored, bad));
  assert.equal(await restored.listCollections().hasNext(), false);
  assert.equal(await restore(restored, archive), 1);
  await assert.rejects(restore(restored, archive), /destination/);
  const recovered = await restored.collection('receipts').findOne({ _id: draft.key });
  assert.equal(recovered.delivery.studio.state, 'sent');
  assert.equal(recovered.delivery.customer.state, 'held');
  assert.equal(recovered.brief.contact.email, draft.contact.email);
  await deliverOne(receipts, 'customer', mail, new Date(+now + 60001));
  assert.deepEqual(messages[1].envelope.to, [draft.contact.email]);
  assert.match(messages[1].message.toString(), /SY-12345678/);
  assert.equal((await receipts.findOne({ _id: draft.key })).delivery.customer.state, 'sent');
});
