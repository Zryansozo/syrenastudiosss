import { useId } from 'react';
import styles from './TeamJourney.module.css';

export function Burst({ className = '' }) {
  return <svg className={className} viewBox="0 0 200 200" aria-hidden="true"><path fill="currentColor" d="m100 2 15 61 54-42-28 61 57 10-58 23 37 55-60-28-17 56-17-58-61 38 36-56-57-20 60-17-40-60 61 37z" /></svg>;
}

function Prop({ kind, ink }) {
  if (kind === 'pencil') return <g transform="rotate(-24 245 310)"><path d="M234 260h18v77l-9 22-9-22z" fill="#F7E49A" stroke={ink} strokeWidth="2"/><path d="M234 260h18v12h-18z" fill="#F48C79"/><path d="m239 348 4 11 4-11z" fill={ink}/><path d="M243 275v58" stroke={ink}/></g>;
  if (kind === 'paper') return <g transform="rotate(12 243 302)"><path d="m214 268 54 5-5 68-54-5z" fill="#F8F3E9" stroke={ink} strokeWidth="2"/><path d="m225 287 30 3m-31 9 24 3m-25 10 29 2" stroke="#779EE8" strokeWidth="3"/><path d="m251 274 16 15-17-1z" fill="#DCE8FA"/></g>;
  if (kind === 'lens') return <g transform="rotate(-22 241 296)"><circle cx="241" cy="282" r="24" fill="#DCE8FA" stroke="#F7E49A" strokeWidth="9"/><circle cx="241" cy="282" r="16" fill="none" stroke={ink} strokeWidth="2"/><path d="M241 308v43" stroke="#F7E49A" strokeWidth="12"/><path d="m230 278 10-8" stroke="#FFFEFA" strokeWidth="4"/></g>;
  if (kind === 'flower') return <g><path d="M242 342q-9-39 0-69m-4 47q22-25 29-14-5 20-29 14" stroke="#779EE8" fill="#779EE8" strokeWidth="4"/><g fill="#F48C79" transform="translate(243 267)">{[0,60,120,180,240,300].map(a=><ellipse key={a} cy="-14" rx="9" ry="16" transform={`rotate(${a})`}/>)}</g><circle cx="243" cy="267" r="11" fill="#F7E49A"/></g>;
  return <g transform="rotate(8 239 303)"><path d="M211 264h61v83h-61z" fill="#779EE8" stroke={ink} strokeWidth="2"/><path d="M220 265v80" stroke="#F8F3E9" strokeWidth="3"/><path d="M231 280h30v20h-30z" fill="#F8F3E9"/><path d="m235 288 19-1m-19 6h14" stroke={ink} strokeWidth="2"/><path d="m240 316 9 7 12-17" fill="none" stroke="#F7E49A" strokeWidth="4"/></g>;
}

