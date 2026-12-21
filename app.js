// Deniz — osobna aplikacija za turski vokabular (B2+), hrvatski prijevodi
'use strict';
const APP_V = '1.3';

/* ---------- lekcije ---------- */
const DAYS = [];
(() => {
  let content = [];
  LESSONS.forEach((L, k) => {
    const n = k + 1;
    if (L.c) {
      const src = content.slice(-3);
      DAYS.push({ n, c: 1, t: 'Spajanje: ' + src.map(x => DAYS[x - 1].t.split(' ')[0].toLowerCase()).join(', '), w: [], src });
    } else { DAYS.push({ n, t: L.t, w: L.w, c: 0 }); content.push(n); }
  });
})();
const TOTAL = DAYS.length;

/* ---------- stanje ---------- */
const KEY = 'deniz';
const INT = [1, 2, 4, 8, 16, 32, 64];
const DEF = { done: {}, srs: {}, xp: 0, streak: { last: null, n: 0 }, set: { slow: false, auto: true } };
let st;
try { st = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { st = structuredClone(DEF); }
st.set = Object.assign({}, DEF.set, st.set);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);

let view = 'home', viewDay = null, S = null, dictQ = '';

/* ---------- pomoćno ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const low = s => String(s).toLocaleLowerCase('tr');
const plain = s => s.replace(/[{}]/g, '');
const tgt = s => (/\{([^}]+)\}/.exec(s) || [, ''])[1];
const hiLine = s => esc(s).replace(/\{([^}]+)\}/, '<mark>$1</mark>');
const gapLine = (s, fill, cls) => esc(s).replace(/\{([^}]+)\}/, fill ? `<mark class="${cls || ''}">${esc(fill)}</mark>` : '<span class="gap">&nbsp;</span>');
const fold = s => low(s).replace(/ı/g, 'i').replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '');
const normS = s => fold(s).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const cleanT = s => low(s).replace(/[.,!?;:"'’()]/g, ' ').replace(/\s+/g, ' ').trim();
const toks = s => plain(s).split(' ');
function item(id) {
  const m = /^w(\d+)_(\d+)$/.exec(id); if (!m) return null;
  const d = DAYS[+m[1] - 1]; if (!d || !d.w[+m[2]]) return null;
  const w = d.w[+m[2]];
  return { id, day: d.n, i: +m[2], tr: w[0], gov: w[1], hr: w[2], s: w[3], sh: w[4] };
}
const idsOf = n => DAYS[n - 1].w.map((w, i) => `w${n}_${i}`);
const nextDay = () => { for (const d of DAYS) if (st.done[d.n] == null) return d.n; return null; };
const dueIds = () => Object.keys(st.srs).filter(id => st.srs[id].d <= today() && item(id));
const learnedIds = () => DAYS.filter(d => st.done[d.n] != null && !d.c).flatMap(d => idsOf(d.n));
const allWords = () => DAYS.filter(d => !d.c).flatMap(d => idsOf(d.n));
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };

const I = {
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg>',
  kb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  wave: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 13c3-3 5-3 8 0s5 3 8 0 5-3 8 0"/><path d="M4 20c3-3 5-3 8 0s5 3 8 0 5-3 8 0"/></svg>',
};

/* ---------- glas ---------- */
let trVoice = null;
function pickVoice() {
  const all = speechSynthesis.getVoices();
  if (!all.length) return; // Android ponekad privremeno vrati prazan popis: zadrži prethodni glas
  const vs = all.filter(v => /^tr/i.test(v.lang.replace('_', '-')));
  const v = vs.find(v => /google/i.test(v.name)) || vs[0] || null;
  if (v || !trVoice) trVoice = v;
}
const voiceNote = () => trVoice ? trVoice.name : 'Nije pronađen poseban turski glas. Koristit će se zadani glas sustava; ako ne zvuči turski, na telefonu: Postavke → Pretvaranje teksta u govor → instaliraj turski.';
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = () => { pickVoice(); const el = $('#vname'); if (el && el.textContent !== voiceNote()) el.textContent = voiceNote(); };
}
// iPhone/Safari: izgovor mora prvi put krenuti iz dodira, a speak() odmah nakon cancel() zna ostati nijem
let ttsUnlocked = false;
function unlockTTS() {
  if (ttsUnlocked || !('speechSynthesis' in window)) return;
  ttsUnlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'tr-TR'; speechSynthesis.speak(u); } catch (e) {}
}
['touchend', 'click'].forEach(ev => document.addEventListener(ev, unlockTTS, true));
function say(text, rate) {
  if (!('speechSynthesis' in window)) return;
  const ss = speechSynthesis;
  const go = () => {
    const u = new SpeechSynthesisUtterance(plain(text));
    u.lang = 'tr-TR'; if (trVoice) try { u.voice = trVoice; } catch (e) {}
    u.rate = rate || (st.set.slow ? 0.65 : 0.92);
    try { ss.resume(); } catch (e) {}
    ss.speak(u);
  };
  if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(go, 120); } else go();
}

