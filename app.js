/* Hanzi Learner — HSK 3.0 vocabulary game + spaced-repetition flashcards.
   Plain JavaScript, no build step. Progress is kept in localStorage. */
(() => {
'use strict';

/* ---------- constants & helpers ---------- */
const LEVELS = [['1','HSK 1'],['2','HSK 2'],['3','HSK 3'],['4','HSK 4'],['5','HSK 5'],['6','HSK 6'],['7-9','HSK 7–9']];
const KEY = 'hanzi-learner-v1';
const MIN = 6e4, DAY = 864e5;
const LEARN_STEPS = [1, 10];      // minutes (Anki default)
const RELEARN_STEPS = [10];       // minutes
const LEARN_AHEAD = 20 * MIN;     // Anki "learn ahead limit"
const PER_LESSON = 10;

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dstr(new Date());
const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(dayStart(t)); d.setDate(d.getDate() + n); return d.getTime(); };
const lvLabel = k => (LEVELS.find(l => l[0] === k) || [k, 'HSK ' + k])[1];
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const toneless = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').replace(/[\s'·-]/g, '').toLowerCase();

const I = {
  flame: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.6 2.2c.6 3.3-1.5 5-2.7 6.9-.7 1.1-.9 2.4-.2 3.5.4-1.3 1.4-2.2 2.4-2.8-.2 2 1.1 3.3 2.2 4.4.9.9 1.4 2 1.1 3.2-.2.9-.8 1.6-1.5 2 3.1-.4 5.1-2.9 5.1-6 0-3.9-2.8-6.2-4.3-8.2-.9-1.1-1.6-2-2.1-3zM9 13.6C7.6 14.8 7 16.2 7 17.4c0 2.3 1.8 4.2 4.3 4.4-1.4-.8-2.2-2.2-2-3.8.1-1.4.8-2.6 1.4-3.6-.8 0-1.4-.3-1.7-.8z"/></svg>',
  speak: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  close: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5h2c.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  learn: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>',
  cards: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="13" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M7.5 3.5h11a2 2 0 0 1 2 2v12"/></svg>',
  me: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg>'
};

/* ---------- state ---------- */
const fresh = () => ({
  v: 1, level: '1', lessons: {}, words: {}, xp: 0,
  decks: [{ id: 'd1', name: 'My words' }], cards: {}, lastDeck: 'd1',
  daily: { d: '', rev: 0, nw: {} },
  streak: { last: '', count: 0, best: 0 }, active: [],
  rate: 0.8, newPerDay: 20
});
let S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const daily = () => { const t = today(); if (S.daily.d !== t) S.daily = { d: t, rev: 0, nw: {} }; return S.daily; };

/* ---------- streak (daily flames) ---------- */
function streakNow() {
  if (!S.streak.last) return 0;
  const gap = dnum(today()) - dnum(S.streak.last);
  return gap <= 1 ? S.streak.count : 0;
}
// Called when the learner completes a lesson or 10 flashcard reviews. Returns true the first time each day.
function markActive() {
  const t = today();
  if (S.streak.last === t) return false;
  const gap = S.streak.last ? dnum(t) - dnum(S.streak.last) : 99;
  S.streak.count = gap === 1 ? S.streak.count + 1 : 1;
  S.streak.last = t;
  S.streak.best = Math.max(S.streak.best, S.streak.count);
  S.active = [...S.active.filter(d => d !== t), t].slice(-120);
  save();
  return true;
}

