// Every sound is synthesised here: bells, hums, clicks, wood, water, breath.
window.S = (() => {
  let ac, out, wet, live, wet2, loops, beside = false, quiet = false, pad = [], noiseBuf; // live: everything you play, which the loop pedal can copy; beside: hum, travelling and buttons, which it never hears
  const hums = new Set();
  const R = (a, b) => a + Math.random() * (b - a);
  const midi = m => 440 * 2 ** ((m - 69) / 12);

  function boot() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ac = new AC();
    ac.resume().catch(() => {});
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.release.value = .3;
    // last stop: catch stray peaks, then round off whatever still slips through, so nothing ever crackles
    const lim = ac.createDynamicsCompressor(), top = ac.createWaveShaper(), cv0 = new Float32Array(2049);
    lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09;
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cv0[i] = Math.sign(x) * (a < .75 ? a : .75 + .2 * Math.tanh((a - .75) / .2)); }
    const half = ac.createGain(); half.gain.value = .5; top.curve = cv0; comp.connect(lim); lim.connect(half); half.connect(top); top.connect(ac.destination);
    out = ac.createGain(); out.gain.value = 1.6; out.connect(comp);
    // a long, soft, dark hall
    const len = ac.sampleRate * 4.2, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len, k = .55 - .47 * t;
        lp += k * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * (1 - t) ** 2.6 * Math.min(1, i / 900);
      }
    }
    const cv = ac.createConvolver(); cv.buffer = ir;
    live = ac.createGain(); live.connect(out); loops = ac.createGain(); loops.gain.value = 0; loops.connect(out);
    wet = ac.createGain(); wet.gain.value = .8; wet.connect(cv); cv.connect(live);
    const cv2 = ac.createConvolver(); cv2.buffer = ir; wet2 = ac.createGain(); wet2.gain.value = .8; wet2.connect(cv2); cv2.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // quiet space drone under everything
    [0, 7, 12].forEach((iv, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sine'; g.gain.value = 0; l.frequency.value = .05 + i * .037; lg.gain.value = .006;
      l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(wet2); g.connect(out);
      o.start(); l.start(); g.gain.setTargetAtTime([.028, .016, .01][i], ac.currentTime, 3);
      pad.push([o, iv]);
    });
    if (S.root) root(S.root);
  }
  function root(m) {
    S.root = m;
    pad.forEach(([o, iv], i) => o.frequency.setTargetAtTime(midi(m - 12 + iv) + i * .4, ac.currentTime, .9));
  }
  // send: gain node routed to dry + wet, stereo placed
  function bus(dry, w, pan = 0) {
    const g = ac.createGain(), a = ac.createGain(), b = ac.createGain();
    a.gain.value = dry; b.gain.value = w;
    let n = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); n = p; }
    n.connect(a); n.connect(b); a.connect(beside ? out : live); b.connect(beside ? wet2 : wet); if (!beside && !quiet) note();
    return g;
  }
  const note = () => { if (api.onNote) api.onNote(ac.currentTime); }, silent = f => { quiet = true; try { return f(); } finally { quiet = false; } }; // a held voice only counts as played once it is heard
  const M0 = d => Math.min(.85, .3 + d * .13);
  const ok = f => (...a) => { if (ac && ac.state !== 'closed') return f(...a); };

  function tone(dest, type, f, t, atk, dur, vol, f2) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(.0001, t + atk + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + atk + dur + .05);
  }
  function noise(dest, t, dur, vol, type, f, q, atk = .001) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(.0001, t + atk + dur);
    s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + atk + dur + .05);
  }

  // three takes of something being hit very hard and breaking: crack, crunchy boom, glass burst, falling shards
  let takes;
  function smash(use) {
    if (!takes) takes = [0, 1, 2].map(() => {
      const sr = ac.sampleRate, N = sr * 1.25 | 0, buf = ac.createBuffer(2, N, sr), ch = [buf.getChannelData(0), buf.getChannelData(1)], TAU = Math.PI * 2;
      let ph = 0, lp = 0, hp = 0, last = 0; const cr = Array.from({ length: 7 }, (_, i) => i ? R(.004, .1) : 0), hold = R(.7, 1.3);
      for (let i = 0; i < sr * .5; i++) { // the hit
        const t = i / sr, w = Math.random() * 2 - 1; ph += TAU * (44 + 190 * Math.exp(-t * 34)) / sr; lp += .16 * (w - lp);
        let c = 0; for (const k of cr) if (t >= k) c += Math.exp(-(t - k) * (k ? 420 : 150)) * (k ? .55 : 1);
        const x = Math.tanh(3.4 * (Math.sin(ph) * Math.exp(-t * 9) + lp * 2.6 * Math.exp(-t * 26) + w * c * .9)) * .62 * Math.min(1, (.5 - t) * 12); ch[0][i] += x; ch[1][i] += x;
      }
      for (let c = 0; c < 2; c++) { hp = last = 0; for (let i = 0; i < sr * .6; i++) { const t = i / sr - .012; if (t < 0) continue; const w = Math.random() * 2 - 1; hp = .55 * (hp + w - last); last = w; ch[c][i] += hp * .55 * (Math.exp(-t * 24) + .16 * Math.exp(-t * 7)) * (Math.random() < .25 + .75 * Math.exp(-t * 18) ? 1 : .25) * Math.min(1, (.588 - t) * 8); } }
      for (let n = 0; n < 46; n++) { // shards
        const at = .01 + (n < 16 ? Math.random() * .05 : .05 + .85 * Math.random() ** 1.7), f = R(1900, 7200) * hold, pan = Math.random(), a = (n < 16 ? .13 : .12 * (1.1 - at)) * R(.5, 1.2), d = R(14, 48), L = Math.min(sr * .28, N - at * sr) | 0, o = at * sr | 0;
        for (let i = 0; i < L; i++) { const t = i / sr, e = a * Math.exp(-t * d) * Math.min(1, i / 12) * Math.min(1, (L - i) / 200), y = e * (Math.sin(TAU * f * t) + .6 * Math.sin(TAU * f * 1.47 * t) * Math.exp(-t * 30) + .35 * Math.sin(TAU * f * 2.09 * t) * Math.exp(-t * 60)); ch[0][o + i] += y * (1 - pan * .8); ch[1][o + i] += y * (.2 + pan * .8); }
      }
      let pk = 0; for (const c of ch) for (const v of c) pk = Math.max(pk, Math.abs(v)); for (const c of ch) for (let i = 0; i < N; i++) c[i] /= pk; return buf;
    });
    use && use(takes);
  }

  // a small thinking machine. Every voice is one wave bending another, dry and close, with no ringing tail
  function beep(dest, t, m, dur, vol, ratio = 1, bend = 2.2, slide = 0) { // short and flat like a real beeper, buzzy at the front, clearing as it goes
    const f = midi(m), o = ac.createOscillator(), w = ac.createOscillator(), d = ac.createGain(), g = ac.createGain();
    o.frequency.setValueAtTime(f, t); w.frequency.setValueAtTime(f * ratio, t); if (slide) { o.frequency.exponentialRampToValueAtTime(midi(m + slide), t + dur); w.frequency.exponentialRampToValueAtTime(midi(m + slide) * ratio, t + dur); }
    d.gain.setValueAtTime(f * bend, t); d.gain.exponentialRampToValueAtTime(f * bend * .25 + 1, t + dur); w.connect(d); d.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dest); o.start(t); w.start(t); o.stop(t + dur + .02); w.stop(t + dur + .02);
  }
  // the soft ones: dry, close to the ear, and never quite the same twice
  const api = {
    choir: ok((m, v = .1, pan = 0, dur = 1.5, delay = 0, atk = .13, hold = .08) => { // a small soft voice, round like humming through a flute, that swells and melts into the hall
      const t = ac.currentTime + delay, g = bus(.5, .75, pan), f = midi(m), e = t + atk + hold + dur, air = ac.createBufferSource(), ab = ac.createBiquadFilter(), ag = ac.createGain(), all = [], n = ac.createGain(), lp = ac.createBiquadFilter(), vb = ac.createOscillator(), vg = ac.createGain();
      air.buffer = noiseBuf; ab.type = 'bandpass'; ab.frequency.value = f * 2; ab.Q.value = 5; ag.gain.setValueAtTime(0, t); ag.gain.linearRampToValueAtTime(v * 1.5, t + atk * .8); ag.gain.setTargetAtTime(0, t + atk + hold, dur / 3); air.connect(ab); ab.connect(ag); ag.connect(g); air.loop = true; air.start(t, Math.random()); air.stop(e + .6); // half of it is breath
      lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(f * 1.6, t); lp.frequency.linearRampToValueAtTime(f * 3.2, t + atk * 2); lp.frequency.linearRampToValueAtTime(f * 1.3, e); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + atk); n.gain.setTargetAtTime(0, t + atk + hold, dur / 3.6); lp.connect(n); n.connect(g);
      vb.frequency.value = R(4.6, 5.4); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .0045, t + .5); vb.connect(vg); vb.start(t); vb.stop(e + .6);
      for (const [type, q, a, c] of [['sine', 1, .75, -2], ['sine', 1, .4, 4], ['triangle', 1, .14, 0]]) { const o = ac.createOscillator(), b = ac.createGain(); o.type = type; o.frequency.value = f * q; o.detune.value = c; b.gain.value = a; vg.connect(o.frequency); o.connect(b); b.connect(lp); o.start(t); o.stop(e + .6); all.push(o); } all.push(vb, air);
      return { end: e, fade(k = .5) { const u = ac.currentTime; if (u > e) return; g.gain.setTargetAtTime(0, u, k); all.forEach(o => o.stop(u + k * 6)); } }; }),
    knob: ok((v = .25, pan = 0, hi = 0) => { // a heavy dial dropping into its notch
      const t = ac.currentTime, g = bus(.95, .03, pan), d = R(.94, 1.06) * 2 ** (hi / 12); tone(g, 'sine', 235 * d, t, .0015, .045, v * 1.1, 130 * d); tone(g, 'triangle', 610 * d, t, .001, .016, v * .35, 420 * d); noise(g, t, .007, v * .8, 'bandpass', 1750 * d, 1.3); noise(g, t + R(.011, .016), .005, v * .28, 'bandpass', 2900 * d, 2); }),
    reel: ok((v = .25, n = 0, pan = 0) => { // one tooth of a little plastic reel
      const t = ac.currentTime, g = bus(.9, .03, pan), d = R(.97, 1.03) * 2 ** (n / 14); noise(g, t, .008, v, 'bandpass', 1500 * d, 4); tone(g, 'sine', 560 * d, t, .001, .014, v * .5, 430 * d); noise(g, t + .014, .004, v * .35, 'bandpass', 2300 * d, 3); }),
    peg: ok((v = .4, pan = 0, delay = 0) => { // a wooden peg pressed home
      const t = ac.currentTime + delay, g = bus(.95, .08, pan), d = R(.96, 1.04); tone(g, 'sine', 196 * d, t, .002, .11, v, 150 * d); tone(g, 'sine', 452 * d, t, .001, .05, v * .5); tone(g, 'sine', 1015 * d, t, .001, .02, v * .2); noise(g, t, .014, v * .6, 'bandpass', 900 * d, 1.1); noise(g, t + .034, .02, v * .2, 'lowpass', 1300, .7); }),
    lift: ok((v = .3, pan = 0) => { // and pulled out again, with a tiny pop of air
      const t = ac.currentTime, g = bus(.9, .06, pan); noise(g, t, .03, v * .3, 'bandpass', 1100, 1); tone(g, 'sine', 210, t + .012, .003, .055, v, 560); noise(g, t + .03, .006, v * .5, 'bandpass', 2000, 2); }),
    pluck: ok((m, v = .2, pan = 0, dur = 2, delay = 0) => { // a wooden thumb piano: warm, a little nail at the front, gone before it can ring
      const t = ac.currentTime + delay, g = bus(.85, .11, pan), f = midi(m) * R(.998, 1.002), l = M0(dur) * (1.25 - Math.min(.7, Math.max(0, m - 50) / 50)); tone(g, 'sine', f, t, .003, l, v); tone(g, 'triangle', f * 2.01, t, .002, l * .35, v * .13); tone(g, 'sine', f * 5.42, t, .001, .035, v * .16); noise(g, t, .009, v * .55, 'bandpass', 1300, 1.2); }),
    blip: ok((m, v = .16, pan = 0, delay = 0) => { const t = ac.currentTime + delay; beep(bus(1, .02, pan), t, m, .055, v, 2, 1.1); }),
    // it reads your digits back at speed, then says 'bee-BOOP', yes
    compute: ok((digits, up = 0, pan = 0) => {
      const t = ac.currentTime + .02, g = bus(.42, .012, pan), L = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], n = Math.max(4, digits.length * 2);
      for (let i = 0; i < n; i++) beep(g, t + i * .032, 69 + L[digits[i % digits.length]] + (i >= digits.length ? 5 : 0), .024, .1, 2, .9);
      const a = t + n * .032 + .03, k = 62 + up; beep(g, a, k, .085, .2, 1, 1.8); beep(g, a + .1, k + 7, .2, .22, 1, 2.1, .35); beep(g, a + .1, k + 19, .11, .05, 2, .6); tone(g, 'sine', midi(k - 12), a + .1, .004, .16, .26); noise(g, a, .012, .16, 'bandpass', 2400, 2); noise(g, a + .1, .012, .2, 'bandpass', 1700, 2);
    }),
    // ten in a row: the whole machine powers up, runs through its memory, and cheers in its own way
    jackpot: ok((delay = 0) => {
      const t = ac.currentTime + delay, g = bus(.44, .02, 0), A = [0, 7, 12, 3, 10, 15, 7, 12, 19, 10, 15, 22, 12, 19, 24, 27]; A.forEach((v, i) => { const b = bus(.5, .015, i % 2 ? .5 : -.5); beep(b, t + i * .048, 57 + v, .036, .1, 2, 1.2); if (i % 4 === 0) noise(g, t + i * .048, .014, .2, 'bandpass', 1500 + i * 90, 2); });
      tone(g, 'sine', 48, t, .5, .5, .26, 150); const a = t + .84; [[0, 62, .09], [.12, 62, .09], [.24, 69, .09], [.36, 74, .36]].forEach(([d, m, l], i) => { beep(g, a + d, m, l, .18, 1, 2); beep(g, a + d, m + (i === 3 ? 4 : 5), l, .08, 1, 1.4); tone(g, 'sine', midi(m - 24), a + d, .004, l, .26); noise(g, a + d, .014, .2, 'bandpass', 1800, 2); });
    }),
    midi, R, boot, root: ok(root), onNote: null,
    aside(f) { const was = beside; beside = true; try { return f(); } finally { beside = was; } }, rig: () => ac && { ac, live, loops },
    // the little band: drums, and a round "doo" of a voice
    kick: ok((v = .9, pan = 0) => { const t = ac.currentTime, b = bus(1.1, .05, pan * .3); tone(b, 'sine', 165, t, .002, .34, v, 44); tone(b, 'triangle', 90, t, .002, .12, v * .4, 50); noise(b, t, .01, v * .35, 'bandpass', 2400, .8); }),
    snare: ok((v = .6, pan = 0) => { const t = ac.currentTime, b = bus(1, .16, pan); noise(b, t, .17, v * .9, 'bandpass', 2300, .55); noise(b, t, .07, v * .5, 'highpass', 5200, .6); tone(b, 'triangle', 235, t, .001, .1, v * .7, 170); }),
    hat: ok((v = .4, pan = 0) => { const t = ac.currentTime, b = bus(1, .06, pan); noise(b, t, .045, v, 'highpass', 7600, .8); noise(b, t, .02, v * .5, 'bandpass', 10500, 3); }),
    sing: ok((m, v = .4, pan = 0) => { const t = ac.currentTime, f = midi(m), b = bus(.8, .4, pan), lp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(500 + f, t); lp.frequency.linearRampToValueAtTime(1500 + f * 1.5, t + .05); lp.frequency.exponentialRampToValueAtTime(420 + f, t + .5); pk.type = 'peaking'; pk.frequency.value = 780; pk.gain.value = 7; pk.Q.value = 2; lp.connect(pk); pk.connect(b);
      tone(lp, 'triangle', f * .97, t, .014, .62, v, f * 1.0); tone(lp, 'sawtooth', f * 1.003, t, .02, .5, v * .2); tone(b, 'sine', f * 2, t, .004, .3, v * .16); }),
    // ethereal bell: slightly inharmonic partials that die at different speeds
    bell: ok((m, v = .3, pan = 0, dur = 3.2, delay = 0) => {
      const f = midi(m), t = ac.currentTime + delay, b = bus(.55, .9, pan);
      [[1, 1, 1], [2.005, .45, .7], [3.01, .2, .4], [4.23, .13, .22], [6.8, .05, .1]].forEach(([r, a, d]) =>
        f * r < 15000 && tone(b, 'sine', f * r * (1 + R(-.0008, .0008)), t, .004, dur * d, v * a * .5));
      noise(b, t, .02, v * .1, 'bandpass', 5200, 1);
    }),
    glass: ok((m, v = .2, pan = 0) => {
      const f = midi(m), t = ac.currentTime, b = bus(.6, .8, pan);
      [[1, 1, .9], [2.76, .5, .4], [5.4, .3, .18], [8.9, .12, .08]].forEach(([r, a, d]) => f * r < 16000 && tone(b, 'sine', f * r, t, .001, d, v * a * .5));
    }),
    // close-up little clicks
    tick: ok((v = .25, f = 3200, pan = 0, delay = 0) => {
      const t = ac.currentTime + delay, b = bus(1, .1, pan);
      noise(b, t, .012, v, 'bandpass', f * R(.92, 1.08), 3);
      tone(b, 'sine', f * .42, t, .0005, .016, v * .4);
    }),
    wood: ok((m, v = .5, pan = 0, delay = 0) => {
      const f = midi(m), t = ac.currentTime + delay, b = bus(.95, .28, pan);
      tone(b, 'sine', f * 1.05, t, .001, .13, v * .7, f); tone(b, 'triangle', f * 2.7, t, .001, .04, v * .28);
      noise(b, t, .014, v * .5, 'bandpass', 1900, 1.2);
    }),
    // a chess piece set down on a wooden board: felt, wood, and the board answering
    clack: ok((v = .8, pan = 0, delay = 0) => {
      const t = ac.currentTime + delay, b = bus(1.15, .16, pan), k = R(.95, 1.06);
      noise(b, t, .007, v * .9, 'bandpass', 2600 * k, .9); noise(b, t, .035, v * .5, 'bandpass', 900 * k, 1.6);
      tone(b, 'triangle', 1180 * k, t, .0005, .028, v * .5, 1050 * k); tone(b, 'sine', 540 * k, t, .0008, .06, v * .75, 490 * k); tone(b, 'sine', 215 * k, t, .001, .1, v * .7, 180 * k);
      noise(b, t + .034, .006, v * .3, 'bandpass', 2100 * k, 1.2); tone(b, 'sine', 610 * k, t + .034, .0006, .03, v * .22);
    }),
    drop: ok((m, v = .35, pan = 0, delay = 0) => {
      const f = midi(m), t = ac.currentTime + delay, b = bus(.8, .6, pan);
      tone(b, 'sine', f * .7, t, .003, .16, v, f * 1.9); tone(b, 'sine', f * 1.6, t + .06, .003, .09, v * .3, f * 2.8);
    }),
    thump: ok((v = .8, f = 62) => { const t = ac.currentTime, b = bus(1, .25); tone(b, 'sine', f * 1.9, t, .004, .32, v, f * .75); noise(b, t, .03, v * .12, 'lowpass', 500, .5); }),
    puff: ok((v = .2, f = 900, dur = .5, pan = 0) => noise(bus(.6, .7, pan), ac.currentTime, dur, v, 'bandpass', f, .8, dur * .3)),
    // chord squeezed through fewer and fewer steps
    crush: ok((ms, steps, v = .3) => {
      const t = ac.currentTime, b = bus(.6, .5), ws = ac.createWaveShaper(), c = new Float32Array(1025), pre = ac.createGain(), lp = ac.createBiquadFilter();
      for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = steps > 40 ? x : Math.round(x * steps) / steps; }
      ws.curve = c; lp.type = 'lowpass'; lp.frequency.value = 5200; pre.connect(ws); ws.connect(lp); lp.connect(b);
      ms.forEach((m, i) => tone(pre, 'sine', midi(m), t + i * .05, .006, 1.7, v));
    }),
    // one low note bitten into big steps, which always gets through however few steps there are: the crunch loudens as it is squeezed, not the note
    grit: ok((m, steps, v = .1, pan = 0) => {
      const t = ac.currentTime, b = bus(.8, .4, pan), ws = ac.createWaveShaper(), c = new Float32Array(1025), pre = ac.createGain(), lp = ac.createBiquadFilter(), vol = ac.createGain();
      for (let i = 0; i < 1025; i++) c[i] = Math.round((i / 512 - 1) * steps) / steps;
      ws.curve = c; lp.type = 'lowpass'; lp.frequency.value = 4200; vol.gain.value = v; pre.connect(ws); ws.connect(lp); lp.connect(vol); vol.connect(b);
      tone(pre, 'sine', midi(m), t, .006, 1.7, 1); tone(pre, 'sine', midi(m) * 1.004, t, .006, 1.2, .35);
    }),
    // a string of a crunchy guitar. All the strings go through one crusher together, as the notes of crush do, and it is their rubbing against each other that growls. A string struck again stops its old note first
    strum: ok((i, m, steps, v = .3, pan = 0, delay = 0) => {
      let g = api._gt; const t = ac.currentTime + delay;
      if (!g || g.steps !== steps) {
        if (g) { const o = g; o.end.gain.setTargetAtTime(0, ac.currentTime, .12); setTimeout(() => o.end.disconnect(), 900); }
        const ws = ac.createWaveShaper(), c = new Float32Array(1025), lp = ac.createBiquadFilter(), end = ac.createGain(); for (let j = 0; j < 1025; j++) { const x = j / 512 - 1; c[j] = steps > 40 ? x : Math.round(x * steps) / steps; }
        g = api._gt = { steps, pre: ac.createGain(), end, on: [] }; ws.curve = c; lp.type = 'lowpass'; lp.frequency.value = 5200; g.pre.connect(ws); ws.connect(lp); lp.connect(end); end.connect(silent(() => bus(.6, .5)));
      }
      g.end.gain.setTargetAtTime(v, ac.currentTime, .01); if (g.on[i]) g.on[i].gain.setTargetAtTime(0, t, .005);
      const mute = g.on[i] = ac.createGain(); mute.connect(g.pre); tone(mute, 'sine', midi(m), t, .004, 1.3, .42); noise(bus(.8, .1, pan), t, .008, .09, 'bandpass', 2400, 1.5);
    }),
    // one notch of a ratchet: press, latch, and a little body
    click: ok((m, v = .5, pan = 0) => {
      const t = ac.currentTime, b = bus(1.1, .12, pan), f = midi(m);
      noise(b, t, .006, v, 'highpass', 4200, .7); tone(b, 'square', 2100 + f, t, .0004, .009, v * .22);
      tone(b, 'triangle', f * 2, t, .0008, .045, v * .4, f * 1.8); noise(b, t + .026, .009, v * .75, 'bandpass', 2700, 2.5); tone(b, 'sine', f * 4, t + .026, .0005, .05, v * .16);
    }),
    // malfunction: broken-machine noises, squeezed through a crusher
    zap: ok((v = .2, pan = 0, kind = Math.random() * 5 | 0) => {
      const t = ac.currentTime, b = bus(.8, .22, pan), ws = ac.createWaveShaper(), c = new Float32Array(257), g = ac.createGain(), lp = ac.createBiquadFilter(), o = ac.createOscillator();
      for (let i = 0; i < 257; i++) c[i] = Math.round((i / 128 - 1) * 5) / 5;
      ws.curve = c; lp.type = 'lowpass'; lp.frequency.value = 6500; g.connect(ws); ws.connect(lp); const vol = ac.createGain(); vol.gain.value = v; lp.connect(vol); vol.connect(b);
      const e = ac.createGain(); e.gain.setValueAtTime(0, t); o.connect(e); e.connect(g); let T = .3;
      if (kind === 0) { const n = 3 + Math.random() * 3 | 0, fs = Array.from({ length: n }, () => R(180, 1900)), d = R(.022, .038); o.type = 'square'; for (let i = 0; i < n * 4; i++) { o.frequency.setValueAtTime(fs[i % n], t + i * d); e.gain.setValueAtTime(.55, t + i * d); e.gain.setValueAtTime(0, t + (i + .6) * d); } T = n * 4 * d; }
      else if (kind === 1) { const l = ac.createOscillator(), lg = ac.createGain(); l.type = 'square'; l.frequency.setValueAtTime(R(50, 80), t); l.frequency.exponentialRampToValueAtTime(R(9, 18), t + .4); lg.gain.value = 620; l.connect(lg); lg.connect(o.frequency); o.frequency.setValueAtTime(R(1300, 2300), t); o.frequency.exponentialRampToValueAtTime(R(500, 900), t + .4); e.gain.setValueAtTime(.6, t); T = .4; l.start(t); l.stop(t + T); }
      else if (kind === 2) { o.type = 'sawtooth'; o.frequency.value = R(48, 66); T = R(.25, .45); for (let i = 0; i * .03 < T; i++) e.gain.setValueAtTime(Math.random() < .7 ? .8 : 0, t + i * .03); }
      else if (kind === 3) { T = .3; for (let i = 0; i < 11; i++) { const a = t + i * T / 11; o.frequency.setValueAtTime(3400 * .82 ** i * R(.8, 1.3), a); e.gain.setValueAtTime(.6, a); e.gain.setValueAtTime(0, a + .012); } }
      else { o.type = 'sawtooth'; T = .42; for (let i = 0; i < 14; i++) o.frequency.setValueAtTime(900 * .78 ** i, t + i * .03); e.gain.setValueAtTime(.6, t); }
      e.gain.setValueAtTime(0, t + T); o.start(t); o.stop(t + T + .02);
      for (let i = 0; i < 5; i++) noise(b, t + R(0, T), .006, v * R(.3, .9), 'highpass', R(2500, 7000), 1);
    }),
    // sustained voice: h.set(midi, volume); fades itself out when the drawing leaves
    hum: ok((kind = 'mm') => {
      const g = ac.createGain(), b = silent(() => bus(.55, .75)), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), vib = ac.createOscillator(), vg = ac.createGain();
      g.gain.value = 0; f.type = 'lowpass'; f.Q.value = 1.5; f2.type = 'peaking'; f2.gain.value = 9; f2.Q.value = 3;
      const K = { mm: ['triangle', 420, 260], oo: ['sawtooth', 520, 340], ah: ['sawtooth', 1150, 760], glass: ['sine', 6000, 900], reed: ['sawtooth', 1500, 1100], breath: ['noise', 1200, 800] }[kind];
      f.frequency.value = K[1]; f2.frequency.value = K[2];
      const os = []; let dead = false, up = false;
      if (kind === 'breath') { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; s.connect(f); s.start(); os.push(s); }
      else [[1, 1, 0], [1, .8, 7], [kind === 'glass' ? 2 : .5, kind === 'glass' ? .25 : .5, -4]].forEach(([r, a, d]) => {
        const o = ac.createOscillator(), og = ac.createGain(); o.type = K[0]; o.detune.value = d; o._r = r; og.gain.value = a * (K[0] === 'sawtooth' ? .3 : .5);
        vg.connect(o.detune); o.connect(og); og.connect(f); o.start(); os.push(o);
      });
      vib.frequency.value = 4.6; vg.gain.value = 9; vib.connect(vg); vib.start();
      f.connect(f2); f2.connect(g); g.connect(b);
      const h = {
        set(m, v, k = .06) { if (dead) return; if (v > .02 !== up) { up = !up; if (up) note(); } const t = ac.currentTime; os.forEach(o => o._r && o.frequency.setTargetAtTime(midi(m) * o._r, t, k)); if (kind === 'breath') f.frequency.setTargetAtTime(midi(m), t, k); g.gain.setTargetAtTime(v * .5, t, k * 1.4); },
        kill() { dead = true; hums.delete(h); const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .25); os.concat(vib).forEach(o => o.stop(t + 2)); }
      };
      hums.add(h); return h;
    }),
    // an ambient synth: three warm notes and a lead that glides, each a pair of slightly untuned waves, drifting slowly through a filter and echoing from side to side. set([low, mid, high, lead], how loud, how open)
    synth: ok(() => {
      const g = ac.createGain(), b = silent(() => bus(.2, .55)), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(), os = [], t0 = ac.currentTime; let dead = false, up = false;
      g.gain.value = 0; lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.value = 300; lfo.frequency.value = .17; lg.gain.value = 260; lfo.connect(lg); lg.connect(lp.detune); lfo.start(); os.push(lfo);
      const V = [.3, .24, .22, .34].map((a, i) => [-6, 7].map(d => { const o = ac.createOscillator(), v = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), w = ac.createOscillator(), wg = ac.createGain(); o.type = i < 3 ? 'sawtooth' : 'triangle'; o.detune.value = d; v.gain.value = a * (i < 3 ? .42 : 1); if (p.pan) p.pan.value = d / 10 * (i % 2 ? 1 : -1); w.frequency.value = R(.13, .4); wg.gain.value = 5; w.connect(wg); wg.connect(o.detune); o.connect(v); v.connect(p); p.connect(lp); o.start(); w.start(); os.push(o, w); return o; }));
      const l = ac.createDelay(1), r = ac.createDelay(1), fb = ac.createGain(), dg = ac.createGain(), pl = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), pr = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); l.delayTime.value = .36; r.delayTime.value = .36; fb.gain.value = .42; dg.gain.value = .38; if (pl.pan) { pl.pan.value = -.8; pr.pan.value = .8; }
      lp.connect(g); g.connect(b); g.connect(l); l.connect(pl); pl.connect(dg); l.connect(r); r.connect(pr); pr.connect(dg); r.connect(fb); fb.connect(l); dg.connect(b);
      const h = {
        set(m, v, open = .5) { if (dead) return; const t = ac.currentTime; if (v > .02 !== up) { up = !up; if (up) note(); } V.forEach((pair, i) => pair.forEach(o => o.frequency.setTargetAtTime(midi(m[i]), t, i < 3 ? .11 : .07))); lp.frequency.setTargetAtTime(320 * 2 ** (open * 2.9), t, .12); g.gain.setTargetAtTime(v, t, v > .02 ? .13 : .42); },
        kill() { dead = true; hums.delete(h); const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .3); fb.gain.setTargetAtTime(0, t, .4); os.forEach(o => o.stop(t + 2.5)); }
      };
      hums.add(h); return h;
    }),
    // whoosh in, then WHACK, then the voice lands on top of it
    kyle: ok(i => {
      const t = ac.currentTime + .005, b = bus(1, .22), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), T = t + .12;
      n.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(4200, T);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, T - .01); g.gain.linearRampToValueAtTime(0, T + .015); n.connect(f); f.connect(g); g.connect(b); n.start(t, Math.random()); n.stop(T + .05);
