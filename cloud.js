// The online store for the website: a Firebase Realtime Database, spoken to directly. It offers the same few calls as the store inside Claude, so stats.js doesn't care which one it has.
// accounts/<key> = { name, pin, id }   tally/<id>/<slip> = { star, kyle, gold }   names/<id> = the name, for leaderboards.   faces/<id> = which profile picture. The rules that guard it are in database.rules.json.
window.CLOUD = (() => {
  if (window.claude || !/^https?:$/.test(location.protocol)) return null;
  const BASE = 'https://magicworld-b575d-default-rtdb.firebaseio.com/', Q = '';
  const at = p => p.replace(/^accounts\/([^/]+)\/devices/, 'tally/$1'), url = p => BASE + at(p) + '.json' + Q, last = p => p.split('/').pop();
  const snap = (id, v) => ({ id, exists: v != null, metadata: { fromCache: false }, data: () => v == null ? undefined : v }), list = v => ({ metadata: { fromCache: false }, docs: Object.entries(v || {}).map(([id, d]) => snap(id, d)) });
  async function ask(p, method, body) {
    const r = await fetch(url(p), { method: method || 'GET', cache: 'no-store', keepalive: !!body, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => { throw { code: 'unavailable' }; });
    if (!r.ok) throw { code: r.status === 401 || r.status === 403 ? 'not_granted' : 'unavailable' }; return r.json();
  }
  const doc = p => ({ get: async () => snap(last(p), await ask(p)), set: v => ask(p, at(p).startsWith('tally/') ? 'PATCH' : 'PUT', v) /* counts are merged, so an older copy of the game can never drop a newer kind of thing */, delete: () => ask(p, 'DELETE') });
  function watch(p, f) { // the database calls back whenever something under p changes
    let es = null, tree = null; const open = () => {
      if (es) return; es = new EventSource(url(p)); const take = merge => e => { const { path, data } = JSON.parse(e.data), k = path.split('/').filter(Boolean);
        const put = (o, k, v) => { if (!k.length) return v; o = o && typeof o === 'object' ? { ...o } : {}; const n = put(o[k[0]], k.slice(1), v); if (n == null) delete o[k[0]]; else o[k[0]] = n; return o; };
        if (merge) for (const x in data) tree = put(tree, [...k, ...x.split('/')], data[x]); else tree = put(tree, k, data); f(list(tree)); };
      es.addEventListener('put', take(false)); es.addEventListener('patch', take(true)); es.addEventListener('cancel', shut);
    }, shut = () => { if (es) es.close(); es = null; }, vis = () => document.hidden ? shut() : open(); // nobody looking: hang up, and ring again later
    document.addEventListener('visibilitychange', vis); vis(); return () => { document.removeEventListener('visibilitychange', vis); shut(); };
  }
  return { doc, collection: p => ({ doc: id => doc(p + '/' + id), get: async () => list(await ask(p)), onSnapshot: f => watch(p, f) }), hello: (id, name) => ask('names/' + id, 'PUT', name), nameOf: id => ask('names/' + id), face: (id, pic) => pic ? ask('faces/' + id, 'PUT', pic) : ask('faces/' + id) };
})();

// A new version of the game? Pick it up as the game opens, before anything has been touched, or when the player comes back to it; never while they are in the middle of something.
(() => {
  const mine = document.documentElement.dataset.build; if (window.claude || !mine || !/^https?:$/.test(location.protocol)) return; let next = '', asked = 0;
  const sw = navigator.serviceWorker, reg = sw ? sw.register('sw.js', { updateViaCache: 'none' }).catch(() => null) : null; if (reg && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // sw.js keeps the game on the phone
  async function landed(v) { // is that version here? Without a saved copy it comes straight from the web; with one, all of it has to be saved first
    if (!sw || !sw.controller) return true; const r = await reg; if (!r) return true;
    for (let i = 0; i < 240; i++) { if (await (await fetch('saved-build')).text() === v) return true; if (i % 30 === 0) r.update().catch(() => {}); await new Promise(f => setTimeout(f, 500)); } return false;
  }
  const look = async () => { if (Date.now() - asked < 60000) return; asked = Date.now(); try { const m = /data-build="(\w+)"/.exec(await (await fetch('index.html?t=' + asked, { cache: 'no-store' })).text()); if (m && m[1] !== mine && await landed(m[1])) next = m[1]; } catch (_) {} };
  const swap = () => { try { if (!next || (window.PEDAL && PEDAL.holding()) || (window.CAMERA && CAMERA.state() !== 'off') || sessionStorage.getItem('tiny-ink-build') === next) return; sessionStorage.setItem('tiny-ink-build', next); location.replace(location.pathname + '?v=' + next); } catch (_) {} };
  document.addEventListener('visibilitychange', async () => { if (document.hidden) return; await look(); swap(); }); setInterval(look, 600000);
  let touched = false; for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { touched = true; }, { capture: true, once: true });
  window.FRESH = Promise.race([look().then(() => { if (!next || touched) return; swap(); return new Promise(r => setTimeout(r, 4000)); }), new Promise(r => setTimeout(r, 5000))]); // a phone may open an old saved copy: change it at the door. Whoever wants to ask the player something waits for this
  addEventListener('pageshow', e => { if (e.persisted) look().then(swap); });
})();
