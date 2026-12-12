import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { MongoClient } from 'mongodb';

export const SYRENA_DB_HOST = '127.0.0.1';
export const SYRENA_DB_PORT = 27018;

export function syrenaDataDirectory() {
  return join(homedir(), '.syrena-studio', 'mongodb-27018');
}

export function isLocalSyrenaUri(env = process.env) {
  if (env.SYRENA_MANAGED_DB === '0') return false;
  const raw = (env.MONGODB_URI || `mongodb://${SYRENA_DB_HOST}:${SYRENA_DB_PORT}/syrena`).trim();
  if (!raw.startsWith('mongodb://') || raw.includes(',')) return false;
  try {
    const url = new URL(raw);
    const port = url.port ? Number(url.port) : 27017;
    return (url.hostname === SYRENA_DB_HOST || url.hostname === 'localhost') && port === SYRENA_DB_PORT;
  } catch {
    return false;
  }
}

function isPortOpen(host, port, timeoutMs = 400) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host, port });
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      fn(value);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(resolve, true));
    socket.once('timeout', () => done(resolve, false));
    socket.once('error', error => {
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') done(resolve, false);
      else done(reject, error);
    });
  });
}

export async function spawnSyrenaDb(options = {}) {
  const dataDirectory = syrenaDataDirectory();
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  console.info(`Starting Syrena MongoDB on ${SYRENA_DB_HOST}:${SYRENA_DB_PORT} using`, dataDirectory);
  return spawn('mongod', ['--bind_ip', SYRENA_DB_HOST, '--port', String(SYRENA_DB_PORT), '--dbpath', dataDirectory], options);
}

export function formatSpawnError(error) {
  return error.code === 'ENOENT' ? 'Add the MongoDB Server bin directory to PATH to run mongod.' : error.message;
}

/**
 * Starts the dedicated local mongod instance when targeting 127.0.0.1:27018 and nothing is listening there yet.
 */
export async function ensureLocalDatabase(env = process.env, onUnexpectedExit) {
  const noop = { managed: false, stop: async () => {} };
  if (!isLocalSyrenaUri(env)) return noop;
  if (await isPortOpen(SYRENA_DB_HOST, SYRENA_DB_PORT)) return noop;

  const child = await spawnSyrenaDb({
    detached: true,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const tail = [];
  const collect = chunk => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (!line.trim()) continue;
      tail.push(line);
      if (tail.length > 20) tail.shift();
    }
  };
  child.stdout?.on('data', collect);
  child.stderr?.on('data', collect);

  let ready = false;
  let closed = false;
  let stopping = false;
  let startupError = null;
  let exitedEarly = null;
  child.once('error', error => {
    closed = true;
    startupError = error;
  });
  child.on('exit', (code, signal) => {
    closed = true;
    if (!ready) exitedEarly = { code, signal };
    else if (!stopping && typeof onUnexpectedExit === 'function') onUnexpectedExit(code, signal, tail.slice(-5));
  });

  let stopPromise;
  async function stop(client) {
    if (stopPromise) return stopPromise;
    stopping = true;
    stopPromise = (async () => {
      if (closed || child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit').catch(() => {});
      let adminClient = client;
      let ownClient = false;
      try {
        if (!adminClient) {
          adminClient = new MongoClient(`mongodb://${SYRENA_DB_HOST}:${SYRENA_DB_PORT}/admin`, {
            serverSelectionTimeoutMS: 2000,
          });
          ownClient = true;
          await adminClient.connect();
        }
        await adminClient.db('admin').command({ shutdown: 1 }).catch(() => {});
      } catch {
        // Ignore shutdown RPC errors if mongod already began closing.
      } finally {
        if (ownClient && adminClient) await adminClient.close().catch(() => {});
      }
      if (closed) return;
      let killTimer;
      let waitTimer;
      try {
        await Promise.race([
          exited,
          new Promise(resolve => {
            killTimer = setTimeout(() => {
              if (!closed && child.exitCode === null && child.signalCode === null) child.kill();
            }, 5000);
            waitTimer = setTimeout(resolve, 6000);
          }),
        ]);
      } finally {
        clearTimeout(killTimer);
        clearTimeout(waitTimer);
      }
    })();
    return stopPromise;
  }

  const deadline = Date.now() + 15000;
  try {
    while (Date.now() < deadline) {
      if (startupError) throw new Error(formatSpawnError(startupError));
      if (exitedEarly) {
        const detail = tail.length ? `\n${tail.slice(-5).join('\n')}` : '';
        throw new Error(`Syrena MongoDB exited before listening (code ${exitedEarly.code ?? exitedEarly.signal}).${detail}`);
      }
      if (await isPortOpen(SYRENA_DB_HOST, SYRENA_DB_PORT)) {
        ready = true;
        console.info(`Syrena MongoDB ready on ${SYRENA_DB_HOST}:${SYRENA_DB_PORT}`);
        return { managed: true, stop };
      }
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    throw new Error(`Timed out waiting for Syrena MongoDB on ${SYRENA_DB_HOST}:${SYRENA_DB_PORT}.`);
  } catch (error) {
    await stop();
    throw error;
  }
}
