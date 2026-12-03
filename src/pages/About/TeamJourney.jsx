import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Burst, Mermaid, PaperPerson } from './JourneyArtwork';
import { regions, edges, stops, people, connections, letterAnchors } from './journeyData';
import useTeamJourney from './useTeamJourney';
import { useStudioMotion } from '../../context/studioMotion';
import styles from './TeamJourney.module.css';

function TrailMap() {
  return <svg className={styles.map} width="1900" height="5900" viewBox="0 0 1900 5900" aria-hidden="true">
    <g data-connectors>{connections.map(connection => <path key={connection.id} data-edge={connection.id} data-ink className={styles.connector} d={connection.d}/>)}</g>
    {regions.map(region => <g key={region.id} transform={`translate(${region.x} ${region.y})`}>
      {[...region.id].map(letter => <g key={letter} data-letter-group={letter}>
        {edges.filter(edge => edge.region === region.id && edge.letter === letter).map(edge => <g key={edge.id}><path className={styles.guide} d={edge.d}/><path data-edge={edge.id} data-ink className={styles.ink} d={edge.d}/></g>)}
        {letter === 'A' && <path data-shared-copy className={styles.ink} d="M700 740L900 100"/>}
      </g>)}
      {edges.filter(edge => edge.region === region.id && !edge.letter).map(edge => <path key={edge.id} data-edge={edge.id} data-ink data-extra-connector className={styles.connector} d={edge.d}/>)}
    </g>)}
  </svg>;
}

function Landmark({ stop, person, index }) {
  const region = regions.find(item => item.id === stop.region);
  return <section id={stop.id === 'shweta-about' ? 'studio-story' : stop.id} className={`${styles.landmark} ${styles[stop.kind]}`} data-stop={stop.id} data-kind={stop.kind} data-side={stop.side} aria-labelledby={`${stop.id}-title`} style={{ '--point-x': `${region.x + stop.x}px`, '--point-y': `${region.y + stop.y}px`, '--content-y': `${stop.contentY}px` }}>
    <span className={styles.marker} data-marker aria-hidden="true"><i/><small>{String(index + 1).padStart(2,'0')}</small></span>
    <div className={styles.landmarkContent} data-stop-content>
      {stop.kind === 'person' ? <>
        <span className={styles.kicker}>MEET / 0{people.indexOf(person) + 1}</span><h2 id={`${stop.id}-title`}>{person.name}</h2>
        <div className={styles.portrait}><Burst className={styles.burst}/><PaperPerson person={person} index={people.indexOf(person)}/></div>
        <span className={styles.footnote}>PORTRAIT TO FOLLOW / THREE-POSE STUDY</span>
      </> : stop.kind === 'name' ? <>
        <span className={styles.kicker}>NEXT ON THE THREAD</span><h2 id={`${stop.id}-title`}>{person.name}</h2><span className={styles.nameArrow} aria-hidden="true">↙</span>
      </> : <>
        <div className={styles.paperTop}><span>{person.name.toUpperCase()} / {stop.region === 'NA' ? 'N–A' : stop.region}</span><span>0{people.indexOf(person) + 1}</span></div>
        <h2 id={`${stop.id}-title`}>{stop.kind === 'about' ? 'A little about' : 'A knack for'}<em>{stop.kind === 'about' ? person.name + '.' : 'what’s next.'}</em></h2>
        {stop.kind === 'about' ? <p>{person.bio || `${person.name}’s story will live here. A few words about the person behind the work — coming soon.`}</p> : <><p>Skills & specialities to follow.</p><ul>{(person.skills || ['Skill to come', 'Skill to come', 'Skill to come']).map((skill, i) => <li key={i}><span>0{i + 1}</span>{skill}<span aria-hidden="true">↗</span></li>)}</ul></>}
        <span className={styles.draft}>CONTENT PLACEHOLDER / NOT A BIOGRAPHY</span>
      </>}
    </div>
  </section>;
}

export default function TeamJourney() {
  const root = useRef(null);
  const { enabled, reduced, setMotionEnabled } = useStudioMotion();
  useTeamJourney(root);
  return <section ref={root} id="team" className={styles.journey} aria-labelledby="team-title" data-motion-owned>
    <div className={styles.stage} data-stage>
      <div className={styles.edition}><span>SYRENA / FOLLOW THE HUMANS</span><a href="#studio-summary" data-jump="summary">Skip to studio summary ↗</a></div>
      <header className={styles.intro} data-intro>
        {!enabled && <div className={styles.motionNotice}><p>{reduced ? 'Your device prefers reduced motion. You’re viewing the still version.' : 'Site motion is paused. You’re viewing the still version.'}</p><button type="button" onClick={() => setMotionEnabled(true)}>Enable the scroll journey ↗</button></div>}
        <span className={styles.kicker}>FIVE PEOPLE. ONE CONTINUOUS THREAD.</span><h1 id="team-title">Meet the humans<em>behind it.</em></h1>
        <div className={styles.lineup} aria-hidden="true">{people.map((person, i) => <div key={person.id}><PaperPerson person={person} index={i}/><span>{person.name}</span></div>)}</div>
        <div className={styles.introFoot}><p>Follow a little curiosity.<br/>See where it takes you.</p><a href="#shweta-person" data-jump="shweta-person">Follow Shweta’s trail ↓</a><span>PROTOTYPE / FACES & STORIES TO FOLLOW</span></div>
      </header>
      <div className={styles.viewport} data-viewport>
        <div className={styles.world} data-world><TrailMap/><div className={styles.landmarks}>{stops.map((stop, i) => <Landmark key={stop.id} stop={stop} person={people.find(person => person.id === regions.find(region => region.id === stop.region).person)} index={i}/>)}</div><Mermaid/></div>
      </div>
      <section id="studio-summary" tabIndex={-1} className={styles.finale} data-finale aria-labelledby="summary-title">
        <span className={styles.kicker}>EVERY THREAD BELONGS SOMEWHERE.</span>
        <div className={styles.names} aria-label="Syrena: Shweta, Aryan, Viraj, Jitendra and Astha">
          {letterAnchors.map(anchor => <div key={anchor.letter} className={styles.nameColumn} data-name={anchor.name} aria-hidden="true"><div className={styles.above}>{[...anchor.above].map((letter, i) => <span data-name-piece key={i}>{letter}</span>)}</div><span className={styles.anchor} data-final-letter={anchor.letter}>{anchor.letter}</span><div className={styles.below}>{[...anchor.below].map((letter, i) => <span data-name-piece key={i}>{letter}</span>)}</div></div>)}
          <span className={styles.nameBridge} data-name-piece aria-hidden="true"/>
        </div>
        <div data-final-copy><h2 id="summary-title">Different personalities.<br/><em>One creative mind.</em></h2><div className={styles.actions}><Link to="/contact">Let’s make something ↗</Link><Link to="/work">Explore our work ↗</Link></div></div>
      </section>
      <nav className={styles.progress} aria-label="Jump to a trail"><span data-status>FOLLOW THE THREAD</span><div>{people.map(person => <a key={person.id} href={`#${person.id}-person`} data-jump={`${person.id}-person`} aria-label={`Meet ${person.name}`}>{person.letter}</a>)}<a href="#astha-skills" data-jump="astha-skills" aria-label="Explore Astha’s A trail">A</a></div><span className={styles.scrollHint}>SCROLL TO EXPLORE ↓</span></nav>
    </div>
  </section>;
}
