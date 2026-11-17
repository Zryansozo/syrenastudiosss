import * as THREE from 'three';

// A decorative, demand-rendered paper stage. All reading and controls stay in HTML.
export function createJournalStage(host) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 2, -2, .1, 30);
  camera.position.z = 12;
  const group = new THREE.Group();
  scene.add(group);
  const tokens = getComputedStyle(host);
  const color = (name, fallback) => tokens.getPropertyValue(name).trim() || fallback;
  const colors = [color('--ice', '#dce8fa'), color('--electric', '#3653df'), color('--paper', '#f7efdc'), color('--coral', '#f37561')];
  const pieces = [];
  const paper = (width, height, ink, x, y, z, angle) => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, -height / 2);
    shape.lineTo(width * .32, -height * .46);
    shape.lineTo(width / 2, -height * .38);
    shape.lineTo(width * .47, height / 2);
    shape.lineTo(-width * .39, height * .44);
    shape.lineTo(-width / 2, height * .35);
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.rotation.z = angle;
    group.add(mesh);
    pieces.push({ mesh, x, y, angle });
  };
  paper(4.3, 2.2, colors[0], 2.1, -.15, 0, -.14);
  paper(3.9, 1.75, colors[1], 2.45, -.15, .18, .13);
  paper(3.4, .24, colors[3], 2.25, -1.25, .3, -.09);
  // Offset checkerboard fragment peeking beyond the illustration.
  for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) {
    paper(.29, .29, colors[(row + col) % 2 === 0 ? 2 : 1], 1 + col * .29, .75 + row * .29, .35, -.12);
  }
  let frame = 0;
  let visible = false;
  let disposed = false;
  let pulse = 0;
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  const draw = () => {
    frame = 0;
    if (!visible || disposed) return;
    current.x += (target.x - current.x) * .13;
    current.y += (target.y - current.y) * .13;
    pulse *= .88;
    group.rotation.y = current.x * .12;
    group.rotation.x = -current.y * .09;
    pieces.forEach(({ mesh, x, y, angle }, index) => {
      mesh.position.x = x + Math.sin(index * .7) * pulse * .3;
      mesh.position.y = y + pulse * .1;
      mesh.rotation.z = angle + pulse * (index % 2 ? .045 : -.045);
    });
    renderer.render(scene, camera);
    if (Math.abs(target.x - current.x) + Math.abs(target.y - current.y) + pulse > .001) wake();
  };
  function wake() { if (visible && !disposed && !frame) frame = requestAnimationFrame(draw); }
  const resize = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.left = -2 * width / Math.max(1, height);
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    wake();
  });
  resize.observe(host);
  const surface = host.parentElement;
  const move = event => {
    if (event.pointerType === 'touch') return;
    const r = surface.getBoundingClientRect();
    target.x = (event.clientX - r.left) / r.width * 2 - 1;
    target.y = (event.clientY - r.top) / r.height * 2 - 1;
    wake();
  };
  const leave = () => { target.x = target.y = 0; wake(); };
  const lost = event => { event.preventDefault(); dispose(); };
  surface.addEventListener('pointermove', move);
  surface.addEventListener('pointerleave', leave);
  renderer.domElement.addEventListener('webglcontextlost', lost);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    surface.removeEventListener('pointermove', move);
    surface.removeEventListener('pointerleave', leave);
    renderer.domElement.removeEventListener('webglcontextlost', lost);
    pieces.forEach(({ mesh }) => { mesh.geometry.dispose(); mesh.material.dispose(); });
    renderer.dispose();
    renderer.domElement.remove();
  }
  return {
    setVisible(value) { visible = value; if (!value) { cancelAnimationFrame(frame); frame = 0; } else wake(); },
    turnPage() { pulse = 1; wake(); },
    dispose,
  };
}
