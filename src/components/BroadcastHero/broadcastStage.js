import * as THREE from 'three';
import { gsap } from 'gsap';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function rounded(width, height, depth, radius = .14) {
  const s = new THREE.Shape(), x = -width / 2, y = -height / 2;
  s.moveTo(x + radius, y); s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius); s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height); s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius); s.quadraticCurveTo(x, y, x + radius, y);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -depth / 2); return g;
}

function artwork(canvas, kind, state, time = 0) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  c.save(); c.scale(w / 1024, h / 768);
  c.fillStyle = '#102b46'; c.fillRect(0, 0, 1024, 768);
  if (kind === 0) {
    const colors = ['#efe3ae', '#759cae', '#304c6b', '#c1d5e0', '#b2a66e', '#162e49'];
    colors.forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 171, 0, 172, 768); });
    c.fillStyle = '#0a182d'; c.fillRect(0, 470, 1024, 220); c.fillStyle = '#efe3ae'; c.font = 'bold 95px monospace'; c.fillText('88 : 4', 260, 618);
  } else if (kind === 1) {
    c.fillStyle = '#e9d68f'; c.fillRect(0, 0, 1024, 768); c.strokeStyle = '#102b46'; c.lineWidth = 7;
    for (let i = 0; i < 20; i++) { c.beginPath(); c.ellipse(512, 380, 22 + i * 30, 30 + i * 20, -.25, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#102b46'; c.beginPath(); c.ellipse(512, 380, 65, 130, -.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e9d68f'; c.fillRect(520, 320, 19, 46);
  } else if (kind === 2) {
    c.strokeStyle = '#a9c2d3'; c.lineWidth = 2;
    for (let y = 0; y < 800; y += 28) { c.beginPath(); for (let x = 0; x <= 1024; x += 16) { const yy = y + Math.sin(x / 90 + y / 80) * 60; if (!x) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); }
    c.fillStyle = '#efe3ae'; c.font = 'bold 225px thunder, Impact, sans-serif'; c.fillText('SYRENA', 95, 460);
  } else {
    const connected = state.locked;
    c.fillStyle = connected ? '#e9dfac' : '#adc7d4'; c.fillRect(0, 0, 1024, 768);
    c.strokeStyle = '#102b46'; c.lineWidth = 2;
    for (let i = 0; i < 15; i++) { c.beginPath(); c.ellipse(750, 380, 50 + i * 26, 90 + i * 32, -.32 + Math.sin(time * .15) * .04, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#102b46'; c.beginPath(); c.ellipse(750, 380, 60, 110, -.32, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e9dfac'; c.beginPath(); c.arc(760, 355, 17, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#102b46'; c.fillRect(38, 39, 948, 47); c.fillStyle = '#e9dfac'; c.font = 'bold 23px monospace'; c.fillText('SYRENA  /  THE OTHER SIDE OF ORDINARY', 61, 72);
    c.fillStyle = '#102b46'; c.font = '900 131px thunder, Impact, sans-serif';
    let lines = ['IS ANYBODY', 'OUT THERE?'];
    if (connected) lines = state.choice === null ? ['WHAT ARE', 'YOU BRINGING?'] : [['AN IDEA.', 'A BEGINNING.'], ['A QUESTION.', 'A NEW DOOR.'], ['UNFINISHED.', 'FULL OF LIFE.']][state.choice];
    c.fillText(lines[0], 58, 305); c.fillText(lines[1], 58, 432);
    c.fillStyle = '#102b46'; c.fillRect(45, 583, 935, 126); c.fillStyle = '#e9dfac'; c.font = '23px monospace';
    c.fillText(connected ? 'INPUT OPEN. THE STATION IS LISTENING.' : 'MOVE TO TUNE. GRAB TO SHIFT REALITY.', 69, 630);
    c.font = 'bold 38px monospace'; c.fillText(`${state.frequency.toFixed(1)} MHz`, 69, 683);
    c.font = '20px monospace'; c.fillText(connected ? 'CONNECTION ESTABLISHED ↗' : 'SEEKING 88.4', 575, 680);
  }
  c.restore();
}

export function createBroadcastStage(host, options) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.25 : 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x091e39, 0);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x091e39, .018);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xacc9e8, 0x030913, 1.8));
  const key = new THREE.DirectionalLight(0xf6dfa0, 3); key.position.set(-7, 9, 11); scene.add(key);
  const fill = new THREE.DirectionalLight(0x6695b6, 2.1); fill.position.set(8, 2, 4); scene.add(fill);
  const installation = new THREE.Group(); scene.add(installation);
  const textures = new Set(), materials = new Set(), geometries = new Set();
  const mat = (color, roughness = .7) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); materials.add(m); return m; };
  const foregroundCream = mat(0xd9d3b7), cream = mat(0xaeb6ab), navy = mat(0x223b4c), dark = mat(0x060e19), trim = mat(0x627b82), yellow = mat(0xc5b784);
  const casing = rounded(6, 4.6, 1.65, .22), face = rounded(6.12, 4.6, .2, .24), bezel = rounded(4.86, 3.98, .17, .35);
  const knobGeometry = new THREE.CylinderGeometry(.28, .28, .3, 24), smallKnob = new THREE.CylinderGeometry(.15, .15, .24, 16);
  const ventGeometry = new THREE.BoxGeometry(.63, .035, .04), markerGeometry = new THREE.BoxGeometry(.045, .21, .035);
  [casing, face, bezel, knobGeometry, smallKnob, ventGeometry, markerGeometry].forEach(g => geometries.add(g));
  const screenGeometry = new THREE.PlaneGeometry(4.45, 3.53, 24, 20); geometries.add(screenGeometry);
  const pos = screenGeometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / 2.225, y = pos.getY(i) / 1.765; pos.setZ(i, .17 * (1 - x*x) * (1-y*y)); }
  const maps = [0, 1, 2, 3].map(kind => { const canvas = document.createElement('canvas'); canvas.width = kind === 3 ? 1024 : 512; canvas.height = kind === 3 ? 768 : 384; artwork(canvas, kind, options); const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.add(texture); return { canvas, texture }; });
  const screenMaterials = [];
  function screenMaterial(index, foreground) {
    const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { map: {value:maps[index % 3].texture}, clock:{value:0}, clarity:{value:0}, lit:{value:1}, seed:{value:index * 1.37}, echo:{value:0}, sweep:{value:-1}, passage:{value:0} },
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D map;uniform float clock,clarity,lit,seed,echo,sweep,passage;varying vec2 vUv;
      float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 p=vUv*2.-1.;vec2 q=abs(p)-vec2(.84,.78);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.17;float mask=1.-smoothstep(-.015,.006,d);
      vec2 uv=vUv;uv.x+=sin(uv.y*39.+clock*1.3+seed)*.025*(1.-clarity);float band=exp(-pow((uv.y-sweep)*65.,2.));uv.x+=band*.045;vec3 c=texture2D(map,uv).rgb;
      float n=noise(floor(vUv*vec2(360.,250.))+floor(clock*9.)+seed);c=mix(vec3(.08,.16,.22)+n*.19,c,.38+clarity*.62);
      c*=.94+.06*sin(vUv.y*630.);c*=1.-.2*dot(p,p);c=mix(c,vec3(.88,.78,.45),echo*.32);c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),passage);c*=lit;c+=vec3(.05,.08,.1)*pow(max(0.,1.-length(vUv-vec2(.2,.9))),12.)*(1.-passage);c+=vec3(.18)*band*(1.-passage);c+=vec3(.25)*exp(-dot(p,p)*80.)*smoothstep(.15,.5,passage)*(1.-smoothstep(.8,1.,passage));gl_FragColor=vec4(c,mask);
      #include <colorspace_fragment>
      }` });
    if (foreground) m.uniforms.map.value = maps[3].texture;
    materials.add(m); screenMaterials.push(m); return m;
  }
  function mesh(g, m, parent, x=0, y=0, z=0) { const o = new THREE.Mesh(g,m); o.position.set(x,y,z); parent.add(o); return o; }
  const targets=[];
  function television(index, x, y, z, scale, rotation, foreground = false) {
    const group = new THREE.Group(); group.position.set(x,y,z); group.scale.setScalar(scale); group.rotation.set(.015, rotation, index % 2 ? .025 : -.025); installation.add(group);
    mesh(casing, index % 3 === 0 ? cream : navy, group,0,0,-.45);
    mesh(face, foreground ? foregroundCream : index % 3 === 0 ? yellow : trim,group,0,0,.45);
    mesh(bezel,dark,group,-.47,.1,.65);
    const screen=mesh(screenGeometry,screenMaterial(index,foreground),group,-.47,.1,.79);
    const dial=mesh(knobGeometry,dark,group,2.48,1.2,.82);dial.rotation.x=Math.PI/2;
    const marker=mesh(markerGeometry,cream,group,2.48,1.29,1.0);
    const power=mesh(smallKnob,dark,group,2.48,.43,.8);power.rotation.x=Math.PI/2;
    for(let i=0;i<8;i++)mesh(ventGeometry,dark,group,2.44,-.4-i*.11,.59);
    if(foreground){group.children.forEach(child=>{child.userData.kind='receiver';targets.push(child);});dial.userData.kind='dial';power.userData.kind='power';}
    return {group,marker,screen};
  }
  // An uneven, physically stacked wall; the central receiver sits well in front of it.
  const placements=[[-9,-2.3,-3,.68,.13],[-4.7,-2.3,-4,.72,-.12],[0,-2.3,-4,.65,.08],[-9.6,.8,-4,.69,-.17],[-5.1,1,-5,.8,.05],[.2,.7,-4,.73,-.16],[-8,4.1,-5,.66,.08],[-3.6,4.5,-5,.71,-.12],[1,3.8,-6,.57,.16],[-5.6,7.1,-6,.54,.13],[-1.8,6.9,-7,.54,-.19],[4.3,-2.1,-6,.53,-.32]];
  const wall = placements.map((p,i)=>television(i,...p));
  const main = television(20,-3.6,-1.6,3.8,1.15,-.12,true);
  const mainScreen = screenMaterials[screenMaterials.length-1];
  const floorGeometry=new THREE.PlaneGeometry(100,100);geometries.add(floorGeometry);
  const floorMat=mat(0x18324b,.3);floorMat.transparent=true;floorMat.opacity=0;floorMat.depthWrite=false;mesh(floorGeometry,floorMat,scene,0,-4.38,0).rotation.x=-Math.PI/2;
  // A soft pool of light anchors the stack without expensive full-scene shadows.
  const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=128;const gc=glowCanvas.getContext('2d');const gr=gc.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#b8c1a345');gr.addColorStop(1,'#b8c1a300');gc.fillStyle=gr;gc.fillRect(0,0,128,128);const glowMap=new THREE.CanvasTexture(glowCanvas);textures.add(glowMap);const glowMat=new THREE.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false});materials.add(glowMat);const glowGeo=new THREE.PlaneGeometry(25,17);geometries.add(glowGeo);mesh(glowGeo,glowMat,scene,-3,-4.34,0).rotation.x=-Math.PI/2;
  function cable(points,r=.035){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),48,r,6,false);geometries.add(g);mesh(g,dark,installation);}
  cable([[-10,11,-5],[-9,7,-4],[-11,2,-3],[-9,-4,0],[-4,-4.3,5],[2,-4.3,6],[4,-4,3]]);
  cable([[2,12,-7],[1,7,-4],[3,4,-3],[2,-1,-3],[6,-4.3,2],[8,-4.3,6]]);
  cable([[-3,12,-5],[-4,8,-4],[-1,3,-3],[-3,-3,-2],[-7,-4.3,6],[-2,-4.3,8]]);
  const projector=new THREE.Group();projector.position.set(5,-3.25,3.3);projector.rotation.y=-.3;scene.add(projector);
  const projectorGeo=rounded(2.3,1.45,2,.12);geometries.add(projectorGeo);mesh(projectorGeo,navy,projector);
  const lensGeo=new THREE.CylinderGeometry(.46,.48,.65,32);geometries.add(lensGeo);const lens=mesh(lensGeo,dark,projector,0,0,1.2);lens.rotation.x=Math.PI/2;
  const lensGlassGeo=new THREE.CircleGeometry(.37,32);geometries.add(lensGlassGeo);const lensMat=new THREE.MeshBasicMaterial({color:0xe8d99c});materials.add(lensMat);mesh(lensGlassGeo,lensMat,projector,0,0,1.54);
  for(let i=0;i<6;i++)mesh(ventGeometry,trim,projector,.65,.45-i*.15,1.02);
  const beamGeo=new THREE.ConeGeometry(3.2,10,32,1,true);beamGeo.translate(0,-5,0);beamGeo.rotateX(-Math.PI/2);geometries.add(beamGeo);const beamMat=new THREE.MeshBasicMaterial({color:0xf7e49a,transparent:true,opacity:.015,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});materials.add(beamMat);const beam=mesh(beamGeo,beamMat,projector,0,0,1.5);beam.rotation.y=-.45;
  let disposed=false,visible=true,raf=0,last=0,time=0,lastDraw=-1,dirty=true,drag=null,tween=null,cinematic=null;
  const aim={x:0,y:0,grab:0};const arrival={y:22,roll:-.18};let compact=false;
  let state={...options};const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function wake(){if(!disposed&&visible&&!raf)raf=requestAnimationFrame(render);}
  const followX=gsap.quickTo(aim,'x',{duration:.3,ease:'power3.out',onUpdate:wake});
  const followY=gsap.quickTo(aim,'y',{duration:.38,ease:'power3.out',onUpdate:wake});
  const grabTo=gsap.quickTo(aim,'grab',{duration:.3,ease:'power2.out',onUpdate:wake});
  function settle(){if(state.paused||cinematic)return;followX(0);followY(0);grabTo(0);}
  // Each receiver falls independently. The front TV arrives last, in front of the stack.
  const entrance=gsap.timeline({delay:.65,onUpdate:wake,onComplete:()=>{host.dataset.arrival='complete';wake();}});
  host.dataset.arrival='falling';
  wall.forEach(({group},i)=>{
    const y=group.position.y,roll=group.rotation.z,start=i*.14;
    group.position.y=y+23;group.rotation.z=roll+(i%2?.22:-.22);
    entrance.to(group.position,{y,duration:.95,ease:'bounce.out'},start);
    entrance.to(group.rotation,{z:roll,duration:1.05,ease:'elastic.out(1,.65)'},start+.14);
  });
  entrance.to(arrival,{y:0,roll:0,duration:1.15,ease:'bounce.out'},1.55);
  if(state.paused)entrance.progress(1);

  // One renderer travels into the dialog's top layer; no second WebGL context or
  // bitmap substitute. The camera and receiver pose are held until the return.
  function cinematicFraming() {
    if(disposed)return null;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const rect=host.getBoundingClientRect();
    const projected=main.screen.getWorldPosition(new THREE.Vector3()).project(camera);
    const y=rect.top+(1-projected.y)*rect.height/2;
    const x=rect.left+(projected.x+1)*rect.width/2;
    const corners=[[-2.225,-1.765],[2.225,1.765]].map(([cx,cy])=>main.screen.localToWorld(new THREE.Vector3(cx,cy,0)).project(camera));
    const ys=corners.map(p=>rect.top+(1-p.y)*rect.height/2);
    return { visible:projected.z<1&&x>=0&&x<=innerWidth&&Math.min(...ys)>=85&&Math.max(...ys)<=innerHeight-20,
      scrollY:clamp(window.scrollY+y-innerHeight*.53,0,Math.max(0,document.documentElement.scrollHeight-innerHeight)) };
  }
  function beginCinematic(layer) {
    if(disposed||cinematic)return null;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const rect=host.getBoundingClientRect();
    const center=main.screen.getWorldPosition(new THREE.Vector3());
    const projected=center.clone().project(camera);
    const anchor={x:rect.left+(projected.x+1)*rect.width/2,y:rect.top+(1-projected.y)*rect.height/2};
    if(rect.width<1||rect.height<1||projected.z>1||anchor.x<0||anchor.x>innerWidth||anchor.y<0||anchor.y>innerHeight)return null;
    const saved={position:camera.position.clone(),quaternion:camera.quaternion.clone(),style:renderer.domElement.getAttribute('style'),next:renderer.domElement.nextSibling,arrivalPlaying:entrance.isActive(),compact};
    const returnCamera=camera.clone();
    const orientation=main.screen.getWorldQuaternion(new THREE.Quaternion());
    const destination=center.clone().add(new THREE.Vector3(0,0,.72).applyQuaternion(orientation));
    const controls={travel:0,dim:0,sweep:-1};
    entrance.pause();followX.tween.pause();followY.tween.pause();grabTo.tween.pause();
    layer.appendChild(renderer.domElement);
    layer.dataset.portal='three';
    let sizeWidth=0,sizeHeight=0;
    const session={
      controls,anchor:{x:anchor.x/innerWidth,y:anchor.y/innerHeight},
      get active(){return !disposed&&cinematic===session;},
      paint(){
        if(!session.active)return;
        const r=host.getBoundingClientRect(),p=controls.travel;
        const nextCompact=r.width<760;
        if(nextCompact!==saved.compact){
          const ax=state.paused?0:aim.x,ay=state.paused?0:aim.y;
          returnCamera.position.set((nextCompact?-3.3:.4)+ax*.7,(nextCompact?2:2.2)-ay*.35,nextCompact?31:23);
          returnCamera.lookAt(nextCompact?-3.3:-.4,1,0);
          saved.position.copy(returnCamera.position);saved.quaternion.copy(returnCamera.quaternion);saved.compact=nextCompact;
        }
        const width=Math.max(1,Math.round(THREE.MathUtils.lerp(r.width,innerWidth,p)));
        const height=Math.max(1,Math.round(THREE.MathUtils.lerp(r.height,innerHeight,p)));
        Object.assign(renderer.domElement.style,{position:'absolute',left:`${r.left*(1-p)}px`,top:`${r.top*(1-p)}px`,width:`${width}px`,height:`${height}px`,display:'block'});
        if(width!==sizeWidth||height!==sizeHeight){renderer.setSize(width,height,false);sizeWidth=width;sizeHeight=height;}
        camera.aspect=width/height;camera.updateProjectionMatrix();
        camera.position.lerpVectors(saved.position,destination,p);
        camera.quaternion.copy(saved.quaternion).slerp(orientation,p);
      },
      update(next,force=false){if(!session.active)return;const changed=Object.keys(next).some(k=>next[k]!==controls[k]);Object.assign(controls,next);if(changed||force){session.paint();wake();}},
      restore(){
        if(cinematic!==session)return;
        cinematic=null;
        if(disposed)return;
        if(saved.next?.parentNode===host)host.insertBefore(renderer.domElement,saved.next);else host.appendChild(renderer.domElement);
        if(saved.style===null)renderer.domElement.removeAttribute('style');else renderer.domElement.setAttribute('style',saved.style);
        camera.position.copy(saved.position);camera.quaternion.copy(saved.quaternion);
        screenMaterials.forEach(m=>{m.uniforms.passage.value=0;m.uniforms.sweep.value=-1;});
        if(!state.paused){if(saved.arrivalPlaying)entrance.resume();followX.tween.resume();followY.tween.resume();grabTo.tween.resume();}
        // setSize clears the drawing buffer. Paint before the dialog disappears
        // so the restored receiver never flashes empty for one browser frame.
        resize();dirty=true;cancelAnimationFrame(raf);raf=0;render(performance.now());
      }
    };
    cinematic=session;session.paint();wake();
    return session;
  }

  function render(now){raf=0;if(disposed||!visible)return;const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(!state.paused)time+=dt;
    const signal=clamp(1-Math.abs(state.frequency-88.4)/24,0,1);
    if(!cinematic&&(dirty||(!state.paused&&state.power&&now-lastDraw>90))){artwork(maps[3].canvas,3,state,time);maps[3].texture.needsUpdate=true;dirty=false;lastDraw=now;}
    screenMaterials.forEach((m,i)=>{m.uniforms.map.value=i===screenMaterials.length-1?maps[3].texture:maps[i%3].texture;m.uniforms.clock.value=time;m.uniforms.clarity.value=signal;m.uniforms.echo.value=0;m.uniforms.lit.value=state.power?(i===screenMaterials.length-1?1:.45+signal*.35):0;});
    mainScreen.uniforms.map.value=maps[3].texture;main.marker.rotation.z=-(state.frequency-54)/54*4.7;
    if(cinematic){
      const {travel,dim,sweep}=cinematic.controls;
      screenMaterials.forEach((m,i)=>{
        const foreground=i===screenMaterials.length-1;
        m.uniforms.clock.value=time;m.uniforms.echo.value=0;
        m.uniforms.lit.value=foreground?1-clamp((travel-.35)/.6,0,1):(.45+signal*.35)*(1-clamp(dim*1.6-i*.05,0,1));
        m.uniforms.passage.value=foreground?travel:dim;
        m.uniforms.sweep.value=foreground?sweep:-1;
      });
    }
    beamMat.opacity=cinematic?.012*(1-cinematic.controls.dim):.012;
    const moving=!state.paused&&state.power,ax=moving?aim.x:0,ay=moving?aim.y:0;
    if(!cinematic){
    camera.position.set((compact?-3.3:.4)+ax*.7,(compact?2:2.2)-ay*.35,(compact?31:23));camera.lookAt(compact?-3.3:-.4,1,0);
    installation.rotation.y=ax*.12;installation.rotation.x=ay*.025;
    main.group.position.set(-3.6+ax*(1.15+aim.grab*.65),-1.6+arrival.y-ay*(.7+aim.grab*.35),3.8+aim.grab*.8);
    main.group.rotation.set(.015+ay*.3,-.12+ax*.48,arrival.roll-ax*.065);
    }
    host.style.setProperty('--receiver-x',`${ax*35}px`);host.style.setProperty('--receiver-y',`${ay*20}px`);
    projector.rotation.y=-.3+ax*.14;projector.rotation.x=ay*.035;
    fill.position.x=8+ax*2;fill.intensity=2.1+(moving?Math.sin(time*.4)*.12:0);lensMat.color.setHex(state.locked?0xf7e49a:0xa6cde2);
    renderer.render(scene,camera);
    if(!cinematic&&((!state.paused&&state.power)||entrance.isActive()||grabTo.tween.isActive()||tween?.isActive()||followX.tween.isActive()||followY.tween.isActive()))wake();
  }
  function resize(){if(cinematic){cinematic.paint();wake();return;}const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height);camera.aspect=width/height;compact=width<760;
    if(width<760){camera.position.set(-3.3,2,31);camera.lookAt(-3.3,1,0);}else{camera.position.set(.4,2.2,23);camera.lookAt(-.4,1,0);}camera.updateProjectionMatrix();dirty=true;wake();}
  function hit(event){const r=host.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(targets)[0]?.object.userData.kind;}
  function down(event){
    if(event.button!==0||state.phase!=='listening')return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,kind:hit(event),moved:false,cancelled:false};
    if(event.pointerType!=='touch'){host.setPointerCapture(event.pointerId);host.dataset.dragging='true';if(!state.paused)grabTo(1);}
  }
  function move(event){if(state.phase!=='listening')return;
    if(drag){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(event.pointerType==='touch'&&!drag.moved&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8)drag.cancelled=true;
      if(drag.cancelled)return;
      if(Math.hypot(dx,dy)>6){drag.moved=true;host.setPointerCapture(event.pointerId);host.dataset.dragging='true';if(!state.paused)grabTo(1);}
    }
    host.dataset.hovered=hit(event)||'room';
    if(!state.paused&&state.power){const r=host.getBoundingClientRect();followX(clamp((event.clientX-r.left)/r.width*2-1,-1,1));followY(clamp((event.clientY-r.top)/r.height*2-1,-1,1));wake();}}
  function up(event){if(!drag||drag.id!==event.pointerId)return;if(!drag.moved&&!drag.cancelled&&event.type==='pointerup'&&drag.kind==='power'&&state.phase==='listening')options.onPower();if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);drag=null;delete host.dataset.dragging;if(!state.paused)grabTo(0);if(event.pointerType==='touch'||event.type==='pointercancel')settle();}
  function leave(){if(!drag)settle();}
  function lost(event){event.preventDefault();options.onFailure();}
  host.appendChild(renderer.domElement);const observer=new ResizeObserver(resize);observer.observe(host);
  host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);renderer.domElement.addEventListener('webglcontextlost',lost);
  document.fonts.ready.then(()=>{if(!disposed){maps.slice(0,3).forEach((map,i)=>{artwork(map.canvas,i,state);map.texture.needsUpdate=true;});dirty=true;wake();}});resize();
  return {
    beginCinematic, cinematicFraming,
    replay(){if(state.paused||cinematic)return;entrance.restart(true);host.dataset.arrival='falling';wake();},
    update(next){
      if(disposed)return;state={...next};
      if(state.paused&&!cinematic){entrance.progress(1).pause();grabTo.tween.pause();aim.grab=0;tween?.kill();followX.tween.pause();followY.tween.pause();aim.x=0;aim.y=0;installation.rotation.y=0;}
      dirty=true;wake();
    },
    setVisible(value){
      visible=value;
      if(!value){cancelAnimationFrame(raf);raf=0;last=0;entrance.pause();grabTo.tween.pause();tween?.pause();followX.tween.pause();followY.tween.pause();}
      else{tween?.resume();if(!state.paused&&!cinematic){entrance.resume();grabTo.tween.resume();followX.tween.resume();followY.tween.resume();}wake();}
    },
    dispose(){
      if(disposed)return;cinematic?.restore();disposed=true;
      entrance.kill();grabTo.tween.kill();followX.tween.kill();followY.tween.kill();cancelAnimationFrame(raf);tween?.kill();observer.disconnect();
      host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',up);renderer.domElement.removeEventListener('webglcontextlost',lost);
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();delete host.dataset.dragging;delete host.dataset.arrival;delete host.dataset.hovered;
    }
  };
}
