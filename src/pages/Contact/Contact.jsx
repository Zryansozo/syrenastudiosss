import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageTransition from '../../components/PageTransition/PageTransition';
import { useProjectDraft } from '../../context/projectDraft';
import ProjectReceipt from '../../components/ProjectReceipt/ProjectReceipt';
import { draftServices } from '../../components/ProjectReceipt/draft';
import styles from './Contact.module.css';

export default function Contact() {
  const [params] = useSearchParams(), navigate = useNavigate();
  const { draft, ensureDraft, updateContact, setInterest, prepareReceipt } = useProjectDraft();
  const interest = params.get('interest');
  useEffect(() => { ensureDraft(); if (interest) setInterest(interest); }, [ensureDraft, setInterest, interest]);
  const update = event => updateContact(event.target.name, event.target.value);
  const submit = event => { event.preventDefault(); prepareReceipt(); navigate('/contact/receipt'); };
  return <PageTransition><div className={styles.page}>
    <header className={styles.introduction}><span>FROM THE COUNTER TO THE STUDIO</span><h1>Bring your <em>good idea.</em></h1><p>A few details from you. A little possibility from us.</p></header>
    {draft && <div className={styles.contactLayout}>
      <section className={styles.card} aria-labelledby="contact-title">
        <div className={styles.contactInfo}><h2 id="contact-title">Tell us what’s on your mind.</h2><p>Or write to <a href="mailto:hello@syrena.agency">hello@syrena.agency ↗</a></p></div>
        <div className={styles.selectionSummary}><strong>Your project slip / {draft.services.length} services</strong><p>{draftServices(draft).map(item => item.title).join(' · ') || 'Open brief — help me choose.'}</p><Link to="/services#tin-counter">Edit services ↗</Link></div>
        <form className={styles.form} onSubmit={submit}>
          <div className={styles.fieldGrid}>
            <label>NAME<input name="name" value={draft.contact.name} onChange={update} autoComplete="name" required maxLength={100}/></label>
            <label>EMAIL<input name="email" type="email" value={draft.contact.email} onChange={update} autoComplete="email" required maxLength={150}/></label>
          </div>
          <label>PHONE NUMBER <span className={styles.optional}>(optional)</span><input name="phone" type="tel" value={draft.contact.phone} onChange={update} autoComplete="tel" maxLength={40}/></label>
          <label>MESSAGE<textarea name="message" value={draft.contact.message} onChange={update} required rows={8} maxLength={2000}/></label>
          <button type="submit" className={styles.submit}>CREATE MY RECEIPT ↗</button>
          <p className={styles.fineprint}>Review your receipt, then send it through your email app. Nothing is sent by this form.</p>
        </form>
      </section>
      <aside className={styles.liveReceipt} aria-label="Live receipt preview" data-motion-owned><div className={styles.receiptLabel}>YOUR IDEA, TAKING SHAPE ↓</div><ProjectReceipt draft={draft}/></aside>
      <details className={styles.mobileReceipt} data-motion-owned><summary>Preview your receipt ↓</summary><ProjectReceipt draft={draft}/></details>
    </div>}
  </div></PageTransition>;
}
