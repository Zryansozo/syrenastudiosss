import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLenis } from '../../context/SmoothScrollContext';
import styles from './IntroAnimation.module.css';

export default function IntroAnimation({ targetRef, textRef, headerRef, onComplete, progress }) {
  const backdropRef = useRef(null);
  const percentRef = useRef(null);
  const { lenis } = useLenis();

  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  useLayoutEffect(() => {
    const target = targetRef.current;
    const header = headerRef.current;
    const backdrop = backdropRef.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const channels = getComputedStyle(target).color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (channels && channels.reduce((sum, value) => sum + value, 0) > 420) {
      backdrop.style.background = 'var(--ocean-navy)';
      backdrop.style.color = 'var(--powder-blue)';
    }

    // These are positions on a paused timeline. Asset completion drives its clock.
    const animations = [];
    function track(element, keyframes, timing) {
      const animation = element.animate(keyframes, { ...timing, fill: 'both' });
      animation.pause();
      animation.currentTime = 0;
      animations.push(animation);
      return animation;
    }
    textRef.current.querySelectorAll('[data-intro-letter]').forEach((letter, index) => {
      track(letter, [
        { transform: 'translateY(125%)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ], { delay: index * 23, duration: 250, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
    const dock = track(target, [{ transform: 'none' }, { transform: 'none' }], {
      delay: 370, duration: 630, easing: 'cubic-bezier(.65,0,.25,1)',
    });
    function measure() {
      const parent = target.offsetParent.getBoundingClientRect();
      const x = innerWidth / 2 - (parent.left + target.offsetLeft + target.offsetWidth / 2);
      const y = innerHeight / 2 - (parent.top + target.offsetTop + target.offsetHeight / 2);
      const scale = Math.min(innerWidth * .64 / target.offsetWidth, innerHeight * .18 / target.offsetHeight, 4.5);
      dock.effect.setKeyframes([
        { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')' },
        { transform: 'none' },
      ]);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(target);
    window.addEventListener('resize', measure);
    for (const item of header.querySelectorAll('[data-intro-nav]')) {
      track(item, [{ opacity: 0 }, { opacity: 1 }], { delay: 840, duration: 160 });
    }
    track(backdrop, [{ opacity: 1 }, { opacity: 0 }], { delay: 860, duration: 140 });
    target.style.visibility = 'visible';

    let frame;
    let shown = 0;
    let lastTime = performance.now();
    let lastPercent = -1;
    let lastPosition = -1;
    function draw(now) {
      const { fraction, sceneReady } = progress.current;
      const percent = Math.floor(fraction * 100);
      if (percent !== lastPercent) {
        percentRef.current.textContent = percent + '%';
        lastPercent = percent;
      }
      const destination = sceneReady ? fraction : Math.min(fraction, .85);
      shown += (destination - shown) * (1 - Math.exp(-(now - lastTime) / 65));
      if (destination - shown < .0001) shown = destination;
      lastTime = now;
      // Reduced motion shows a stationary, fully lettered wordmark.
      const position = reduced.matches ? 370 : shown * 1000;
      if (position !== lastPosition) {
        for (const animation of animations) animation.currentTime = position;
        lastPosition = position;
      }
      frame = requestAnimationFrame(draw);
    }
    draw(lastTime);
    const skip = event => {
      if (event.key === 'Escape' || event.key === 'Tab') onComplete();
    };
    window.addEventListener('keydown', skip);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', skip);
      for (const animation of animations) animation.cancel();
      target.style.removeProperty('visibility');
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [targetRef, textRef, headerRef, progress, onComplete]);

  return <div ref={backdropRef} className={styles.backdrop} data-site-intro data-lenis-prevent>
    <span className={styles.progress} role="status" aria-label="Loading Syrena Studios">
      <span ref={percentRef} aria-hidden="true">0%</span>
    </span>
  </div>;
}
