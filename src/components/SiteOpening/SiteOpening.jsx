import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useStudioMotion } from '../../context/studioMotion';
import { useLenis } from '../../context/SmoothScrollContext';
import './SiteOpening.css';

export default function SiteOpening() {
  const { introComplete, finishIntro, pageReady, enabled } = useStudioMotion();
  const { lenis } = useLenis();
  const overlay = useRef(null), word = useRef(null);
  useLayoutEffect(() => {
    if (introComplete || !enabled) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; lenis?.stop();
    const skip = e => { if (e.key === 'Escape') finishIntro(); };
    window.addEventListener('keydown', skip);
    // Loading failures must never trap someone behind the opening.
    const timeout = setTimeout(finishIntro, 5000);
    return () => { clearTimeout(timeout); window.removeEventListener('keydown', skip); document.body.style.overflow = previous; lenis?.start(); };
  }, [introComplete, enabled, finishIntro, lenis]);

  useLayoutEffect(() => {
    if (introComplete || !pageReady || !enabled) return;
    let disposed = false, timeline, context;
    const target = document.querySelector('[data-nav-wordmark]');
    if (!target) { finishIntro(); return; }
    const resize = () => finishIntro();
    window.addEventListener('resize', resize);
    let fontTimeout;
    Promise.race([document.fonts.ready, new Promise(resolve => { fontTimeout = setTimeout(resolve, 700); })]).then(() => {
      clearTimeout(fontTimeout);
      if (disposed || !word.current) return;
      const r = target.getBoundingClientRect(), computed = getComputedStyle(target);
      const scale = Math.min(innerWidth * .78 / r.width, innerHeight * .22 / r.height, 5.5);
      context = gsap.context(() => {
        gsap.set(word.current, { autoRound:false, fontFamily: computed.fontFamily, fontWeight: computed.fontWeight, fontSize: computed.fontSize, lineHeight: computed.lineHeight, letterSpacing: computed.letterSpacing, width: r.width, height: r.height, transformOrigin: '0 0', x: (innerWidth-r.width*scale)/2, y: (innerHeight-r.height*scale)/2, scale, opacity: 0, color: '#f2ead6' });
        gsap.set(target, { opacity: 0 });
        const links = document.querySelectorAll('[data-nav-enter]');
        gsap.set(links, { opacity: 0, y: 10 });
        timeline = gsap.timeline({ onComplete: finishIntro });
        timeline.to(word.current, { opacity: 1, duration: .35, ease: 'power2.out' })
          .to(word.current, { x: r.left, y: r.top, scale: 1, color: computed.color, duration: 1.15, ease: 'power3.inOut' }, .65)
          .to('.site-opening-backdrop', { opacity: 0, duration: .6 }, 1.25)
          .set(target, { opacity: 1 }, 1.9)
          .set(word.current, { opacity: 0 }, 1.9)
          .to(links, { opacity: 1, y: 0, duration: .35, stagger: .06, ease: 'power2.out' }, 1.75);
      });
    });
    return () => { disposed = true; clearTimeout(fontTimeout); timeline?.kill(); context?.revert(); window.removeEventListener('resize', resize); };
  }, [introComplete, pageReady, enabled, finishIntro]);
  if (introComplete) return null;
  return <div ref={overlay} className="site-opening" data-site-opening role="dialog" aria-modal="true" aria-label="Welcome to Syrena">
    <div className="site-opening-backdrop" aria-hidden="true" />
    <div ref={word} className="site-opening-word" aria-hidden="true">SYRENA</div>
    <button className="site-opening-skip" onClick={finishIntro}>Skip intro <span aria-hidden="true"> / ESC</span></button>
  </div>;
}
