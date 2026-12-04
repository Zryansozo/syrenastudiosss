import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useStudioMotion } from '../../context/studioMotion';
import s from './FishMarket.module.css';
import c from './ClawExpress.module.css';

const stages = [
  { label: 'Brief', place: 'Brief Bay', title: 'First, a little from you.', copy: 'Share your goal, audience and the services you’re considering. We listen before we make.', action: 'Load the brief', success: 'Brief loaded. Next, agree on a plan.', x: 13, y: 67 },
  { label: 'Plan', place: 'Pencil Point', title: 'A direction we agree on.', copy: 'We define the goal, settle the scope and agree on a creative direction. Stamp each part of the plan.', action: 'Stamp the plan', success: 'Goal, scope, direction. Ready to create.', x: 36, y: 35 },
  { label: 'Create', place: 'The Printworks', title: 'See it take shape.', copy: 'We share work in progress, listen to your feedback and refine the details together. Slide to explore this sample.', success: 'A little feedback makes a big difference.', x: 63, y: 69 },
  { label: 'Deliver', place: 'Launch Pier', title: 'Good to go. Yours to keep.', copy: 'We check the finished work and prepare the agreed files and launch handover. Pull the lever to try a dispatch.', action: 'Dispatch the parcel', success: 'Demo delivered. Your real project begins with a hello.', x: 86, y: 33 },
];
const routes = [
  'M130 201 C225 274 219 67 360 105',
  'M360 105 C497 -57 497 262 630 207',
  'M630 207 C747 152 747 56 860 99',
];

function Poster({ finished }) {
  return <svg viewBox="0 0 500 290" aria-hidden="true"><rect x="7" y="7" width="486" height="276" rx="3" fill={finished ? '#b9cde3' : '#f9efd5'} stroke="#102b46" strokeWidth="3"/>
    <g stroke="#102b46" strokeWidth={finished ? 3 : 1.3} strokeDasharray={finished ? undefined : '6 4'}><circle cx="350" cy="110" r="55" fill={finished ? '#f1df9d' : 'none'}/><path d="M10 215Q90 120 175 215T340 215T490 215V280H10Z" fill={finished ? '#102b46' : 'none'}/><path d="M40 245Q140 190 250 245T470 245" fill="none" stroke={finished ? '#b9cde3' : '#102b46'}/><path d="M90 205L110 65H150L174 205ZM105 100H159M103 120H162" fill={finished ? '#f9efd5' : 'none'}/><path d="M99 65L130 40L162 65Z" fill={finished ? '#f1df9d' : 'none'}/></g>
    <text x="232" y="203" fill="#102b46" fontSize="29" fontFamily="Georgia,serif" fontStyle="italic">A new current.</text><text x="22" y="31" fill="#102b46" fontSize="10" fontFamily="monospace">SYRENA / STUDIO SAMPLE</text></svg>;
}

