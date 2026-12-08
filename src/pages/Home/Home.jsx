import PageTransition from '../../components/PageTransition/PageTransition';
import BroadcastHero from '../../components/BroadcastHero/BroadcastHero';
import { Action, Eyebrow, SeaMark, StudioCTA, CapabilityCards } from '../../components/Studio/StudioKit';
import ServiceCarousel from '../../components/ServiceCarousel/ServiceCarousel';
import styles from './Home.module.css';
import CalendarBlog from '../../components/CalendarBlog/CalendarBlog';
import ProjectSwitch from '../../components/ProjectSwitch/ProjectSwitch';

export default function Home() {
 return <PageTransition><div className={'studio-page '+styles.page}>
  <BroadcastHero/>
  <div className={styles.flow}>
  <div data-reveal="strip" className="studio-ribbon studio-wrap"><span>STRATEGY WITH DEPTH</span><SeaMark/><span>DESIGN WITH CHARACTER</span><SeaMark/><span>A FRESH CREATIVE CURRENT</span></div>
  <section id="below-the-surface" className={'studio-wrap studio-section '+styles.intro} aria-labelledby="home-about-title">
    <div className={styles.aboutPoster}>
      <div className={styles.aboutEdition}>
        <Eyebrow>Inside Syrena</Eyebrow>
        <Eyebrow>Studio notes / 01</Eyebrow>
      </div>

      <h2 id="home-about-title">
        <span data-reveal="strip" className={styles.aboutScript}>Small beginnings.</span>{' '}
        <span data-reveal="strip" className={styles.aboutHeadline}><span>Wide-open</span> horizons.</span>
      </h2>

      <div className={styles.aboutCollage} aria-hidden="true">
        <div data-reveal="art" className={styles.aboutPortrait}>
          <img src="/images/about/wavy-lens.webp" alt="" width="1056" height="792" loading="lazy" />
        </div>
        <div data-reveal="art" className={styles.aboutPostcard}>
          <img src="/images/about/lighthouse-postcard.webp" alt="" width="900" height="600" loading="lazy" />
          <span>From the Syrena coast</span>
        </div>
        <img data-reveal="art" className={styles.aboutShell} src="/images/about/chrome-shell.webp" alt="" width="600" height="600" loading="lazy" />
        <div data-reveal="art" className={styles.aboutStamp}>
          <SeaMark kind="wave" />
          <span>Curious by nature</span>
        </div>
      </div>

      <div className={styles.aboutCopy}>
        <p>We’re building Syrena around a simple idea: good strategy and a playful imagination belong together.</p>
        <div className="studio-actions">
          <Action to="/about" secondary>Get to know Syrena</Action>
        </div>
      </div>
    </div>
  </section>
  <section className="studio-wrap studio-section"><div className="studio-split-heading"><div><Eyebrow>WHAT WE’RE HERE TO CREATE</Eyebrow><h2><span className="studio-reveal-line" data-reveal="heading">A little depth.</span><span className="studio-reveal-line" data-reveal="heading"><em>A lot of possibility.</em></span></h2></div><p>Start with one idea or connect a few. We’ll help shape a direction that makes sense for your next chapter.</p></div><CapabilityCards/></section>
  <ProjectSwitch/>
  <ServiceCarousel/>
  <CalendarBlog/>
  <StudioCTA showDivider={false} variant="invitation"/>
  </div>
 </div></PageTransition>;
}
