/* Tile sounds.
   iPads and iPhones pause ("interrupt") web audio whenever the app is left, the screen locks or another app
   makes a sound, and often never bring that player back. So: after any interruption the next tap builds a new
   player, and a silent loop keeps the speaker awake during a game so short sounds aren't swallowed. */
(function (root) {
  // Each sound is a few ringing tones plus a tiny click: [tones Hz], how long it rings (s), loudness 0-1, taps
  const KINDS = {
    pick: { f: [3100, 4700], ring: .010, vol: .26 },
    draw: { f: [2500, 3900], ring: .014, vol: .34 },
    toss: { f: [1750, 2900, 4300], ring: .020, vol: .55 },
    pass: { f: [1500, 2500, 3900], ring: .020, vol: .5, taps: [0, .07, .14] },
    call: { f: [1300, 2200, 3600], ring: .026, vol: .62, taps: [0, .08] },
    swap: { f: [2100, 3300, 5000], ring: .024, vol: .55, taps: [0, .09] },
    ask: { f: [880, 1320], ring: .09, vol: .4 },
    win: { f: [1047, 1568, 2093], ring: .2, vol: .5, taps: [0, .13, .26] },
    end: { f: [660, 880], ring: .16, vol: .42 }
  };
  const Ctx = () => root.AudioContext || root.webkitAudioContext;
  let ctx = null, stale = false, keep = null, bufs = {}, mark = null, free = 0, enabled = () => true, active = () => false;

  function samples(kind, rate) { // same waveform every time, so every play is equally loud
    const k = KINDS[kind], taps = k.taps || [0], n = Math.ceil((taps[taps.length - 1] + k.ring * 7 + .01) * rate), d = new Float32Array(n); let seed = 7, peak = 0;
    taps.forEach((at, j) => {
      const s = at * rate | 0, up = kind === 'win' ? [1, 1.26, 1.5][j] : 1;
      for (let i = s; i < n; i++) { const t = (i - s) / rate; let v = 0; k.f.forEach((f, q) => { v += Math.sin(6.2832 * f * up * t) * Math.exp(-t / (k.ring / (1 + q * .5))) / (1 + q * .7); }); seed = (seed * 16807) % 2147483647; v += (seed / 1073741824 - 1) * Math.exp(-t / .0012) * .8; d[i] += v * Math.min(1, t / .0004); }
    });
    for (const v of d) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= k.vol / peak; return d;
  }
  function build() {
    if (!Ctx()) return false; const old = ctx; keep = null; bufs = {}; mark = null; free = 0; stale = false;
    try { ctx = new (Ctx())(); } catch { ctx = old; return false; }
    if (old) try { const p = old.close && old.close(); if (p && p.catch) p.catch(() => { }); } catch { }
    ctx.onstatechange = () => { if (ctx && ctx.state !== 'running' && ctx.state !== 'suspended') stale = true; else if (ctx && ctx.state === 'running') awake(); };
    return true;
  }
  function buffer(kind) { if (!bufs[kind]) { const d = samples(kind, ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); bufs[kind] = b; } return bufs[kind]; }
  function awake() { // a loop far too quiet to hear, only while a game is on screen
    const want = enabled() && active() && !document.hidden; if (!ctx || ctx.state !== 'running') return;
    if (want && !keep) { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (i % 2 ? 1 : -1) * 1e-5; keep = ctx.createBufferSource(); keep.buffer = b; keep.loop = true; keep.connect(ctx.destination); keep.start(); }
    else if (!want && keep) { try { keep.stop(); } catch { } keep = null; }
  }
  const resume = () => { try { const p = ctx.resume(); return p && p.then ? p : Promise.resolve(); } catch { return Promise.reject(); } };
  function stuck() { // says it's running, but its clock has stopped
    if (!ctx || ctx.state !== 'running') { mark = null; return false; } const now = Date.now(), t = ctx.currentTime; if (!mark) { mark = [now, t]; return false; }
    if (now - mark[0] < 400) return false; const dead = t - mark[1] < .05; mark = [now, t]; return dead;
  }
  function wake() { // runs on every tap: the only moment an iPad lets a page start audio
    if (!enabled()) return; if (!ctx || stale || ctx.state === 'closed' || stuck()) { if (!build()) return; }
    if (ctx.state !== 'running') resume().then(awake, () => { }); else awake();
  }
  function start(kind, rate) {
    const s = ctx.createBufferSource(); s.buffer = buffer(kind); if (s.playbackRate) s.playbackRate.value = rate; s.connect(ctx.destination);
    const at = Math.max(ctx.currentTime + .005, free); free = at + .06; s.start(at); awake(); // never two in the same instant
  }
  function play(kind, rate = 1) {
    if (!enabled() || !KINDS[kind] || document.hidden) return;
    try {
      if (!ctx && !build()) return; if (ctx.state === 'running') return start(kind, rate);
      const asked = Date.now(), c = ctx; resume().then(() => { if (c === ctx && ctx.state === 'running' && Date.now() - asked < 300) start(kind, rate); }, () => { stale = true; });
    } catch { stale = true; }
  }
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) root.addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stale = true; awake(); } else if (ctx && enabled()) resume().then(awake, () => { }); });
  root.addEventListener('pageshow', e => { if (e.persisted) stale = true; });
  root.MJSOUND = { play, wake, samples, KINDS, reset() { stale = true; wake(); }, setup(o) { enabled = o.enabled; active = o.active; } };
})(window);
