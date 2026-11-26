import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useSmoothScroll } from '../../context/SmoothScrollContext';
import styles from './AfterHoursTheatre.module.css';

const cues = [
  { words: ['SIGNAL RECEIVED.'], spoken: 'Signal received.', start: 2.1, end: 3.5, x: '50%', y: '50%', mark: 'cross', kind: 'distant' },
  { words: ['NOT EVERYTHING', 'WORTH SEEING'], spoken: 'Not everything worth seeing.', start: 3.65, end: 5.6, x: '47%', y: '52%', mark: 'cross', kind: 'monument' },
  { words: ['MAKES IT', 'ON AIR.'], spoken: 'Makes it on air.', start: 5.75, end: 7.3, x: '57%', y: '48%', mark: 'underline', kind: 'statement' },
  { words: ['SYRENA', 'THE UNBROADCAST.'], spoken: 'Syrena — The Unbroadcast.', start: 7.45, end: 9.4, x: '50%', y: '50%', mark: 'cross', kind: 'identity' },
  { words: ['Stay curious.'], spoken: 'Stay curious.', start: 9.55, end: 11, x: '50%', y: '50%', mark: 'orbit', kind: 'script' },
];

function Marker({ kind }) {
  return <svg className={styles.marker} viewBox="0 0 600 300" preserveAspectRatio="none" fill="none" aria-hidden="true">
    {kind === 'cross' ? <path pathLength="1" d="M15 55V15H60M540 15H585V55M15 245V285H60M540 285H585V245M2 38H30M570 263H598" />
      : kind === 'underline' ? <path pathLength="1" d="M35 263Q260 282 555 254M120 286Q330 273 494 282" />
        : <path pathLength="1" d="M533 43C406-12 61-5 20 128C-32 307 505 335 579 182C624 89 477 14 340 19" />}
  </svg>;
}

