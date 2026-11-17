import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MoveHorizontal, Pause, Play, RotateCcw } from 'lucide-react';
import styles from './ThreePostcard.module.css';

const note = 'Good ideas travel. We make thoughtful brands and expressive websites, with curiosity at the helm and a little sea air in everything we do.';

export default function HeroPostcard() {
  const id = useId();
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const sideRef = useRef(false);
  const motionOverrideRef = useRef(null);
  const [flipped, setFlipped] = useState(false);
  const [ready, setReady] = useState(false);
  const [turning, setTurning] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let visible = false;
    let loading = false;
    let failed = false;
    const fail = () => {
      failed = true;
      stageRef.current?.dispose();
      stageRef.current = null;
      if (!disposed) { setReady(false); setTurning(false); setUnavailable(true); }
    };
    const sync = async () => {
      const pauseMotion = motionOverrideRef.current ?? media.matches;
      if (!disposed) setReducedMotion(pauseMotion);
      if (disposed || failed) return;
      if (stageRef.current) {
        stageRef.current.setReduced(pauseMotion);
        stageRef.current.setVisible(visible && !document.hidden);
        return;
      }
      if (!visible || loading) return;
      loading = true;
      try {
        const { createPostcardStage } = await import('./postcardStage');
        const stage = await createPostcardStage(host, {
          onSideChange: (back, moving) => {
            if (disposed) return;
            sideRef.current = back;
            setFlipped(back);
            setTurning(moving);
          },
          onFailure: fail,
          reduced: pauseMotion,
        });
        if (disposed) { stage.dispose(); return; }
        stageRef.current = stage;
        stage.setReduced(motionOverrideRef.current ?? media.matches);
        stage.setSide(sideRef.current, true);
        stage.setVisible(visible && !document.hidden);
        setReady(true);
      } catch { fail(); }
      finally { loading = false; }
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(host);
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      media.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  const flip = (side = !sideRef.current) => {
    sideRef.current = side;
    setFlipped(side);
    setTurning(Boolean(stageRef.current));
    stageRef.current?.setSide(side);
  };

  const toggleMotion = () => {
    const pauseMotion = !reducedMotion;
    motionOverrideRef.current = pauseMotion;
    setReducedMotion(pauseMotion);
    stageRef.current?.setReduced(pauseMotion);
  };

  return <div className={styles.container} data-postcard-mode={ready ? 'three' : 'fallback'} data-interactive={ready && !reducedMotion} data-side={flipped ? 'back' : 'front'}
    role="group" aria-label="Syrena Studios, an interactive 3D postcard"
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); if (stageRef.current) stageRef.current.reset(); else flip(false); } }}>
    <div className={styles.surface} ref={hostRef} aria-hidden="true">
      {!ready && <div className={styles.fallback}>
        {flipped ? <><span className={styles.edition}>POST CARD / SYRENA STUDIOS</span><h2>Dear curious mind,</h2><p>{note}</p><em>From our shore to yours,<br />Syrena ♡</em></>
          : <><span className={styles.edition}>THE SYRENA COAST / 001</span><img src="/images/hero/postcard-coast-v3.webp" alt="" width="1200" height="800" /><strong>SYRENA <span>STUDIOS</span></strong><em>From our shore to yours.</em></>}
      </div>}
    </div>
    <div className={styles.controls}>
      <span className={styles.hint}>{ready ? <><MoveHorizontal size={16} aria-hidden="true" />{reducedMotion ? 'Motion paused · tap to flip' : 'Drag to turn · tap to flip'}</> : unavailable ? '3D unavailable · postcard view' : 'Preparing your postcard…'}</span>
      <button type="button" className={styles.flipButton} onClick={() => flip()} aria-controls={id + '-note'} aria-label={flipped ? 'Flip postcard back to the front' : 'Turn postcard over to read a note from Syrena'}>
        <RotateCcw size={16} aria-hidden="true" />{flipped ? 'Flip back' : 'Turn over'}
      </button>
      {flipped && !turning && <Link to="/about" className={styles.aboutLink}>Meet the studio <ArrowUpRight size={16} aria-hidden="true" /></Link>}
    </div>
    {ready && <div className={styles.utilities}>
      <button type="button" onClick={() => stageRef.current?.reset()} aria-label="Reset postcard view"><RotateCcw size={14} aria-hidden="true" />Reset view</button>
      <button type="button" onClick={toggleMotion} aria-pressed={!reducedMotion} aria-label={reducedMotion ? 'Play postcard motion' : 'Pause postcard motion'}>{reducedMotion ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}{reducedMotion ? 'Play motion' : 'Pause motion'}</button>
    </div>}
    <p className={styles.srOnly} role="status">{turning ? 'Turning postcard.' : flipped ? 'Back of postcard. A note from Syrena.' : 'Front of postcard. Syrena Studios, from our shore to yours.'}</p>
    <div id={id + '-note'} className={styles.note}>
      {flipped ? <details><summary>Read the postcard</summary><h2>Dear curious mind,</h2><p>{note}</p><p>From our shore to yours, Syrena.</p></details> : <span className={styles.srOnly}>Syrena Studios. Brand, digital, and good ideas. A coastal postcard with a lighthouse, sea and wildflowers.</span>}
    </div>
  </div>;
}
