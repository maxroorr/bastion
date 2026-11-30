// BASTION 3D guardian: a glass shield with orbiting scan rings and a particle halo.
import * as THREE from 'https://esm.sh/three@0.170.0';
import { RoomEnvironment } from 'https://esm.sh/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function shieldShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 1.25 * s);
  sh.bezierCurveTo(0.42 * s, 1.02 * s, 0.78 * s, 0.98 * s, 1.0 * s, 0.98 * s);
  sh.bezierCurveTo(1.02 * s, 0.2 * s, 0.9 * s, -0.62 * s, 0, -1.28 * s);
  sh.bezierCurveTo(-0.9 * s, -0.62 * s, -1.02 * s, 0.2 * s, -1.0 * s, 0.98 * s);
  sh.bezierCurveTo(-0.78 * s, 0.98 * s, -0.42 * s, 1.02 * s, 0, 1.25 * s);
  return sh;
}
function towerShape() {
  // Crenellated tower glyph (the BASTION "I") cut as an emblem.
  const s = new THREE.Shape();
  const w = 0.17, h = 0.62, m = 0.09;
  s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h - m);
  s.lineTo(w + 0.05, h - m); s.lineTo(w + 0.05, h + 0.06); s.lineTo(0.06, h + 0.06); s.lineTo(0.06, h - 0.02);
  s.lineTo(-0.06, h - 0.02); s.lineTo(-0.06, h + 0.06); s.lineTo(-w - 0.05, h + 0.06); s.lineTo(-w - 0.05, h - m);
  s.lineTo(-w, h - m); s.lineTo(-w, -h);
  return s;
}

