// What you have caught so far. Kept on this device at once, then online: in the account you are logged in to, or, before that, in your own private corner of the page's store.
// Counts are kept as slips, one per device, that only ever go up; a total is all of its slips together, so two devices can never undo each other.
// Everything that talks to the online store is in this file: in Claude the store is the page's own, on the website it is cloud.js. accounts/<key> = { name, pin, id }, where the key comes from the username; accounts/<id>/devices/<slip> = { star, kyle, gold }. The id never changes, so a new username keeps everything (the very first accounts have no id: theirs is their first key).
window.STATS = (() => {
  const KEY = 'tiny-ink-stats', KINDS = ['star', 'kyle', 'gold'], n = v => Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0; // add a new thing to collect here
  const each = f => Object.fromEntries(KINDS.map(k => [k, f(k)])), tidy = o => each(k => n(o && o[k])), most = (a, b) => each(k => Math.max(a[k], b[k])), some = o => KINDS.some(k => o[k]);
  const fresh = () => ({ id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), own: tidy(), others: tidy(), acct: null });
  let me = fresh(), where = null, home = null, box = null, off = null, busy = false, sent = '', again = 0, tell = () => {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (_) {} };
  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o.id === 'string') { const was = me.id; me = { id: o.id, own: tidy(o.own), others: tidy(o.others), acct: o.acct && o.acct.key ? { key: String(o.acct.key), id: String(o.acct.id || o.acct.key), name: String(o.acct.name), pic: String(o.acct.pic || '') } : null }; return was !== me.id; } } catch (_) {} return false; }
  read();
  async function send() { // one save at a time, and only when something changed
    if (!box || busy || !some(me.own)) return; const now = JSON.stringify(me.own), to = box, id = me.id; if (id + now === sent) return; busy = true;
    try { await to.doc(id).set(JSON.parse(now)); sent = id + now; again = 0; } catch (_) { if (again++ < 4) setTimeout(send, 4000 * again); busy = false; return; }
    busy = false; send();
  }
  let picking = 0; // the profile picture: just the name of one in faces.js
  const faceOf = async id => { if (where.face) return String(await where.face(id) || ''); const q = await where.doc('faces/' + id).get(); return q.exists ? String(q.data().pic || '') : ''; };
  async function setFace(pic) { const a = me.acct; if (!a) return ''; const was = a.pic, turn = ++picking; a.pic = pic; keep(); tell(); try { await ready; if (!where) throw { code: 'no store' }; await soon(where.face ? where.face(a.id, pic) : where.doc('faces/' + a.id).set({ pic })); return ''; } catch (e) { if (picking === turn && me.acct && me.acct.id === a.id) { me.acct.pic = was; keep(); tell(); } return why(e) === 'nostore' ? 'nochange' : why(e); } finally { if (picking === turn) picking = 0; } }
  function attach() { // listen to the slips that make up this total
    if (off) off(); off = null; if (!where) return; box = me.acct ? where.collection('accounts/' + me.acct.id + '/devices') : home; if (!box) return;
    if (me.acct && where.nameOf) { const a = me.acct; where.nameOf(a.id).then(async v => { if (!v || v === a.name) return; const q = await where.doc('accounts/' + keyOf(v)).get(); if (q.exists && (q.data().id || keyOf(v)) === a.id && me.acct === a && v !== a.name) { me.acct = { ...a, name: v, key: keyOf(v) }; keep(); tell(); } }).catch(() => {}); } // renamed on another device
    if (me.acct) { const a = me.acct; faceOf(a.id).then(p => { if (me.acct && me.acct.id === a.id && p && p !== me.acct.pic && !picking) { me.acct.pic = p; keep(); tell(); } }).catch(() => {}); } // chosen on another device
    off = box.onSnapshot(q => { if (q.metadata.fromCache) return; const o = tidy(); q.docs.forEach(d => { const v = tidy(d.data()); if (d.id !== me.id) KINDS.forEach(k => { o[k] += v[k]; }); else me.own = most(me.own, v); }); me.others = o; keep(); }, () => {}); send();
  }
  const total = k => me.own[k] + me.others[k], seen = each(total);
  const ready = (async () => { try {
    if (window.CLOUD) { where = window.CLOUD; attach(); return; } if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = user && await user.id(); if (!db) return;
    where = db; if (id) home = db.collection('data/users/' + id); attach();
  } catch (_) {} })();
  document.addEventListener('visibilitychange', () => { again = 0; send(); }); addEventListener('online', () => { again = 0; send(); }); // back from somewhere without a signal

  // ---- accounts. Not a safe: a name and three digits, for friends
  const letters = s => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].length : [...s].length, clean = s => String(s).normalize('NFC').replace(/\s+/g, ' ').trim();
  const mix = (s, seed) => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const keyOf = name => { const s = name.toLowerCase(); return 'u' + mix(s, 1) + mix(s, 2); }, pinOf = (key, pin) => mix(key + ':' + pin, 3); // capitals don't matter in a name
  const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(no, 12000, { code: 'slow' }))]), why = e => e && ['no store', 'invalid_argument', 'not_granted', 'revoked', 'capability_disabled'].includes(e.code) ? 'nostore' : 'offline';
  async function join(key, id, name) { // everything caught before logging in comes along, slip by slip
    if (where.hello) await soon(where.hello(id, name)).catch(() => {}); const to = where.collection('accounts/' + id + '/devices'), have = Object.fromEntries((await soon(to.get())).docs.map(d => [d.id, tidy(d.data())])), old = !me.acct && home ? (await soon(home.get())).docs : [], bring = {}; old.forEach(d => { bring[d.id] = tidy(d.data()); });
    bring[me.id] = most(bring[me.id] || tidy(), me.own); for (const s in bring) { const v = most(have[s] || tidy(), bring[s]); if (some(v) && JSON.stringify(v) !== JSON.stringify(have[s])) await soon(to.doc(s).set(v)); have[s] = v; }
    for (const d of old) try { await soon(home.doc(d.id).delete()); } catch (_) {}
    me.own = most(have[me.id], me.own); me.others = each(k => Object.keys(have).reduce((a, s) => a + (s === me.id ? 0 : have[s][k]), 0)); me.acct = { key, id, name, pic: '' }; keep(); attach(); tell();
  }
  async function enter(isNew, name, pin) { // '' when it worked, or what went wrong
    name = clean(name); const c = letters(name); if (c < 3) return 'short'; if (c > 10) return 'long'; if (!/^\d{3}$/.test(pin)) return 'pin';
    try { await soon(ready); if (!where) throw { code: 'no store' }; const key = keyOf(name), doc = where.doc('accounts/' + key); let id = key; const q = await soon(doc.get()); if (!q.exists && q.metadata.fromCache) return 'offline';
      if (isNew) { if (q.exists) return 'taken'; id = 'p' + fresh().id; try { await soon(doc.set({ name, pin: pinOf(key, pin), id })); } catch (e) { if (e.code !== 'not_granted') throw e; id = key; await soon(doc.set({ name, pin: pinOf(key, pin) })); } } else { if (!q.exists) return 'nobody'; if (q.data().pin !== pinOf(key, pin)) return 'wrong'; name = String(q.data().name); id = q.data().id || key; }
      await join(key, id, name); return '';
    } catch (e) { return why(e); }
  }
  async function mine(pin) { // my own record, if the passcode is right
    await soon(ready); if (!where) throw { code: 'no store' }; const q = await soon(where.doc('accounts/' + me.acct.key).get()); if (!q.exists) throw { code: 'slow' }; const r = q.data(); if (r.pin !== pinOf(me.acct.key, pin)) throw 'wrong'; return r;
  }
  const attempt = async f => { try { return await f() || ''; } catch (e) { return typeof e === 'string' ? e : why(e) === 'nostore' ? 'nochange' : why(e); } };
  const check = pin => attempt(async () => { if (!/^\d{3}$/.test(pin)) return 'pin'; await mine(pin); });
  const repin = (old, pin) => attempt(async () => { if (!/^\d{3}$/.test(pin)) return 'pin'; const r = await mine(old); await soon(where.doc('accounts/' + me.acct.key).set({ ...r, pin: pinOf(me.acct.key, pin), was: r.pin })); });
  const rename = (name, pin) => attempt(async () => { // the new name first, then the shared name, and only then is the old one let go; if it stops halfway, trying again finishes it
    name = clean(name); const c = letters(name); if (c < 3) return 'short'; if (c > 10) return 'long'; if (!/^\d{3}$/.test(pin)) return 'pin';
    const r = await mine(pin), { key: old, id } = me.acct, key = keyOf(name), to = where.doc('accounts/' + key), rec = { name, pin: pinOf(key, pin), id };
    if (key === old) await soon(to.set({ ...rec, was: r.pin })); else { const q = await soon(to.get()); if (q.exists && q.data().id !== id) return 'used'; await soon(to.set(q.exists ? { ...rec, was: q.data().pin } : rec)); }
    if (where.hello) await soon(where.hello(id, name)); me.acct = { key, id, name, pic: me.acct.pic }; keep(); tell(); if (key !== old) { const was = where.doc('accounts/' + old); await soon(was.set({ ...r, was: r.pin, gone: true })).then(() => soon(was.delete())).catch(() => {}); } // only someone with the passcode may mark a record as gone, and only a marked one can be removed
  });
  async function leave() { // log out: this device starts a clean slip, the account keeps everything
    if (!me.acct) return ''; try { if (some(me.own)) { if (!box) throw { code: 'slow' }; await soon(box.doc(me.id).set({ ...me.own })); } } catch (e) { return 'offline'; }
    me = fresh(); sent = ''; keep(); attach(); KINDS.forEach(k => { seen[k] = 0; }); tell(); return '';
  }
  return { total, seen, add(k) { if (read()) { attach(); tell(); } me.own[k]++; keep(); send(); }, // seen: the number last shown in the collection, so it can count up from there
    face: () => me.acct ? me.acct.pic || '' : '', setFace, who: () => me.acct && me.acct.name, create: (a, b) => enter(true, a, b), login: (a, b) => enter(false, a, b), leave, check, repin, rename, changed(f) { tell = f; } };
})();
// The Arakanian digits 0 to 9, traced from the user's own font: [left, bottom, right, top], outline (y points up).
window.ARK = [
  [[70, 172, 432, 526], 'M294 526 339 510 396 461 424 408 432 339 420 282 404 253 351 200 286 172H221L151 200L98 253L70 318V379L98 445L151 497L204 522ZM176 453 143 412 131 359 139 302 176 253 221 229H298L326 245L363 282L379 314V388L355 432L318 465L269 481H225Z'],
  [[121, 119, 194, 550], 'M158 550 166 542V526L178 506L182 310L194 237V143L174 119L145 123L133 143L121 489L125 522L141 550Z'],
  [[70, 143, 542, 522], 'M294 522 318 489 322 363 331 355H526L542 335L526 314L335 310V160L318 143H294L278 160L265 221V282L253 314H82L70 331L82 343L253 351L261 359V493L282 522Z'],
  [[70, 74, 469, 554], 'M265 542 278 506V449L290 371H310L404 453L432 457L449 449L436 412L326 318L343 298L449 229L465 212L469 188L457 172H428L359 229L310 257L302 245L318 94L302 74H274L257 94L249 229L237 245L217 241L107 151L82 155L70 176L111 225L212 298L229 318L94 420L82 445L86 461L107 465L217 396L225 404L221 514L225 534L245 554Z'],
  [[70, 74, 563, 563], 'M563 542V123L546 90L229 82L119 74L90 86L70 115V359L86 546L115 563H546ZM131 139 160 131 502 127 514 151 510 514 502 522H131Z'],
  [[70, 58, 469, 534], 'M90 534H111L160 518L286 514L445 522L457 510L449 493L428 485L383 481H131L127 449L135 388L139 123L147 115H212L237 127H420L428 135L424 290L412 298L388 286H265L253 314L265 326H371L396 339L445 343L465 322L469 107L461 86H245L225 74L139 70L127 58L86 62L74 90L70 143V518Z'],
  [[70, -11, 644, 636], 'M347 151 363 115V54L371 21L363 1L347 -11H326L310 1L298 50L294 107L310 151L322 160ZM208 221 119 143H94L82 155V184L123 225L168 253L204 257L217 249ZM481 265 510 257 595 200 611 196 632 180V147L616 135L595 139L489 200L477 212L469 253ZM624 457 538 412 497 408 489 420 497 436 526 440 616 493H632L644 477ZM82 493H98L139 457L217 408L212 392L196 383L123 424L70 473ZM363 620 359 481 335 485 331 599 322 616 343 636Z'],
  [[70, 160, 827, 493], 'M827 318V184L799 160L778 168L766 188V453H725L677 440H591L575 396V310L563 278L559 208L526 188L286 184L261 196L241 233L249 436L115 440L107 432V383L94 339V180L82 172L70 180V363L78 375L82 453L98 469H241L265 481L286 477L302 457L306 420L302 249L363 229H518L530 241L550 461L567 481H721L782 493L815 477Z'],
  [[70, 143, 970, 493], 'M86 477 107 493H925L953 481L970 457V176L945 143H103L86 160L74 221L70 428ZM139 188 432 180 485 184 493 192 497 440 489 449 143 445ZM559 449 550 440 554 192 563 184 607 180 925 184 933 192 929 449Z'],
  [[70, 107, 823, 469], 'M94 465 115 469H807L823 453V139L799 115H282L111 107L86 115L70 143L74 440ZM611 318 620 286 624 164 632 155H770L782 168L778 420L611 424ZM347 225 355 164 367 155 554 160V400L567 420L347 424ZM119 343 127 298 131 168 139 160H282L290 420L123 424Z']
];
