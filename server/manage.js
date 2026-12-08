import { connectDatabase } from './database.js';
import { audiences } from './receipts.js';
import { backup, backupDirectory, restore } from './backups.js';

const [action, arg, role] = process.argv.slice(2);
const { client, db, receipts } = await connectDatabase();
try {
  if (action === 'backup') await backup(receipts, backupDirectory(process.env.BACKUP_DIR));
  else if (action === 'restore' && arg) console.info('Restored receipts', await restore(db, arg));
  else if (action === 'status') {
    for (const audience of audiences) {
      const path = 'delivery.' + audience;
      const counts = await receipts.aggregate([{ $group: { _id: '$' + path + '.state', count: { $sum: 1 } } }]).toArray();
      console.info(audience, counts);
      for await (const item of receipts.find({ [path + '.state']: { $in: ['failed', 'held'] } },
        { projection: { 'brief.reference': 1, [path]: 1 } })) console.info(item._id, item.brief.reference, audience, item.delivery[audience]);
    }
  } else if (action === 'retry' && arg && audiences.includes(role)) {
    const path = 'delivery.' + role;
    const result = await receipts.updateOne({ _id: arg, [path + '.state']: { $in: ['failed', 'held'] } },
      { $set: { [path]: { state: 'pending', attempts: 0, due: new Date() } } });
    if (!result.modifiedCount) throw new Error('No failed or held job matched this receipt and recipient.');
    console.info('Requeued', arg, role);
  } else throw new Error('Use backup, restore <file>, status, or retry <receipt-key> <studio|customer>.');
} finally {
  await client.close();
}