class Hero {
  constructor(host) {
    this.host = host;
    this.state = { color: new THREE.Color('#39E1F0'), target: new THREE.Color('#39E1F0'), scanning: false, speed: 1 };
    this.mouse = { x: 0, y: 0 };
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.r.domElement);
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.cam.position.set(0, 0, 8.6);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Glass shield
    const geo = new THREE.ExtrudeGeometry(shieldShape(1.05), { depth: 0.28, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 10, curveSegments: 48 });
    geo.center();
    this.glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, metalness: 0.05, roughness: 0.08, transmission: 0.92, thickness: 0.9, ior: 1.45, iridescence: 0.9, iridescenceIOR: 1.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4, attenuationColor: new THREE.Color('#2f6bff'), attenuationDistance: 1.6, transparent: true });
    this.shield = new THREE.Mesh(geo, this.glass);
    this.group.add(this.shield);

    // Inner rim glow
    const rimGeo = new THREE.ShapeGeometry(shieldShape(1.2), 64);
    const edges = new THREE.EdgesGeometry(rimGeo);
    this.rimMat = new THREE.LineBasicMaterial({ color: 0x39e1f0, transparent: true, opacity: 0.55 });
    this.rim = new THREE.LineSegments(edges, this.rimMat);
    this.rim.position.z = -0.32;
    this.group.add(this.rim);

    // Emblem: the tower, floating inside the glass
    const tg = new THREE.ExtrudeGeometry(towerShape(), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 4 });
    tg.center();
    this.emblemMat = new THREE.MeshStandardMaterial({ color: 0x39e1f0, emissive: 0x39e1f0, emissiveIntensity: 1.3, metalness: 0.4, roughness: 0.25 });
    this.emblem = new THREE.Mesh(tg, this.emblemMat);
    this.emblem.position.z = 0.02;
    this.group.add(this.emblem);

    // Orbit rings
    this.rings = [];
    const ringMat = (o) => new THREE.MeshBasicMaterial({ color: 0x39e1f0, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
    [[1.95, 0.012, 0.75, [1.15, 0.2, 0]], [2.25, 0.008, 0.45, [1.35, -0.5, 0.3]], [2.55, 0.006, 0.3, [0.9, 0.7, -0.2]]].forEach(([rad, tube, op, rot]) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 220), ringMat(op * 0.8));
      m.rotation.set(...rot);
      this.scene.add(m); this.rings.push(m);
    });
    // Ring "sentinels": bright beads travelling the rings
    this.beads = this.rings.map((ring, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 - i * 0.008, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ring.add(b); return b;
    });

    // Particle halo
    const N = 900, pos = new Float32Array(N * 3), seeds = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = 2.1 + Math.random() * 1.3, y = (Math.random() - 0.5) * 2.6;
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r * 0.6], i * 3); seeds[i] = Math.random();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.pMat = new THREE.PointsMaterial({ color: 0x7fb2ff, size: 0.025, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    this.points = new THREE.Points(pg, this.pMat);
    this.scene.add(this.points);

    // Lights
    this.scene.add(new THREE.AmbientLight(0x6f8cff, 0.35));
    this.key = new THREE.PointLight(0x39e1f0, 24, 20); this.key.position.set(2.5, 2, 3); this.scene.add(this.key);
    this.fill = new THREE.PointLight(0x3d7bff, 30, 20); this.fill.position.set(-3, -1.5, 2); this.scene.add(this.fill);

    this.cobalt = new THREE.Color('#2f6bff'); this.pale = new THREE.Color('#7fb2ff'); this.base = new THREE.Color('#7fb8ff');
    this.clock = new THREE.Clock();
    this.running = false;
    this.resize();
    new ResizeObserver(() => this.resize()).observe(host);
    host.addEventListener('pointermove', (e) => { const b = host.getBoundingClientRect(); this.mouse.x = (e.clientX - b.left) / b.width - 0.5; this.mouse.y = (e.clientY - b.top) / b.height - 0.5; });
    host.addEventListener('pointerleave', () => { this.mouse.x = 0; this.mouse.y = 0; });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()));
    this.intro = 0;
    this.start();
  }
  resize() {
    const w = this.host.clientWidth || 400, h = this.host.clientHeight || 400;
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  set(color, scanning) { this.state.target.set(color); this.state.scanning = !!scanning; }
  start() { if (this.running || !this.host.isConnected) return; this.running = true; this.clock.getDelta(); this.loop(); }
  stop() { this.running = false; }
  loop() {
    if (!this.running) return;
    requestAnimationFrame(() => this.loop());
    if (!this.host.offsetParent) return; // hidden view: skip work
    const dt = Math.min(this.clock.getDelta(), 0.05), t = this.clock.elapsedTime;
    const s = this.state;
    s.color.lerp(s.target, 0.06);
    s.speed += ((s.scanning ? 4.5 : 1) - s.speed) * 0.04;
    this.intro = Math.min(1, this.intro + dt * 0.8);
    const ease = 1 - Math.pow(1 - this.intro, 3);
    const m = reduced ? 0 : 1;
    this.group.scale.setScalar(0.6 + 0.4 * ease);
    this.group.rotation.y += ((this.mouse.x * 0.7 + Math.sin(t * 0.5) * 0.25 * m) - this.group.rotation.y) * 0.05;
    this.group.rotation.x += ((this.mouse.y * 0.45 + Math.sin(t * 0.37) * 0.08 * m) - this.group.rotation.x) * 0.05;
    this.group.position.y = Math.sin(t * 1.1) * 0.06 * m;
    this.rings.forEach((r, i) => { r.rotation.z += dt * (0.35 + i * 0.18) * s.speed * (i % 2 ? -1 : 1) * m; });
    this.beads.forEach((b, i) => { const rad = [1.95, 2.25, 2.55][i]; const a = t * (0.9 + i * 0.4) * s.speed * m; b.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); });
    this.points.rotation.y += dt * 0.08 * s.speed * m;
    const pulse = s.scanning ? 0.5 + 0.5 * Math.sin(t * 6) : 0.5 + 0.5 * Math.sin(t * 1.6);
    this.emblemMat.color.copy(s.color); this.emblemMat.emissive.copy(s.color); this.emblemMat.emissiveIntensity = 0.45 + pulse * 0.55;
    this.rimMat.color.copy(s.color); this.rimMat.opacity = 0.35 + pulse * 0.4;
    this.rings.forEach((r) => r.material.color.copy(s.color));
    this.key.color.copy(s.color);
    this.glass.attenuationColor.copy(s.color).lerp(this.cobalt, 0.4);
    this.glass.color.copy(this.base).lerp(s.color, 0.35);
    this.pMat.color.copy(s.color).lerp(this.pale, 0.5);
    this.r.render(this.scene, this.cam);
  }
}

let hero = null;
window.Hero3D = {
  mount(host) {
    try {
      if (hero && hero.host === host) return hero;
      if (hero) { hero.stop(); hero.r.dispose(); }
      hero = new Hero(host);
      return hero;
    } catch (e) { console.warn('3D unavailable', e); return null; }
  },
  set(color, scanning) { if (hero) hero.set(color, scanning); },
};
window.dispatchEvent(new Event('hero3d-ready'));