export default function AfterHoursTheatre({ paused, onClose, onPhase, returnFocus, stageRef }) {
  const modal = useRef(null), live = useRef(null), portal = useRef(null);
  const callbacks = useRef({ onClose, onPhase });
  const elapsed = useRef(0), finished = useRef(false), cleanup = useRef(() => {});
  const { lenis } = useSmoothScroll();
  const scrollSession = useRef(null), travelTween = useRef(null);
  const [prepared, setPrepared] = useState(false);
  useLayoutEffect(() => { callbacks.current = { onClose, onPhase }; }, [onClose, onPhase]);

  function finish() {
    if (finished.current) return;
    finished.current = true;
    travelTween.current?.kill();
    cleanup.current();
    callbacks.current.onClose();
  }

  useLayoutEffect(() => {
    const dialog = modal.current;
    const previousFocus = returnFocus?.current ?? document.activeElement;
    const scroll = { x: window.scrollX, y: window.scrollY };
    const overflow = document.body.style.overflow;
    const smooth = lenis;
    const wasStopped = smooth?.isStopped;
    smooth?.stop();
    scrollSession.current = { ...scroll, smooth, wasStopped };
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    dialog.querySelector('button').focus({ preventScroll: true });
    const framing = paused ? null : stageRef.current?.cinematicFraming();
    const writeScroll = y => {
      if (smooth) smooth.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ left: scroll.x, top: y, behavior: 'instant' });
    };
    if (framing && !framing.visible && Math.abs(framing.scrollY - scroll.y) > 1) {
      dialog.dataset.journey = 'repositioning';
      callbacks.current.onPhase('repositioning');
      const position = { y: scroll.y };
      travelTween.current = gsap.to(position, { y: framing.scrollY, duration: .5, ease: 'power2.inOut',
        onUpdate: () => writeScroll(position.y), onComplete: () => setPrepared(true) });
    } else setPrepared(true);
    const visibility = () => travelTween.current?.paused(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      travelTween.current?.kill();
      document.removeEventListener('visibilitychange', visibility);
      cleanup.current();
      dialog.close();
      document.body.style.overflow = overflow;
      smooth?.scrollTo(scroll.y, { immediate: true, force: true });
      window.scrollTo({ left: scroll.x, top: scroll.y, behavior: 'instant' });
      if (!wasStopped) smooth?.start();
      // React enables the sender during the same commit as this unmount.
      queueMicrotask(() => { if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }); });
    };
    // Capture the activation position once, before any cinematic repositioning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnFocus, stageRef]);

  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!prepared) return;
    dialog.dataset.journey = 'film';
    const stageSession = paused ? null : stageRef.current?.beginCinematic(portal.current);
    const clock = { travel: 0, dim: 0, sweep: -1 };
    const blackout = dialog.querySelector(`.${styles.blackout}`);
    const veil = dialog.querySelector(`.${styles.veil}`);
    const fallback = dialog.querySelector(`.${styles.fallback}`);
    dialog.dataset.portal = stageSession ? 'three' : 'fallback';
    let timeline, restored = false;
    const restore = () => {
      if (restored) return;
      restored = true;
      timeline?.pause();
      stageSession?.restore();
    };
    cleanup.current = restore;
    const context = gsap.context(() => {
      const frames = [...dialog.querySelectorAll('[data-cue]')];
      gsap.set(frames, { autoAlpha: 0, attr: { 'data-active': 'false' } });
      gsap.set([veil, blackout], { opacity: 0 });
      gsap.set(fallback, { opacity: 0, scale: .7 });
      const returnToReader = () => {
        restore();
        const saved = scrollSession.current;
        if (paused || !saved || Math.abs(scrollY - saved.y) < 1) { finish(); return; }
        dialog.dataset.journey = 'returning';
        callbacks.current.onPhase('returning');
        const position = { y: scrollY };
        travelTween.current = gsap.to(position, { y: saved.y, duration: .5, ease: 'power2.inOut', onUpdate: () => {
          if (saved.smooth) saved.smooth.scrollTo(position.y, { immediate: true, force: true });
          else window.scrollTo({ left: saved.x, top: position.y, behavior: 'instant' });
        }, onComplete: finish });
      };
      timeline = gsap.timeline({ paused: true, onComplete: returnToReader, onUpdate: () => {
        dialog.dataset.playhead = timeline.time().toFixed(2);
        stageSession?.update(clock);
        // A lost WebGL context falls back without interrupting the text clock.
        if (stageSession && !stageSession.active) dialog.dataset.portal = 'fallback';
      } });
      timeline.call(() => { callbacks.current.onPhase('entering'); live.current.textContent = 'Entering the transmission.'; }, [], 0);
      if (paused) {
        timeline.to(blackout, { opacity: 1, duration: .3 }, 0);
      } else {
        timeline.to(veil, { opacity: 1, duration: .65, ease: 'power1.inOut' }, .1)
          .to(clock, { dim: 1, duration: .75, ease: 'none' }, .05)
          .to(clock, { sweep: 1.15, duration: .32, ease: 'none' }, .42)
          .set(clock, { sweep: -1 }, .75)
          .to(clock, { travel: 1, duration: 1.2, ease: 'power2.inOut' }, .6)
          .to(blackout, { opacity: 1, duration: .25, ease: 'power1.in' }, 1.55)
          .to(fallback, { opacity: 1, scale: 1, duration: .45 }, .15)
          .to(fallback, { scale: 4, duration: 1.15, ease: 'power2.in' }, .65);
      }
      timeline.call(() => { callbacks.current.onPhase('presenting'); live.current.textContent = ''; }, [], 1.8);
      cues.forEach((cue, index) => {
        const frame = frames[index], text = frame.querySelector(`.${styles.lettering}`), marker = frame.querySelector('path');
        const reveal = paused ? .2 : .3, conceal = paused ? .15 : .22;
        timeline.set(frame, { visibility: 'visible', opacity: paused ? 0 : 1, attr: { 'data-active': 'true' } }, cue.start)
          .call(() => { live.current.textContent = cue.spoken; }, [], cue.start);
        if (paused) {
          timeline.set(frame, { clipPath: 'none' }, cue.start)
            .to(frame, { opacity: 1, duration: reveal }, cue.start)
            .to(frame, { opacity: 0, duration: conceal }, cue.end - conceal);
        } else {
          timeline.fromTo(frame, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(72% at 50% 50%)', duration: reveal, ease: 'power2.out' }, cue.start)
            .fromTo(text, { y: index === 1 ? 15 : 5, scale: .97, rotationX: index === 1 ? 10 : 0 }, { y: 0, scale: 1, rotationX: index === 1 ? 5 : 0, duration: .45, ease: 'power2.out' }, cue.start)
            .fromTo(marker, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .32, ease: 'power1.out' }, cue.start + .1)
            .to(frame, { clipPath: 'circle(0% at 50% 50%)', duration: conceal, ease: 'power2.in' }, cue.end - conceal);
        }
        timeline.set(frame, { autoAlpha: 0, attr: { 'data-active': 'false' } }, cue.end);
      });
      timeline.call(() => { live.current.textContent = 'Returning to the studio.'; callbacks.current.onPhase('exiting'); }, [], 11);
      if (paused) {
        timeline.to(blackout, { opacity: 0, duration: .3 }, 12.7);
      } else {
        timeline.to(clock, { travel: 0, duration: 1.65, ease: 'power2.inOut' }, 11.15)
          .to(blackout, { opacity: 0, duration: .35 }, 11.3)
          .to(clock, { dim: 0, duration: .75, ease: 'power1.inOut' }, 12.1)
          .to(veil, { opacity: 0, duration: .6 }, 12.4)
          .to(fallback, { scale: 1, duration: 1.4, ease: 'power2.out' }, 11.2)
          .to(fallback, { opacity: 0, duration: .4 }, 12.6);
      }
      // One clock includes travel and reading time; resume if motion preference changes.
      timeline.time(elapsed.current, false);
      if (!document.hidden) timeline.play();
    }, modal);
    const visibility = () => { if (document.hidden) timeline.pause(); else if (!finished.current) timeline.play(); };
    const resize = () => stageSession?.update(clock, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('resize', resize);
    return () => {
      elapsed.current = timeline.time();
      restore();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('resize', resize);
      context.revert();
    };
  }, [paused, stageRef, prepared]);

  return <dialog ref={modal} className={styles.theatre} data-after-hours data-motion={paused ? 'reduced' : 'full'} data-lenis-prevent aria-labelledby="screening-title" aria-describedby="screening-description" onCancel={event => { event.preventDefault(); finish(); }}>
    <h2 id="screening-title" className={styles.srOnly}>Syrena — The Unbroadcast</h2>
    <p id="screening-description" className={styles.srOnly}>A thirteen-second text presentation. You will return to the same page automatically. Press Escape to skip.</p>
    <div ref={live} className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true" />
    <div className={styles.veil} aria-hidden="true" />
    <div ref={portal} className={styles.portal} aria-hidden="true" />
    <div className={styles.fallback} aria-hidden="true"><div /><span>88.4 / SYRENA</span></div>
    <div className={styles.blackout} aria-hidden="true" />
    <div className={styles.film} aria-hidden="true">
      {cues.map((cue, index) => <div key={cue.spoken} data-cue={index} data-active="false" data-kind={cue.kind} className={styles.cue} style={{ '--cue-x': cue.x, '--cue-y': cue.y }}>
        <div className={styles.pool} />
        <div className={styles.lettering}>
          {cue.words.map(word => <span key={word}>{word}</span>)}
          <Marker kind={cue.mark} />
        </div>
      </div>)}
    </div>
    <button type="button" className={styles.skip} onClick={finish} aria-label="Skip transmission and return home">Skip transmission <kbd>ESC</kbd></button>
  </dialog>;
}
