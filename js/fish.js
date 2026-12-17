// 경품: 연못 낚시 — 번호 달린 비단잉어 중 한 마리가 낚임
import { THREE, baseScene, goldMat, canvasTex, labelOf, fitFont, anim, ease, wait, rnd, pick, FONT } from './stage.js?v=4';
import { snd } from './sound.js?v=4';

const PR = 6.2; // 연못 반지름

export async function fishView({ pool = [] }) {
  const scene = baseScene({ fog: new THREE.Fog('#0b1a4a', 22, 50) });
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  const camHome = { p: new THREE.Vector3(0, 9.6, 10.2), t: new THREE.Vector3(0, -0.6, 0.4) };
  camera.position.copy(camHome.p); camera.lookAt(camHome.t);

  scene.add(new THREE.HemisphereLight('#d6e4ff', '#203018', 1.1));
  const sun = new THREE.DirectionalLight('#fff0d6', 2.2); sun.position.set(-6, 12, 6); scene.add(sun);
  const glow = new THREE.PointLight('#ffd27a', 30, 14); glow.position.set(0, 3, 0); scene.add(glow);

  // 땅 (잔디)
  const grassTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1f4f2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < 0.5 ? '#24602f' : '#1a4524'; g.fillRect(Math.random() * w, Math.random() * h, 2, 5); } });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(12, 12);
  const ground = new THREE.Mesh(new THREE.RingGeometry(PR + 0.3, 40, 96, 1), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.12; scene.add(ground);
  // 연못 바닥
  const bed = new THREE.Mesh(new THREE.CircleGeometry(PR + 0.4, 96), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#0b2c4a'); gr.addColorStop(0.75, '#16466a'); gr.addColorStop(1, '#3a6a6a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${150 + Math.random() * 80 | 0},${150 + Math.random() * 60 | 0},${120 + Math.random() * 40 | 0},.35)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 6, 2 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  }), roughness: 0.9 }));
  bed.rotation.x = -Math.PI / 2; bed.position.y = -1.3; scene.add(bed);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(PR + 0.4, PR + 0.4, 1.45, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#30485a', side: THREE.BackSide, roughness: 1 }));
  wall.position.y = -0.6; scene.add(wall);
  // 물
  const waterTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,170,220,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 70; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 40; g.ellipse(x, y, r, r * 0.4, Math.random() * 3, 0, Math.PI * 1.2); g.stroke(); }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(3, 3);
  const water = new THREE.Mesh(new THREE.CircleGeometry(PR + 0.4, 96), new THREE.MeshStandardMaterial({ color: '#3d7fb8', map: waterTex, transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.3, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0; water.renderOrder = 3; scene.add(water);
  // 돌 테두리
  const rocks = [];
  for (let a = 0; a < Math.PI * 2; a += rnd(0.12, 0.2)) rocks.push(a);
  const rockM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: '#8b8a84', roughness: 0.9, flatShading: true }), rocks.length);
  const dm = new THREE.Object3D();
  rocks.forEach((a, i) => { const r = PR + 0.55 + rnd(-0.1, 0.25); dm.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); dm.scale.set(rnd(0.8, 1.5), rnd(0.5, 0.9), rnd(0.8, 1.3)); dm.rotation.set(rnd(0, 3), rnd(0, 3), 0); dm.updateMatrix(); rockM.setMatrixAt(i, dm.matrix); rockM.setColorAt(i, new THREE.Color().setHSL(0.08, 0.05, rnd(0.4, 0.62))); });
  scene.add(rockM);
  // 연잎·연꽃
  const padGeo = new THREE.CircleGeometry(0.55, 24, 0.3, Math.PI * 2 - 0.6);
  const padMat = new THREE.MeshStandardMaterial({ color: '#2f8a3a', roughness: 0.6, side: THREE.DoubleSide });
  const pads = [];
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(PR - 1.6, PR - 0.4);
    const p = new THREE.Mesh(padGeo, padMat); p.rotation.x = -Math.PI / 2; p.rotation.z = rnd(0, 6); p.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r); p.scale.setScalar(rnd(0.7, 1.3)); scene.add(p); pads.push(p);
    if (i % 3 === 0) { const fl = lotus(); fl.position.copy(p.position); fl.position.y = 0.05; scene.add(fl); }
  }
  // 금빛 등불 (뒤쪽)
  const gm = goldMat(0.3);
  for (const [x, z] of [[-7.6, -3], [7.6, -3], [-5.5, -6.2], [5.5, -6.2]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8), gm); post.position.set(x, 1.1, z); scene.add(post);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.6), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); lamp.position.set(x, 2.5, z); scene.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.45, 4), gm); roof.position.set(x, 3.05, z); roof.rotation.y = Math.PI / 4; scene.add(roof);
  }
  // 갈대
  const reedM = new THREE.MeshLambertMaterial({ color: '#5a7a2a' });
  for (let i = 0; i < 40; i++) { const a = rnd(Math.PI * 0.9, Math.PI * 2.1), r = PR + rnd(0.9, 2.2); const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, rnd(1.2, 2.2), 5), reedM); rd.position.set(Math.cos(a) * r, 0.8, Math.sin(a) * r); rd.rotation.z = rnd(-0.2, 0.2); scene.add(rd); }

  // 물고기
  const KOI = [0, 1, 2, 3, 4, 5].map(koiTex);
  const bodyGeo = koiBody();
  const tailGeo = koiTail(), finGeo = koiFin();
  const fishes = new Map();
  for (const n of pool) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ map: pick(KOI), roughness: 0.35, metalness: 0.15 });
    const body = new THREE.Mesh(bodyGeo, mat); g.add(body);
    const finMat = new THREE.MeshStandardMaterial({ color: '#ffd9b8', transparent: true, opacity: 0.8, side: THREE.DoubleSide, roughness: 0.4 });
    const tail = new THREE.Mesh(tailGeo, finMat); tail.position.x = -0.42; g.add(tail);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(finGeo, finMat); f.position.set(0.12, -0.04, s * 0.1); f.rotation.x = s * 1.1; g.add(f); }
    // 번호 방울
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(n), depthTest: false, transparent: true }));
    spr.scale.set(0.62, 0.62, 1); spr.renderOrder = 10; scene.add(spr);
    const a = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * (PR - 0.9);
    g.position.set(Math.cos(a) * r, rnd(-0.75, -0.35), Math.sin(a) * r);
    const sc = rnd(0.9, 1.15); g.scale.setScalar(sc);
    scene.add(g);
    fishes.set(n, { n, g, tail, spr, h: rnd(0, Math.PI * 2), sp: rnd(0.5, 0.9), ph: rnd(0, 6), mode: 'swim', sc });
  }

  // 낚싯대 2개 (오른쪽·왼쪽)
  const rodMat = new THREE.MeshStandardMaterial({ color: '#c8a060', roughness: 0.5 });
  function makeRod(base, side) {
    const rod = new THREE.Group(); scene.add(rod);
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 7, 8), rodMat);
    rodMesh.position.y = 3.5; rod.add(rodMesh);
    for (let i = 1; i < 7; i++) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.08 - i * 0.006, 0.02, 6, 12), gm); k.rotation.x = Math.PI / 2; k.position.y = i; rod.add(k); }
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16), gm); reel.rotation.z = Math.PI / 2; reel.position.set(0.18 * side, 0.9, 0); rod.add(reel);
    rod.position.copy(base);
    const rest = new THREE.Euler(-0.55, 0, 0.55 * side);
    rod.rotation.copy(rest);
    const tip = new THREE.Object3D(); tip.position.y = 7; rod.add(tip);
    const bob = new THREE.Group(); scene.add(bob);
    bob.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8302a', roughness: 0.4 })));
    bob.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })));
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); scene.add(line);
    bob.visible = line.visible = false;
    const hookLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); scene.add(hookLine); hookLine.visible = false;
    return { rod, rest, tip, bob, line, lineGeo, hookLine, caught: null };
  }
  const rods = [makeRod(new THREE.Vector3(5.5, 3.4, 8.2), 1), makeRod(new THREE.Vector3(-5.5, 3.4, 8.2), -1)];

  // 물결·물방울
  const ripples = [];
  function ripple(p, big = false) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.03, p.z); m.scale.setScalar(0.1); scene.add(m);
    ripples.push({ m, t: 0, s: big ? 3 : 1.4 });
  }
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.06, 6, 4), dropMat = new THREE.MeshBasicMaterial({ color: '#dff0ff' });
  function splash(p, k = 40) { for (let i = 0; i < k; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.position.set(p.x, 0.05, p.z); scene.add(m); drops.push({ m, v: new THREE.Vector3(rnd(-2, 2), rnd(3, 7), rnd(-2, 2)) }); } }

  let shown = [];
  const lures = new Map(); // 물고기 → 찌 자리
  const tmp = new THREE.Vector3();
  const view = {
    scene, camera,
    update(dt, time) {
      waterTex.offset.x = time * 0.015; waterTex.offset.y = time * 0.01;
      pads.forEach((p, i) => (p.position.y = 0.02 + Math.sin(time * 1.3 + i) * 0.01));
      for (const f of fishes.values()) {
        if (f.mode === 'swim' || f.mode === 'go') {
          let want = f.h;
          const lure = lures.get(f);
          if (f.mode === 'go' && lure) want = Math.atan2(lure.z - f.g.position.z, lure.x - f.g.position.x);
          else {
            want += Math.sin(time * 0.6 + f.ph) * 0.9 * dt * 3;
            const r = Math.hypot(f.g.position.x, f.g.position.z);
            if (r > PR - 1.1) want = Math.atan2(-f.g.position.z, -f.g.position.x) + Math.sin(f.ph) * 0.6;
            for (const l of lures.values()) { const d = Math.hypot(l.x - f.g.position.x, l.z - f.g.position.z); if (d < 2.2) want = Math.atan2(f.g.position.z - l.z, f.g.position.x - l.x); }
          }
          let d = ((want - f.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; f.h += d * Math.min(1, dt * (f.mode === 'go' ? 4 : 1.6));
          const spd = f.mode === 'go' ? 1.8 : f.sp;
          f.g.position.x += Math.cos(f.h) * spd * dt; f.g.position.z += Math.sin(f.h) * spd * dt;
          f.g.rotation.y = -f.h;
          f.tail.rotation.y = Math.sin(time * (f.mode === 'go' ? 14 : 7) + f.ph) * 0.45;
          f.g.rotation.x = 0;
        }
        if (f.mode === 'bite') { f.tail.rotation.y = Math.sin(time * 18) * 0.5; }
        if (f.mode === 'air') { f.tail.rotation.y = Math.sin(time * 26) * 0.7; f.g.rotation.x = Math.sin(time * 20) * 0.25; }
        const above = f.mode === 'air' || f.mode === 'show';
        f.spr.position.set(f.g.position.x, above ? f.g.position.y + 0.55 * f.g.scale.x : 0.32, f.g.position.z);
        if (above) f.spr.scale.setScalar(0.62 * f.g.scale.x / f.sc);
      }
      // 물고기끼리 살짝 밀어내기
      const arr = [...fishes.values()].filter((f) => f.mode === 'swim');
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i].g.position, b = arr[j].g.position; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 < 0.5 && d2 > 1e-6) { const d = Math.sqrt(d2), o = (0.71 - d) * 0.5 / d; a.x -= dx * o; a.z -= dz * o; b.x += dx * o; b.z += dz * o; }
      }
      for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt; r.m.scale.setScalar(0.1 + r.t * r.s); r.m.material.opacity = Math.max(0, 0.8 - r.t * 0.6); if (r.t > 1.4) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); ripples.splice(i, 1); } }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < -0.1) { scene.remove(d.m); drops.splice(i, 1); } }
      // 낚싯줄
      for (const R of rods) {
        if (R.line.visible) { R.tip.getWorldPosition(tmp); const pa = R.lineGeo.attributes.position; pa.setXYZ(0, tmp.x, tmp.y, tmp.z); pa.setXYZ(1, R.bob.position.x, R.bob.position.y + 0.12, R.bob.position.z); pa.needsUpdate = true; }
        const c = R.caught;
        if (R.hookLine.visible && c) { const pa = R.hookLine.geometry.attributes.position; R.tip.getWorldPosition(tmp); pa.setXYZ(0, tmp.x, tmp.y, tmp.z); pa.setXYZ(1, c.g.position.x + 0.3 * c.g.scale.x, c.g.position.y + 0.15, c.g.position.z); pa.needsUpdate = true; }
      }
      camera.position.x = camHome.p.x + Math.sin(time * 0.18) * 0.3; camera.lookAt(camHome.t);
    },
    async play(ns) {
      ns = (Array.isArray(ns) ? ns : [ns]).filter((n) => fishes.has(n)).slice(0, 2);
      for (const s of shown) { scene.remove(s.g, s.spr); fishes.delete(s.n); }
      shown = [];
      for (const R of rods) { R.hookLine.visible = false; R.caught = null; R.rod.rotation.copy(R.rest); }
      if (!ns.length) return;
      // 2마리면 각 낚싯대 쪽에 가까운 물고기를 맡김
      // 앞에 걸리는 자리는 호명 순서대로 왼쪽→오른쪽
      const fs = ns.map((n) => fishes.get(n));
      const offs = fs.length > 1 ? [-1.55, 1.55] : [0];
      let rs = [rods[0], rods[1]]; // 오른쪽 낚싯대가 오른쪽 물고기를
      if (fs.length === 2) rs = fs[0].g.position.x > fs[1].g.position.x ? [rods[0], rods[1]] : [rods[1], rods[0]];
      snd.drumroll(fs.length > 1 ? 3.4 : 2.6);
      await Promise.all(fs.map((f, i) => cast(rs[i], f, offs[i], i * 0.35)));
    },
    leave() {},
  };
  async function cast(R, f, offX, delay) {
    if (delay) await wait(delay);
    // 던질 자리: 물고기 앞쪽, 연못 안
    const p = f.g.position.clone().add(new THREE.Vector3(Math.cos(f.h), 0, Math.sin(f.h)).multiplyScalar(1.4));
    const rr = Math.hypot(p.x, p.z); if (rr > PR - 1.2) p.multiplyScalar((PR - 1.2) / rr);
    p.y = 0;
    const rx = R.rest.x;
    snd.whoosh(0.5);
    await anim(0.35, (u) => { R.rod.rotation.x = rx - 0.5 * u; }, ease.out);
    R.tip.getWorldPosition(tmp); const s0 = tmp.clone(); R.bob.visible = R.line.visible = true;
    const mid = s0.clone().lerp(p, 0.5); mid.y += 2.5;
    const cv = new THREE.QuadraticBezierCurve3(s0, mid, p);
    await anim(0.8, (u) => { R.bob.position.copy(cv.getPoint(u)); R.rod.rotation.x = rx - 0.5 + 0.5 * u; }, ease.io);
    snd.plop(); ripple(p);
    lures.set(f, p);
    f.mode = 'go';
    const t0 = performance.now();
    await new Promise((res) => { const iv = setInterval(() => { const d = Math.hypot(f.g.position.x - p.x, f.g.position.z - p.z); if (d < 0.35 || performance.now() - t0 > 4500) { clearInterval(iv); res(); } }, 30); });
    f.mode = 'bite';
    for (const k of [0.08, 0.12, 0.28]) { await anim(0.32, (u) => { R.bob.position.y = -Math.sin(u * Math.PI) * k; }); ripple(p); await wait(0.25); }
    await anim(0.25, (u) => { R.bob.position.y = -0.35 * u; });
    // 낚아채기!
    snd.reel(1.0); snd.splash(); splash(p, 60); ripple(p, true);
    R.bob.visible = R.line.visible = false; R.hookLine.visible = true;
    R.caught = f; f.mode = 'air'; lures.delete(f);
    const dir = camHome.t.clone().sub(camHome.p).normalize();
    const front = camHome.p.clone().add(dir.multiplyScalar(7.2)); front.y += 0.35; front.x += offX;
    const top = f.g.position.clone(); top.y = 3.4;
    const cv2 = new THREE.QuadraticBezierCurve3(f.g.position.clone(), top, front);
    const s1 = f.g.scale.x, r0 = f.g.rotation.y;
    const grow = offX ? 0.75 : 1.0;
    anim(1.1, (u) => { R.rod.rotation.x = rx - 0.7 * Math.sin(u * Math.PI / 2); }, ease.out);
    await anim(1.2, (u) => {
      f.g.position.copy(cv2.getPoint(u)); f.g.scale.setScalar(s1 + u * grow);
      f.g.rotation.y = r0 * (1 - u); f.g.rotation.z = Math.sin(u * Math.PI) * 0.6;
    }, ease.out);
    f.g.rotation.set(0, 0, 0.25); f.mode = 'show';
    await anim(1.0, (u) => { f.g.rotation.z = 0.25 + Math.sin(u * Math.PI * 4) * 0.2 * (1 - u); f.g.rotation.x = Math.sin(u * Math.PI * 6) * 0.3 * (1 - u); });
    shown.push(f);
    anim(0.8, (u) => { R.rod.rotation.x = rx - 0.7 + 0.2 * u; }, ease.io);
  }
  return view;

  function lotus() {
    const g = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ color: '#ff9ec4', roughness: 0.5, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI, 0, Math.PI), pm); p.scale.set(0.6, 1.4, 0.6); p.rotation.set(0.5, i / 8 * Math.PI * 2, 0); p.position.set(Math.sin(i / 8 * 6.28) * 0.08, 0.15, Math.cos(i / 8 * 6.28) * 0.08); g.add(p); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe066' })); c.position.y = 0.17; g.add(c);
    return g;
  }
}

