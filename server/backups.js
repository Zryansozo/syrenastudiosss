import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createGzip, createGunzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BSON } from 'mongodb';
import { audiences } from './receipts.js';

const project = fileURLToPath(new URL('../', import.meta.url));
const backupName = /^receipts-(\d{13})-[\da-f-]{36}\.ndjson\.gz$/;
const day = 86400000;

export function backupDirectory(value) {
  const local = resolve(project, '.receipt-backups');
  const dedicated = join(local, 'syrena-27018');
  const dir = resolve(value || dedicated);
  if (!relative(dedicated, dir)) return dir;
  const fromProject = relative(project, dir);
  if (relative(local, dir) && fromProject !== '..' && !fromProject.startsWith('..' + sep) && !isAbsolute(fromProject)) {
    throw new Error('Use .receipt-backups or a backup directory outside the web project.');
  }
  return dir;
}

export async function backup(collection, dir, scheduled = false) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const files = (await readdir(dir)).filter(name => backupName.test(name)).sort();
  const timestamp = name => Number(backupName.exec(name)[1]);
  if (scheduled && files.length && Date.now() - timestamp(files.at(-1)) < day) return;
  const path = join(dir, 'receipts-' + Date.now() + '-' + randomUUID() + '.ndjson.gz');
  async function* rows() {
    yield '{"format":"syrena-receipts-v1"}\n';
    let count = 0;
    for await (const receipt of collection.find().sort({ _id: 1 })) {
      yield BSON.EJSON.stringify(receipt) + '\n';
      count++;
    }
    yield JSON.stringify({ count }) + '\n';
  }
  try {
    await pipeline(rows(), createGzip(), createWriteStream(path + '.partial', { flags: 'wx', mode: 0o600 }));
    await rename(path + '.partial', path);
  } finally {
    await rm(path + '.partial', { force: true });
  }
  for (const name of files) {
    if (timestamp(name) < Date.now() - 14 * day) await rm(join(dir, name), { force: true });
  }
  console.info('Saved receipt backup', basename(path));
  return path;
}

export async function restore(db, file) {
  if (await db.listCollections({ name: 'receipts' }).hasNext()) throw new Error('Restore requires a destination without a receipts collection.');
  const staging = await db.createCollection('restore_' + randomUUID().replaceAll('-', ''));
  let count = 0, header = false, complete = false;
  try {
    await pipeline(createReadStream(file), createGunzip(), async stream => {
      const lines = createInterface({ input: stream, crlfDelay: Infinity });
      for await (const line of lines) {
        const row = BSON.EJSON.parse(line);
        if (!header) {
          if (row.format !== 'syrena-receipts-v1') throw new Error('Unknown backup format.');
          header = true;
        } else if (complete) throw new Error('Unexpected trailing records.');
        else if (row.count === count) complete = true;
        else {
          if (!row._id || !row.brief || !row.hash || !row.delivery) throw new Error('Invalid receipt record.');
          for (const role of audiences) {
            // An older snapshot may predate a successful send.
            if (row.delivery[role].state === 'pending') row.delivery[role] = { state: 'held', attempts: row.delivery[role].attempts };
          }
          await staging.insertOne(row);
          count++;
        }
      }
      if (!complete) throw new Error('Incomplete backup.');
    });
    await staging.rename('receipts', { dropTarget: false });
  } catch (error) {
    await staging.drop();
    throw error;
  }
  return count;
}