/* ---------- prepoznavanje govora ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function listen(onDone) {
  if (!SR) { onDone(null, 'nosupport'); return; }
  try { speechSynthesis.cancel(); } catch (e) {}
  rec = new SR(); rec.lang = 'tr-TR'; rec.interimResults = false; rec.maxAlternatives = 5;
  let got = false;
  rec.onresult = e => { got = true; const r = e.results[0]; const alts = []; for (let i = 0; i < r.length; i++) alts.push(r[i].transcript); onDone(alts); };
  rec.onerror = e => { got = true; onDone(null, e.error); };
  rec.onend = () => { rec = null; if (!got) onDone([], 'nospeech'); };
  try { rec.start(); } catch (e) { rec = null; onDone(null, 'start'); }
}
function lcs(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let prev = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) { const cur = [0]; for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]); prev = cur; }
  return prev[n];
}
function sim(a, b) { const x = normS(a).replace(/ /g, ''), y = normS(b).replace(/ /g, ''); return x && y ? 2 * lcs(x, y) / (x.length + y.length) : 0; }
const bestSim = (alts, ref) => Math.max(0, ...(alts || []).map(a => sim(a, ref)));

/* ---------- SRS i napredak ---------- */
function grade(id, ok) {
  const t = today(), c = st.srs[id] || { b: 0, d: t };
  if (ok) { c.b = Math.min(c.b + 1, INT.length - 1); c.d = t + INT[c.b]; } else { c.b = 0; c.d = t + 1; }
  st.srs[id] = c;
}
function touchStreak() { const t = today(), s = st.streak; if (s.last === t) return; s.n = s.last === t - 1 ? s.n + 1 : 1; s.last = t; }
const streakNow = () => (st.streak.last >= today() - 1 ? st.streak.n : 0);

/* ---------- sesije ---------- */
function startLesson(n, practice) {
  const d = DAYS[n - 1], steps = [{ t: 'intro' }];
  if (!d.c) {
    const ids = idsOf(n);
    ids.forEach(id => steps.push({ t: 'learn', id }));
    shuffle(ids).forEach(id => steps.push({ t: 'quiz', id, pool: ids }));
    shuffle(ids).forEach(id => steps.push({ t: 'cloze', id, pool: ids }));
    shuffle(ids).slice(0, 3).forEach(id => steps.push({ t: 'type', id }));
    const rest = shuffle(ids);
    rest.slice(0, 2).forEach(id => steps.push({ t: 'build', id }));
    rest.slice(2, 4).forEach(id => steps.push({ t: 'speak', id }));
  } else {
    const ids = d.src.flatMap(idsOf), pick = shuffle(ids);
    pick.slice(0, 6).forEach(id => steps.push({ t: 'cloze', id, pool: ids }));
    pick.slice(6, 10).forEach(id => steps.push({ t: 'type', id }));
    pick.slice(10, 13).forEach(id => steps.push({ t: 'build', id }));
    pick.slice(13, 16).forEach(id => steps.push({ t: 'speak', id }));
  }
  S = { kind: 'lesson', day: n, practice: !!practice, steps, i: 0, ui: {}, ok: 0, total: 0, xp: 0, retried: {} };
  view = 'sess'; render(); afterRender();
}
function startReview() {
  const ids = shuffle(dueIds()).slice(0, 25);
  if (!ids.length) { toast('Nema ništa za ponavljanje'); return; }
  const steps = ids.map(id => {
    const b = st.srs[id].b % 3, it = item(id);
    const pool = idsOf(it.day);
    return b === 0 ? { t: 'type', id } : b === 1 ? { t: 'cloze', id, pool } : { t: 'speak', id };
  });
  S = { kind: 'review', steps, i: 0, ui: {}, ok: 0, total: 0, xp: 0, retried: {}, graded: {} };
  view = 'sess'; render(); afterRender();
}
function result(ok) {
  const step = S.steps[S.i];
  if (step.id && !S.retried[S.i]) {
    S.total++; if (ok) { S.ok++; S.xp += 10; }
    if (S.kind === 'review' && !S.graded[step.id]) { grade(step.id, ok); S.graded[step.id] = 1; }
  }
  if (!ok && !S.retried[S.i]) { S.steps.push(Object.assign({}, step)); S.retried[S.steps.length - 1] = 1; }
}
function next() {
  if (rec) try { rec.abort(); } catch (e) {}
  S.i++; S.ui = {};
  if (S.i >= S.steps.length) return finish();
  render(); afterRender(); window.scrollTo(0, 0);
}
function finish() {
  st.xp += S.xp;
  if (S.kind === 'lesson' && !S.practice) {
    const t = today(); st.done[S.day] = t;
    idsOf(S.day).forEach(id => { if (!st.srs[id]) st.srs[id] = { b: 0, d: t + 1 }; });
  }
  touchStreak(); save();
  S.finished = true; render(); window.scrollTo(0, 0);
}
function quit() { if (rec) try { rec.abort(); } catch (e) {} S = null; view = 'home'; render(); }
function afterRender() {
  if (!S || S.finished) return;
  const step = S.steps[S.i];
  if (step.t === 'type') { const el = $('#inp'); if (el) setTimeout(() => el.focus(), 60); }
  if (!st.set.auto) return;
  if (step.t === 'learn' || step.t === 'quiz') setTimeout(() => say(item(step.id).tr), 250);
}