export default function ClawExpress({ order, onPreview }) {
  const [current, setCurrent] = useState(0), [completed, setCompleted] = useState([false,false,false,false]);
  const [stamps, setStamps] = useState(0), [reveal, setReveal] = useState(20), [replay, setReplay] = useState(0);
  const { enabled } = useStudioMotion();
  const root = useRef(null), courier = useRef(null), animation = useRef(null), progress = useRef({ value: 0 }), drag = useRef(null), dragged = useRef(false);
  const stage = stages[current];
  const finish = index => setCompleted(previous => previous[index] ? previous : previous.map((value, i) => i === index ? true : value));
  useLayoutEffect(() => {
    const travel = progress.current;
    const paths = [...root.current.querySelectorAll('[data-courier-segment]')];
    const paint = () => {
      const position = Math.max(0, Math.min(3, progress.current.value)), index = Math.min(2, Math.floor(position));
      const path = paths[index], point = path.getPointAtLength(path.getTotalLength() * (position - index));
      courier.current.style.left = `${point.x / 10}%`; courier.current.style.top = `${point.y / 3}%`;
    };
    animation.current?.kill();
    const context = gsap.context(() => {
      if (!enabled) { progress.current.value = current; paint(); gsap.set('[data-crab-art]', { rotation: 0, scaleX: 1, scaleY: 1 }); return; }
      animation.current = gsap.timeline().to('[data-crab-art]', { rotation: -8, scaleX: 1.05, scaleY: .94, duration: .14 })
        .to(progress.current, { value: current, duration: Math.max(.45, Math.abs(current - progress.current.value) * .55), ease: 'power2.inOut', onUpdate: paint })
        .to('[data-crab-art]', { rotation: 0, scaleX: 1, scaleY: 1, duration: .25, ease: 'back.out(1.8)' });
      paint();
    }, root);
    return () => { const position = travel.value; animation.current?.kill(); context.revert(); travel.value = position; };
  }, [current, enabled]);
  useLayoutEffect(() => {
    if (!enabled) return;
    const context = gsap.context(() => {
      gsap.from('[data-workshop-prop]', { y: 12, rotation: -2, opacity: .5, duration: .3, ease: 'power2.out' });
      if (completed[current] || (current === 1 && stamps)) gsap.fromTo('[data-action-prop]', { scaleY: .88, rotation: -5 }, { scaleY: 1, rotation: 0, duration: .4, ease: 'back.out(2)' });
    }, root);
    return () => context.revert();
  }, [current, completed, stamps, enabled, replay]);
  useEffect(() => () => { drag.current = null; }, []);
  const startDrag = event => {
    dragged.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drop = event => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const target = root.current.querySelector('[data-satchel]')?.getBoundingClientRect();
    if (current === 0 && target && event.clientX >= target.left && event.clientX <= target.right && event.clientY >= target.top && event.clientY <= target.bottom) finish(0);
    if (current === 3 && event.clientY - drag.current.y > 24) finish(3);
    event.currentTarget.style.transform = ''; drag.current = null;
  };
  const move = event => {
    if (!drag.current || event.pointerId !== drag.current.id) return;
    if (Math.hypot(event.clientX-drag.current.x,event.clientY-drag.current.y)>8) dragged.current = true;
    if (!enabled) return;
    const delta = Math.max(-35, Math.min(110, event.clientY - drag.current.y));
    event.currentTarget.style.transform = `translate(${current === 0 ? event.clientX-drag.current.x : 0}px,${delta}px) rotate(${delta / 10}deg)`;
  };
  const cancel = event => { event.currentTarget.style.transform = ''; drag.current = null; };
  const stamp = () => { const next = Math.min(3, stamps + 1); setStamps(next); if (next === 3) finish(1); else setReplay(value => value + 1); };
  const reset = () => { setCompleted(values => values.map((value, index) => index === current ? false : value)); if (current === 1) setStamps(0); if (current === 2) setReveal(20); setReplay(value => value + 1); };
  return <section ref={root} id="claw-express" className={s.express} aria-labelledby="delivery-title" data-motion-owned>
    <div className={s.wrap}>
      <header className={s.routeHeader}><div><span className={s.routeKicker}>Syrena courier service / a working demonstration</span><h2 id="delivery-title">Claw <em>Express</em></h2></div><p>See how a project moves through the studio.<br/>Four stops. A little help from our courier.</p></header>
      <div className={c.stageTabs} role="group" aria-label="Explore the project stages">{stages.map((item,index) => <button key={item.label} type="button" aria-pressed={current === index} aria-controls="claw-workshop" onClick={() => setCurrent(index)} data-suggested={index > 0 && completed[index-1] && !completed[index]}><small>0{index+1}</small><strong>{item.label}</strong><span>{completed[index] ? '✓ Explored' : item.place}</span></button>)}</div>
      <div className={s.routeMap + ' ' + c.map} aria-hidden="true"><img className={s.harbour} src="/images/fish-market/harbour.webp" alt="" width="1500" height="500" loading="lazy"/><svg className={s.trail} viewBox="0 0 1000 300" preserveAspectRatio="none">{routes.map(d => <path key={d} data-courier-segment d={d}/>)}</svg><div ref={courier} className={c.courier}><img data-crab-art src="/images/fish-market/dispatch.webp" alt="" width="1000" height="667"/><span>{String(order.length).padStart(2,'0')} SERVICES</span></div>{stages.map((item,index) => <span key={item.label} className={c.station} style={{left:item.x+'%',top:item.y+'%'}}>0{index+1}</span>)}</div>
      <div id="claw-workshop" className={c.workshop}>
        <div className={c.explanation}><span className={c.eyebrow}>STOP 0{current+1} / {stage.place}</span><h3>{stage.title}</h3><p>{stage.copy}</p><p className={c.demoNote}>Try the process. These stamps are a demonstration, not a project approval.</p><div className={c.status} role="status">{completed[current] ? <><b>✓ EXPLORED</b> {stage.success}</> : 'Your turn ↓'}</div><div className={c.links}><button type="button" onClick={reset}>Replay this stop ↺</button><button type="button" onClick={onPreview}>Bring my slip to the studio ↗</button></div></div>
        <div className={c.activity} data-workshop-prop key={current}>
          {current === 0 && <><div className={c.loadScene}><button type="button" className={c.ticket} onClick={event => { if (!dragged.current || event.detail === 0) finish(0); }} onPointerDown={startDrag} onPointerMove={move} onPointerUp={drop} onPointerCancel={cancel}><small>PROJECT / 001</small><strong>One good idea.</strong><span>{order.length ? `${order.length} services on board` : 'Open brief / all welcome'}</span></button><div className={c.satchel} data-satchel data-loaded={completed[0]} data-action-prop><span>CLAW EXPRESS</span><strong>{completed[0] ? '✓ LOADED' : 'DROP BRIEF HERE'}</strong><small>GOAL + AUDIENCE + IDEAS</small></div></div><button type="button" className={c.action} onClick={() => finish(0)}>Load the brief ↗</button><p>Drag the ticket into the satchel, or press Load.</p></>}
          {current === 1 && <><div className={c.planCard}>{['Goal','Scope','Direction'].map((label,index) => <div key={label}><span>0{index+1} / {label}</span><b data-stamped={stamps > index}>{stamps > index ? 'AGREED*' : '—'}</b></div>)}<small>* In this demo. Real decisions happen together.</small></div><button type="button" className={c.stamp} data-action-prop onClick={stamp}>{stamps < 3 ? `STAMP ${['GOAL','SCOPE','DIRECTION'][stamps]}` : 'PLAN STAMPED ✓'}</button><p>One clear decision at a time.</p></>}
          {current === 2 && <><div className={c.poster}><Poster/><div className={c.finished} style={{clipPath:`inset(0 ${100-reveal}% 0 0)`}}><Poster finished/></div><span className={c.sliderLine} style={{left:reveal+'%'}} aria-hidden="true"/></div><label className={c.sliderLabel} htmlFor="claw-refinement">Sketch → finished sample <output>{reveal}%</output></label><input id="claw-refinement" type="range" min="0" max="100" value={reveal} onChange={event => {setReveal(Number(event.target.value));finish(2);}}/><p>A sample, shaped through feedback. Use arrow keys to explore.</p></>}
          {current === 3 && <><div className={c.deliveryScene}><div className={c.parcel} data-action-prop data-delivered={completed[3]}><span>SYRENA / HANDOVER</span><strong>{completed[3] ? 'READY ✓' : 'HANDLE WITH IDEAS'}</strong><i/></div><button type="button" className={c.lever} aria-label="Pull lever to dispatch the demo parcel" onClick={event => { if (!dragged.current || event.detail === 0) finish(3); }} onPointerDown={startDrag} onPointerMove={move} onPointerUp={drop} onPointerCancel={cancel}><span/><b>↓ PULL</b></button></div>{completed[3] ? <ul className={c.checklist}><li>✓ Final checks</li><li>✓ Agreed files</li><li>✓ Launch handover</li></ul> : <p>Pull the lever down, or press Dispatch.</p>}<button type="button" className={c.action} onClick={() => finish(3)}>Dispatch the parcel ↗</button></>}
        </div>
      </div>
    </div>
  </section>;
}
