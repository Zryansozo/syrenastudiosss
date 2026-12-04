import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { useProjectDraft } from '../../context/projectDraft';
import { useStudioMotion } from '../../context/studioMotion';
import { useLenis } from '../../context/SmoothScrollContext';
import ProjectReceipt from './ProjectReceipt';

export default function ReceiptPreview({ onClose }) {
  const dialog = useRef(null), { draft, printReceipt } = useProjectDraft();
  const { enabled } = useStudioMotion(), { lenis } = useLenis();
  useEffect(() => {
    const previous = document.activeElement, element = dialog.current;
    const overflow = document.body.style.overflow;
    element.showModal(); lenis?.stop(); document.body.style.overflow = 'hidden';
    return () => { element.close(); document.body.style.overflow = overflow; lenis?.start(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [lenis]);
  useLayoutEffect(() => {
    if (!enabled) return;
    const context = gsap.context(() => {
      gsap.timeline().from('.receipt-feed .project-receipt', { y: -85, opacity: 0, duration: .65, ease: 'power2.out' })
        .from('[data-receipt-stamp]', { scale: 1.5, rotation: -16, opacity: 0, duration: .24, ease: 'back.out(1.4)' }, .55);
    }, dialog);
    return () => context.revert();
  }, [enabled]);
  return <dialog ref={dialog} className="receipt-dialog" aria-labelledby="receipt-preview-title" onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }} data-motion-owned data-lenis-prevent>
    <div className="receipt-dialog-top"><div><small>FRESH FROM THE COUNTER</small><h2 id="receipt-preview-title">One good beginning.</h2></div><button type="button" onClick={onClose} aria-label="Close receipt preview" autoFocus>×</button></div>
    <div className="receipt-printer" aria-hidden="true"><span>SYRENA / IDEA PRINTER</span><i/></div>
    <div className="receipt-feed"><ProjectReceipt draft={draft} showContact={false}/></div>
    <div className="receipt-actions"><Link className="receipt-primary" to="/contact" onClick={onClose}>Continue to Contact ↗</Link><button type="button" onClick={() => printReceipt(draft, false)}>Print / Save PDF</button><button type="button" onClick={onClose}>Edit selections</button></div>
  </dialog>;
}
