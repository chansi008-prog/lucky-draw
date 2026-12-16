// 표지·스폰서 스피치 배경: 크기가 다양한 별들이 제각각 반짝임 (가볍게: 초당 30번만 그림, 표지일 때만)
const cv = document.getElementById('stars'), g = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, stars = [], on = false, last = 0;
function build() {
  dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const n = Math.round(Math.min(840, (W * H) / 1900));
  stars = Array.from({ length: n }, () => {
    const r = Math.random(), big = r > 0.9, mid = r > 0.7;
    return {
      x: Math.random() * W, y: Math.random() * H,
      s: big ? 1.6 + Math.random() * 1.6 : mid ? 0.9 + Math.random() * 0.7 : 0.35 + Math.random() * 0.55,
      big, gold: Math.random() < 0.35,
      sp: 0.6 + Math.random() * 2.2, ph: Math.random() * 6.28, base: 0.25 + Math.random() * 0.45,
    };
  });
}
function draw(t) {
  if (!on) return;
  requestAnimationFrame(draw);
  if (t - last < 33) return; last = t;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const k = t / 1000;
  for (const st of stars) {
    const tw = 0.5 + 0.5 * Math.sin(k * st.sp + st.ph);
    const a = Math.min(1, st.base + tw * (st.big ? 0.75 : 0.5));
    const col = st.gold ? `rgba(255,222,140,${a})` : `rgba(235,242,255,${a})`;
    g.fillStyle = col;
    g.beginPath(); g.arc(st.x, st.y, st.s, 0, 6.283); g.fill();
    if (st.big) {
      // 큰 별: 반짝일 때 십자 빛줄기 + 은은한 번짐
      const L = st.s * (3 + tw * 5);
      g.strokeStyle = col; g.lineWidth = 0.8; g.globalAlpha = 0.5 + tw * 0.5;
      g.beginPath(); g.moveTo(st.x - L, st.y); g.lineTo(st.x + L, st.y); g.moveTo(st.x, st.y - L); g.lineTo(st.x, st.y + L); g.stroke();
      const rg = g.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.s * 5);
      rg.addColorStop(0, st.gold ? 'rgba(255,215,120,.35)' : 'rgba(210,225,255,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.globalAlpha = tw; g.beginPath(); g.arc(st.x, st.y, st.s * 5, 0, 6.283); g.fill();
      g.globalAlpha = 1;
    }
  }
}
// host: 별을 깔 화면 (표지, 스폰서 스피치). 화면이 바뀌면 캔버스를 그 화면 맨 뒤로 옮김
export function stars_(show, host) {
  if (show && host && cv.parentNode !== host) { host.prepend(cv); if (on) build(); else W = 0; }
  if (show && !on) { on = true; if (!stars.length || cv.clientWidth !== W || cv.clientHeight !== H) build(); requestAnimationFrame(draw); }
  if (!show) on = false;
}
addEventListener('resize', () => { if (on) build(); });
