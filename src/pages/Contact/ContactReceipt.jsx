import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../../components/PageTransition/PageTransition';
import { useProjectDraft } from '../../context/projectDraft';
import ProjectReceipt from '../../components/ProjectReceipt/ProjectReceipt';
import { receiptText } from '../../components/ProjectReceipt/draft';
import styles from './Contact.module.css';

export default function ContactReceipt() {
  const { draft, printReceipt, recordSubmission } = useProjectDraft(), [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const heading = useRef(null), downloads = useRef(new Set());
  useEffect(() => { heading.current?.focus({ preventScroll: true }); const urls = downloads.current; return () => urls.forEach(URL.revokeObjectURL); }, []);
  const complete = draft?.ready && draft.contact.name.trim() && draft.contact.email.trim() && draft.contact.message.trim();
  const brief = draft ? receiptText(draft) : '';
  const send = async () => {
    if (sending || draft.accepted) return;
    setSending(true);
    setStatus('');
    recordSubmission(draft.key);
    try {
      const { key, reference, createdAt, services, contact, interest } = draft;
      const response = await fetch('/api/receipts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, reference, createdAt, services, contact, interest }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (response.ok && result.status === 'accepted' && result.reference === reference) recordSubmission(key, true);
      else setStatus(result.error || 'We couldn’t confirm your submission. Please try again.');
    } catch {
      setStatus('We couldn’t confirm your submission. Your brief is still here. Try again or open an email draft.');
    } finally {
      setSending(false);
    }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(brief); setStatus('Brief copied. Ready to paste into your email.'); } catch { setStatus('Copy is unavailable. Download the text version instead.'); } };
  const download = () => {
    const url = URL.createObjectURL(new Blob([brief], { type: 'text/plain;charset=utf-8' })); downloads.current.add(url);
    const link = document.createElement('a'); link.href = url; link.download = `${draft.reference.toLowerCase()}-project-brief.txt`; link.click();
    setTimeout(() => { URL.revokeObjectURL(url); downloads.current.delete(url); }, 1000);
  };
  return <PageTransition><div className={styles.page}>
    <header className={styles.introduction}><span>SYRENA / PROJECT SLIP</span><h1 ref={heading} tabIndex={-1}>{complete ? <>Your receipt <em>is ready.</em></> : <>A good place <em>to begin.</em></>}</h1><p>{complete ? 'Keep your project slip for reference.' : 'There’s no completed receipt in this tab yet. Add your details or choose a few services to begin.'}</p></header>
    {complete ? <div className={styles.receiptLayout} data-motion-owned><ProjectReceipt draft={draft}/><aside className={styles.receiptTools}>
      <span className={styles.receiptLabel}>NEXT STOP / THE STUDIO</span><h2>Let’s make<br/><em>something.</em></h2>
      <p aria-live="polite">{draft.accepted ? `We’ve saved your brief. A receipt for ${draft.contact.email} has been queued.` : 'Send your brief to the studio and receive a confirmation at the email address on your slip.'}</p>
      <div className="receipt-actions">
        <button className="receipt-primary" type="button" disabled={sending || draft.accepted} onClick={send}>{draft.accepted ? 'Brief received ✓' : sending ? 'Sending…' : 'Send brief to studio ↗'}</button>
        {!draft.accepted && <a href={`mailto:hello@syrena.agency?subject=${encodeURIComponent(`A new idea from ${draft.contact.name} / ${draft.reference}`)}&body=${encodeURIComponent(brief)}`}>Open email draft ↗</a>}
        <button type="button" onClick={() => printReceipt(draft)}>Print / Save PDF</button><button type="button" onClick={copy}>Copy brief</button><button type="button" onClick={download}>Download .txt</button><Link to="/contact">Edit details</Link><Link to="/services#tin-counter">Edit services</Link>
      </div><p role="status" className={styles.fineprint}>{status}</p>
    </aside></div> : <div className={styles.emptyActions}><Link className={styles.submit} to="/contact">{draft ? 'Complete your details' : 'Start an open brief'} ↗</Link><Link to="/services#tin-counter">Choose services ↗</Link></div>}
  </div></PageTransition>;
}
