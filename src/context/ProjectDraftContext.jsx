import { useCallback, useEffect, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { DRAFT_KEY, newDraft, readDraft } from '../components/ProjectReceipt/draft';
import ProjectReceipt from '../components/ProjectReceipt/ProjectReceipt';
import { ProjectDraftContext } from './projectDraft';

function editableDraft(current) {
  if (!current) return newDraft();
  if (!current.attempted) return current;
  return { ...newDraft(), services: current.services, contact: current.contact, interest: current.interest };
}

export function ProjectDraftProvider({ children }) {
  const [draft, setDraft] = useState(readDraft);
  const [printSnapshot, setPrintSnapshot] = useState(null);
  useEffect(() => { try { if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* In-memory editing remains available. */ } }, [draft]);
  useEffect(() => {
    const clear = () => setPrintSnapshot(null);
    window.addEventListener('afterprint', clear);
    return () => window.removeEventListener('afterprint', clear);
  }, []);
  const ensureDraft = useCallback(() => setDraft(current => current || newDraft()), []);
  const toggleService = useCallback(id => setDraft(current => {
    const value = editableDraft(current);
    return { ...value, ready: false, services: value.services.includes(id) ? value.services.filter(item => item !== id) : [...value.services, id] };
  }), []);
  const updateContact = useCallback((name, value) => setDraft(current => {
    if (current?.contact[name] === value) return current;
    const previous = editableDraft(current);
    return { ...previous, ready: false, contact: { ...previous.contact, [name]: value } };
  }), []);
  const setInterest = useCallback(interest => setDraft(current => {
    if (current?.interest === interest.slice(0, 500)) return current;
    return { ...editableDraft(current), interest: interest.slice(0, 500), ready: false };
  }), []);
  const prepareReceipt = useCallback(() => setDraft(current => ({ ...(current || newDraft()), ready: true })), []);
  const recordSubmission = useCallback((key, accepted = false) => setDraft(current => current?.key === key
    ? { ...current, attempted: true, accepted: current.accepted || accepted } : current), []);
  const printReceipt = useCallback((snapshot, showContact = true) => {
    flushSync(() => setPrintSnapshot({ draft: snapshot, showContact }));
    try { window.print(); } catch { setPrintSnapshot(null); }
  }, []);
  return <ProjectDraftContext.Provider value={{ draft, ensureDraft, toggleService, updateContact, setInterest, prepareReceipt, recordSubmission, printReceipt }}>{children}{printSnapshot && createPortal(<div data-receipt-print><ProjectReceipt draft={printSnapshot.draft} showContact={printSnapshot.showContact}/></div>, document.body)}</ProjectDraftContext.Provider>;
}
