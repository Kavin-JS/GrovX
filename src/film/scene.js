import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { N, TARGET, MARKS, amplitudesAt, clamp, phase } from './timeline.js';

const H = 28; // world height of amplitude 1
const SLAB = 0.1; // smallest drawn pillar, so near-zero items stay visible
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pos = (j) => [(j % 32) - 15.5, Math.floor(j / 32) - 15.5];
const [TX, TZ] = pos(TARGET);

// camera: [progress, position, lookAt]
const SHOTS = [
  [0, V(-11, 9, 29), V(1, 0, 2)],
  [0.14, V(-25, 25, 27), V(0, 0, 0)],
  [0.265, V(-17, 4.6, 24), V(0, 0.5, 5)],
  [0.385, V(12, 2.6, 25), V(TX, -0.2, TZ)],
  [0.515, V(19, 6.5, 30), V(TX, 0.4, 11)],
  [0.62, V(30, 14, 41), V(2, 4, 8)],
  [0.8, V(-25, 22, 54), V(TX, 13, TZ)],
  [0.9, V(-4, 21, 68), V(TX, 14, TZ)],
  [1, V(16, 20, 63), V(TX, 17, TZ)],
];
const path = new THREE.CatmullRomCurve3(SHOTS.map((s) => s[1]), false, 'centripetal');
const look = new THREE.CatmullRomCurve3(SHOTS.map((s) => s[2]), false, 'centripetal');
function curveT(p) {
  let i = 0;
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
  const f = phase(p, SHOTS[i][0], SHOTS[i + 1][0]);
  // blend eased with linear so the camera never fully stops between shots
  const lin = clamp((p - SHOTS[i][0]) / (SHOTS[i + 1][0] - SHOTS[i][0]));
  return (i + (f + lin) / 2) / (SHOTS.length - 1);
}

