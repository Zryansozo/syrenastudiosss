import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureLocalDatabase, formatSpawnError, isLocalSyrenaUri, syrenaDataDirectory } from './local-db.js';

test('isLocalSyrenaUri matches only dedicated local 27018 URIs unless opted out', () => {
  assert.equal(isLocalSyrenaUri({}), true);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://127.0.0.1:27018/syrena' }), true);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://localhost:27018/syrena?retryWrites=true' }), true);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://127.0.0.1:27018/syrena', SYRENA_MANAGED_DB: '0' }), false);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://127.0.0.1:27017/syrena' }), false);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://db.example.com:27018/syrena' }), false);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb+srv://cluster.example.net/syrena' }), false);
  assert.equal(isLocalSyrenaUri({ MONGODB_URI: 'mongodb://127.0.0.1:27018,127.0.0.1:27019/syrena' }), false);
});

test('ensureLocalDatabase returns no-op for external or disabled MongoDB targets', async () => {
  const remote = await ensureLocalDatabase({ MONGODB_URI: 'mongodb://db.example.com:27018/syrena' });
  assert.equal(remote.managed, false);
  await remote.stop();

  const disabled = await ensureLocalDatabase({ MONGODB_URI: 'mongodb://127.0.0.1:27018/syrena', SYRENA_MANAGED_DB: '0' });
  assert.equal(disabled.managed, false);
  await disabled.stop();
});

test('syrenaDataDirectory and formatSpawnError return expected paths and hints', () => {
  assert.match(syrenaDataDirectory(), /\.syrena-studio[\\/]+mongodb-27018$/);
  assert.match(formatSpawnError(Object.assign(new Error('missing'), { code: 'ENOENT' })), /PATH/);
  assert.equal(formatSpawnError(new Error('disk full')), 'disk full');
});
