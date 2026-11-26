
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PageTransition from '../../components/PageTransition/PageTransition';
import OceanWorld from '../../components/OceanWorld/OceanWorld';
import SeaObjectMorphCard from '../../components/SeaObjectMorphCard/SeaObjectMorphCard';
import { marineServices } from '../../components/SeaObjectMorphCard/marineServices';
import { Eyebrow, SeaMark, StudioCTA, ProjectCompass, capabilities } from '../../components/Studio/StudioKit';
import styles from './Services.module.css';
export default function Services() {
 const { hash } = useLocation();
 useEffect(() => {
  if (!hash) return;
  const timer = setTimeout(() => {
   const target = document.getElementById(hash.slice(1));
   if (!target) return;
   if (target.tagName === 'DETAILS') target.open = true;
   target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, 180);
  return () => clearTimeout(timer);
 }, [hash]);
 return <PageTransition><div className={'studio-page '+styles.page}>
  <section id="service-ocean" className={styles.oceanSection} data-ocean-section aria-labelledby="ocean-title">
   <OceanWorld/><div className={styles.oceanTopFade} aria-hidden="true"/><div className={styles.oceanBottomFade} aria-hidden="true"/>
   <div className={'studio-wrap '+styles.oceanContent}><div className={styles.oceanHeading}><Eyebrow>AN INTERACTIVE OCEAN</Eyebrow><h1 id="ocean-title">Pick a little curiosity.</h1><p>Tap a shell or sea creature to reveal its film. Tap it again to close.</p></div><div className={styles.serviceGrid}>{marineServices.map((item,index)=><div data-reveal="art" className={styles.postcardGridItem} key={item.image}><SeaObjectMorphCard videoSrc={'/videos/services/'+item.video} objectSrc={'/images/sea-triggers/'+item.image+'.webp'} objectLabel={item.label+' — '+item.image} objectSize={item.size} objectLift={item.lift} objectRotation={item.rotation}/><span className={styles.objectLabel}>0{index+1} / {item.label}</span></div>)}</div></div>
  </section>
  <div className={styles.flow}>
  <section className="studio-wrap studio-section"><div className="studio-split-heading"><div><Eyebrow>BENEATH THE SURFACE</Eyebrow><h2><span className="studio-reveal-line" data-reveal="heading">What we can</span><span className="studio-reveal-line" data-reveal="heading"><em>shape together.</em></span></h2></div><p>Every idea needs a different mix. These are the areas we’re building our studio around.</p></div><div className={styles.serviceList}>{capabilities.map((item,index)=><details id={item.id} className={styles.serviceDetail} key={item.id}><summary><span>0{index+1}</span><SeaMark kind={item.shape}/><h3>{item.title}</h3><Plus size={24}/></summary><div className={styles.detailBody}><p>{item.text}</p><div className="studio-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div></div></details>)}</div></section>
  <section className="studio-wrap studio-section"><ProjectCompass/></section>
  <section className="studio-wrap studio-section"><Eyebrow>A SHARED COURSE</Eyebrow><h2 className={styles.processTitle}><span className="studio-reveal-line" data-reveal="heading">From the first ripple</span><span className="studio-reveal-line" data-reveal="heading"><em>to something real.</em></span></h2><div className="studio-steps">{[
   ['Listen','Start with your idea, your audience, and the challenge worth solving.'],
   ['Find direction','Agree on a focused brief, a creative direction, and what matters most.'],
   ['Make & refine','Bring design, words, and development together, with room for feedback.'],
   ['Get ready to launch','Check the details, prepare the handover, and agree on the next steps.'],
  ].map(([title,text],i)=><article className="studio-step" key={title}><span>0{i+1}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
  <StudioCTA title="Not sure where" accent="to dip your toes?" text="Tell us what’s on your mind. We can start with a conversation and work out the shape of things together."/>
  </div>
 </div></PageTransition>;
}
