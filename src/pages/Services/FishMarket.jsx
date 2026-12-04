import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { capabilities } from '../../components/Studio/StudioKit';
import { marineServices } from '../../components/SeaObjectMorphCard/marineServices';
import s from './FishMarket.module.css';

const art = '/images/fish-market/';
const stock = marineServices.map(({ id }, index) => ({
  ...capabilities.find(service => service.id === id),
  number: String(index + 1).padStart(2, '0'),
}));
const stops = [
  { name: 'Brief Bay', x: 13, y: 67, title: 'Drop off your idea.', copy: 'Tell us who you want to reach, what you’re making and what you’d like to change.' },
  { name: 'Pencil Point', x: 36, y: 35, title: 'Plot a direction.', copy: 'Together we choose the right services and settle on a brief, a scope and a creative direction.' },
  { name: 'The Printworks', x: 63, y: 69, title: 'Make it together.', copy: 'We write, design and build. You see the work in progress and help shape the details.' },
  { name: 'Launch Pier', x: 86, y: 33, title: 'Ready to launch.', copy: 'We check the final work, wrap up the files and hand over what you need to take it live.' },
];

function TinCounter({ initialId, order, toggleOrder }) {
  const [activeId, setActiveId] = useState(initialId);
  const active = stock.find(item => item.id === activeId);
  const slip = useRef(null);
  const openButton = useRef(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!opened) return;
    const outsideClick = event => {
      if (!openButton.current?.contains(event.target)) setOpened(false);
    };
    const escape = event => {
      if (event.key === 'Escape') setOpened(false);
    };
    document.addEventListener('click', outsideClick, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outsideClick, true);
      document.removeEventListener('keydown', escape);
    };
  }, [opened]);
  function openTin(id, button) {
    if (opened && id === activeId) {
      setOpened(false);
      return;
    }
    openButton.current = button;
    setActiveId(id);
    setOpened(true);
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => {
        slip.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        slip.current?.focus({ preventScroll: true });
      });
    }
  }
  return (
    <section id="tin-counter" className={s.counter} aria-labelledby="counter-title">
      <div className={s.wrap}>
        <div className={s.counterHeading}>
          <h2 id="counter-title">Pick your <em>tins.</em></h2>
          <p>Open a tin to see what’s inside.<br /> Add the services you like to your project slip.</p>
        </div>
        <div className={s.table}>
          <div className={s.display} role="group" aria-label="Service tins">
            {stock.map(item => (
              <button type="button" key={item.id} className={s.tin} aria-pressed={opened && activeId === item.id}
                data-open={opened && activeId === item.id} aria-controls="market-slip" onClick={event => openTin(item.id, event.currentTarget)}>
                <span className={s.can} aria-hidden="true">
                  <span className={s.ingredients}>{item.tags.map(tag => <b key={tag}>{tag}</b>)}</span>
                  <img src={art + item.id + '.webp'} alt="" width="720" height="480" loading="lazy" />
                </span>
                <span className={s.tag}><small>{item.number}</small>{item.title}<i aria-hidden="true">{order.includes(item.id) ? '✓' : '↗'}</i></span>
              </button>
            ))}
          </div>
          <aside id="market-slip" ref={slip} tabIndex={-1} className={s.slip} aria-label="Project slip">
            <div className={s.receiptBrand}>SYRENA <i>Fish Market</i></div>
            <div className={s.receiptMeta}><span>Project slip</span><span>Qty. {String(order.length).padStart(2,'0')}</span></div>
            <div className={s.inside} aria-live="polite">
              <small>Inside tin {active.number}</small>
              <h3>{active.title}</h3>
              <p>{active.text}</p>
              <ul>{active.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
            </div>
            <button type="button" className={s.add} aria-pressed={order.includes(activeId)} onClick={() => toggleOrder(activeId)}>
              {order.includes(activeId) ? '− Remove from slip' : '+ Add to my slip'}
            </button>
            <div className={s.orderItems} aria-live="polite">
              {order.length ? <><small>On your slip</small><ul>{order.map(id => <li key={id}>{stock.find(item => item.id === id).title}</li>)}</ul></>
                : <p>Your slip is empty. You can also start with an open brief.</p>}
            </div>
            <Link className={s.writeBrief} to={briefUrl(order)}>Take this to the studio <span aria-hidden="true">↗</span></Link>
            <a className={s.back} href="#tin-counter">Back to the tins ↑</a>
          </aside>
        </div>
      </div>
    </section>
  );
}

