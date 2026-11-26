import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const tapeRest = 'M103 48C155 47 151 96 120 102S75 87 86 73C107 47 158 120 137 135S88 121 74 145';
const tapeHover = 'M103 48C149 36 160 90 120 102S66 92 86 73C117 55 150 131 137 135S99 112 74 145';

// Decoration only: never captures input or writes tuning/receiver state.
export default function useBroadcastMotion(root, host, { enabled, reduced, power, phase, introComplete }) {
  const controls = useRef(null);
  const latest = useRef(null);
  const revealed = useRef(false);
  useEffect(() => {
    latest.current = { enabled, reduced, power, phase, introComplete };
    controls.current?.sync();
  }, [enabled, reduced, power, phase, introComplete]);

  useEffect(() => {
    const el = root.current, surface = host.current;
    if (!el || !surface) return;
    const q = selector => el.querySelector(selector);
    const all = selector => [...el.querySelectorAll(selector)];
    const monitor = q('[data-signal-monitor]');
    const collage = q('[data-collage-motion]');
    const cassette = q('[data-cassette-motion]');
    const tuner = q('[data-tuner-paper]');
    const spokes = q('[data-reel-spokes]');
    const tape = all('[data-tape-path]');
    const cards = all('[data-input-card]');
    const send = q('[data-send-motion]');
    const revealItems = all('[data-desk-reveal]');
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const desktop = matchMedia('(min-width: 760px)');
    const removeListeners = [];
    let roomVisible = false, deskVisible = false, active = false, stopped = false;
    let noiseLoop, glitchLoop, revealTimeline;
    let sync, reset;
    const ctx = gsap.context(() => {
      const quick = (node, key, duration = .45) => gsap.quickTo(node, key, { duration, ease: 'power3.out' });
      const collageX = quick(collage, 'x'), collageY = quick(collage, 'y'), collageR = quick(collage, 'rotation');
      const cassetteX = quick(cassette, 'x'), cassetteY = quick(cassette, 'y'), cassetteR = quick(cassette, 'rotation');
      const near = quick(monitor, '--proximity', .35);
      const movers = [collageX, collageY, collageR, cassetteX, cassetteY, cassetteR, near];
      noiseLoop = gsap.to(q('[data-signal-noise]'), { x: 4, y: -3, duration: .8, ease: 'steps(5)', repeat: -1, yoyo: true, paused: true });
      glitchLoop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 5.6 })
        .to(monitor, { '--glitch': 3, duration: .09, ease: 'steps(1)' })
        .to(monitor, { '--glitch': -2, duration: .09, ease: 'steps(1)' })
        .to(monitor, { '--glitch': 0, duration: .22, ease: 'power2.out' });
      const on = (node, name, fn) => { node.addEventListener(name, fn); removeListeners.push(() => node.removeEventListener(name, fn)); };
      const canMove = () => active && !document.hidden;
      const canPoint = e => canMove() && fine.matches && e.pointerType !== 'touch';
      const settleCollage = () => { if (active) movers.forEach(move => move(0)); };
      on(surface, 'pointermove', e => {
        if (!canPoint(e) || !desktop.matches || !roomVisible) return;
        const b = surface.getBoundingClientRect();
        const x = gsap.utils.clamp(-1, 1, (e.clientX - b.left) / b.width * 2 - 1);
        const y = gsap.utils.clamp(-1, 1, (e.clientY - b.top) / b.height * 2 - 1);
        collageX(x * 4); collageY(y * 4); collageR(x * 2);
        cassetteX(x * 2); cassetteY(y * 2); cassetteR(x);
        const m = monitor.getBoundingClientRect();
        near(Math.max(0, 1 - Math.hypot(e.clientX - m.x - m.width / 2, e.clientY - m.y - m.height / 2) / 260) * 2);
      });
      on(surface, 'pointerleave', settleCollage);
      const hoverTargets = [];
      cards.forEach(card => {
        const art = card.querySelector('[data-card-art]');
        const x = quick(card, '--card-rx'), y = quick(card, '--card-ry'), lift = quick(card, '--card-lift');
        const rotation = quick(art, 'rotation'), scale = quick(art, 'scale');
        movers.push(x, y, lift, rotation);
        const leave = () => { if (!active) return; x(0); y(0); lift(0); rotation(0); scale(1); };
        hoverTargets.push({ card, art, leave, tweens: [x, y, lift, rotation, scale] });
        on(card, 'pointermove', e => {
          if (!canPoint(e) || card.disabled) return;
          const b = card.getBoundingClientRect();
          x(gsap.utils.clamp(-3, 3, (e.clientY - b.y) / b.height * -6 + 3));
          y(gsap.utils.clamp(-3, 3, (e.clientX - b.x) / b.width * 6 - 3));
          lift(card.getAttribute('aria-pressed') === 'true' ? 0 : -6); rotation(-6); scale(1.04);
        });
        on(card, 'pointerleave', leave);
        on(card, 'focus', () => { if (canMove() && !card.disabled) { lift(card.getAttribute('aria-pressed') === 'true' ? 0 : -6); scale(1.04); } });
        on(card, 'blur', leave);
        on(card, 'click', leave);
      });
      const sendLift = quick(send, '--send-lift'), arrowX = quick(send.lastElementChild, 'x'), arrowY = quick(send.lastElementChild, 'y');
      const sendEnter = () => { if (canMove() && !send.disabled) { sendLift(-3); arrowX(3); arrowY(-3); } };
      const sendLeave = () => { if (!active) return; sendLift(0); arrowX(0); arrowY(0); };
      on(send, 'pointerenter', e => { if (canPoint(e)) sendEnter(); }); on(send, 'pointerleave', sendLeave);
      on(send, 'focus', sendEnter); on(send, 'blur', sendLeave);
      const reel = gsap.timeline({ paused: true }).to(spokes, { rotation: 85, svgOrigin: '66 62', duration: .7, ease: 'power2.out' }, 0)
        .to(tape, { attr: { d: tapeHover }, duration: .65, ease: 'sine.inOut' }, 0);
      on(tuner, 'pointerenter', e => { if (canPoint(e)) reel.play(); });
      on(tuner, 'pointerleave', () => { if (active) reel.reverse(); });
      reset = () => {
        [...movers, sendLift, arrowX, arrowY, ...hoverTargets.flatMap(item => item.tweens)].forEach(move => move.tween.pause());
        gsap.set([collage, cassette], { x: 0, y: 0, rotation: 0 });
        gsap.set(monitor, { '--glitch': 0, '--proximity': 0 });
        hoverTargets.forEach(({ card, art }) => { gsap.set(card, { '--card-rx': 0, '--card-ry': 0, '--card-lift': 0 }); gsap.set(art, { rotation: 0, scale: 1 }); });
        gsap.set(send, { '--send-lift': 0 }); gsap.set(send.lastElementChild, { x: 0, y: 0 });
        reel.progress(0).pause(); gsap.set(tape, { attr: { d: tapeRest } });
      };
      sync = () => {
        if (stopped) return;
        const state = latest.current;
        const permitted = state.enabled && !state.reduced && state.introComplete;
        active = permitted && state.power && state.phase === 'listening' && !document.hidden && (roomVisible || deskVisible);
        const signalActive = active && roomVisible && desktop.matches;
        noiseLoop.paused(!signalActive); glitchLoop.paused(!signalActive);
        if (!active || !fine.matches) reset();
        if (!permitted) {
          noiseLoop.progress(0).pause(); glitchLoop.progress(0).pause();
          revealTimeline?.progress(1).pause();
          gsap.set(revealItems, { '--reveal-y': 0, opacity: 1 });
          // A paused/reduced first visit shows everything without a later surprise entrance.
          if (state.introComplete) revealed.current = true;
        } else if (active && deskVisible && !revealed.current) {
          revealed.current = true;
          revealTimeline = gsap.fromTo(revealItems, { '--reveal-y': 14, opacity: 0 }, { '--reveal-y': 0, opacity: 1, duration: .42, stagger: .035, ease: 'power2.out' });
        } else if (revealTimeline?.isActive() && !active) revealTimeline.progress(1).pause();
        el.dataset.decorationMotion = active ? 'playing' : 'paused';
      };
      on(document, 'visibilitychange', () => controls.current?.sync());
      on(fine, 'change', () => controls.current?.sync());
      on(desktop, 'change', () => { settleCollage(); controls.current?.sync(); });
    }, el);
    // Context.add captures tweens created after setup (observers / media changes).
    ctx.add('sync', sync);
    controls.current = { sync: ctx.sync };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.target === surface) roomVisible = entry.isIntersecting; else deskVisible = entry.isIntersecting; });
      ctx.sync();
    }, { threshold: .08 });
    observer.observe(surface); observer.observe(q('[data-broadcast-desk]'));
    ctx.sync();
    return () => {
      stopped = true; observer.disconnect(); removeListeners.forEach(remove => remove());
      controls.current = null; ctx.revert(); delete el.dataset.decorationMotion;
    };
  }, [root, host]);
}