/* ---------- word data (loaded on demand) ---------- */
const DATA = {};
async function load(lv) {
  if (DATA[lv]) return DATA[lv];
  const r = await fetch('data/hsk' + lv + '.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = await r.json();
  DATA[lv] = rows.map(([h, p, f]) => ({ h, p, f, id: h + '|' + p, lv }));
  return DATA[lv];
}
const loadAll = () => Promise.all(LEVELS.map(l => load(l[0])));

/* ---------- speech: pick a mainland Mandarin voice, never Cantonese ---------- */
let voice = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    const cn = vs.filter(v => /^(zh[-_](CN|Hans)|cmn)/i.test(v.lang));
    voice = cn.find(v => /tingting|ting-ting|xiaoxiao|yunxi|lili|google/i.test(v.name)) || cn[0]
      || vs.find(v => /^zh[-_]TW/i.test(v.lang)) || null;
    if (view.name === 'me') { const el = document.getElementById('vline'); if (el) el.innerHTML = voiceLine(); }
  } catch (e) {}
}
function voiceLine() {
  if (!('speechSynthesis' in window)) return '<div class="warn">This browser has no speech engine, so audio is off.</div>';
  return voice ? `<small>${esc(voice.name)} · ${esc(voice.lang)}</small>`
    : '<div class="warn"><b>No Mandarin voice found.</b> Tones may sound wrong. iPhone: Settings › Accessibility › Spoken Content › Voices › Chinese (China mainland). Android: Settings › Text-to-speech › Google › install Chinese (Mandarin).</div>';
}
function say(t) {
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = voice?.lang || 'zh-CN'; if (voice) u.voice = voice;
    u.rate = S.rate; speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) {}
}
try { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {}

/* ---------- spaced repetition (Anki SM-2 style) ---------- */
const isLearning = c => c.state === 'learn' || c.state === 'relearn';
function graduate(c, ivl, now) { c.state = 'review'; c.step = 0; c.ivl = ivl; c.due = addDays(now, ivl); }
function fuzz(ivl) { return ivl < 3 ? ivl : ivl + Math.round((Math.random() * 2 - 1) * Math.max(1, ivl * 0.05)); }
// grade: 1 Again, 2 Hard, 3 Good, 4 Easy. Mutates and returns the card.
function schedule(c, g, now = Date.now(), dry = false) {
  c.reps = (c.reps || 0) + 1;
  if (c.state === 'new') { c.state = 'learn'; c.step = 0; }
  if (isLearning(c)) {
    const steps = c.state === 'learn' ? LEARN_STEPS : RELEARN_STEPS;
    const done = c.state === 'learn' ? 1 : Math.max(1, c.ivl || 1);
    if (g === 1) { c.step = 0; c.due = now + steps[0] * MIN; }
    else if (g === 2) {
      const m = c.step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[Math.min(c.step, steps.length - 1)] * 1.5;
      c.due = now + m * MIN;
    }
    else if (g === 3) { c.step++; if (c.step >= steps.length) graduate(c, done, now); else c.due = now + steps[c.step] * MIN; }
    else graduate(c, c.state === 'learn' ? 4 : done + 1, now);
    return c;
  }
  // review card
  const late = Math.max(0, Math.floor((dayStart(now) - dayStart(c.due)) / DAY));
  if (g === 1) {
    c.lapses = (c.lapses || 0) + 1; c.ease = Math.max(1.3, c.ease - 0.2);
    c.ivl = 1; c.state = 'relearn'; c.step = 0; c.due = now + RELEARN_STEPS[0] * MIN;
    return c;
  }
  const hard = Math.max(c.ivl + 1, c.ivl * 1.2 + late / 4);
  let ivl;
  if (g === 2) { ivl = hard; c.ease = Math.max(1.3, c.ease - 0.15); }
  else if (g === 3) ivl = Math.max(hard + 1, (c.ivl + late / 2) * c.ease);
  else { ivl = Math.max(hard + 2, (c.ivl + late) * c.ease * 1.3); c.ease += 0.15; }
  ivl = Math.min(36500, Math.round(ivl));
  c.ivl = dry ? ivl : fuzz(ivl);
  c.due = addDays(now, c.ivl);
  return c;
}
function fmtIvl(ms) {
  const m = Math.round(ms / MIN);
  if (m < 60) return Math.max(1, m) + 'm';
  if (m < 60 * 24) return Math.round(m / 60) + 'h';
  const d = Math.round(ms / DAY);
  if (d < 31) return d + 'd';
  if (d < 365) return (d / 30).toFixed(d < 300 ? 1 : 0).replace('.0', '') + 'mo';
  return (d / 365).toFixed(1).replace('.0', '') + 'y';
}
const preview = (c, g) => { const now = Date.now(); const x = schedule({ ...c }, g, now, true); return x.state === 'review' ? fmtIvl(x.ivl * DAY) : fmtIvl(x.due - now); };

/* ---------- decks & cards ---------- */
const deckCards = id => Object.values(S.cards).filter(c => !id || c.deck === id);
const newLeft = id => Math.max(0, S.newPerDay - (daily().nw[id] || 0));
function counts(id) {
  const now = Date.now(), cs = deckCards(id);
  const lrn = cs.filter(c => isLearning(c) && c.due <= now + LEARN_AHEAD).length;
  const rev = cs.filter(c => c.state === 'review' && c.due <= now).length;
  const decks = id ? [id] : S.decks.map(d => d.id);
  const nw = decks.reduce((a, d) => a + Math.min(newLeft(d), deckCards(d).filter(c => c.state === 'new').length), 0);
  return { nw, lrn, rev, total: cs.length };
}
const countsLine = c => `<span class="c-new">${c.nw} new</span> · <span class="c-lrn">${c.lrn} learning</span> · <span class="c-rev">${c.rev} due</span>`;
const countsHtml = c => `<span class="cnt"><span class="c-new" title="New">${c.nw}</span><span class="c-lrn" title="Learning">${c.lrn}</span><span class="c-rev" title="Due">${c.rev}</span></span>`;
function addCard(w, deck) {
  const id = deck + '~' + (w.id || w.h + '|' + w.p);
  if (S.cards[id]) return false;
  S.cards[id] = { id, deck, h: w.h, p: w.p, f: w.f, state: 'new', due: 0, ivl: 0, ease: 2.5, step: 0, reps: 0, lapses: 0, added: Date.now() };
  S.lastDeck = deck; save();
  return true;
}
const inAnyDeck = w => Object.values(S.cards).some(c => c.h === w.h && c.p === w.p);
function newDeck(name) {
  const d = { id: 'd' + Date.now().toString(36), name: name.trim().slice(0, 60) || 'New deck' };
  S.decks.push(d); save(); return d;
}
function nextCard(deck) {
  const now = Date.now(), cs = deckCards(deck);
  const lrn = cs.filter(c => isLearning(c) && c.due <= now).sort((a, b) => a.due - b.due);
  if (lrn.length) return lrn[0];
  const rev = cs.filter(c => c.state === 'review' && c.due <= now).sort((a, b) => a.due - b.due);
  const decks = deck ? [deck] : S.decks.map(d => d.id);
  const nw = decks.flatMap(d => deckCards(d).filter(c => c.state === 'new').sort((a, b) => a.added - b.added).slice(0, newLeft(d)));
  if (rev.length && (!nw.length || view.done % 4 !== 3)) return rev[0];
  if (nw.length) return nw[0];
  const ahead = cs.filter(c => isLearning(c) && c.due <= now + LEARN_AHEAD).sort((a, b) => a.due - b.due);
  return ahead[0] || null;
}

/* ---------- UI plumbing ---------- */
let view = { name: 'learn' };
let G = null;          // running lesson
let pend = [];         // words waiting for a deck choice
function go(name, extra = {}) { view = { name, ...extra }; closeSheet(); render(); window.scrollTo(0, 0); }
function render() {
  const full = ['game', 'study', 'result'].includes(view.name);
  app.classList.toggle('full', full);
  nav.classList.toggle('hide', full);
  if (!full) {
    const due = counts(null); const n = due.lrn + due.rev;
    const tab = view.name === 'deck' ? 'cards' : view.name;
    nav.innerHTML = [['learn', 'Learn', I.learn], ['cards', 'Cards', I.cards], ['me', 'Profile', I.me]].map(([k, l, ic]) =>
      `<button class="${k === tab ? 'on' : ''}" data-a="tab" data-t="${k}" aria-current="${k === tab ? 'page' : 'false'}">${ic}<span>${l}${k === 'cards' && n ? ` <i class="badge">${n}</i>` : ''}</span></button>`).join('');
  }
  ({ learn: learnView, cards: cardsView, deck: deckView, study: studyView, me: meView, game: gameView, result: resultView })[view.name]();
}
function head() {
  const s = streakNow(), lit = S.streak.last === today();
  return `<header class="hd"><div class="logo"><span class="hz">汉</span>Hanzi Learner</div>
  <button class="flame${lit ? ' on' : ''}" data-a="tab" data-t="me" aria-label="${s} day streak${lit ? '' : ', not yet today'}">${I.flame}<b>${s}</b></button></header>`;
}
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 1800);
}
function sheet(html) {
  closeSheet();
  const o = document.createElement('div'); o.className = 'ov';
  o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  o.addEventListener('click', e => { if (e.target === o) closeSheet(); });
  document.body.append(o);
  requestAnimationFrame(() => o.classList.add('on'));
  setTimeout(() => o.querySelector('input,textarea')?.focus(), 60);
}
const closeSheet = () => document.querySelector('.ov')?.remove();

