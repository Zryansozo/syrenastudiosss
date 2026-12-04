import { useEffect, useRef, useState } from 'react';
import { useProjectDraft } from '../../context/projectDraft';
import ReceiptPreview from '../../components/ProjectReceipt/ReceiptPreview';
import ClawExpress from './ClawExpress';
import { capabilities } from '../../components/Studio/StudioKit';
import { marineServices } from '../../components/SeaObjectMorphCard/marineServices';
import s from './FishMarket.module.css';

const art = '/images/fish-market/';
const stock = marineServices.map(({ id }, index) => ({
  ...capabilities.find(service => service.id === id),
  number: String(index + 1).padStart(2, '0'),
}));
function TinCounter({ initialId, order, toggleOrder, onPreview }) {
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
            <button type="button" className={s.writeBrief} onClick={onPreview}>Take this to the studio <span aria-hidden="true">↗</span></button>
            <a className={s.back} href="#tin-counter">Back to the tins ↑</a>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function FishMarket({ serviceId, locationKey }) {
  const { draft, ensureDraft, toggleService } = useProjectDraft();
  const [preview, setPreview] = useState(false);
  const order = draft?.services || [];
  const openPreview = () => { ensureDraft(); setPreview(true); };
  const initialId = stock.some(item => item.id === serviceId) ? serviceId : 'identity';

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
      <TinCounter key={locationKey} initialId={initialId} order={order} toggleOrder={toggleService} onPreview={openPreview} />
      <ClawExpress order={order} onPreview={openPreview} />
      {preview && draft && <ReceiptPreview onClose={() => setPreview(false)}/>}
    </div>
  );
}
