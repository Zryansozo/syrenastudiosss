import { capabilities } from '../../../shared/capabilities.js';

export const DRAFT_KEY = 'syrena-project-draft-v1';
const limits = { name: 100, email: 150, phone: 40, message: 2000 };
export const draftServices = draft => (draft?.services || []).map(id => capabilities.find(item => item.id === id)).filter(Boolean);
export function newDraft() {
  return { version: 1, key: crypto.randomUUID(), reference: `SY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, createdAt: new Date().toISOString(), services: [], interest: '', contact: { name: '', email: '', phone: '', message: '' }, ready: false };
}
export function readDraft() {
  try {
    const value = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    if (value?.version !== 1 || typeof value.reference !== 'string' || !/^SY-[A-Z0-9]{8}$/.test(value.reference) || !Number.isFinite(Date.parse(value.createdAt))) return null;
    const hasKey = typeof value.key === 'string' && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value.key);
    return { version: 1, key: hasKey ? value.key : crypto.randomUUID(), reference: value.reference, createdAt: value.createdAt,
      attempted: hasKey && value.attempted === true, accepted: hasKey && value.accepted === true,
      services: [...new Set(Array.isArray(value.services) ? value.services.filter(id => capabilities.some(item => item.id === id)) : [])],
      interest: typeof value.interest === 'string' ? value.interest.slice(0, 500) : '',
      contact: Object.fromEntries(Object.entries(limits).map(([key, limit]) => [key, typeof value.contact?.[key] === 'string' ? value.contact[key].slice(0, limit) : ''])),
      ready: value.ready === true };
  } catch { return null; }
}
export function receiptText(draft) {
  const services = draftServices(draft), contact = draft.contact;
  return ['SYRENA / PROJECT SLIP', draft.reference, new Date(draft.createdAt).toLocaleDateString('en-GB'), '',
    ...services.flatMap((service, index) => [`${String(index + 1).padStart(2, '0')} / ${service.title}`, service.tags.join(' · ')]),
    ...(!services.length ? ['Open brief — help me choose.'] : []), `Service count: ${services.length}`,
    ...(draft.interest ? ['', `Interest note: ${draft.interest}`] : []), '',
    `Name: ${contact.name}`, `Email: ${contact.email}`, ...(contact.phone ? [`Phone: ${contact.phone}`] : []), '', 'Your message', contact.message,
    '', 'Project brief only. Scope, fees and timing are agreed separately.'].join('\n');
}