/* ---------- Learn ---------- */
async function learnView() {
  const lv = S.level;
  const chips = `<div class="chips" role="tablist" aria-label="HSK level">${LEVELS.map(([k, l]) =>
    `<button class="chip${k === lv ? ' on' : ''}" role="tab" aria-selected="${k === lv}" data-a="level" data-l="${k}">${l}</button>`).join('')}</div>`;
  if (!DATA[lv]) app.innerHTML = head() + chips + '<p class="mute">Loading words…</p>';
  let words;
  try { words = await load(lv); }
  catch (e) { app.innerHTML = head() + chips + '<p class="warn">Could not load the word list. Check your connection and reload.</p>'; return; }
  if (view.name !== 'learn' || S.level !== lv) return;
  const n = Math.ceil(words.length / PER_LESSON);
  let done = 0, next = -1;
  for (let i = 0; i < n; i++) { if (S.lessons[lv + ':' + i]) done++; else if (next < 0) next = i; }
  if (next < 0) next = 0;
  const show = Math.max(view.show || 0, Math.min(n, Math.ceil((next + 1) / 60) * 60));
  const tiles = Array.from({ length: Math.min(n, show) }, (_, i) => {
    const st = S.lessons[lv + ':' + i] || 0;
    return `<button class="ls${st ? ' done' : ''}${i === next ? ' next' : ''}" data-a="play" data-i="${i}" aria-label="Lesson ${i + 1}${st ? ', ' + st + ' stars' : ''}"><b>${i + 1}</b><span class="hz">${esc(words[i * PER_LESSON].h)}</span><i>${'●'.repeat(st)}${'○'.repeat(3 - st)}</i></button>`;
  }).join('');
  const nw = words.slice(next * PER_LESSON, next * PER_LESSON + PER_LESSON);
  app.innerHTML = head() + chips + `
  <section class="card">
    <h2>${done ? 'Lesson ' + (next + 1) : 'Start ' + lvLabel(lv)}</h2>
    <p class="sub">${words.length.toLocaleString('en')} words · ${done} of ${n} lessons done</p>
    <div class="bar"><i style="width:${Math.round(done / n * 100)}%"></i></div>
    <p class="preview hz" lang="zh">${nw.slice(0, 5).map(w => esc(w.h)).join(' · ')}</p>
    <button class="btn acc" data-a="play" data-i="${next}">${done ? 'Continue' : 'Start lesson 1'}</button>
  </section>
  <h3 class="sec">All lessons</h3>
  <div class="lessons">${tiles}</div>
  ${show < n ? `<button class="ghost more" data-a="moreLessons" data-n="${show + 60}">Show more lessons</button>` : ''}`;
  try { app.querySelector('.chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
}

async function play(i) {
  const lv = S.level, words = await load(lv);
  const list = shuffle(words.slice(i * PER_LESSON, i * PER_LESSON + PER_LESSON));
  const pool = [...new Set(words.flatMap(w => [...w.h]))];
  G = { lv, i, q: list, n: 0, hp: 5, err: 0, miss: new Map(), pool, near: [...new Set(list.flatMap(w => [...w.h]))], total: list.length };
  view = { name: 'game' }; newQ();
}
function newQ() {
  const w = G.q[G.n], need = [...w.h], own = new Set(need);
  const near = shuffle(G.near.filter(c => !own.has(c))).slice(0, 4);
  const rest = shuffle(G.pool.filter(c => !own.has(c) && !near.includes(c)).slice(0));
  const fill = [...new Set(near.concat(rest))].slice(0, 9 - need.length);
  G.cur = { w, need, grid: shuffle([...need, ...fill]), pos: 0, used: [], wrong: 0, done: false };
  render(); window.scrollTo(0, 0);
}
function gameView() {
  const c = G.cur, pct = Math.round(G.n / G.q.length * 100);
  app.innerHTML = `<div class="top"><button class="x" data-a="quit" aria-label="Quit lesson">${I.close}</button>
    <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <div class="hp" aria-label="${G.hp} lives">${I.heart}<span>${G.hp}</span></div></div>
  <div class="prompt"><p class="lab">Tap the characters for</p><p class="py">${esc(c.w.p)}</p><p class="def">${esc(c.w.f)}</p>
    <button class="say" data-a="say" aria-label="Listen">${I.speak}</button></div>
  <div class="slots">${c.need.map(() => '<div class="slot hz"></div>').join('')}</div>
  <div class="grid">${c.grid.map((ch, k) => `<button class="t hz" lang="zh" data-a="tap" data-k="${k}">${esc(ch)}</button>`).join('')}</div>
  <div class="fb" id="fb" aria-live="polite"></div>`;
}
function tap(k) {
  const c = G.cur; if (!c || c.done || c.used.includes(k)) return;
  const tiles = app.querySelectorAll('.t'), need = c.need[c.pos];
  if (c.grid[k] === need) {
    c.used.push(k); tiles[k].classList.add('used'); tiles.forEach(t => t.classList.remove('hint', 'bad'));
    const slot = app.querySelectorAll('.slot')[c.pos]; slot.textContent = need; slot.classList.add('f');
    if (++c.pos === c.need.length) finishWord();
  } else {
    c.wrong++; G.err++; G.hp--;
    const t = tiles[k]; t.classList.remove('bad'); void t.offsetWidth; t.classList.add('bad');
    app.querySelector('.hp span').textContent = G.hp;
    if (c.wrong >= 2) { const h = c.grid.findIndex((ch, i) => ch === need && !c.used.includes(i)); if (h > -1) tiles[h].classList.add('hint'); }
    if (G.hp <= 0) { c.done = true; G.miss.set(c.w.id, c.w); setTimeout(() => endLesson(false), 450); }
  }
}
function finishWord() {
  const c = G.cur; c.done = true;
  const s = S.words[c.w.id] || (S.words[c.w.id] = { ok: 0, ko: 0 });
  if (c.wrong) { s.ko++; G.miss.set(c.w.id, c.w); G.q.push(c.w); } else { s.ok++; S.xp += 10; }
  save(); say(c.w.h);
  const fb = document.getElementById('fb');
  fb.className = 'fb on' + (c.wrong ? ' meh' : '');
  fb.innerHTML = `<div class="in"><h3>${c.wrong ? 'Got it — this one comes back later.' : ['Correct', 'Nice', 'Perfect', 'Great'][Math.random() * 4 | 0]}</h3>
    <div class="word"><span class="hz" lang="zh">${esc(c.w.h)}</span><p><b>${esc(c.w.p)}</b><br>${esc(c.w.f)}</p><button class="say" data-a="say" aria-label="Listen again">${I.speak}</button></div>
    <div class="duo"><button class="btn sec" data-a="addCur" id="addCur">${inAnyDeck(c.w) ? I.check + ' In cards' : I.plus + ' Add to cards'}</button>
    <button class="btn" data-a="next" id="go">Continue</button></div></div>`;
  document.getElementById('go').focus({ preventScroll: true });
}
function nextWord() { G.n++; if (G.n >= G.q.length) endLesson(true); else newQ(); }
function endLesson(win) {
  let st = 0, gained = 0, lit = false;
  if (win) {
    st = G.err <= 1 ? 3 : G.err <= 3 ? 2 : 1;
    const k = G.lv + ':' + G.i;
    S.lessons[k] = Math.max(S.lessons[k] || 0, st);
    gained = st * 10; S.xp += gained;
    lit = markActive();
  }
  save();
  view = { name: 'result', win, st, lit, lv: G.lv, i: G.i, err: G.err, miss: [...G.miss.values()] };
  G = null; render(); window.scrollTo(0, 0);
}
function resultView() {
  const r = view, n = DATA[r.lv] ? Math.ceil(DATA[r.lv].length / PER_LESSON) : 0;
  app.innerHTML = `<div class="res">
    ${r.win ? `<div class="stars" aria-label="${r.st} of 3 stars">${'★'.repeat(r.st)}<span>${'★'.repeat(3 - r.st)}</span></div>` : ''}
    <h2>${r.win ? (r.err === 0 ? 'Perfect lesson' : 'Lesson complete') : 'Out of lives'}</h2>
    <p class="mute">${lvLabel(r.lv)} · Lesson ${r.i + 1}</p>
    ${r.lit ? `<div class="streakwin">${I.flame} ${plural(streakNow(), 'day')} streak</div>` : ''}
  </div>
  <div class="nums"><div><b>${r.err}</b><span>${r.err === 1 ? 'mistake' : 'mistakes'}</span></div><div><b>${S.xp.toLocaleString('en')}</b><span>total XP</span></div></div>
  ${r.miss.length ? `<div class="titlerow"><h3 class="sec" style="margin:0">To review</h3><button class="ghost" data-a="addMiss">${I.plus} Add all to cards</button></div>
  <div>${r.miss.map(w => `<div class="wr"><span class="hz" lang="zh">${esc(w.h)}</span><div class="grow"><b>${esc(w.p)}</b><br><small>${esc(w.f)}</small></div></div>`).join('')}</div><br>` : ''}
  ${r.win && r.i < n - 1 ? `<button class="btn acc" data-a="play" data-i="${r.i + 1}">Next lesson</button>` : ''}
  <button class="btn sec" data-a="play" data-i="${r.i}">${r.win ? 'Play again' : 'Try again'}</button>
  <button class="btn line" data-a="tab" data-t="learn">Done</button>`;
}

/* deck picker for adding words */
function pickDeck(words) {
  pend = words;
  const decks = [...S.decks].sort((a, b) => (b.id === S.lastDeck) - (a.id === S.lastDeck));
  sheet(`<h3>Add ${words.length === 1 ? esc(words[0].h) : plural(words.length, 'word')} to…</h3>
    <div class="list">${decks.map(d => `<button class="row" data-a="pick" data-id="${d.id}"><span class="grow"><b>${esc(d.name)}</b><small>${plural(deckCards(d.id).length, 'card')}</small></span><span class="chev">${I.plus}</span></button>`).join('')}</div>
    <form id="fPickNew" style="margin-top:16px"><label class="field"><span>Or create a new deck</span><input id="pickName" maxlength="60" placeholder="Deck name" autocomplete="off"></label><button class="btn">Create and add</button></form>`);
}
function addPending(deck) {
  let n = 0; pend.forEach(w => { if (addCard(w, deck)) n++; });
  const d = S.decks.find(x => x.id === deck);
  closeSheet(); toast(n ? `Added ${plural(n, 'card')} to ${d.name}` : `Already in ${d.name}`);
  const b = document.getElementById('addCur'); if (b) b.innerHTML = I.check + ' In cards';
  pend = [];
}

/* ---------- Cards ---------- */
function cardsView() {
  const all = counts(null), due = all.nw + all.lrn + all.rev;
  app.innerHTML = head() + `
  <div class="titlerow"><h2>Flashcards</h2><button class="ghost" data-a="newDeck">${I.plus} New deck</button></div>
  <section class="card">
    <h2>${due ? plural(due, 'card') + ' to study' : 'All caught up'}</h2>
    <p class="sub">${all.total ? countsLine(all) : 'Add words from lessons, or search the HSK list in a deck.'}</p>
    <div style="height:18px"></div>
    <button class="btn acc" data-a="study" data-id="" ${due ? '' : 'disabled'}>Study all decks</button>
  </section>
  <h3 class="sec">Decks</h3>
  <div class="list">${S.decks.map(d => { const c = counts(d.id); return `<button class="row" data-a="deck" data-id="${d.id}"><span class="grow"><b>${esc(d.name)}</b><small>${plural(c.total, 'card')}</small></span>${countsHtml(c)}<span class="chev">${I.chev}</span></button>`; }).join('') || '<p class="empty">No decks yet.</p>'}</div>`;
}
function deckView() {
  const d = S.decks.find(x => x.id === view.id); if (!d) return go('cards');
  const c = counts(d.id), due = c.nw + c.lrn + c.rev, now = Date.now();
  const cs = deckCards(d.id).sort((a, b) => b.added - a.added);
  const when = x => x.state === 'new' ? 'new' : x.due <= now ? 'due' : 'in ' + fmtIvl(x.due - now);
  app.innerHTML = `<div class="top"><button class="x" data-a="tab" data-t="cards" aria-label="Back to decks">${I.back}</button><div style="flex:1"></div>
    <button class="ghost" data-a="renameDeck">Rename</button><button class="ico" data-a="delDeck" aria-label="Delete deck">${I.trash}</button></div>
  <div class="titlerow"><h2>${esc(d.name)}</h2></div>
  <section class="card">
    <h2>${due ? plural(due, 'card') + ' to study' : 'Nothing due'}</h2>
    <p class="sub">${countsLine(c)}</p><div style="height:18px"></div>
    <button class="btn acc" data-a="study" data-id="${d.id}" ${due ? '' : 'disabled'}>Study</button>
    <button class="btn sec" data-a="addWord">${I.plus} Add words</button>
  </section>
  <h3 class="sec">${plural(cs.length, 'card')}</h3>
  <div>${cs.map(x => `<div class="wr"><span class="hz" lang="zh">${esc(x.h)}</span><div class="grow"><b>${esc(x.p)}</b><br><small>${esc(x.f)}</small></div><span class="tag">${when(x)}</span><button class="ico" data-a="delCard" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.h)}">${I.trash}</button></div>`).join('') || '<p class="empty">No cards yet. Tap “Add words”, or add them from a lesson.</p>'}</div>`;
}
function searchSheet() {
  sheet(`<h3>Add words</h3>
    <input class="search" id="q" placeholder="Search hanzi, pinyin or English" autocomplete="off" aria-label="Search the HSK word list">
    <div id="hits" class="list" style="border:0;margin-top:8px"><p class="empty">Searching all ${LEVELS.length} HSK levels…</p></div>
    <details style="margin-top:14px"><summary class="mute" style="cursor:pointer">Create a custom card</summary>
      <form id="fCustom" style="margin-top:12px"><label class="field"><span>Characters</span><input id="cH" maxlength="20" required lang="zh"></label>
      <label class="field"><span>Pinyin</span><input id="cP" maxlength="60"></label><label class="field"><span>Meaning</span><input id="cF" maxlength="120" required></label>
      <button class="btn">Add card</button></form></details>`);
  loadAll().then(() => searchRun(document.getElementById('q')?.value || '')).catch(() => { const h = document.getElementById('hits'); if (h) h.innerHTML = '<p class="warn">Could not load the word list.</p>'; });
}
let hitList = [];
function searchRun(q) {
  const box = document.getElementById('hits'); if (!box) return;
  const all = LEVELS.flatMap(l => DATA[l[0]] || []);
  q = q.trim();
  if (!q) { box.innerHTML = '<p class="empty">Type a word to search 10,940 HSK words.</p>'; return; }
  const t = toneless(q), ql = q.toLowerCase(), cjk = /[\u3400-\u9fff]/.test(q);
  const score = w => cjk ? (w.h === q ? 0 : w.h.startsWith(q) ? 1 : w.h.includes(q) ? 2 : 9)
    : (toneless(w.p) === t ? 0 : toneless(w.p).startsWith(t) ? 1 : new RegExp('\\b' + ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(w.f.toLowerCase()) ? 2 : w.f.toLowerCase().includes(ql) ? 3 : 9);
  hitList = all.map(w => [score(w), w]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].h.length - b[1].h.length).slice(0, 40).map(x => x[1]);
  const deck = view.id;
  box.innerHTML = hitList.map((w, i) => { const has = !!S.cards[deck + '~' + w.id];
    return `<div class="wr"><span class="hz" lang="zh">${esc(w.h)}</span><div class="grow"><b>${esc(w.p)}</b> <small>· ${lvLabel(w.lv)}</small><br><small>${esc(w.f)}</small></div><button class="ico${has ? ' on' : ''}" data-a="hitAdd" data-i="${i}" aria-label="${has ? 'Added' : 'Add'} ${esc(w.h)}">${has ? I.check : I.plus}</button></div>`; }).join('') || '<p class="empty">No match.</p>';
}

