// 럭키 드로우: 제목 · 인원 수 · 경품(이름, 당첨 수)만 넣으면 되는 경품 추첨 (팀GT 송년회 추첨에서 떼어 냄)
// 참가자는 1번 ~ N번 번호. 모든 기록은 이 기기 브라우저에만 저장
import { setView, shuffle, setLabeler } from './stage.js?v=4';
import { snd, unlock, soundOn, setSound } from './sound.js?v=4';
import { call, hideCall, confetti, fireworks } from './fx.js?v=4';
import { stars_ } from './stars.js?v=4';
import * as music from './music.js?v=4';

// 발표 자료 안에 넣을 때: ?k=이름 → 기록을 따로 저장, ?title=처음 제목
const Q = new URLSearchParams(location.search);
const KEY = 'lucky-draw-v1' + (Q.get('k') ? '-' + Q.get('k').replace(/[^\w-]/g, '') : '');
const EMBED = window.parent !== window;
const $ = (s) => document.querySelector(s);
const MAX_N = 300;

/* ---------------- 저장되는 상태 ---------------- */
function fresh() {
  return {
    title: Q.get('title') || '우리 모임 경품 추첨', sub: Q.get('sub') || '', n: 30, absent: {}, way: 'wheel', sel: 0, per: 1, setup: false,
    prizes: [{ name: '1등 상품', w: [null] }, { name: '2등 상품', w: [null, null] }, { name: '3등 상품', w: [null, null, null] }],
  };
}
const S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const all = () => Array.from({ length: S.n }, (_, i) => i + 1);
const present = () => all().filter((id) => !S.absent[id]);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const label = (id) => `${id}번`;
const labelHTML = (id) => `${id}<small>번</small>`;
setLabeler((id) => String(id));   // 공·물고기·캡슐·룰렛 칸에는 번호

// 확인 창 (브라우저 기본 confirm 대신 앱 안의 창)
function ask(msg, { ok = '확인', cancel = '취소' } = {}) {
  return new Promise((res) => {
    const d = $('#askDlg');
    $('#askMsg').textContent = msg; $('#askOk').textContent = ok; $('#askNo').textContent = cancel;
    $('#askNo').hidden = cancel === null;
    const done = (v) => { d.onclose = null; d.close(); res(v); };
    $('#askOk').onclick = () => done(true); $('#askNo').onclick = () => done(false);
    d.onclose = () => res(false);
    d.showModal(); setTimeout(() => $('#askOk').focus(), 30);
  });
}
const note = (msg) => ask(msg, { cancel: null });

/* ---------------- 화면 이동 ---------------- */
let screen = 'home', game = null, busy = false;
const root = document.documentElement;
async function go(id) {
  if (busy) return;
  unlock(); hideCall();
  game?.leave?.(); game = null; setView(null);
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  document.body.className = id === 'home' ? 'home' : 'prizeMode';
  $('#barTitle').textContent = id === 'prize' ? S.title : '';
  $('#tags').innerHTML = '';
  $('#pAll').classList.remove('on');
  screen = id;
  stars_(id === 'home', $('#home'));
  if (id === 'home') drawHome();
  if (id === 'prize') { drawPrizeList(); await loadWay(); }
  music.play();
}

function drawHome() {
  $('#hTitle').textContent = S.title || '경품 추첨';
  $('#hSub').textContent = S.sub || '';
  document.title = `${S.title || '경품 추첨'} — 럭키 드로우`;
  const won = winners().size, tot = totalSlots();
  $('#hInfo').textContent = `참가 ${S.n}명 · 경품 ${S.prizes.length}가지 · 당첨 ${tot}명` + (won ? ` · 지금까지 ${won}명 뽑음` : '');
}
$('#hGo').onclick = () => go('prize');
$('#hSet').onclick = openSet;
$('#bHome').onclick = () => go('home');
$('#bFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
const sndBtn = () => { $('#bSnd').textContent = soundOn ? '소리 켬' : '소리 끔'; $('#bMus').textContent = music.musicOn ? '음악 켬' : '음악 끔'; $('#bMus').classList.toggle('off', !music.musicOn); };
$('#bSnd').onclick = () => { setSound(!soundOn); music.mute(!soundOn); sndBtn(); };
$('#bMus').onclick = () => { music.setMusic(!music.musicOn); sndBtn(); };
sndBtn(); music.mute(!soundOn);
const loading = (on) => $('#loading').classList.toggle('on', on);

/* 잠시 가만히 있으면 버튼·마우스 숨김 */
let idleT = 0;
function wake() { root.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => root.classList.add('idle'), 3500); }
addEventListener('pointermove', wake, { passive: true });
addEventListener('pointerdown', () => { wake(); music.kick(); }, { passive: true, capture: true });
addEventListener('keydown', () => { wake(); music.kick(); });
wake();