function briefUrl(order) {
  const titles = order.map(id => stock.find(item => item.id === id).title);
  return titles.length ? '/contact?interest=' + encodeURIComponent(titles.join(', ')) : '/contact';
}

function ClawExpress({ order }) {
  const [current, setCurrent] = useState(0);
  const stop = stops[current];
  return (
    <section id="claw-express" className={s.express} aria-labelledby="delivery-title">
      <div className={s.wrap}>
        <header className={s.routeHeader}>
          <div><span className={s.routeKicker}>Syrena courier service</span>
            <h2 id="delivery-title">Claw <em>Express</em></h2></div>
          <p>Follow your brief through the studio.<br />Pick a stop on the harbour route.</p>
        </header>
        <div className={s.routeMap} role="group" aria-label="Harbour route stops">
          <img className={s.harbour} src={art + 'harbour.webp'} alt="" width="1500" height="500" loading="lazy" />
          <svg className={s.trail} viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M130 201 C225 274 219 67 360 105 S497 262 630 207 S747 56 860 99" />
          </svg>
          <img className={s.courier} style={{ left: stop.x + '%', top: stop.y + '%' }}
            src={art + 'dispatch.webp'} width="1000" height="667" alt="A parcel-carrying crab on blue roller skates." loading="lazy" />
          {stops.map((station, index) => (
            <button key={station.name} type="button" className={s.pin}
              style={{ left: station.x + '%', top: station.y + '%' }}
              aria-label={'Stop ' + (index + 1) + ', ' + station.name}
              aria-pressed={current === index} aria-controls="route-slip" onClick={() => setCurrent(index)}>
              <b>0{index + 1}</b><span>{station.name}</span>
            </button>
          ))}
        </div>
        <div id="route-slip" className={s.waybill}>
          <div className={s.stopCode}><small>Stop</small><strong>0{current + 1}</strong></div>
          <div className={s.stopCopy} aria-live="polite"><small>{stop.name}</small><h3>{stop.title}</h3><p>{stop.copy}</p></div>
          <div className={s.dispatchActions}>
            <button type="button" onClick={() => setCurrent((current + 1) % stops.length)}>
              {current === stops.length - 1 ? 'Back to the bay' : 'Next stop'} <span aria-hidden="true">→</span></button>
            <Link to={briefUrl(order)}>Start a project ↗</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FishMarket({ serviceId, locationKey }) {
  const [order, setOrder] = useState([]);
  const initialId = stock.some(item => item.id === serviceId) ? serviceId : 'identity';
  function toggleOrder(id) {
    setOrder(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  return (
    <div className={s.market}>
      <section className={s.front} id="fish-market" aria-labelledby="market-title">
        <div className={s.awning} aria-hidden="true" />
        <div className={s.wrap + ' ' + s.poster}>
          <div className={s.sign}>
            <span className={s.shopName}>Syrena Studio’s</span>
            <h2 id="market-title"><em>Fish</em><strong>Market</strong></h2>
            <p>Brand, web, words and a few other good catches. Choose what goes into your creative brief.</p>
            <a className={s.counterLink} href="#tin-counter">Visit the tin counter <span aria-hidden="true">↓</span></a>
          </div>
          <img className={s.merchant} src={art + 'shopkeeper.webp'} width="1120" height="746" alt="A wind-up cash register in a sailor cap waves a curling receipt." />
        </div>
      </section>
      <TinCounter key={locationKey} initialId={initialId} order={order} toggleOrder={toggleOrder} />
      <ClawExpress order={order} />
    </div>
  );
}
