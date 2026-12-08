import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import { capabilities } from '../shared/capabilities.js';
import { audiences, mailbox } from './receipts.js';

export function configureMail(env) {
  if (!env.SMTP_HOST) return null;
  if (!mailbox.test(env.MAIL_FROM || '') || !mailbox.test(env.STUDIO_EMAIL || '')) {
    throw new Error('Set MAIL_FROM and STUDIO_EMAIL to single email addresses.');
  }
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASSWORD)) throw new Error('Set both SMTP credentials.');
  const port = Number(env.SMTP_PORT || 587);
  const local = ['localhost', '127.0.0.1', '::1'].includes(env.SMTP_HOST);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST, port, secure: port === 465, requireTLS: !local && port !== 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  return { transport, from: env.MAIL_FROM, studio: env.STUDIO_EMAIL };
}

function message(receipt, role, mail) {
  const { brief } = receipt;
  const services = brief.services.map(id => capabilities.find(item => item.id === id)?.title || id);
  const summary = [
    'SYRENA / PROJECT SLIP', brief.reference,
    'Issued ' + brief.createdAt.slice(0, 10),
    services.length ? services.join(' · ') : 'Open brief — help me choose.',
  ];
  const studio = role === 'studio';
  const details = studio
    ? [brief.interest, brief.contact.name, brief.contact.email, brief.contact.phone, brief.contact.message].filter(Boolean)
    : ['The studio has received your project brief. Reply to this email to follow up.'];
  return {
    from: mail.from, to: studio ? mail.studio : brief.contact.email,
    replyTo: studio ? brief.contact.email : mail.studio,
    subject: (studio ? 'New project brief / ' : 'Your project receipt / ') + brief.reference,
    messageId: '<' + receipt._id + '.' + role + '@' + mail.from.split('@')[1] + '>',
    text: [...summary, '', ...details, '', 'Project brief only. Scope, fees and timing are agreed separately.'].join('\n'),
  };
}

export async function deliverOne(collection, role, mail, now = new Date()) {
  const path = 'delivery.' + role;
  const token = randomUUID();
  const receipt = await collection.findOneAndUpdate(
    { [path + '.due']: { $lte: now } },
    { $set: { [path + '.due']: new Date(+now + 5 * 60000), [path + '.lease']: token } },
    { sort: { [path + '.due']: 1 }, returnDocument: 'after' }
  );
  if (!receipt) return false;
  const attempts = receipt.delivery[role].attempts + 1;
  let result;
  try {
    await mail.transport.sendMail(message(receipt, role, mail));
    result = { state: 'sent', attempts, sentAt: new Date() };
  } catch (error) {
    const code = String(error.code || 'SMTP_ERROR').slice(0, 40);
    if (attempts >= 8) result = { state: 'failed', attempts, code };
    else result = { state: 'pending', attempts, code, due: new Date(+now + 60000 * 2 ** (attempts - 1)) };
    console.error('Mail delivery', receipt.brief.reference, role, result.state, code);
  }
  await collection.updateOne({ _id: receipt._id, [path + '.lease']: token }, { $set: { [path]: result } });
  return true;
}

export async function drainMail(collection, mail, stopping) {
  for (let i = 0; i < 50 && !stopping(); i++) {
    const worked = await Promise.all(audiences.map(role => deliverOne(collection, role, mail)));
    if (!worked.some(Boolean)) break;
  }
}
