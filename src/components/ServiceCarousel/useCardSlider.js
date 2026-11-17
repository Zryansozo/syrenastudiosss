import { useEffect, useRef, useState } from 'react';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function useCardSlider() {
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const [position, setPosition] = useState({ first: 1, last: 3, active: 1 });

  useEffect(() => {
    const track = trackRef.current;
    const rail = railRef.current;
    if (!track || !rail) return;
    const cards = [...track.children];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let drag = { active: false, moved: false };
    let animation = 0;
    let updateFrame = 0;
    let settleTimer;
    let leanTimer;
    let railActive = false;
    let lastScroll = track.scrollLeft;
    let lastScrollTime = performance.now();

    const maximum = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const points = () => [...new Set(cards.map(card =>
      Math.round(clamp(card.offsetLeft - cards[0].offsetLeft, 0, maximum())),
    ))];
    const nearest = (value) => points().reduce((best, point) =>
      Math.abs(point - value) < Math.abs(best - value) ? point : best, 0);

    const stopAnimation = () => {
      cancelAnimationFrame(animation);
      animation = 0;
      delete track.dataset.free;
    };

    const animateTo = (target) => {
      stopAnimation();
      clearTimeout(settleTimer);
      const start = track.scrollLeft;
      const end = clamp(target, 0, maximum());
      if (motion.matches || Math.abs(end - start) < 1) {
        track.scrollLeft = end;
        return;
      }
      track.dataset.free = 'true';
      const began = performance.now();
      const duration = clamp(280 + Math.abs(end - start) * .25, 300, 650);
      const tick = (now) => {
        const progress = Math.min(1, (now - began) / duration);
        track.scrollLeft = start + (end - start) * (1 - (1 - progress) ** 3);
        if (progress < 1) animation = requestAnimationFrame(tick);
        else {
          animation = 0;
          delete track.dataset.free;
        }
      };
      animation = requestAnimationFrame(tick);
    };

    const update = () => {
      updateFrame = 0;
      const scroll = track.scrollLeft;
      const width = track.clientWidth;
      const origin = cards[0].offsetLeft;
      const left = card => card.offsetLeft - origin;
      const first = cards.findIndex(card => left(card) + card.offsetWidth > scroll + 20);
      const last = cards.findLastIndex(card => left(card) < scroll + width - 20);
      const center = scroll + width / 2;
      const active = cards.reduce((best, card, index) =>
        Math.abs(left(card) + card.offsetWidth / 2 - center) <
        Math.abs(left(cards[best]) + cards[best].offsetWidth / 2 - center) ? index : best, 0);
      const next = { first: Math.max(1, first + 1), last: Math.max(1, last + 1), active };
      setPosition(current => Object.keys(next).every(key => current[key] === next[key]) ? current : next);
      const progress = maximum() ? clamp(scroll / maximum(), 0, 1) : 0;
      rail.value = String(Math.round(progress * 1000));
      rail.style.setProperty('--progress', `${progress * 100}%`);
      rail.setAttribute('aria-valuetext', `Showing services ${next.first} to ${next.last} of ${cards.length}`);
      rail.disabled = maximum() < 1;

      const now = performance.now();
      const velocity = (scroll - lastScroll) / Math.max(16, now - lastScrollTime);
      if (!motion.matches) {
        const strength = window.matchMedia('(pointer: coarse)').matches ? .4 : 1;
        track.style.setProperty('--slide-lean', `${clamp(-velocity * .6, -1.8, 1.8) * strength}deg`);
      }
      lastScroll = scroll;
      lastScrollTime = now;
      clearTimeout(leanTimer);
      leanTimer = setTimeout(() => track.style.setProperty('--slide-lean', '0deg'), 120);
    };

    const onScroll = () => {
      if (!updateFrame) updateFrame = requestAnimationFrame(update);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (!animation && !drag.active && !railActive) animateTo(nearest(track.scrollLeft));
      }, 160);
    };

    const onPointerDown = (event) => {
      if (event.button !== 0 || (drag.active && drag.id !== event.pointerId)) return;
      stopAnimation();
      clearTimeout(settleTimer);
      drag = {
        active: true, moved: false, id: event.pointerId,
        x: event.clientX, y: event.clientY, scroll: track.scrollLeft,
        lastX: event.clientX, time: performance.now(), velocity: 0,
        custom: event.pointerType !== 'touch',
      };
    };

    const onPointerMove = (event) => {
      if (!drag.active || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      // Touch keeps browser-native momentum and vertical page scrolling.
      if (!drag.custom || !drag.moved) return;
      if (!track.hasPointerCapture(event.pointerId)) track.setPointerCapture(event.pointerId);
      event.preventDefault();
      track.dataset.dragging = 'true';
      track.dataset.free = 'true';
      const now = performance.now();
      const velocity = (drag.lastX - event.clientX) / Math.max(8, now - drag.time);
      drag.velocity = drag.velocity * .35 + velocity * .65;
      drag.lastX = event.clientX;
      drag.time = now;
      track.scrollLeft = clamp(drag.scroll - dx, 0, maximum());
    };

    const onPointerEnd = (event) => {
      if (!drag.active || drag.id !== event.pointerId) return;
      drag.active = false;
      delete track.dataset.dragging;
      delete track.dataset.free;
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
      if (drag.custom && drag.moved) {
        const velocity = event.type === 'pointercancel' || performance.now() - drag.time > 100 ? 0 : drag.velocity;
        const travel = motion.matches ? 0 : clamp(velocity * 220, -track.clientWidth * .85, track.clientWidth * .85);
        animateTo(nearest(track.scrollLeft + travel));
      }
    };

    const onClick = (event) => {
      if (event.detail === 0 || !drag.moved) return;
      event.preventDefault();
      event.stopPropagation();
      drag.moved = false;
    };

    const onKeyDown = (event) => {
      const snapPoints = points();
      let target;
      if (event.key === 'ArrowRight') target = snapPoints.find(point => point > track.scrollLeft + 2) ?? maximum();
      if (event.key === 'ArrowLeft') target = snapPoints.findLast(point => point < track.scrollLeft - 2) ?? 0;
      if (event.key === 'Home') target = 0;
      if (event.key === 'End') target = maximum();
      if (target === undefined) return;
      event.preventDefault();
      animateTo(target);
    };

    const onRailStart = () => {
      stopAnimation();
      clearTimeout(settleTimer);
      railActive = true;
      track.dataset.free = 'true';
    };
    const onRailInput = () => {
      track.dataset.free = 'true';
      track.scrollLeft = Number(rail.value) / 1000 * maximum();
    };
    const onRailEnd = () => {
      if (!railActive) return;
      railActive = false;
      animateTo(nearest(track.scrollLeft));
    };
    const onWheel = () => {
      stopAnimation();
      drag.active = false;
      delete track.dataset.dragging;
    };
    const onDragStart = event => event.preventDefault();
    const onMotionChange = () => {
      stopAnimation();
      track.style.setProperty('--slide-lean', '0deg');
    };
    const resize = new ResizeObserver(() => {
      stopAnimation();
      update();
    });
    resize.observe(track);
    cards.forEach(card => resize.observe(card));
    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('pointerdown', onPointerDown);
    track.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    track.addEventListener('pointercancel', onPointerEnd);
    track.addEventListener('click', onClick, true);
    track.addEventListener('keydown', onKeyDown);
    track.addEventListener('wheel', onWheel, { passive: true });
    track.addEventListener('dragstart', onDragStart);
    rail.addEventListener('pointerdown', onRailStart);
    rail.addEventListener('input', onRailInput);
    rail.addEventListener('keydown', onKeyDown);
    rail.addEventListener('blur', onRailEnd);
    rail.addEventListener('pointercancel', onRailEnd);
    window.addEventListener('pointerup', onRailEnd);
    motion.addEventListener('change', onMotionChange);
    update();
    return () => {
      stopAnimation();
      cancelAnimationFrame(updateFrame);
      clearTimeout(settleTimer);
      clearTimeout(leanTimer);
      resize.disconnect();
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('pointerdown', onPointerDown);
      track.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      track.removeEventListener('pointercancel', onPointerEnd);
      track.removeEventListener('click', onClick, true);
      track.removeEventListener('keydown', onKeyDown);
      track.removeEventListener('wheel', onWheel);
      track.removeEventListener('dragstart', onDragStart);
      rail.removeEventListener('pointerdown', onRailStart);
      rail.removeEventListener('input', onRailInput);
      rail.removeEventListener('keydown', onKeyDown);
      rail.removeEventListener('blur', onRailEnd);
      rail.removeEventListener('pointercancel', onRailEnd);
      window.removeEventListener('pointerup', onRailEnd);
      motion.removeEventListener('change', onMotionChange);
    };
  }, []);

  return { trackRef, railRef, position };
}
