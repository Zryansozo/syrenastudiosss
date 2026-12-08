import { MongoClient } from 'mongodb';
import { audiences } from './receipts.js';

export async function connectDatabase(env = process.env) {
  const client = new MongoClient(env.MONGODB_URI || 'mongodb://127.0.0.1:27018/syrena', {
    serverSelectionTimeoutMS: 5000, writeConcern: { w: 'majority', journal: true },
  });
  await client.connect();
  const db = client.db(env.MONGODB_DB || undefined);
  return { client, db, receipts: db.collection('receipts') };
}

export async function indexReceipts(receipts) {
  for (const role of audiences) await receipts.createIndex({ ['delivery.' + role + '.due']: 1 }, { sparse: true });
}
