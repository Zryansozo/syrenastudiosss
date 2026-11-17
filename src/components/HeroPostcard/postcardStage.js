import {
  AmbientLight, BoxGeometry, BufferGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute,
  Group, LineBasicMaterial, LineLoop, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
  Raycaster, Scene, ShadowMaterial, Shape, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { gsap } from 'gsap';
import { createPostcardTextures, loadPostcardArtwork } from './postcardTextures';

const thickness = .19;
const bow = x => .095 * x * x;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function roundedShape(width, height, radius) {
  const shape = new Shape();
  // Subdivide the straight edges so their slight bow matches the printed faces.
  const corners = [
    [width / 2 - radius, height / 2 - radius, 0],
    [-width / 2 + radius, height / 2 - radius, Math.PI / 2],
    [-width / 2 + radius, -height / 2 + radius, Math.PI],
    [width / 2 - radius, -height / 2 + radius, Math.PI * 1.5],
  ];
  const points = [];
  corners.forEach(([cx, cy, start]) => {
    for (let i = 0; i <= 8; i++) {
      const angle = start + i * Math.PI / 16;
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
  });
  points.forEach(([x, y], index) => {
    if (!index) shape.moveTo(x, y);
    else {
      const [px, py] = points[index - 1];
      const steps = Math.ceil(Math.hypot(x - px, y - py) / .15);
      for (let step = 1; step <= steps; step++) shape.lineTo(px + (x - px) * step / steps, py + (y - py) * step / steps);
    }
  });
  shape.closePath();
  return shape;
}

function paperFace(width, height, radius, back) {
  const columns = 40;
  const yRows = [];
  for (let i = 0; i <= 8; i++) yRows.push(-height / 2 + radius * (1 - Math.cos(i * Math.PI / 16)));
  for (let i = 1; i < 32; i++) yRows.push(-height / 2 + radius + (height - 2 * radius) * i / 32);
  for (let i = 0; i <= 8; i++) yRows.push(height / 2 - radius + radius * Math.sin(i * Math.PI / 16));
  const rows = yRows.length - 1;
  const positions = [];
  const uv = [];
  const indices = [];
  for (let row = 0; row <= rows; row++) {
    const y = yRows[row];
    const cornerY = Math.max(0, Math.abs(y) - (height / 2 - radius));
    const halfWidth = width / 2 - radius + Math.sqrt(Math.max(0, radius * radius - cornerY * cornerY));
    for (let column = 0; column <= columns; column++) {
      const x = (column / columns * 2 - 1) * halfWidth;
      positions.push(x, y, thickness / 2 + .008 + bow(x / (width / 2)) * (back ? -1 : 1));
      uv.push(x / width + .5, y / height + .5);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export async function createPostcardStage(host, { reduced, onSideChange, onFailure }) {
  const artwork = await loadPostcardArtwork();
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, .1, 60);
  const card = new Group();
  scene.add(card);
  scene.add(new AmbientLight(0xffffff, 1.65));
  const key = new DirectionalLight(0xfff7eb, 2.1);
  key.position.set(-2, 2.8, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .1, far: 30 });
  key.shadow.normalBias = .025;
  key.shadow.bias = -.0002;
  key.shadow.radius = 5;
  scene.add(key);
  const backLight = new DirectionalLight(0xe4efff, 1.2);
  backLight.position.set(2, 1, -4);
  scene.add(backLight);
  const shadow = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: .2 }));
  shadow.position.z = -3.4;
  shadow.receiveShadow = true;
  scene.add(shadow);

  let dead = false;
  let visible = false;
  let portrait;
  let maps;
  let frame = 0;
  let lastTime = 0;
  let side = 0;
  let timeline = null;
  let entered = false;
  let elapsed = 0;
  let fitDistance = 12;
  let pointer = null;
  let bounds = [];
  const corner = new Vector3();
  const pose = { rotation: 0, pitch: 0, roll: 0, lift: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const raycaster = new Raycaster();
  const cursor = new Vector2();
  const isBack = angle => Math.abs(Math.round(angle / Math.PI) % 2) === 1;

  function clearCard() {
    [...card.children].forEach(mesh => {
      mesh.geometry.dispose();
      (Array.isArray(mesh.material) ? [...new Set(mesh.material)] : [mesh.material]).forEach(material => material.dispose());
      card.remove(mesh);
    });
    maps?.dispose();
  }

  function buildCard() {
    clearCard();
    const width = portrait ? 4.4 : 6;
    const height = portrait ? 6.2 : 4.125;
    const radius = .09;
    bounds = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => new Vector3(x * width / 2, y * height / 2, z * .25))));
    maps = createPostcardTextures(artwork, portrait, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
    const geometry = new ExtrudeGeometry(roundedShape(width, height, radius), {
      depth: thickness, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .008, bevelThickness: .008,
    });
    // The subdivided print meshes form the curved caps; keep only the stock's edge wall.
    const edge = geometry.groups.find(group => group.materialIndex === 1);
    geometry.setDrawRange(edge.start, edge.count);
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) vertices.setZ(i, vertices.getZ(i) - thickness / 2 + bow(vertices.getX(i) / (width / 2)));
    geometry.computeVertexNormals();
    const stock = new Mesh(geometry, new MeshStandardMaterial({ color: 0xdcc497, roughness: .8 }));
    stock.castShadow = true;
    card.add(stock);
    for (const back of [false, true]) {
      const face = new Mesh(paperFace(width, height, radius, back), new MeshPhysicalMaterial({
        map: back ? maps.back : maps.front, bumpMap: back ? maps.bump : maps.emboss, bumpScale: .022, roughness: .8, metalness: 0,
        clearcoat: .12, clearcoatRoughness: .6,
      }));
      if (back) face.rotation.y = Math.PI;
      face.castShadow = true;
      card.add(face);
    }
    // Fine visible strata across the edge give the stock its laminated paper depth.
    const outline = roundedShape(width, height, radius).getPoints();
    for (const z of [-.065, -.022, .022, .065]) {
      const line = new LineLoop(new BufferGeometry().setFromPoints(outline.map(point => new Vector3(point.x, point.y, z + bow(point.x / (width / 2))))),
        new LineBasicMaterial({ color: z < 0 ? 0xb9b5a0 : 0xfff3d5, transparent: true, opacity: .65 }));
      card.add(line);
    }
    const printWidth = portrait ? 1100 : 1600;
    const printHeight = portrait ? 1550 : 1100;
    const stampW = 135 / printWidth * width;
    const stampH = 162 / printHeight * height;
    const stampX = ((printWidth - 157.5) / printWidth - .5) * width;
    const stampY = (.5 - 156 / printHeight) * height;
    const stampStock = new MeshStandardMaterial({ color: 0xfff4d9, roughness: .9 });
    const stampFace = new MeshPhysicalMaterial({ map: maps.stamp, roughness: .75, clearcoat: .2 });
    const raisedStamp = new Mesh(new BoxGeometry(stampW, stampH, .045), [stampStock, stampStock, stampStock, stampStock, stampFace, stampStock]);
    raisedStamp.rotation.y = Math.PI;
    raisedStamp.position.set(-stampX, stampY, -thickness / 2 - .035 + bow(stampX / (width / 2)));
    raisedStamp.castShadow = true;
    card.add(raisedStamp);
  }

  function paint(time) {
    frame = 0;
    if (dead || !visible) return;
    const elapsedSeconds = lastTime ? (time - lastTime) / 1000 : 1 / 60;
    const dt = Math.min(elapsedSeconds, .05);
    lastTime = time;
    if (!reduced) elapsed += elapsedSeconds;
    // Advance a paused GSAP timeline from this renderer's clock. Offscreen or
    // hidden scenes therefore pause both the animation and GPU work together.
    if (timeline) {
      const active = timeline;
      active.time(Math.min(active.time() + elapsedSeconds, active.duration()), false);
      if (active.progress() === 1 && timeline === active) { active.kill(); timeline = null; }
    }
    const blend = reduced ? 1 : 1 - Math.exp(-12 * dt);
    if (pointer?.dragging) pose.rotation += (pointer.angle - pose.rotation) * (1 - Math.exp(-24 * dt));
    tilt.x += (target.x - tilt.x) * blend;
    tilt.y += (target.y - tilt.y) * blend;
    const float = reduced || pointer ? 0 : Math.sin(elapsed * 1.15) * .13;
    const rock = reduced || pointer ? 0 : Math.sin(elapsed * .85) * (isBack(side) ? .035 : .085);
    card.rotation.set(.16 + pose.pitch + tilt.x + rock * .5, pose.rotation - .36 + tilt.y + rock, -.065 + pose.roll + rock * .4);
    card.position.set(0, pose.y + float, pose.lift);
    // Move the camera smoothly enough to fit a full turn without clipping corners.
    let distance = fitDistance;
    const verticalFov = Math.tan(camera.fov * Math.PI / 360);
    for (const point of bounds) {
      corner.copy(point).applyEuler(card.rotation).add(card.position);
      distance = Math.max(distance, corner.z + Math.max(Math.abs(corner.x) / camera.aspect, Math.abs(corner.y)) / (verticalFov * .87));
    }
    camera.position.z = distance > camera.position.z ? distance : camera.position.z + (distance - camera.position.z) * blend;
    renderer.render(scene, camera);
    if (!reduced || timeline) wake();
  }

  function wake() {
    if (!frame && !dead && visible) frame = requestAnimationFrame(paint);
  }

  function stopTimeline() { timeline?.kill(); timeline = null; }

  function settle(angle, immediate = false) {
    stopTimeline();
    releasePointer();
    target.x = 0; target.y = 0;
    side = angle;
    const back = isBack(angle);
    onSideChange(back, !immediate && !reduced);
    if (immediate || reduced) {
      Object.assign(pose, { rotation: angle, pitch: 0, roll: 0, lift: 0, y: 0 });
      tilt.x = 0; tilt.y = 0;
    } else {
      timeline = gsap.timeline({ paused: true, onComplete: () => onSideChange(back, false) });
      timeline.to(pose, { rotation: angle, pitch: 0, roll: 0, y: 0, duration: 1.1, ease: 'power3.out' }, 0)
        .to(pose, { lift: .55, duration: .3, ease: 'power2.out' }, 0)
        .to(pose, { lift: 0, duration: .8, ease: 'power2.inOut' }, .3);
    }
    wake();
  }

  function setSide(back, immediate = false) {
    // Choose the next nearby face, even after a drag has made several rotations.
    const turn = Math.round(pose.rotation / (Math.PI * 2)) * Math.PI * 2;
    let angle = turn + (back ? Math.PI : 0);
    if (angle - pose.rotation > Math.PI + .01) angle -= Math.PI * 2;
    settle(angle, immediate);
  }

  function entrance() {
    entered = true;
    if (reduced) return;
    Object.assign(pose, { rotation: side - 1.1, pitch: .22, roll: -.16, lift: -.4, y: -.35 });
    timeline = gsap.timeline({ paused: true });
    timeline.to(pose, { rotation: side, pitch: 0, roll: 0, lift: 0, y: 0, duration: 1.7, ease: 'power3.out' });
  }

  function resize() {
    if (dead) return;
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const nextPortrait = matchMedia('(max-width: 480px)').matches;
    if (portrait !== nextPortrait) { portrait = nextPortrait; buildCard(); }
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Leave space around every edge for a lifted card and its cast shadow.
    const halfFov = 35 * Math.PI / 360;
    fitDistance = Math.max((portrait ? 6.2 : 4.125) / (2 * Math.tan(halfFov)), (portrait ? 4.4 : 6) / (2 * Math.tan(halfFov) * camera.aspect)) * 1.16;
    camera.position.z = fitDistance + 1;
    camera.updateProjectionMatrix();
    wake();
  }

  function releasePointer() {
    const previous = pointer;
    pointer = null;
    if (previous && host.hasPointerCapture(previous.id)) host.releasePointerCapture(previous.id);
    delete host.dataset.dragging;
  }

  function cancelPointer() {
    const hadPointer = Boolean(pointer);
    const wasDragging = pointer?.dragging;
    releasePointer();
    target.x = 0; target.y = 0;
    if (hadPointer) settle(wasDragging ? Math.round(pose.rotation / Math.PI) * Math.PI : side);
    wake();
  }

  function hitsCard(event) {
    const rect = host.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(cursor, camera);
    return raycaster.intersectObjects(card.children.filter(object => object.isMesh), false).length > 0;
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || !hitsCard(event)) return;
    stopTimeline();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastTime: event.timeStamp,
      startAngle: pose.rotation, angle: pose.rotation, velocity: 0, dragging: false, touch: event.pointerType === 'touch' };
  }

  function pointerMove(event) {
    const rect = host.getBoundingClientRect();
    if (pointer?.id === event.pointerId) {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.dragging && Math.hypot(dx, dy) > 8) {
        if (reduced || (pointer.touch && Math.abs(dy) > Math.abs(dx))) { cancelPointer(); return; }
        pointer.dragging = true;
        host.setPointerCapture(event.pointerId);
        host.dataset.dragging = '';
      }
      if (pointer.dragging) {
        const speed = (event.clientX - pointer.lastX) / Math.max(16, event.timeStamp - pointer.lastTime) * 1000 / rect.width * Math.PI * 2;
        pointer.velocity = clamp(speed, -7, 7);
        pointer.lastX = event.clientX;
        pointer.lastTime = event.timeStamp;
        pointer.angle = pointer.startAngle + dx / rect.width * Math.PI * 2;
        target.y = 0;
        target.x = clamp(dy / rect.height * 1.3, -.48, .48);
        wake();
      }
    } else if (!reduced && event.pointerType === 'mouse') {
      target.y = ((event.clientX - rect.left) / rect.width - .5) * .85;
      target.x = ((event.clientY - rect.top) / rect.height - .5) * .5;
      wake();
    }
  }

  function pointerUp(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const previous = pointer;
    releasePointer();
    if (previous.dragging) {
      const velocity = event.timeStamp - previous.lastTime < 150 ? previous.velocity : 0;
      settle(Math.round((previous.angle + velocity * .18) / Math.PI) * Math.PI);
    } else if (hitsCard(event)) setSide(!isBack(side));
    else settle(side);
  }
  function pointerLeave() { if (!pointer?.dragging) cancelPointer(); }
  function lostCapture(event) {
    // Touch starts with implicit capture on the canvas. Transferring it to the
    // host must not end the drag when the canvas's lost-capture event bubbles.
    if (event.target === host && pointer) cancelPointer();
  }
  function contextLost(event) { event.preventDefault(); onFailure(); }
  const events = { pointerdown: pointerDown, pointermove: pointerMove, pointerup: pointerUp, pointercancel: cancelPointer, lostpointercapture: lostCapture, pointerleave: pointerLeave };
  Object.entries(events).forEach(([name, handler]) => host.addEventListener(name, handler));
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  const observer = new ResizeObserver(resize);

  function dispose() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    Object.entries(events).forEach(([name, handler]) => host.removeEventListener(name, handler));
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    stopTimeline();
    releasePointer();
    clearCard();
    shadow.geometry.dispose(); shadow.material.dispose();
    key.shadow.map?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  try { resize(); host.appendChild(renderer.domElement); observer.observe(host); }
  catch (error) { dispose(); throw error; }
  return {
    setVisible(next) {
      visible = next; lastTime = 0;
      if (next) { if (!entered) entrance(); wake(); }
      else { cancelAnimationFrame(frame); frame = 0; if (pointer) cancelPointer(); }
    },
    setReduced(next) {
      if (reduced === next) return;
      reduced = next;
      if (next) settle(side, true);
      wake();
    },
    setSide,
    reset() { settle(0); },
    dispose,
  };
}
