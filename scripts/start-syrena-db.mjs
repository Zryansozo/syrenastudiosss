import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dataDirectory = join(homedir(), '.syrena-studio', 'mongodb-27018');
await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
console.info('Starting Syrena MongoDB on 127.0.0.1:27018 using', dataDirectory);
const mongo = spawn('mongod', ['--bind_ip', '127.0.0.1', '--port', '27018', '--dbpath', dataDirectory], {
  stdio: 'inherit',
});
mongo.on('error', error => {
  console.error(error.code === 'ENOENT' ? 'Add the MongoDB Server bin directory to PATH to run mongod.' : error.message);
  process.exitCode = 1;
});
mongo.on('exit', (code, signal) => { process.exitCode = code ?? (signal === 'SIGINT' ? 0 : 1); });
