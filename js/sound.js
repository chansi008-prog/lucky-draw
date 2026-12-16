// 효과음·음악: 모두 WebAudio로 직접 합성 (파일 없음)
let ctx = null, master = null, noiseBuf = null;
export let soundOn = localStorage.getItem('ld-sound') !== '0';
// 소리 켜기를 누르면 오디오를 새로 만듦 → 소리가 안 날 때 '소리 끔 → 소리 켬'으로 되살릴 수 있음
export function setSound(on) {
  soundOn = on; localStorage.setItem('ld-sound', on ? '1' : '0');
  if (on && ctx) { try { ctx.close(); } catch (e) {} ctx = null; unlock(); snd.chime(); }
  else if (master) master.gain.value = on ? 0.55 : 0;
}

// 아이폰·아이패드: 무음 스위치를 켜 둬도 소리가 나도록 (iOS 17+ 사파리)
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
// 점검용: 지금 오디오 상태
export const audioInfo = () => ({ state: ctx ? ctx.state : '없음', rate: ctx ? ctx.sampleRate : 0, time: ctx ? +ctx.currentTime.toFixed(2) : 0, session: navigator.audioSession ? navigator.audioSession.type : '없음', soundOn });
function makeCtx() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = soundOn ? 0.55 : 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = null; primed = false;
}
function ac() {
  if (!ctx || ctx.state === 'closed') makeCtx();
  // 사파리는 'interrupted' 상태도 있음 → running이 아니면 깨움
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
// 사파리: 클릭·키 입력 순간에 소리를 깨워야 함 → 아무 입력에나 깨우고, 처음 한 번은 무음 재생
// 다른 기기·앱을 쓰다 돌아오면(화면 잠금, 전화, 다른 소리) 오디오가 멈춘 채 깨어나지 않을 때가 있음
// → 깨워도 0.4초 안에 안 살아나면 오디오를 새로 만듦
let primed = false, fixT = 0;
export function unlock() {
  const c = ac();
  if (!primed) { primed = true; const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); }
  if (c.state !== 'running' && !fixT) fixT = setTimeout(() => {
    fixT = 0;
    if (ctx === c && c.state !== 'running') { try { c.close(); } catch (e) {} ctx = null; }
  }, 400);
}
for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(ev, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });

