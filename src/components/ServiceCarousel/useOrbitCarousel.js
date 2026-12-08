import { useStudioMotion } from '../../context/studioMotion';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

const centerScale = 1.12;
const sideScale = 0.85;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = (value, length) => ((value % length) + length) % length;

export default function useOrbitCarousel(services, runwayRef) {
  const { enabled } = useStudioMotion();
  const activeRef = useRef(0), enteredRef = useRef(false);
  const trackRef = useRef(null);

  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const runway = runwayRef.current;
    const cards = [...track.children];
    const links = cards.map(card => card.querySelector('a'));
    const count = cards.length;
    const motion = { matches: !enabled };
    const scene = { offset: activeRef.current, intro: motion.matches || enteredRef.current ? 1 : 0 };
    let spacing = 350;
    let step = .5;
    const stage = runway.firstElementChild;
    const header = document.querySelector('nav[aria-label="Main navigation"]')?.closest('header');
    let layoutKey;
    let frame = 0;
    let entrance;
    let entered = enteredRef.current;
    let inView = false;
    let dead = false;

    function render() {
      const selected = wrap(Math.round(scene.offset), count);
      const radius = spacing / Math.sin(step);
      cards.forEach((card, index) => {
        const distance = wrap(index - scene.offset + count / 2, count) - count / 2;
        const proximity = Math.max(0, 1 - Math.abs(distance));
        const emphasis = proximity * proximity * (3 - 2 * proximity);
        const angle = distance * step;
        const edgeFade = clamp((2.72 - Math.abs(distance)) / .4, 0, 1);
        const entry = clamp(scene.intro * 1.5 - Math.abs(distance) * .16, 0, 1);
        gsap.set(card, {
          xPercent: -50,
          scale: sideScale + (centerScale - sideScale) * emphasis,
          transformOrigin: "50% 0%",
          x: Math.sin(angle) * radius,
          y: Math.abs(distance) * 9 + (1 - entry) * (38 + Math.abs(distance) * 12),
          z: (Math.cos(angle) - 1) * radius - (1 - entry) * 100,
          rotationY: motion.matches ? 0 : -angle * 180 / Math.PI,
          opacity: edgeFade * entry,
          visibility: edgeFade > 0 ? 'visible' : 'hidden',
        });
        card.dataset.active = String(selected === index);
        card.inert = edgeFade === 0;
        card.setAttribute('aria-hidden', String(edgeFade === 0));
        links[index].tabIndex = selected === index ? 0 : -1;
        if (selected === index) links[index].setAttribute('aria-current', 'true');
        else links[index].removeAttribute('aria-current');
      });
    }

    function updateScroll() {
      frame = 0;
      const inset = parseFloat(getComputedStyle(stage).top);
      const travel = runway.offsetHeight - stage.offsetHeight;
      const progress = clamp((inset - runway.getBoundingClientRect().top) / Math.max(1, travel), 0, 1);
      const offset = clamp(progress * count - .5, 0, count - 1);
      const index = Math.round(offset);
      scene.offset = motion.matches ? index : offset;
      if (index !== activeRef.current) {
        const focused = links.indexOf(document.activeElement);
        activeRef.current = index;
        setActive(index);
        if (focused >= 0) links[index].focus({ preventScroll: true });
      }
      track.dataset.index = String(index);
      render();
    }

    function scheduleScroll() {
      if (!frame) frame = requestAnimationFrame(updateScroll);
    }

    function resize(force = false) {
      const viewportWidth = runway.clientWidth;
      const inset = Math.ceil(header?.getBoundingClientRect().height || 0) + 8;
      const key = [viewportWidth, window.innerHeight, inset].join('/');
      if (!viewportWidth || (!force && key === layoutKey)) return;
      layoutKey = key;
      stage.style.setProperty('--carousel-inset', inset + 'px');
      track.style.zoom = '1';
      track.style.removeProperty('--card-height');
      const height = Math.ceil(Math.max(...cards.map(card => card.offsetHeight)));
      track.style.setProperty('--card-height', `${height}px`);
      track.style.height = `${Math.ceil(height * centerScale) + 52}px`;
      const controlsHeight = stage.offsetHeight - track.offsetHeight;
      const available = window.innerHeight - inset - controlsHeight - 16;
      track.style.zoom = String(Math.min(1, Math.max(1, available) / track.offsetHeight));
      const cardWidth = cards[0].offsetWidth;
      spacing = cardWidth * (viewportWidth < 600 ? .94 : 1.14);
      step = viewportWidth < 600 ? .48 : .52;
      updateScroll();
    }

    function visibility() {
      const paused = document.hidden || !inView;

      entrance?.paused(paused);
    }

    track.dataset.ready = 'true';
    window.addEventListener('scroll', scheduleScroll, { passive: true });
    const resizeViewport = () => resize();
    window.addEventListener('resize', resizeViewport);
    document.addEventListener('visibilitychange', visibility);
    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(runway);
    if (header) resizeObserver.observe(header);
    resize(true);
    document.fonts.ready.then(() => { if (!dead) resize(true); });
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !entered) {
        entered = true;enteredRef.current = true;
        if (motion.matches) { scene.intro = 1; render(); }
        else entrance = gsap.to(scene, { intro: 1, duration: .9, ease: 'power3.out', onUpdate: render });
      }
      visibility();
    }, { threshold: 0 });
    observer.observe(track);

    return () => {
      dead = true;
      entrance?.kill();
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', resizeViewport);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
      gsap.set(cards, { clearProps: 'transform,transformOrigin,opacity,visibility' });
      cards.forEach(card => { card.inert = false; card.removeAttribute('aria-hidden'); });
      delete track.dataset.ready;
    };
  }, [services, enabled, runwayRef]);

  return { trackRef, active };
}
