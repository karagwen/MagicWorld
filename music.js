// The music world: a little band to play, and a turntable that shows every loop as a ring. The shapes are stand-ins: each player is one entry in WHO.
window.makeMusic = G => {
  const M = Math, TAU = M.PI * 2, x = G.ctx, INK = '#1d1420', NOTE = [0, 2, 4, 7, 9, 12, 14, 16];
  const WHO = [ // drums along the top, then eight singers from low to high
    { c: '#ff5a5f', s: 'drum', hit: p => S.kick(.95, p) }, { c: '#ffd23f', s: 'burst', hit: p => S.snare(.6, p) }, { c: '#ffffff', s: 'gem', hit: p => S.hat(.4, p) }, { c: '#ff9f43', s: 'block', hit: p => { S.wood(67, .75, p); } },
    ...['#ff7eb6', '#ff9d7a', '#ffd76a', '#b8e986', '#6fe0c0', '#6cc6ff', '#8f9bff', '#d08bff'].map((c, i) => ({ c, s: 'blob', n: i, hit: p => S.sing(57 + NOTE[i], .42, p) }))].map((w, i) => ({ ...w, i, a: 0, w: i * 1.7 }));
  function shape(k, r, w) { // each outline a little uneven, as if cut by hand
    x.beginPath(); const N = { drum: 28, burst: 18, gem: 6, block: 4, blob: 28 }[k];
    if (k === 'block') { [[-1, -.93], [.95, -1], [1, .94], [-.94, 1]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * r * .84, b * r * .84)); }
    else for (let i = 0; i < N; i++) { const a = i / N * TAU - M.PI / 2, q = k === 'burst' ? (i % 2 ? .74 : 1.04) : k === 'gem' ? 1 : k === 'drum' ? 1 + .012 * M.sin(a * 5) : 1 + .05 * M.sin(a * 3 + w) + .035 * M.sin(a * 2 - w * 2); x[i ? 'lineTo' : 'moveTo'](M.cos(a) * r * q, M.sin(a) * r * q); }
    x.closePath();
  }
  function player(w, X, Y, r, t) {
    const a = w.a, b = G.still ? 0 : M.sin(t * 1.6 + w.w) * r * .03; x.save(); x.translate(X, Y + b - M.sin(a * M.PI) * r * .12); x.scale(1 + a * .13, 1 - a * .1 + M.sin(a * M.PI) * .12); x.rotate(M.sin(a * 9) * .08 * a); x.lineJoin = x.lineCap = 'round';
    x.save(); x.translate(r * .07, r * .1); shape(w.s, r * 1.09, w.w); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill(); x.restore();
    shape(w.s, r * .98, w.w); x.lineWidth = r * .24; x.strokeStyle = '#fffdf8'; x.stroke(); x.fillStyle = w.c; x.fill(); x.lineWidth = r * .09; x.strokeStyle = INK; x.stroke();
    if (w.s === 'drum') { x.beginPath(); x.arc(0, 0, r * .74, 0, TAU); x.lineWidth = r * .05; x.globalAlpha = .35; x.stroke(); x.globalAlpha = 1; }
    const e = r * .27, blink = !G.still && M.sin(t * .9 + w.w * 3) > .985 && a < .1; x.fillStyle = INK; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * e, -r * .16, r * .085, blink ? r * .015 : r * (.115 - .05 * a), 0, 0, TAU); x.fill(); }
    x.beginPath(); if (a > .04) { x.ellipse(0, r * .24, r * (.12 + .1 * a), r * (.05 + .24 * a), 0, 0, TAU); x.fill(); x.fillStyle = '#ff6f91'; x.beginPath(); x.ellipse(0, r * (.27 + .13 * a), r * .1 * a, r * .07 * a, 0, 0, TAU); x.fill(); } else { x.lineWidth = r * .065; x.arc(0, r * .1, r * .17, .5, M.PI - .5); x.stroke(); }
    x.restore();
  }
  function wheel(X, Y, R, t, c = x) { // the turntable: the Voyager Golden Record (a NASA photo). Its shine stays where the light is while the label turns. Loops run from the outside in, clockwise, under a needle at the top
    const L = PEDAL.loops(), rec = PEDAL.rec(), n = L.length, band = R * .076, turn = n && PEDAL.isOn() ? PEDAL.phase(L[0]) * TAU : t * .3, disc = (k, q) => { c.beginPath(); c.arc(0, 0, k, 0, TAU); c.fillStyle = q; c.fill(); }; c.save(); c.translate(X, Y);
    c.save(); c.translate(R * .035, R * .055); disc(R * 1.03, 'rgba(0,0,0,.4)'); c.restore(); disc(R * 1.03, INK); c.drawImage(G.img('gold'), -R * .985, -R * .985, R * 1.97, R * 1.97);
    L.forEach((l, i) => { const r = R * .925 - i * band, p = PEDAL.phase(l), N = PEDAL.BINS, on = PEDAL.isOn() && !l.mute; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = band * .9; c.strokeStyle = 'rgba(29,20,32,.86)'; c.stroke(); c.globalAlpha = on ? 1 : .35; c.strokeStyle = l.col; c.lineWidth = 1.2; c.stroke(); c.lineCap = 'round'; c.lineWidth = M.max(2, r * TAU / N * .62);
      c.beginPath(); for (let j = 0; j < N; j++) { const v = l.peaks[j] / l.top; if (v < .05) continue; const a = (p - j / N) * TAU - M.PI / 2, h = band * (.05 + .3 * v); c.moveTo(M.cos(a) * (r - h), M.sin(a) * (r - h)); c.lineTo(M.cos(a) * (r + h), M.sin(a) * (r + h)); } c.stroke(); c.globalAlpha = 1; });
    c.save(); c.rotate(turn); c.drawImage(G.img('goldMid'), -R * .483, -R * .483, R * .966, R * .966); c.restore();
    if (rec) { const hot = rec.mode === 'on', k = R * .15 * (1 + (hot ? PEDAL.level() * .2 : .08 * M.sin(t * 7))); disc(k, '#ff3b4e'); c.lineWidth = R * .025; c.strokeStyle = '#fffdf8'; c.stroke(); if (hot) { c.fillStyle = '#fffdf8'; c.fillRect(-k * .3, -k * .3, k * .6, k * .6); } } // recording
    c.beginPath(); c.moveTo(-R * .06, -R * 1.1); c.lineTo(R * .07, -R * 1.09); c.lineTo(R * .008, -R * .9); c.closePath(); c.lineJoin = 'round'; c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = R * .03; c.fill(); c.stroke(); c.restore();
  }
  return {
    name: 'Little band', pedal: 1, full: 1, box: [0, 0, 1, 1], bg: ['#1b1822', '#09080d'], root: 45, WHO, F: null, up0: 0, on: new Map(),
    // the galaxies around the record in the same photo, added as light so that the drifting dust still shows between them
    space(c, W, H, t) { const s = M.max(W, H) * 1.06, d = G.still ? 0 : s * .02; c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(G.img('space'), W / 2 - s / 2 + M.sin(t * .05) * d, H / 2 - s / 2 + M.cos(t * .037) * d, s, s); c.restore(); },
    icon(c, h) { this.space(c, h * 2, h * 2, 0); wheel(h, h * 1.04, h * .8, 0, c); },
    lay(dt) {
      const { W, H } = G.size(), rows = PEDAL.rows(), chip = M.min(140, W / 2 - 44) / 3 + 5, want = rows ? rows * chip + 6 : 0; this.up0 += (want - this.up0) * (G.still ? 1 : M.min(1, dt * 9)); const end = H - 96 - this.up0, wide = W > H * 1.05; let P, X0, Y0, R, X, Y;
      if (wide) { P = M.min((end - 24) / 3, W * .5 / 4, 128); X0 = W * .72 - P * 2; Y0 = M.max(12, (end - P * 3) / 2); if (X0 + P * 4 > W - 8) X0 = W - 8 - P * 4; const w = X0 - 16; R = M.min(w * .42, (H - 116) * .44); X = w / 2 + 4; Y = (H - 92) / 2 + R * .04; }
      else { P = M.min((W - 16) / 4, end * .185, 150); X0 = (W - P * 4) / 2; const room = end - P * 3; R = M.min(W * .4, (room - 30) / 2.16); const spare = room - R * 2.16; X = W / 2; Y = spare * .5 + R * 1.12; Y0 = end - P * 3; }
      this.F = { P, X0, Y0, R, X, Y };
    },
    at(p) { const F = this.F; if (!F) return -1; const a = M.floor((p.X - F.X0) / F.P), b = M.floor((p.Y - F.Y0) / F.P); return a < 0 || a > 3 || b < 0 || b > 2 ? -1 : b * 4 + a; },
    hit(i) { const w = WHO[i], F = this.F, X = F.X0 + (i % 4 + .5) * F.P, Y = F.Y0 + ((i / 4 | 0) + .5) * F.P; w.a = 1; w.hit((i % 4 - 1.5) * .3); for (let k = 0; k < 3; k++) G.pop(X, Y - F.P * .3, 3 + M.random() * 5, w.c, k % 2 ? 'dot' : 'star'); },
    down(p) { const i = this.at(p); this.on.set(p.id, i); if (i < 0) return false; this.hit(i); },
    move(p) { if (!p.down || !this.on.has(p.id)) return; const i = this.at(p); if (i !== this.on.get(p.id)) { this.on.set(p.id, i); if (i >= 0) this.hit(i); } }, // slide across them like keys
    up(p) { this.on.delete(p.id); },
    draw(t, dt) { this.lay(dt); const F = this.F, { W, H } = G.size(); this.space(x, W, H, t); wheel(F.X, F.Y, F.R, t); WHO.forEach((w, i) => { w.a = M.max(0, w.a - dt * 3.4); player(w, F.X0 + (i % 4 + .5) * F.P, F.Y0 + ((i / 4 | 0) + .5) * F.P, F.P * .37, t); }); x.globalAlpha = 1; }
  };
};