function tone(f, t0, dur, { type = 'sine', vol = 0.3, f2 = null, a = 0.005, out = master } = {}) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(t0, dur, { vol = 0.3, type = 'bandpass', f = 1200, q = 1, f2 = null, a = 0.01, out = master } = {}) {
  const c = ac();
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
const now = () => ac().currentTime;

// 트럼펫 비슷한 금관 소리: 톱니파 3개 + 필터 열림 + 떨림
function brass(f, t0, dur, vol = 0.08) {
  const c = ac(), g = c.createGain(), fl = c.createBiquadFilter();
  fl.type = 'lowpass'; fl.Q.value = 2;
  fl.frequency.setValueAtTime(f * 1.5, t0); fl.frequency.exponentialRampToValueAtTime(f * 7, t0 + 0.06); fl.frequency.exponentialRampToValueAtTime(f * 3.5, t0 + Math.min(dur, 0.4));
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  g.gain.setValueAtTime(vol * 0.8, t0 + Math.max(0.05, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.12);
  fl.connect(g); g.connect(master);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(dur > 0.5 ? f * 0.012 : 0, t0 + 0.35);
  lfo.connect(lg); lfo.start(t0); lfo.stop(t0 + dur + 0.2);
  for (const d of [-6, 0, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; lg.connect(o.frequency); o.connect(fl); o.start(t0); o.stop(t0 + dur + 0.2); }
}
function snare(t0, vol = 0.3) { noise(t0, 0.14, { f: 2200, q: 0.7, vol }); tone(190, t0, 0.08, { type: 'triangle', vol: vol * 0.6, f2: 120 }); }
function timp(t0, f = 65, vol = 0.45) { tone(f, t0, 1.0, { vol, f2: f * 0.92 }); tone(f * 1.5, t0, 0.6, { vol: vol * 0.3 }); noise(t0, 0.06, { type: 'lowpass', f: 400, vol: vol * 0.5 }); }
function clap(t0, vol = 0.12) { for (let k = 0; k < 3; k++) noise(t0 + k * 0.008, 0.05, { f: 1400 + Math.random() * 900, q: 1.4, vol }); }

export const snd = {
  tick(v = 0.18) { const t = now(); tone(2400, t, 0.03, { type: 'square', vol: v * 0.5 }); tone(1200, t, 0.04, { vol: v }); },
  pop() { const t = now(); tone(500, t, 0.12, { f2: 1100, vol: 0.35, type: 'triangle' }); noise(t, 0.06, { f: 3000, vol: 0.15 }); },
  clack() { const t = now(); tone(900 + Math.random() * 500, t, 0.05, { type: 'triangle', vol: 0.06 }); },
  whoosh(d = 0.5) { const t = now(); noise(t, d, { f: 400, f2: 2800, q: 2, vol: 0.25, a: d * 0.6 }); },
  drop() { const t = now(); tone(700, t, 0.08, { f2: 350, type: 'triangle', vol: 0.25 }); tone(1500, t + 0.05, 0.05, { vol: 0.08 }); },
  splash() { const t = now(); noise(t, 0.7, { type: 'lowpass', f: 3500, f2: 500, vol: 0.5 }); noise(t + 0.05, 0.4, { f: 6000, q: 0.7, vol: 0.2 }); },
  plop() { const t = now(); tone(900, t, 0.12, { f2: 300, vol: 0.25 }); noise(t, 0.15, { f: 1500, vol: 0.1 }); },
  reel(d = 1) { const t = now(); for (let i = 0; i < d * 18; i++) tone(1800, t + i / 18, 0.02, { type: 'square', vol: 0.05 }); },
  motor(d = 1, f = 90) { const t = now(); tone(f, t, d, { type: 'sawtooth', vol: 0.05, a: 0.05 }); tone(f * 2.01, t, d, { type: 'square', vol: 0.02, a: 0.05 }); },
  clank() { const t = now(); tone(320, t, 0.25, { type: 'square', vol: 0.08 }); tone(470, t, 0.2, { type: 'triangle', vol: 0.12 }); noise(t, 0.08, { f: 2500, vol: 0.2 }); },
  // 출발 신호: 낮고 둥근 소리 (빨간불 G3, 초록불 한 옥타브 위)
  beep(hi = false) { const t = now(), f = hi ? 392 : 196, d = hi ? 0.7 : 0.32; tone(f, t, d, { vol: 0.32, a: 0.01 }); tone(f * 2, t, d * 0.8, { type: 'triangle', vol: 0.07, a: 0.01 }); },
  chime() { const t = now(); [1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.07, 0.6, { vol: 0.12, type: 'triangle' })); },
  // 북 치는 소리 (d초 동안 점점 빠르게) — 멈춤 함수 반환
  drumroll(d = 3) {
    const t = now(); let k = 0;
    for (let x = 0; x < d; k++) { const gap = 0.09 - 0.05 * (x / d); noise(t + x, 0.08, { f: 900, q: 0.6, vol: 0.12 + 0.18 * (x / d) }); x += gap; }
  },
  // 당첨 팡파르
  fanfare() {   // 발표 순서 확정: 하프가 올라가고 현악·글로켄슈필 화음 (짧게)
    const c = ac(), t = c.currentTime + 0.03, room = hall(c, master, 0.45);
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(mf(m), t + i * 0.05, 0.8, { type: 'triangle', vol: 0.07, a: 0.003, out: room }));
    const T = t + 0.4;
    [48, 60, 64, 67, 72].forEach((m) => strV(mf(m), T, 1.4, 0.02, 0.06, room));
    [[96, 0.05], [100, 0.2], [103, 0.38]].forEach(([m, x]) => tone(mf(m), T + x, 1.1, { vol: 0.06, a: 0.002, out: room }));
    timp(T, 65.4, 0.3);
  },
  // 경품 당첨: 세련된 오케스트라 '공개' 소리 — 심벌이 차오르며 하프가 위로 쓸어 올라가고,
  // 홀 울림 속에서 현악·호른 화음이 활짝 열린 뒤 글로켄슈필이 반짝, 그리고 부드러운 박수
  celebrate() {
    const c = ac(), t = c.currentTime + 0.03, room = hall(c, master, 0.5);
    const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2300; warm.Q.value = 0.5; warm.connect(room);
    const T = t + 0.9;   // 화음이 열리는 순간
    // 1) 서스펜디드 심벌이 차오름 + 팀파니 롤 (작게 → 크게)
    noise(t, 1.05, { type: 'highpass', f: 6500, vol: 0.09, a: 0.95, out: room });
    for (let k = 0; k < 15; k++) tone(65.4, t + k * 0.058, 0.14, { vol: 0.03 + k * 0.012, f2: 63, out: room });
    // 2) 하프 글리산도 (C장조, 아래에서 위로)
    [60, 64, 67, 72, 76, 79, 84, 88, 91, 96].forEach((m, i) => { const f = mf(m), x = t + 0.36 + i * 0.05; tone(f, x, 0.9, { type: 'triangle', vol: 0.07, a: 0.003, out: room }); tone(f * 2, x, 0.4, { vol: 0.02, a: 0.003, out: room }); });
    // 3) 화음: 현악(따뜻하게 거른 소리) + 호른 + 낮은 팀파니
    [48, 55, 60, 64, 67, 72, 76].forEach((m, i) => strV(mf(m), T, 2.1, i < 2 ? 0.028 : 0.02, 0.09, warm));
    [55, 60, 64].forEach((m) => hornV(mf(m), T, 1.9, 0.045, room, 2.2));
    timp(T, 65.4, 0.42); noise(T, 2.4, { type: 'highpass', f: 7000, vol: 0.07, a: 0.01, out: room });
    // 4) 글로켄슈필이 반짝 (G·C·E·G)
    [[91, 0.12], [96, 0.3], [100, 0.48], [103, 0.7]].forEach(([m, x]) => { const f = mf(m); tone(f, T + x, 1.3, { vol: 0.07, a: 0.002, out: room }); tone(f * 2.76, T + x, 0.25, { vol: 0.012, a: 0.002, out: room }); });
    // 5) 부드러운 박수·환호 (조금 뒤, 예전보다 작게)
    const t4 = T + 0.7;
    for (let k = 0; k < 55; k++) clap(t4 + Math.random() * 3 * (1 - Math.random() * 0.3), 0.035 + Math.random() * 0.05);
    noise(t4, 3.2, { f: 1100, q: 0.5, vol: 0.09, a: 0.6 }); noise(t4, 3, { f: 2500, q: 0.8, vol: 0.045, a: 0.7 });
  },
  cheer(d = 2.5) { const t = now(); noise(t, d, { f: 1100, q: 0.5, vol: 0.22, a: 0.3 }); noise(t, d, { f: 2400, q: 0.8, vol: 0.12, a: 0.4 }); },
};

/* ---------- 레이스 엔진 소리 (계속 나는 소리) ---------- */
export function engine() {
  const c = ac(); const g = c.createGain(); g.gain.value = 0.0001; g.connect(master);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
  const os = [0, 1, 2].map((i) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 50 + i * 3; o.connect(lp); o.start(); return o; });
  return {
    set(v) { const t = c.currentTime; os.forEach((o, i) => o.frequency.setTargetAtTime(45 + v * 140 + i * 4, t, 0.1)); g.gain.setTargetAtTime(0.05 + v * 0.05, t, 0.1); },
    stop() { const t = c.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.3); setTimeout(() => os.forEach((o) => o.stop()), 1500); },
  };
}

