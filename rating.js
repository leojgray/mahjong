/* Turns graded moves into a rating. The curves below come from thousands of simulated games: they are the
   average loss each bot level shows in each skill, so "1200" means "makes choices about as well as Tracker". */
(function (root) {
  const STEPS = [600, 900, 1200, 1500, 1800];
  const AREAS = {
    passing: { name: 'Passing', w: .2, half: 6, curve: [.16, .103, .084, .013, 0], tip: 'In the Charleston, pick two or three hands early and pass tiles that fit none of them.' },
    hand: { name: 'Hand choice', w: .25, half: 45, curve: [.064, .038, .027, .0065, 0], tip: 'You sometimes throw a tile your best hand needed. Pin a hand on the card and check it before you discard.' },
    discards: { name: 'Discards', w: .25, half: 45, curve: [.071, .042, .031, .0076, 0], tip: 'Throw tiles that fit no hand first, and keep pairs that serve two hands.' },
    calling: { name: 'Calling', w: .15, half: 40, curve: [.037, .019, .016, .002, 0], tip: 'Call when the group is in your hand on the card. Pass when it would lock you into a weaker one.' },
    defense: { name: 'Defense', w: .15, half: 12, curve: [.146, .125, .052, .009, 0], tip: 'After someone shows two groups, look up which hands fit them before you throw a new tile.' }
  };
  function toRating(area, loss) {
    const c = AREAS[area].curve;
    if (loss >= c[0]) return Math.max(300, 600 - 300 * (loss - c[0]) / c[0]);
    for (let i = 1; i < 5; i++) if (loss >= c[i]) return STEPS[i] - 300 * (loss - c[i]) / (c[i - 1] - c[i]);
    return 1800;
  }
  const to100 = r => Math.round(Math.max(0, Math.min(100, (r - 300) / 15)));
  const fresh = () => ({ games: 0, areas: {}, adj: 0, rating: null, hist: [] });
  // sums: {area: [total loss, moves]}. table: average bot rating. res: +1 win, 0 wall game, -1 loss
  function gameScore(sums) { const out = {}; let s = 0, w = 0; for (const a in AREAS) if (sums[a] && sums[a][1]) { const r = toRating(a, sums[a][0] / sums[a][1]); out[a] = r; s += r * AREAS[a].w; w += AREAS[a].w; } return { areas: out, overall: w ? s / w : null }; }
  function update(R, sums, table, res) {
    for (const a in AREAS) {
      if (!sums[a] || !sums[a][1]) continue; const A = R.areas[a] || (R.areas[a] = { sum: 0, n: 0 }), keep = Math.pow(.5, sums[a][1] / (AREAS[a].half * 5)); // older moves fade
      A.sum = A.sum * keep + sums[a][0]; A.n = A.n * keep + sums[a][1]; A.r = toRating(a, A.sum / A.n);
    }
    let s = 0, w = 0; for (const a in AREAS) if (R.areas[a]) { s += R.areas[a].r * AREAS[a].w; w += AREAS[a].w; }
    if (!w) return R;
    const base = s / w, before = R.rating ?? base;
    // results nudge the number a little: mostly it rests on choices, because tiles are luck
    const expect = .8 / (1 + Math.pow(10, (table - before) / 500)) * .5; R.adj = Math.max(-120, Math.min(120, R.adj * .97 + 14 * ((res > 0 ? 1 : res === 0 ? expect : 0) - expect)));
    R.rating = Math.round(Math.max(300, Math.min(1900, base + R.adj))); R.games++; return R;
  }
  const levelFor = r => r === null || r === undefined ? 0 : Math.max(0, Math.min(4, Math.round((r - 600) / 300)));
  const api = { AREAS, STEPS, toRating, to100, fresh, gameScore, update, levelFor };
  if (typeof module !== 'undefined') module.exports = api; else root.MJRATE = api;
})(typeof window !== 'undefined' ? window : globalThis);
