import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../../components/PageTransition/PageTransition';
import { useProjectDraft } from '../../context/projectDraft';
import ProjectReceipt from '../../components/ProjectReceipt/ProjectReceipt';
import { receiptText } from '../../components/ProjectReceipt/draft';
import styles from './Contact.module.css';

export default function ContactReceipt() {
  const { draft, printReceipt } = useProjectDraft(), [status, setStatus] = useState('');
  const heading = useRef(null), downloads = useRef(new Set());
  useEffect(() => { heading.current?.focus({ preventScroll: true }); const urls = downloads.current; return () => urls.forEach(URL.revokeObjectURL); }, []);
  const complete = draft?.ready && draft.contact.name.trim() && draft.contact.email.trim() && draft.contact.message.trim();
  const brief = draft ? receiptText(draft) : '';
  const copy = async () => { try { await navigator.clipboard.writeText(brief); setStatus('Brief copied. Ready to paste into your email.'); } catch { setStatus('Copy is unavailable. Download the text version instead.'); } };
  const download = () => {
    const url = URL.createObjectURL(new Blob([brief], { type: 'text/plain;charset=utf-8' })); downloads.current.add(url);
    const link = document.createElement('a'); link.href = url; link.download = `${draft.reference.toLowerCase()}-project-brief.txt`; link.click();
    setTimeout(() => { URL.revokeObjectURL(url); downloads.current.delete(url); }, 1000);
  };
  return <PageTransition><div className={styles.page}>
    <header className={styles.introduction}><span>SYRENA / PROJECT SLIP</span><h1 ref={heading} tabIndex={-1}>{complete ? <>Your receipt <em>is ready.</em></> : <>A good place <em>to begin.</em></>}</h1><p>{complete ? 'Nothing has been sent yet. Open your email draft, review it, and send when you’re ready.' : 'There’s no completed receipt in this tab yet. Add your details or choose a few services to begin.'}</p></header>
    {complete ? <div className={styles.receiptLayout} data-motion-owned><ProjectReceipt draft={draft}/><aside className={styles.receiptTools}>
      <span className={styles.receiptLabel}>NEXT STOP / YOUR EMAIL APP</span><h2>Let’s make<br/><em>something.</em></h2><p>Your services and message are included in the email body. You can save a PDF separately using Print.</p>
      <div className="receipt-actions"><a className="receipt-primary" href={`mailto:hello@syrena.agency?subject=${encodeURIComponent(`A new idea from ${draft.contact.name} / ${draft.reference}`)}&body=${encodeURIComponent(brief)}`}>Open email draft ↗</a><button type="button" onClick={() => printReceipt(draft)}>Print / Save PDF</button><button type="button" onClick={copy}>Copy brief</button><button type="button" onClick={download}>Download .txt</button><Link to="/contact">Edit details</Link><Link to="/services#tin-counter">Edit services</Link></div><p role="status" className={styles.fineprint}>{status}</p><p className={styles.fineprint}>If your email app doesn’t open, copy or download the brief and email hello@syrena.agency.</p>
    </aside></div> : <div className={styles.emptyActions}><Link className={styles.submit} to="/contact">{draft ? 'Complete your details' : 'Start an open brief'} ↗</Link><Link to="/services#tin-counter">Choose services ↗</Link></div>}
  </div></PageTransition>;
}