/* ---------- Study (flashcards) ---------- */
function studyView() {
  const c = view.card;
  const k = counts(view.deck || null);
  if (!c) {
    const upcoming = deckCards(view.deck || null).filter(x => x.state !== 'new').sort((a, b) => a.due - b.due)[0];
    app.innerHTML = `<div class="top"><button class="x" data-a="endStudy" aria-label="Close">${I.close}</button></div>
    <div class="res"><h2>All done for now</h2><p class="mute">${plural(view.done, 'card')} reviewed${upcoming ? ' · next card in ' + fmtIvl(Math.max(0, upcoming.due - Date.now())) : ''}</p>
    ${view.lit ? `<div class="streakwin">${I.flame} ${plural(streakNow(), 'day')} streak</div>` : ''}</div>
    <button class="btn" data-a="endStudy">Back to decks</button>`;
    return;
  }
  const shown = view.shown;
  app.innerHTML = `<div class="study"><div class="top"><button class="x" data-a="endStudy" aria-label="Close">${I.close}</button><div style="flex:1"></div>${countsHtml(k)}</div>
  <div class="face" ${shown ? '' : 'data-a="show"'}>
    <div class="big hz" lang="zh">${esc(c.h)}</div>
    ${shown ? `<hr><p class="py">${esc(c.p)}</p><p class="def">${esc(c.f)}</p><button class="say" data-a="say" aria-label="Listen">${I.speak}</button>` : '<p class="mute">Tap to reveal</p>'}
  </div>
  ${shown ? `<div class="grades">${[[1, 'Again', 'again'], [2, 'Hard', ''], [3, 'Good', 'good'], [4, 'Easy', 'easy']].map(([g, l, cl]) =>
    `<button class="g ${cl}" data-a="grade" data-g="${g}">${l}<small>${preview(c, g)}</small></button>`).join('')}</div>`
    : '<div class="reveal"><button class="btn" data-a="show">Show answer</button></div>'}</div>`;
  if (shown) say(c.h);
}
function startStudy(deck) { view = { name: 'study', deck, done: 0, shown: false, lit: false }; view.card = nextCard(deck); render(); window.scrollTo(0, 0); }
function grade(g) {
  const c = view.card; if (!c) return;
  const wasNew = c.state === 'new';
  schedule(c, g);
  const d = daily(); if (wasNew) d.nw[c.deck] = (d.nw[c.deck] || 0) + 1; d.rev++;
  if (d.rev >= 10 && markActive()) { view.lit = true; toast(`${plural(streakNow(), 'day')} streak`); }
  save();
  view.done++; view.shown = false; view.card = nextCard(view.deck || null); render();
}

