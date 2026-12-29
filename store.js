/* Saving. Three homes, in this order:
   1. your own server (server.py)       -> /api/...
   2. a Claude artifact                 -> its private per-person database
   3. always, a copy in this browser    -> localStorage */
(function (root) {
  const KEY = 'fgm-save', GAME = 'fgm-game';
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  let remote = null, timer = 0, busy = false, again = false, ready = false, latest = null, state = 'this browser only';
  async function server() {
    if (!/^https?:$/.test(location.protocol)) return null;
    try {
      const r = await fetch('api/load', { cache: 'no-store' }); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null;
      const d = await r.json(); if (!d || d.app !== 'field-guide-mahjong') return null;
      const put = (p, b) => fetch('api/' + p, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(x => { if (!x.ok) throw new Error(x.status); });
      return { where: 'your server', data: d, save: s => put('save', s), card: c => put('card/' + encodeURIComponent(c.id), c), drop: id => put('card/' + encodeURIComponent(id), { deleted: true }) };
    } catch { return null; }
  }
  async function claudeDb() {
    if (!root.claude || !root.claude.use) return null;
    try {
      const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]); if (!db || !user) return null;
      const id = await user.id(); if (!id) return null;
      const col = db.collection('data/users/' + id), snap = await col.get(); let save = null; const cards = [];
      for (const d of snap.docs) { const v = d.data(); if (!v) continue; try { if (d.id === 'save') save = JSON.parse(v.json); else if (d.id.startsWith('card-')) cards.push(JSON.parse(v.json)); } catch { } }
      if (snap.metadata && snap.metadata.fromCache && !snap.docs.length) return null;
      return { where: 'your Claude account', data: { save, cards }, save: s => col.doc('save').set({ json: JSON.stringify(s) }), card: c => col.doc('card-' + c.id).set({ json: JSON.stringify(c) }), drop: i => col.doc('card-' + i).delete() };
    } catch { return null; }
  }
  async function connect() { // returns what the remote home holds, or null
    remote = root.claude ? await claudeDb() : await server(); ready = true; if (!remote) return null;
    state = remote.where; return remote.data;
  }
  async function flush() {
    if (!remote || !latest) return; if (busy) { again = true; return; }
    busy = true; try { await remote.save(latest); state = remote.where; } catch { state = 'this browser (saving to ' + remote.where + ' failed)'; } busy = false; if (again) { again = false; flush(); }
  }
  root.MJSTORE = {
    local: () => ls.get(KEY), connect, where: () => state, ready: () => ready,
    save(s) { latest = s; ls.set(KEY, s); clearTimeout(timer); timer = setTimeout(flush, 900); }, flush,
    card: c => remote ? remote.card(c).catch(() => { }) : null, drop: id => remote ? Promise.resolve(remote.drop(id)).catch(() => { }) : null,
    game: g => ls.set(GAME, g), loadGame: () => ls.get(GAME)
  };
})(window);
