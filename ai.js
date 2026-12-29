/* Bots, hints and grading. Everything here works from view(): one player's own tiles plus what
   is face up on the table. Hidden tiles are never passed in, so bots can't peek. */
(function (root) {
  const M = typeof module !== 'undefined' ? require('./engine.js') : root.MJ;
  const { NT, TOTAL, TYPE, JOKER, FLOWER, BLANK } = M;

  function view(s, p) {
    const P = s.players[p], seen = new Int8Array(NT);
    for (const i of P.hand) seen[TYPE[i]]++;
    for (const Q of s.players) for (const e of Q.exps) for (const i of e.ids) seen[TYPE[i]]++;
    for (const d of s.discards) if (!d.taken) seen[TYPE[d.id]]++;
    const thrown = [0, 1, 2, 3].map(() => new Int8Array(NT));
    for (const d of s.discards) thrown[d.by][TYPE[d.was ?? d.id]]++;
    const pool = [...new Set(s.discards.filter(d => !d.taken && TYPE[d.id] < JOKER).map(d => TYPE[d.id]))]; // kinds a blank could take
    return {
      p, hand: P.hand.slice(), exps: P.exps, seen, wall: s.wall.length, n: s.n, thrown, pool,
      others: [1, 2, 3].map(k => (p + k) % 4).map(q => ({ q, exps: s.players[q].exps, dead: s.players[q].dead, held: s.players[q].hand.length })),
      live: s.live === null ? null : s.discards[s.live]
    };
  }

  // ---------- value of a hand ----------
  // Chance-weighted value of every hand on the card, combined so that keeping several good hands open is worth something.
  const DEF = { horizon: .42, call: .8, joker: .2, win: 2.2, gamma: 2.5, aware: 1 };
  function context(v, o = DEF, extraSeen) {
    const T = Math.max(.6, v.wall / 4 * o.horizon), Mx = v.wall + v.others.reduce((a, q) => a + q.held, 0) || 1, k = T / Mx;
    const av = new Int8Array(NT); for (let t = 0; t < NT; t++) av[t] = o.aware ? Math.max(0, TOTAL[t] - v.seen[t]) : t >= FLOWER ? 6 : 3;
    if (extraSeen) for (const t of extraSeen) av[t] = Math.max(0, av[t] - 1);
    const S = new Float64Array(10), B = new Float64Array(10), W = new Float64Array(10), J = av[JOKER] * o.joker;
    for (let a = 0; a < 10; a++) { S[a] = a ? 1 - Math.exp(-a * k) : 0; B[a] = 1 - Math.exp(-(a * (1 + o.call) + J) * k); W[a] = a ? 1 - Math.exp(-a * (1 + o.win) * k) : 0; }
    return { av, S, B, W, WJ: a => 1 - Math.exp(-(a * (1 + o.win) + J) * k), o };
  }
  const bk = new Int8Array(10);
  function score(it, c, x) {
    const tr = it.tri, av = x.av; let p = 1, sm = 0, bg = 0, lastA = 0;
    bk.fill(0);
    for (let i = 0; i < tr.length; i += 3) {
      const t = tr[i], h = c[t], ns = tr[i + 1], a = av[t]; let u = h < ns ? h : ns; let m = ns - u;
      if (m) { if (m > a) return 0; for (let q = 0; q < m; q++) p *= x.S[a - q]; sm += m; lastA = a; }
      const nb = tr[i + 2]; if (nb) { u = h - u; m = nb - (u < nb ? u : nb); for (let q = 0; q < m; q++) { const z = a - (ns ? ns : 0) - q; bk[z > 0 ? z : 0]++; } bg += m; }
    }
    let j = c[JOKER]; const big = bg > j ? bg - j : 0, d = sm + big;
    if (d > 10) return 0;
    if (d === 0) return it.v * 1.05;
    for (let z = 0; z < 9; z++) { let q = bk[z]; if (!q) continue; if (j >= q) { j -= q; continue; } q -= j; j = 0; if (d === 1) return it.v * x.WJ(z); const b = x.B[z]; while (q--) p *= b; }
    if (d === 1) return it.v * x.W[lastA];
    return p * it.v;
  }
  function evalHand(list, c, x, know, top) {
    const g = x.o.gamma; let sum = 0; const best = top ? new Map() : null;
    for (const it of list) {
      if (know && !know[it.h]) continue;
      const s = score(it, c, x); if (s <= 0) continue;
      sum += Math.pow(s, g);
      if (top) { const b = best.get(it.h); if (!b || s > b.s) best.set(it.h, { s, it }); }
    }
    const u = Math.pow(sum, 1 / g);
    if (!top) return u;
    return { u, top: [...best.values()].sort((a, b) => b.s - a.s).slice(0, top) };
  }

  // ---------- reading the table ----------
  // READY: how often a player with 0-4 exposures is one tile away, early to late (measured over simulated games).
  const READY = [[0, .01, .04, .1], [.01, .03, .1, .18], [.1, .22, .3, .36], [.3, .4, .45, .5], [.9, .9, .9, .9]];
  function danger(card, v) {
    const out = new Float64Array(NT), av = new Int8Array(NT);
    for (let t = 0; t < NT; t++) av[t] = Math.max(0, TOTAL[t] - v.seen[t]);
    const stage = Math.min(3, (99 - v.wall) / 25 | 0); let cost = 0;
    for (const q of v.others) {
      if (q.dead) continue;
      const ready = READY[Math.min(4, q.exps.length)][stage], th = v.thrown[q.q], acc = new Float64Array(NT); let W = 0, V = 0;
      for (const it of M.reduce(card, q.exps)) {
        let w = 1, need = 0; const tr = it.tri;
        for (let i = 0; i < tr.length; i += 3) {
          const t = tr[i], n = tr[i + 1] + tr[i + 2]; need += n;
          if (tr[i + 1] > av[t]) { w = 0; break; }
          if (tr[i + 2] > av[t]) w *= .45; if (th[t]) w *= .3;
          w *= av[t] >= n ? 1 : .7;
        }
        if (!w) continue; W += w; V += w * it.v;
        for (let i = 0; i < tr.length; i += 3) acc[tr[i]] += w * (tr[i + 1] + tr[i + 2]) / need;
      }
      if (!W) continue; V /= W; cost = Math.max(cost, V);
      for (let t = 0; t < NT; t++) { const d = ready * acc[t] / W; out[t] += (1 - out[t]) * d; }
    }
    out[JOKER] = 0; out[BLANK] = 0; out.cost = cost || 28; return out;
  }

  // ---------- choices ----------
  const uniq = ids => { const m = new Map(); for (const i of ids) if (!m.has(TYPE[i])) m.set(TYPE[i], i); return m; };
  function rankDiscards(card, v, o = {}) { // best first
    const x = context(v, o.p || DEF), list = M.reduce(card, v.exps), c = M.counts(v.hand), dg = o.defense === 0 ? null : danger(card, v), out = [];
    for (const [t, id] of uniq(v.hand)) {
      if (t === BLANK && v.hand.length > 1) continue; // a blank is worth holding: it can become any tile in the discards
      c[t]--; const e = o.detail ? evalHand(list, c, x, o.know, 3) : { u: evalHand(list, c, x, o.know) }; c[t]++;
      let val = 4 * e.u; const dz = dg ? dg[t] : 0; if (dg) val -= dz * 2.4 * dg.cost * (o.defense ?? 1);
      if (t === JOKER) val -= 3;
      out.push({ id, t, u: e.u, top: e.top, danger: dz, val });
    }
    return out.sort((a, b) => b.val - a.val);
  }
  function choosePass(card, v, k, o = {}) {
    const x = context(v, o.p || DEF), c = M.counts(v.hand), out = [], hand = v.hand.filter(i => TYPE[i] < JOKER);
    for (let n = 0; n < k; n++) {
      let best = null;
      for (const [t, id] of uniq(hand)) {
        c[t]--; let u = evalHand(card.list, c, x, o.know); c[t]++;
        if (o.shape !== 0) { if (t === FLOWER) u *= .97; if (out.some(i => TYPE[i] === t)) u *= .985; }
        if (o.noise) u *= 1 + o.noise * (o.rand() - .5) * 2;
        if (!best || u > best.u) best = { u, id, t };
      }
      c[best.t]--; out.push(best.id); hand.splice(hand.indexOf(best.id), 1);
    }
    return out;
  }
  const keepValue = (card, v, gone, o = {}) => { const c = M.counts(v.hand.filter(i => !gone.includes(i))); return evalHand(card.list, c, context(v, o.p || DEF), o.know, o.top || 0); };

  function callOptions(card, v, sizes, o = {}) { // value of passing vs each group size
    const t = TYPE[v.live.id], x = context(v, o.p || DEF), pass = evalHand(M.reduce(card, v.exps), M.counts(v.hand), x, o.know, o.detail ? 3 : 0);
    const out = [{ n: 0, u: o.detail ? pass.u : pass, top: pass.top, val: o.detail ? pass.u : pass }];
    for (const n of sizes) {
      const c = M.counts(v.hand); let need = n - 1; const nat = Math.min(c[t], need); c[t] -= nat; need -= nat; c[JOKER] -= need;
      const list = M.reduce(card, v.exps.concat({ t, n })); if (!list.length) { out.push({ n, u: 0, val: 0, dead: true }); continue; }
      let best = null; // then the best discard
      for (let d = 0; d < BLANK; d++) if (c[d]) { c[d]--; const e = evalHand(list, c, x, o.know, o.detail ? 3 : 0), u = o.detail ? e.u : e; c[d]++; if (!best || u > best.u) best = { u, top: e.top, d }; }
      if (best) out.push({ n, u: best.u, top: best.top, then: best.d, val: best.u * (o.callBias ?? .92) });
    }
    return out.sort((a, b) => b.val - a.val);
  }
  function swapGain(card, v, sw, o = {}) {
    const best = c => { let b = 0; for (let t = 0; t < BLANK; t++) if (c[t]) { c[t]--; b = Math.max(b, evalHand(list, c, x, o.know)); c[t]++; } return b; };
    const x = context(v, o.p || DEF), list = M.reduce(card, v.exps), c = M.counts(v.hand), a = best(c); c[sw.t]--; c[JOKER]++; const b = best(c);
    return a > 0 ? b / a : b > 0 ? 2 : 1;
  }

  function blankPick(card, v, o = {}) { // best use of a blank right now: {t, gain}, gain 1 = no better than holding it
    if (!v.pool.length || !v.hand.some(i => TYPE[i] === BLANK)) return null;
    const x = context(v, o.p || DEF), list = M.reduce(card, v.exps), c = M.counts(v.hand);
    const best = () => { let b = 0; for (let t = 0; t < BLANK; t++) if (c[t]) { c[t]--; b = Math.max(b, evalHand(list, c, x, o.know)); c[t]++; } return b; };
    const base = best(); c[BLANK]--;
    const rough = v.pool.map(t => { c[t]++; const u = evalHand(list, c, x, o.know); c[t]--; return { t, u }; }).sort((a, b) => b.u - a.u).slice(0, 4);
    let top = null; for (const r of rough) { c[r.t]++; const u = best(); c[r.t]--; if (!top || u > top.u) top = { t: r.t, u }; }
    if (!top || top.u <= 0) return null; return { t: top.t, gain: base > 0 ? top.u / base : 9, u: top.u };
  }
  const BLANKGAIN = 1.4; // below this it is better to wait for a more useful discard

  // ---------- bots ----------
  const LEVELS = [
    { id: 0, key: 'fledgling', name: 'Fledgling', animal: 'Sandpiper', know: .4, noise: .5, slip: .22, call: .45, callBias: 1.25, swap: .25, defense: 0, aware: 0, gamma: 1.1, blurb: 'Knows about 4 in 10 hands on the card and misses a lot of calls.' },
    { id: 1, key: 'scout', name: 'Scout', animal: 'Raccoon', know: .62, noise: .28, slip: .1, call: .7, callBias: 1.15, swap: .5, defense: 0, aware: 0, gamma: 1.5, blurb: 'Knows most common hands. Never thinks about what you need.' },
    { id: 2, key: 'tracker', name: 'Tracker', animal: 'Red fox', know: .74, noise: .2, slip: .07, call: .8, callBias: 1.05, swap: .75, defense: .2, aware: 0, gamma: 2, blurb: 'Solid club player. Starts to get careful late in the game.' },
    { id: 3, key: 'ranger', name: 'Ranger', animal: 'Gray wolf', know: 1, noise: .08, slip: .02, call: .95, callBias: .96, swap: .95, defense: .6, aware: 1, gamma: 2.5, blurb: 'Knows the whole card, counts tiles and reads your exposures.' },
    { id: 4, key: 'apex', name: 'Apex', animal: 'Golden eagle', know: 1, noise: 0, slip: 0, call: 1, callBias: .92, swap: 1, defense: 1, aware: 1, gamma: 2.5, blurb: 'Plays the best line it can find every turn, and defends.' }
  ];
  function makeBot(level, card, rand) {
    const L = LEVELS[level]; let know = null;
    if (L.know < 1) { know = card.hands.map(h => rand() < L.know * (h.pts > 35 ? .6 : 1.08) ? 1 : 0); if (know.reduce((a, b) => a + b, 0) < 8) know = card.hands.map(() => rand() < .6 ? 1 : 0); }
    return { level, know: know && Array.from(know) };
  }
  const opts = (bot, rand) => { const L = LEVELS[bot.level]; return { p: { ...DEF, gamma: L.gamma, aware: L.aware, ...(bot.p || {}) }, know: bot.know, noise: L.noise, rand, shape: L.id > 1 ? 1 : 0, defense: L.defense, callBias: L.callBias, ...(bot.o || {}) }; };
  const bot = {
    pass(card, v, b, k, rand) { return choosePass(card, v, k, opts(b, rand)); },
    wantsSecond(card, v, b, rand) { const c = M.counts(v.hand); let d = 14; for (const it of card.list) if (!b.know || b.know[it.h]) d = Math.min(d, M.dist(it, c)); return d > 4; },
    courtesy(card, v, b, rand) { const o = opts(b, rand), c = M.counts(v.hand); let d = 14; for (const it of card.list) if (!b.know || b.know[it.h]) d = Math.min(d, M.dist(it, c)); return choosePass(card, v, d <= 4 ? 1 : d === 5 ? 2 : 3, o); },
    swap(card, v, b, list, rand) { const L = LEVELS[b.level]; for (const sw of list) if (rand() < L.swap && swapGain(card, v, sw, opts(b, rand)) > 1.001) return sw; return null; },
    blank(card, v, b, rand) { const L = LEVELS[b.level]; if (rand() > L.swap) return null; const r = blankPick(card, v, opts(b, rand)); return r && r.gain > (v.wall < 16 ? 1.01 : b.bg || BLANKGAIN) ? r.t : null; },
    discard(card, v, b, rand) {
      const L = LEVELS[b.level], r = rankDiscards(card, v, opts(b, rand));
      if (L.slip && rand() < L.slip) { const pool = r.filter(x => x.t < JOKER); if (pool.length) return pool[Math.min(pool.length - 1, 1 + rand() * 4 | 0)].id; }
      if (L.noise) { const top = Math.max(1e-6, Math.abs(r[0].val)); r.forEach(x => x.val += top * L.noise * (rand() - .5)); r.sort((a, b) => b.val - a.val); }
      return r[0].id;
    },
    call(card, v, b, sizes, rand) { const L = LEVELS[b.level]; if (!sizes.length || rand() > L.call) return 0; const r = callOptions(card, v, sizes, opts(b, rand)); return r[0].val > 0 ? r[0].n : 0; }
  };

  // ---------- grading: compare a choice with the strongest line, from the same information ----------
  // Each returns {area: loss 0-1}. 0 = as good as the best move found.
  const cl = x => Math.max(0, Math.min(1, x));
  const grade = {
    pass(card, v, ids) {
      const k = ids.length; if (!k) return null;
      const best = choosePass(card, v, k, { shape: 0 }), a = keepValue(card, v, ids), b = keepValue(card, v, best);
      return { loss: { passing: b > a ? cl(1 - a / b) : 0 }, best };
    },
    discard(card, v, id) {
      if (TYPE[id] === BLANK) return null;
      // Compared with the best all-round discard, so giving up a little of your hand to stay safe costs nothing.
      const r = rankDiscards(card, v, { detail: true }), t = TYPE[id], me = r.find(x => x.t === t), best = r[0], loss = {};
      const lead = x => x.top[0] ? x.top[0].s : 0;
      if (best.u > 1e-9) { loss.discards = cl(1 - me.u / best.u); loss.hand = lead(best) ? cl(1 - lead(me) / lead(best)) : 0; }
      const dz = r.map(x => x.danger), spread = Math.max(...dz) - Math.min(...dz);
      if (spread > .04) loss.defense = me === best ? 0 : cl((me.danger - best.danger) / spread);
      return { loss, best, me, rank: r.indexOf(me) + 1, of: r.length };
    },
    call(card, v, sizes, n) {
      const r = callOptions(card, v, sizes, { detail: true }), me = r.find(x => x.n === n), best = r[0];
      if (best.val <= 1e-9) return null;
      return { loss: { calling: cl(1 - me.val / best.val) }, best, me };
    },
    swap(card, v, list) { const g = Math.max(1, ...list.map(s => swapGain(card, v, s))); return { loss: { calling: cl(1 - 1 / g) }, gain: g }; }
  };
  const api = { view, context, score, evalHand, danger, rankDiscards, choosePass, keepValue, callOptions, swapGain, blankPick, BLANKGAIN, LEVELS, makeBot, bot, grade, DEF, READY };
  if (typeof module !== 'undefined') module.exports = api; else root.MJAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
