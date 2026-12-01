import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useStudioMotion } from '../../context/studioMotion';
import styles from './TeamPoster.module.css';

// Illustrated personas. The captions can be replaced with studio names and roles.
const crew = [
  { id: 'hibiscus', revision: 2, caption: 'The spark', thought: 'What if…?', gesture: 'mid-step in coral dotted trousers, amber glasses and a hibiscus', mark: 'spark' },
  { id: 'stripes', caption: 'The thinker', thought: 'Hear me out.', gesture: 'adjusting blue glasses in a striped rugby shirt', mark: 'orbit' },
  { id: 'hoodie', caption: 'The deep diver', thought: 'In the zone.', gesture: 'tilting their head above a floral navy hoodie', mark: 'ripple' },
  { id: 'wave', revision: 2, caption: 'The sunshine', thought: 'Oh, hey!', gesture: 'smiling and waving in a coral jacket', mark: 'rays' },
  { id: 'sketchbook', caption: 'The observer', thought: 'Worth a sketch.', gesture: 'holding a blue notebook, wearing dark glasses and a checked skirt', mark: 'pencil' },
];

function Doodle({ mark }) {
  const drawings = {
    spark: <path fill="currentColor" stroke="none" d="m49 5 8 35 27-23-14 31 25 5-29 9 11 29-25-20-13 23-1-28-28 6 22-23L8 35l31 4z" />,
    orbit: <><ellipse cx="50" cy="52" rx="43" ry="17" transform="rotate(-35 50 52)" /><path d="M71 12l2 9 9 2-9 3-2 8-3-8-8-3 8-2z" fill="currentColor" /></>,
    ripple: <><path d="M7 52q12-19 24-3t24-4 24-1q7 8 15 2M13 67q10-13 20-2t22-3 22-1" /></>,
    rays: <path d="M18 57 7 47m24-7L21 18m28 15 4-22m13 28 13-17" />,
    pencil: <><path d="M10 81q18 1 35-17c19-23 4-39-4-32-11 10 15 25 35-2m-15 6 17-9-2 18" /></>,
  };
  return <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[mark]}</svg>;
}

function PaperScene({ mark }) {
  const scenes = {
    spark: <>
      <g className={styles.sun}><circle cx="151" cy="62" r="26" fill="var(--butter)" /><path d="M151 22v-9m23 17 7-9m-53 10-6-8m67 31 10-1m-78-6-10-3" /></g>
      <path fill="var(--royal-blue)" stroke="none" d="M1 135c22-5 34-20 47-40 13-21 36-53 67-46-27 7-33 41-13 48 13 5 26-4 37-15-4 22 11 27 27 20 12-5 24-15 42-20-17 17-24 40-48 52-29 15-63 7-85 17-23 9-51 7-74-16Z" />
      <path d="M8 134c31-6 48-39 64-58m56 43c33 1 48-12 66-22M14 145l18-6m7-4 7-3" stroke="var(--powder-blue)" />
    </>,
    orbit: <>
      <g transform="rotate(-28 106 99)">
        <ellipse cx="106" cy="99" rx="96" ry="31" stroke="var(--signature-blue)" />
        <ellipse cx="107" cy="102" rx="86" ry="25" stroke="var(--signature-blue)" strokeDasharray="1 7" />
        <ellipse cx="106" cy="99" rx="45" ry="46" fill="var(--signature-blue)" stroke="none" />
        <path d="M64 91q47 20 86 5M62 99q46 19 86 5m-75 22q42 9 66-3" stroke="var(--ocean-navy)" />
        <path d="M10 100c10 37 169 43 190 1" stroke="var(--paper)" strokeWidth="3" />
        <circle className={styles.satellite} cx="20" cy="85" r="7" fill="var(--coral)" stroke="none" />
      </g>
    </>,
    ripple: <>
      <path fill="var(--powder-blue)" stroke="none" d="M41 145C1 123 0 76 23 47 45 16 97 11 134 24c31 11 53 32 65 70-20 30-54 56-92 65-20 5-46-1-66-14Z" />
      <g stroke="var(--royal-blue)"><path d="M198 94c-42 12-68-7-73-37-29-28-85-15-96 22-12 43 42 72 62 42 16-24-14-46-27-29-7 10 6 20 13 13" strokeWidth="3" />
      <path d="m26 51 18 5m-31 9 22 4m-29 14 22 1m-22 16 24-4m-16 20 22-9m-8 22 17-14m-3 24 13-17m6 23 6-20m13 22 1-22m17 22-5-22m24 17-11-22m29 16-16-23m31 15-18-22m30 11-19-19m32 9-20-19" /></g>
    </>,
    rays: <>
      <path fill="var(--soft-coral)" stroke="none" d="m104 10 12 41 32-27-10 43 45-12-28 34 44 9-44 15 28 29-43-8 9 37-33-22-11 31-14-33-31 24 7-37-39 12 23-33-40-7 38-17-27-23 40 4-7-38 32 25z" />
      <g className={styles.sunLines}><path d="m156 26 8-13m6 32 14-7m-106-9-3-13m116 112 12 4" stroke="var(--butter)" /></g>
    </>,
    pencil: <>
      <g className={styles.boat}>
        <path d="m9 102 55-9 48-63 22 56 64-30-36 75-89 22z" fill="var(--signature-blue)" />
        <path d="m65 93 47-63-5 68z" fill="var(--paper)" /><path d="m112 30 22 56-27 12z" fill="var(--powder-blue)" />
        <path d="m9 102 98-4 91-42-76 74z" fill="var(--powder-blue)" /><path d="m9 102 113 28 76-74-36 75-89 22z" fill="var(--signature-blue)" />
        <path d="m15 104 106 25m-49 19 45-15m27-17 27-28" stroke="var(--paper)" />
      </g><path d="M30 157q16 6 33-1m60 1q20-3 37-12" stroke="var(--signature-blue)" />
    </>,
  };
  return <svg viewBox="0 0 210 182" className={styles.paperScene} aria-hidden="true" fill="none" stroke="var(--ocean-navy)" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">{scenes[mark]}</svg>;
}

