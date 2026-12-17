// 경품: 금빛 슬롯머신 — 레버를 당기면 릴이 돌고 "3 조 / 1 2 번"에 멈춤
//  - 당첨자는 app.js가 먼저 뽑고(play(ns)), 릴은 그 사람의 조·번호에 멈춤 → 없는 조합은 나오지 않음
//  - 1명 = 릴 한 줄, 2명 = 위·아래 두 줄 (위 줄이 다 멈춘 뒤 아래 줄)
//  - 번호가 99를 넘으면 번호 칸이 3칸
import { THREE, stageFloor, blobShadow, baseScene, goldMat, canvasTex, plateTex, labelOf, anim, ease, wait, rnd, FONT, SERIF } from './stage.js?v=4';
import { snd } from './sound.js?v=4';

const PH = 0.8, PW = 0.84;          // 릴 한 칸(글자판) 높이·너비
const WH = 1.14;                    // 창 높이 (위아래 칸이 조금 보임)
const FRONT = 0.62;                 // 앞판 z
const TAU = Math.PI * 2;

export async function slotView({ pool = [], teamOf = null, per = 2 }) {   // teamOf 없음 = 조 없이 번호만 (럭키 드로우 등)
  const scene = baseScene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
  const camHome = { p: new THREE.Vector3(0, 4.7, 16.0), t: new THREE.Vector3(0.3, 4.15, 0) };
  camera.position.copy(camHome.p); camera.lookAt(camHome.t);

  scene.add(new THREE.HemisphereLight('#d6e0ff', '#1a1030', 0.85));
  const key = new THREE.SpotLight('#fff2d0', 300, 30, 0.55, 0.5); key.position.set(3, 10, 10); key.target.position.set(0, 3.8, 0); scene.add(key, key.target);
  const back = new THREE.PointLight('#5a7dff', 60, 20); back.position.set(0, 6, -4); scene.add(back);
  const flare = new THREE.PointLight('#ffd970', 0, 14); flare.position.set(0, 4, 3); scene.add(flare);

  // 무대 바닥
  const floor = stageFloor(20);
  scene.add(floor);
  const gm = goldMat(0.25), gm2 = goldMat(0.4);
  for (const [r, w] of [[4.3, 0.1], [4.7, 0.04]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 96), gm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring); }
  const navy = new THREE.MeshStandardMaterial({ color: '#13286b', metalness: 0.45, roughness: 0.38 });
  const navyD = new THREE.MeshStandardMaterial({ color: '#0a1640', metalness: 0.3, roughness: 0.5 });
  // 기계 몸통은 아이보리 (네이비 하늘·진홍 바닥과 구별)
  const ivory = new THREE.MeshStandardMaterial({ color: '#f1e7d0', metalness: 0.15, roughness: 0.35 });
  const red = new THREE.MeshStandardMaterial({ color: '#b3141f', metalness: 0.3, roughness: 0.35 });

  // 번호 칸 수: 99를 넘으면 3칸
  const maxId = Math.max(9, ...pool);
  const D = Math.max(teamOf ? 2 : 3, String(maxId).length);   // 조가 없으면 늘 세 자리 (7번 = 0 0 7)
  const maxTeam = teamOf ? Math.max(9, ...pool.map((n) => +teamOf(n) || 1)) : 0;

  // ---- 글자판 그림 (같은 글자는 한 번만 그림) ----
  const texCache = new Map();
  const symTex = (s, team) => {
    const k = (team ? 't' : 'd') + s;
    if (!texCache.has(k)) texCache.set(k, canvasTex(256, 244, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#e4e0d6'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#e4e0d6');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = team ? '#c4161c' : '#0b1230';
      g.font = `900 ${String(s).length > 1 ? 170 : 212}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(s), w / 2, h / 2 + 12);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
    }));
    return texCache.get(k);
  };
  const plateGeo = new THREE.PlaneGeometry(PW, PH);

  // 릴: 글자판 N장을 각기둥으로 (앞에서 보이는 칸 = 회전각 phi)
  function makeReel(syms, team) {
    const N = syms.length, step = TAU / N, R = PH / (2 * Math.tan(Math.PI / N));
    const pivot = new THREE.Group();
    syms.forEach((s, k) => {
      const m = new THREE.Mesh(plateGeo, new THREE.MeshStandardMaterial({ map: symTex(s, team), roughness: 0.45, metalness: 0.05 }));
      const a = k * step; m.position.set(0, R * Math.sin(a), R * Math.cos(a)); m.rotation.x = -a; pivot.add(m);
    });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, PW * 0.98, N), navyD); core.rotation.z = Math.PI / 2; pivot.add(core);
    pivot.position.z = FRONT - 0.04 - R;
    const r = { pivot, N, step, syms, phi: (Math.random() * N | 0) * step, v: 0, spin: false, lastIdx: 0, stopping: false };
    pivot.rotation.x = r.phi;
    return r;
  }

  // ---- 기계 ----
  const machine = new THREE.Group(); scene.add(machine);
  const mShadow = blobShadow(1, 1, 0.7); mShadow.position.set(0, 0.012, FRONT - 0.9); scene.add(mShadow);
  let face = null, rows = [], W = 0, H = 0;
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.075, 12, 10);
  const bulbOn = new THREE.MeshBasicMaterial({ color: '#fff3c0' }), bulbOff = new THREE.MeshBasicMaterial({ color: '#8a6a2a' });
  const bulbHot = new THREE.MeshBasicMaterial({ color: '#ff6a5a' });
  const addBulb = (x, y, z, parent) => { const b = new THREE.Mesh(bulbGeo, bulbOn); b.position.set(x, y, z); parent.add(b); bulbs.push(b); return b; };

  // 한 줄의 가로 배치: [조] 조  [d][d] 번
  const LBL = 0.56, GAP = 0.08, GAP2 = 0.22;
  const rowWidth = (teamOf ? PW + LBL + GAP2 : 0) + D * PW + (D - 1) * GAP + LBL;
  W = Math.max(4.6, rowWidth + 1.2);

  function build(nRows) {
    if (face) { machine.remove(face); face.traverse((o) => { if (o.geometry && o.geometry !== plateGeo && o.geometry !== bulbGeo) o.geometry.dispose(); }); }
    bulbs.length = 0;
    face = new THREE.Group(); machine.add(face);
    rows = [];
    const rowGap = nRows > 1 ? 1.58 : 0;
    const winTop = 4.05 + rowGap / 2 + WH / 2, winBot = 4.05 - rowGap / 2 - WH / 2;
    H = 6.3; const bodyBot = 0.55, bodyTop = bodyBot + H;
    // 몸통
    // 몸통: 릴이 들어갈 자리를 비워 둠 (뒤판 + 옆판·윗판·아랫판)
    const DEP = 2.4;
    const backP = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.2), navyD); backP.position.set(0, bodyBot + H / 2, FRONT - DEP); face.add(backP);
    for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, DEP), ivory); side.position.set(sx * (W / 2 - 0.1), bodyBot + H / 2, FRONT - DEP / 2); face.add(side); }
    for (const y of [bodyBot + 0.1, bodyTop - 0.1]) { const cap = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, DEP), ivory); cap.position.set(0, y, FRONT - DEP / 2); face.add(cap); }
    // 받침 + 동전 받이
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.55, 2.1), navyD); plinth.position.set(0, 0.28, FRONT - 0.8); face.add(plinth);
    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.56, 0.07, 2.16), gm); pTrim.position.set(0, 0.56, FRONT - 0.8); face.add(pTrim);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.32, 0.7), gm2); tray.position.set(0, 1.0, FRONT + 0.3); face.add(tray);
    const trayIn = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.1, 0.56), navyD); trayIn.position.set(0, 1.13, FRONT + 0.3); face.add(trayIn);
    // 앞판 (릴 창마다 구멍)
    const bx = rowWidth / 2 + 0.5, by0 = winBot - 0.35, by1 = winTop + 0.35;
    const outer = new THREE.Shape(); outer.moveTo(-W / 2, bodyBot); outer.lineTo(W / 2, bodyBot); outer.lineTo(W / 2, bodyTop); outer.lineTo(-W / 2, bodyTop); outer.closePath();
    const oh = new THREE.Path(); oh.moveTo(-bx, by0); oh.lineTo(-bx, by1); oh.lineTo(bx, by1); oh.lineTo(bx, by0); oh.closePath(); outer.holes.push(oh);
    const outerM = new THREE.Mesh(new THREE.ShapeGeometry(outer), ivory); outerM.position.z = FRONT; face.add(outerM);
    const sh = new THREE.Shape(); sh.moveTo(-bx, by0); sh.lineTo(bx, by0); sh.lineTo(bx, by1); sh.lineTo(-bx, by1); sh.closePath();
    const frameShape = [];
    const rowYs = nRows > 1 ? [4.05 + rowGap / 2, 4.05 - rowGap / 2] : [4.05];
    for (const y of rowYs) {
      let x = -rowWidth / 2;
      const row = { y, reels: [], labels: [] };
      const slots = [];
      if (teamOf) {
        slots.push({ kind: 'team', x: x + PW / 2 }); x += PW;
        slots.push({ kind: 'lbl', text: '조', x: x + LBL / 2 }); x += LBL + GAP2 - GAP;
      } else x -= GAP;
      for (let d = 0; d < D; d++) { x += GAP; slots.push({ kind: 'dig', x: x + PW / 2 }); x += PW; }
      slots.push({ kind: 'lbl', text: '번', x: x + LBL / 2 });
      for (const s of slots) {
        if (s.kind === 'lbl') {
          const l = new THREE.Mesh(new THREE.PlaneGeometry(LBL, LBL * 0.8), new THREE.MeshBasicMaterial({ map: plateTex(s.text, { w: 160, h: 128, bg: null, border: null, size: 92, fg: '#f6d47a' }), transparent: true, toneMapped: false }));
          l.position.set(s.x, y, FRONT + 0.02); face.add(l); row.labels.push(l); continue;
        }
        const hw = PW / 2 + 0.03, hh = WH / 2;
        const hole = new THREE.Path(); hole.moveTo(s.x - hw, y - hh); hole.lineTo(s.x - hw, y + hh); hole.lineTo(s.x + hw, y + hh); hole.lineTo(s.x + hw, y - hh); hole.closePath(); sh.holes.push(hole);
        frameShape.push([s.x, y, hw, hh]);
        const syms = s.kind === 'team' ? Array.from({ length: maxTeam }, (_, i) => i + 1) : Array.from({ length: 10 }, (_, i) => i);
        const reel = makeReel(syms, s.kind === 'team'); reel.pivot.position.set(s.x, y, reel.pivot.position.z); face.add(reel.pivot); row.reels.push(reel);
        // 창 위아래 어둡게 (둥근 릴처럼)
        const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.06, WH), shadeMat); sh2.position.set(s.x, y, FRONT - 0.02); face.add(sh2);
      }
      // 당첨 줄 표시 (양옆 금색 삼각형)
      for (const sx of [-1, 1]) { const tri = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 3), bulbHot); tri.rotation.z = sx * Math.PI / 2; tri.position.set(sx * (rowWidth / 2 + 0.26), y, FRONT + 0.06); face.add(tri); row.tris = (row.tris || []).concat(tri); }
      rows.push(row);
    }
    const panel = new THREE.Mesh(new THREE.ShapeGeometry(sh), navy); panel.position.z = FRONT; face.add(panel);
    // 창 금테
    for (const [x, y, hw, hh] of frameShape) {
      const f = new THREE.Shape(); const o = 0.07;
      f.moveTo(x - hw - o, y - hh - o); f.lineTo(x + hw + o, y - hh - o); f.lineTo(x + hw + o, y + hh + o); f.lineTo(x - hw - o, y + hh + o); f.closePath();
      const h = new THREE.Path(); h.moveTo(x - hw, y - hh); h.lineTo(x - hw, y + hh); h.lineTo(x + hw, y + hh); h.lineTo(x + hw, y - hh); h.closePath(); f.holes.push(h);
      const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: false }), gm); fm.position.z = FRONT; face.add(fm);
    }
    // 릴 영역 금빛 큰 테 + 전구
    const big = new THREE.Shape(); big.moveTo(-bx - 0.12, by0 - 0.12); big.lineTo(bx + 0.12, by0 - 0.12); big.lineTo(bx + 0.12, by1 + 0.12); big.lineTo(-bx - 0.12, by1 + 0.12); big.closePath();
    const bh = new THREE.Path(); bh.moveTo(-bx, by0); bh.lineTo(-bx, by1); bh.lineTo(bx, by1); bh.lineTo(bx, by0); bh.closePath(); big.holes.push(bh);
    const bigM = new THREE.Mesh(new THREE.ExtrudeGeometry(big, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), gm); bigM.position.z = FRONT; face.add(bigM);
    const nx = 14, ny = Math.round((by1 - by0) / 0.42);
    for (let i = 0; i <= nx; i++) for (const y of [by0 - 0.06, by1 + 0.06]) addBulb(-bx + (2 * bx) * i / nx, y, FRONT + 0.16, face);
    for (let j = 1; j < ny; j++) for (const x of [-bx - 0.06, bx + 0.06]) addBulb(x, by0 + (by1 - by0) * j / ny, FRONT + 0.16, face);
    // 릴 위 장식 글씨
    const deco = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.8, W * 0.8 * 0.16), new THREE.MeshBasicMaterial({ map: plateTex('★  LUCKY DRAW  ★', { w: 1024, h: 164, bg: null, border: null, size: 92, font: SERIF, weight: 700, fg: '#b3141f' }), transparent: true, toneMapped: false }));
    deco.position.set(0, (by1 + 0.12 + bodyTop) / 2, FRONT + 0.02); face.add(deco);
    // 아래 명판
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.74, 0.62), new THREE.MeshBasicMaterial({ map: plateTex('★  LUCKY SLOT  ★', { w: 1024, h: 172, size: 84, font: SERIF, weight: 700 }), toneMapped: false }));
    sign.position.set(0, Math.min(by0 - 0.62, 2.0), FRONT + 0.02); face.add(sign);
    // 꼭대기: 금빛 아치 + JACKPOT 간판
    const top = new THREE.Group(); top.position.set(0, bodyTop, FRONT - 0.81); face.add(top);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, 1.5, 64, 1, false, -Math.PI / 2, Math.PI), ivory); arch.rotation.x = Math.PI / 2; arch.scale.set(1, 1, 0.42); top.add(arch);
    const archRim = new THREE.Mesh(new THREE.TorusGeometry(W / 2, 0.07, 10, 64, Math.PI), gm); archRim.position.z = 0.78; archRim.scale.y = 0.42; top.add(archRim);
    for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; addBulb(Math.cos(a) * (W / 2 - 0.2), Math.sin(a) * (W / 2 - 0.2) * 0.42, 0.82, top); }
    jack = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.62, W * 0.62 * 0.25), new THREE.MeshBasicMaterial({ map: jackTex, transparent: true, toneMapped: false }));
    jack.position.set(0, 0.42, 0.8); top.add(jack);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gm); star.position.set(0, W / 2 * 0.42 + 0.35, 0); top.add(star); topStar = star;
    // 레버 (오른쪽)
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 24), gm); mount.rotation.z = Math.PI / 2; mount.position.set(W / 2 + 0.15, 3.6, FRONT - 0.7); face.add(mount);
    lever = new THREE.Group(); lever.position.set(W / 2 + 0.34, 3.6, FRONT - 0.7); face.add(lever);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 14), gm); arm.position.y = 1.0; lever.add(arm);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), new THREE.MeshStandardMaterial({ color: '#d42a2a', roughness: 0.25, metalness: 0.2 })); ball.position.y = 2.1; lever.add(ball);
    lever.rotation.x = -0.15;
    // 양옆 금 기둥
    for (const sx of [-1, 1]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, H, 20), gm); col.position.set(sx * (W / 2 + 0.02), bodyBot + H / 2, FRONT + 0.02); face.add(col); }
    mShadow.scale.set(W + 2.6, 4.4, 1);
    curRows = nRows;
  }
  const shadeMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(8, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(5,10,30,.85)'); gr.addColorStop(0.24, 'rgba(5,10,30,0)'); gr.addColorStop(0.76, 'rgba(5,10,30,0)'); gr.addColorStop(1, 'rgba(5,10,30,.85)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }) });
  const jackTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#b3141f'; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 60); g.fill();
    g.lineWidth = 12; g.strokeStyle = '#e8bc55'; g.stroke();
    g.font = `900 160px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const gr = g.createLinearGradient(0, 30, 0, h - 30); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.5, '#f6d47a'); gr.addColorStop(1, '#c8952e');
    g.shadowColor = 'rgba(60,0,0,.7)'; g.shadowBlur = 12; g.fillStyle = gr; g.fillText('JACKPOT', w / 2, h / 2 + 8);
  });
  let jack = null, lever = null, topStar = null, curRows = 0;
  build(per > 1 ? 2 : 1);

  // ---- 동전 (잭팟) ----
  const coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18);
  const coins = [];
  function coinBurst(n = 46) {
    for (let i = 0; i < n; i++) {
      const c = new THREE.Mesh(coinGeo, gm); c.position.set(rnd(-1, 1), 1.3, FRONT + 0.4); scene.add(c);
      coins.push({ m: c, v: new THREE.Vector3(rnd(-3, 3), rnd(4, 8), rnd(1, 3.5)), w: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), life: 3.2 });
    }
  }

  let mode = 'idle', jackT = 0, t0 = 0;
  const view = {
    scene, camera,
    setPer(p) { if (mode === 'idle' && (p > 1 ? 2 : 1) !== curRows) build(p > 1 ? 2 : 1); },
    update(dt, time) {
      t0 += dt;
      // 릴
      for (const row of rows) for (const r of row.reels) {
        if (r.spin) { r.v = Math.min(22, r.v + 40 * dt); r.phi += r.v * dt; }
        r.pivot.rotation.x = r.phi;
        const idx = Math.floor(r.phi / r.step + 0.5);
        if (idx !== r.lastIdx) { r.lastIdx = idx; if (r.stopping && r.slowTick) snd.tick(0.1); }
      }
      // 전구: 평소엔 줄지어 돌고, 돌 때는 빠르게, 잭팟엔 번쩍번쩍
      const sp = mode === 'spin' ? 14 : 4;
      bulbs.forEach((b, i) => {
        if (jackT > 0) b.material = (Math.floor(time * 12) + i) % 2 ? bulbOn : bulbHot;
        else b.material = (Math.floor(time * sp) + i) % 3 ? bulbOn : bulbOff;
      });
      if (jackT > 0) { jackT -= dt; flare.intensity = 60 + Math.sin(time * 30) * 40; jack.scale.setScalar(1 + Math.sin(time * 14) * 0.06); }
      else { flare.intensity *= 0.9; jack.scale.setScalar(1 + Math.sin(time * 2) * 0.02); }
      topStar.rotation.y += dt * 1.2;
      for (const row of rows) for (const tri of row.tris) tri.material = row.win ? (Math.floor(time * 6) % 2 ? bulbOn : bulbHot) : bulbHot;
      // 동전
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i]; c.v.y -= 12 * dt; c.m.position.addScaledVector(c.v, dt);
        c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
        if (c.m.position.y < 0.05) { c.m.position.y = 0.05; c.v.y *= -0.35; c.v.x *= 0.6; c.v.z *= 0.6; if (Math.abs(c.v.y) > 1 && Math.random() < 0.2) snd.clack(); }
        c.life -= dt; if (c.life <= 0) { scene.remove(c.m); coins.splice(i, 1); }
      }
      camera.position.x = camHome.p.x + Math.sin(time * 0.25) * 0.25;
      camera.lookAt(camHome.t);
    },
    async play(ns) {
      const nRows = ns.length > 1 ? 2 : 1;
      if (nRows !== curRows) build(nRows);
      for (const row of rows) row.win = false;
      mode = 'spin';
      // 레버 당기기
      snd.clank();
      await anim(0.35, (u) => (lever.rotation.x = -0.15 + u * 1.45), ease.in);
      snd.whoosh(0.4);
      for (const row of rows) for (const r of row.reels) { r.spin = true; r.stopping = false; r.slowTick = false; }
      anim(0.6, (u) => (lever.rotation.x = 1.3 - u * 1.45), ease.back);
      const spinSound = setInterval(() => snd.reel(0.5), 500); snd.reel(0.5);
      await wait(1.5);
      for (let ri = 0; ri < ns.length && ri < rows.length; ri++) {
        const n = ns[ri], row = rows[ri];
        const digits = String(n).padStart(D, '0').split('').map(Number);
        const targets = teamOf ? [(+teamOf(n) || 1) - 1, ...digits] : digits;
        for (let k = 0; k < row.reels.length; k++) {
          const r = row.reels[k], last = k === row.reels.length - 1;
          if (last) { clearInterval(spinSound); snd.drumroll(2.6); }
          await stopReel(r, targets[k], last ? 3.2 : 0.8, last);
          snd.tick(0.45); snd.clack();
          if (!last) await wait(0.35);
        }
        row.win = true; snd.chime();
        if (ri < ns.length - 1) await wait(0.9);
      }
      clearInterval(spinSound);
      // 잭팟
      jackT = 3.2; coinBurst(); snd.cheer(2);
      mode = 'idle';
      await wait(0.9);
    },
  };
  // 릴 멈추기: 지금 속도에서 부드럽게 줄여 target 칸에 정확히
  async function stopReel(r, k, dur, slow) {
    r.spin = false; r.stopping = true; r.slowTick = slow;
    const p = slow ? 4 : 3;                      // ease out 지수 (처음 기울기 = p)
    const phi0 = r.phi, want = phi0 + r.v * dur / p;
    const a = k * r.step;
    const end = want + ((((a - want) % TAU) + TAU) % TAU);
    const d = end - phi0;
    if (!slow) { await anim(dur, (u) => (r.phi = phi0 + d * u), (t) => 1 - (1 - t) ** p); }
    else {
      // 마지막 칸: 천천히 멈추며 한 칸씩 딸깍딸깍
      await anim(dur, (u) => (r.phi = phi0 + d * u), (t) => 1 - (1 - t) ** p);
    }
    // 살짝 흔들림 (멈춤 반동)
    await anim(0.18, (u) => (r.phi = end + Math.sin(u * Math.PI) * 0.06));
    r.phi = end; r.v = 0; r.stopping = false;
  }
  return view;
}
