import styles from './BroadcastHero.module.css';

export default function BroadcastSignal({ frequency, power, connected }) {
  const clarity = Math.max(0, 1 - Math.abs(frequency - 88.4) / 24);
  return <div className={styles.signalMonitor} data-signal-monitor data-powered={power} style={{ '--signal-offset': `${(1 - clarity) * 5}px`, '--noise-opacity': .06 + (1 - clarity) * .16 }}>
    <div className={styles.monitorHeader}><span>SYRENA.NET / SIGNAL MONITOR</span><i /></div>
    <div className={styles.monitorGlass}>
      <div className={styles.signalNoise} data-signal-noise />
      <div className={styles.trackingBand} />
      <div className={styles.signalWord}>
        <span className={styles.wordEcho}>SYRENA</span><span className={styles.wordEcho}>SYRENA</span><strong>SYRENA</strong>
      </div>
      <span className={styles.monitorCoordinates}>RX / {frequency.toFixed(1)}<br/>CH. 001</span>
    </div>
    <div className={styles.monitorFooter}><span>{!power ? 'STANDBY' : connected ? 'CONNECTION OPEN' : 'TRACING SIGNAL'}</span><span>↳ RX / TX</span></div>
  </div>;
}