smash(n0 => { const q = ac.createBufferSource(), v = bus(1, .16); v.gain.value = .62; q.buffer = n0[i % n0.length]; q.connect(v); q.start(T); });
      const vs = api.voices(), q = vs[i]; if (!q) return 0;
      if (api._ks) { const o = api._ks; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .015); }
      const s = ac.createBufferSource(), v = bus(i === 1 ? .46 : .58, .08), at = Math.max(t, T + .17 - q.on); s.buffer = q.a; s.connect(v); s.start(at); api._ks = { g: v, at, e: q.e }; return at - t + q.a.duration; // seconds until the last sound
    }),
    kyleSay: ok((i, pan = 0) => { const q = api.voices()[i]; if (!q) return 0; api.kyleShush(); const s = ac.createBufferSource(), v = bus(i === 1 ? .46 : .58, .12, pan * .6), at = ac.currentTime + .02; s.buffer = q.a; s.connect(v); s.start(at); api._ks = { g: v, at, e: q.e }; return q.a.duration; }), // his voice alone, for when he is on the run
    kyleShush() { if (ac && api._ks) { api._ks.g.gain.cancelScheduledValues(ac.currentTime); api._ks.g.gain.setTargetAtTime(0, ac.currentTime, .03); api._ks = null; } },
    voices() { return api._kv = api._kv || (window.KYLE || []).map(({ d: b64, on }) => { const r = atob(b64), N = r.length >> 1, a = ac.createBuffer(1, N, 24000), d = a.getChannelData(0), e = new Float32Array(Math.ceil(N / 960)); for (let j = 0; j < N; j++) { let v = r.charCodeAt(2 * j) | r.charCodeAt(2 * j + 1) << 8; if (v > 32767) v -= 65536; d[j] = v / 32768; e[j / 960 | 0] += d[j] * d[j] / 960; } return { a, on, e: e.map(Math.sqrt) }; }); },
    shout() { const k = api._ks; return ac && k ? k.e[Math.floor((ac.currentTime - k.at) / .04)] || 0 : 0; }, // how loud the announcer is right now
    // little creature muttering to itself. 0 mumble, 1 snicker, 2 growl, 3 hm-hmm?
    grumble: ok((kind = 0, v = .3, pan = 0) => {
      smash(); api.voices(); // get everything ready before the first press
      const t = ac.currentTime + .01, b = bus(.9, .14, pan), o = ac.createOscillator(), o2 = ac.createOscillator(), e = ac.createGain(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g2 = ac.createGain(), am = ac.createOscillator(), ag = ac.createGain(), rough = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = -1190; f1.type = f2.type = 'bandpass'; f1.Q.value = 3.2; f2.Q.value = 5; g2.gain.value = .6; e.gain.value = 0;
      const o2g = ac.createGain(); o2g.gain.value = .35; o.connect(rough); o2.connect(o2g); o2g.connect(rough); rough.gain.value = .75; am.type = 'sine'; am.frequency.value = R(24, 31); ag.gain.value = kind === 2 ? .7 : .28; am.connect(ag); ag.connect(rough.gain);
      rough.connect(e); e.connect(f1); e.connect(f2); f2.connect(g2); f1.connect(b); g2.connect(b);
      let T = t, p = [R(120, 165), R(230, 280), R(82, 100), R(140, 170)][kind]; const N = [5 + Math.random() * 5 | 0, 3 + Math.random() * 4 | 0, 1, 2][kind];
      for (let i = 0; i < N; i++) {
        const d = kind === 0 ? R(.06, .14) : kind === 1 ? .085 : kind === 2 ? R(.45, .8) : i ? .3 : .13, gap = kind === 1 ? .05 : kind === 0 ? R(.01, .05) : .06, q = kind === 0 ? p * R(.78, 1.3) : kind === 1 ? p * .93 ** i : p * (i ? 1.12 : 1);
        o.frequency.setValueAtTime(q, T); o2.frequency.setValueAtTime(q, T); const to = q * (kind === 0 ? R(.82, 1.1) : kind === 1 ? .8 : kind === 2 ? 1.5 : 1.45); if (kind !== 3 || i) { o.frequency.exponentialRampToValueAtTime(to, T + d); o2.frequency.exponentialRampToValueAtTime(to, T + d); }
        const a = [R(260, 480), 620, 420, 270][kind], c = [R(760, 1500), 1750, 1050, 820][kind]; f1.frequency.setValueAtTime(a, T); f1.frequency.linearRampToValueAtTime(a * R(.8, 1.35), T + d); f2.frequency.setValueAtTime(c, T); f2.frequency.linearRampToValueAtTime(c * R(.75, 1.4), T + d);
        const k = v * (kind === 1 ? 1.1 : 1.5) * R(.75, 1); e.gain.setValueAtTime(0, T); e.gain.linearRampToValueAtTime(k, T + d * .25); e.gain.linearRampToValueAtTime(k * .6, T + d * .7); e.gain.linearRampToValueAtTime(0, T + d);
        if (kind === 1) noise(b, T - .02 > t ? T - .02 : t, .05, v * .35, 'bandpass', 1500, .8, .01); T += d + gap;
      }
      [o, o2, am].forEach(x => { x.start(t); x.stop(T + .05); });
    }),
    // the wizard's electricity: a mains buzz that gutters and spits, with a bed of crackle. h.set(volume, pitch 0..1)
    volt: ok(() => {
      if (!api._cb) { const sr = ac.sampleRate, N = sr * 3, b = api._cb = ac.createBuffer(2, N, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let t = 0, w = 1; while (t < 2.96) { if (Math.random() < .035) w = R(.15, 1); t += -Math.log(1 - Math.random()) / (60 + 420 * w * w); const o = t * sr | 0, a = Math.random() ** 3 * R(.5, 1), k = R(.0006, .005) * sr, L = Math.min(k * 5, N - o) | 0; for (let i = 0; i < L; i++) d[o + i] += a * Math.exp(-i / k) * (Math.random() * 2 - 1); } } }
      const g = ac.createGain(), b = silent(() => bus(.9, .16)), cr = ac.createBufferSource(), hp = ac.createBiquadFilter(), cg = ac.createGain(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), sh = ac.createWaveShaper(), bp = ac.createBiquadFilter(), bg = ac.createGain(), cv = new Float32Array(513); let dead = false, up = false;
      for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 4); g.gain.value = 0; cr.buffer = api._cb; cr.loop = true; hp.type = 'highpass'; hp.frequency.value = 900; cg.gain.value = 1.5; cr.connect(hp); hp.connect(cg); cg.connect(g);
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 100; o2.frequency.value = 201; sh.curve = cv; bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = .7; bg.gain.value = .3; o1.connect(sh); o2.connect(sh); sh.connect(bp); bp.connect(bg); bg.connect(g); g.connect(b); [cr, o1, o2].forEach(x => x.start());
      const h = {
        set(v, q = .5) { if (dead) return; if (v > .02 !== up) { up = !up; if (up) note(); } const t = ac.currentTime; g.gain.setTargetAtTime(v, t, v ? .012 : .05); bg.gain.setTargetAtTime(v ? R(.08, .42) : 0, t, .008); const f = 84 + q * 52; o1.frequency.setTargetAtTime(f * R(.985, 1.015), t, .01); o2.frequency.setTargetAtTime(f * 2.01 * R(.97, 1.03), t, .01); bp.frequency.setTargetAtTime((700 + q * 1500) * R(.6, 1.6), t, .01); cr.playbackRate.setTargetAtTime(R(.8, 1.15) + q * .35, t, .02); },
        kill() { if (dead) return; dead = true; hums.delete(h); const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .06); [cr, o1, o2].forEach(x => x.stop(t + .6)); }
      };
      hums.add(h); return h;
    }),
    // the first bolt leaving his hand, and the last of it popping
    strike: ok((v = .5, pan = 0) => { const t = ac.currentTime, b = bus(1, .35, pan); noise(b, t, .05, v * .8, 'highpass', 2600, .7); noise(b, t + .012, .16, v * .6, 'bandpass', 1300, .6); tone(b, 'sawtooth', 2600, t, .001, .13, v * .28, 110); tone(b, 'sine', 170, t, .002, .3, v * .8, 42); for (let i = 0; i < 6; i++) noise(b, t + .05 + i * R(.02, .05), .008, v * R(.2, .6), 'highpass', R(2500, 6000), 1); }),
    fizzle: ok((v = .4, pan = 0) => { const t = ac.currentTime, b = bus(.8, .5, pan); noise(b, t, .03, v * .8, 'bandpass', 2400, .8); tone(b, 'triangle', 1900, t, .001, .22, v * .25, 180); let T = .02; for (let i = 0; i < 16; i++) { T += R(.008, .03) * (1 + i * .22); noise(b, t + T, .006, v * R(.2, .7) * (1 - i / 18), 'highpass', R(2500, 7500), 1); } }),
    hush() { if (api._ks) { api._ks.g.gain.setTargetAtTime(0, ac.currentTime, .12); api._ks = null; } [...hums].forEach(h => h.kill()); }
  };
  return api;
})();
