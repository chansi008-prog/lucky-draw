// 로터리 추첨기: 유리 구 안에서 공이 튀고, 튀어나옴
//  - mode 'single' : 경품용. 번호 공 → play([n, ...]) 로 1~2개 꺼냄
//  - mode 'entry'  : 조 배정용. 조 공(1조~7조) → show(t) 로 꺼내 보여 주고, sync(bag) 로 공 자리 맞춤
import { THREE, baseScene, goldMat, ballTex, labelOf, anim, ease, wait, rnd, toScreen } from './stage.js?v=4';
import { snd } from './sound.js?v=4';

const R = 2.05;
export const TEAM_COLORS = ['#e8402a', '#2f6bff', '#1fae5b', '#ff8a00', '#9b5cff', '#ff5fa8', '#00c2c7', '#d9a93f', '#7b8796', '#7b5230', '#8fd14f', '#3a3f4a'];

export async function lottoView({ mode = 'single', balls = [], teams = 7, bag = null }) {
  const entry = mode === 'entry';
  const r = entry ? 0.46 : 0.2;
  const ballGeo = new THREE.SphereGeometry(r, 32, 20);
  const scene = baseScene({ fog: new THREE.Fog('#0a1640', 20, 45) });
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
  const C = new THREE.Vector3(entry ? -0.2 : 0, 3.1, 0);

  // 조명
  scene.add(new THREE.HemisphereLight('#bcd0ff', '#1a1030', 0.7));
  const key = new THREE.SpotLight('#fff2d0', 260, 30, 0.6, 0.6); key.position.set(C.x + 2, 11, 6); key.target.position.copy(C); scene.add(key, key.target);
  const rim = new THREE.PointLight('#6f8dff', 40, 18); rim.position.set(C.x - 4, 5, -4); scene.add(rim);

  // 바닥: 반짝이는 무대 + 금빛 원
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: '#0b1640', metalness: 0.6, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const ringM = goldMat(0.3);
  for (const [rad, w] of [[3.2, 0.06], [3.6, 0.03]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(rad, rad + w, 96), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(C.x, 0.01, C.z); scene.add(ring); }

  // 받침대
  const stand = new THREE.Group(); stand.position.set(C.x, 0, C.z); scene.add(stand);
  const navyM = new THREE.MeshStandardMaterial({ color: '#13286b', metalness: 0.4, roughness: 0.4 });
  const g1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.35, 48), navyM); g1.position.y = 0.18; stand.add(g1);
  const g2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.06, 12, 64), ringM); g2.rotation.x = Math.PI / 2; g2.position.y = 0.36; stand.add(g2);
  const g3 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 0.8, 32), ringM); g3.position.y = 0.75; stand.add(g3);
  const g4 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 12, 48), ringM); g4.rotation.x = Math.PI / 2; g4.position.y = C.y - R + 0.05; stand.add(g4);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, C.y - R + 0.2, 10), ringM); leg.position.set(Math.cos(a) * 0.75, (C.y - R) / 2 + 0.6, Math.sin(a) * 0.75); stand.add(leg); }

  // 유리 구
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R + 0.04, 64, 40), new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.16, envMapIntensity: 1.6, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.copy(C); glass.renderOrder = 2; scene.add(glass);
  const cage = new THREE.Group(); cage.position.copy(C); scene.add(cage);
  const eq = new THREE.Mesh(new THREE.TorusGeometry(R + 0.06, 0.05, 12, 96), ringM); eq.rotation.x = Math.PI / 2; cage.add(eq);
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(R + 0.06, 0.035, 10, 96), ringM); m.rotation.y = i * Math.PI / 2 + Math.PI / 4; cage.add(m); }
  const neckR = entry ? 0.56 : 0.3;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(neckR, neckR + 0.12, 0.55, 32, 1, true), ringM); neck.position.set(C.x, C.y + R + 0.18, C.z); scene.add(neck);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(neckR, 0.05, 10, 32), ringM); lip.rotation.x = Math.PI / 2; lip.position.set(C.x, C.y + R + 0.46, C.z); scene.add(lip);
  const crown = new THREE.Group(); crown.position.set(C.x, C.y + R + 0.5, C.z);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), ringM); sp.position.set(Math.cos(a) * (neckR + 0.06), 0.12, Math.sin(a) * (neckR + 0.06)); crown.add(sp); const gem = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff5c8' })); gem.position.set(Math.cos(a) * (neckR + 0.06), 0.28, Math.sin(a) * (neckR + 0.06)); crown.add(gem); }
  scene.add(crown);

  // 공
  const B = new Map(); // key -> {mesh, p, v, free, state}
  const keys = entry ? Array.from({ length: teams }, (_, i) => i + 1) : balls;
  for (const k of keys) {
    const mat = entry
      ? new THREE.MeshStandardMaterial({ map: ballTex(`${k}조`, TEAM_COLORS[(k - 1) % TEAM_COLORS.length], '#0d1b4d'), roughness: 0.22, metalness: 0.1 })
      : new THREE.MeshStandardMaterial({ map: ballTex(labelOf(k), '#ffffff', '#13204a'), roughness: 0.25, metalness: 0.05 });
    const m = new THREE.Mesh(ballGeo, mat); scene.add(m);
    const p = randIn();
    B.set(k, { mesh: m, p, v: new THREE.Vector3(), free: true, state: 'in' });
  }
  function randIn() { const p = new THREE.Vector3(rnd(-1, 1), rnd(-1, 0.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(0, R - r - 0.05)); p.y = -Math.abs(p.y) * 0.9; return p; }

  // 조 배정: 이번 바퀴에 나온 공이 앉는 받침 (조 번호 순서)
  const TS = Math.min(0.84, 5.9 / teams), TK = Math.min(0.88, TS / 0.95); // 받침 간격·공 크기
  const trayPos = (t) => new THREE.Vector3(C.x + (t - (teams + 1) / 2) * TS, r * TK + 0.05, 2.9);
  if (entry) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(TS * teams + 0.4, 0.1, 1.2), navyM); tray.position.set(C.x, 0.05, 2.9); scene.add(tray);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(TS * teams + 0.5, 0.04, 1.3), ringM); tr.position.set(C.x, 0.0, 2.9); scene.add(tr);
  }

  // 카메라
  const camHome = entry ? { p: new THREE.Vector3(C.x, 5.0, 15.0), t: new THREE.Vector3(C.x, 1.45, 0) } : { p: new THREE.Vector3(0, 4.0, 9.6), t: new THREE.Vector3(0, 3.0, 0) };
  camera.position.copy(camHome.p); camera.lookAt(camHome.t);
  function faceCam(m, at) { const o = new THREE.Object3D(); o.position.copy(at); o.lookAt(camHome.p); m.quaternion.copy(o.quaternion); }
  const dir = camHome.t.clone().sub(camHome.p).normalize();
  // 처음 상태: bag에 없는 공은 받침에
  if (entry && bag) for (const [t, b] of B) if (!bag.includes(t)) { b.free = false; b.state = 'tray'; b.mesh.position.copy(trayPos(t)); b.mesh.scale.setScalar(TK); faceCam(b.mesh, trayPos(t)); }
  const exitPt = () => new THREE.Vector3(C.x, C.y + R + 0.6, C.z);
  let shown = [];

  const view = {
    scene, camera, mixing: false,
    mix(on) { this.mixing = on; if (on) snd.whoosh(0.8); },
    update(dt, time) {
      cage.rotation.y += dt * (this.mixing ? 0.6 : 0.08);
      crown.rotation.y -= dt * 0.3;
      sim(dt);
      camera.position.x = camHome.p.x + Math.sin(time * 0.25) * 0.2;
      camera.lookAt(camHome.t);
    },
    // 공 하나를 구 밖으로 꺼내 카메라 앞 spot 으로
    async popTo(k, spot, scl, quick = false) {
      const b = B.get(k); if (!b) return null;
      b.free = false; b.state = 'front';
      const m = b.mesh;
      const start = m.position.clone(), exit = exitPt();
      await anim(quick ? 0.3 : 0.55, (u) => { m.position.lerpVectors(start, exit, u); }, ease.io);
      snd.pop();
      const mid = exit.clone().lerp(spot, 0.5); mid.y += 1.2;
      const cv = new THREE.QuadraticBezierCurve3(exit, mid, spot);
      const look = new THREE.Object3D(); look.position.copy(spot); look.lookAt(camHome.p);
      const q0 = m.quaternion.clone();
      await anim(quick ? 0.35 : 0.6, (u) => { m.position.copy(cv.getPoint(u)); m.scale.setScalar(1 + (scl - 1) * u); m.quaternion.slerpQuaternions(q0, look.quaternion, u); }, ease.out);
      return m;
    },
    // 조 배정: t조 공을 꺼내 크게 보여 줌 (보여 준 뒤 onShow)
    async show(t, quick = false, onShow = null) {
      if (!this.mixing) this.mix(true);
      const spot = camHome.p.clone().add(dir.clone().multiplyScalar(6.2)); spot.y += 0.25; spot.x += 0;
      if (!quick) { snd.drumroll(0.6); await wait(0.4); }
      await this.popTo(t, spot, quick ? 1.4 : 1.75, quick);
      onShow?.(toScreen(spot.clone().add(new THREE.Vector3(0, -r * 1.75 - 0.15, 0)), camera));
      await wait(quick ? 0.5 : 1.1);
    },
    // 조 배정: bag 에 든 조 공은 구 안으로, 나머지는 받침으로
    async sync(bagNow, quick = false) {
      const jobs = [];
      for (const [t, b] of B) {
        const inBag = bagNow.includes(t);
        const m = b.mesh;
        if (!inBag && b.state !== 'tray') {
          b.free = false; b.state = 'tray';
          const p0 = m.position.clone(), s0 = m.scale.x, dst = trayPos(t);
          const mid = p0.clone().lerp(dst, 0.5); mid.y += 1.0;
          const cv = new THREE.QuadraticBezierCurve3(p0, mid, dst);
          const look = new THREE.Object3D(); look.position.copy(dst); look.lookAt(camHome.p);
          const q0 = m.quaternion.clone();
          jobs.push(anim(quick ? 0.35 : 0.55, (u) => { m.position.copy(cv.getPoint(u)); m.scale.setScalar(s0 + (TK - s0) * u); m.quaternion.slerpQuaternions(q0, look.quaternion, u); }, ease.io).then(() => snd.drop()));
        } else if (inBag && b.state !== 'in') {
          const p0 = m.position.clone(), s0 = m.scale.x, top = exitPt();
          const mid = p0.clone().lerp(top, 0.5); mid.y += 1.6;
          const cv = new THREE.QuadraticBezierCurve3(p0, mid, top);
          jobs.push(wait(rnd(0, 0.25)).then(() => anim(0.55, (u) => { m.position.copy(cv.getPoint(u)); m.scale.setScalar(s0 + (1 - s0) * u); }, ease.io)).then(() => {
            b.p.set(rnd(-0.2, 0.2), R - r - 0.05, rnd(-0.2, 0.2)); b.v.set(rnd(-1, 1), -2, rnd(-1, 1)); b.free = true; b.state = 'in';
          }));
        }
      }
      if (jobs.length > 2) snd.whoosh(0.6);
      await Promise.all(jobs);
    },
    // 경품: 번호 공 1~2개를 함께 꺼냄
    async play(ns) {
      for (const m of shown) { scene.remove(m); m.material.map.dispose(); m.material.dispose(); }
      shown = [];
      if (!this.mixing) { this.mix(true); await wait(1.0); }
      snd.drumroll(1.5); await wait(1.4);
      const center = camHome.p.clone().add(dir.clone().multiplyScalar(5.4)); center.y += 0.5;
      const gap = ns.length > 1 ? 1.75 : 0;
      await Promise.all(ns.map(async (n, i) => {
        await wait(i * 0.45);
        const spot = center.clone().add(new THREE.Vector3((i - (ns.length - 1) / 2) * gap, 0, 0));
        const m = await this.popTo(n, spot, ns.length > 1 ? 3.0 : 3.4);
        if (m) { B.delete(n); shown.push(m); }
      }));
      this.mix(false);
    },
  };

  // 공 물리
  const tmp = new THREE.Vector3(), nrm = new THREE.Vector3();
  function sim(dt) {
    const arr = [...B.values()].filter((b) => b.free);
    const sub = 3, h = dt / sub, lim = R - r;
    const push = entry ? 1.25 : 1; // 큰 공은 바람을 조금 더
    for (let s = 0; s < sub; s++) {
      for (const b of arr) {
        b.v.y -= 9.8 * h;
        if (view.mixing) {
          const low = Math.max(0, -(b.p.y) / R);
          b.v.y += (16 + 22 * low) * push * h * (0.6 + Math.random() * 0.8);
          b.v.x += (Math.random() - 0.5) * 30 * h - b.p.z * 2 * h; b.v.z += (Math.random() - 0.5) * 30 * h + b.p.x * 2 * h;
        }
        b.v.multiplyScalar(1 - 0.4 * h);
        b.p.addScaledVector(b.v, h);
        const d = b.p.length();
        if (d > lim) {
          nrm.copy(b.p).divideScalar(d); b.p.copy(nrm).multiplyScalar(lim);
          const vn = b.v.dot(nrm); if (vn > 0) { b.v.addScaledVector(nrm, -1.6 * vn); if (vn > 3 && Math.random() < 0.04) snd.clack(); }
        }
      }
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i], c = arr[j]; tmp.subVectors(c.p, a.p); const d2 = tmp.lengthSq();
        if (d2 < 4 * r * r && d2 > 1e-8) {
          const d = Math.sqrt(d2); nrm.copy(tmp).divideScalar(d); const o = (2 * r - d) / 2;
          a.p.addScaledVector(nrm, -o); c.p.addScaledVector(nrm, o);
          const rv = tmp.subVectors(c.v, a.v).dot(nrm);
          if (rv < 0) { a.v.addScaledVector(nrm, rv * 0.9); c.v.addScaledVector(nrm, -rv * 0.9); }
        }
      }
    }
    for (const b of arr) {
      b.mesh.position.copy(C).add(b.p);
      b.mesh.rotation.x += b.v.z * dt / r * 0.5; b.mesh.rotation.z -= b.v.x * dt / r * 0.5;
    }
  }
  for (let i = 0; i < 90; i++) sim(1 / 60);
  if (entry) view.mix(true);
  return view;
}