/* 키보드: ESC 표지 · 스페이스/Enter 뽑기 · L 당첨자 전체 */
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('#setDlg').open || $('#askDlg').open) return;
  // 발표 자료 안: ← → PageUp PageDown 은 슬라이드 넘기기, F 는 전체 화면 (발표 자료가 처리)
  if (EMBED && (['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'f', 'F', 'ㄹ'].includes(e.key))) { e.preventDefault(); parent.postMessage({ deckKey: e.key }, '*'); return; }
  const L = e.key === 'l' || e.key === 'L' || e.key === 'ㅣ';
  if (screen === 'prize' && allOn() && (e.key === 'Escape' || L)) { e.preventDefault(); hideAll(); return; }
  if (screen === 'prize' && !busy && L) { e.preventDefault(); hideCall(); showAll(); return; }
  if (e.key === 'Escape') { if (screen !== 'home') { e.preventDefault(); go('home'); } return; }
  if (screen === 'home' && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); go('prize'); return; }
  if (screen === 'prize' && !e.repeat && (e.code === 'Space' || e.key === 'Enter') && !busy) { e.preventDefault(); if (!$('#pGo').disabled) $('#pGo').click(); }
});

/* ---------------- 경품 추첨 ---------------- */
const totalSlots = () => S.prizes.reduce((a, p) => a + p.w.length, 0);
const winners = () => new Set(S.prizes.flatMap((p) => p.w).filter(Boolean));
const prizePool = () => { const w = winners(); return present().filter((n) => !w.has(n)); };
const WAYS = { wheel: ['./wheel.js?v=4', 'wheelView'], fish: ['./fish.js?v=4', 'fishView'], claw: ['./claw.js?v=4', 'clawView'], lotto: ['./lotto.js?v=4', 'lottoView'], slot: ['./slot.js?v=4', 'slotView'], gift: ['./gift.js?v=4', 'giftView'] };
async function loadWay() {
  document.querySelectorAll('#pWays button').forEach((b) => b.classList.toggle('on', b.dataset.w === S.way));
  loading(true);
  game?.leave?.(); game = null; setView(null);
  const [file, fn] = WAYS[S.way];
  const mod = await import(file);
  game = await mod[fn]({ mode: 'single', balls: prizePool(), pool: prizePool(), per: perNow() });
  if (screen !== 'prize') { game.leave?.(); game = null; loading(false); return; }
  setView(game); loading(false);
}
document.querySelectorAll('#pWays button').forEach((b) => (b.onclick = async () => {
  if (busy || S.way === b.dataset.w) return;
  S.way = b.dataset.w; save(); busy = true; hideCall(); await loadWay(); busy = false; drawPrizeList();
}));
// 한 번에 1명 / 2명 (룰렛은 항상 1명)
const perNow = () => (S.way === 'wheel' ? 1 : S.per);
document.querySelectorAll('#pPer button').forEach((b) => (b.onclick = () => { if (busy || S.way === 'wheel') return; S.per = +b.dataset.p; save(); game?.setPer?.(S.per); drawPrizeList(); }));
function drawPrizeList() {
  const l = $('#pList');
  l.innerHTML = S.prizes.map((p, i) => `<li data-i="${i}" class="${i === S.sel ? 'sel' : ''}${p.w.every(Boolean) ? ' done' : ''}"><div class="pn"><em>${String(i + 1).padStart(2, '0')}</em>${esc(p.name)}</div>${p.w.map((n, k) => `<div class="w${n ? ' on' : ''}" data-k="${k}">${n ? labelHTML(n) : `${k + 1}명째`}</div>`).join('')}</li>`).join('');
  l.querySelectorAll('li').forEach((li) => (li.onclick = async (e) => {
    if (busy) return;
    const i = +li.dataset.i, w = e.target.closest('.w');
    if (w && S.prizes[i].w[+w.dataset.k]) {
      const n = S.prizes[i].w[+w.dataset.k];
      if (await ask(`${label(n)} — 자리에 없나요?\n불참으로 표시하고 이 자리를 다시 뽑습니다.`)) {
        S.absent[n] = 1; S.prizes[i].w[+w.dataset.k] = null; S.sel = i; save(); drawPrizeList(); loadWay();
      }
      return;
    }
    S.sel = i; save(); drawPrizeList();
  }));
  $('#pLeft').textContent = `참가 ${S.n}명 · 당첨 ${winners().size}/${totalSlots()} · 남은 ${prizePool().length}명`;
  document.querySelectorAll('#pPer button').forEach((b) => { b.classList.toggle('on', +b.dataset.p === perNow()); b.disabled = S.way === 'wheel' && b.dataset.p === '2'; });
  $('#pPerNote').textContent = S.way === 'wheel' ? '룰렛은 1명씩' : '';
  const cur = S.prizes[S.sel];
  const left = cur ? cur.w.filter((x) => !x).length : 0;
  $('#pGo').disabled = !left || !prizePool().length;
  $('#pGo').textContent = !prizePool().length && left ? '남은 사람이 없습니다' : left ? `${cur.name} ${Math.min(perNow(), left)}명 뽑기` : '경품을 고르세요';
}
$('#pGo').onclick = async () => {
  if (busy || !game) return;
  const p = S.prizes[S.sel]; const empty = p.w.map((n, k) => (n ? -1 : k)).filter((k) => k >= 0); if (!empty.length) return;
  const pool = shuffle(prizePool()); if (!pool.length) return;
  busy = true; $('#pGo').disabled = true; hideCall();
  const ns = pool.slice(0, Math.min(perNow(), empty.length, pool.length));
  await game.play(ns);
  ns.forEach((n, i) => (p.w[empty[i]] = n)); save();
  music.duck(7000); snd.celebrate(); confetti(260); fireworks(7, { left: 0, right: 0.73 });
  setTimeout(() => fireworks(5, { left: 0, right: 0.73 }), 1300);
  call(`${esc(p.name)} 당첨`, ns.map((n) => labelHTML(n)).join('<i class="dot">·</i>'), '', { win: true });
  if (p.w.every(Boolean)) { const nx = S.prizes.findIndex((q) => !q.w.every(Boolean)); if (nx >= 0) S.sel = nx; save(); }
  busy = false; drawPrizeList();
  // 마지막 경품까지 다 뽑았으면: 축하가 끝난 뒤 당첨자 전체 명단
  if (S.prizes.every((q) => q.w.every(Boolean))) setTimeout(() => { if (screen === 'prize' && !busy) { hideCall(); showAll(); } }, 6500);
};
/* 당첨자 전체 명단 */
function showAll() {
  $('#paKick').textContent = (S.title || 'LUCKY DRAW') + ' · LUCKY DRAW';
  $('#paGrid').innerHTML = S.prizes.map((p, i) => `<div class="paRow${p.w.every(Boolean) ? '' : ' part'}" style="--d:${i * 70}ms"><em>${String(i + 1).padStart(2, '0')}</em><b>${esc(p.name)}</b>
    <span>${p.w.map((n) => (n ? `<i>${labelHTML(n)}</i>` : '<i class="no">—</i>')).join('')}</span></div>`).join('');
  $('#paGrid').style.setProperty('--rows', Math.ceil(S.prizes.length / 2));
  $('#pAll').classList.remove('on'); void $('#pAll').offsetWidth; $('#pAll').classList.add('on');
}
const hideAll = () => $('#pAll').classList.remove('on');
const allOn = () => $('#pAll').classList.contains('on');
$('#pAllBtn').onclick = () => { if (!busy) { hideCall(); showAll(); } };
$('#pAll').onclick = hideAll;
async function clearWins() {
  S.prizes.forEach((p) => (p.w = p.w.map(() => null))); S.absent = {}; S.sel = 0; save();
}
$('#pReset').onclick = async () => {
  if (busy || !await ask('당첨 기록과 불참 표시를 모두 지울까요?\n(제목·인원·경품 목록은 그대로)')) return;
  await clearWins(); hideCall(); hideAll(); drawPrizeList(); await loadWay();
};
$('#call').onclick = hideCall;