function Character({ person, index, moving, selected, onSelect }) {
  const base = '/images/about/team/' + person.id;
  const revision = person.revision ? '?v=' + person.revision : '';
  return (
    <li className={styles.member} data-person={person.id} style={{ '--order': index }}>
      <button type="button" className={styles.portrait} onClick={onSelect} aria-pressed={selected}
        aria-label={`${person.caption}, ${person.gesture}. ${person.thought}`}>
        <span className={styles.art}>
          <PaperScene mark={person.mark} />
          <span className={styles.doodle}><Doodle mark={person.mark} /></span>
          <span className={styles.ground} aria-hidden="true" />
          <img className={styles.figure} src={`${base}.webp${revision}`} alt="" decoding="async" />
          {moving && <img className={styles.figure} src={`${base}-motion.webp${revision}`} alt="" decoding="async" onLoad={event => event.currentTarget.dataset.ready = 'true'} />}
          <span className={styles.thought} aria-hidden="true">{person.thought}</span>
        </span>
        <span className={styles.caption}>{person.caption}</span>
      </button>
    </li>
  );
}

export default function TeamPoster() {
  const { enabled, reduced, introComplete } = useStudioMotion();
  const [visiblePeople, setVisiblePeople] = useState(() => new Set());
  const [entered, setEntered] = useState(false);
  const [visibleTab, setVisibleTab] = useState(!document.hidden);
  const [selected, setSelected] = useState(null);
  const [position, setPosition] = useState(0);
  const rail = useRef(null);
  const motion = enabled && !reduced;

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (introComplete && entries.some(entry => entry.isIntersecting)) setEntered(true);
      setVisiblePeople(previous => {
        const next = new Set(previous);
        for (const entry of entries) {
          const id = entry.target.dataset.person;
          if (entry.isIntersecting) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    });
    for (const member of rail.current.children) observer.observe(member);
    const resize = new ResizeObserver(updatePosition);
    resize.observe(rail.current);
    const visibility = () => setVisibleTab(!document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [introComplete]);

  function updatePosition() {
    const list = rail.current;
    const center = list.getBoundingClientRect().left + list.clientWidth / 2;
    const distances = Array.from(list.children, child => {
      const rect = child.getBoundingClientRect();
      return Math.abs(rect.left + rect.width / 2 - center);
    });
    setPosition(distances.indexOf(Math.min(...distances)));
  }

  function move(direction) {
    const list = rail.current;
    const next = list.children[position + direction];
    if (!next) return;
    const offset = next.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + offset - (list.clientWidth - next.offsetWidth) / 2, behavior: motion ? 'smooth' : 'instant' });
  }

  return (
    <section id="team" aria-labelledby="team-title" className={styles.poster}
      data-entered={entered} data-motion={motion}>
      <div>
        <div className={styles.kicker}>
          <svg aria-hidden="true" viewBox="0 0 31 17"><path d="M1 7q4-8 9-1t10-1q5-7 10-1M1 14q4-8 9-1t10-1q5-7 10-1" /></svg>
          THE PEOPLE BEHIND THE MAGIC
        </div>
        <header className={styles.heading}>
          <h1 id="team-title">Meet the humans <em>behind it.
            <svg aria-hidden="true" viewBox="0 0 250 18" preserveAspectRatio="none"><path d="M3 11Q111 0 246 8M39 15Q141 6 222 12" /></svg>
          </em></h1>
          <p>Different personalities. One creative mind.</p>
        </header>
        <div className={styles.stage}>
        <ul ref={rail} className={styles.lineup} aria-label="The illustrated studio team" onScroll={updatePosition}>
          {crew.map((person, index) => <Character key={person.id} person={person} index={index}
            moving={motion && introComplete && visiblePeople.has(person.id) && visibleTab}
            selected={selected === person.id} onSelect={() => setSelected(selected === person.id ? null : person.id)} />)}
        </ul>
        </div>
        <div className={styles.controls}>
          <button type="button" aria-label="Previous team member" disabled={position === 0} onClick={() => move(-1)}><ArrowLeft /></button>
          <span aria-live="polite" aria-atomic="true">{position + 1} / {crew.length}</span>
          <button type="button" aria-label="Next team member" disabled={position === crew.length - 1} onClick={() => move(1)}><ArrowRight /></button>
        </div>
      </div>
    </section>
  );
}
