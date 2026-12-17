// 경품: 크리스마스 선물 상자 — 불빛이 상자 사이를 돌다 멈추고, 그 상자가 들썩이다 뚜껑이 튀어 올라 번호 카드가 솟아오름
//  - 2명 = 상자 2개가 차례로 열림
import { THREE, stageFloor, blobShadow, baseScene, goldMat, canvasTex, labelOf, fitFont, anim, ease, wait, rnd, shuffle, FONT, SERIF } from './stage.js?v=4';
import { snd } from './sound.js?v=4';

// 상자 색 / 리본 색
const COLORS = [['#c8202e', '#f6d47a'], ['#1f7a4a', '#f6d47a'], ['#d9a93f', '#b4232a'], ['#1d3d9a', '#f6d47a'], ['#f5efe0', '#b4232a'],
  ['#7a2fb0', '#f6d47a'], ['#e0558f', '#ffffff'], ['#0f8f95', '#ffffff'], ['#b4232a', '#ffffff'], ['#13286b', '#e8e8e8']];

export async function giftView({ pool = [], teamOf = null }) {   // teamOf 없음 = 카드에 번호만
  const scene = baseScene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
  const camHome = { p: new THREE.Vector3(0, 5.6, 16.2), t: new THREE.Vector3(0, 1.9, 0) };
  camera.position.copy(camHome.p); camera.lookAt(camHome.t);

  scene.add(new THREE.HemisphereLight('#d6e0ff', '#1a1030', 0.75));
  const key = new THREE.SpotLight('#fff2d0', 220, 30, 0.6, 0.6); key.position.set(3, 11, 9); key.target.position.set(0, 1, 0); scene.add(key, key.target);
  const back = new THREE.PointLight('#5a7dff', 50, 20); back.position.set(0, 5, -5); scene.add(back);
  // 상자를 고르는 불빛 (위에서 비추는 스포트라이트)
  const pickL = new THREE.SpotLight('#fff0c0', 0, 16, 0.28, 0.45, 1.2); pickL.position.set(0, 9, 2); scene.add(pickL, pickL.target);

  // 무대
  const floor = stageFloor(20);
  scene.add(floor);
  const gm = goldMat(0.25);
  const navy = new THREE.MeshStandardMaterial({ color: '#13286b', metalness: 0.4, roughness: 0.4 });
  for (const [r, w] of [[5.2, 0.1], [5.6, 0.04]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 96), gm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring); }
  // 뒤쪽 단 (뒷줄 상자가 올라감)
  const step = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.7, 2.0), navy); step.position.set(0, 0.35, -1.3); scene.add(step);
  const stepSh = blobShadow(10.6, 3.4, 0.5); stepSh.position.set(0, 0.008, -1.1); scene.add(stepSh);
  const stepTrim = new THREE.Mesh(new THREE.BoxGeometry(9.46, 0.06, 2.06), gm); stepTrim.position.set(0, 0.72, -1.3); scene.add(stepTrim);
  // 뒤 트리 두 그루 (금빛 원뿔 + 전구)
  const twinkles = [];
  for (const sx of [-1, 1]) {
    const tree = new THREE.Group(); tree.position.set(sx * 5.6, 0, -2.4); scene.add(tree);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.32, 1.5, 24), new THREE.MeshStandardMaterial({ color: '#1f6a45', roughness: 0.6 })); c.position.y = 1.0 + i * 0.9; tree.add(c); }
    const tsh = blobShadow(3.4, 3.4, 0.6); tsh.position.set(sx * 5.6, 0.01, -2.4); scene.add(tsh);
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), gm); st.position.y = 3.95; tree.add(st); twinkles.push(st);
    for (let i = 0; i < 22; i++) { const h = rnd(0.4, 3.3), rr = (1.3 - (h - 0.25) * 0.33) * 0.95, a = rnd(0, Math.PI * 2); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: ['#fff3c0', '#ff6a5a', '#7fd0ff'][i % 3] })); b.position.set(Math.cos(a) * rr, h + 0.3, Math.sin(a) * rr); tree.add(b); twinkles.push(b); }
  }

  // ---- 상자 ----
  const boxes = [];
  const places = [];
  for (let i = 0; i < 5; i++) places.push(new THREE.Vector3((i - 2) * 1.75, 0.75, -1.3));          // 뒷줄 (단 위)
  for (let i = 0; i < 5; i++) places.push(new THREE.Vector3((i - 2) * 1.75, 0, 1.0));          // 앞줄
  shuffle(places.map((_, i) => i)).forEach(() => {});
  places.forEach((pos, i) => {
    const [col, rib] = COLORS[i % COLORS.length];
    const s = [1.15, 1.0, 1.25, 0.95, 1.1, 1.2, 0.98, 1.08, 1.15, 1.02][i];
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rnd(-0.25, 0.25); scene.add(g);
    const bodyM = new THREE.MeshStandardMaterial({ color: col, roughness: 0.42, metalness: 0.15, emissive: '#000000' });
    const ribM = new THREE.MeshStandardMaterial({ color: rib, roughness: 0.3, metalness: rib === '#f6d47a' ? 0.8 : 0.1 });
    const bh = s * 0.82;
    const body = new THREE.Mesh(new THREE.BoxGeometry(s, bh, s), bodyM); body.position.y = bh / 2; g.add(body);
    for (const rot of [0, Math.PI / 2]) { const band = new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, bh + 0.005, s + 0.01), ribM); band.rotation.y = rot; band.position.y = bh / 2; g.add(band); }
    // 뚜껑 (축 = 상자 윗면)
    const lid = new THREE.Group(); lid.position.y = bh; g.add(lid);
    const lh = s * 0.2;
    const lidBox = new THREE.Mesh(new THREE.BoxGeometry(s * 1.07, lh, s * 1.07), bodyM); lidBox.position.y = lh / 2 - 0.02; lid.add(lidBox);
    for (const rot of [0, Math.PI / 2]) { const band = new THREE.Mesh(new THREE.BoxGeometry(s * 0.17, lh + 0.01, s * 1.08), ribM); band.rotation.y = rot; band.position.y = lh / 2 - 0.02; lid.add(band); }
    // 리본 매듭
    const bow = new THREE.Group(); bow.position.y = lh; lid.add(bow);
    for (const sx of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(s * 0.17, s * 0.05, 10, 24), ribM); loop.position.set(sx * s * 0.17, s * 0.1, 0); loop.rotation.set(0, 0, sx * 0.5); loop.scale.z = 0.6; bow.add(loop); }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(s * 0.08, 14, 10), ribM); knot.position.y = s * 0.05; bow.add(knot);
    for (const sx of [-1, 1]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(s * 0.07, s * 0.02, s * 0.3), ribM); tail.position.set(sx * s * 0.08, 0.0, s * 0.14); tail.rotation.y = sx * 0.5; bow.add(tail); }
    const sh = blobShadow(s * 2.5, s * 2.0, 0.9); sh.position.set(pos.x - s * 0.12, pos.y + 0.012, pos.z + s * 0.12); scene.add(sh);
    boxes.push({ g, lid, bodyM, s, bh, sh, home: pos.clone(), rotY: g.rotation.y, open: false });
  });

  // 빛기둥 (상자에서 솟는 빛)
  const beamTex = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,230,150,.95)'); gr.addColorStop(0.6, 'rgba(255,220,130,.3)'); gr.addColorStop(1, 'rgba(255,220,130,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // 발밑 금빛 고리 (불빛이 머문 상자)
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 48), new THREE.MeshBasicMaterial({ color: '#ffd970', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2; scene.add(halo);

  // 번호 카드 "N조 M번"
  function cardTex(n) {
    const num = labelOf(n);
    return canvasTex(640, 400, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#13286b'); gr.addColorStop(1, '#071233');
      g.fillStyle = gr; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 36); g.fill();
      g.lineWidth = 12; g.strokeStyle = '#d9a93f'; g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(246,212,122,.6)'; g.beginPath(); g.roundRect(30, 30, w - 60, h - 60, 24); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = teamOf ? `${teamOf(n)}조 ${num}번` : `${num}번`;
      fitFont(g, txt, 170, w - 110);
      const tg = g.createLinearGradient(0, 110, 0, 290); tg.addColorStop(0, '#fff3c4'); tg.addColorStop(1, '#e0ae45');
      g.fillStyle = tg; g.shadowColor = 'rgba(255,210,110,.6)'; g.shadowBlur = 18;
      g.fillText(txt, w / 2, h / 2 + 8);
    });
  }

  // 반짝이 가루
  const sparkGeo = new THREE.OctahedronGeometry(0.05, 0);
  const sparkM = new THREE.MeshBasicMaterial({ color: '#fff0b0', toneMapped: false });
  const sparks = [];
  function burst(at, n = 60) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkM); m.position.copy(at); scene.add(m);
      const a = rnd(0, Math.PI * 2), sp = rnd(1, 3.5);
      sparks.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, rnd(3, 7), Math.sin(a) * sp), life: rnd(1.2, 2.2) });
    }
  }

  const shown = [];   // 이번에 나온 카드·빛기둥 (다음 뽑기 때 치움)
  let hot = -1, lightA = 0;
  function aim(i) {
    hot = i; const b = boxes[i];
    pickL.target.position.copy(b.g.position); pickL.position.set(b.g.position.x * 0.6, 9, b.g.position.z + 3);
    halo.position.set(b.g.position.x, b.g.position.y + 0.02, b.g.position.z); halo.scale.setScalar(b.s * 0.95);
    boxes.forEach((x, k) => x.bodyM.emissive.set(k === i ? '#4a3510' : '#000000'));
  }
  function unaim() { hot = -1; boxes.forEach((x) => x.bodyM.emissive.set('#000000')); }

  const view = {
    scene, camera,
    update(dt, time) {
      twinkles.forEach((t, i) => t.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(time * 3 + i * 1.7))));
      pickL.intensity += ((hot >= 0 ? 420 : 0) - pickL.intensity) * Math.min(1, dt * 12);
      halo.material.opacity += ((hot >= 0 ? 0.9 : 0) - halo.material.opacity) * Math.min(1, dt * 12);
      // 그림자: 상자가 뜨면 작고 옅게
      boxes.forEach((b) => { const h = Math.max(0, b.g.position.y - b.home.y); b.sh.scale.setScalar(Math.max(0.5, 1 - h * 0.45)); b.sh.material.opacity = Math.max(0.2, 0.9 - h * 0.6); });
      // 닫힌 상자는 살짝 숨쉬듯
      boxes.forEach((b, i) => { if (!b.busy && !b.open) b.g.position.y = b.home.y + Math.max(0, Math.sin(time * 1.6 + i)) * 0.015; });
      for (const s of shown) if (s.beam) { s.beam.material.opacity = 0.55 + Math.sin(time * 5) * 0.15; s.beam.rotation.y += dt * 0.6; }
      for (const s of shown) if (s.card && s.settled) s.card.position.y = s.cy + Math.sin(time * 1.8 + s.cy) * 0.05;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.v.y -= 6 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 6; s.life -= dt;
        if (s.life <= 0 || s.m.position.y < 0) { scene.remove(s.m); sparks.splice(i, 1); }
      }
      camera.position.x = camHome.p.x + Math.sin(time * 0.25) * 0.25;
      camera.lookAt(camHome.t);
    },
    async play(ns) {
      await reset();
      // 1) 상자들이 차례로 들썩 (섞는 느낌)
      snd.whoosh(0.8);
      await Promise.all(boxes.map((b, i) => wait(i * 0.06).then(() => hop(b, 0.45, 0.42))));
      await Promise.all(boxes.map((b, i) => wait(((i * 7) % 10) * 0.05).then(() => hop(b, 0.35, 0.3))));
      const used = new Set();
      for (let k = 0; k < ns.length; k++) {
        // 2) 불빛이 상자 사이를 돌다가 하나에 멈춤 (점점 느리게)
        const free = boxes.map((_, i) => i).filter((i) => !used.has(i));
        const target = free[Math.random() * free.length | 0]; used.add(target);
        const steps = 20 + (Math.random() * 6 | 0);
        let i = free[Math.random() * free.length | 0];
        const order = [];
        for (let s = 0; s < steps - 1; s++) { let j; do { j = free[Math.random() * free.length | 0]; } while (free.length > 1 && j === i); order.push(j); i = j; }
        if (order[order.length - 1] === target && free.length > 1) order.pop();
        order.push(target);
        for (let s = 0; s < order.length; s++) {
          aim(order[s]); snd.tick(0.22);
          const u = s / (order.length - 1);
          await wait(0.06 + 0.5 * u ** 3);
        }
        snd.chime();
        await wait(0.35);
        // 3) 들썩들썩 → 뚜껑 펑 → 빛 + 카드
        await openBox(boxes[target], ns[k], k, ns.length);
      }
      unaim();
      await wait(0.4);
    },
  };

  function hop(b, h, d) {
    const y0 = b.home.y;
    return anim(d, (u) => { b.g.position.y = y0 + Math.sin(u * Math.PI) * h; b.g.rotation.z = Math.sin(u * Math.PI * 2) * 0.08; }).then(() => { b.g.rotation.z = 0; snd.drop(); });
  }

  async function openBox(b, n, k, cnt) {
    b.busy = true;
    // 들썩들썩 (점점 세게)
    snd.drumroll(1.4);
    await anim(1.4, (u) => {
      const a = u * u;
      b.g.position.y = b.home.y + Math.abs(Math.sin(u * 40)) * 0.12 * a;
      b.g.rotation.z = Math.sin(u * 55) * 0.07 * a; b.g.rotation.x = Math.cos(u * 47) * 0.05 * a;
      b.lid.position.y = b.bh + Math.abs(Math.sin(u * 33)) * 0.08 * a;
    });
    b.g.rotation.x = 0; b.g.rotation.z = 0; b.g.position.y = b.home.y;
    // 뚜껑 펑
    snd.pop(); snd.whoosh(0.5);
    b.open = true;
    const side = b.home.x >= 0 ? 1 : -1;
    const lp0 = b.lid.position.clone();
    anim(1.1, (u) => {
      b.lid.position.set(lp0.x + side * 1.1 * u, lp0.y + Math.sin(u * Math.PI * 0.8) * 2.2 + u * -0.6, lp0.z + 0.6 * u);
      b.lid.rotation.set(-u * 1.6, 0, side * u * 2.4);
    }, ease.out);
    const top = b.g.position.clone(); top.y += b.bh + 0.1;
    burst(top, 70);
    // 빛기둥
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(b.s * 0.32, b.s * 0.42, 6, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.position.set(top.x, top.y + 3, top.z); scene.add(beam);
    const item = { beam, card: null };
    shown.push(item);
    anim(0.5, (u) => (beam.material.opacity = 0.7 * u));
    // 카드가 솟아올라 앞으로
    const card = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 1.4), new THREE.MeshBasicMaterial({ map: cardTex(n), transparent: true, toneMapped: false, side: THREE.DoubleSide }));
    card.position.copy(top); card.scale.setScalar(0.15); scene.add(card); item.card = card;
    const dir = camHome.p.clone().sub(camHome.t).normalize();
    const spot = camHome.t.clone().add(dir.multiplyScalar(3.4)); spot.y += 1.55;
    spot.x += cnt > 1 ? (k === 0 ? -1.35 : 1.35) : 0;
    const up = top.clone(); up.y += 2.6;
    const cv = new THREE.QuadraticBezierCurve3(top, up, spot);
    const look = new THREE.Object3D(); look.position.copy(spot); look.lookAt(camHome.p);
    const sc = cnt > 1 ? 1.05 : 1.35;
    snd.chime();
    await anim(1.3, (u) => {
      card.position.copy(cv.getPoint(u)); card.scale.setScalar(0.15 + (sc - 0.15) * u);
      card.quaternion.copy(look.quaternion); card.rotateY((1 - u) * Math.PI * 2);
    }, ease.out);
    card.quaternion.copy(look.quaternion);
    item.cy = card.position.y; item.settled = true;
    b.busy = false;
  }

  // 다음 뽑기 전에: 카드·빛기둥 치우고 뚜껑 닫기
  async function reset() {
    unaim();
    const olds = shown.splice(0);
    for (const s of olds) { if (s.card) { scene.remove(s.card); s.card.material.map.dispose(); s.card.material.dispose(); s.card.geometry.dispose(); } if (s.beam) { scene.remove(s.beam); s.beam.geometry.dispose(); s.beam.material.dispose(); } }
    const jobs = [];
    for (const b of boxes) if (b.open) {
      const p0 = b.lid.position.clone(), r0 = b.lid.rotation.clone();
      jobs.push(anim(0.5, (u) => { b.lid.position.lerpVectors(p0, new THREE.Vector3(0, b.bh, 0), u); b.lid.rotation.set(r0.x * (1 - u), r0.y * (1 - u), r0.z * (1 - u)); }, ease.io).then(() => { b.open = false; }));
    }
    if (jobs.length) { snd.whoosh(0.4); await Promise.all(jobs); await wait(0.2); }
  }
  return view;
}