/* ---------- Profile ---------- */
function meView() {
  const s = streakNow(), lit = S.streak.last === today();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const lessons = Object.keys(S.lessons).length, seen = Object.keys(S.words).length;
  app.innerHTML = head() + `
  <section class="card">
    <div class="streak"><span class="ic">${I.flame.replace('width="20" height="20"', 'width="52" height="52"')}</span><div><div class="big">${s}</div><div class="mute">day streak · best ${S.streak.best}</div></div></div>
    <p class="sub" style="margin-top:12px">${lit ? 'Today’s flame is lit. See you tomorrow.' : 'Finish a lesson or review 10 cards today to keep your flame.'}</p>
    <div class="week">${days.map(d => { const k = dstr(d); return `<div>${'SMTWTFS'[d.getDay()]}<i class="${S.active.includes(k) ? 'on' : ''}${k === today() ? ' today' : ''}"></i></div>`; }).join('')}</div>
  </section>
  <div class="nums" style="margin-top:0"><div><b>${S.xp.toLocaleString('en')}</b><span>XP</span></div><div><b>${seen.toLocaleString('en')}</b><span>words practised</span></div><div><b>${lessons}</b><span>lessons done</span></div><div><b>${Object.keys(S.cards).length}</b><span>flashcards</span></div></div>
  <h3 class="sec">Settings</h3>
  <div class="set"><div class="grow">Voice<div id="vline">${voiceLine()}</div></div><button class="ghost" data-a="testVoice">${I.speak} Test</button></div>
  <div class="set"><label class="grow" for="rate">Speech speed<small>${Math.round(S.rate * 100)}%</small></label><input type="range" id="rate" min="0.5" max="1.1" step="0.05" value="${S.rate}"></div>
  <div class="set"><label class="grow" for="npd">New cards per day<small>Per deck, like Anki</small></label><input type="number" id="npd" min="1" max="200" value="${S.newPerDay}"></div>
  <div class="set"><div class="grow">Backup<small>Copy your progress, or restore it on another device</small></div><button class="ghost" data-a="backup">Copy</button><button class="ghost" data-a="restore">Restore</button></div>
  <div class="set"><div class="grow">Reset<small>Erase all progress, decks and cards</small></div><button class="ghost" data-a="reset" style="color:var(--acc)">Reset</button></div>
  <p class="credits">Word lists: HSK 3.0 syllabus (Nov 2025), via <a href="https://github.com/krmanik/HSK-3.0-words-list">krmanik/HSK-3.0-words-list</a>. Definitions: <a href="https://cc-cedict.org/wiki/">CC-CEDICT</a> (CC BY-SA 4.0).</p>`;
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, d = b.dataset;
  switch (a) {
    case 'tab': G = null; go(d.t); break;
    case 'level': S.level = d.l; save(); view = { name: 'learn' }; render(); break;
    case 'moreLessons': view.show = +d.n; render(); break;
    case 'play': play(+d.i); break;
    case 'quit': G = null; go('learn'); break;
    case 'tap': tap(+d.k); break;
    case 'next': nextWord(); break;
    case 'say': { const w = G?.cur?.w || view.card; if (w) say(w.h); break; }
    case 'addCur': if (G?.cur) pickDeck([G.cur.w]); break;
    case 'addMiss': pickDeck(view.miss); break;
    case 'pick': addPending(d.id); break;
    case 'newDeck': sheet(`<h3>New deck</h3><form id="fNew"><label class="field"><span>Name</span><input id="deckName" maxlength="60" placeholder="e.g. Food, HSK 4 tricky words" autocomplete="off"></label><button class="btn">Create deck</button></form>`); break;
    case 'deck': go('deck', { id: d.id }); break;
    case 'renameDeck': { const dk = S.decks.find(x => x.id === view.id); sheet(`<h3>Rename deck</h3><form id="fRen"><label class="field"><span>Name</span><input id="renName" maxlength="60" value="${esc(dk.name)}" autocomplete="off"></label><button class="btn">Save</button></form>`); break; }
    case 'delDeck': { const dk = S.decks.find(x => x.id === view.id); sheet(`<h3>Delete “${esc(dk.name)}”?</h3><p class="mute">Its ${plural(deckCards(dk.id).length, 'card')} and their review history will be deleted. This can’t be undone.</p><button class="btn acc" data-a="delDeckYes">Delete deck</button><button class="btn sec" data-a="closeSheet">Cancel</button>`); break; }
    case 'delDeckYes': { const id = view.id; deckCards(id).forEach(c => delete S.cards[c.id]); S.decks = S.decks.filter(x => x.id !== id); if (!S.decks.length) S.decks.push({ id: 'd1', name: 'My words' }); if (S.lastDeck === id) S.lastDeck = S.decks[0].id; save(); go('cards'); toast('Deck deleted'); break; }
    case 'delCard': delete S.cards[d.id]; save(); render(); break;
    case 'addWord': searchSheet(); break;
    case 'hitAdd': { const w = hitList[+d.i]; if (w && addCard(w, view.id)) { b.classList.add('on'); b.innerHTML = I.check; render(); } break; }
    case 'study': startStudy(d.id || ''); break;
    case 'show': if (view.name === 'study' && view.card) { view.shown = true; render(); } break;
    case 'grade': grade(+d.g); break;
    case 'endStudy': go(view.deck ? 'deck' : 'cards', view.deck ? { id: view.deck } : {}); break;
    case 'testVoice': say('你好，我们一起学习汉语吧。'); break;
    case 'backup': { const txt = JSON.stringify(S); const done = () => toast('Backup copied');
      try { navigator.clipboard.writeText(txt).then(done, () => sheet(`<h3>Your backup</h3><p class="mute">Copy this text and keep it somewhere safe.</p><label class="field"><textarea readonly>${esc(txt)}</textarea></label>`)); }
      catch (err) { sheet(`<h3>Your backup</h3><label class="field"><textarea readonly>${esc(txt)}</textarea></label>`); } break; }
    case 'restore': sheet(`<h3>Restore backup</h3><p class="mute">Paste a backup. It replaces all progress on this device.</p><form id="fRestore"><label class="field"><textarea id="restoreTxt" placeholder="Paste backup text"></textarea></label><button class="btn">Restore</button></form>`); break;
    case 'reset': sheet(`<h3>Erase everything?</h3><p class="mute">Lessons, streak, decks and cards will be deleted from this device. This can’t be undone.</p><button class="btn acc" data-a="resetYes">Erase all progress</button><button class="btn sec" data-a="closeSheet">Cancel</button>`); break;
    case 'resetYes': S = fresh(); save(); go('learn'); toast('Progress erased'); break;
    case 'closeSheet': closeSheet(); break;
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.id, v = id => (document.getElementById(id)?.value || '').trim();
  if (f === 'fNew') { const dk = newDeck(v('deckName') || 'New deck'); closeSheet(); go('deck', { id: dk.id }); }
  else if (f === 'fRen') { const dk = S.decks.find(x => x.id === view.id); if (dk && v('renName')) { dk.name = v('renName').slice(0, 60); save(); } closeSheet(); render(); }
  else if (f === 'fPickNew') { const dk = newDeck(v('pickName') || 'New deck'); addPending(dk.id); }
  else if (f === 'fCustom') { const h = v('cH'), fm = v('cF'); if (h && fm) { addCard({ h, p: v('cP'), f: fm, id: 'custom|' + h + '|' + v('cP') }, view.id); closeSheet(); render(); toast('Card added'); } }
  else if (f === 'fRestore') {
    try { const o = JSON.parse(v('restoreTxt')); if (!o || !Array.isArray(o.decks) || typeof o.cards !== 'object') throw 0;
      S = Object.assign(fresh(), o); save(); closeSheet(); go('learn'); toast('Backup restored'); }
    catch (err) { toast('That backup could not be read'); }
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') searchRun(e.target.value);
  if (e.target.id === 'rate') { S.rate = +e.target.value; save(); const s = e.target.closest('.set')?.querySelector('small'); if (s) s.textContent = Math.round(S.rate * 100) + '%'; }
  if (e.target.id === 'npd') { const n = Math.round(+e.target.value); if (n >= 1 && n <= 200) { S.newPerDay = n; save(); } }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.ov')) { closeSheet(); return; }
  if (document.querySelector('.ov') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (view.name === 'study' && view.card) {
    if (!view.shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); view.shown = true; render(); }
    else if (view.shown && /^[1-4]$/.test(e.key)) grade(+e.key);
    else if (view.shown && e.key === ' ') { e.preventDefault(); grade(3); }
  }
});

/* ---------- boot ---------- */
function boot(hot) {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') S = Object.assign(fresh(), s); } catch (e) {}
  if (hot && hot.S && (hot.S.xp || 0) >= (S.xp || 0)) S = Object.assign(fresh(), hot.S);
  if (!LEVELS.some(l => l[0] === S.level)) S.level = '1';
  render();
}
window.claude?.hot?.snapshot?.(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

// expose internals for tests (harmless in the browser)
window.__HL = { schedule, fmtIvl, markActive, streakNow, get S() { return S; }, set S(v) { S = v; } };
})();
