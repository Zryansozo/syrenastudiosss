import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStudioMotion } from '../context/studioMotion';

gsap.registerPlugin(ScrollTrigger);
const candidates = '[data-reveal],h1,h2,h3,p,.studio-eyebrow,.studio-action,form > label,form button[type="submit"],details';
const owned = '[data-motion-owned],dialog,[aria-live],[role="status"],[data-reveal="none"]';

export default function useElementReveals(root, routeKey) {
  const { enabled, introComplete } = useStudioMotion();
  useLayoutEffect(() => {
    const container = root.current;
    if (!container || !enabled || !introComplete) return;
    let disposed = false, frame = 0, refreshFrame = 0;
    const animations = new Map();
    const context = gsap.context(() => {}, container);
    function discover() {
      if (disposed) return;
      let changed = false;
      for (const [element, animation] of animations) {
        if (!container.contains(element)) { animation.scrollTrigger?.kill(); animation.kill(); animations.delete(element); changed = true; }
      }
      const groups = new Map();
      context.add(() => {
        for (const element of container.querySelectorAll(candidates)) {
          if (animations.has(element) || element.closest(owned) || element.closest('[hidden]')) continue;
          // An artwork/card is one reveal unit; its internal interaction owns its transforms.
          if (element.parentElement.closest('[data-reveal]') || (!element.hasAttribute('data-reveal') && element.querySelector('[data-reveal]'))) continue;
          if (element.closest('details') && element.tagName !== 'DETAILS') continue;
          if (element.closest('[aria-hidden="true"]') && !element.hasAttribute('data-reveal')) continue;
          const r = element.getBoundingClientRect();
          if (!r.width || !r.height || r.bottom < 0 || getComputedStyle(element).position === 'fixed') continue;
          const group = element.closest('[data-reveal-group],section,header,footer') || container;
          const previous = groups.get(group);
          const index = previous && Math.abs(previous.top-r.top) < 220 ? (previous.index+1)%5 : 0;
          groups.set(group, { top:r.top, index });
          const kind = element.dataset.reveal || (/^H[123]$/.test(element.tagName) ? 'heading' : element.tagName==='DETAILS' ? 'card' : 'copy');
          const art = kind === 'art' || kind === 'card', strip = kind === 'strip';
          const compact = innerWidth < 760;
          const y = Number(gsap.getProperty(element,'y')) || 0;
          const rotation = Number(gsap.getProperty(element,'rotation')) || 0;
          const scale = Number(gsap.getProperty(element,'scale')) || 1;
          element.dataset.revealState='waiting';
          const animation = gsap.fromTo(element,
            { opacity:0, y:y+(compact ? 25 : art ? 65 : 35), scale: art ? scale*.94 : scale, rotation:rotation+(strip ? -3 : art ? (index%2 ? 2 : -2) : 0) },
            { opacity:1, y, scale, rotation, duration: (art || strip) ? .85 : .65, delay: index * (compact ? .055 : .085), ease: (art || strip) ? 'back.out(1.15)' : 'power3.out',
              onStart:()=>{element.dataset.revealState='entering';},
              onComplete:()=>{element.dataset.revealState='complete';},
              clearProps:'opacity,transform', scrollTrigger:{trigger:element,start:'top 92%',once:true} });
          animations.set(element,animation); changed = true;
        }
      });
      if (changed) ScrollTrigger.refresh();
    }
    const revealFocus = e => { for(const [element,animation] of animations) if(element===e.target||element.contains(e.target)){animation.progress(1);animation.scrollTrigger?.kill();} };
    const refresh = () => { cancelAnimationFrame(refreshFrame);refreshFrame=requestAnimationFrame(()=>{if(!disposed)ScrollTrigger.refresh();}); };
    const observer = new MutationObserver(records => {
      if(records.some(record=>record.addedNodes.length || record.removedNodes.length)){cancelAnimationFrame(frame);frame=requestAnimationFrame(discover);}
    });
    discover();observer.observe(container,{childList:true,subtree:true});
    container.addEventListener('focusin',revealFocus);container.addEventListener('load',refresh,true);container.addEventListener('toggle',refresh,true);
    return () => { disposed=true;observer.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(refreshFrame);container.removeEventListener('focusin',revealFocus);container.removeEventListener('load',refresh,true);container.removeEventListener('toggle',refresh,true);context.revert();for(const element of animations.keys())delete element.dataset.revealState; };
  }, [root, routeKey, enabled, introComplete]);
}