/* ---------------- 설정: 제목 · 인원 · 경품(이름, 당첨 수, 순서) ---------------- */
let edit = [];
$('#pEdit').onclick = () => { if (!busy) openSet(); };
function openSet() {
  $('#sTitle').value = S.title; $('#sSub').value = S.sub; $('#sN').value = S.n;
  edit = S.prizes.map((p, i) => ({ name: p.name, cnt: p.w.length, from: i }));
  drawEdit(); $('#setDlg').showModal();
  setTimeout(() => (S.setup ? $('#peOk') : $('#sTitle')).focus(), 40);
}
function drawEdit() {
  const box = $('#peRows');
  box.innerHTML = edit.map((e, i) => {
    const won = e.from != null ? S.prizes[e.from].w.filter(Boolean).length : 0;
    return `<div class="peRow" data-i="${i}"><span class="no">${i + 1}</span>
      <input class="nm" value="${esc(e.name)}" placeholder="경품 이름" maxlength="30">
      <span class="cnt"><button data-a="-">−</button><input class="cn" type="number" min="1" max="${MAX_N}" inputmode="numeric" value="${e.cnt}">명<button data-a="+">+</button></span>
      <button data-a="up" title="위로">▲</button><button data-a="dn" title="아래로">▼</button>
      <button data-a="del" class="del">삭제</button>${won ? `<small>당첨 ${won}명</small>` : '<small></small>'}</div>`;
  }).join('');
  sumEdit();
  box.querySelectorAll('.peRow').forEach((row) => {
    const i = +row.dataset.i;
    row.querySelector('.nm').oninput = (e) => (edit[i].name = e.target.value);
    row.querySelector('.nm').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#peAdd').click(); } };
    row.querySelector('.cn').oninput = (e) => { edit[i].cnt = Math.max(1, Math.min(MAX_N, Math.floor(+e.target.value) || 1)); sumEdit(); };
    row.querySelector('.cn').onblur = (e) => (e.target.value = edit[i].cnt);
    row.querySelectorAll('button').forEach((b) => (b.onclick = async () => {
      const a = b.dataset.a, e = edit[i];
      if (a === '+') e.cnt = Math.min(MAX_N, e.cnt + 1);
      if (a === '-') e.cnt = Math.max(1, e.cnt - 1);
      if (a === 'up' && i > 0) [edit[i - 1], edit[i]] = [edit[i], edit[i - 1]];
      if (a === 'dn' && i < edit.length - 1) [edit[i + 1], edit[i]] = [edit[i], edit[i + 1]];
      if (a === 'del') {
        const won = e.from != null ? S.prizes[e.from].w.filter(Boolean).length : 0;
        if (won && !await ask(`"${e.name}"에 이미 당첨자 ${won}명이 있습니다. 지우면 당첨이 취소됩니다. 지울까요?`)) return;
        edit.splice(i, 1);
      }
      drawEdit();
    }));
  });
}
const nNow = () => Math.floor(+$('#sN').value) || 0;
function sumEdit() {
  const tot = edit.reduce((a, e) => a + e.cnt, 0), n = nNow();
  const over = n && tot > n;
  $('#peSum').textContent = `경품 ${edit.length}가지 · 모두 ${tot}명 당첨 · 참가 ${n || '?'}명` + (over ? ` — 당첨 수가 인원보다 많습니다 (${tot - n}명분은 못 뽑음)` : '');
  $('#peSum').classList.toggle('bad', !!over);
}
$('#sN').oninput = sumEdit;
$('#peAdd').onclick = () => { edit.push({ name: '', cnt: 1, from: null }); drawEdit(); $('#peRows').lastElementChild?.querySelector('.nm')?.focus(); };
$('#peNo').onclick = () => $('#setDlg').close();
$('#sClear').onclick = async () => {
  if (!await ask('당첨 기록과 불참 표시를 모두 지울까요?\n(제목·인원·경품 목록은 그대로)')) return;
  await clearWins(); edit.forEach((e) => (e.from = null)); edit = edit.map((e) => ({ ...e })); drawEdit();
  if (screen === 'prize') { drawPrizeList(); loadWay(); } else drawHome();
};
$('#peOk').onclick = async () => {
  const n = nNow();
  if (!(n >= 1 && n <= MAX_N)) { note(`참가 인원을 1~${MAX_N}명 사이로 넣어 주세요.`); $('#sN').focus(); return; }
  const rows = edit.map((e) => ({ ...e, name: e.name.trim() })).filter((e) => e.name);
  if (!rows.length) { note('경품을 하나 이상 넣어 주세요.'); return; }
  // 인원을 줄여 이미 뽑힌 번호가 빠지는 경우
  const gone = [...winners()].filter((id) => id > n);
  if (gone.length && !await ask(`인원을 ${n}명으로 줄이면 이미 뽑힌 ${gone.sort((a, b) => a - b).join(', ')}번의 당첨이 취소됩니다. 계속할까요?`)) return;
  const cut = rows.filter((e) => e.from != null && S.prizes[e.from].w.filter(Boolean).length > e.cnt);
  if (cut.length && !await ask(`${cut.map((e) => e.name).join(', ')}: 당첨 수를 이미 뽑은 사람보다 적게 줄였습니다. 넘치는 당첨은 취소됩니다. 계속할까요?`)) return;
  S.title = $('#sTitle').value.trim() || '경품 추첨';
  S.sub = $('#sSub').value.trim();
  S.n = n;
  Object.keys(S.absent).forEach((k) => { if (+k > n) delete S.absent[k]; });
  S.prizes = rows.map((e) => {
    const old = e.from != null ? S.prizes[e.from].w.filter((id) => id && id <= n) : [];
    return { name: e.name, w: Array.from({ length: e.cnt }, (_, k) => old[k] ?? null) };
  });
  S.sel = Math.max(0, S.prizes.findIndex((p) => !p.w.every(Boolean)));
  S.setup = true; save(); $('#setDlg').close(); hideCall();
  if (screen === 'prize') { $('#barTitle').textContent = S.title; drawPrizeList(); await loadWay(); } else drawHome();
};

if (location.protocol === 'https:' && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !busy && screen === 'home') location.reload(); });
}
// 발표 자료에서 이 페이지를 떠나면 음악 멈춤, 돌아오면 다시
addEventListener('message', (e) => {
  if (e.source !== parent) return;
  if (e.data?.deck === 'leave') { music.stop(800); hideCall(); }
  if (e.data?.deck === 'enter') { music.play(); }
});
if (EMBED) {
  document.documentElement.classList.add('embed'); $('#bFull').hidden = true;
  // 리모컨(PageUp/PageDown)은 설정 창이 열려 있어도 슬라이드 넘기기
  addEventListener('keydown', (e) => { if ((e.key === 'PageDown' || e.key === 'PageUp')) { e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ deckKey: e.key }, '*'); } }, true);
  // 마우스를 움직이면 발표 자료의 이전·다음 막대가 보이게
  let mvT = 0;
  addEventListener('pointermove', () => { const t = performance.now(); if (t - mvT > 300) { mvT = t; parent.postMessage({ deckMove: 1 }, '*'); } }, { passive: true });
}
window.__app = { S, go, save, prizePool, get game() { return game; } };   // 시험용
go('home');
if (!S.setup) openSet();   // 처음 열면 설정부터
