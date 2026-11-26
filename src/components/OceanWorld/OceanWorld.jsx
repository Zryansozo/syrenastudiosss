import { useEffect, useRef } from 'react';
import { acquireOceanStage } from './oceanStage';
import { useStudioMotion } from '../../context/studioMotion';
import styles from './OceanWorld.module.css';

export default function OceanWorld() {
  const ref = useRef(null);
  const { enabled, toggleMotion, introComplete } = useStudioMotion();
  useEffect(() => {
    if (!introComplete) return;
    const section = ref.current.closest('[data-ocean-section]');
    const stage = acquireOceanStage(section);
    return () => { delete section.dataset.oceanMotion; stage.release(); };
  }, [introComplete]);
  useEffect(() => { ref.current.closest('[data-ocean-section]').dataset.oceanMotion = enabled ? 'enabled' : 'paused'; }, [enabled]);
  return <>
    <div ref={ref} className={styles.oceanWorld} aria-hidden="true" data-ocean-world />
    <button type="button" className={styles.motionToggle} onClick={toggleMotion} aria-pressed={enabled} aria-label="Ocean puppet motion">{enabled ? 'Pause ocean motion' : 'Enable ocean motion'}</button>
  </>;
}
