import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDown, Power, Volume2, VolumeX, Pause, Play, Radio, RotateCcw } from 'lucide-react';
import styles from './BroadcastHero.module.css';
import AfterHoursTheatre from './AfterHoursTheatre';
import BroadcastSignal from './BroadcastSignal';
import useBroadcastMotion from './useBroadcastMotion';
import { useStudioMotion } from '../../context/studioMotion';

const inputs = [
  { label: 'An idea', code: '01', reply: 'Every new world starts somewhere.' },
  { label: 'A question', code: '02', reply: 'The good ones open unexpected doors.' },
  { label: 'Something unfinished', code: '03', reply: 'You don’t have to have it all figured out.' },
];
const strength = frequency => Math.max(0, 1 - Math.abs(frequency - 88.4) / 24);
function preference(key, fallback) { try { const v = sessionStorage.getItem(`syrena-broadcast-${key}`); return v === null ? fallback : v === 'true'; } catch { return fallback; } }
function remember(key, value) { try { sessionStorage.setItem(`syrena-broadcast-${key}`, String(value)); } catch { /* Optional storage. */ } }

export default function BroadcastHero() {
  const { enabled, reduced, toggleMotion: toggleSiteMotion, introComplete } = useStudioMotion();
  const root = useRef(null), host = useRef(null), stage = useRef(null), audio = useRef(null), sender = useRef(null);
  const callbacks = useRef({}), visible = useRef(true);
  const trace = useRef({x:0,y:0,cancelled:false,last:null});
  const [connected,setConnected] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [frequency, setFrequency] = useState(66.8);
  const [choice, setChoice] = useState(null);
  const [phase, setPhase] = useState('listening');
  const [power, setPower] = useState(true);
  const [sound, setSound] = useState(() => preference('sound', false));
  const replayOnResume = useRef(false);
  const paused = !enabled;
  const locked = connected && power;
  const sending = phase !== 'listening';
  const current = useRef({ frequency, choice, phase, power, paused, locked });
  useBroadcastMotion(root, host, { enabled, reduced, power, phase, introComplete });

  function toggleMotion() { replayOnResume.current = paused; toggleSiteMotion(); }

  function tone(force = false) {
    if ((!sound && !force) || !visible.current || document.hidden) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!audio.current) audio.current = new Context();
      const context = audio.current; void context.resume().catch(() => {});
      const oscillator = context.createOscillator(), gain = context.createGain(), t = context.currentTime;
      oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(220 + strength(frequency) * 300, t);
      oscillator.frequency.exponentialRampToValueAtTime(660, t + .2);
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.025, t + .02); gain.gain.exponentialRampToValueAtTime(.0001, t + .3);
      oscillator.connect(gain); gain.connect(context.destination); oscillator.start(t); oscillator.stop(t + .32);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    } catch { /* Audio is optional. */ }
  }
  function tune(value) {
    if (sending) return;
    const next = Math.round(Math.min(108, Math.max(54, value)) * 10) / 10;
    setFrequency(next);
    // Once a connection is made, exploring the dial must not close the input deck.
    if (Math.abs(next - 88.4) < 1.92) setConnected(true);
  }
  function stopTrace(){trace.current.last=null;host.current?.removeAttribute('data-tracing');}
  function followSignal(e){
    if(!power||phase!=='listening')return;
    if(e.pointerType==='touch'){const dx=e.clientX-trace.current.x,dy=e.clientY-trace.current.y;if(!host.current?.hasPointerCapture(e.pointerId)&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8)trace.current.cancelled=true;if(trace.current.cancelled){stopTrace();return;}}
    const r=e.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
    host.current.style.setProperty('--trace-x',`${x*100}%`);host.current.style.setProperty('--trace-y',`${y*100}%`);host.current.dataset.tracing='true';
    // Both axes tune continuously, including after connection. No dwell or click gate.
    const next=Math.round((54+x*42+y*12)*10)/10;
    const previous=trace.current.last;
    if(previous!==null&&Math.min(previous,next)<=88.4&&Math.max(previous,next)>=88.4)setConnected(true);
    trace.current.last=next;tune(next);
  }
  useEffect(() => { if (!power || phase !== 'listening') stopTrace(); }, [power, phase]);
  function transmit() { if (!locked || choice === null || sending) return; tone(); setPhase('entering'); }
  function closeProjection() { setPhase('listening'); }
  useEffect(() => { current.current = { frequency, choice, phase, power, paused, locked }; callbacks.current = { tune, power: () => setPower(v => !v) }; });

  useEffect(() => {
    if (!introComplete) return;
    let disposed = false;
    const sync = () => { stage.current?.setVisible(visible.current && !document.hidden); if ((!visible.current || document.hidden) && audio.current?.state === 'running') void audio.current.suspend().catch(() => {}); };
    const observer = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; sync(); }, { threshold: .01 }); observer.observe(root.current);
    document.addEventListener('visibilitychange', sync);
    const fail = () => { if (!disposed) { stage.current?.dispose(); stage.current = null; setReady(false); setFailed(true); } };
    import('./broadcastStage').then(({ createBroadcastStage }) => {
      if (disposed) return;
      stage.current = createBroadcastStage(host.current, { ...current.current, onTune: v => callbacks.current.tune(v), onPower: () => callbacks.current.power(), onFailure: fail });
      stage.current.update(current.current); sync(); setReady(true);
    }).catch(fail);
    return () => { disposed = true; observer.disconnect(); document.removeEventListener('visibilitychange', sync); stage.current?.dispose(); stage.current = null; if (audio.current && audio.current.state !== 'closed') void audio.current.close().catch(() => {}); audio.current = null; };
  }, [introComplete]);
  useEffect(() => { stage.current?.update({ frequency, choice, phase, power, paused, locked }); if (!paused && replayOnResume.current && stage.current) { replayOnResume.current = false; stage.current.replay(); } }, [frequency, choice, phase, power, paused, locked]);


  return <section data-motion-owned ref={root} className={styles.hero} aria-labelledby="home-title" data-broadcast-mode={ready ? 'three' : 'fallback'} data-phase={phase} data-motion={paused ? 'paused' : 'playing'} data-locked={locked}>
    <div className={styles.roomTop}><span>SYRENA / AFTER HOURS</span><span>INDEPENDENT CREATIVE STUDIO <i/> LIVE FROM SOMEWHERE ELSE</span>{paused && <button type="button" className={styles.enableMotion} onClick={toggleMotion}><Play size={13}/>{reduced ? 'Reduced motion active / Enable full motion' : 'Motion paused / Enable full motion'}</button>}</div>
    <div className={styles.room}>
      <div className={styles.network} aria-hidden="true"><svg viewBox="0 0 1440 800" preserveAspectRatio="none"><path d="M0 280H160L260 180H650L750 280H1440M0 610H230L350 490H880L1040 650H1440M1140 0V160L980 320V800M370 0V100L120 350V800"/><circle cx="750" cy="280" r="6"/><circle cx="980" cy="490" r="6"/></svg><span>presence detected_<br/>routing / imagination<br/>connection is a two-way thing</span><span>SYRENA.NET<br/>rx / tx<br/>not all signals need words.</span></div>
      <div className={styles.title}><span className={styles.eyebrow}>Ideas after dark.</span><h1 id="home-title">SOMETHING’S<br/><em>COMING THROUGH.</em></h1></div>
      <div className={styles.coordinate} aria-hidden="true">001<br/><span>THE OTHER SIDE OF ORDINARY</span></div>
      <div ref={host} className={styles.stage} aria-hidden="true" data-connected={locked} onPointerMove={followSignal} onPointerLeave={stopTrace} onPointerDown={e=>{trace.current.x=e.clientX;trace.current.y=e.clientY;trace.current.cancelled=false;}} onPointerUp={e=>{if(e.pointerType==='touch')stopTrace();}} onPointerCancel={stopTrace}>
        <div className={styles.signalTarget}><i/><span>MOVE TO TUNE / GRAB TO MOVE</span></div><div className={styles.signalCursor}><i/><span>{frequency.toFixed(1)} MHz<small>MOVE / GRAB / EXPLORE</small></span></div>
        {introComplete && failed && <div className={styles.fallback}>
          <div className={styles.fallbackWall}>{Array.from({ length: 9 }, (_, i) => <img key={i} src="/images/broadcast/receiver.svg" alt="" style={{ '--i': i }} />)}</div>
          <div className={styles.fallbackReceiver}><img src="/images/broadcast/receiver.svg" alt=""/><strong>{!power ? 'STANDBY' : sending ? 'SENDING…' : locked ? choice === null ? 'WHAT ARE YOU\nBRINGING?' : inputs[choice].label.toUpperCase() : 'IS ANYBODY\nOUT THERE?'}</strong></div>
        </div>}
      </div>
      <div className={styles.sideNote} aria-hidden="true">
        <div className={styles.collageMotion} data-collage-motion>
        <span className={styles.posterEdition}>SYRENA / TRANSMISSION NO. 01</span>
        <div className={styles.posterPhoto}><BroadcastSignal frequency={frequency} power={power} connected={locked}/><span>TRANSMISSION / 001</span></div>
        <p><em>Stay curious.</em><strong>THE<br/>UNBROADCAST.</strong></p>
        <div className={styles.posterCassette}><div className={styles.cassetteMotion} data-cassette-motion><img src="/images/broadcast/archive-cassette.webp" alt="" width="800" height="400" decoding="async" /><span>SYRENA<br/><b>ARCHIVE / 001</b></span></div></div>
        <span className={styles.stationSeal}>88.4 <small>MHz<br/>OPEN TO POSSIBILITY</small></span>
        </div>
      </div>
      <div className={styles.roomFoot}><span>MOVE TO TUNE. GRAB THE RECEIVER. ↔</span><span>01 — INPUT / 02 — ECHO / 03 — POSSIBILITY</span></div>
    </div>
    <div className={styles.desk} data-broadcast-desk>
      <div className={styles.deskEdition}><span>THE SYRENA EXCHANGE</span><span>YOU BRING THE SPARK. WE’LL CATCH THE SIGNAL.</span></div>
      <div className={styles.tuner} data-tuner-paper>
        <div className={styles.tunerArtwork} aria-hidden="true" data-desk-reveal>
          <svg viewBox="0 0 160 170" fill="none">
            <path data-tape-path d="M103 48C155 47 151 96 120 102S75 87 86 73C107 47 158 120 137 135S88 121 74 145" stroke="var(--exchange-ink)" strokeWidth="8"/>
            <path data-tape-path d="M103 48C155 47 151 96 120 102S75 87 86 73C107 47 158 120 137 135S88 121 74 145" stroke="var(--exchange-blue)" strokeWidth="2"/>
            <circle cx="66" cy="62" r="48" fill="var(--exchange-ink)" stroke="var(--exchange-blue)" strokeWidth="3"/>
            <circle cx="66" cy="62" r="38" stroke="var(--exchange-cream)" strokeWidth="2"/>
            <g data-reel-spokes>{[0,120,240].map(angle=><path key={angle} d="M59 29Q66 23 73 29L77 43Q66 37 55 43Z" fill="var(--exchange-blue)" transform={`rotate(${angle} 66 62)`}/>)}</g>
            <circle cx="66" cy="62" r="13" fill="var(--exchange-yellow)"/>
            <circle cx="66" cy="62" r="5" fill="var(--exchange-ink)"/>
            <path d="M27 61H35M97 61H105M65 23V31M65 93V101" stroke="var(--exchange-cream)" strokeWidth="2"/>
          </svg>
          <span>GOOD<br/>FREQUENCY.</span>
        </div>
        <h2 className={styles.deskHeading} data-desk-reveal><em>A little curiosity.</em><strong>FIND YOUR<br/>FREQUENCY.</strong></h2>
        <div className={styles.instrumentLabel}><span>01 / TRACE A CONNECTION</span><span aria-live="polite">{power?locked?'CONNECTED. KEEP EXPLORING.':'MOVE IN ANY DIRECTION TO TUNE.':'STANDBY'}</span></div>
        <div className={styles.frequency}><output>{frequency.toFixed(1)}</output><span>MHz</span><svg className={styles.waveform} viewBox="0 0 240 45" aria-hidden="true" style={{'--signal':strength(frequency)}}><path d="M0 23h25l10-8 10 17 10-27 10 36 10-32 10 23 10-16 10 7h130"/></svg></div>
        <div className={styles.frequencyTrack} aria-hidden="true"><div style={{transform:`translateX(${(84-frequency)*5}px)`}}>{[54,60,66,72,78,84,90,96,102,108].map(v=><span key={v}>{v}</span>)}</div><i/></div>
        <p className={styles.traceHint}>{locked?'Still tuning. Still connected. Send something into the room.':'Hover to turn the receiver. Grab and move to bring it forward.'}</p>
        <details className={styles.manualTune}><summary>Keyboard & alternative tuning</summary><label htmlFor="station-frequency">Tune toward 88.4 MHz</label><input id="station-frequency" type="range" min="54" max="108" step=".1" value={frequency} onChange={e=>tune(Number(e.target.value))} disabled={!power||sending}/><button type="button" disabled={!power||sending} onClick={()=>{tune(88.4);stopTrace();tone();}}><Radio size={14}/> Connect directly</button></details>
      </div>
      <div className={styles.inputDeck}>
        <h2 className={styles.deckHeading} data-desk-reveal><em>Something on your mind?</em><strong>SEND IT OUR WAY.</strong></h2>
        <div className={styles.instrumentLabel}><span>02 / WHAT ARE YOU BRINGING?</span><span aria-live="polite">{sending ? 'YOUR SIGNAL IS TRAVELLING…' : locked ? 'THE STATION IS LISTENING.' : 'TUNE IN TO CONNECT.'}</span></div>
        <div className={styles.choices} role="group" aria-label="Choose what to transmit">{inputs.map((item, i) => <button data-input-card data-desk-reveal key={item.code} type="button" disabled={!locked || sending} aria-pressed={choice === i} onClick={() => { setChoice(i); tone(); }}>
          <small className={styles.recordLabel}><i aria-hidden="true"/>{item.code} / INPUT <span aria-hidden="true">SP</span></small>
          <svg data-card-art className={styles.choiceArt} viewBox="0 0 160 100" aria-hidden="true" fill="none">
            {i === 0 ? <><path d="M80 5L89 31L116 12L105 40L145 40L117 57L139 82L104 74L97 98L79 78L56 96L57 70L18 81L40 56L15 37L52 37L47 10L69 31Z" fill="currentColor"/><circle cx="80" cy="52" r="15" fill="var(--choice-paper)"/></>
            : i === 1 ? <><ellipse cx="80" cy="50" rx="62" ry="29" stroke="currentColor" strokeWidth="2" transform="rotate(-22 80 50)"/><ellipse cx="80" cy="50" rx="62" ry="29" stroke="currentColor" strokeWidth="2" transform="rotate(22 80 50)"/><text x="80" y="72" textAnchor="middle" fill="currentColor" fontSize="65" fontFamily="Georgia,serif" fontStyle="italic">?</text></>
            : <><path d="M30 75L55 24L79 75L103 24L130 75" stroke="currentColor" strokeWidth="17" strokeLinecap="square"/><path d="M20 89H139M20 13H139" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6"/></>}
          </svg>
          <strong className={styles.choiceLabel}>{item.label}</strong><span aria-hidden="true">{choice === i ? '✓' : '↗'}</span>
        </button>)}</div>
        <button data-send-motion data-desk-reveal ref={sender} type="button" className={styles.transmit} disabled={!locked || choice === null || sending} onClick={transmit}><span>{sending ? 'TRANSMITTING' : 'SEND INTO THE UNKNOWN'}</span><span aria-hidden="true">{sending ? '···' : '↗'}</span></button>
      </div>
    </div>
    <div className={styles.utilities}>
      <div role="group" aria-label="Installation controls">
        <button type="button" disabled={sending} onClick={() => setPower(v => !v)} aria-pressed={power} aria-label={power ? 'Turn television off' : 'Turn television on'}><Power size={14}/> Power</button>
        <button type="button" aria-pressed={sound} aria-label={sound ? 'Mute television sound' : 'Enable television sound'} onClick={() => { const next = !sound; setSound(next); remember('sound', next); if (next) tone(true); else if (audio.current) void audio.current.suspend().catch(() => {}); }}>{sound ? <Volume2 size={14}/> : <VolumeX size={14}/>} Sound {sound ? 'on' : 'off'}</button>
        <button type="button" aria-pressed={!paused} aria-label={paused ? 'Enable full motion' : 'Pause animation'} onClick={toggleMotion}>{paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? 'Enable full motion' : 'Pause motion'}</button>
        <button type="button" disabled={paused||sending} onClick={()=>stage.current?.replay()}><RotateCcw size={14}/> Replay arrival</button>
      </div>
      <Link to="/contact">Already have something in mind? Let’s talk <ArrowUpRight size={15}/></Link><a href="#below-the-surface" aria-label="Explore below the surface"><ArrowDown size={19}/></a>
    </div>
    {sending && <AfterHoursTheatre paused={paused} onClose={closeProjection} onPhase={setPhase} returnFocus={sender} stageRef={stage} />}
  </section>;
}
