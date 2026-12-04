import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PageTransition from '../../components/PageTransition/PageTransition';
import OceanWorld from '../../components/OceanWorld/OceanWorld';
import SeaObjectMorphCard from '../../components/SeaObjectMorphCard/SeaObjectMorphCard';
import { marineServices } from '../../components/SeaObjectMorphCard/marineServices';
import { Eyebrow } from '../../components/Studio/StudioKit';
import FishMarket from './FishMarket';
import styles from './Services.module.css';

export default function Services() {
  const { hash, key } = useLocation();
  const serviceId = hash.slice(1);
  const isService = marineServices.some(item => item.id === serviceId);

  useEffect(() => {
    if (!hash) return;
    const counterTarget = window.matchMedia('(max-width: 760px)').matches ? 'market-slip' : 'tin-counter';
    const target = document.getElementById(isService ? counterTarget : serviceId);
    const frame = requestAnimationFrame(() => target?.scrollIntoView({ behavior: 'instant', block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [hash, key, isService, serviceId]);

  return (
    <PageTransition>
      <div className={'studio-page ' + styles.page}>
        <section id="service-ocean" className={styles.oceanSection} data-ocean-section aria-labelledby="ocean-title">
          <OceanWorld />
          <div className={styles.oceanTopFade} aria-hidden="true" />
          <div className={styles.oceanBottomFade} aria-hidden="true" />
          <div className={'studio-wrap ' + styles.oceanContent}>
            <div className={styles.oceanHeading}>
              <Eyebrow>AN INTERACTIVE OCEAN</Eyebrow>
              <h1 id="ocean-title">Pick a little curiosity.</h1>
              <p>Tap a shell or sea creature to reveal its film. Tap it again to close.</p>
            </div>
            <div className={styles.serviceGrid}>
              {marineServices.map((item, index) => (
                <div data-reveal="art" className={styles.postcardGridItem} key={item.id}>
                  <SeaObjectMorphCard videoSrc={'/videos/services/' + item.video}
                    objectSrc={'/images/sea-triggers/' + item.image + '.webp'}
                    objectLabel={item.label + ' — ' + item.image} objectSize={item.size}
                    objectLift={item.lift} objectRotation={item.rotation} />
                  <Link to={'/services#' + item.id} className={styles.objectLabel}>0{index + 1} / {item.label} ↗</Link>
                </div>
              ))}
            </div>
          </div>
        </section>
        <FishMarket serviceId={serviceId} locationKey={key} />
      </div>
    </PageTransition>
  );
}