/* ---------- 레이스 악기 (현악·호른·북·기타) ---------- */
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
function strV(f, t0, dur, vol, att = 0.012, out = master) {
  const c = ac(), g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att);
  g.gain.setValueAtTime(vol, t0 + Math.max(att, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.08); g.connect(out);
  for (const d of [-12, -4, 5, 13]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(t0); o.stop(t0 + dur + 0.12); }
}
function hornV(f, t0, dur, vol, out = master, bright = 3.2) {
  const c = ac(), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 0.9;
  fl.frequency.setValueAtTime(f * 1.2, t0); fl.frequency.linearRampToValueAtTime(f * bright, t0 + 0.08);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.04);
  g.gain.setValueAtTime(vol * 0.85, t0 + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.12);
  fl.connect(g); g.connect(out);
  for (const d of [-7, 0, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(fl); o.start(t0); o.stop(t0 + dur + 0.2); }
}
function taikoV(t, vol, f = 68, out = master) {
  tone(f, t, 0.9, { f2: f * 0.62, vol, out }); tone(f * 1.52, t, 0.25, { type: 'triangle', vol: vol * 0.3, f2: f, out });
  noise(t, 0.12, { type: 'lowpass', f: 900, vol: vol * 0.55, out });
}
function hall(c, out, wetV = 0.28) {
  const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
  const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = wetV;
  const dry = c.createGain(); dry.connect(out); dry.connect(rev); rev.connect(wet); wet.connect(out); return dry;
}

