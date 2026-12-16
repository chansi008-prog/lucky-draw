// 큰 당첨 알림 + 꽃가루
const callEl = document.getElementById('call');
let hideT = 0;
export function call(top, main, sub = '', { ms = 0, small = false, win = false } = {}) {
  clearTimeout(hideT);
  callEl.innerHTML = `${win ? '<div class="cw"><b>축하합니다!</b></div>' : ''}${top ? `<div class="ct">${top}</div>` : ''}<div class="cm">${main}</div>${sub ? `<div class="cs">${sub}</div>` : ''}`;
  callEl.className = 'show' + (small ? ' small' : '') + (win ? ' win' : '');
  void callEl.offsetWidth; callEl.classList.add('in');
  if (ms) hideT = setTimeout(hideCall, ms);
}
export function hideCall() { clearTimeout(hideT); callEl.classList.remove('in'); hideT = setTimeout(() => (callEl.className = ''), 350); }

const cv = document.getElementById('confetti'), g = cv.getContext('2d');
let parts = [], running = false;
const COLS = ['#f6d47a', '#d9a93f', '#fff3c4', '#ffffff', '#3a5cc8', '#b8860b'];
export function confetti(n = 220) {
  cv.width = innerWidth; cv.height = innerHeight;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    parts.push({
      x: side < 0 ? 0 : cv.width, y: cv.height * (0.55 + Math.random() * 0.3),
      vx: -side * (4 + Math.random() * 11), vy: -(10 + Math.random() * 13),
      w: 6 + Math.random() * 8, h: 10 + Math.random() * 12, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      c: COLS[Math.random() * COLS.length | 0], life: 0,
    });
  }
  for (let i = 0; i < n * 0.6; i++) parts.push({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, w: 6 + Math.random() * 7, h: 9 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: COLS[Math.random() * COLS.length | 0], life: 0 });
  if (!running) { running = true; requestAnimationFrame(tick); }
}
// 불꽃놀이: 아래에서 솟아올라 펑 터짐
const FW = ['#ffd76a', '#ff6a6a', '#6ab8ff', '#7dffa8', '#ff8af0', '#ffffff'];
export function fireworks(k = 6, { left = 0, right = 1 } = {}) {
  cv.width = innerWidth; cv.height = innerHeight;
  for (let i = 0; i < k; i++) {
    const x = cv.width * (left + (right - left) * (0.12 + 0.76 * Math.random()));
    parts.push({ rocket: true, x, y: cv.height + 10, vx: (Math.random() - 0.5) * 2, vy: -(13 + Math.random() * 5), ty: cv.height * (0.12 + Math.random() * 0.3), c: FW[i % FW.length], life: -i * 14, w: 0, h: 0, r: 0, vr: 0 });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function burst(x, y, c) {
  const n = 70, sp = 4 + Math.random() * 3;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = sp * (0.6 + Math.random() * 0.5); parts.push({ spark: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.random() < 0.25 ? '#ffffff' : c, life: 0, max: 50 + Math.random() * 30, w: 0, h: 0, r: 0, vr: 0 }); }
}
function tick() {
  g.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter((p) => (p.spark ? p.life < p.max : p.rocket ? !p.done : p.y < cv.height + 40 && p.life < 600));
  for (const p of parts) {
    if (p.rocket) {
      p.life++; if (p.life < 0) continue;
      p.x += p.vx; p.y += p.vy; p.vy *= 0.985;
      g.fillStyle = '#fff3c4'; g.globalAlpha = 0.9; g.beginPath(); g.arc(p.x, p.y, 3, 0, 7); g.fill();
      g.globalAlpha = 0.35; g.fillRect(p.x - 1, p.y, 2, 26); g.globalAlpha = 1;
      if (p.y <= p.ty || p.vy > -2) { p.done = true; burst(p.x, p.y, p.c); }
      continue;
    }
    if (p.spark) {
      p.life++; p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.09; p.x += p.vx; p.y += p.vy;
      const a = 1 - p.life / p.max; g.globalAlpha = Math.max(0, a); g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, 2.6 * a + 0.8, 0, 7); g.fill(); g.globalAlpha = 1;
      continue;
    }
    p.life++; p.vy += 0.32; p.vx *= 0.985; p.vy = Math.min(p.vy, 4.5 + Math.sin(p.life * 0.1));
    p.x += p.vx + Math.sin(p.life * 0.07 + p.r) * 0.8; p.y += p.vy; p.r += p.vr;
    g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.abs(Math.cos(p.life * 0.12 + p.r)));
    g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
  }
  if (parts.length) requestAnimationFrame(tick); else { running = false; g.clearRect(0, 0, cv.width, cv.height); }
}
