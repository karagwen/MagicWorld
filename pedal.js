// The loop pedal. Press record, play (the loop starts with your first sound), press stop: it goes round and round. Every later loop falls in step with the first one.
// Nothing listens to the room: it copies the game's own sounds straight off the wire, without the background hum, the travelling sounds or the other loops.
window.PEDAL = (() => {
  const M = Math, MAX = 6, LONGEST = 30, TAIL = 1.8, COLS = ['#ff5a5f', '#ffb400', '#38c172', '#2f9bff', '#a05bff', '#ff6ac1'], BINS = 96;
  let on = false, seen = null, rig = null, tap = null, tapping = false, rec = null, base = 0, anchor = 0, loops = []; const takers = new Set();

  // ---- the tape
  function got(c) { for (const r of takers) { r.tape.push(c); if (r === rec && r.mode === 'armed') while (r.tape.length > 24) r.tape.shift(); } if (!takers.size && tapping) { tapping = false; tap.run(false); } }
  async function wire() { // the exact way, or, on a browser that can't, the old way
    const { ac, live } = rig; try { await ac.audioWorklet.addModule('loop-tap.js' + (window.VER || '')); const n = new AudioWorkletNode(ac, 'loop-tap', { channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2] }); live.connect(n); n.connect(ac.destination); n.port.onmessage = e => got(e.data); return { kind: 'worklet', run: v => n.port.postMessage(v) }; } catch (_) {}
    const n = ac.createScriptProcessor(2048, 2, 2); let f = -1, run = false; live.connect(n); n.connect(ac.destination);
    n.onaudioprocess = e => { if (!run) { f = -1; return; } const now = M.round(ac.currentTime * ac.sampleRate) - 2048; if (f < 0 || M.abs(now - f) > 6000) f = now; const b = e.inputBuffer; got({ f, a: [b.getChannelData(0).slice(), b.getChannelData(1).slice()] }); f += 2048; };
    return { kind: 'script', run: v => { run = v; } };
  }
  let wiring = null; const ready = () => { S.boot(); rig = S.rig(); return rig && (wiring = wiring || wire().then(t => { tap = t; if (takers.size) { tapping = true; tap.run(true); } })); };
  S.onNote = t => { // something was just played
    for (const r of takers) if (r !== rec && !r.cut) r.cut = t; // it doesn't belong to the loop that has only just ended
    if (!rec) return; if (rec.mode === 'armed') { rec.mode = 'on'; rec.t0 = t; rec.hits = [t]; face(); } else if (t - rec.hits[rec.hits.length - 1] > .07) rec.hits.push(t);
  };
  function even(hits, L) { // a foot is never exactly on time: if what you played has a steady beat, let the loop end on it
    if (hits.length < 4) return L; const d = hits.slice(1).map((t, i) => t - hits[i]).sort((a, b) => a - b), lo = d.filter(x => x < d[0] * 1.3), u0 = lo[lo.length >> 1]; if (u0 < .11) return L;
    let u = u0; const all = hits.slice(1).map(t => t - hits[0]); for (let k = 0; k < 3; k++) { let a = 0, b = 0; for (const x of all) { const n = M.round(x / u); a += x * n; b += n * n; } u = a / b; }
    if (all.some(x => M.abs(x / u - M.round(x / u)) > .24)) return L; const N = M.max(1, M.round(L / u)) * u; return M.abs(N - L) < u * .36 ? N : L;
  }
  function start() {
    if (loops.length >= MAX) { shake(); return; } ready(); if (!rig) return; rec = { mode: 'armed', tape: [], hits: [] }; takers.add(rec); if (tap && !tapping) { tapping = true; tap.run(true); } S.aside(() => { S.click(74, .3, .6); }); face();
  }
  function stop(keepIt = true) {
    const r = rec; if (!r) return; rec = null; const T = rig.ac.currentTime, sr = rig.ac.sampleRate, L = T - r.t0;
    if (!keepIt || r.mode === 'armed' || L < .2) { takers.delete(r); S.aside(() => S.tick(.25, 700, .6)); face(); return; }
    r.T = T; r.c0 = M.round((r.t0 - .02) * sr); if (!loops.length) base = 0; let len, first = !base;
    if (first) { len = base = M.round(even(r.hits, L) * sr); anchor = M.max(M.round((T + .012) * sr), r.c0 + len); r.o = r.c0; } else { len = base * M.max(1, M.ceil(L * sr / base - .25)); r.o = anchor; }
    const used = new Set(loops.map(l => l.col)), g = rig.ac.createGain(); g.connect(rig.loops);
    const l = { r, len, col: COLS.find(c => !used.has(c)), g, src: null, mute: false, peaks: new Float32Array(BINS), pulse: 0, born: performance.now() }; loops.push(l);
    play(l, build(l, T)); setTimeout(() => live(l) && play(l, build(l, T + .008)), 170); setTimeout(() => { takers.delete(r); if (live(l)) play(l, build(l, M.min(T + TAIL, r.cut ? r.cut + .03 : 1e9), 1)); r.tape = []; l.r = null; }, TAIL * 1000 + 150);
    chip(l); face(); S.aside(() => S.click(69, .26, .6));
  }
  const live = l => loops.includes(l);
  function build(l, end, ring) { // lay the tape round the loop. What still rings at the end carries on over the beginning, so there is no seam
    const { ac } = rig, sr = ac.sampleRate, r = l.r, n = l.len, b = ac.createBuffer(2, n, sr), out = [b.getChannelData(0), b.getChannelData(1)], a0 = r.c0, z = M.round(end * sr), fi = sr * .004, body = M.round(r.T * sr), fo = ring && !r.cut ? M.max(1, z - body) : sr * .006;
    for (const c of r.tape) { const N = c.a[0].length, i0 = M.max(0, a0 - c.f), i1 = M.min(N, z - c.f); if (i1 <= i0) continue; let k = ((c.f + i0 - r.o) % n + n) % n;
      for (let i = i0; i < i1; i++) { const f = c.f + i; let v = f - a0 < fi ? (f - a0) / fi : 1; const q = (z - f) / fo; if (q < 1) v *= q; out[0][k] += c.a[0][i] * v; out[1][k] += c.a[1][i] * v; if (++k === n) k = 0; } }
    const p = l.peaks; p.fill(0); for (let i = 0; i < n; i += 3) { const j = i * BINS / n | 0, v = M.abs(out[0][i]) + M.abs(out[1][i]); if (v > p[j]) p[j] = v; } l.top = M.max(.02, ...p); return b;
  }
  function play(l, b) { // change the tape without missing a step
    const { ac } = rig, sr = ac.sampleRate, w = M.max(M.ceil((ac.currentTime + .012) * sr), anchor), s = ac.createBufferSource(), g = ac.createGain(), t = w / sr, was = l.src; s.buffer = b; s.loop = true; s.connect(g); g.connect(l.g);
    if (was || w > anchor) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .012); } s.start(t, ((w - anchor) % l.len) / sr);
    if (was) { was.g.gain.setValueAtTime(1, t); was.g.gain.linearRampToValueAtTime(0, t + .012); was.s.stop(t + .03); } l.src = { s, g };
  }
  const now = () => rig ? rig.ac.currentTime * rig.ac.sampleRate : 0, phase = l => { const p = now() - anchor; return p < 0 ? 0 : p % l.len / l.len; };
  function loud(l) { return l.mute || !on || now() < anchor ? 0 : M.min(1, l.peaks[phase(l) * BINS | 0] / l.top); }
  function remove(l) { if (!live(l)) return; loops = loops.filter(x => x !== l); if (l.r) takers.delete(l.r); const t = rig.ac.currentTime; l.g.gain.setTargetAtTime(0, t, .02); l.src.s.stop(t + .2); setTimeout(() => l.g.disconnect(), 400); if (!loops.length) base = 0; S.aside(() => { S.tick(.3, 900, .6); S.drop(60, .12, .6); }); l.el.classList.add('gone'); setTimeout(() => l.el.remove(), still ? 0 : 180); face(); }
  function hush(l) { l.mute = !l.mute; l.g.gain.setTargetAtTime(l.mute ? 0 : 1, rig.ac.currentTime, .012); S.aside(() => S.tick(.25, l.mute ? 900 : 1900, .6)); name(l); }
  function power(v) { if (v === on) return; ready(); on = v; if (!v && rec) stop(false); if (rig) { const t = rig.ac.currentTime; rig.loops.gain.setTargetAtTime(v ? .9 : 0, t, .03); } S.aside(() => { S.click(v ? 76 : 64, .4, .6); if (v) [0, 7, 12].forEach((n, i) => S.bell(69 + n, .09, .5, 1.6, .04 + i * .06)); }); face(); }

  // ---- the box
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (tag, cls, say) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') { e.type = 'button'; e.setAttribute('aria-label', say); } return e; };
  const box = el('div', ''), row = el('div', 'loops'), body = el('div', 'body'), foot = el('button', 'foot', 'Record a loop'), sw = el('button', 'sw', 'Loop pedal'), dot = el('i', ''), led = el('b', ''); box.id = 'pedal'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Loop pedal'); foot.append(dot); sw.setAttribute('role', 'switch'); sw.append(el('i', '')); body.append(foot, led, sw); box.append(row, body); document.body.append(box); box.inert = true;
  const press = (b, f) => { b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); f(); }); b.addEventListener('click', e => { if (e.detail === 0) f(); }); }; // on the way down, like a real pedal
  press(foot, () => { if (!on) { sw.classList.remove('nudge'); void sw.offsetWidth; sw.classList.add('nudge'); S.boot(); S.aside(() => S.tick(.2, 600, .6)); } else rec ? stop() : start(); }); press(sw, () => power(!on));
  for (const n of ['touchstart', 'touchmove']) box.addEventListener(n, e => e.preventDefault(), { passive: false }); box.addEventListener('contextmenu', e => e.preventDefault());
  const shake = () => { S.aside(() => S.tick(.3, 500, .6)); row.classList.remove('full'); void row.offsetWidth; row.classList.add('full'); };
  const name = l => { l.el.classList.toggle('mute', l.mute); l.hit.setAttribute('aria-pressed', !l.mute); };
  function chip(l) { const n = COLS.indexOf(l.col) + 1, c = l.el = el('div', 'lp'), h = l.hit = el('button', 'hit', 'Loop ' + n + ' playing'), x = el('button', 'x', 'Delete loop ' + n); c.style.setProperty('--c', l.col); x.textContent = '×'; h.append(el('i', '')); c.append(h, x); press(h, () => hush(l)); press(x, () => remove(l)); row.append(c); name(l); }
  function face() { const m = rec ? rec.mode : ''; box.classList.toggle('live', on); foot.classList.toggle('armed', m === 'armed'); foot.classList.toggle('on', m === 'on'); foot.setAttribute('aria-label', !rec ? 'Record a loop' : m === 'armed' ? 'Ready: play something. Press to cancel' : 'Stop and loop'); sw.setAttribute('aria-checked', on); }
  face();
  return {
    show(v) { if (v === seen) return; seen = v; box.classList.toggle('on', v); box.inert = !v; },
    tick() { // every frame
      if (rec && rec.mode === 'on') { const T = rig.ac.currentTime - rec.t0; foot.style.setProperty('--p', M.min(1, base ? ((now() - anchor) % base + base) % base / base : T / LONGEST)); if (T > LONGEST) stop(); }
      for (const l of loops) { const v = loud(l); l.pulse = M.max(v, l.pulse - .06); l.hit.style.setProperty('--p', phase(l)); l.hit.firstChild.style.transform = `scale(${(.62 + .38 * l.pulse).toFixed(3)})`; }
    },
    isOn: () => on, holding: () => loops.length > 0 || !!rec, rows: () => M.ceil(loops.length / 3), loops: () => loops, phase, BINS, base: () => base, tapKind: () => tap && tap.kind,
    rec: () => rec, since: () => rec && rec.mode === 'on' ? rig.ac.currentTime - rec.t0 : 0, level() { const c = rec && rec.tape[rec.tape.length - 1]; if (!c) return 0; let m = 0; for (let i = 0; i < c.a[0].length; i += 8) m = M.max(m, M.abs(c.a[0][i])); return M.min(1, m * 3); }
  };
})();
