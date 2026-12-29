/* Rules engine for American mahjong. No screen code in here: every game is plain JSON,
   so the same file can later run on a server for shared tables. */
(function (root) {
  // Tile types: 0-8 dots, 9-17 bams, 18-26 cracks, 27-30 N E W S,
  // 31 white dragon (dots), 32 green dragon (bams), 33 red dragon (cracks), 34 flower, 35 joker,
  // 36 blank (house rule: only in play when a game asks for them)
  const FLOWER = 34, JOKER = 35, BLANK = 36, NT = 37, SET = 152, MAXBLANK = 8;
  const TOTAL = Array.from({ length: NT }, (_, t) => (t >= FLOWER ? 8 : 4));
  const TYPE = []; TOTAL.forEach((n, t) => { for (let i = 0; i < n; i++) TYPE.push(t); }); // id 0-151 -> type, 152-159 blanks
  const SUIT = ['Dot', 'Bam', 'Crack'], WIND = ['North', 'East', 'West', 'South'], DRAGON = ['White dragon', 'Green dragon', 'Red dragon'];
  const name = t => t < 27 ? (t % 9 + 1) + ' ' + SUIT[t / 9 | 0] : t < 31 ? WIND[t - 27] : t < 34 ? DRAGON[t - 31] : t === FLOWER ? 'Flower' : t === JOKER ? 'Joker' : 'Blank';

  // ---------- card ----------
  const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  function parse(pat) { // -> [{ch, n, s}] ; throws a readable message
    const out = [];
    for (const tok of String(pat).trim().split(/\s+/)) {
      const m = /^([1-9FNEWSD0]+)([abc]?)$/.exec(tok);
      if (!m) throw new Error('Can\u2019t read "' + tok + '"');
      const s = m[2] ? 'abc'.indexOf(m[2]) : -1;
      for (const r of m[1].match(/(.)\1*/g)) {
        const needs = /[1-9D]/.test(r[0]);
        if (needs && s < 0) throw new Error('"' + tok + '" needs a suit');
        out.push({ ch: r[0], n: r.length, s: needs ? s : -1 });
      }
    }
    const tot = out.reduce((a, g) => a + g.n, 0);
    if (tot !== 14) throw new Error('A hand has 14 tiles. This one has ' + tot);
    return out;
  }
  const isNum = g => g.ch >= '1' && g.ch <= '9';
  function tileOf(g, shift, perm) {
    if (isNum(g)) return perm[g.s] * 9 + (+g.ch - 1 + shift);
    if (g.ch === 'D') return 31 + perm[g.s];
    return g.ch === 'F' ? FLOWER : g.ch === '0' ? 31 : 27 + 'NEWS'.indexOf(g.ch);
  }
  function triples(groups) { // [tile, needed in singles/pairs, needed in 3+] flattened
    const m = new Map();
    for (const [t, n] of groups) { const e = m.get(t) || [0, 0]; e[n < 3 ? 0 : 1] += n; m.set(t, e); }
    const a = []; for (const [t, e] of m) a.push(t, e[0], e[1]);
    return Int8Array.from(a);
  }
  function compile(hands) {
    const list = []; const seen = new Set();
    hands.forEach((h, hi) => {
      // "A | B" are the printed alternatives; h.also holds further spellings of the same hand.
      h.pat.split('|').concat(h.also || []).forEach((pat, alt) => {
        const gs = parse(pat), nums = gs.filter(isNum).map(g => +g.ch), step = h.slide || 0;
        const lo = nums.length ? Math.min(...nums) : 1, hiN = nums.length ? Math.max(...nums) : 9;
        let from = 0, to = 0; if (step && nums.length) { while (lo + from - step >= 1) from -= step; while (hiN + to + step <= 9) to += step; }
        for (let sh = from; sh <= to; sh += step || 1) for (const perm of PERM) {
          const groups = gs.map(g => [tileOf(g, sh, perm), g.n]), small = {}; let ok = true;
          for (const [t, n] of groups) if (n < 3) { small[t] = (small[t] || 0) + n; if (small[t] > TOTAL[t]) ok = false; }
          if (!ok) continue;
          const key = hi + '|' + groups.map(g => g.join('.')).sort().join(' ');
          if (seen.has(key)) continue; seen.add(key);
          list.push({ h: hi, v: h.pts, c: h.c, groups, tri: triples(groups) });
        }
      });
      if (!list.some(i => i.h === hi)) throw new Error('"' + h.name + '" can never be made');
    });
    return { hands, list, cache: new Map() };
  }
  const sig = exps => exps.map(e => e.t + ':' + e.n).sort().join(',');
  function reduce(card, exps) { // instances still possible after exposing these groups
    if (!exps.length) return card.list;
    const k = sig(exps); let r = card.cache.get(k); if (r) return r;
    r = [];
    for (const it of card.list) {
      if (it.c) continue;
      const left = it.groups.slice(); let ok = true;
      for (const e of exps) { const i = left.findIndex(g => g[0] === e.t && g[1] === e.n); if (i < 0) { ok = false; break; } left.splice(i, 1); }
      if (ok) r.push({ h: it.h, v: it.v, c: 0, groups: it.groups, left, tri: triples(left) });
    }
    if (card.cache.size > 4000) card.cache.clear();
    card.cache.set(k, r); return r;
  }
  function counts(ids) { const c = new Int8Array(NT); for (const i of ids) c[TYPE[i]]++; return c; }
  function dist(it, c) { // tiles still missing
    let s = 0, b = 0; const tr = it.tri;
    for (let i = 0; i < tr.length; i += 3) {
      const h = c[tr[i]], a = Math.min(h, tr[i + 1]); s += tr[i + 1] - a; b += tr[i + 2] - Math.min(h - a, tr[i + 2]);
    }
    return s + Math.max(0, b - c[JOKER]);
  }
  function bestWin(card, ids, exps) { // finished hand worth the most, or null
    const c = counts(ids); let best = null;
    for (const it of reduce(card, exps)) if ((!best || it.v > best.v) && dist(it, c) === 0) best = it;
    return best;
  }

  // ---------- game ----------
  function rnd(s) { let t = s.rng = (s.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function newGame({ seed = Date.now() | 0, east = 0, blanks = 0 } = {}) {
    blanks = Math.max(0, Math.min(MAXBLANK, blanks | 0));
    const s = { v: 1, rng: seed | 0, seed: seed | 0, east, phase: 'charleston', pass: 0, turn: east, step: '', players: [], wall: [], discards: [], live: null, result: null, blanks, n: 0 };
    const w = Array.from({ length: SET + blanks }, (_, i) => i);
    for (let i = w.length - 1; i > 0; i--) { const j = rnd(s) * (i + 1) | 0;[w[i], w[j]] = [w[j], w[i]]; }
    for (let p = 0; p < 4; p++) s.players.push({ hand: w.splice(0, p === east ? 14 : 13), exps: [], dead: false });
    s.wall = w; return s;
  }
  // Charleston: seats run 0,1,2,3 to the right, which is also the order of play.
  const PASSES = [['right', 1], ['across', 2], ['left', 3], ['left', 3], ['across', 2], ['right', 1]];
  const blindOK = k => k === 2 || k === 5;
  function doPass(s, picks) {
    const k = s.pass, off = PASSES[k][1], out = picks.map(a => a.slice());
    out.forEach((a, p) => {
      if (a.some(i => TYPE[i] === BLANK)) throw new Error('Blanks can\u2019t be passed');
      if (a.some(i => TYPE[i] === JOKER)) throw new Error('Jokers can\u2019t be passed');
      if (new Set(a).size !== a.length || a.some(i => !s.players[p].hand.includes(i))) throw new Error('bad pass');
      if (a.length > 3 || (a.length < 3 && !blindOK(k))) throw new Error('Pass three tiles');
      s.players[p].hand = s.players[p].hand.filter(i => !a.includes(i));
    });
    const got = [[], [], [], []], done = [false, false, false, false];
    for (let guard = 0; guard < 8 && done.includes(false); guard++) for (let p = 0; p < 4; p++) {
      const from = (p - off + 4) % 4; if (done[p] || out[from].length < 3) continue;
      const inc = out[from].slice(); // top up a short pass from tiles that arrive unseen
      while (out[p].length < 3) out[p].push(inc.splice(rnd(s) * inc.length | 0, 1)[0]);
      got[p] = inc; done[p] = true;
    }
    if (done.includes(false)) throw new Error('blind pass loop');
    got.forEach((a, p) => s.players[p].hand.push(...a));
    s.pass++; return got;
  }
  function courtesy(s, offers) { // offers[p] = ids in order of preference, 0-3 each
    const got = [[], [], [], []];
    for (const [a, b] of [[0, 2], [1, 3]]) {
      const n = Math.min(offers[a].length, offers[b].length), x = offers[a].slice(0, n), y = offers[b].slice(0, n);
      if (x.concat(y).some(i => TYPE[i] >= JOKER)) throw new Error('Jokers and blanks can\u2019t be passed');
      s.players[a].hand = s.players[a].hand.filter(i => !x.includes(i)).concat(y);
      s.players[b].hand = s.players[b].hand.filter(i => !y.includes(i)).concat(x);
      got[a] = y; got[b] = x;
    }
    begin(s); return got;
  }
  function begin(s) { s.phase = 'play'; s.turn = s.east; s.step = 'act'; s.drawn = null; s.via = 'deal'; }
  function next(s) { // advance to the next live player and draw
    s.live = null;
    for (let i = 1; i <= 4; i++) { const p = (s.turn + i) % 4; if (!s.players[p].dead) { s.turn = p; break; } }
    if (!s.wall.length || s.players.every(p => p.dead)) { s.phase = 'over'; s.step = ''; s.result = { wall: true, pay: [0, 0, 0, 0] }; return null; }
    const id = s.wall.pop(); s.players[s.turn].hand.push(id); s.drawn = id; s.via = 'draw'; s.step = 'act'; return id;
  }
  function discard(s, id) {
    const P = s.players[s.turn], i = P.hand.indexOf(id);
    if (s.phase !== 'play' || s.step !== 'act' || i < 0) throw new Error('bad discard');
    P.hand.splice(i, 1); s.discards.push({ id, by: s.turn, taken: false }); s.live = s.discards.length - 1; s.step = 'claim'; s.drawn = null; s.n++;
  }
  function sizes(s, p) { // group sizes this player could expose with the live discard
    const d = s.discards[s.live], t = TYPE[d.id], P = s.players[p];
    if (t >= JOKER || d.by === p || P.dead) return [];
    let h = 0, j = 0; for (const i of P.hand) { if (TYPE[i] === t) h++; if (TYPE[i] === JOKER) j++; }
    const out = []; for (let n = 3; n <= 6; n++) if (h + j >= n - 1 && P.hand.length > n - 1) out.push(n);
    return out;
  }
  const canWinOn = (s, p, card) => {
    const d = s.discards[s.live], P = s.players[p];
    return d.by !== p && !P.dead && TYPE[d.id] < JOKER ? bestWin(card, P.hand.concat(d.id), P.exps) : null;
  };
  function expose(s, p, n, card) {
    if (!sizes(s, p).includes(n)) throw new Error('bad call');
    const d = s.discards[s.live], t = TYPE[d.id], P = s.players[p], use = [];
    for (const i of P.hand) if (TYPE[i] === t && use.length < n - 1) use.push(i);
    for (const i of P.hand) if (TYPE[i] === JOKER && use.length < n - 1) use.push(i);
    P.hand = P.hand.filter(i => !use.includes(i));
    P.exps.push({ t, n, ids: [d.id, ...use] }); d.taken = true; s.turn = p; s.live = null; s.step = 'act'; s.drawn = null; s.via = 'call';
    if (card && !reduce(card, P.exps).length) { P.dead = true; return false; }
    return true;
  }
  function swaps(s, p) { // jokers this player could take right now
    const out = [], P = s.players[p]; if (s.turn !== p || s.step !== 'act') return out;
    s.players.forEach((Q, q) => { if (Q.dead && q !== p) return; Q.exps.forEach((e, k) => { if (e.ids.some(i => TYPE[i] === JOKER)) { const id = P.hand.find(i => TYPE[i] === e.t); if (id !== undefined) out.push({ q, k, id, t: e.t }); } }); });
    return out;
  }
  function swap(s, p, q, k) {
    const sw = swaps(s, p).find(x => x.q === q && x.k === k); if (!sw) throw new Error('bad swap');
    const e = s.players[q].exps[k], ji = e.ids.findIndex(i => TYPE[i] === JOKER), jo = e.ids[ji];
    e.ids[ji] = sw.id; const P = s.players[p]; P.hand = P.hand.filter(i => i !== sw.id); P.hand.push(jo); s.drawn = jo; s.via = 'swap'; return jo;
  }
  // Blanks: on your turn, trade one for a tile in the discards. It doesn't use up the turn.
  function blankTargets(s, p) {
    if (s.phase !== 'play' || s.turn !== p || s.step !== 'act' || s.players[p].dead || !s.players[p].hand.some(i => TYPE[i] === BLANK)) return [];
    const out = []; s.discards.forEach((d, i) => { if (!d.taken && TYPE[d.id] < JOKER) out.push(i); }); return out;
  }
  function useBlank(s, p, i) {
    if (!blankTargets(s, p).includes(i)) throw new Error('bad blank');
    const P = s.players[p], d = s.discards[i], b = P.hand.find(x => TYPE[x] === BLANK), got = d.id;
    d.was = d.was ?? got; d.id = b; P.hand = P.hand.filter(x => x !== b); P.hand.push(got); s.drawn = got; s.via = 'swap'; return got;
  }
  function win(s, p, card) { // on your turn, or on the live discard
    const P = s.players[p], claim = s.step === 'claim', d = claim ? s.discards[s.live] : null;
    const ids = claim ? P.hand.concat(d.id) : P.hand, it = bestWin(card, ids, P.exps);
    if (!it || (!claim && s.turn !== p)) throw new Error('not a winning hand');
    if (claim) { P.hand.push(d.id); d.taken = true; }
    const all = P.hand.concat(...P.exps.map(e => e.ids)), hand = card.hands[it.h];
    const nojoker = !hand.sp && !all.some(i => TYPE[i] === JOKER), v = it.v * (nojoker ? 2 : 1), pay = [0, 0, 0, 0];
    // Exposing a called tile that already finished the hand is paid like a win on that discard.
    const from = claim ? d : s.via === 'call' ? s.discards[s.discards.length - 1] : null, self = !from;
    for (let q = 0; q < 4; q++) if (q !== p) { const a = v * (from ? (q === from.by ? 2 : 1) : 2); pay[q] -= a; pay[p] += a; }
    s.phase = 'over'; s.step = ''; s.result = { winner: p, by: from ? from.by : null, self, hand: it.h, groups: it.groups, base: it.v, nojoker, pay, winTile: from ? from.id : s.drawn };
    return s.result;
  }
  const api = { FLOWER, JOKER, BLANK, MAXBLANK, SET, blankTargets, useBlank, NT, TOTAL, TYPE, SUIT, WIND, DRAGON, name, parse, compile, reduce, counts, dist, bestWin, rnd, newGame, PASSES, blindOK, doPass, courtesy, begin, next, discard, sizes, canWinOn, expose, swaps, swap, win };
  if (typeof module !== 'undefined') module.exports = api; else root.MJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
