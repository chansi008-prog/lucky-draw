// 경품: 세워진 대형 행운의 바퀴 (금빛 테두리, 전구, 핀, 딸깍이)
import { THREE, baseScene, goldMat, canvasTex, plateTex, labelOf, fitFont, anim, wait, rnd, FONT, SERIF } from './stage.js?v=4';
import { snd } from './sound.js?v=4';

const RAD = 3.3;
const COLS = [['#0d1b4d', '#f6d47a'], ['#d9a93f', '#0d1b4d'], ['#1d3d9a', '#ffffff'], ['#f5efe0', '#0d1b4d']];

export async function wheelView({ pool = [] }) {
  let list = [...pool];
  const scene = baseScene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
  camera.position.set(0, 4.1, 15.4); camera.lookAt(0, 3.85, 0);

  scene.add(new THREE.HemisphereLight('#d6e0ff', '#1a1030', 0.8));
  const key = new THREE.SpotLight('#fff2d0', 320, 30, 0.5, 0.5); key.position.set(3, 9, 10); key.target.position.set(0, 4, 0); scene.add(key, key.target);
  const back = new THREE.PointLight('#5a7dff', 60, 20); back.position.set(0, 5, -4); scene.add(back);

  // 무대 바닥
  const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 64), new THREE.MeshStandardMaterial({ color: '#0b1640', metalness: 0.6, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const gm = goldMat(0.25);
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.3, 96), gm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring);

  const C = new THREE.Vector3(0, 4.0, 0);
  // 받침
  const navyM = new THREE.MeshStandardMaterial({ color: '#13286b', metalness: 0.4, roughness: 0.4 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 0.4, 48), navyM); base.position.y = 0.2; scene.add(base);
  const bRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 10, 64), gm); bRing.rotation.x = Math.PI / 2; bRing.position.y = 0.42; scene.add(bRing);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, C.y + 0.2, 0.4), gm);
    leg.position.set(s * 0.9, (C.y + 0.2) / 2 + 0.2, -0.55); leg.rotation.z = s * 0.2; scene.add(leg);
  }

  // 바퀴
  const wheel = new THREE.Group(); wheel.position.copy(C); scene.add(wheel);
  const faceMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(RAD, 128), faceMat); face.position.z = 0.16; wheel.add(face);
  const side = new THREE.Mesh(new THREE.CylinderGeometry(RAD + 0.05, RAD + 0.05, 0.3, 128, 1, true), gm); side.rotation.x = Math.PI / 2; wheel.add(side);
  const backD = new THREE.Mesh(new THREE.CircleGeometry(RAD + 0.05, 64), navyM); backD.position.z = -0.15; backD.rotation.y = Math.PI; wheel.add(backD);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RAD + 0.12, 0.16, 16, 128), gm); wheel.add(rim);
  // 전구 (테두리)
  const NB = 40, bulbGeo = new THREE.SphereGeometry(0.085, 12, 10);
  const bulbs = [];
  for (let i = 0; i < NB; i++) {
    const a = i / NB * Math.PI * 2;
    const b = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#fff3c0' }));
    b.position.set(Math.cos(a) * (RAD + 0.12), Math.sin(a) * (RAD + 0.12), 0.17); wheel.add(b); bulbs.push(b);
  }
  // 가운데 장식
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 64), gm); hub.rotation.x = Math.PI / 2; hub.position.z = 0.25; wheel.add(hub);
  const crest = new THREE.Mesh(new THREE.CircleGeometry(0.82, 64), new THREE.MeshBasicMaterial({ map: crestTex(), toneMapped: false })); crest.position.z = 0.38; scene.add(crest); crest.position.add(C);

  // 핀
  const pins = new THREE.Group(); wheel.add(pins);
  const pinGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8);
  // 딸깍이 (위쪽 화살표)
  const flap = new THREE.Group(); flap.position.set(0, C.y + RAD + 0.42, 0.42); scene.add(flap);
  const tri = new THREE.Shape(); tri.moveTo(-0.32, 0.3); tri.lineTo(0.32, 0.3); tri.lineTo(0, -0.42); tri.closePath();
  const fl = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#d42a2a', metalness: 0.3, roughness: 0.3 }));
  fl.position.z = -0.06; flap.add(fl);
  const flapCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), gm); flapCap.position.y = 0.3; flap.add(flapCap);

  let step = 1, rot = 0;
  function draw() {
    const N = Math.max(1, list.length); step = Math.PI * 2 / N;
    faceMat.map?.dispose();
    faceMat.map = canvasTex(2048, 2048, (g, w) => {
      const c = w / 2, R = w / 2;
      for (let i = 0; i < N; i++) {
        const a0 = -Math.PI / 2 + i * step - step / 2, a1 = a0 + step; // 화면 기준 시계방향
        const [bg, fg] = COLS[N % 4 === 1 && i === N - 1 ? 2 : i % 4];
        g.fillStyle = bg; g.beginPath(); g.moveTo(c, c); g.arc(c, c, R, a0, a1); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(217,169,63,.9)'; g.lineWidth = 4; g.stroke();
        g.save(); g.translate(c, c); g.rotate(a0 + step / 2);
        const fs = Math.min(110, Math.max(36, step * R * 0.62));
        const t = list[i] != null ? labelOf(list[i]) : '';
        g.fillStyle = fg; fitFont(g, t, fs, R * 0.56); g.textAlign = 'right'; g.textBaseline = 'middle';
        g.fillText(t, R * 0.93, 4);
        g.restore();
      }
      g.fillStyle = '#d9a93f'; g.beginPath(); g.arc(c, c, R * 0.33, 0, Math.PI * 2); g.fill();
    });
    faceMat.needsUpdate = true;
    pins.clear();
    for (let i = 0; i < N; i++) {
      const a = Math.PI / 2 + i * step + step / 2; // 경계 (월드: 시계방향 = 각도 감소)
      const p = new THREE.Mesh(pinGeo, gm); p.rotation.x = Math.PI / 2;
      const aw = Math.PI / 2 - (i * step - step / 2);
      p.position.set(Math.cos(aw) * (RAD - 0.12), Math.sin(aw) * (RAD - 0.12), 0.3); pins.add(p);
    }
  }
  draw();
  // i번째 칸의 가운데가 위로 오는 회전값: i * step
  wheel.rotation.z = rot = rnd(0, Math.PI * 2);

  let flapKick = 0, spinning = false, lastIdx = 0, blink = 0, pending = null;
  const view = {
    scene, camera,
    update(dt, time) {
      blink += dt;
      const fast = spinning ? 9 : 2.5;
      bulbs.forEach((b, i) => b.material.color.set(((i + Math.floor(time * fast)) % 3 === 0) ? '#ffffff' : '#c99a2e'));
      flapKick *= Math.exp(-dt * 14);
      flap.rotation.z = -flapKick * 0.6 * Math.sign(view.dir || 1);
      // 핀이 지날 때 딸깍
      const idx = Math.floor((wheel.rotation.z + step / 2) / step);
      if (idx !== lastIdx) { lastIdx = idx; if (spinning) { flapKick = 1; snd.tick(0.22); } }
      if (!spinning && pending == null) wheel.rotation.z += dt * 0.08;
      camera.position.x = Math.sin(time * 0.2) * 0.3; camera.lookAt(0, 3.85, 0);
    },
    topNumber() { const N = list.length; const i = ((Math.round(wheel.rotation.z / step) % N) + N) % N; return list[i]; },
    async play(ns) {
      const n = Array.isArray(ns) ? ns[0] : ns;
      if (pending != null) { list = list.filter((x) => x !== pending); pending = null; draw(); }
      const i = list.indexOf(n); if (i < 0) return;
      spinning = true; view.dir = 1;
      const r0 = wheel.rotation.z;
      const target = i * step + rnd(-0.32, 0.32) * step;
      let delta = ((target - r0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      delta += Math.PI * 2 * 6;
      snd.whoosh(0.6);
      const T = 9.5;
      await anim(T, (u) => { wheel.rotation.z = r0 + delta * u; }, (t) => 1 - Math.pow(1 - t, 3.4));
      spinning = false;
      // 당첨 칸 반짝
      snd.chime();
      pending = n;
      await wait(0.4);
    },
  };
  return view;
}

function crestTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#1d3d9a'); gr.addColorStop(1, '#0b1a4a');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f6d47a'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 14, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f6d47a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 30px ${SERIF}`; g.fillText('✦', w / 2, h / 2 - 150);
    g.font = `900 104px ${SERIF}`; g.fillText('LUCKY', w / 2, h / 2 - 50);
    g.font = `italic 700 104px ${SERIF}`; g.fillText('DRAW', w / 2, h / 2 + 60);
    g.font = `700 30px ${SERIF}`; g.fillText('✦', w / 2, h / 2 + 150);
  });
}