/* ---------- 출발 신호 (빨간불 i=0~4, 초록불 i=5) ---------- */
export function signal(style = 'game', i = 0) {
  const c = ac(), t = c.currentTime + 0.01, go = i >= 5;
  if (style === 'game') {            // 게임식: 중간 높이 맑은 '뽁'
    const f = go ? 1046.5 : 523.25, d = go ? 0.75 : 0.2;
    tone(f, t, d, { vol: 0.55, a: 0.004 }); tone(f * 2, t, d * 0.5, { vol: 0.1, a: 0.004 }); tone(f / 2, t, d * 0.6, { type: 'triangle', vol: 0.16, a: 0.004 });
  } else if (style === 'engine') {   // 엔진 부릉: 불마다 점점 세게, 초록불에 굉음
    const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = go ? 1400 : 700 + i * 80; lp.connect(g); g.connect(master);
    const peak = go ? 0.2 : 0.09 + i * 0.02, d = go ? 1.6 : 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.05); g.gain.setValueAtTime(peak, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    for (const [k, ty] of [[1, 'sawtooth'], [1.01, 'sawtooth'], [2, 'square']]) {
      const o = c.createOscillator(); o.type = ty; const f0 = 48 * k, f1 = (go ? 190 : 95 + i * 10) * k;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + (go ? 0.7 : 0.22)); if (!go) o.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + d);
      o.connect(lp); o.start(t); o.stop(t + d + 0.05);
    }
    if (go) { noise(t, 0.6, { f: 2600, q: 6, vol: 0.12 }); noise(t, 1.2, { type: 'lowpass', f: 600, f2: 2500, vol: 0.2, a: 0.3 }); }
  } else {                           // 북 + 긴장: 불마다 북이 한 음씩 올라가고, 초록불에 오케스트라 '쾅'
    if (!go) { taikoV(t, 0.55 + i * 0.07, 58 + i * 5); strV(mf(38 + [0, 1, 3, 5, 6][i]), t, 0.55, 0.045, 0.02); strV(mf(50 + [0, 1, 3, 5, 6][i]), t, 0.5, 0.03, 0.02); }
    else {
      taikoV(t, 1, 55); taikoV(t + 0.02, 0.6, 82); noise(t, 2, { type: 'highpass', f: 4500, vol: 0.16 });
      [50, 57, 62, 66, 69, 74].forEach((m) => hornV(mf(m), t, 1.3, 0.05)); strV(mf(38), t, 1.4, 0.07, 0.01);
    }
  }
}

