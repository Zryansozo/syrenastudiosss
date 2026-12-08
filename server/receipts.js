import { createHash } from 'node:crypto';
import { capabilities } from '../shared/capabilities.js';

const serviceIds = new Set(capabilities.map(item => item.id));
export const mailbox = /^[A-Za-z0-9_+%'-]+(?:[.\w+%'-]*[A-Za-z0-9_+%'-])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function invalid() {
  throw Object.assign(new Error('Check the details on your project slip.'), { status: 400 });
}

function field(value, limit, required = true) {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) invalid();
  return value.trim();
}

export function normalize(body) {
  if (!body || typeof body.key !== 'string' || !uuid.test(body.key)) invalid();
  if (typeof body.reference !== 'string' || !/^SY-[A-Z0-9]{8}$/.test(body.reference)) invalid();
  if (typeof body.createdAt !== 'string' || !Number.isFinite(Date.parse(body.createdAt))) invalid();
  if (!Array.isArray(body.services) || body.services.length > serviceIds.size ||
      body.services.some(id => !serviceIds.has(id)) || new Set(body.services).size !== body.services.length) invalid();
  const contact = {
    name: field(body.contact?.name, 100),
    email: field(body.contact?.email, 150),
    phone: field(body.contact?.phone ?? '', 40, false),
    message: field(body.contact?.message, 2000),
  };
  if (!mailbox.test(contact.email)) invalid();
  return { reference: body.reference, createdAt: new Date(body.createdAt).toISOString(), services: body.services,
    interest: field(body.interest ?? '', 500, false), contact };
}

export const audiences = ['studio', 'customer'];

export async function acceptReceipt(collection, body) {
  const brief = normalize(body);
  const hash = createHash('sha256').update(JSON.stringify(brief)).digest('hex');
  const now = new Date();
  const delivery = Object.fromEntries(audiences.map(role => [role, { state: 'pending', attempts: 0, due: now }]));
  try {
    await collection.insertOne({ _id: body.key, brief, hash, acceptedAt: now, delivery });
    return 201;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const prior = await collection.findOne({ _id: body.key }, { projection: { hash: 1 } });
    if (prior?.hash === hash) return 200;
    throw Object.assign(new Error('This submission key already belongs to another brief.'), { status: 409 });
  }
}