export function PaperPerson({ person, index, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const ink = '#102B46', cream = '#F8F3E9', blue = '#DCE8FA';
  const trousers = person.outfit === 'rugby' ? cream : person.outfit === 'cardigan' ? blue : person.outfit === 'hoodie' ? '#779EE8' : ink;
  const shoe = person.outfit === 'blazer' ? blue : person.outfit === 'hoodie' ? cream : person.outfit === 'cardigan' ? ink : '#F7E49A';
  const head = 'M83 59 89 38 117 26 159 22 200 38 220 68 226 110 217 151 194 180 162 190 126 186 96 164 79 130 76 92Z';
  return <svg viewBox="0 0 300 500" className={`${styles.figure} ${className}`} data-paper-person={person.id} data-pose="0" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={`${uid}-cloth`} width={person.pattern === 'stripes' ? 28 : 24} height={person.pattern === 'stripes' ? 28 : 24} patternUnits="userSpaceOnUse">
        {person.pattern === 'stripes' ? <path d="M0 8h28M0 17h28" stroke={ink} strokeWidth="7"/> : person.pattern === 'dots' ? <><circle cx="5" cy="5" r="2" fill={cream}/><circle cx="17" cy="17" r="2" fill={cream}/></> : person.pattern === 'flowers' ? <g fill={blue} opacity=".65"><path d="m12 3 3 5 6-1-3 5 3 5-6-1-3 5-3-5-6 1 3-5-3-5 6 1z"/><circle cx="12" cy="12" r="3" fill="#F7E49A"/></g> : <><path d="M6 0v24M0 6h24" stroke={person.pattern === 'checks' ? '#779EE8' : ink} opacity=".35" strokeWidth="3"/><path d="M18 0v24M0 18h24" stroke={ink} opacity=".35" strokeWidth=".8"/></>}
      </pattern>
      <pattern id={`${uid}-paper`} width="7" height="9" patternUnits="userSpaceOnUse"><path d="m1 2 1 1m3 3 1 1" stroke={ink} opacity=".15" strokeWidth=".6"/></pattern>
      <clipPath id={`${uid}-face`}><path d={head}/></clipPath>
    </defs>
    {person.poses.map((pose, frame) => <g key={frame} data-pose-frame={frame}>
      <ellipse cx="151" cy="477" rx="119" ry="9" fill={ink} opacity=".24"/>
      <g transform={`translate(150 300) scale(${person.bodyScale}) translate(-150 -300) rotate(${pose.body} 150 300)`}>
        <g data-body-part="legs" transform={`rotate(${pose.leg} 147 317)`}>
          <path d="m105 300 52 4-13 133-65 2z" fill={trousers} stroke={cream} strokeWidth="3"/>
          <path d="m153 303 47-5 30 140-66 6z" fill={trousers} stroke={cream} strokeWidth="3"/>
          {person.outfit === 'blazer' && <><path d="m105 300 52 4-13 133-65 2z" fill={`url(#${uid}-cloth)`}/><path d="m153 303 47-5 30 140-66 6z" fill={`url(#${uid}-cloth)`}/></>}
          <path d="m119 321-15 104m73-105 26 108" stroke={ink} opacity=".25" strokeWidth="2"/>
          <g data-body-part="shoes" fill={shoe} stroke={cream} strokeWidth="3" strokeLinejoin="round">
            <path d="m82 423 56 6 6 29-20 13H26l-3-15 15-15 45-5z"/>
            <path d="m165 430 57-5 18 17 31 6 10 16-9 10-115-2-2-17z"/>
            <path d="M25 462h112m23 3 116 2" stroke={ink} strokeWidth="4"/>
            <path d="m71 443 39 2-6 13-42-2zM187 444l38-3 10 14-44 2z" stroke={ink} strokeWidth="2"/>
            <path d="m83 439 4 11m8-10 3 11m99-11 5 11m8-13 6 11" stroke={cream} strokeWidth="2"/>
          </g>
        </g>
        <g data-body-part="left-arm" transform={`rotate(${pose.left} 99 220)`}>
          <path d="m104 202-28 10-28 92 30 11 38-75z" fill={person.color} stroke={cream} strokeWidth="3"/>
          <path d="m51 294 30 9-7 22-30-9z" fill={blue}/><path d="m47 316 23 9-7 20-16 1-9-12z" fill={cream} stroke={ink} strokeWidth="1.5"/>
          <path d="m75 239-15 46" stroke={ink} strokeWidth="2" opacity=".35"/>
        </g>
        <g data-body-part="torso">
          <path d="m104 194 45-10 47 13 17 124-55 12-68-10z" fill={person.color} stroke={cream} strokeWidth="3"/>
          {person.outfit !== 'blazer' && <path d="m104 194 45-10 47 13 17 124-55 12-68-10z" fill={`url(#${uid}-cloth)`}/>}
          <path d="m127 192 23 20 22-21-7 139h-31z" fill={person.outfit === 'rugby' ? person.color : cream}/>
          {person.outfit === 'hoodie' ? <><path d="M110 211q-9-42 39-45 48 2 41 44l-40 21z" fill={blue} stroke={ink} strokeWidth="2"/><path d="m132 220-3 35m37-35 5 35" stroke={cream} strokeWidth="3"/><path d="m118 282-8 23 70-1-6-23" fill={ink} stroke={blue} strokeWidth="2"/></> : <><path d="m126 191 24 22-23 20-17-34zM172 191l-22 22 24 21 15-33z" fill={person.outfit === 'cardigan' ? '#F48C79' : cream} stroke={ink} strokeWidth="1.5"/><path d="M149 215v105" stroke={ink} opacity=".45"/>{[246,271,297].map(y=><circle key={y} cx="154" cy={y} r="2.8" fill={ink}/>)}<path d="m100 281 25 2-1 18-25-2m73-16 26-2 1 18-26 2" fill="none" stroke={ink} opacity=".6" strokeWidth="2"/></>}
          <path d="m104 194 45-10 47 13 17 124-55 12-68-10z" fill={`url(#${uid}-paper)`}/>
        </g>
        <g data-body-part="right-arm" transform={`rotate(${pose.right} 194 215)`}>
          <path d="m185 201 25 8 35 81-27 14-40-66z" fill={person.color} stroke={cream} strokeWidth="3"/>
          <path d="m215 288 27-12 10 21-28 13z" fill={blue}/><path d="m228 304 21-11 12 18-7 16-17-4z" fill={cream} stroke={ink} strokeWidth="1.5"/>
          <g data-body-part="prop" transform={`rotate(${pose.prop} 242 306)`}><Prop kind={person.prop} ink={ink}/></g>
        </g>
      </g>
      <g data-body-part="head" transform={`rotate(${pose.head} 150 176) translate(150 125) scale(${person.headScale}) translate(-150 -125)`}>
        <path d={head} fill={ink} transform="translate(5 5)" opacity=".3"/>
        <path d={head} fill={index % 2 ? blue : cream} stroke={cream} strokeWidth="4"/>
        {person.face ? <image href={person.face} x="76" y="22" width="150" height="170" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${uid}-face)`}/> : <>
          <path d={head} fill={`url(#${uid}-paper)`}/>
          <path d="M99 65v-13h14m75 0h13v13M99 145v13h14m75 0h13v-13" fill="none" stroke={ink} opacity=".4" strokeWidth="1.3"/>
          <text x="150" y="117" textAnchor="middle" fill={ink} fontFamily="Georgia,serif" fontStyle="italic" fontSize="49">0{index + 1}</text>
          <text x="150" y="139" textAnchor="middle" fill={ink} fontFamily="sans-serif" fontSize="8" letterSpacing="1.5">A FACE TO COME</text>
        </>}
      </g>
    </g>)}
  </svg>;
}

export function Mermaid({ className = '', mobile = false }) {
  return <div className={`${styles.mermaid} ${className}`} data-mermaid={mobile ? 'mobile' : 'desktop'} data-tail="0" aria-hidden="true">
    <svg viewBox="0 0 120 90" fill="none"><g fill="#F7E49A" stroke="#102B46" strokeWidth="1.5" strokeLinejoin="round">
      {['M68 49C52 50 51 65 34 59L12 43 14 63 2 75C27 84 59 80 77 56Z', 'M68 49C49 43 44 65 29 45L15 24 12 45 1 52C14 76 57 81 77 56Z', 'M68 49C49 66 44 55 28 66L6 64 16 77 7 87C32 89 60 77 77 56Z'].map((d,i)=><path key={i} data-tail-frame={i} d={d}/>)}
      <path d="M70 51 78 25 91 27 87 49 75 59z"/><path d="m82 31 17 11 17-7 2 5-18 10-21-10z"/><circle cx="88" cy="16" r="11" fill="#F8F3E9"/><path d="M77 16C69 0 94-1 97 9L85 6l-5 21-13-1z" fill="#779EE8"/>
    </g><path d="m55 57-20 11m24-6-12 6" stroke="#102B46" strokeWidth="1.4"/><g data-wake opacity=".65"><path d="M3 32q12 10 24 4M8 24l12 5" stroke="#DCE8FA" strokeWidth="2" strokeLinecap="round"/></g></svg>
  </div>;
}
