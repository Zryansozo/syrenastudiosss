import { useStudioMotion } from '../../context/studioMotion';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = (value, length) => ((value % length) + length) % length;

export default function useOrbitCarousel(services) {
  const { enabled } = useStudioMotion();
  const activeRef = useRef(0), enteredRef = useRef(false);
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const rail = railRef.current;
    const cards = [...track.children];
    const links = cards.map(card => card.querySelector('a'));
    const count = cards.length;
    const motion = { matches: !enabled };
    const scene = { offset: activeRef.current, intro: motion.matches || enteredRef.current ? 1 : 0 };
    let spacing = 350;
    let step = .5;
    let width = 0;
    let tween;
    let entrance;
    let drag;
    let wheelTimer;
    let suppressClickUntil = 0;
    let entered = enteredRef.current;
    let inView = false;
    let dead = false;

    function render() {
      const selected = wrap(Math.round(scene.offset), count);
      const radius = spacing / Math.sin(step);
      cards.forEach((card, index) => {
        const distance = wrap(index - scene.offset + count / 2, count) - count / 2;
        const angle = distance * step;
        const edgeFade = clamp((2.72 - Math.abs(distance)) / .4, 0, 1);
        const entry = clamp(scene.intro * 1.5 - Math.abs(distance) * .16, 0, 1);
        gsap.set(card, {
          xPercent: -50,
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

    function commit(focusCard = false) {
      scene.offset = wrap(Math.round(scene.offset), count);
      const index = scene.offset;
      setActive(index);activeRef.current = index;
      rail.value = String(index / (count - 1) * 1000);
      rail.style.setProperty('--progress', `${index / (count - 1) * 100}%`);
      rail.setAttribute('aria-valuetext', `${index + 1} of ${count}: ${services[index].title.join(' ')}`);
      track.dataset.index = String(index);
      delete track.dataset.moving;
      render();
      if (focusCard) links[index].focus({ preventScroll: true });
    }

    function stop() { tween?.kill(); tween = null; clearTimeout(wheelTimer); }

    function snap(destination, focusCard = false) {
      stop();
      if (motion.matches || !inView || document.hidden) { scene.offset = destination; commit(focusCard); return; }
      track.dataset.moving = 'true';
      tween = gsap.to(scene, {
        offset: destination, duration: clamp(.5 + Math.abs(destination - scene.offset) * .12, .5, .95), ease: 'power3.out',
        onUpdate: render, onComplete: () => { tween = null; commit(focusCard); },
      });
    }

    function nearestCycle(index) {
      return scene.offset + wrap(index - scene.offset + count / 2, count) - count / 2;
    }

    function release() {
      const previous = drag;
      drag = null;
      delete track.dataset.dragging;
      if (previous && track.hasPointerCapture(previous.id)) track.releasePointerCapture(previous.id);
      return previous;
    }

    function down(event) {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      stop();
      suppressClickUntil = 0;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: scene.offset,
        lastX: event.clientX, time: event.timeStamp, speed: 0, moved: false, touch: event.pointerType === 'touch' };
    }

    function move(event) {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 8) return;
        if (drag.touch && Math.abs(dy) > Math.abs(dx)) { release(); snap(Math.round(scene.offset)); return; }
        drag.moved = true;
        track.setPointerCapture(event.pointerId);
        track.dataset.dragging = 'true';
        entrance?.progress(1);
      }
      event.preventDefault();
      const speed = (drag.lastX - event.clientX) / Math.max(8, event.timeStamp - drag.time) * 1000 / spacing;
      drag.speed = clamp(drag.speed * .35 + speed * .65, -6, 6);
      drag.lastX = event.clientX;
      drag.time = event.timeStamp;
      scene.offset = drag.start - dx / spacing;
      render();
    }

    function end(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const previous = release();
      if (previous.moved) {
        suppressClickUntil = performance.now() + 500;
        const speed = event.type !== 'pointercancel' && event.timeStamp - previous.time < 140 ? previous.speed : 0;
        snap(Math.round(scene.offset + (motion.matches ? 0 : clamp(speed * .22, -1.3, 1.3))));
      } else if (Math.abs(scene.offset - Math.round(scene.offset)) > .001) snap(Math.round(scene.offset));
    }

    function lostCapture(event) {
      // Ignore the bubbling lost event when implicit touch capture transfers from a link.
      if (event.target === track && drag) end({ pointerId: drag.id, type: 'pointercancel', timeStamp: event.timeStamp });
    }

    function click(event) {
      if (event.detail !== 0 && performance.now() < suppressClickUntil) {
        event.preventDefault(); event.stopPropagation();
      }
    }

    function keys(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const current = Math.round(scene.offset);
      const destinations = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: nearestCycle(0), End: nearestCycle(count - 1) };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      release();
      entrance?.progress(1);
      snap(destinations[event.key], event.target.closest('a') !== null);
    }

    function wheel(event) {
      if (event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
      event.preventDefault();
      stop(); release(); entrance?.progress(1);
      const delta = event.deltaX || event.deltaY;
      scene.offset += clamp(delta * (event.deltaMode === 1 ? 16 : 1) / spacing, -1, 1);
      render();
      wheelTimer = setTimeout(() => snap(Math.round(scene.offset)), 150);
    }

    function railInput() {
      release(); entrance?.progress(1);
      const index = Math.round(Number(rail.value) / 1000 * (count - 1));
      snap(nearestCycle(index));
    }

    function railKeys(event) {
      const current = wrap(Math.round(scene.offset), count);
      let index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') index = Math.min(count - 1, current + 1);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') index = Math.max(0, current - 1);
      if (event.key === 'Home') index = 0;
      if (event.key === 'End') index = count - 1;
      if (index === undefined) return;
      event.preventDefault(); snap(nearestCycle(index));
    }

    function resize(force = false) {
      const nextWidth = track.clientWidth;
      if (!nextWidth || (!force && nextWidth === width)) return;
      width = nextWidth;
      stop(); release();
      track.style.removeProperty('--card-height');
      const height = Math.ceil(Math.max(...cards.map(card => card.offsetHeight)));
      track.style.setProperty('--card-height', `${height}px`);
      track.style.height = `${height + 100}px`;
      const cardWidth = cards[0].offsetWidth;
      spacing = cardWidth * (width < 600 ? .94 : 1.14);
      step = width < 600 ? .48 : .52;
      commit();
    }

    function visibility() {
      const paused = document.hidden || !inView;
      tween?.paused(paused);
      entrance?.paused(paused);
    }

    const preventDrag = event => event.preventDefault();
    const events = { pointerdown: down, pointermove: move, pointercancel: end, lostpointercapture: lostCapture, keydown: keys, dragstart: preventDrag };
    track.dataset.ready = 'true';
    Object.entries(events).forEach(([name, handler]) => track.addEventListener(name, handler));
    track.addEventListener('click', click, true);
    track.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointerup', end);
    rail.addEventListener('input', railInput);
    rail.addEventListener('keydown', railKeys);

    document.addEventListener('visibilitychange', visibility);
    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(track);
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
      stop(); entrance?.kill(); release(); observer.disconnect(); resizeObserver.disconnect();
      Object.entries(events).forEach(([name, handler]) => track.removeEventListener(name, handler));
      track.removeEventListener('click', click, true);
      track.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerup', end);
      rail.removeEventListener('input', railInput);
      rail.removeEventListener('keydown', railKeys);

      document.removeEventListener('visibilitychange', visibility);
      gsap.set(cards, { clearProps: 'transform,opacity,visibility' });
      cards.forEach(card => { card.inert = false; card.removeAttribute('aria-hidden'); });
      delete track.dataset.ready;
    };
  }, [services, enabled]);

  return { trackRef, railRef, active };
}
