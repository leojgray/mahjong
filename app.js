/* Screens and turn flow. Rules live in engine.js, bots and grading in ai.js. */
{
  const M = MJ, A = MJAI, R = MJRATE, T = MJTILES, $ = i => document.getElementById(i);
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  $('art').innerHTML = T.defs();

  // ---------- saved data ----------
  const SEATS = ['You', 'Juniper', 'Aspen', 'Sage'], WHERE = ['', 'right', 'across', 'left'];
  const BUILTIN = { id: 'original', name: 'Field Guide card', cats: MJCARD.CATS, hands: MJCARD.HANDS, builtin: true };
  const newSave = () => ({ v: 1, updated: 0, cur: 'p1', players: { p1: { name: 'Me', R: R.fresh(), tips: {} } }, set: { speed: 'normal', calls: 'useful', sound: true, tips: true, live: true, pool: 'order', blanks: false, nblanks: 4 }, level: null, cardId: null, lesson: false });
  let S = Object.assign(newSave(), MJSTORE.local() || {}), cards = [BUILTIN, ...lsCards()], G = null, card = null, tab = 'card', cat = 'all', run = 0;
  S.set = Object.assign(newSave().set, S.set);
  function lsCards() { try { return JSON.parse(localStorage.getItem('fgm-cards')) || []; } catch { return []; } }
  const me = () => S.players[S.cur] || S.players[S.cur = Object.keys(S.players)[0]];
  const save = () => { S.updated = Date.now(); MJSTORE.save(S); };
  const saveGame = () => MJSTORE.game(G && G.s.phase !== 'over' ? G : null);
  // With no choice made, the newest year wins. Year cards have ids like nmjl-2026.
  const yearOf = c => +(/^nmjl-(\d{4})$/.exec((c && c.id) || '') || [0, 0])[1], newest = () => cards.filter(yearOf).sort((a, b) => yearOf(b) - yearOf(a))[0];
  const cardOf = id => cards.find(c => c.id === id) || newest() || cards.find(c => !c.builtin) || BUILTIN;
  const compiled = new Map();
  function useCard(c) { const k = c.id + '|' + JSON.stringify(c.hands).length + '|' + (c.rev || 0); if (!compiled.has(k)) compiled.set(k, M.compile(c.hands)); card = compiled.get(k); card.src = c; return card; }
  function putCard(c, remote = true) { cards = cards.filter(x => x.id !== c.id).concat(c); try { localStorage.setItem('fgm-cards', JSON.stringify(cards.filter(x => !x.builtin))); } catch { } if (remote) MJSTORE.card(c); }
  function dropCard(id) { cards = cards.filter(x => x.id !== id); try { localStorage.setItem('fgm-cards', JSON.stringify(cards.filter(x => !x.builtin))); } catch { } MJSTORE.drop(id); if (S.cardId === id) S.cardId = null; save(); }
  function checkCard(o) { // reads an imported card and explains what is wrong
    if (!o || !Array.isArray(o.hands) || !o.hands.length) throw new Error('This isn\u2019t a card file. It needs a list of hands.');
    const c = { format: 'mahjong-card', id: /^[\w-]{1,40}$/.test(o.id || '') && o.id !== 'original' ? o.id : 'card-' + Date.now().toString(36), name: String(o.name || 'My card').slice(0, 60), rev: Date.now(), cats: [], hands: [] };
    const cs = Array.isArray(o.cats) && o.cats.length ? o.cats : [['mine', 'My hands', '']];
    c.cats = cs.map(x => [String(x[0]), String(x[1] || x[0]).slice(0, 40), String(x[2] || '')]);
    c.hands = o.hands.map((h, i) => ({ id: String(h.id || 'h' + i), cat: c.cats.some(x => x[0] === h.cat) ? h.cat : c.cats[0][0], name: String(h.name || 'Hand ' + (i + 1)).slice(0, 60), pat: String(h.pat), note: String(h.note || ''), pts: Math.max(5, Math.min(500, +h.pts || 25)), slide: h.slide === 2 ? 2 : h.slide ? 1 : 0, c: h.c ? 1 : 0, sp: h.sp ? 1 : 0, ...(Array.isArray(h.also) ? { also: h.also.map(String) } : {}) }));
    M.compile(c.hands); return c;
  }

  // ---------- small pieces ----------
  const tile = (id, cls = '', tag = 'span', x = '') => `<${tag} class="t ${M.TYPE[id] === 35 ? 'j ' : ''}${cls}" ${tag === 'button' ? `type="button" aria-label="${M.name(M.TYPE[id])}"` : `role="img" aria-label="${M.name(M.TYPE[id])}"`} ${x}>${T.svg(T.face(id))}</${tag}>`;
  const FIRST = []; M.TYPE.forEach((t, i) => { if (FIRST[t] === undefined) FIRST[t] = i; });
  const typeTile = (t, cls) => tile(FIRST[t], cls);
  function patHTML(h) {
    return h.pat.split('|').map(p => p.trim().split(/\s+/).map(tok => { const m = /^(.+?)([abc]?)$/.exec(tok); return `<span class="${m[2] ? 's' + m[2] : ''}">${esc(m[1])}</span>`; }).join(' ')).join(' <i>or</i> ');
  }
  let toastT; const toast = (m, ms = 2600) => { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };
  let AC; function clack(v = .25, f = 1900) {
    if (!S.set.sound) return; try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const n = AC.sampleRate * .05 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9);
      const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 2; g.gain.value = v; s.connect(q).connect(g).connect(AC.destination); s.start();
    } catch { }
  }
  const DLG = $('dlg'); let onClose = null;
  function dialog(title, body, foot = '', close = true) {
    DLG.innerHTML = `<header><h2>${title}</h2>${close ? '<button class="b q" data-x>Close</button>' : ''}</header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}`;
    if (!DLG.open) { try { DLG.showModal(); } catch { DLG.setAttribute('open', ''); } } DLG.querySelector('.body').scrollTop = 0;
  }
  const closeDlg = () => { if (DLG.open) DLG.close(); };
  DLG.addEventListener('close', () => { const f = onClose; onClose = null; if (f) f(); });
  DLG.addEventListener('click', e => { if (e.target === DLG || e.target.closest('[data-x]')) closeDlg(); });

  // ---------- home ----------
  const lvlName = i => A.LEVELS[i].name, aLvl = i => (i === 4 ? 'an ' : 'a ') + lvlName(i);
  let pick = null;
  function home() {
    run++; $('table').hidden = true; $('home').hidden = false; const P = me(), r = P.R.rating, sug = R.levelFor(r), saved = MJSTORE.loadGame();
    if (pick === null) pick = S.level ?? sug;
    const L = A.LEVELS[pick], c = cardOf(S.cardId), art = (i, x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><use href="#t${i}" width="60" height="80"/></g>`;
    $('home').innerHTML = `<div class="cover"><div class="plate"><svg viewBox="0 0 560 760" preserveAspectRatio="xMidYMid slice">
      <path d="M0 470C90 430 170 460 260 440S470 420 560 450V760H0Z" fill="#a9b483"/><path d="M0 560C120 520 210 575 330 545S500 540 560 560V760H0Z" fill="#8c9a66"/>
      <path d="M0 640C150 610 260 660 400 632 460 622 520 640 560 636V760H0Z" fill="#7fa0a6"/><path d="M30 690h90M190 716h120M380 676h110M420 728h80" stroke="#efe7d0" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="430" cy="120" r="54" fill="#e6c36a" stroke="#2c2a25" stroke-width="2"/>
      <g fill="#fdf9ec" stroke="#2c2a25" stroke-width="2">${[[70, 300, -9], [218, 262, 3], [368, 300, 10]].map(([x, y, q]) => `<g transform="translate(${x} ${y}) rotate(${q})"><path d="M8 164h118l6 12H16Z" fill="#6d7a4d"/><rect width="126" height="168" rx="13"/></g>`).join('')}</g>
      ${art(9, 73, 304, 2, -9)}${art(42, 221, 266, 2, 3)}${art(29, 371, 303, 2, 10)}
      <text x="280" y="534" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-style="italic" font-size="22" fill="#2c2a25">Ardea herodias, Procyon lotor, Bison bison</text></svg></div>
    <div class="intro"><div><h1>Field Guide Mahjong</h1><p class="sub">American mahjong, tiles drawn from life. You and three others at the table.</p></div>
      <div class="rate">${r === null ? '<div><b>Unrated</b><br><span>Play a game and your choices get scored. The number settles after about five.</span></div>' : `<b>${r}</b><span>You choose like ${aLvl(sug)}${P.R.games < 5 ? '. Early estimate, ' + P.R.games + ' of 5 games' : ''}.<br>${P.R.games} rated ${P.R.games === 1 ? 'game' : 'games'}</span>`}<button class="b q" data-a="score" style="margin-left:auto">Details</button></div>
      <div><div class="lvls" role="radiogroup" aria-label="Difficulty">${A.LEVELS.map((l, i) => `<button class="lvl ${r !== null && i === sug ? 'sug' : ''}" role="radio" aria-checked="${i === pick}" data-a="lvl" data-i="${i}">${l.name}<small>${R.STEPS[i]}</small></button>`).join('')}</div>
      <p class="note" style="margin-top:8px">${L.blurb}</p></div>
      <div class="row"><button class="b go" data-a="start">Deal a new game</button>${saved ? '<button class="b" data-a="resume">Continue game</button>' : ''}<button class="b" data-a="lesson">${S.lesson ? 'Lesson' : 'Learn to play'}</button></div>
      <div class="row note"><span>Playing with: <b>${esc(c.name)}</b>${S.set.blanks ? ` and ${S.set.nblanks} ${S.set.nblanks === 1 ? 'blank' : 'blanks'}` : ''}</span>${lockedNow().length ? `<button class="b" data-a="unlock">Unlock ${lockedName()}</button>` : ''}<button class="b q" data-a="cards">Change card</button><button class="b q" data-a="settings">Settings</button></div></div></div>`;
  }
  $('home').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'lvl') { pick = +b.dataset.i; S.level = pick; save(); home(); } else if (a === 'start') start(); else if (a === 'resume') resume(); else if (a === 'unlock') unlockDlg(); else open(a); });
  const open = a => ({ score: scoreDlg, lesson: () => lesson(0), cards: cardsDlg, settings: settingsDlg, rules: () => lesson(0), key: keyDlg })[a]?.();

  // ---------- starting ----------
  function start(o = {}) {
    const lv = pick ?? S.level ?? 0, c = cardOf(S.cardId), seed = (Math.random() * 2 ** 31) | 0; useCard(c);
    G = { v: 1, cardId: c.id, level: lv, s: M.newGame({ seed, east: o.east ?? (seed % 4), blanks: S.set.blanks ? S.set.nblanks : 0 }), aux: { rng: seed ^ 0x5bd1e995 }, bots: [null], sums: {}, moves: [], order: [], sort: 'suit', sel: [], inc: [], helped: false, hint: 0, pin: null, claim: null, stage: 'pass', msg: '', who: S.cur };
    for (let p = 1; p < 4; p++) G.bots[p] = A.makeBot(lv, card, rand);
    begin();
  }
  function resume() { const g = MJSTORE.loadGame(); if (!g) return home(); G = g; useCard(cardOf(G.cardId)); if (card.src.id !== G.cardId) { G = null; MJSTORE.game(null); toast('That game used a card that isn\u2019t here any more.'); return home(); } G.sel = []; G.claim = null; begin(); }
  function begin() { run++; clack(.05); $('home').hidden = true; $('table').hidden = false; $('table').classList.toggle('noside', innerWidth < 700); sortRack(); render(); step(); }
  const rand = () => M.rnd(G.aux), V = p => A.view(G.s, p), H = () => G.s.players[0];
  const pace = () => ({ slow: 1500, normal: 800, fast: 280 })[S.set.speed];

  // ---------- grading ----------
  function note(kind, g, text, better) {
    if (!g) { G.helped = false; G.hint = 0; return; } if (G.helped) { G.helped = false; G.hint = 0; return; }
    for (const a in g.loss) { const x = G.sums[a] || (G.sums[a] = [0, 0]); x[0] += g.loss[a]; x[1]++; }
    const worst = Math.max(0, ...Object.values(g.loss)); if (worst > .04 && better) G.moves.push({ n: G.s.n, kind, loss: +worst.toFixed(3), area: Object.entries(g.loss).sort((a, b) => b[1] - a[1])[0][0], text, better });
    G.hint = 0;
  }
  const names = ids => ids.map(i => M.name(M.TYPE[i])).join(', ');

  // ---------- turn flow ----------
  async function step() {
    const my = run, live = () => my === run && G; saveGame();
    if (!live()) return; const s = G.s;
    if (s.phase === 'charleston') { tip('charleston'); return render(); }
    if (s.phase === 'over') return finish();
    if (s.step === 'act') {
      const p = s.turn, P = s.players[p];
      if (P.dead) { await wait(pace()); if (!live()) return; drawNext(); return step(); }
      if (p === 0) { if (M.swaps(s, 0).length) tip('joker'); tip('turn'); if (blanksNow().length) tip('blank'); return render(); }
      render(); await wait(pace() * (.8 + Math.random() * .5)); if (!live()) return;
      if (M.bestWin(card, P.hand, P.exps)) { M.win(s, p, card); return step(); }
      for (; ;) { const l = M.swaps(s, p); if (!l.length) break; const sw = A.bot.swap(card, V(p), G.bots[p], l, rand); if (!sw) break; M.swap(s, p, sw.q, sw.k); G.msg = `<b>${SEATS[p]}</b> traded a ${M.name(sw.t)} for ${sw.q === 0 ? 'your' : sw.q === p ? 'their own' : SEATS[sw.q] + '\u2019s'} joker.`; clack(); render(); await wait(pace()); if (!live()) return; }
      while (M.blankTargets(s, p).length) { const t = A.bot.blank(card, V(p), G.bots[p], rand); if (t === null) break; M.useBlank(s, p, M.blankTargets(s, p).find(i => M.TYPE[s.discards[i].id] === t)); G.msg = `<b>${SEATS[p]}</b> used a blank to take ${M.name(t)} from the discards.`; clack(.25, 2300); render(); await wait(pace() * 1.2); if (!live()) return; }
      if (M.bestWin(card, P.hand, P.exps)) { M.win(s, p, card); return step(); }
      const id = A.bot.discard(card, V(p), G.bots[p], rand); M.discard(s, id); G.claim = null; G.msg = `<b>${SEATS[p]}</b> threw ${M.name(M.TYPE[id])}.`; clack(.2, 1500 + p * 250); render(); return step();
    }
    if (s.step === 'claim') return claims(my, live);
  }
  function drawNext() { const id = M.next(G.s); if (id !== null && G.s.turn === 0) { G.inc = [id]; G.order.push(id); G.msg = `You drew ${M.name(M.TYPE[id])}.`; clack(.1, 2600); } }
  async function claims(my, live) {
    const s = G.s, by = s.discards[s.live].by, order = [1, 2, 3].map(k => (by + k) % 4);
    if (!G.claim) { // each bot decides once, before you are asked
      const c = G.claim = { win: order.filter(p => M.canWinOn(s, p, card)), call: [], asked: false };
      for (const p of order) if (p) { const z = M.sizes(s, p); if (z.length) { const n = A.bot.call(card, V(p), G.bots[p], z, rand); if (n) c.call.push([p, n]); } }
    }
    const c = G.claim, botWin = c.win.find(p => p), iWin = c.win.includes(0) && !c.asked && (botWin === undefined || c.win.indexOf(0) < c.win.indexOf(botWin));
    const z = by === 0 ? [] : M.sizes(s, 0), first = c.call[0], before = !first || order.indexOf(0) < order.indexOf(first[0]);
    if (!c.asked && (iWin || (botWin === undefined && z.length && before && worth(z)))) { c.ask = { win: iWin, z: before && botWin === undefined ? z : [] }; tip(iWin ? 'win' : 'call'); clack(.12, 900); return render(); }
    c.ask = null; await wait(pace() * .55); if (!live()) return;
    if (botWin !== undefined) { M.win(s, botWin, card); return step(); }
    if (first) { const [p, n] = first, t = M.TYPE[s.discards[s.live].id]; const ok = M.expose(s, p, n, card); G.claim = null; G.msg = `<b>${SEATS[p]}</b> called ${M.name(t)} and showed ${n}.${ok ? '' : ' That fits no hand on the card, so their hand is dead.'}`; clack(.3, 1200); render(); await wait(pace() * .8); if (!live()) return; return step(); }
    G.claim = null; drawNext(); step();
  }
  function worth(z) { // "only useful calls": skip the ones that would clearly hurt you
    if (S.set.calls === 'all') return true; const r = A.callOptions(card, V(0), z), pass = r.find(x => !x.n), best = r.find(x => x.n); return !!best && best.u > 0 && best.u >= pass.u * .8;
  }

  // ---------- your moves ----------
  const passNeeds = () => M.blindOK(G.s.pass) ? 0 : 3;
  function doPass() {
    const s = G.s, k = s.pass, ids = G.sel.slice(); if (ids.length < passNeeds() || ids.length > 3) return;
    if (ids.length === 3) { const g = A.grade.pass(card, V(0), ids); note('pass', g, 'Passed ' + names(ids), 'Best: ' + names(g.best)); } else { G.helped = false; G.hint = 0; }
    const got = M.doPass(s, [ids, ...[1, 2, 3].map(p => A.bot.pass(card, V(p), G.bots[p], 3, rand))])[0];
    G.sel = []; G.inc = got; clack(.3, 1400); G.msg = got.length ? `You got ${names(got)}.` : 'Your blind pass went straight on.'; tidy();
    if (s.pass === 3) { G.stage = 'vote'; G.refuse = [1, 2, 3].find(p => !A.bot.wantsSecond(card, V(p), G.bots[p], rand)); if (G.refuse) { G.stage = 'courtesy'; G.msg += ` <b>${SEATS[G.refuse]}</b> stopped the Charleston.`; tip('courtesy'); } }
    else if (s.pass === 6) { G.stage = 'courtesy'; tip('courtesy'); }
    if (s.pass === 2 || s.pass === 5) tip('blind'); saveGame(); render();
  }
  function doCourtesy() {
    const s = G.s, mine = G.sel.slice(0, 3); if (mine.length) { const g = A.grade.pass(card, V(0), mine); note('pass', g, 'Offered ' + names(mine), 'Best: ' + names(g.best)); } else { G.helped = false; G.hint = 0; }
    const offers = [mine, ...[1, 2, 3].map(p => A.bot.courtesy(card, V(p), G.bots[p], rand))], got = M.courtesy(s, offers)[0]; G.sel = []; G.inc = got; G.stage = '';
    G.msg = got.length ? `You traded ${got.length} with <b>Aspen</b> and got ${names(got)}.` : 'No courtesy trade.'; if (s.east === 0) G.msg += ' You are East, so you start.'; tidy(); clack(.3); render(); step();
  }
  function doDiscard(id) {
    const s = G.s; if (s.phase !== 'play' || s.turn !== 0 || s.step !== 'act') return; const v = V(0), sw = M.swaps(s, 0);
    if (sw.length && !G.helped) { const g = A.grade.swap(card, v, sw); if (g.gain > 1.02) note('swap', { loss: { calling: Math.min(.5, g.loss.calling) } }, 'Left a joker on the table', 'Trade your ' + M.name(sw[0].t) + ' for it'); }
    const g = A.grade.discard(card, v, id); note('discard', g, 'Threw ' + M.name(M.TYPE[id]), g && 'Best: ' + M.name(g.best.t));
    M.discard(s, id); G.sel = []; G.inc = []; G.claim = null; G.msg = `You threw ${M.name(M.TYPE[id])}.`; clack(.3, 1700); tidy(); render(); step();
  }
  function doCall(n) {
    const s = G.s, z = G.claim.ask.z, t = M.TYPE[s.discards[s.live].id];
    if (n) {
      const P = H(), fits = M.reduce(card, P.exps.concat({ t, n })).length;
      if (!fits && !G.sure) { G.sure = n; dialog('That call would kill your hand', `<p>No hand on the card has ${n} of ${M.name(t)}${P.exps.length ? ' together with the groups you\u2019ve already shown' : ''}. If you call, your hand is dead and you sit out the rest of the game.</p>`, '<button class="b" data-g="call" data-n="' + n + '">Call anyway</button><button class="b go" data-x>Go back</button>', false); return; }
    }
    G.sure = 0; closeDlg(); if (z.length) { const g = A.grade.call(card, V(0), z, n); note('call', g, (n ? 'Called ' : 'Let go ') + M.name(t), g && g.best.n ? `Best: call it as a group of ${g.best.n}` : 'Best: let it go'); } G.claim.asked = true; G.claim.ask = null;
    if (!n) { G.msg = ''; render(); return step(); }
    const ok = M.expose(s, 0, n, card); G.claim = null; G.inc = []; tidy(); clack(.35, 1200); G.msg = ok ? `You showed ${n} of ${M.name(t)}. Now discard.` : 'Your hand is dead. The others play on.'; render(); step();
  }
  function doSwap(q, k) { const s = G.s, sw = M.swaps(s, 0).find(x => x.q === q && x.k === k); if (!sw) return; const j = M.swap(s, 0, q, k); G.inc = [j]; G.sel = []; syncOrder(); clack(.35, 2100); G.msg = `You traded ${M.name(sw.t)} for a joker.`; saveGame(); render(); }
  const isBlank = i => M.TYPE[i] === M.BLANK, blanksNow = () => G ? M.blankTargets(G.s, 0) : [], blankOn = () => G && G.sel.length === 1 && isBlank(G.sel[0]) && blanksNow().length > 0;
  function doBlank(i) { if (!blanksNow().includes(i)) return; const id = M.useBlank(G.s, 0, i); G.inc = [id]; G.sel = []; tidy(); clack(.35, 2300); G.msg = `You took ${M.name(M.TYPE[id])} with a blank. It\u2019s still your turn.`; saveGame(); render(); }
  function doWin() { try { M.win(G.s, 0, card); syncOrder(); step(); } catch { toast('That isn\u2019t a finished hand on this card yet.'); } }

  // ---------- rack ----------
  function syncOrder() { const h = H().hand; G.order = G.order.filter(i => h.includes(i)); for (const i of h) if (!G.order.includes(i)) G.order.push(i); }
  const tidy = () => G.sort === 'mine' ? syncOrder() : sortRack();
  function sortRack() {
    syncOrder(); const key = { suit: i => { const t = M.TYPE[i]; return t === 36 ? -3 : t === 35 ? -2 : t === 34 ? -1 : t; }, number: i => { const t = M.TYPE[i]; return t === 36 ? -3 : t === 35 ? -2 : t === 34 ? -1 : t < 27 ? (t % 9) * 10 + (t / 9 | 0) : t + 100; } }[G.sort];
    if (G.sort === 'plan') { const f = bestFit(G.pin), pos = new Map(); if (f) { let n = 0; f.groups.forEach(g => g.ids.forEach(i => pos.set(i, n++))); G.order.sort((a, b) => (pos.get(a) ?? 99 + M.TYPE[a]) - (pos.get(b) ?? 99 + M.TYPE[b])); return; } }
    G.order.sort((a, b) => (key || (i => M.TYPE[i]))(a) - (key || (i => M.TYPE[i]))(b));
  }
  function fitOf(it, exps, hand) { // lay a set of tiles over one version of a hand
    const left = hand.slice(), used = exps.slice(), gs = it.groups.map(([t, n]) => { const k = used.findIndex(e => e.t === t && e.n === n); if (k >= 0) { const e = used.splice(k, 1)[0]; return { t, n, ids: e.ids.slice(), shown: true }; } return { t, n, ids: [] }; });
    const fill = (g, f) => { for (let i = 0; i < left.length && g.ids.length < g.n;) f(M.TYPE[left[i]]) ? g.ids.push(left.splice(i, 1)[0]) : i++; };
    gs.filter(g => !g.shown && g.n < 3).forEach(g => fill(g, t => t === g.t)); gs.filter(g => !g.shown && g.n > 2).forEach(g => fill(g, t => t === g.t)); gs.filter(g => !g.shown && g.n > 2).sort((a, b) => (a.n - a.ids.length) - (b.n - b.ids.length)).forEach(g => fill(g, t => t === 35));
    return { groups: gs, left, away: gs.reduce((a, g) => a + g.n - g.ids.length, 0), h: it.h };
  }
  function bestFit(hid) {
    if (hid === null || hid === undefined) return null; const P = H(), c = M.counts(P.hand), hi = card.hands.findIndex(h => h.id === hid); if (hi < 0) return null; const x = A.context(V(0)); let b = null, bs = -1, bd = 99;
    for (const it of M.reduce(card, P.exps)) if (it.h === hi) { const d = M.dist(it, c), q = A.score(it, c, x); if (d < bd || (d === bd && q > bs)) { b = it; bd = d; bs = q; } }
    return b ? fitOf(b, P.exps, P.hand) : null;
  }
  const fitHTML = f => `<div class="fit">${f.groups.map(g => `<span class="grp">${g.ids.map(i => tile(i)).join('')}${typeTile(g.t, 'miss').repeat(g.n - g.ids.length)}</span>`).join('')}</div>`;

  // ---------- drawing the table ----------
  function render() {
    if (!G || $('table').hidden) return; const s = G.s, P = H(), sw = s.phase === 'play' ? M.swaps(s, 0) : [], over = s.phase === 'over';
    const sc = R.gameScore(G.sums).overall;
    $('bar').innerHTML = `<h1>Field Guide Mahjong</h1>${S.set.live && sc ? `<span class="live"><i>This game</i> ${Math.round(sc / 10) * 10}</span>` : ''}<button class="b q" data-g="side">Card</button><button class="b q" data-g="score">Score</button><button class="b q" data-g="lesson">Rules</button><button class="b q" data-g="settings">Settings</button><button class="b q" data-g="home">Leave</button>`;
    const grp = (e, q, k) => { const can = sw.some(x => x.q === q && x.k === k); return `<${can ? 'button type="button" aria-label="Trade for this joker"' : 'span'} class="grp ${can ? 'take' : ''}" ${can ? `data-g="swap" data-q="${q}" data-k="${k}"` : ''}>${e.ids.map(i => tile(i)).join('')}</${can ? 'button' : 'span'}>`; };
    $('seats').innerHTML = [3, 2, 1].map(q => { const Q = s.players[q]; return `<div class="seat ${s.phase === 'play' && s.turn === q ? 'on' : ''} ${Q.dead ? 'dead' : ''}"><h3>${SEATS[q]}<small>${lvlName(G.level)}, ${WHERE[q]}${s.east === q ? ', East' : ''}${Q.dead ? ', dead hand' : ''}</small></h3>${over ? '' : `<div class="backs" aria-label="${Q.hand.length} tiles in hand">${'<span class="t back"></span>'.repeat(Q.hand.length)}</div>`}<div class="exps">${Q.exps.map((e, k) => grp(e, q, k)).join('')}${over ? `<span class="grp" style="flex-wrap:wrap">${Q.hand.slice().sort((a, b) => a - b).map(i => tile(i)).join('')}</span>` : ''}</div></div>`; }).join('');
    let d = s.discards.map((x, i) => ({ ...x, i })).filter(x => !x.taken); const last = d.length ? d[d.length - 1].i : -1; if (S.set.pool === 'group') d = d.slice().sort((a, b) => M.TYPE[a.id] - M.TYPE[b.id] || a.i - b.i);
    $('pool').innerHTML = s.phase === 'charleston' ? charleston() : `<h2><span>Discards</span><span>${s.wall.length} left in the wall</span><span id="older" hidden>swipe down for older</span><button data-g="pool">${S.set.pool === 'group' ? 'Show in order' : 'Group by kind'}</button></h2><div class="tiles ${blankOn() ? 'pick' : ''}">${d.map(x => blankOn() && !isBlank(x.id) && M.TYPE[x.id] !== 35 ? tile(x.id, G.showPool === M.TYPE[x.id] ? 'aim' : '', 'button', `data-g="blank" data-n="${x.i}"`) : tile(x.id, (x.i === last ? (s.live === x.i ? 'last hot new ' : 'last ') : '') + (G.showPool === M.TYPE[x.id] ? 'aim' : ''))).join('')}</div>`;
    $('mine').innerHTML = (P.exps.length ? '<h2>Your<br>groups</h2>' : '') + P.exps.map((e, k) => grp(e, 0, k)).join('');
    const pf = G.pin ? bestFit(G.pin) : null, fits = new Set(pf ? pf.groups.flatMap(g => g.ids) : []);
    $('rack').innerHTML = G.order.map(i => tile(i, [G.sel.includes(i) && 'sel', G.inc.includes(i) && 'inc', fits.has(i) && 'fit', G.show && G.show.includes(i) && 'hint', s.phase === 'charleston' && M.TYPE[i] >= 35 && 'no'].filter(Boolean).join(' '), 'button', `data-id="${i}" aria-pressed="${G.sel.includes(i)}"`)).join('');
    $('act').innerHTML = over ? '<span class="msg">Game over.</span><button class="b go" data-g="result">See the result</button>' : actions(sw) + '</span>'; side(pf); fitPool();
  }
  // Discards scroll inside their own space. A new discard brings the newest into view; otherwise your place is kept.
  let poolAt = { key: '', top: 0 };
  function fitPool() {
    const el = $('pool').querySelector('.tiles'), tb = $('table').classList; tb.remove('tight'); if (!el || !G || G.s.phase === 'charleston') return; if (el.clientHeight < 122) tb.add('tight'); const d = G.s.discards, key = [G.s.seed, d.length, S.set.pool, el.clientHeight, el.scrollHeight].join();
    const fade = () => { el.classList.toggle('more', el.scrollTop > 6); poolAt.top = el.scrollTop; $('older').hidden = el.scrollTop <= 6; };
    if (key !== poolAt.key) { const t = el.querySelector('.last'); el.scrollTop = S.set.pool === 'group' && t ? t.offsetTop - el.offsetTop - el.clientHeight / 2 + t.offsetHeight / 2 : el.scrollHeight; poolAt.key = key; } else el.scrollTop = poolAt.top;
    fade(); el.addEventListener('scroll', fade, { passive: true });
  }
  function charleston() {
    const s = G.s, dir = ['right', 'across', 'left'], row = (a, n, base) => a.map((x, i) => { const k = base + i, on = G.stage === 'pass' && s.pass === k; return `<span class="lvl" style="min-height:0;display:block" aria-checked="${on}">${x}${k < s.pass ? '<small>done</small>' : on ? '<small>now</small>' : '<small>&nbsp;</small>'}</span>`; }).join('');
    const to = { right: 'Juniper', across: 'Aspen', left: 'Sage' }, d = s.pass < 6 ? M.PASSES[s.pass][0] : '';
    return `<h2><span>The Charleston</span></h2><div class="lvls" style="grid-template-columns:repeat(3,minmax(0,150px));margin-bottom:8px">${row(dir, 3, 0)}</div>${s.pass > 2 && G.stage !== 'vote' && !(G.stage === 'courtesy' && s.pass === 3) ? `<div class="lvls" style="grid-template-columns:repeat(3,minmax(0,150px));margin-bottom:8px">${row(['left', 'across', 'right'], 3, 3)}</div>` : ''}
    <p style="max-width:62ch;font-size:18px">${G.stage === 'vote' ? 'The first Charleston is done. Do you want three more passes, or stop here? Anyone can stop it.' : G.stage === 'courtesy' ? 'Courtesy pass. Offer Aspen, across from you, up to three tiles. You trade the smaller of the two numbers offered, starting with the tile you picked first.' : `Pick three tiles you don\u2019t need for <b>${to[d]}</b>. Jokers can\u2019t be passed.${M.blindOK(s.pass) ? ' On this pass you may give fewer of your own. The rest go out blind from the tiles coming to you.' : ''}`}</p>`;
  }
  function actions(sw) {
    const s = G.s, P = H(), hint = '<button class="b" data-g="hint">' + (G.hint === 1 ? 'Show the move' : G.hint === 2 ? 'Tell me why' : 'Hint') + '</button>', sort = `<button class="b q" data-g="sort">Sort: ${{ suit: 'suit', number: 'number', plan: 'my hand' }[G.sort] || 'my order'}</button>`, m = x => `<span class="msg">${G.hintText || x}</span><span class="btns">`;
    if (s.phase === 'charleston') {
      if (G.stage === 'vote') return m(G.msg) + sort + '<button class="b" data-g="stop">Stop here</button><button class="b go" data-g="again">Pass again</button>';
      if (G.stage === 'courtesy') return m(G.msg) + sort + hint + `<button class="b go" data-g="courtesy">${G.sel.length ? 'Offer ' + G.sel.length : 'No trade'}</button>`;
      const n = G.sel.length, d = M.PASSES[s.pass][0], bl = M.blindOK(s.pass); return m(G.msg || 'Pick three tiles to pass.') + sort + hint + `<button class="b go" data-g="pass" ${n < passNeeds() ? 'disabled' : ''}>${bl && n < 3 ? `Pass ${n} and ${3 - n} blind` : `Pass ${n} of 3 ${d}`}</button>`;
    }
    if (G.claim && G.claim.ask) {
      const a = G.claim.ask, t = M.TYPE[s.discards[s.live].id], by = s.discards[s.live].by;
      return m(`<b>${SEATS[by]}</b> threw ${M.name(t)}.${a.win ? ' That finishes your hand!' : ' Call it?'}`) + (a.z.length ? hint : '') + '<button class="b" data-g="call" data-n="0">Let it go</button>' + a.z.map(n => `<button class="b go" data-g="call" data-n="${n}">Show ${n}</button>`).join('') + (a.win ? '<button class="b win" data-g="win">Mah jongg!</button>' : '');
    }
    if (P.dead) return m('Your hand is dead, so you sit this one out.') + '<button class="b" data-g="skip">Skip to the end</button>';
    if (s.turn === 0 && s.step === 'act') {
      const w = M.bestWin(card, P.hand, P.exps), one = G.sel[0];
      return m(w ? 'Your hand is finished!' : (G.msg || 'Your turn.') + (one === undefined ? ' Pick a tile to discard.' : blankOn() ? ' Tap a tile in the discards to take it.' : '')) + sort + (sw.length ? `<button class="b" data-g="swap" data-q="${sw[0].q}" data-k="${sw[0].k}">Take joker</button>` : '') + (blanksNow().length && !blankOn() ? '<button class="b" data-g="useblank">Use blank</button>' : '') + (w ? '' : hint) + `<button class="b ${w || blankOn() ? '' : 'go'}" data-g="discard" ${one === undefined ? 'disabled' : ''}>Discard${one === undefined ? '' : ' ' + M.name(M.TYPE[one])}</button>` + (w ? '<button class="b win" data-g="win">Mah jongg!</button>' : '');
    }
    return m(G.msg || '&nbsp;') + sort;
  }
  let sideTop = 0, sideKey = '';
  function side(pf) {
    if ($('table').classList.contains('noside')) return; const el = $('side'), old = el.querySelector('.hands'); if (old && sideKey === tab + cat) sideTop = old.scrollTop; else sideTop = 0; sideKey = tab + cat;
    const src = card.src, exps = H().exps, alive = new Set(M.reduce(card, exps).map(i => i.h)), line = (h, extra = '') => `<button class="hand ${G.pin === h.id ? 'pin' : ''}" data-g="pin" data-h="${esc(h.id)}" ${alive.has(card.hands.indexOf(h)) ? '' : 'style="opacity:.4"'}><span class="p">${patHTML(h)}</span><span class="m"><span>${esc(h.name)}${h.note ? ', ' + esc(h.note) : h.slide ? ', numbers can slide' : ''}${extra}</span><b>${h.c ? 'C' : 'X'} ${h.pts}</b></span></button>`;
    let body;
    if (tab === 'close') {
      const v = V(0), c = M.counts(v.hand), r = A.evalHand(M.reduce(card, v.exps), c, A.context(v), null, 6); if (yours()) G.helped = true;
      body = `<p class="note" style="padding:8px 4px 0">Best odds from here. Moves made with this list open don\u2019t count toward your rating.</p>` + r.top.map(x => { const f = fitOf(x.it, v.exps, v.hand); return line(card.hands[x.it.h], `, <b>${f.away} away</b>`) + fitHTML(f); }).join('');
    } else body = src.cats.filter(k => cat === 'all' || cat === k[0]).map(k => { const hs = card.hands.filter(h => h.cat === k[0]); return hs.length ? `<h3>${esc(k[1])}</h3>` + hs.map(h => line(h)).join('') : ''; }).join('') + '<p class="note" style="padding:10px 4px">Colors only mean \u201cdifferent suits\u201d, not a particular suit. X can be shown as you go, C stays concealed. Tap a hand to pin it.</p>';
    el.innerHTML = `<div class="tabs" role="tablist"><button role="tab" aria-selected="${tab === 'card'}" data-g="tab" data-t="card">Card</button><button role="tab" aria-selected="${tab === 'close'}" data-g="tab" data-t="close">Closest hands</button>${innerWidth < 700 ? '<button data-g="side">Close</button>' : ''}</div>${pf ? `<div class="pinbox"><b>${esc(card.hands.find(h => h.id === G.pin).name)}</b>, ${pf.away} away${fitHTML(pf)}</div>` : ''}${tab === 'card' ? `<div class="cats"><button aria-pressed="${cat === 'all'}" data-g="cat" data-c="all">All</button>${src.cats.map(k => `<button aria-pressed="${cat === k[0]}" data-g="cat" data-c="${esc(k[0])}">${esc(k[1])}</button>`).join('')}</div>` : ''}<div class="hands">${body}</div>`;
    el.querySelector('.hands').scrollTop = sideTop;
  }
  const yours = () => { const s = G.s; return s.phase === 'charleston' || (s.phase === 'play' && ((s.turn === 0 && s.step === 'act') || (G.claim && G.claim.ask))); };

  // ---------- hints ----------
  function hint() {
    const s = G.s, v = V(0), P = H(); if (!yours() || G.stage === 'vote') return; G.helped = true; G.hint = Math.min(3, (G.hint || 0) + 1); const L = G.hint, hn = x => x && x.top && x.top[0] ? card.hands[x.top[0].it.h] : null, nm = h => `<b>${esc(h.name)}</b> (${patHTML({ pat: h.pat.split('|')[0] })})`; G.show = null;
    if (s.phase === 'charleston') {
      const k = 3, best = A.choosePass(card, v, k), e = A.evalHand(card.list, M.counts(P.hand.filter(i => !best.includes(i))), A.context(v), null, 3), h = e.top.map(x => card.hands[x.it.h]);
      G.hintText = L === 1 ? `Your tiles lean toward ${nm(h[0])}${h[1] ? ' and ' + nm(h[1]) : ''}. Pass what fits neither.` : L === 2 ? `Pass ${names(best)}.` : `Keeping the rest leaves you ${fitOf(e.top[0].it, [], P.hand).away} away from ${nm(h[0])}${h[1] ? `, with ${nm(h[1])} as a second path` : ''}. Those three help neither.`; if (L > 1) G.show = best;
    } else if (G.claim && G.claim.ask) {
      const r = A.callOptions(card, v, G.claim.ask.z, { detail: true }), b = r[0], t = M.TYPE[v.live.id], h = hn(b), p = r.find(x => !x.n);
      G.hintText = G.claim.ask.win ? 'Take it. This tile finishes your hand.' : L === 1 ? (h ? `Think about ${nm(h)}. Does it have a group of ${M.name(t)}?` : 'Check whether any hand you\u2019re building needs this.') : L === 2 ? (b.n ? `Call it and show ${b.n}, then throw ${M.name(b.then)}.` : 'Let it go.') : b.n ? `It moves ${nm(h)} one tile closer, and that beats waiting to draw it. The cost is that the others see the group.` : h ? `Your best path is ${nm(h)}${h.c ? ', which has to stay concealed' : ''}. Calling here would close off better hands than it helps.` : 'Calling here helps nothing on the card.';
    } else {
      const sw = M.swaps(s, 0).find(x => A.swapGain(card, v, x) > 1.001);
      if (sw) { G.hintText = L === 1 ? 'Look at the groups on the table before you discard.' : L === 2 ? `Trade your ${M.name(sw.t)} for the joker ${sw.q ? SEATS[sw.q] + ' is showing' : 'in your own group'}.` : 'A joker fills a gap in any group of three or more, so it\u2019s nearly always worth more than the tile you give.'; if (L > 1) G.show = [sw.id]; return render(); }
      const bp = A.blankPick(card, v);
      if (bp && bp.gain > A.BLANKGAIN) { G.hintText = L === 1 ? 'You\u2019re holding a blank. Is there a tile in the discards your hand needs?' : L === 2 ? `Use a blank to take the ${M.name(bp.t)}.` : `That tile helps your best hands more than anything else out there, and using a blank doesn\u2019t cost you your turn.`; if (L > 1) { G.sel = [P.hand.find(isBlank)]; G.showPool = bp.t; } return render(); }
      const r = A.rankDiscards(card, v, { detail: true }), b = r[0], h = hn(b), f = h ? fitOf(b.top[0].it, P.exps, P.hand.filter(i => i !== b.id)) : null, safe = r.slice().sort((x, y) => x.danger - y.danger)[0], left = M.TOTAL[b.t] - v.seen[b.t], risky = r.slice().sort((x, y) => y.danger - x.danger)[0];
      if (!h) G.hintText = L === 1 ? 'Your hand can\u2019t realistically finish. Play safe now.' : L === 2 ? `Throw ${M.name(b.t)}.` : `It\u2019s the tile least likely to give someone the win.`;
      else G.hintText = L === 1 ? `Your strongest path is ${nm(h)}. Find the tile that doesn\u2019t belong in it.` : L === 2 ? `Throw ${M.name(b.t)}.` : `That leaves you ${f.away} away from ${nm(h)} (${h.pts} points)${b.top[1] && b.top[1].s > b.top[0].s * .3 ? ', with ' + nm(card.hands[b.top[1].it.h]) + ' still open' : ''}. ${risky.danger > .12 && risky.t !== b.t ? `It also avoids ${M.name(risky.t)}, the riskiest tile you hold.` : b.t === safe.t ? 'It\u2019s also the safest tile you hold.' : left ? '' : 'All the others like it are already out.'}`;
      if (L > 1) G.show = [b.id];
    }
    render();
  }
  const clearHint = () => { G.hintText = ''; G.show = null; G.showPool = null; };

  // ---------- clicks ----------
  $('table').addEventListener('click', act); DLG.addEventListener('click', act);
  function act(e) {
    const b = e.target.closest('[data-g]'); if (!b || b.disabled) return; const g = b.dataset.g, d = b.dataset;
    if (g === 'side') { $('table').classList.toggle('noside'); return render(); } if (g === 'tab') { tab = d.t; if (tab === 'close') tip('closest'); return render(); } if (g === 'cat') { cat = d.c; return render(); }
    if (g === 'pin') { G.pin = G.pin === d.h ? null : d.h; if (G.sort === 'plan') sortRack(); return render(); } if (g === 'pool') { S.set.pool = S.set.pool === 'group' ? 'order' : 'group'; save(); return render(); }
    if (g === 'home') { closeDlg(); return home(); } if (g === 'result') return result(); if (g === 'replay') { onClose = null; closeDlg(); return start({ east: (G.s.east + 1) % 4 }); } if (g === 'uselevel') { pick = +d.i; S.level = pick; save(); onClose = null; closeDlg(); return start({ east: (G.s.east + 1) % 4 }); }
    if (['score', 'lesson', 'settings'].includes(g)) return open(g); if (g === 'hint') return hint();
    if (g === 'sort') { const o = G.pin ? ['suit', 'number', 'plan'] : ['suit', 'number']; G.sort = o[(o.indexOf(G.sort) + 1) % o.length]; sortRack(); return render(); }
    clearHint(); if (g === 'pass') doPass(); else if (g === 'stop') { G.stage = 'courtesy'; tip('courtesy'); render(); saveGame(); } else if (g === 'again') { G.stage = 'pass'; render(); saveGame(); } else if (g === 'courtesy') doCourtesy(); else if (g === 'discard') doDiscard(G.sel[0]); else if (g === 'call') doCall(+d.n); else if (g === 'swap') doSwap(+d.q, +d.k); else if (g === 'blank') doBlank(+d.n); else if (g === 'useblank') { G.sel = [H().hand.find(isBlank)]; clack(.06, 3000); render(); } else if (g === 'win') doWin(); else if (g === 'skip') { const k = S.set.speed; S.set.speed = 'fast'; G.unskip = k; }
  }
  // tap picks a tile, a sideways drag moves it along the rack
  let dg = null; const rack = $('rack');
  rack.addEventListener('pointerdown', e => { const b = e.target.closest('.t'); if (!b) return; dg = { b, id: +b.dataset.id, x: e.clientX, y: e.clientY, on: false }; try { rack.setPointerCapture(e.pointerId); } catch { } });
  rack.addEventListener('pointermove', e => {
    if (!dg) return; const dx = e.clientX - dg.x, dy = e.clientY - dg.y; if (!dg.on && Math.hypot(dx, dy) > 12) { dg.on = true; dg.b.classList.add('drag'); } if (!dg.on) return; dg.b.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const drop = e => {
    if (!dg) return; const D = dg; dg = null; D.b.style.transform = ''; D.b.classList.remove('drag'); if (e.type === 'pointercancel') return render(); if (!D.on) return tap(D.id);
    const els = [...rack.children].filter(x => x !== D.b); let best = null, bd = 1e9; for (const x of els) { const r = x.getBoundingClientRect(), q = Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * 1.6); if (q < bd) { bd = q; best = [x, e.clientX > r.left + r.width / 2]; } }
    if (best) { G.order = G.order.filter(i => i !== D.id); G.order.splice(G.order.indexOf(+best[0].dataset.id) + (best[1] ? 1 : 0), 0, D.id); G.sort = 'mine'; } render();
  };
  rack.addEventListener('pointerup', drop); rack.addEventListener('pointercancel', drop);
  rack.addEventListener('keydown', e => { const b = e.target.closest('.t'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(+b.dataset.id); rack.querySelector(`[data-id="${b.dataset.id}"]`)?.focus(); } });
  function tap(id) {
    if (!G) return; const s = G.s, on = G.sel.includes(id);
    if (s.phase === 'charleston') { if (G.stage === 'vote') return; if (M.TYPE[id] >= 35) return toast((isBlank(id) ? 'Blanks' : 'Jokers') + ' can\u2019t be passed.'); if (on) G.sel = G.sel.filter(i => i !== id); else if (G.sel.length < 3) G.sel.push(id); else G.sel = [...G.sel.slice(1), id]; }
    else if (s.phase === 'play' && s.turn === 0 && s.step === 'act') { if (on && isBlank(id)) { G.sel = []; return render(); } if (on) { clearHint(); return doDiscard(id); } G.sel = [id]; if (!G.tapped && !isBlank(id)) { G.tapped = true; toast('Tap it again to discard, or use the button.'); } } else return;
    clack(.06, 3000); render();
  }

  // ---------- end of game ----------
  function finish() {
    if (G.unskip) { S.set.speed = G.unskip; G.unskip = null; } render(); MJSTORE.game(null); const s = G.s, r = s.result;
    if (!G.done) {
      G.done = true; const P = S.players[G.who] || me(), before = P.R.rating, n = Object.values(G.sums).reduce((a, x) => a + x[1], 0), sc = R.gameScore(G.sums); let rated = false;
      if (n >= 6) { R.update(P.R, G.sums, R.STEPS[G.level], r.wall ? 0 : r.winner === 0 ? 1 : -1); rated = true; }
      G.end = { before, after: P.R.rating, sc, rated }; P.R.hist.push({ d: Date.now(), l: G.level, w: r.wall ? null : r.winner, p: r.pay[0], g: sc.overall ? Math.round(sc.overall) : null, r: P.R.rating, h: r.wall ? '' : card.hands[r.hand].name }); P.R.hist = P.R.hist.slice(-200); save(); MJSTORE.flush();
    }
    clack(.4, r.winner === 0 ? 2400 : 700); result();
  }
  const signed = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
  function result() {
    const s = G.s, r = s.result, e = G.end, P = S.players[G.who] || me(); let win = '';
    if (!r.wall) { const h = card.hands[r.hand], Q = s.players[r.winner], f = fitOf({ groups: r.groups, h: r.hand }, Q.exps, Q.hand); win = `<div><h3>${esc(h.name)}</h3><p class="note">${patHTML(h)}</p></div><div class="show" style="--w:40px">${f.groups.map(g => `<span class="grp">${g.ids.map(i => tile(i, i === r.winTile ? 'hot' : '')).join('')}</span>`).join('')}</div><p>${h.pts} points${r.nojoker ? ', doubled for using no jokers' : ''}. ${r.self ? 'Drawn from the wall, so everyone pays double.' : `${r.by === 0 ? 'You' : SEATS[r.by]} threw the winning tile and ${r.by === 0 ? 'pay' : 'pays'} double.`}</p>`; }
    const sug = R.levelFor(P.R.rating), mv = G.moves.slice().sort((a, b) => b.loss - a.loss).slice(0, 3), nx = (S.level ?? 0);
    dialog(r.wall ? 'Wall game. Nobody won.' : r.winner === 0 ? 'Mah jongg! You won.' : SEATS[r.winner] + ' won.', `${win}
      <table><tr>${SEATS.map(x => `<th class="n">${x}</th>`).join('')}</tr><tr>${r.pay.map(x => `<td class="n"><b>${signed(x)}</b></td>`).join('')}</tr></table>
      <div class="rate" style="border-bottom:0;padding-bottom:0"><b>${P.R.rating ?? '\u2013'}</b><span>${e.rated ? `Your rating${e.before !== null ? `, ${signed(e.after - e.before)} from this game` : ''}.<br>You played this one like ${aLvl(R.levelFor(e.sc.overall))}.` : 'Too few unassisted moves to rate this game.'}</span></div>
      ${areaBars(Object.fromEntries(Object.entries(e.sc.areas)))}
      ${mv.length ? `<h3>Moves worth another look</h3><table>${mv.map(m => `<tr><td>${m.n ? 'Tile ' + (m.n + 1) : 'Charleston'}</td><td>${m.text}</td><td>${m.better}</td></tr>`).join('')}</table>` : '<p>No costly mistakes. Nicely played.</p>'}
      ${P.R.rating !== null && sug !== G.level ? `<p><b>${lvlName(sug)}</b> looks like the right table for you now.</p>` : ''}`,
      `<button class="b q" data-g="home">Home</button>${P.R.rating !== null && sug !== G.level ? `<button class="b" data-g="uselevel" data-i="${sug}">Play at ${lvlName(sug)}</button>` : ''}<button class="b go" data-g="replay">Deal again</button>`);
  }
  const areaBars = o => { const k = Object.keys(R.AREAS).filter(a => o[a]); return k.length ? `<div class="bars">${k.map(a => { const v = R.to100(o[a]); return `<span>${R.AREAS[a].name}</span><i><b style="width:${v}%"></b></i><b class="n">${v}</b>`; }).join('')}</div>` : ''; };

  // ---------- score ----------
  function scoreDlg() {
    const P = me(), Q = P.R, H = Q.hist, n = H.length, w = H.filter(x => x.w === 0).length, ar = Object.fromEntries(Object.entries(Q.areas).map(([a, x]) => [a, x.r])), weak = Object.keys(ar).sort((a, b) => ar[a] - ar[b])[0], rs = H.filter(x => x.r).slice(-30);
    let chart = ''; if (rs.length > 1) { const W = 640, h = 170, X = i => 44 + i * (W - 100) / (rs.length - 1), Y = r => 14 + (1900 - Math.max(400, r)) / 1500 * (h - 30); chart = `<h3>Rating, last ${rs.length} games</h3><svg viewBox="0 0 ${W} ${h}" style="height:auto" role="img" aria-label="Rating from ${rs[0].r} to ${rs[rs.length - 1].r}">${R.STEPS.map((r, i) => `<path d="M44 ${Y(r)}H${W - 56}" stroke="#d8cdae"/><text x="0" y="${Y(r) + 5}" font-size="14" fill="#655e4e">${r}</text>`).join('')}<path d="M${rs.map((x, i) => X(i).toFixed(1) + ' ' + Y(x.r).toFixed(1)).join('L')}" fill="none" stroke="#4f6338" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(rs.length - 1)}" cy="${Y(rs[rs.length - 1].r)}" r="5" fill="#4f6338"/><text x="${W - 46}" y="${Y(rs[rs.length - 1].r) + 6}" font-size="19" font-weight="700" fill="#2c2a25">${rs[rs.length - 1].r}</text></svg>`; }
    const by = A.LEVELS.map((l, i) => { const g = H.filter(x => x.l === i); return g.length ? `<tr><td>${l.name}</td><td class="n">${g.length}</td><td class="n">${Math.round(100 * g.filter(x => x.w === 0).length / g.length)}%</td><td class="n">${signed(Math.round(g.reduce((a, x) => a + x.p, 0)))}</td></tr>` : ''; }).join('');
    dialog(P.name === 'Me' ? 'Your score' : esc(P.name) + '\u2019s score', Q.rating === null ? '<p>No rated games yet. Every pass, discard and call you make gets compared with the best move the strongest player could find from the same tiles. After one game you\u2019ll see a number here, and it settles after about five.</p>' : `<div class="rate" style="border:0;padding:0"><b>${Q.rating}</b><span>You choose like ${aLvl(R.levelFor(Q.rating))}${Q.games < 5 ? ' (early estimate)' : ''}.<br>${n} games, ${w} won</span></div>${areaBars(ar)}${weak && ar[weak] < 1650 ? `<p><b>Work on ${R.AREAS[weak].name.toLowerCase()}.</b> ${R.AREAS[weak].tip}</p>` : ''}${chart}<h3>By table</h3><table><tr><th>Difficulty</th><th class="n">Games</th><th class="n">Won</th><th class="n">Points</th></tr>${by}</table>
      <p class="note">With four players of equal skill you win about one game in five, because some games end with no winner. That\u2019s why the rating leans on your choices and not on results. Moves you make with a hint don\u2019t count.</p>`);
  }

  // ---------- cards ----------
  function cardsDlg() {
    const cur = cardOf(S.cardId); dialog('Cards', `<p>Pick the card of winning hands to play with. A new choice starts with your next deal.</p><table>${cards.slice().sort((a, b) => yearOf(b) - yearOf(a)).map(c => `<tr><td><b>${esc(c.name)}</b><br><span class="note">${c.hands.length} ${c.hands.length === 1 ? 'hand' : 'hands'}${c.builtin ? ', written for this app' : ', yours, saved privately'}</span></td><td style="text-align:right">${c.id === cur.id ? '<b>In use</b>' : `<button class="b" data-c="use" data-i="${esc(c.id)}">Use</button>`} <button class="b q" data-c="${c.builtin ? 'copy' : 'edit'}" data-i="${esc(c.id)}">${c.builtin ? 'Copy to edit' : 'Edit'}</button></td></tr>`).join('')}</table>`, (lockedNow().length ? `<button class="b" data-c="unlock">Unlock ${lockedName()}</button>` : '') + '<button class="b" data-c="import">Import a card</button><button class="b go" data-c="new">New card</button>');
  }
  // ---------- password-locked cards ----------
  // A public copy of the app can carry a card as scrambled text (AES-GCM, key from the password). Nothing here can open it without the password.
  let locked = [];
  const lockedName = () => { const l = lockedNow(); return l.length === 1 ? esc(l[0].name) : 'my cards'; };
  const lockedNow = () => locked.filter(k => !cards.some(c => c.id === k.id)), bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  async function openLocked(k, pw) {
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(k.salt), iterations: k.rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(k.iv) }, key, bytes(k.data))));
  }
  function unlockDlg() {
    const L = lockedNow(); if (!L.length) return;
    dialog('Unlock ' + lockedName(), `<form id="uform"><label>Password<input type="password" id="upw" autocomplete="current-password" autocapitalize="none" spellcheck="false" style="width:100%;margin-top:6px"></label></form><p class="note">${L.map(k => esc(k.name)).join(' and ')}. You only do this once on each device.</p><p class="err" id="uerr" role="alert"></p>`, '<button class="b" data-x>Cancel</button><button class="b go" id="ugo">Unlock</button>', false);
    const go = async e => { e.preventDefault(); const b = $('ugo'), pw = $('upw').value.trim(); if (!pw || b.disabled) return; b.disabled = true; $('uerr').textContent = '';
      if (!window.crypto || !crypto.subtle) { $('uerr').textContent = 'Unlocking needs an https address.'; b.disabled = false; return; }
      const got = []; for (const k of L) try { got.push(checkCard(await openLocked(k, pw))); } catch { }
      if (!got.length) { $('uerr').textContent = 'That password didn\u2019t work. Check it and try again.'; b.disabled = false; return; }
      const was = yearOf(cardOf(S.cardId)); got.forEach(n => putCard(n)); if (S.cardId === null || Math.max(...got.map(yearOf)) > was || yearOf({ id: S.cardId }) === yearOf(newest())) S.cardId = null; // a newer year becomes the default
      save(); closeDlg(); toast(got.map(n => n.name).join(' and ') + (got.length > 1 ? ' are' : ' is') + ' unlocked. Playing with ' + cardOf(S.cardId).name + '.', 4500); if (!$('home').hidden) home(); };
    $('ugo').addEventListener('click', go); $('uform').addEventListener('submit', go); $('upw').focus();
  }
  // ---------- backup ----------
  function backupDlg() {
    dialog('Back up or move', '<p>This text holds your ratings, settings and cards. Copy it, then paste it into the game on another device or in another browser.</p><textarea id="btext" readonly></textarea><h3>Restore</h3><p>Paste a backup here. It replaces the ratings and settings on this device.</p><textarea id="rtext" placeholder="Paste backup text here"></textarea><p class="err" id="rerr" role="alert"></p>', '<button class="b" id="bcopy">Copy backup</button><button class="b go" id="brestore">Restore</button>');
    $('btext').value = JSON.stringify({ format: 'mahjong-backup', save: S, cards: cards.filter(c => !c.builtin) });
    $('bcopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('btext').value); toast('Backup copied.'); } catch { $('btext').focus(); $('btext').select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } toast(ok ? 'Backup copied.' : 'Tap the top box, choose Select All, then Copy.', 5000); } });
    $('brestore').addEventListener('click', () => {
      try {
        let o; try { o = JSON.parse($('rtext').value); } catch { throw new Error('That isn\u2019t a complete backup. Copy the whole text and try again.'); }
        if (o.format !== 'mahjong-backup' || !o.save || !o.save.players || !Object.keys(o.save.players).length) throw new Error('That isn\u2019t a backup from this game.');
        const cs = (Array.isArray(o.cards) ? o.cards : []).map(c => ({ ...checkCard(c), id: c.id })); cs.forEach(c => putCard(c)); S = Object.assign(newSave(), o.save); S.set = Object.assign(newSave().set, o.save.set); pick = null; save(); MJSTORE.flush(); closeDlg(); toast('Restored.'); if (!$('home').hidden) home(); else render();
      } catch (e) { $('rerr').textContent = e.message; }
    });
  }
  let ed = null;
  DLG.addEventListener('click', async e => {
    const b = e.target.closest('[data-c]'); if (!b || b.closest('.cats')) return; const a = b.dataset.c, c = cards.find(x => x.id === b.dataset.i);
    if (a === 'backup') return backupDlg(); if (a === 'unlock') return unlockDlg(); if (a === 'use') { S.cardId = c === newest() ? null : c.id; save(); cardsDlg(); if (!$('home').hidden) home(); }
    if (a === 'copy') { const n = checkCard({ ...JSON.parse(JSON.stringify(c)), id: '', name: 'Copy of ' + c.name }); putCard(n); ed = n; editDlg(); }
    if (a === 'new') { ed = { format: 'mahjong-card', id: 'card-' + Date.now().toString(36), name: 'My card', rev: Date.now(), cats: [['mine', 'My hands', '']], hands: [] }; editDlg(); }
    if (a === 'edit') { ed = c; editDlg(); } if (a === 'list') cardsDlg(); if (a === 'back') editDlg();
    if (a === 'hand') handDlg(+b.dataset.n);
    if (a === 'del') { if (b.dataset.sure) { dropCard(ed.id); cardsDlg(); if (!$('home').hidden) home(); } else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; } }
    if (a === 'export') { const t = JSON.stringify({ ...ed, rev: undefined }, null, 1); let ok = false; try { const d = window.claude && await claude.use('downloads'); if (d) { await d.save({ filename: ed.id + '.json', data: t }); ok = true; } } catch { ok = true; } if (!ok) { try { await navigator.clipboard.writeText(t); toast('Card copied. Paste it into Import on another device.'); } catch { dialog('Copy this card', `<textarea id="cardtext" readonly>${esc(t)}</textarea>`); } } }
    if (a === 'import') dialog('Import a card', '<p>Choose a card file, or paste its text.</p><input type="file" id="cardfile" accept=".json,application/json,text/plain"><textarea id="cardtext" placeholder="Paste card text here"></textarea><p class="err" id="carderr" role="alert"></p>', '<button class="b" data-c="list">Back</button><button class="b go" data-c="doimport">Import</button>');
    if (a === 'doimport') { try { const f = $('cardfile').files[0], t = f ? await f.text() : $('cardtext').value; let o; try { o = JSON.parse(t); } catch { throw new Error('That text isn\u2019t a card file.'); } const n = checkCard(o), was = yearOf(cardOf(S.cardId)); putCard(n); S.cardId = yearOf(n) ? (yearOf(n) > was ? null : S.cardId) : n.id; save(); toast(n.name + ' is ready. ' + n.hands.length + ' hands.'); cardsDlg(); if (!$('home').hidden) home(); } catch (x) { $('carderr').textContent = x.message; } }
  });
  function editDlg() {
    dialog('Edit card', `<label class="set"><span>Card name</span><input type="text" id="cname" maxlength="60" value="${esc(ed.name)}"></label>${ed.hands.length ? `<table>${ed.hands.map((h, i) => `<tr><td><span style="font-weight:800">${patHTML(h)}</span><br><span class="note">${esc(h.name)}</span></td><td class="n">${h.c ? 'C' : 'X'} ${h.pts}</td><td class="n"><button class="b q" data-c="hand" data-n="${i}">Edit</button></td></tr>`).join('')}</table>` : '<p>No hands yet. Add the first one.</p>'}`, '<button class="b q" data-c="del">Delete card</button><button class="b q" data-c="export">Export</button><button class="b" data-c="list">All cards</button><button class="b go" data-c="hand" data-n="-1">Add a hand</button>');
    $('cname').addEventListener('change', e => { ed.name = e.target.value.trim() || 'My card'; ed.rev = Date.now(); if (ed.hands.length) putCard(ed); });
  }
  function handDlg(i) {
    const h = i >= 0 ? JSON.parse(JSON.stringify(ed.hands[i])) : { id: 'h' + Date.now().toString(36), cat: ed.cats[0][0], name: '', pat: '', note: '', pts: 25, slide: 0, c: 0, sp: 0 };
    const alts = () => h.pat.split('|').map(p => p.trim().split(/\s+/).filter(Boolean).map(t => { const m = /^(.*?)([abc]?)$/.exec(t); return [m[1], m[2]]; }));
    dialog(i >= 0 ? 'Edit hand' : 'Add a hand', `<label>Type the groups as they appear on your card, with a space between them. Use | between either-or versions.<input type="text" id="hpat" style="width:100%;margin-top:6px;font-size:20px;font-weight:700" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="FF 1111 2222 3333" value="${esc(alts().map(a => a.map(x => x[0]).join(' ')).join(' | '))}"></label>
      <p class="note">1\u20139 numbers, F flower, N E W S winds, D dragon, 0 white dragon as zero.</p><div><p>Tap each group until its color matches your card.</p><div class="chips" id="hchips" style="margin-top:8px"></div></div>
      <div class="set"><label for="hslide">Numbers</label><select id="hslide"><option value="0">Exactly these</option><option value="1">Can slide, any run or any like number</option><option value="2">Can slide by twos, odds or evens</option></select><label for="hc">Concealed<small>No calls until the last tile</small></label><input type="checkbox" id="hc"><label for="hsp">Singles and pairs hand<small>No bonus for being jokerless</small></label><input type="checkbox" id="hsp"><label for="hpts">Points</label><input type="number" id="hpts" min="5" max="500" step="5" style="width:96px"><label for="hname">Name</label><input type="text" id="hname" maxlength="60"></div>${h.also ? `<p class="note">This hand also has ${h.also.length} more allowed versions (${esc(h.note)}). They stay as they are unless you change the groups.</p>` : ''}<p id="hmsg" role="status"></p>`, `${i >= 0 ? '<button class="b q" id="hdel">Delete</button>' : ''}<button class="b" data-c="back">Cancel</button><button class="b go" id="hsave">Save hand</button>`);
    const orig = h.pat, cols = ['a', 'b', 'c'], needs = t => /[1-9D]/.test(t); let A2 = alts(); $('hslide').value = h.slide; $('hc').checked = !!h.c; $('hsp').checked = !!h.sp; $('hpts').value = h.pts; $('hname').value = h.name;
    const build = () => A2.map(a => a.map(([t, s]) => t + (needs(t) ? s || 'a' : '')).join(' ')).join(' | ');
    const draw = () => { $('hchips').innerHTML = A2.map((a, x) => (x ? '<i style="align-self:center">or</i>' : '') + a.map(([t, s], y) => `<button type="button" class="${needs(t) ? 's' + (s || 'a') : ''}" style="font-weight:800" data-p="${x},${y}">${esc(t)}</button>`).join('')).join(''); h.pat = build(); try { M.compile([{ ...h, slide: +$('hslide').value, name: 'This hand' }]); $('hmsg').textContent = '14 tiles. Ready to save.'; $('hmsg').className = ''; $('hsave').disabled = false; } catch (e) { $('hmsg').textContent = h.pat ? e.message + '.' : ''; $('hmsg').className = 'err'; $('hsave').disabled = true; } };
    $('hpat').addEventListener('input', e => { const n = e.target.value.toUpperCase().split('|').map(p => p.trim().split(/\s+/).filter(Boolean)); A2 = n.map((p, x) => p.map((t, y) => [t, A2[x] && A2[x][y] ? A2[x][y][1] : 'a'])); draw(); });
    $('hchips').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const [x, y] = b.dataset.p.split(',').map(Number), g = A2[x][y]; if (needs(g[0])) g[1] = cols[(cols.indexOf(g[1] || 'a') + 1) % 3]; draw(); }); $('hslide').addEventListener('change', draw);
    $('hsave').addEventListener('click', () => { Object.assign(h, { slide: +$('hslide').value, c: $('hc').checked || $('hsp').checked ? 1 : 0, sp: $('hsp').checked ? 1 : 0, pts: Math.max(5, Math.min(500, +$('hpts').value || 25)), name: $('hname').value.trim() || 'Hand ' + (i >= 0 ? i + 1 : ed.hands.length + 1) }); if (h.pat !== orig) { delete h.also; h.note = ''; } if (i >= 0) ed.hands[i] = h; else ed.hands.push(h); ed.rev = Date.now(); putCard(ed); editDlg(); });
    $('hdel')?.addEventListener('click', () => { ed.hands.splice(i, 1); ed.rev = Date.now(); if (ed.hands.length) putCard(ed); else dropCard(ed.id); editDlg(); }); draw();
  }

  // ---------- settings ----------
  function settingsDlg() {
    const s = S.set, o = (k, l) => l.map(([v, t]) => `<option value="${v}" ${s[k] === v ? 'selected' : ''}>${t}</option>`).join('');
    dialog('Settings', `<div class="set"><label for="s-speed">Pace of the other players</label><select id="s-speed">${o('speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']])}</select></div>
      <div class="set"><label for="s-calls">Stop and ask me about calls<small>\u201cEvery legal call\u201d is closer to a real table</small></label><select id="s-calls">${o('calls', [['useful', 'When it could help'], ['all', 'Every legal call']])}</select></div>
      ${[['live', 'Show this game\u2019s score while I play', ''], ['tips', 'Tips the first time something comes up', ''], ['sound', 'Tile sounds', '']].map(([k, t]) => `<div class="set"><label for="s-${k}">${t}</label><input type="checkbox" id="s-${k}" ${s[k] ? 'checked' : ''}></div>`).join('')}
      <div class="set"><label for="s-blanks">Play with blanks<small>House rule. Trade a blank for any tile in the discards on your turn. Starts with your next deal</small></label><input type="checkbox" id="s-blanks" ${s.blanks ? 'checked' : ''}><label for="s-nblanks">How many blanks</label><select id="s-nblanks">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option ${s.nblanks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="set"><label for="s-player">Player<small>Each player has their own rating</small></label><select id="s-player">${Object.entries(S.players).map(([k, p]) => `<option value="${esc(k)}" ${k === S.cur ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="+">Add a player</option></select><label for="s-name">Name</label><input type="text" id="s-name" maxlength="24" value="${esc(me().name)}"></div>
      <p class="note">Saved to: ${esc(MJSTORE.where())}.</p>`, '<button class="b q" data-c="backup">Back up or move</button><button class="b q" id="s-tips">Show all tips again</button><button class="b" id="s-key">Tile key</button>');
    ['speed', 'calls'].forEach(k => $('s-' + k).addEventListener('change', e => { s[k] = e.target.value; save(); })); $('s-nblanks').addEventListener('change', e => { s.nblanks = +e.target.value; save(); if (!$('home').hidden) home(); }); ['live', 'tips', 'sound', 'blanks'].forEach(k => $('s-' + k).addEventListener('change', e => { s[k] = e.target.checked; save(); render(); if (k === 'blanks' && !$('home').hidden) home(); }));
    $('s-player').addEventListener('change', e => { if (e.target.value === '+') { const id = 'p' + Date.now().toString(36); S.players[id] = { name: 'Player ' + (Object.keys(S.players).length + 1), R: R.fresh(), tips: {} }; S.cur = id; } else S.cur = e.target.value; pick = null; S.level = null; save(); settingsDlg(); if (!$('home').hidden) home(); });
    $('s-name').addEventListener('change', e => { me().name = e.target.value.trim() || 'Me'; save(); }); $('s-tips').addEventListener('click', () => { me().tips = {}; s.tips = true; save(); toast('Tips are back on.'); }); $('s-key').addEventListener('click', keyDlg);
  }

  // ---------- lesson, tips and tile key ----------
  const show = (l, w = 54) => `<div class="show" style="--w:${w}px">${l.map(([t, c]) => `<figure>${typeTile(t)}${c}</figure>`).join('')}</div>`, strip = g => `<div class="show" style="--w:40px">${g.map(x => `<span class="grp">${x.map(t => typeTile(t)).join('')}</span>`).join('')}</div>`;
  const PAGES = [
    ['The goal', () => `<p>Be first to build a hand of 14 tiles that matches one line on the card exactly. When you do, call \u201cMah jongg\u201d.</p>${strip([[34, 34], [9, 9, 9, 9], [19, 19, 19, 19], [2, 2, 2, 2]])}<p>Here two flowers, four 1 Bams, four 2 Cracks and four 3 Dots make a finished hand. Every turn you draw one tile and throw one away until something like this comes together.</p>`],
    ['Three suits', () => `<p>Suits run from 1 to 9, with four of each tile.</p>${show([[0, '1 Dot'], [4, '5 Dot'], [9, '1 Bam'], [13, '5 Bam'], [18, '1 Crack'], [22, '5 Crack']])}<p><b>Dots</b> are turtle shells. <b>Bams</b> are cattails, except the 1, which is a heron. <b>Cracks</b> have a big red number over cracked mud, with a different animal\u2019s track on each.</p>`],
    ['Honors, flowers, jokers', () => `${show([[27, 'North'], [28, 'East'], [29, 'West'], [30, 'South'], [31, 'White dragon'], [32, 'Green dragon'], [33, 'Red dragon'], [34, 'Flower'], [35, 'Joker']])}<p>There are four of each wind and dragon, eight flowers and eight jokers. All flowers count as the same tile, whatever is drawn on them.</p><p>Each dragon sits on its own suit: the white owl on a turtle for Dots, the green frog on a cattail for Bams, the red cardinal on cracked mud for Cracks. The white dragon also stands for zero in year hands.</p>`],
    ['Reading the card', () => `<p>Each line is one winning hand. Numbers are tiles, F is a flower, D a dragon, and N E W S are winds.</p><p style="font-size:24px;font-weight:800"><span>FF</span> <span class="sa">1111</span> <span class="sb">2222</span> <span class="sc">3333</span></p><p><b>Colors mean different suits</b>, not particular ones. This hand works with any three suits in any order.</p><p>The note tells you what can change, such as \u201cany 3 consecutive\u201d. <b>X</b> means you may call tiles and show groups as you go. <b>C</b> means concealed: you can only call the tile that finishes it.</p>`],
    ['The Charleston', () => `<p>Before play, everyone passes three unwanted tiles: right, then across, then left. If all four agree, there\u2019s a second round: left, across, right. Last comes an optional trade of up to three with the player across.</p><p>On the last pass of each round you can pass \u201cblind\u201d, sending on tiles you haven\u2019t looked at so you can keep your own.</p><p><b>What to do:</b> find two or three hands your tiles lean toward, and pass what fits none of them. Never worry about passing jokers. You can\u2019t.</p>`],
    ['Your turn, and calling', () => `<p>Draw a tile, then discard one. When someone else discards a tile you want, you can call it if it completes a group of three or more. You show that group, discard, and play carries on from you.</p>${strip([[13, 13, 13], [22, 22, 22, 35]])}<p>You can\u2019t call a tile for a single or a pair, unless it finishes your whole hand. And once a group is on the table it can\u2019t change, so call only when the card has a hand with exactly that group.</p>`],
    ['Jokers', () => `<p>A joker stands in for any tile in a group of three or more. Never in a single or a pair.</p>${strip([[24, 24, 35], [29, 29, 29, 35]])}<p>If a joker is showing in anyone\u2019s group and you hold the real tile, you can trade for it on your turn. Those groups get a dashed red outline here. A discarded joker is gone for good.</p><h3>Blanks</h3><p>Some tables add blank tiles. It\u2019s a house rule, off here until you turn it on in Settings. On your turn you can trade a blank for any tile in the discards, except a joker. It doesn\u2019t use up your turn, so you still discard. A blank never stands in for a tile, and you can\u2019t pass one in the Charleston.</p>`],
    ['Winning and paying', () => `<p>The hand\u2019s points are on the card. If you win on a discard, that player pays you double and the others pay once. If you draw the winning tile yourself, everyone pays double. Finish without any jokers and it all doubles again, except for singles and pairs hands.</p><p>If the wall runs out first, it\u2019s a wall game and nobody pays.</p>`],
    ['Using this app', () => `<p>Tap a tile to pick it, tap it again to discard. Drag tiles along the rack to arrange them. Tap a hand on the card to pin it, and the tiles that fit get a line under them.</p><p><b>Hint</b> goes in three steps: a nudge, the move, then the reason. <b>Closest hands</b> shows what you\u2019re nearest to. Moves made with either don\u2019t count toward your rating.</p><p>Everything else you do is scored for passing, hand choice, discards, calling and defense, and that tells you which difficulty suits you.</p>`]
  ];
  function lesson(i) {
    const last = i === PAGES.length - 1; dialog(PAGES[i][0], `<div class="chips">${PAGES.map((p, k) => `<button aria-current="${k === i}" data-l="${k}">${p[0]}</button>`).join('')}</div>${PAGES[i][1]()}`, `${i ? `<button class="b" data-l="${i - 1}">Back</button>` : ''}${last ? '' : `<button class="b go" data-l="${i + 1}">Next</button>`}${last ? '<button class="b go" data-x>Done</button>' : ''}`);
    DLG.querySelector('[data-x]').textContent = last ? 'Close' : 'Skip lesson'; if (last && !S.lesson) { S.lesson = true; save(); }
  }
  DLG.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) lesson(+b.dataset.l); });
  function keyDlg() {
const run9 = (from, first) => show(Array.from({ length: 9 }, (_, i) => [from + i, M.name(from + i) + (i ? '' : ', ' + first)]));
    dialog('Tile key', `<h3>Dots</h3><p>Turtle shells. Count the shells.</p>${run9(0, 'box turtle')}<h3>Bams</h3><p>Cattails. The 1 is a heron standing in the reeds.</p>${run9(9, 'great blue heron')}<h3>Cracks</h3><p>A number over cracked mud, each with its own track.</p>${show(T.TRACK.map((n, i) => [18 + i, M.name(18 + i) + ', ' + n.toLowerCase()]))}<h3>Dragons</h3><p>Each one sits on the suit it matches: Dots, Bams, Cracks.</p>${show([31, 32, 33].map(t => [t, T.LORE[t]]))}<h3>Winds</h3>${show([27, 28, 29, 30].map(t => [t, T.LORE[t]]))}<h3>Flowers</h3><div class="show" style="--w:54px">${T.FLOWERS.map((n, i) => `<figure>${tile(136 + i)}${n}</figure>`).join('')}</div><h3>Joker and blank</h3>${show([[35, 'Raccoon, stands in for anything in a group of three or more'], [36, 'Blank, a feather. Only used if you turn blanks on']])}`);
  }
  const TIPS = {
    charleston: ['The Charleston', 'Pick three tiles that don\u2019t fit where your hand is going, then pass them. Not sure? Tap Hint, or look through the card.'],
    blind: ['Blind pass', 'You love all your tiles? Pick fewer than three. The rest get passed on, unseen, from the tiles coming to you.'],
    courtesy: ['Courtesy pass', 'A last optional trade with Aspen. Offer none, one, two or three.'],
    turn: ['Your turn', 'You have 14 tiles. Tap one to pick it, tap it again to throw it. Keep the ones that build toward a hand on the card.'],
    call: ['You can call this', 'Calling shows a group to everyone and it can\u2019t change after. Call if a hand you want has exactly that group. Otherwise let it go.'],
    joker: ['There\u2019s a joker you can take', 'The group with the dashed outline has a joker standing in for a tile you hold. Tap the group to trade.'],
    blank: ['You have a blank', 'Tap the blank, then tap any tile in the discards to take it. It doesn\u2019t use up your turn, so you still discard after. You can also hold it for a better tile.'],
    win: ['You can win', 'This tile finishes your hand. Tap \u201cMah jongg!\u201d'],
    closest: ['Closest hands', 'Great for learning. While this list is open your moves aren\u2019t rated, so switch back to the card when you want them to count.']
  };
  let tipQ = [];
  function tip(k) { const P = me(); if (!S.set.tips || P.tips[k] || (S.lesson === 'pro')) return; P.tips[k] = 1; save(); tipQ.push(k); setTimeout(nextTip, 350); }
  function nextTip() { if (DLG.open || !tipQ.length || $('table').hidden) return; const [t, b] = TIPS[tipQ.shift()]; dialog(t, `<p style="font-size:19px">${b}</p>`, '<button class="b q" id="notips">Turn tips off</button><button class="b go" data-x>Got it</button>', false); onClose = () => setTimeout(nextTip, 200); $('notips').addEventListener('click', () => { S.set.tips = false; tipQ = []; save(); closeDlg(); }); }

  // ---------- start up ----------
  addEventListener('resize', () => { if (!$('table').hidden) render(); });
  function boot(d) { if (d && d.g && d.g.s) { MJSTORE.game(d.g); if (d.play) { home(); return resume(); } } home(); }
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ g: G && G.s.phase !== 'over' ? JSON.parse(JSON.stringify(G)) : null, play: !$('table').hidden }));
  hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data || {});
  MJSTORE.connect().then(d => {
    if (!d) return; for (const c of d.cards || []) try { if (!c.deleted) putCard({ ...checkCard(c), id: c.id, rev: c.rev || 0 }, false); } catch { }
    if (d.save && d.save.v === 1 && (d.save.updated || 0) >= (S.updated || 0)) { S = Object.assign(newSave(), d.save); S.set = Object.assign(newSave().set, d.save.set); pick = null; } else if (S.updated) save();
    if ($('table').hidden) home(); 
  });
  if (/^https?:$/.test(location.protocol) && !window.claude) fetch('locked.json').then(r => r.ok ? r.json() : []).then(l => { locked = Array.isArray(l) ? l : []; if (locked.length && !$('home').hidden) home(); }).catch(() => { });
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch { }
  if ('serviceWorker' in navigator && !window.claude && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.FGM = { get G() { return G; }, get S() { return S; }, get card() { return card; } }; // for tests
}
