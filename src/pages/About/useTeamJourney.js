import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useStudioMotion } from '../../context/studioMotion';
import { useLenis } from '../../context/SmoothScrollContext';
import { regions, edges, stops, itinerary, connections, worldPoint } from './journeyData';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
const clamp = n => Math.max(0, Math.min(1, n));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = gsap.parseEase('power1.inOut');
const mix = (a, b, p) => ({ x: lerp(a.x,b.x,p), y: lerp(a.y,b.y,p), scale: lerp(a.scale,b.scale,p) });

export default function useTeamJourney(rootRef) {
  const { enabled, introComplete } = useStudioMotion();
  const { lenis, scrollTo } = useLenis();
  const lenisRef = useRef(lenis);
  useLayoutEffect(() => { lenisRef.current = lenis; }, [lenis]);
  const saved = useRef(null);
  const hashApplied = useRef(false);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const stage = root.querySelector('[data-stage]'), world = root.querySelector('[data-world]');
    const intro = root.querySelector('[data-intro]'), finale = root.querySelector('[data-finale]');
    const mermaid = root.querySelector('[data-mermaid]');
    const landmarks = [...root.querySelectorAll('[data-stop]')];
    const status = root.querySelector('[data-status]');
    const links = [...root.querySelectorAll('[data-jump]')];
    let context, master, trigger, segments = [], stopTimes = {}, finalStart = 0, total = 0;
    let disposed = false, resizeTimer, restore = saved.current, pendingFrame;
    let width = window.innerWidth, height = window.innerHeight;
    // The provider already defaults to static for reduced motion. An explicit
    // "Enable full motion" choice must be allowed to start the journey.
    const animated = enabled && introComplete;
    const moveScroll = y => { lenisRef.current?.resize(); scrollTo(y, { immediate: true, force: true }); };
    function snapshot() {
      if (master && trigger) return { time: master.time(), stop: root.dataset.activeStop, visible: trigger.isActive || (trigger.progress === 1 && stage.getBoundingClientRect().bottom > 100), animated: true };
      const nearest = landmarks.find(el => el.getBoundingClientRect().bottom > window.innerHeight * .4);
      return { stop: nearest?.dataset.stop || 'summary', visible: root.getBoundingClientRect().top < 0 && root.getBoundingClientRect().bottom > 0, animated: false };
    }
    function restorePosition(position) {
      if (!position?.visible) return;
      if (animated && trigger) {
        const time = position.animated ? position.time : stopTimes[position.stop] ?? total;
        moveScroll(trigger.start + clamp(time / total) * (trigger.end - trigger.start));
        ScrollTrigger.update(); master.time(time, false);
      } else {
        const target = landmarks.find(el => el.dataset.stop === position.stop) || finale;
        moveScroll(target.getBoundingClientRect().top + window.scrollY - 110);
      }
    }
    function setup() {
      if (disposed) return;
      context?.revert(); master = null; trigger = null; segments = []; stopTimes = {};
      world.style.transform = ''; intro.inert = false; finale.inert = false;
      root.dataset.layout = animated ? 'trail' : 'static';
      root.dataset.motion = animated ? 'active' : 'static';
      delete root.dataset.journeyTime;
      root.querySelectorAll('[data-paper-person]').forEach(el => { el.dataset.pose = '0'; });
      context = gsap.context(() => {
        if (!animated) return;
        const w = stage.clientWidth, h = stage.clientHeight;
        const compact = w < 760, centre = { x: w / 2, y: h / 2 - (compact ? 12 : 0) };
        const safeWidth = w - (compact ? 24 : 120), safeHeight = h - (compact ? 180 : 160);
        const frames = new Map();
        stops.forEach(stop => {
          const point = worldPoint(stop.region, [stop.x,stop.y]);
          const element = root.querySelector(`[data-stop="${stop.id}"] [data-stop-content]`);
          const boxWidth = element.offsetWidth, boxHeight = element.offsetHeight;
          const gap = compact ? 33 : 45, outer = compact ? 27 : 40;
          const left = stop.side === 'left' ? point.x - gap - boxWidth : point.x - outer;
          const right = stop.side === 'left' ? point.x + outer : point.x + gap + boxWidth;
          const top = Math.min(point.y-outer,point.y+stop.contentY-boxHeight/2);
          const bottom = Math.max(point.y+outer,point.y+stop.contentY+boxHeight/2);
          frames.set(stop.id, { x: (left + right) / 2, y: (top+bottom)/2, scale: Math.min(1.12, safeWidth / (right - left + 14), safeHeight / (bottom-top+35)), point, element });
        });
        const first = frames.get(stops[0].id);
        const transitScale = Math.min(.95, safeWidth / 650, safeHeight / 610);
        const paths = new Map([...root.querySelectorAll('[data-edge]')].map(path => [path.dataset.edge, path]));
        paths.forEach(path => gsap.set(path, { strokeDasharray: path.getTotalLength(), strokeDashoffset: path.getTotalLength() }));
        gsap.set(root.querySelector('[data-shared-copy]'), { opacity: 0 });
        gsap.set(world, { opacity: 0 });
        gsap.set(mermaid, { opacity: 0 });
        gsap.set(finale, { opacity: 0, x: compact ? 35 : 100 });
        gsap.set(root.querySelectorAll('[data-name-piece]'), { opacity: 0, y: -22, scale: .8 });
        gsap.set(root.querySelector('[data-final-copy]'), { opacity: 0, y: 20 });
        gsap.set(landmarks.map(el => el.querySelector('[data-stop-content]')), { opacity: .13 });
        finale.inert = true;
        const camera = pose => { world.style.transform = `translate3d(${centre.x - pose.x * pose.scale}px,${centre.y - pose.y * pose.scale}px,0) scale(${pose.scale})`; };
        camera(first);
        let activeCache = '';
        const poseArrivals = new Map();
        const update = () => {
          const time = master.time();
          root.dataset.journeyTime = time.toFixed(3);
          const segment = segments.find(item => time >= item.start && time < item.end) || segments.at(-1);
          let pose = first, active = 'intro';
          if (time >= .65 && time < finalStart && segment) {
            const p = clamp((time - segment.start) / (segment.end - segment.start));
            active = segment.stop || segment.previousStop || 'shweta-person';
            if (segment.path) {
              const e = ease(p), point = segment.path.getPointAtLength(lerp(segment.from,segment.to,e) * segment.path.getTotalLength());
              const offset = segment.offset;
              pose = { x: point.x + offset.x + lerp(segment.startDelta.x,segment.endDelta.x,e), y: point.y + offset.y + lerp(segment.startDelta.y,segment.endDelta.y,e), scale: lerp(segment.startFrame.scale,segment.endFrame.scale,e) };
              mermaid.dataset.tail = String(Math.floor(p * 9) % 3);
            } else pose = segment.frame;
          } else if (time >= finalStart) {
            active = 'summary';
            const last = frames.get('astha-skills');
            const overview = { x: 1000, y: 2900, scale: Math.min(w / 2100,h / 5900) * .83 };
            const assembled = { x: 2700 + centre.x, y: centre.y, scale: 1 };
            pose = time < finalStart + .95 ? mix(last, overview, ease(clamp((time-finalStart)/.95))) : mix(overview,assembled,ease(clamp((time-finalStart-.95)/.9)));
          }
          camera(pose);
          intro.inert = time > .55;
          finale.inert = time < finalStart + 3.2;
          if (active !== activeCache) {
            activeCache = active; root.dataset.activeStop = active;
            const stop = stops.find(item => item.id === active);
            const region = regions.find(item => item.id === stop?.region);
            landmarks.forEach(el=>{el.style.zIndex=el.dataset.stop===active?'2':'1';});
            status.textContent = active === 'summary' ? 'FIVE PEOPLE / SYRENA' : stop ? `${region.person.toUpperCase()} / ${stop.kind.toUpperCase()}` : 'FOLLOW THE THREAD';
            links.forEach(link => {
              const activeJump = active === 'astha-skills' ? 'astha-skills' : `${region?.person}-person`;
              if (link.dataset.jump === activeJump) link.setAttribute('aria-current','step');
              else link.removeAttribute('aria-current');
            });
          }
          poseArrivals.forEach(({figure,arrival})=>{
            const frame = String(Math.min(2,Math.floor(clamp((time-arrival+.3)/.45)*3)));
            if(figure.dataset.pose!==frame)figure.dataset.pose=frame;
          });
        };
        master = gsap.timeline({ defaults: { ease: 'power1.inOut' }, onUpdate: update, scrollTrigger: { id: 'about-continuous-trail', trigger: stage, pin: stage, start: `top top+=${window.innerWidth <= 850 ? 72 : 88}`, end: () => `+=${window.innerHeight * total}`, scrub: .28, anticipatePin: 1, invalidateOnRefresh: true } });
        trigger = master.scrollTrigger;
        master.to(intro, { opacity: 0, scale: 1.06, duration: .45 }, .15).to(world, { opacity: 1, duration: .4 }, .35).to(mermaid, { opacity: 1, duration: .2 }, .65);
        const firstPoint = first.point;
        gsap.set(mermaid, { x: firstPoint.x, y: firstPoint.y, xPercent:-50, yPercent:-50 });
        const drawn = new Set();
        let at = .75, previousFrame = first, previousPoint = first.point, previousStop = '';
        itinerary.forEach(item => {
          const stop = stops.find(stop => stop.id === item.stop);
          let path, offset = {x:0,y:0};
          if (item.edge) {
            path = paths.get(item.edge);
            const region = regions.find(region => region.id === edges.find(edge => edge.id === item.edge).region);
            offset = {x:region.x,y:region.y};
          } else if (item.connect) path = paths.get(connections.find(connection => connection.item === item).id);
          let targetFrame;
          if (path) {
            const from = item.start ?? (item.reverse ? 1 : 0), to = item.end ?? (item.reverse ? 0 : 1);
            const endpoint = path.getPointAtLength(path.getTotalLength() * to);
            const end = { x: endpoint.x + offset.x, y: endpoint.y + offset.y };
            targetFrame = stop ? frames.get(stop.id) : { ...end, scale: transitScale };
            const duration = Math.max(.35,Math.min(.6,path.getTotalLength() * Math.abs(to-from)/1600));
            const startpoint = path.getPointAtLength(path.getTotalLength() * from);
            const start = {x:startpoint.x+offset.x,y:startpoint.y+offset.y};
            segments.push({ start:at,end:at+duration,path,from,to,offset,startFrame:previousFrame,endFrame:targetFrame,startDelta:{x:previousFrame.x-start.x,y:previousFrame.y-start.y},endDelta:{x:targetFrame.x-end.x,y:targetFrame.y-end.y},stop:item.stop,previousStop });
            // Authored world-space coordinates avoid zero-width SVG alignment
            // matrices on the vertical strokes and remain valid as the camera moves.
            const rawPath = MotionPathPlugin.getRawPath(path).map(segment => segment.slice());
            MotionPathPlugin.transformRawPath(rawPath,1,0,0,1,offset.x,offset.y);
            master.to(mermaid, { motionPath: { path:MotionPathPlugin.rawPathToString(rawPath), autoRotate:true, start:from, end:to }, duration, immediateRender:false }, at);
            if (!drawn.has(path)) {
              if (item.reverse) gsap.set(path,{strokeDashoffset:-path.getTotalLength()});
              master.to(path,{strokeDashoffset:0,duration},at); drawn.add(path);
            }
            master.fromTo(mermaid.querySelector('[data-wake]'),{opacity:.8},{opacity:.1,duration,immediateRender:false},at);
            at += duration; previousPoint = end;
          } else targetFrame = frames.get(item.stop) || { ...previousPoint,scale:transitScale };
          if (stop) {
            const element = frames.get(stop.id).element;
            if(stop.kind==='person')poseArrivals.set(stop.id,{figure:element.querySelector('[data-paper-person]'),arrival:at});
            master.to(element,{opacity:1,duration:.18},Math.max(.6,at-.18));
            if (previousStop && previousStop !== stop.id) master.to(frames.get(previousStop).element,{opacity:.2,duration:.2},Math.max(.6,at-.35));
            const holdEnd = at + stop.hold;
            segments.push({start:at,end:holdEnd,frame:targetFrame,stop:stop.id});
            stopTimes[stop.id] = at + stop.hold * .5;
            master.to({}, {duration:stop.hold},at);
            previousStop = stop.id; at = holdEnd;
          }
          previousFrame = targetFrame;
        });
        finalStart = at;
        master.addLabel('assembly',at);
        master.to(landmarks,{opacity:0,duration:.5},at).to(mermaid,{opacity:0,duration:.4},at)
          .to(root.querySelectorAll('[data-connectors],[data-extra-connector]'),{opacity:0,duration:.65},at+.35)
          .to(root.querySelector('[data-shared-copy]'),{opacity:1,duration:.2},at+.45);
        // Fit the actual glyph bounds, not the line boxes, for a clean handoff.
        const stageRect = stage.getBoundingClientRect();
        const measure = document.createElement('canvas').getContext('2d');
        root.querySelectorAll('[data-letter-group]').forEach(group => {
          const letter = group.dataset.letterGroup;
          const span = root.querySelector(`[data-final-letter="${letter}"]`);
          const rect = span.getBoundingClientRect();
          const type = getComputedStyle(span); measure.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
          const m = measure.measureText(letter), ascent = m.fontBoundingBoxAscent ?? parseFloat(type.fontSize)*.8, descent = m.fontBoundingBoxDescent ?? parseFloat(type.fontSize)*.2;
          const capHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
          const top = rect.top-stageRect.top+(rect.height-ascent-descent)/2+ascent-m.actualBoundingBoxAscent;
          const region = regions.find(region => region.id.includes(letter));
          const box = group.getBBox(), sx=rect.width/box.width, sy=capHeight/box.height;
          // Finale initially sits to the right; subtract its entrance translation.
          const finalX = rect.left-stageRect.left-(compact?35:100)+2700;
          master.to(group,{svgOrigin:'0 0',x:finalX-region.x-box.x*sx,y:top-region.y-box.y*sy,scaleX:sx,scaleY:sy,duration:1.15},at+.65);
        });
        master.to(root.querySelectorAll('[data-letter-group] [data-ink],[data-shared-copy]'),{strokeWidth:9,duration:.5},at+1);
        master.to(world,{opacity:0,duration:.25},at+1.8).to(finale,{opacity:1,x:0,duration:.35},at+1.75)
          .to(root.querySelectorAll('[data-name-piece]'),{opacity:1,y:0,scale:1,duration:.4,stagger:.035},at+2.15)
          .to(root.querySelector('[data-final-copy]'),{opacity:1,y:0,duration:.4},at+3.15)
          .to({}, {duration:.2},at+3.55);
        total = master.duration(); root.dataset.journeyDuration = total.toFixed(3);
        root.dataset.stopTimes = JSON.stringify(stopTimes);
        update();
      },root);
      ScrollTrigger.refresh();
      restorePosition(restore);
      restore = null;
    }
    function onResize() {
      if (Math.abs(window.innerWidth-width)<8 && Math.abs(window.innerHeight-height)<100) return;
      if (!resizeTimer) restore = snapshot();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(()=>{resizeTimer=null;width=window.innerWidth;height=window.innerHeight;setup();},180);
    }
    function jump(event) {
      const anchor = event.target.closest('[data-jump],a[href="#studio-story"],a[href="#team"]');
      if (!anchor) return;
      event.preventDefault();event.stopPropagation();
      const id = anchor.dataset.jump || (anchor.hash === '#team' ? 'intro' : 'shweta-about');
      const target = id === 'summary' ? finale : id === 'intro' ? intro : landmarks.find(el=>el.dataset.stop===id);
      if(!animated||!trigger){
        scrollTo(target,{offset:-100,immediate:true,onComplete:()=>{target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}});return;
      }
      const time = id === 'summary' ? total : id === 'intro' ? 0 : stopTimes[id];
      scrollTo(trigger.start+(time/total)*(trigger.end-trigger.start),{duration:.85,onComplete:()=>{master.time(time);if(id==='summary')finale.inert=false;target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}});
    }
    function applyHash() {
      if(!animated || disposed)return;
      const hash=location.hash.slice(1);
      const target=hash==='studio-summary'?'summary':hash==='studio-story'?'shweta-about':stops.some(stop=>stop.id===hash)?hash:null;
      if(target){cancelAnimationFrame(pendingFrame);pendingFrame=requestAnimationFrame(()=>{if(!disposed)restorePosition({visible:true,animated:false,stop:target});});}
    }
    setup();
    if(animated && !hashApplied.current && location.hash){
      hashApplied.current=true;
      document.fonts.ready.then(applyHash);
    }
    if(document.fonts.status!=='loaded')document.fonts.ready.then(()=>{if(!disposed){restore=snapshot();setup();}});
    // The scroll provider replaces Lenis in its passive effect when motion changes.
    // Restore again on the next frame after that provider has measured the new pin.
    const initialRestore = saved.current;
    if(initialRestore?.visible)pendingFrame=requestAnimationFrame(()=>{if(!disposed)restorePosition(initialRestore);});
    window.addEventListener('resize',onResize);window.addEventListener('hashchange',applyHash);document.addEventListener('click',jump,true);
    return ()=>{
      saved.current=snapshot();disposed=true;clearTimeout(resizeTimer);cancelAnimationFrame(pendingFrame);
      window.removeEventListener('resize',onResize);window.removeEventListener('hashchange',applyHash);document.removeEventListener('click',jump,true);
      context?.revert();world.style.transform='';intro.inert=false;finale.inert=false;delete root.dataset.layout;
    };
  },[rootRef,enabled,introComplete,scrollTo]);
}