// 비단잉어 몸통: x축 방향 (머리 +x)
function koiBody() {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; const r = Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.15 * (1 - 0.35 * t) + 0.01; pts.push(new THREE.Vector2(r, 0.48 - t * 0.9)); }
  const g = new THREE.LatheGeometry(pts, 20);
  g.rotateZ(-Math.PI / 2); // 축 y → x (머리 +x)
  g.scale(1, 0.85, 1.05);
  return g;
}
function koiTail() {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.2, 0.18, -0.34, 0.2); s.quadraticCurveTo(-0.24, 0, -0.34, -0.2); s.quadraticCurveTo(-0.2, -0.18, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8); g.rotateX(Math.PI / 2); g.rotateX(-Math.PI / 2); // xy 평면 그대로 (세로 꼬리)
  return g;
}
function koiFin() { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.05, 0.14, -0.14, 0.12); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 4); }
function koiTex(k) {
  const palettes = [['#ffffff', '#ff5a1f', '#e0301a'], ['#ffb02e', '#ff7a12', '#ffffff'], ['#f5d27a', '#e0a83a', '#fff1c2'], ['#ffffff', '#d42a1a', '#111111'], ['#ff6a2a', '#ffffff', '#ffb04a'], ['#f2f2f2', '#2a2a2a', '#ff7a1a']];
  const [b, c1, c2] = palettes[k];
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 3 === 2 ? c2 : c1; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 18 + Math.random() * 36, 12 + Math.random() * 26, Math.random() * 3, 0, Math.PI * 2); g.fill(); }
    // 비늘 반짝
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
  });
}
function tagTex(n) {
  return canvasTex(128, 128, (g, w) => {
    g.fillStyle = 'rgba(8,18,56,.88)'; g.beginPath(); g.arc(w / 2, w / 2, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f6d47a'; g.lineWidth = 7; g.stroke();
    const t = labelOf(n); g.fillStyle = '#ffffff'; fitFont(g, t, 60, 104); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, w / 2 + 3);
  });
}