/* ---------- 레이스 음악 (180 BPM 반복) ---------- */
// style 'chase' = 영화 추격전 (현악 16분 몰아치기 + 북 + 금관, 4마디마다 반음씩 올라가며 긴장 상승)
// 록 계열: 'rock' 기본, 'punk' 펑크, 'gallop' 말발굽 질주, 'anthem' 리드 기타 멜로디, 'riff' 한 줄 리프
export function raceMusic(bpm = 180, style = 'chase') {
  const c = ac(), bus = c.createGain(); bus.gain.value = 1; bus.connect(master);
  const dry = hall(c, bus, style === 'chase' ? 0.26 : 0.12);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.6; lp.connect(dry);
  const s16 = 60 / bpm / 4;
  const snare = (t, v = 0.3) => { noise(t, 0.16, { f: 1900, q: 0.6, vol: v, out: dry }); tone(185, t, 0.1, { type: 'triangle', vol: v * 0.7, f2: 140, out: dry }); };
  const kick = (t, v = 0.8) => { tone(130, t, 0.22, { f2: 45, vol: v, out: dry }); noise(t, 0.015, { f: 2500, vol: 0.1, out: dry }); };
  const hat = (t, v) => noise(t, 0.04, { type: 'highpass', f: 7500, vol: v, out: dry });
  const crash = (t) => noise(t, 1.6, { type: 'highpass', f: 4500, vol: 0.13, out: dry });
  const riser = (t, d) => { noise(t, d, { type: 'bandpass', f: 500, f2: 5000, q: 1.2, vol: 0.12, a: d * 0.95, out: dry }); };
  let play;
  if (style !== 'chase') {
    // 기타: 합쳐서 찌그러뜨림 (반주용) + 리드 기타용 따로
    const amp = (drive, cut, vol) => { const gin = c.createGain(), sh = c.createWaveShaper(), cab = c.createBiquadFilter(), gout = c.createGain();
      const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * drive); }
      sh.curve = cv; sh.oversample = '2x'; cab.type = 'lowpass'; cab.frequency.value = cut; gout.gain.value = vol;
      gin.connect(sh); sh.connect(cab); cab.connect(gout); gout.connect(dry); return gin; };
    const gin = amp(9, 3400, 0.07), lin = amp(14, 4200, 0.05);
    // 파워코드 (근음+5도+옥타브), mute = 손바닥으로 눌러 '척척', single = 한 음
    const pc = (m, t, d, mute, single = false) => { const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mute ? 700 : 5000; f.connect(g); g.connect(gin);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.004); g.gain.setValueAtTime(0.5, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      for (const [k, dt] of single ? [[0, -5], [0, 5]] : [[0, -6], [7, 4], [12, 0]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mf(m + k); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + d + 0.02); } };
    // 리드 기타: 길게 끌면 떨림
    const lead = (m, t, d) => { const g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = o2.frequency.value = mf(m); o2.detune.value = 7;
      lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > 0.3 ? mf(m) * 0.018 : 0, t + Math.min(d, 0.4)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.01); g.gain.setValueAtTime(0.4, t + d * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
      o.connect(g); o2.connect(g); g.connect(lin); [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + d + 0.1); }); };
    const bass = (m, t, d, v = 0.09) => tone(mf(m - 12), t, d, { type: 'sawtooth', vol: v, out: lp });
    if (style === 'rock') {          // Ⓑ 기본 록: 척척 8분 + 마디 끝 코드
      const ROOT = [40, 40, 36, 38, 40, 40, 43, 45];
      play = (i, t) => {
        const bar = Math.floor(i / 16) % 8, k = i % 16, r = ROOT[bar];
        if (k === 0 || k === 8 || k === 10) kick(t); if (k === 4 || k === 12) snare(t, 0.34);
        if (bar === 7 && k >= 12) snare(t, 0.2 + (k - 12) * 0.06);
        if (k % 2 === 0) hat(t, 0.05); if (i % 64 === 0) crash(t);
        if (k % 2 === 0) { const open = k === 0 || k === 12 || k === 14; pc(r + (k >= 12 ? (k === 12 ? 3 : 5) : 0), t, open ? s16 * 1.8 : s16 * 0.9, !open); bass(r, t, s16 * 1.7); }
      };
    } else if (style === 'punk') {   // Ⓒ 펑크: 코드 계속 꽉 채워 치기, 쿵딱 빠르게
      const ROOT = [40, 40, 36, 36, 43, 43, 38, 38];
      play = (i, t) => {
        const bar = Math.floor(i / 16) % 8, k = i % 16, r = ROOT[bar];
        if (k % 4 === 0) kick(t, 0.7); if (k % 8 === 4) snare(t, 0.36); if (k % 2 === 0) hat(t, 0.07);
        if (bar % 2 === 1 && k >= 12) snare(t, 0.22 + (k - 12) * 0.04);
        if (i % 32 === 0) crash(t);
        if (k % 2 === 0) { pc(r, t, s16 * 1.85, false); bass(r, t, s16 * 1.7, 0.1); }
      };
    } else if (style === 'gallop') { // Ⓓ 말발굽 질주: 따다닥 따다닥 + 투베이스
      const ROOT = [40, 40, 43, 40, 36, 36, 38, 38];
      play = (i, t) => {
        const bar = Math.floor(i / 16) % 8, k = i % 16, r = ROOT[bar], g = k % 4 !== 1;
        if (g) kick(t, 0.6); if (k === 4 || k === 12) snare(t, 0.36); if (k % 2 === 0) hat(t, 0.045);
        if (i % 32 === 0) crash(t);
        if (bar === 7 && k >= 8) snare(t, 0.16 + (k - 8) * 0.03);
        if (k === 0) { pc(r, t, s16 * 1.8, false); bass(r, t, s16 * 1.7); }
        else if (g) { pc(r, t, s16 * 0.8, true); bass(r, t, s16 * 0.8); }
      };
    } else if (style === 'anthem') { // Ⓔ 록 + 리드 기타 멜로디
      const ROOT = [40, 36, 43, 38];
      const MEL = [[[0, 71, 4], [4, 74, 4], [8, 76, 6], [14, 74, 2]], [[0, 72, 4], [4, 71, 4], [8, 67, 8]],
        [[0, 67, 2], [2, 71, 2], [4, 74, 4], [8, 79, 6], [14, 78, 2]], [[0, 76, 8], [8, 74, 4], [12, 78, 4]]];
      play = (i, t) => {
        const bar = Math.floor(i / 16) % 4, k = i % 16, r = ROOT[bar];
        if (k === 0 || k === 8 || k === 10) kick(t); if (k === 4 || k === 12) snare(t, 0.34); if (k % 2 === 0) hat(t, 0.05);
        if (i % 64 === 0) crash(t);
        if (k % 2 === 0) { pc(r, t, k === 0 ? s16 * 1.8 : s16 * 0.9, k !== 0); bass(r, t, s16 * 1.7); }
        if (i >= 32) for (const [sl, m, l] of MEL[bar]) if (sl === k) lead(m, t, l * s16 * 0.95);
      };
    } else {                         // Ⓕ 리프: 기타·베이스가 같이 치는 한 줄 리프
      const RIFF = [[40, 40, 43, 40, 45, 40, 46, 45], [40, 40, 43, 40, 47, 45, 43, 45]];
      play = (i, t) => {
        const bar = Math.floor(i / 16) % 4, k = i % 16;
        if (k === 0 || k === 8 || k === 10) kick(t); if (k === 4 || k === 12) snare(t, 0.34); if (k % 2 === 0) hat(t, 0.055);
        if (i % 64 === 0) crash(t);
        if (bar < 3) { if (k % 2 === 0) { const m = RIFF[bar === 1 ? 1 : 0][k / 2]; pc(m + 12, t, s16 * 1.6, false, true); bass(m + 12, t, s16 * 1.6); } }
        else { if (k === 0 || k === 4 || k === 8) { const m = { 0: 43, 4: 45, 8: 40 }[k]; pc(m, t, s16 * (k === 8 ? 7.5 : 3.6), false); bass(m, t, s16 * 3.5); }
          if (k >= 12) snare(t, 0.2 + (k - 12) * 0.05); }
      };
    }
  } else {
    const ROOT = [40, 40, 36, 38];                     // E E C D (4마디), 반복마다 반음씩 올라감
    play = (i, t) => {
      const bar = Math.floor(i / 16) % 4, k = i % 16, up = Math.min(5, Math.floor(i / 64)), r = ROOT[bar] + up;
      // 북·스네어: 3-3-2 엇박 강세
      if (k === 0) taikoV(t, 0.85, 60, dry); if (k === 6) taikoV(t, 0.55, 74, dry); if (k === 3 || k === 11) taikoV(t, 0.35, 96, dry);
      if (k === 4 || k === 12) snare(t, 0.22); if (k === 14) taikoV(t, 0.45, 84, dry);
      if (bar === 3 && k >= 8) snare(t, 0.12 + (k - 8) * 0.03);
      if (k % 2 === 0) tone(2600, t, 0.025, { type: 'triangle', vol: 0.035, out: dry });   // 째깍째깍 (시계)
      if (i % 64 === 0) crash(t);
      if (bar === 3 && k === 0) riser(t, s16 * 16);
      // 현악 16분 몰아치기 (3-3-2 강세)
      const acc = k === 0 || k === 3 || k === 6 || k === 8 || k === 11 || k === 14;
      strV(mf(r + 12 + (k === 14 ? 3 : k === 15 ? 2 : 0)), t, s16 * 0.85, acc ? 0.05 : 0.026, 0.006, lp);
      if (acc) strV(mf(r), t, s16 * 0.9, 0.05, 0.006, lp);
      // 금관: 마디 첫 박에 짧게 '빰', 2마디마다 길게 올라가는 선율
      if (k === 0) [0, 7, 12].forEach((d) => hornV(mf(r + 12 + d), t, s16 * 2.5, 0.04, dry, 4));
      if (k === 8 && bar % 2 === 1) { const m = r + 24 + (bar === 3 ? 5 : 3); hornV(mf(m), t, s16 * 7, 0.05, dry); hornV(mf(m - 12), t, s16 * 7, 0.035, dry); }
    };
  }
  let step = 0, next = c.currentTime + 0.05, on = true;
  const sched = () => { if (!on) return; while (next < c.currentTime + 0.35) { play(step, next); step++; next += s16; } };
  sched(); const iv = setInterval(sched, 40);
  return {
    set(v) { lp.frequency.setTargetAtTime(1200 + v * 1800, c.currentTime, 0.3); },
    stop() { on = false; clearInterval(iv); const t = c.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0.0001, t + 0.05, 0.15); setTimeout(() => bus.disconnect(), 1500); },
  };
}