/* ---------- prikaz sesije ---------- */
const KEYS = ['ç', 'ğ', 'ı', 'İ', 'ö', 'ş', 'ü', 'â'];
const keysRow = () => `<div class="keys">${KEYS.map(k => `<button class="key" data-a="key" data-ch="${k}">${k}</button>`).join('')}</div>`;
function sessView() {
  if (S.finished) {
    const pct = S.total ? Math.round(100 * S.ok / S.total) : 100;
    const title = S.kind === 'review' ? 'Ponavljanje gotovo' : `Lekcija ${S.day} gotova`;
    return `<div class="stage" style="justify-content:center;text-align:center;padding-top:calc(30px + env(safe-area-inset-top))">
      <div class="done-big">Aferin!</div>
      <div class="note" style="margin:6px 0 18px">bravo, svaka čast</div>
      <div class="mid">${title}</div>
      <div class="row" style="margin:18px 0">
        <div class="card" style="margin:0;padding:14px 8px"><div class="mid">${pct}%</div><div class="note">točno</div></div>
        <div class="card" style="margin:0;padding:14px 8px"><div class="mid">+${S.xp}</div><div class="note">XP</div></div>
        <div class="card" style="margin:0;padding:14px 8px"><div class="mid">${streakNow()}</div><div class="note">dana zaredom</div></div>
      </div>
      <div class="spacer"></div>
      <div class="acts"><button class="btn blue" data-a="quit">Natrag</button></div></div>`;
  }
  const step = S.steps[S.i], u = S.ui;
  const prog = Math.round(100 * S.i / S.steps.length);
  const d = S.day ? DAYS[S.day - 1] : null;
  const W = step.id ? item(step.id) : null;
  let body = '';

  if (step.t === 'intro') {
    const cnt = d.c ? '' : `${d.w.length} ${plural(d.w.length, 'nova riječ', 'nove riječi', 'novih riječi')}`;
    body = `<div class="lbl">Lekcija ${d.n} od ${TOTAL}</div><div class="big">${esc(d.c ? 'Spajanje' : d.t)}</div>
      ${d.c ? `<p class="lead">Bez novih riječi. Riječi iz lekcija ${d.src.join(', ')} slažeš u rečenice, tipkaš i izgovaraš.</p>`
        : `<p class="lead">${cnt}. Svaku riječ upoznaš u rečenici, a onda je prepoznaješ, umećeš u rečenice, tipkaš i izgovaraš.</p>
           <div class="card chips">${d.w.map(w => `<span class="wchip">${esc(w[0])}</span>`).join('')}</div>`}
      <div class="spacer"></div><div class="acts"><button class="btn blue" data-a="next">Kreni</button></div>`;
  }
  else if (step.t === 'learn') {
    body = `<div class="lbl">Nova riječ</div><div class="big">${esc(W.tr)}</div>
      ${W.gov ? `<span class="gov">${esc(W.gov)}</span>` : ''}<div class="hr">${esc(W.hr)}</div>
      <div class="icons"><button class="ic" data-a="say" aria-label="Izgovori">${I.spk}</button>${SR ? `<button class="ic ${u.rec ? 'rec' : ''}" data-a="mic" aria-label="Ponovi naglas">${I.mic}</button>` : ''}</div>
      ${speakFb(0.6)}
      <div class="excard"><div class="exs">${hiLine(W.s)}</div><div class="exh">${esc(W.sh)}</div>
        <button class="mini" data-a="saysent" aria-label="Izgovori rečenicu">${I.spk}</button></div>
      <div class="spacer"></div><div class="acts"><button class="btn" data-a="next">Dalje</button></div>`;
  }
  else if (step.t === 'quiz') {
    if (!u.opts) {
      const own = step.pool.filter(x => x !== step.id).map(x => item(x).hr);
      const extra = shuffle(allWords().map(x => item(x).hr).filter(h => h !== W.hr && !own.includes(h)));
      u.opts = shuffle([W.hr, ...shuffle(own).slice(0, 2), ...extra.slice(0, 1)]);
    }
    body = `<div class="lbl">Što znači?</div><div class="big">${esc(W.tr)}</div>
      <div class="icons"><button class="ic" data-a="say" aria-label="Izgovori">${I.spk}</button></div>
      <div>${u.opts.map((o, k) => {
        let c = ''; if (u.choice != null) { if (o === W.hr) c = 'ok'; else if (k === u.choice) c = 'bad'; }
        return `<button class="opt ${c}" data-a="pick" data-k="${k}" ${u.choice != null ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>
      <div class="spacer"></div>${u.choice != null ? '<div class="acts"><button class="btn" data-a="next">Dalje</button></div>' : ''}`;
  }
  else if (step.t === 'cloze') {
    if (!u.opts) {
      const others = shuffle(step.pool.filter(x => x !== step.id)).slice(0, 3).map(x => tgt(item(x).s));
      u.opts = shuffle([tgt(W.s), ...others]);
    }
    const right = tgt(W.s);
    body = `<div class="lbl">Popuni rečenicu</div>
      <div class="sent">${u.choice != null ? gapLine(W.s, right, 'ok') : gapLine(W.s)}</div>
      <div class="hr" style="font-size:16px;margin-bottom:14px">${esc(W.sh)}</div>
      <div>${u.opts.map((o, k) => {
        let c = ''; if (u.choice != null) { if (o === right) c = 'ok'; else if (k === u.choice) c = 'bad'; }
        return `<button class="opt ${c}" data-a="pickc" data-k="${k}" ${u.choice != null ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>
      ${u.choice != null ? `<div class="icons"><button class="ic" data-a="saysent" aria-label="Izgovori rečenicu">${I.spk}</button></div>` : ''}
      <div class="spacer"></div>${u.choice != null ? '<div class="acts"><button class="btn" data-a="next">Dalje</button></div>' : ''}`;
  }
  else if (step.t === 'type') {
    body = `<div class="lbl">Napiši na turskom</div><div class="mid">${esc(W.hr)}</div>
      ${u.checked ? '' : `<input id="inp" class="inp" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="turska riječ" value="${esc(u.inp || '')}">${keysRow()}`}
      ${u.checked ? `<div class="fb ${u.ok ? 'ok' : 'bad'}"><b>${u.ok ? (u.near ? 'Prihvaćeno, ali pazi na slova:' : 'Točno!') : 'Ne baš. Točno je:'}</b>
          <div class="ans">${esc(W.tr)}${W.gov ? ` <span class="gov">${esc(W.gov)}</span>` : ''}</div>
          ${!u.ok && u.inp ? `<div class="heard">Napisao si: ${esc(u.inp)}</div>` : ''}</div>
        <div class="excard" style="margin-top:12px"><div class="exs">${hiLine(W.s)}</div><div class="exh">${esc(W.sh)}</div>
        <button class="mini" data-a="saysent" aria-label="Izgovori rečenicu">${I.spk}</button></div>` : ''}
      <div class="spacer"></div><div class="acts">${u.checked ? '<button class="btn" data-a="next">Dalje</button>'
        : '<button class="btn blue" data-a="checkt">Provjeri</button><button class="btn ghost" data-a="giveup">Ne znam</button>'}</div>`;
  }
  else if (step.t === 'build') {
    if (!u.tiles) {
      const tk = toks(W.s), lowT = tk.map(low);
      const maxDay = S.day || Math.max(1, ...Object.keys(st.done).map(Number));
      const pool = [...new Set(DAYS.slice(0, maxDay).flatMap(x => x.w.flatMap(w => toks(w[3]))))].filter(x => !lowT.includes(low(x)));
      u.tiles = shuffle(tk.concat(shuffle(pool).slice(0, 2))); u.picked = [];
    }
    const ans = u.picked.map(k => u.tiles[k]);
    body = `<div class="lbl">Složi rečenicu</div><div class="mid">${esc(W.sh)}</div>
      <div class="slots">${u.picked.map((k, p) => `<button class="tile" data-a="unpick" data-p="${p}" ${u.checked ? 'disabled' : ''}>${esc(u.tiles[k])}</button>`).join('')}</div>
      <div class="tiles">${u.tiles.map((t, k) => `<button class="tile ${u.picked.includes(k) ? 'used' : ''}" data-a="tap" data-k="${k}" ${u.checked ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>
      ${u.checked ? `<div class="fb ${u.ok ? 'ok' : 'bad'}"><b>${u.ok ? 'Točno!' : 'Ne baš. Točno je:'}</b><div class="ans">${esc(plain(W.s))}</div></div>
        <div class="icons"><button class="ic" data-a="saysent" aria-label="Izgovori rečenicu">${I.spk}</button></div>` : ''}
      <div class="spacer"></div><div class="acts">${u.checked ? '<button class="btn" data-a="next">Dalje</button>'
        : `<button class="btn blue" data-a="check" ${ans.length ? '' : 'disabled'}>Provjeri</button>`}</div>`;
  }
  else if (step.t === 'speak') {
    const done = u.ok || u.revealed;
    body = `<div class="lbl">Reci ili napiši na turskom</div><div class="mid">${esc(W.sh)}</div>
      <div class="hint">Riječ: <b>${esc(W.tr)}</b> · ${esc(W.hr)}</div>
      ${done ? `<div class="fb ${u.ok ? 'ok' : 'bad'}"><b>${u.ok ? (u.score >= 0.9 ? 'Odlično!' : 'Prihvaćeno! Točna rečenica:') : 'Odgovor:'}</b><div class="ans">${esc(plain(W.s))}</div>
          ${u.heard && !(u.score >= 0.9) ? `<div class="heard">${u.typed ? 'Napisao si' : 'Čuo sam'}: ${esc(u.heard)}</div>` : ''}</div>
        <div class="icons"><button class="ic" data-a="saysent" aria-label="Izgovori rečenicu">${I.spk}</button></div>` : `
        <div class="modes"><button class="mode ${u.mode !== 'kb' ? 'on' : ''}" data-a="mode" data-v="mic">${I.mic}Glas</button><button class="mode ${u.mode === 'kb' ? 'on' : ''}" data-a="mode" data-v="kb">${I.kb}Tipkanje</button></div>
        ${u.mode === 'kb' ? `<textarea id="inp" class="inp area" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Napiši rečenicu na turskom">${esc(u.inp || '')}</textarea>${keysRow()}${typeMsg()}`
          : `<div class="icons" style="justify-content:center;margin:22px 0 10px"><button class="ic ${u.rec ? 'rec' : ''}" style="width:84px;height:84px" data-a="mic" aria-label="Mikrofon">${I.mic}</button></div>
        <p class="note" style="text-align:center">${u.rec ? 'Slušam…' : SR ? 'Dodirni mikrofon i izgovori rečenicu' : 'Mikrofon nije podržan u ovom pregledniku. Prebaci na tipkanje.'}</p>${speakMsg(0.75)}`}`}
      <div class="spacer"></div><div class="acts">
      ${u.ok ? '<button class="btn" data-a="next">Dalje</button>'
        : u.revealed ? '<div class="grade"><button class="btn ghost" data-a="self" data-v="0">Nisam znao</button><button class="btn" data-a="self" data-v="1">Znao sam</button></div>'
        : `${u.mode === 'kb' ? '<button class="btn blue" data-a="checks">Provjeri</button>' : ''}<button class="btn ghost" data-a="reveal">Pokaži odgovor</button>`}</div>`;
  }
  return `<div class="sess-top"><button class="x" data-a="quit" aria-label="Zatvori">×</button><div class="bar"><i style="width:${prog}%"></i></div></div>
    <div class="stage">${body}</div>`;
}
function speakFb(th) {
  const u = S.ui; if (u.rec) return '<p class="note">Slušam…</p>';
  if (u.score == null) return speakMsg(th);
  return u.score >= th ? `<div class="fb ok"><b>${u.score >= 0.85 ? 'Odlično izgovoreno!' : 'Dobro, prepoznato.'}</b></div>` : speakMsg(th);
}
function speakMsg(th) {
  const u = S.ui;
  if (u.err === 'not-allowed' || u.err === 'service-not-allowed') return '<div class="fb bad"><b>Mikrofon je blokiran.</b>Dopusti ga u postavkama preglednika.</div>';
  if (u.err === 'nospeech' || u.err === 'no-speech') return '<div class="fb bad"><b>Nisam ništa čuo.</b>Pokušaj ponovno, malo glasnije.</div>';
  if (u.err && u.err !== 'nosupport') return `<div class="fb bad"><b>Greška mikrofona</b>${esc(u.err)}</div>`;
  if (u.score != null && u.score < th) return `<div class="fb bad"><b>Još ne. Pokušaj ponovno.</b>${u.heard ? `<div class="heard">Čuo sam: ${esc(u.heard)}</div>` : ''}</div>`;
  return '';
}
function typeMsg() {
  const u = S.ui;
  if (u.tscore == null) return '';
  return `<div class="fb bad"><b>Još nije to.</b>Pokušaj ispraviti ili otkrij odgovor.</div>`;
}

/* ---------- glavni ekrani ---------- */
function homeView() {
  const nd = nextDay(), due = dueIds().length, lw = learnedIds().length, total = allWords().length;
  let html = `<div class="top"><div class="brand"><div class="logo">${I.wave}</div>Deniz</div>
    <div class="stats"><span class="chip">${streakNow()} ${plural(streakNow(), 'dan', 'dana', 'dana')}</span><span class="chip">${st.xp} XP</span></div></div>`;
  if (due) html += `<div class="card hero"><div class="k">Ponavljanje</div><h2>${due} ${plural(due, 'riječ čeka', 'riječi čekaju', 'riječi čeka')}</h2>
    <div class="f">Najprije ponovi, onda nova lekcija.</div><button class="btn blue" data-a="review">Ponovi sada</button></div>`;
  if (nd) {
    const d = DAYS[nd - 1];
    html += `<div class="card hero"><div class="k">Lekcija ${nd} / ${TOTAL}${d.c ? ' · spajanje' : ''}</div><h2>${esc(d.c ? 'Spajanje' : d.t)}</h2>
      <div class="f">${d.c ? 'Rečenice iz lekcija ' + d.src.join(', ') : esc(d.w.map(w => w[0]).join(' · '))}</div>
      <button class="btn ${due ? '' : 'blue'}" data-a="lesson" data-n="${nd}">Započni lekciju</button></div>`;
  } else {
    html += `<div class="card hero"><div class="k">Sve lekcije</div><h2>Tebrikler!</h2><div class="f">Sve je prijeđeno. Ponavljaj svaki dan da riječi ostanu.</div></div>`;
  }
  html += `<div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>Naučene riječi</b><span class="note">${lw} / ${total}</span></div>
    <div class="bar"><i style="width:${100 * lw / total}%"></i></div></div>
    <div class="sec">${TOTAL} lekcija</div><div class="days">${DAYS.map(d => {
      const c = st.done[d.n] != null ? 'done' : d.n === nd ? 'cur' : 'lock';
      return `<button class="day ${c} ${d.c ? 'combo' : ''}" data-a="day" data-n="${d.n}" aria-label="Lekcija ${d.n}">${d.c ? '≈' : d.n}</button>`;
    }).join('')}</div>`;
  return html;
}
function dayView() {
  const d = DAYS[viewDay - 1], ok = st.done[d.n] != null || d.n === nextDay();
  const words = d.c ? d.src.flatMap(idsOf) : idsOf(d.n);
  return `<div class="top"><button class="x" data-a="home" aria-label="Natrag">‹</button><div class="brand" style="font-size:20px">${d.n}. ${esc(d.c ? 'Spajanje' : d.t)}</div></div>
    ${d.c ? `<p class="note">Lekcija spajanja: miješaju se riječi iz lekcija ${d.src.join(', ')}.</p>` : ''}
    <div class="card" style="padding:4px 16px">${words.map(id => wordRow(item(id), true)).join('')}</div>
    ${ok ? `<button class="btn blue" data-a="lesson" data-n="${d.n}" data-p="${st.done[d.n] != null ? 1 : 0}">${st.done[d.n] != null ? 'Ponovi lekciju' : 'Započni lekciju'}</button>` : '<p class="note">Ova se lekcija otključava kad završiš prethodne.</p>'}`;
}
function wordRow(W, withSent) {
  return `<div class="ex"><div class="t"><div class="r">${esc(W.tr)}${W.gov ? ` <span class="gov sm">${esc(W.gov)}</span>` : ''}</div><div class="h">${esc(W.hr)}</div>
    ${withSent ? `<div class="s">${hiLine(W.s)}</div><div class="h">${esc(W.sh)}</div>` : ''}</div>
    <button class="mini" data-a="sayid" data-id="${W.id}" aria-label="Izgovori">${I.spk}</button></div>`;
}
function dictView() {
  const q = fold(dictQ.trim());
  const all = learnedIds().map(item);
  const list = all.filter(W => !q || fold(W.tr).includes(q) || fold(W.hr).includes(q));
  return `<div class="top"><div class="brand">Rječnik</div><div class="stats"><span class="chip">${all.length} riječi</span></div></div>
    <input class="search" id="q" placeholder="Traži (turski ili hrvatski)" value="${esc(dictQ)}">
    ${all.length ? `<div class="card" style="padding:4px 16px">${list.map(W => wordRow(W, true)).join('') || '<p class="note">Nema rezultata.</p>'}</div>`
      : '<p class="note">Ovdje će se skupljati riječi iz završenih lekcija.</p>'}`;
}
function setView() {
  const seg = (k, a, b, inv) => `<div class="seg"><button class="${!!st.set[k] === !!inv ? 'on' : ''}" data-a="set" data-k="${k}" data-v="${inv ? 1 : 0}">${a}</button><button class="${!!st.set[k] !== !!inv ? 'on' : ''}" data-a="set" data-k="${k}" data-v="${inv ? 0 : 1}">${b}</button></div>`;
  return `<div class="top"><div class="brand">Postavke</div></div>
    <div class="card">
      <div class="set"><div><b>Brzina izgovora</b></div>${seg('slow', 'Normalno', 'Sporo')}</div>
      <div class="set"><div><b>Automatski izgovor</b><div class="note">Riječ se izgovori čim se pojavi</div></div>${seg('auto', 'Da', 'Ne', true)}</div>
      <div class="set"><div><b>Turski glas</b><div class="note" id="vname">${esc(voiceNote())}</div></div><button class="btn small ghost" data-a="test">Probaj</button></div>
      <div class="set"><div><b>Mikrofon</b><div class="note">${SR ? 'Prepoznavanje govora je dostupno' : 'Nije podržano u ovom pregledniku (koristi Chrome)'}</div></div></div>
    </div>
    <div class="sec">Napredak</div>
    <div class="card">
      <p class="note" style="margin-top:0">Napredak se sprema samo na ovom uređaju. Za prijenos kopiraj kod i zalijepi ga na drugom uređaju.</p>
      <div class="row"><button class="btn small ghost" data-a="export">Kopiraj kod</button><button class="btn small ghost" data-a="import">Uvezi kod</button></div>
      <textarea id="io" placeholder="Ovdje zalijepi kod za uvoz" style="margin-top:10px"></textarea>
      <button class="btn small ghost" style="margin-top:12px;color:var(--bad)" data-a="reset">Obriši sav napredak</button>
    </div>
    <p class="note" style="text-align:center">Deniz ${APP_V}</p>`;
}
function nav() {
  const b = (v, ic, t) => `<button class="${view === v || (v === 'home' && view === 'day') ? 'on' : ''}" data-a="go" data-v="${v}">${ic}${t}</button>`;
  return `<nav class="nav"><div>${b('home', I.home, 'Početna')}${b('dict', I.book, 'Rječnik')}${b('set', I.gear, 'Postavke')}</div></nav>`;
}
function render() {
  const app = $('#app');
  if (view === 'sess' && S) {
    app.innerHTML = sessView();
    const inp = $('#inp');
    if (inp) {
      inp.oninput = () => { S.ui.inp = inp.value; };
      inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const b = $('[data-a="checkt"],[data-a="checks"]'); if (b) b.click(); } };
    }
    return;
  }
  app.innerHTML = (view === 'dict' ? dictView() : view === 'set' ? setView() : view === 'day' ? dayView() : homeView()) + nav();
  if (view === 'dict') { const q = $('#q'); q.oninput = () => { dictQ = q.value; const pos = q.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }; }
}

/* ---------- događaji ---------- */
document.addEventListener('pointerdown', e => { if (e.target.closest('.key')) e.preventDefault(); });
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const a = el.dataset.a;
  const step = S && !S.finished ? S.steps[S.i] : null, u = S && S.ui;
  const W = step && step.id ? item(step.id) : null;
  switch (a) {
    case 'go': view = el.dataset.v; window.scrollTo(0, 0); render(); break;
    case 'home': view = 'home'; render(); break;
    case 'day': {
      const n = +el.dataset.n, nd = nextDay();
      if (st.done[n] == null && n !== nd) { toast(`Prvo završi lekciju ${nd}`); break; }
      viewDay = n; view = 'day'; window.scrollTo(0, 0); render(); break;
    }
    case 'lesson': startLesson(+el.dataset.n, el.dataset.p === '1'); break;
    case 'review': startReview(); break;
    case 'quit': quit(); break;
    case 'next': next(); break;
    case 'say': if (W) say(W.tr); break;
    case 'saysent': if (W) say(W.s); break;
    case 'sayid': { const it = item(el.dataset.id); if (it) say(it.tr); break; }
    case 'pick': { u.choice = +el.dataset.k; const ok = u.opts[u.choice] === W.hr; result(ok); render(); if (ok) say(W.tr); break; }
    case 'pickc': { u.choice = +el.dataset.k; result(u.opts[u.choice] === tgt(W.s)); render(); say(W.s); break; }
    case 'key': {
      const inp = $('#inp'); if (!inp) break;
      const s = inp.selectionStart ?? inp.value.length, e2 = inp.selectionEnd ?? s;
      inp.value = inp.value.slice(0, s) + el.dataset.ch + inp.value.slice(e2);
      inp.setSelectionRange(s + 1, s + 1); inp.focus(); u.inp = inp.value; break;
    }
    case 'checkt': {
      const v = cleanT(u.inp || ''); if (!v) { toast('Prvo nešto napiši'); break; }
      const ref = cleanT(W.tr);
      u.ok = v === ref || fold(v) === fold(ref); u.near = u.ok && v !== ref;
      u.checked = true; result(u.ok); render(); say(W.tr); break;
    }
    case 'giveup': u.checked = true; u.ok = false; u.inp = ''; result(false); render(); say(W.tr); break;
    case 'tap': u.picked.push(+el.dataset.k); render(); break;
    case 'unpick': u.picked.splice(+el.dataset.p, 1); render(); break;
    case 'check': {
      const ans = cleanT(u.picked.map(k => u.tiles[k]).join(' '));
      u.ok = ans === cleanT(plain(W.s)); u.checked = true; result(u.ok); render(); say(W.s); break;
    }
    case 'mode': u.mode = el.dataset.v; if (rec) try { rec.abort(); } catch (x) {} u.rec = false; render(); if (u.mode === 'kb') { const i = $('#inp'); if (i) i.focus(); } break;
    case 'checks': {
      const v = (u.inp || '').trim(); if (!v) { toast('Prvo napiši rečenicu'); break; }
      const sc = sim(v, plain(W.s));
      if (sc >= 0.85) { u.ok = true; u.score = sc; u.heard = v; u.typed = true; result(true); render(); say(W.s); }
      else { u.tscore = sc; render(); }
      break;
    }
    case 'mic': {
      if (rec) { try { rec.stop(); } catch (x) {} break; }
      if (!SR) { u.err = 'nosupport'; render(); break; }
      u.rec = true; u.err = null; render();
      const ref = step.t === 'learn' ? W.tr : plain(W.s), th = step.t === 'learn' ? 0.6 : 0.75;
      listen((alts, err) => {
        if (!S || S.steps[S.i] !== step) return;
        u.rec = false;
        if (err && !(alts && alts.length)) { u.err = err; u.score = null; render(); return; }
        u.err = null; u.score = bestSim(alts, ref); u.heard = alts && alts[0]; u.typed = false;
        if (step.t === 'speak' && u.score >= th) { u.ok = true; result(true); say(W.s); }
        render();
      });
      break;
    }
    case 'reveal': u.revealed = true; if (rec) try { rec.abort(); } catch (x) {} render(); say(W.s); break;
    case 'self': result(el.dataset.v === '1'); next(); break;
    case 'set': st.set[el.dataset.k] = el.dataset.v === '1'; save(); render(); break;
    case 'test': say('Merhaba! Türkçe öğreniyorum ve kelimeleri cümlelerde kullanıyorum.'); break;
    case 'export': {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(st))));
      $('#io').value = code;
      (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Kod kopiran'), () => toast('Kod je u polju ispod'));
      break;
    }
    case 'import': {
      try { const o = JSON.parse(decodeURIComponent(escape(atob($('#io').value.trim())))); if (!o.srs) throw 0; st = Object.assign(structuredClone(DEF), o); save(); render(); toast('Napredak uvezen'); }
      catch (x) { toast('Kod nije ispravan'); }
      break;
    }
    case 'reset': if (confirm('Obrisati sav napredak? Ovo se ne može poništiti.')) { st = structuredClone(DEF); save(); render(); toast('Obrisano'); } break;
  }
});

render();

/* ---------- automatsko ažuriranje ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadCtrl = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtrl || reloading) return;
    if (view === 'sess' && S && !S.finished) { window.__pendingReload = true; return; }
    reloading = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
  document.addEventListener('click', e => { if (window.__pendingReload && view !== 'sess') { window.__pendingReload = false; location.reload(); } }, true);
}
