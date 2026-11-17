import { useEffect, useRef } from 'react';
import { formatDate } from './calendar';
import styles from './CalendarBlog.module.css';

export default function DateStage({ date, month }) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled = false;
    let loading = false;
    let visible = false;
    const sync = async () => {
      if (motion.matches) {
        stageRef.current?.dispose();
        stageRef.current = null;
        return;
      }
      if (!visible || loading || stageRef.current) {
        stageRef.current?.setVisible(visible && !document.hidden);
        return;
      }
      loading = true;
      try {
        const { createJournalStage } = await import('./journalStage');
        if (!cancelled && !motion.matches) {
          stageRef.current = createJournalStage(host);
          stageRef.current.setVisible(visible && !document.hidden);
        }
      } catch { /* The paper collage remains usable without WebGL. */ }
      finally { loading = false; }
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(host);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelled = true;
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => { stageRef.current?.turnPage(); }, [date, month]);

  return <div className={styles.dateStage}>
    <div className={styles.stageCanvas} ref={hostRef} aria-hidden="true" />
    <div className={styles.dateLockup} key={date}>
      <span className={styles.dateCaption}>YOUR PAGE IN TIME</span>
      <time dateTime={date} className={styles.dateNumber}>{date.slice(-2)}</time>
      <div className={styles.dateLabels}><span>{formatDate(date, { weekday: 'long' })}</span><span>{formatDate(date, { month: 'long', year: 'numeric' })}</span></div>
    </div>
    <div className={styles.stageArt} aria-hidden="true">
      <span className={styles.artOrbit} />
      <img src="/images/service-posters/blogging-v2.webp" alt="" width="768" height="768" loading="lazy" />
      <span className={styles.artStamp}>MAKE A LITTLE<br />ROOM FOR IDEAS.</span>
    </div>
    <span className={styles.stageEdition} aria-hidden="true">SYRENA PRESS / EST. CURIOUS</span>
  </div>;
}