/* ---------- 스피치 배경 음악 (모두 저작권 끝난 클래식, 피아노 소리로 잔잔하게 반복) ----------
   'bach'  바흐 평균율 전주곡 C장조 BWV 846
   'canon' 파헬벨 캐논 D장조 (피아노 + 현악 은은하게)
   'gymno' 사티 짐노페디 1번 */
const NOTE = (n) => { const m = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0); return 12 * (+n.slice(-1) + 1) + m; };
const notes = (s) => s.split(' ').map(NOTE);
export function speechMusic(style = 'bach') {
  const c = ac(), bus = c.createGain(); bus.connect(master);
  const t0 = c.currentTime; bus.gain.setValueAtTime(0.0001, t0); bus.gain.exponentialRampToValueAtTime(0.75, t0 + 3);
  const dry = hall(c, bus, 0.38);
  // 피아노 비슷한 소리: 배음 여러 개, 높은 배음일수록 빨리 사라짐
  const piano = (m, t, vol, len = 3.2) => {
    const f = mf(m), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5000, f * 6); lp.connect(g); g.connect(dry);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    [[1, 1, len], [2, 0.35, 1.4], [3, 0.12, 0.8], [4, 0.06, 0.5]].forEach(([h, a, d]) => {
      const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * h * (1 + (h - 1) * 0.0008); o.detune.value = (Math.random() - 0.5) * 3;
      og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.05);
    });
  };
  // 현악 배경 (천천히 부풀었다 사라짐)
  const padLP = c.createBiquadFilter(); padLP.type = 'lowpass'; padLP.frequency.value = 900; padLP.connect(dry);
  const pad = (m, t, d, vol) => strV(mf(m), t, d, vol, d * 0.35, padLP);

  let ev = [], loopLen = 0;   // [시간(초), 소리 함수]
  if (style === 'canon') {
    const b = 60 / 58;      // 한 박
    const BASS = notes('D3 A2 B2 F#2 G2 D2 G2 A2');
    const CH = ['D4 F#4 A4', 'C#4 E4 A4', 'D4 F#4 B4', 'C#4 F#4 A4', 'D4 G4 B4', 'D4 F#4 A4', 'D4 G4 B4', 'C#4 E4 A4'].map(notes);
    const L1 = notes('F#5 E5 D5 C#5 B4 A4 B4 C#5'), L2 = notes('D5 C#5 B4 A4 G4 F#4 G4 E4');
    for (let v = 0; v < 4; v++) for (let i = 0; i < 8; i++) {
      const t = (v * 8 + i) * 2 * b;
      ev.push([t, (T) => piano(BASS[i], T, 0.12, 4)]);
      ev.push([t, (T) => pad(BASS[i] + 12, T, 2 * b, 0.012)]);
      CH[i].forEach((m, k) => ev.push([t + (0.5 + k * 0.5) * b, (T) => piano(m, T, 0.045)]));
      if (v === 1 || v === 3) ev.push([t, (T) => piano(L1[i], T, 0.085, 3)]);
      if (v >= 2) ev.push([t, (T) => piano(L2[i], T, 0.07, 3)]);
    }
    loopLen = 32 * 2 * b + b;
  } else if (style === 'gymno') {
    const b = 60 / 70;      // 3/4박자, 느리게
    const ACC = [[NOTE('G2'), notes('B3 D4 F#4')], [NOTE('D2'), notes('A3 C#4 F#4')]];
    // 멜로디: [마디, 박, 음, 길이(박)]
    const MEL = [[4, 1, 'F#5', 1], [4, 2, 'A5', 1], [5, 0, 'G5', 1], [5, 1, 'F#5', 1], [5, 2, 'C#5', 1], [6, 0, 'B4', 1], [6, 1, 'C#5', 1], [6, 2, 'D5', 1],
      [7, 0, 'A4', 3], [8, 0, 'F#4', 12]];
    const BARS = 12;
    for (let r = 0; r < 2; r++) {
      const off = r * BARS * 3 * b;
      for (let bar = 0; bar < BARS; bar++) {
        const [bs, ch] = ACC[bar % 2], t = off + bar * 3 * b;
        ev.push([t, (T) => piano(bs, T, 0.11, 4)]);
        ev.push([t + b, (T) => ch.forEach((m) => piano(m, T, 0.04, 2.6))]);
      }
      MEL.forEach(([bar, bt, n, l]) => ev.push([off + (bar * 3 + bt) * b, (T) => piano(NOTE(n), T, 0.085, Math.min(6, l * b + 1.5))]));
    }
    loopLen = 2 * BARS * 3 * b;
  } else {
    const s16 = 60 / 64 / 4, PAT = [0, 1, 2, 3, 4, 2, 3, 4];
    const BARS = ['C4 E4 G4 C5 E5', 'C4 D4 A4 D5 F5', 'B3 D4 G4 D5 F5', 'C4 E4 G4 C5 E5', 'C4 E4 A4 E5 A5', 'C4 D4 F#4 A4 D5', 'B3 D4 G4 D5 G5',
      'B3 C4 E4 G4 C5', 'A3 C4 E4 G4 C5', 'D3 A3 D4 F#4 C5', 'G3 B3 D4 G4 B4', 'G3 Bb3 E4 G4 C#5', 'F3 A3 D4 A4 D5', 'F3 Ab3 D4 F4 B4',
      'E3 G3 C4 G4 C5', 'E3 F3 A3 C4 F4', 'D3 F3 A3 C4 F4', 'G2 D3 G3 B3 F4', 'C3 E3 G3 C4 E4'].map(notes);
    BARS.forEach((bar, bi) => { for (let k = 0; k < 16; k++) { const m = bar[PAT[k % 8]], v = (k % 8 === 0 ? 0.11 : 0.07) * (1 + 0.15 * Math.sin((bi * 16 + k) / 40)); ev.push([(bi * 16 + k) * s16, (T) => piano(m, T, v)]); } });
    loopLen = (BARS.length * 16 + 2) * s16;
  }
  ev.sort((x, y) => x[0] - y[0]);
  let i = 0, base = c.currentTime + 0.3, on = true;
  const sched = () => {
    if (!on) return;
    while (base + ev[i][0] < c.currentTime + 0.6) { ev[i][1](base + ev[i][0]); if (++i >= ev.length) { i = 0; base += loopLen; } }
  };
  sched(); const iv = setInterval(sched, 80);
  return { stop() { on = false; clearInterval(iv); const t = c.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t); bus.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); setTimeout(() => bus.disconnect(), 4500); } };
}

/* ---------- 긴장감 배경 (심장 박동) ---------- */
export function heartbeat() {
  let on = true, bpm = 80;
  const beat = () => {
    if (!on) return; const t = now();
    tone(60, t, 0.18, { f2: 40, vol: 0.5 }); tone(55, t + 0.2, 0.16, { f2: 38, vol: 0.35 });
    setTimeout(beat, 60000 / bpm);
  };
  beat();
  return { faster() { bpm = Math.min(150, bpm + 10); }, stop() { on = false; } };
}
