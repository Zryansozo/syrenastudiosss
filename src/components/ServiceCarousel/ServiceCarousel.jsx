import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoveHorizontal, ArrowUpRight } from 'lucide-react';
import { services } from './services';
import useOrbitCarousel from './useOrbitCarousel';
import { Eyebrow } from '../Studio/StudioKit';
import styles from './ServiceCarousel.module.css';

const number = (value) => String(value).padStart(2, '0');

export default function ServiceCarousel() {
  const sectionRef = useRef(null);
  const { trackRef, railRef, active } = useOrbitCarousel(services);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className={`studio-wrap studio-section ${styles.section} ${visible ? styles.visible : ''}`} aria-labelledby="home-service-slider-title">
      <div className={styles.edition} aria-hidden="true"><span>Syrena / Creative field guide</span><span>Six ways to make waves</span></div>
      <div className={styles.heading}>
        <div>
          <Eyebrow>EXPLORE THE POSSIBILITIES</Eyebrow>
          <h2 id="home-service-slider-title"><span data-reveal="strip" className={styles.script}>Find your current.</span><span data-reveal="strip" className={styles.headline}>A sea of <em>ideas.</em></span></h2>
        </div>
        <p>From your first idea to your next horizon. Find a little inspiration for what we could create together.</p>
      </div>
      <div className={styles.dragCue} id="service-slider-help"><MoveHorizontal size={20} aria-hidden="true" /><span>Drag around <span className={styles.cueSecondary}>/ click a card to dive in</span><span className={styles.srOnly}>. Use Left and Right arrow keys to turn the carousel, Home for the first service and End for the last.</span></span></div>
      <div data-motion-owned id="home-service-track" ref={trackRef} className={styles.track} role="region" aria-roledescription="carousel" aria-label="Explore six services" aria-describedby="service-slider-help" tabIndex={0}>
        {services.map((item, index) => (
          <article className={styles.card} key={item.id} style={{ '--card-index': index }} data-active={active === index} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${services.length}`}>
            <Link to="/services" className={styles.poster} aria-labelledby={`service-card-${item.id}`} draggable="false">
              <div className={styles.cardEdition} aria-hidden="true"><span>Syrena / Studio services</span><span>{number(index + 1)}</span></div>
              <h3 id={`service-card-${item.id}`} className={styles.title}>{item.title[0]}<span>{item.title[1]}</span></h3>
              <div className={styles.artwork} aria-hidden="true"><img src={`/images/service-posters/${item.id}-v2.webp`} alt="" width="768" height="768" loading="lazy" decoding="async" draggable="false" /></div>
              <div className={styles.cardCopy}>
                <strong>{item.note}</strong>
                <p className={styles.copy}>{item.description}</p>
                <ul className={styles.includes} aria-label="Includes">{item.includes.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              </div>
              <span className={styles.cardLink}>Explore service <ArrowUpRight size={20} aria-hidden="true" /></span>
            </Link>
          </article>
        ))}
      </div>
      <div data-reveal="action" className={styles.navigation}>
        <span className={styles.count} aria-live="polite" aria-atomic="true">{number(active + 1)} <span>/ {number(services.length)}</span><span className={styles.srOnly}>: {services[active].title.join(' ')}</span></span>
        <input ref={railRef} className={styles.rail} type="range" min="0" max="1000" step="1" defaultValue="0" aria-label="Service cards position" aria-controls="home-service-track" />
        <span className={styles.hint}>YOUR NEXT MOVE <MoveHorizontal size={16} aria-hidden="true" /></span>
      </div>
    </section>
  );
}
