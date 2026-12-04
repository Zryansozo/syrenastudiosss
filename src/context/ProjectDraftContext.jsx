import { useCallback, useEffect, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { DRAFT_KEY, newDraft, readDraft } from '../components/ProjectReceipt/draft';
import ProjectReceipt from '../components/ProjectReceipt/ProjectReceipt';
import { ProjectDraftContext } from './projectDraft';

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
    const value = current || newDraft();
    return { ...value, ready: false, services: value.services.includes(id) ? value.services.filter(item => item !== id) : [...value.services, id] };
  }), []);
  const updateContact = useCallback((name, value) => setDraft(current => {
    const previous = current || newDraft();
    return { ...previous, ready: false, contact: { ...previous.contact, [name]: value } };
  }), []);
  const setInterest = useCallback(interest => setDraft(current => {
    const previous = current || newDraft();
    return previous.interest === interest ? previous : { ...previous, interest: interest.slice(0, 500), ready: false };
  }), []);
  const prepareReceipt = useCallback(() => setDraft(current => ({ ...(current || newDraft()), ready: true })), []);
  const printReceipt = useCallback((snapshot, showContact = true) => {
    flushSync(() => setPrintSnapshot({ draft: snapshot, showContact }));
    try { window.print(); } catch { setPrintSnapshot(null); }
  }, []);
  return <ProjectDraftContext.Provider value={{ draft, ensureDraft, toggleService, updateContact, setInterest, prepareReceipt, printReceipt }}>{children}{printSnapshot && createPortal(<div data-receipt-print><ProjectReceipt draft={printSnapshot.draft} showContact={printSnapshot.showContact}/></div>, document.body)}</ProjectDraftContext.Provider>;
}