export function createFilm(host, { getProgress, onFrame, onLost }) {
  const phone = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: !phone, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  host.appendChild(renderer.domElement);
  const lost = (e) => { e.preventDefault(); onLost(); };
  renderer.domElement.addEventListener('webglcontextlost', lost);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07050f');
  scene.fog = new THREE.FogExp2('#07050f', 0.0105);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);

  // pillars: unit box with baked face shading, so no lights are needed
  const box = new THREE.BoxGeometry(0.68, 1, 0.68).toNonIndexed();
  const P = box.attributes.position, Nm = box.attributes.normal, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const top = P.getY(i) > 0;
    const s = Nm.getY(i) > 0.5 ? 1 : (Nm.getZ(i) ? 0.62 : 0.34) * (top ? 1 : 0.16);
    col.set([s, s, s], i * 3);
  }
  box.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pillars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ vertexColors: true }), N);
  pillars.frustumCulled = false;
  scene.add(pillars);

  const grid = new THREE.GridHelper(96, 96, '#2b2160', '#171136');
  grid.position.y = -1.4;
  scene.add(grid);

  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const mean = new THREE.Group();
  const meanFill = new THREE.Mesh(new THREE.PlaneGeometry(33, 33), new THREE.MeshBasicMaterial({ color: '#cfc6ff', ...additive }));
  const meanEdge = new THREE.LineSegments(new THREE.EdgesGeometry(meanFill.geometry), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true }));
  meanFill.rotation.x = meanEdge.rotation.x = -Math.PI / 2;
  mean.add(meanFill, meanEdge);
  scene.add(mean);

  const rings = [0, 1].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), new THREE.MeshBasicMaterial({ color: '#ff4d6d', ...additive }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(TX, 0.1, TZ);
    scene.add(r);
    return r;
  });

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ff4d6d', ...additive }));
  const bp = beam.geometry.attributes.position;
  beam.geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: bp.count * 3 }, (_, i) => (bp.getY((i / 3) | 0) > 0 ? 0 : 1)), 3));
  beam.material.vertexColors = true;
  scene.add(beam);

  // dust for depth
  const dustN = phone ? 500 : 1400;
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: dustN * 3 }, (_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 70 : 120)), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#7c5cff', size: 0.16, opacity: 0.7, ...additive }));
  scene.add(dust);

  // shards: the field breaking apart on measurement
  const per = phone ? 5 : 14, start = [], dir = [];
  for (let j = 0; j < N; j++) {
    if (j === TARGET) continue;
    const [x, z] = pos(j);
    for (let i = 0; i < per; i++) {
      start.push(x + (Math.random() - 0.5) * 0.7, Math.random() * SLAB, z + (Math.random() - 0.5) * 0.7);
      const d = Math.hypot(x - TX, z - TZ) || 1;
      dir.push(((x - TX) / d) * Math.random() * 14 + (Math.random() - 0.5) * 8, Math.random() ** 2 * 30, ((z - TZ) / d) * Math.random() * 14 + (Math.random() - 0.5) * 8);
    }
  }
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('position', new THREE.Float32BufferAttribute(start, 3));
  shardGeo.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 3));
  const uni = { uS: { value: 0 }, uT: { value: 0 }, uPx: { value: dpr } };
  const shards = new THREE.Points(shardGeo, new THREE.ShaderMaterial({
    uniforms: uni, ...additive,
    vertexShader: `attribute vec3 dir; uniform float uS,uT,uPx; varying float vA;
      void main(){
        float e = 1.-pow(1.-uS,3.);
        vec3 p = position + dir*e + sin(dir*1.7+uT*.7)*e*.8;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp(uPx*130./-mv.z,1.,uPx*7.);
        vA = smoothstep(0.,.08,uS)*(1.-.6*smoothstep(.55,1.,uS));
      }`,
    fragmentShader: `varying float vA;
      void main(){ gl_FragColor = vec4(.49,.36,1.,smoothstep(.5,.1,length(gl_PointCoord-.5))*vA); }`,
  }));
  shards.frustumCulled = false;
  scene.add(shards);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 0.42);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let W = 1, Hh = 1;
  const resize = () => {
    W = host.clientWidth || 1; Hh = host.clientHeight || 1;
    renderer.setSize(W, Hh, false);
    composer.setPixelRatio(phone ? 1 : dpr);
    composer.setSize(W, Hh);
    camera.aspect = W / Hh;
    camera.fov = W < Hh ? 58 : 45;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(), ground = new THREE.Plane(V(0, 1, 0), 0), hit = V(999, 0, 999);
  const move = (e) => {
    const r = host.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  window.addEventListener('pointermove', move, { passive: true });

  const amps = new Float32Array(N), M = new THREE.Matrix4(), C = new THREE.Color();
  const violet = new THREE.Color('#7c5cff'), pink = new THREE.Color('#ff4d6d'), white = new THREE.Color('#ffffff'), dim = new THREE.Color('#33267a');
  const eye = V(), at = V(), par = new THREE.Vector2();
  let p = getProgress(), time = 0, last = 0, raf = 0, visible = true;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now; time += dt;
    p += (getProgress() - p) * (1 - Math.exp(-6 * dt));

    // keep the subject clear of the text: right of it on wide screens; below the title, then above the captions, on tall ones
    camera.setViewOffset(W, Hh, W > 900 ? -W * 0.17 : 0, W > 900 ? 0 : Hh * (0.14 - 0.23 * (1 - phase(p, 0.03, 0.11))), W, Hh);
    const t = curveT(p);
    path.getPoint(t, eye); look.getPoint(t, at);
    const far = Math.max(1, (1.25 / camera.aspect) ** 0.42);
    eye.sub(at).multiplyScalar(far).add(at);
    const inside = Math.abs(mouse.x) <= 1 && Math.abs(mouse.y) <= 1;
    par.lerp(inside ? mouse : par.clone().set(0, 0), 1 - Math.exp(-3 * dt));
    camera.position.copy(eye);
    camera.position.x += par.x * 2.2 + Math.sin(time * 0.23) * 0.5;
    camera.position.y += par.y * 1.4 + Math.sin(time * 0.31) * 0.3;
    camera.lookAt(at);
    camera.updateMatrixWorld();
    hit.set(999, 0, 999);
    if (inside) { ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(ground, hit); }

    amplitudesAt(p, amps);
    const rise = clamp((p - MARKS[2] + 0.02) / 0.1);
    const intro = 1 - phase(p, 0.03, 0.12);
    const scan = phase(p, 0.09, 0.11) * (1 - phase(p, 0.19, 0.21)), checked = Math.floor(time * 34) % N;
    const oracle = clamp((p - 0.35) / 0.1), ringR = oracle * 46;
    const marked = phase(p, 0.33, 0.36);
    const gone = phase(p, 0.835, 0.875);

    for (let j = 0; j < N; j++) {
      const [x, z] = pos(j), isT = j === TARGET;
      const r = Math.hypot(x, z);
      const up = phase(rise, (r / 22) * 0.55, (r / 22) * 0.55 + 0.45);
      let h = amps[j] * H * up;
      // decorative swell on the title frame only; it is gone before any amplitude is shown
      const swell = intro * Math.max(0, Math.sin(r * 0.55 - time * 1.6)) ** 3;
      h += swell * 1.6;
      const near = Math.max(0, 1 - Math.hypot(x - hit.x, z - hit.z) / 4.5);
      let size = Math.max(SLAB, Math.abs(h));
      let y = h < 0 ? -size / 2 : size / 2;
      y += near * near * 1.3;

      C.copy(dim).lerp(violet, clamp(0.12 + up * 0.75 + swell));
      C.multiplyScalar(0.75 + 0.25 * Math.sin(j * 12.9898) + up * 0.25 + swell * 0.5 + 1.1 * Math.sin(Math.PI * clamp(up)));
      if (scan && ((checked - j + N) % N) < 24) C.lerp(white, scan * (1 - ((checked - j + N) % N) / 24));
      if (oracle > 0 && oracle < 1) C.lerp(pink, Math.max(0, 1 - Math.abs(Math.hypot(x - TX, z - TZ) - ringR) / 2.5) * (1 - oracle));
      if (near) C.lerp(white, near * near * 0.8);
      if (isT) C.lerp(C.clone().copy(pink).multiplyScalar(2.2), marked);
      let w = 1;
      if (isT) w = 1 + marked * 0.3 + gone * 0.5;
      else if (gone) { w = 1 - gone; size *= w; y *= w; }
      M.makeScale(w, size, w).setPosition(x, y, z);
      pillars.setMatrixAt(j, M);
      pillars.setColorAt(j, C);
    }
    pillars.instanceMatrix.needsUpdate = pillars.instanceColor.needsUpdate = true;

    const meanA = phase(p, 0.45, 0.475) * (1 - phase(p, 0.565, 0.59));
    mean.visible = meanA > 0;
    let sum = 0;
    for (let j = 0; j < N; j++) sum += amps[j];
    mean.position.y = (sum / N) * H + 0.02;
    meanFill.material.opacity = 0.08 * meanA;
    meanEdge.material.opacity = meanA;

    rings.forEach((r, i) => {
      const s = clamp(oracle * 1.3 - i * 0.3);
      r.visible = s > 0 && s < 1;
      r.scale.setScalar(0.5 + s * 40);
      r.material.opacity = 1 - s;
    });
    const tall = Math.max(0, amps[TARGET] * H);
    beam.visible = marked > 0;
    beam.scale.set(1 + Math.sin(time * 3) * 0.08 + gone, tall + 6, 1 + Math.sin(time * 3) * 0.08 + gone);
    beam.position.set(TX, (tall + 6) / 2, TZ);
    beam.material.opacity = marked * (0.14 + 0.14 * gone);

    uni.uS.value = clamp((p - 0.84) / 0.14); uni.uT.value = time;
    shards.visible = gone > 0;
    dust.rotation.y = time * 0.012 + p * 1.5;
    bloom.strength = 0.7 + 0.35 * Math.sin(Math.PI * oracle) + 0.2 * gone;

    composer.render();
    onFrame(p);
  }

  const play = () => {
    const on = visible && !document.hidden;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); });
  io.observe(host);
  document.addEventListener('visibilitychange', play);
  play();

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect(); ro.disconnect();
    document.removeEventListener('visibilitychange', play);
    window.removeEventListener('pointermove', move);
    renderer.domElement.removeEventListener('webglcontextlost', lost);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    pillars.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose(); renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
