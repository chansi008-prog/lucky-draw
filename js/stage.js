// 3D 무대 공용: 렌더러 하나, 화면마다 장면을 바꿔 끼움
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

export { THREE };
export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;

const pmrem = new THREE.PMREMGenerator(renderer);
export const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

export const GOLD = '#d9a93f';
export const goldMat = (rough = 0.28) => new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: rough });

let cur = null;
export function setView(v) {
  if (cur && cur !== v) dispose(cur.scene);
  cur = v;
  if (!v) renderer.clear();   // 3D가 없는 화면: 앞 화면(레이스 등)의 마지막 장면이 뒤에 남아 비치지 않게
  resize();
}
export function current() { return cur; }

export function resize() {
  const el = canvas.parentElement;
  const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
  renderer.setSize(w, h, false);
  if (cur) { cur.camera.aspect = w / h; cur.camera.updateProjectionMatrix(); cur.onResize?.(w, h); }
}
new ResizeObserver(resize).observe(canvas.parentElement);

/* ---------- 시간 흐름에 따라 움직이는 동작 (Promise) ---------- */
const tweens = [];
export function anim(dur, fn, ease = (t) => t) {
  return new Promise((res) => tweens.push({ t: 0, dur: Math.max(0.001, dur), fn, ease, res }));
}
export const wait = (s) => anim(s, () => {});
export const ease = {
  io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  in: (t) => t * t * t,
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};
export let speed = 1; // 시험용으로 빠르게 돌릴 때
export function setSpeed(s) { speed = s; }

let last = performance.now();
export let time = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000) * speed; last = t;
  step(dt);
  if (cur) renderer.render(cur.scene, cur.camera);
}
export function step(dt) {
  time += dt;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i];
    w.t = Math.min(w.dur, w.t + dt);
    w.fn(w.ease(w.t / w.dur), dt);
    if (w.t >= w.dur) { tweens.splice(i, 1); w.res(); }
  }
  if (cur) cur.update?.(dt, time);
}
requestAnimationFrame(loop);

/* ---------- 글자 그림 ---------- */
export const FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
export const SERIF = '"Bodoni 72","Didot","AppleMyungjo","Times New Roman",serif';

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 경품 공·물고기·캡슐·룰렛에 쓰는 이름 (app.js가 정함: id → 이름)
export let labelOf = (n) => String(n);
export function setLabeler(f) { labelOf = f; }
// 글씨가 maxW 안에 들어오도록 크기를 줄임
export function fitFont(g, text, size, maxW, weight = 900, font = FONT) {
  let s = size; g.font = `${weight} ${s}px ${font}`;
  while (s > 12 && g.measureText(text).width > maxW) { s -= 2; g.font = `${weight} ${s}px ${font}`; }
  return s;
}
// 번호 공 무늬: 구 UV에서 u=0.25(+z쪽)와 u=0.75에 번호(또는 이름)
export function ballTex(n, base = '#ffffff', ink = '#13204a', band = null) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (band) { g.fillStyle = band; g.fillRect(0, h * 0.18, w, h * 0.64); }
    for (const u of [0.25, 0.75]) {
      g.fillStyle = '#ffffff';
      const long = String(n).length > 2;
      g.beginPath(); g.ellipse(u * w, h / 2, long ? 100 : 62, 78, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = ink;
      fitFont(g, String(n), long ? 64 : 76, long ? 190 : 116);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(n), u * w, h / 2 + 4);
    }
  });
}

// 판에 쓰는 글씨 (금색 테두리 명판 등)
export function plateTex(text, { w = 512, h = 192, bg = '#0d1b4d', fg = '#f6d47a', border = '#d9a93f', size = 110, font = FONT, weight = 800 } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); }
    g.fillStyle = fg; g.font = `${weight} ${size}px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + size * 0.05);
  });
}

// 3D 위치 → 화면 좌표 (#stage 기준 px)
const _v = new THREE.Vector3();
export function toScreen(p, camera) {
  _v.copy(p).project(camera);
  const el = canvas.parentElement;
  return { x: (_v.x + 1) / 2 * el.clientWidth, y: (1 - _v.y) / 2 * el.clientHeight, vis: _v.z < 1 };
}

// 밤하늘 배경 (네이비 그라데이션 + 금빛 반짝이)
export function skyTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#050b24'); gr.addColorStop(0.55, '#0c1c55'); gr.addColorStop(1, '#16307a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = Math.random() * 2.2 + 0.3;
      const gg = g.createRadialGradient(x, y, 0, x, y, r * 4);
      gg.addColorStop(0, `rgba(255,${200 + Math.random() * 40 | 0},120,${0.5 + Math.random() * 0.5})`);
      gg.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gg; g.beginPath(); g.arc(x, y, r * 4, 0, Math.PI * 2); g.fill();
    }
  });
}

export function baseScene({ bg = true, fog = null } = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  if (bg) { const t = skyTex(); t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; }
  if (fog) scene.fog = fog;
  return scene;
}

export function dispose(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (m.userData.keep) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k] && !m[k].userData.keep) m[k].dispose();
      m.dispose();
    }
  });
  if (root.background?.isTexture) root.background.dispose();
}

export const rnd = (a, b) => a + Math.random() * (b - a);
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const pick = (a) => a[Math.random() * a.length | 0];

/* ---------- 무대 바닥: 진홍 카펫 (네이비 하늘과 다른 색) ---------- */
let floorTexCache = null;
function floorTex() {
  if (floorTexCache) return floorTexCache;
  floorTexCache = canvasTex(2048, 2048, (g, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    gr.addColorStop(0, '#9a1d2e'); gr.addColorStop(0.22, '#8a1727'); gr.addColorStop(0.42, '#64101d');
    gr.addColorStop(0.7, '#2c0810'); gr.addColorStop(1, '#0b0408');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 카펫 결 (아주 옅게)
    for (let i = 0; i < 26000; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,190,190,.035)' : 'rgba(0,0,0,.05)';
      g.fillRect(x, y, 2, 2);
    }
    // 금실 무늬: 겹 원 + 바깥 점 장식
    g.strokeStyle = 'rgba(230,180,80,.55)';
    for (const [r, lw] of [[0.3, 5], [0.315, 2], [0.43, 3]]) { g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, R * r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = 'rgba(240,195,95,.5)';
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.37, cy + Math.sin(a) * R * 0.37, i % 2 ? 4 : 7, 0, Math.PI * 2); g.fill(); }
  });
  floorTexCache.userData.keep = true;
  return floorTexCache;
}
export function stageFloor(R = 20) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: floorTex(), color: '#ffffff', metalness: 0.05, roughness: 0.82 }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/* ---------- 바닥 그림자 (둥글게 번지는 그림자 판) ---------- */
let shadowTexCache = null;
export function blobShadow(w, d, opacity = 0.55) {
  if (!shadowTexCache) {
    shadowTexCache = canvasTex(128, 128, (g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.85)'); gr.addColorStop(0.75, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    shadowTexCache.userData.keep = true;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTexCache, transparent: true, opacity, depthWrite: false, color: '#000000' }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
  return m;
}
