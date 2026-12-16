// 배경 음악: 공유마당 기증 곡 4곡을 차례로 반복 (music/README.md). 당첨 축하 때는 잠깐 작게
const TRACKS = ['prize-funky-action.mp3', 'prize-luv.m4a', 'prize-retro.m4a', 'prize-lost-planet.m4a'];
const KEY = 'ld-music';
const BASE = 0.5;
const au = new Audio();
au.preload = 'auto';
let i = 0, want = false, ducked = false, fadeT = 0;
export let musicOn = localStorage.getItem(KEY) !== '0';
let muted = false;   // 전체 소리 끔

function target() { return muted || !musicOn ? 0 : ducked ? BASE * 0.18 : BASE; }
function fadeTo(v, ms = 800) {
  clearInterval(fadeT);
  const from = au.volume, t0 = performance.now();
  fadeT = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    au.volume = Math.max(0, Math.min(1, from + (v - from) * k));
    if (k >= 1) { clearInterval(fadeT); if (v === 0 && !want) au.pause(); }
  }, 30);
}
function load() { au.src = 'music/' + TRACKS[i]; }
au.addEventListener('ended', () => { i = (i + 1) % TRACKS.length; load(); if (want) au.play().catch(() => {}); });

export function play() {
  want = true;
  if (!musicOn || muted) return;
  if (!au.src) load();
  if (au.paused) { au.volume = 0; au.play().catch(() => {}); }
  fadeTo(target(), 1200);
}
export function stop(ms = 1200) { want = false; fadeTo(0, ms); }
// 사파리 등: 첫 클릭 전에는 재생이 막힘 → 클릭할 때 다시 시도
export function kick() { if (want && musicOn && !muted && au.paused) play(); }
export function duck(ms = 7000) { ducked = true; fadeTo(target(), 300); setTimeout(() => { ducked = false; if (want) fadeTo(target(), 1500); }, ms); }
export function setMusic(on) { musicOn = on; localStorage.setItem(KEY, on ? '1' : '0'); if (on && want) play(); else fadeTo(target(), 500); }
export function mute(m) { muted = m; if (!m && want) play(); else fadeTo(target(), 400); }
