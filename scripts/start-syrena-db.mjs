import { formatSpawnError, spawnSyrenaDb } from '../server/local-db.js';

const mongo = await spawnSyrenaDb({ stdio: 'inherit' });
mongo.on('error', error => {
  console.error(formatSpawnError(error));
  process.exitCode = 1;
});
mongo.on('exit', (code, signal) => { process.exitCode = code ?? (signal === 'SIGINT' ? 0 : 1); });
