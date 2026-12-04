import { draftServices } from './draft';
import './ProjectReceipt.css';

export default function ProjectReceipt({ draft, showContact = true }) {
  const services = draftServices(draft);
  return <article className="project-receipt" aria-label="Your project receipt">
    <header><span className="receipt-eyebrow">A GOOD IDEA, ON PAPER.</span><strong className="receipt-wordmark">SYRENA</strong><em>Studio / Fish Market</em><span className="receipt-stamp" data-receipt-stamp>PROJECT SLIP</span></header>
    <dl className="receipt-meta"><div><dt>Reference</dt><dd>{draft.reference}</dd></div><div><dt>Issued</dt><dd>{new Date(draft.createdAt).toLocaleDateString('en-GB')}</dd></div></dl>
    <h2>Your creative ingredients</h2>
    {services.length ? <ol className="receipt-lines">{services.map((item, index) => <li key={item.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{item.title}</strong><p>{item.tags.join(' / ')}</p></div></li>)}</ol> : <p className="receipt-open">Open brief — help me choose.</p>}
    <div className="receipt-count"><span>Services selected</span><strong>{String(services.length).padStart(2, '0')}</strong></div>
    {draft.interest && <div className="receipt-note"><h3>Interest note</h3><p>{draft.interest}</p></div>}
    {showContact && <section className="receipt-contact" aria-label="Contact details and message"><h3>From your side of the counter</h3><dl>{[['name','Name'],['email','Email'],['phone','Phone (optional)']].map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{draft.contact[key] || '—'}</dd></div>)}</dl><h3>Your message</h3><p className="receipt-message">{draft.contact.message || 'Your idea goes here.'}</p></section>}
    <footer><span className="receipt-barcode" aria-hidden="true"/><p>Project brief only.<br/>Scope, fees and timing are agreed separately.</p><strong>STAY CURIOUS. BRING IDEAS.</strong></footer>
  </article>;
}
