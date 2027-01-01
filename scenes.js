const CH = { at: -1, fresh: 1 }; // which chess board is on the table; remembered while you wander
// One entry per drawing. Coordinates are pixels in the original photo, so a cutout sits where it was drawn.
// box: [centre x, centre y, width, height] to fit on screen. root: key of the space drone.
window.makeScenes = (G) => {
  const CR = window.ChessRules;
  const { D, tint, img, ctx, ring, spark, TAU } = G, { R } = S, M = Math;
  const sp = (o, k, to, st, da, dt) => { o['v' + k] = (o['v' + k] || 0) + ((to - o[k]) * st - (o['v' + k] || 0) * da) * dt; o[k] += o['v' + k] * dt; };
  const near = (p, x, y) => M.hypot(p.x - x, p.y - y);
  const pan = p => p.sx * 1.2 - .6;
  const wrap = a => M.atan2(M.sin(a), M.cos(a));
  const path = (q) => { ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  const inside = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p.y) !== (q[j][1] > p.y) && p.x < (q[j][0] - q[i][0]) * (p.y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  const about = (x, y, f) => { ctx.translate(x, y); f(); ctx.translate(-x, -y); };
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const INKS = ['#ff9ecb', '#ffe45c', '#8fe0cf', '#b9a3ff', '#c6dd3b', '#ff8a70', '#8db9ff', '#ffc27a'];
  const PENCILS = [...INKS, '#ff3fa0', '#f0364a', '#ff8c2e', '#ffcf1f', '#fff1a8', '#d7f24a', '#5fcf5a', '#b8f2d0', '#25b8ab', '#5fe0ea', '#bfe6ff', '#4a74f0', '#8e93ff', '#9650e8', '#dcc2ff', '#e07be8', '#ffd6de', '#dcbabc', '#b03a86'];
  const CRAYONS = ['#c41e5c', '#ff2d95', '#e02438', '#f26a12', '#e0a100', '#3fa63c', '#0f9488', '#1593c4', '#2f55de', '#7a35d8', '#b83fc4', '#8c2470', '#1f2f78', '#7c4a32']; // deep ones, for outlines
  const tin = list => { let bag = []; return used => { let i = bag.findIndex(c => !used.includes(c)); if (i < 0) { bag = bag.concat(list.filter(c => !bag.includes(c)).sort(() => M.random() - .5)); i = bag.findIndex(c => !used.includes(c)); } return bag.splice(M.max(0, i), 1)[0]; }; }; // shuffled; nothing repeats until it has to

  return [
  { // four circles: each room fills with colour and rings
    name: 'Four circles', peek: [['bloom'], 627, 1200, 76],
    bg: ['#ffc4dd', '#ee86ba'], root: 57, box: [627, 1200, 410, 400],
    C: [[622, 1104, 97], [527, 1203, 96], [733, 1201, 96], [634, 1295, 96]], f: {}, z: 1,
    PENCILS: PENCILS,
    pencil() { // shuffled; every colour comes up before any repeats, and no two rooms match
      const used = Object.values(this.f).flatMap(c => [c.col, c.old]); if (!this.tin || this.tin.length < 1) this.tin = this.PENCILS.slice().sort(() => M.random() - .5);
      let i = this.tin.findIndex(c => !used.includes(c)); if (i < 0) { this.tin = this.tin.concat(this.PENCILS.filter(c => !this.tin.includes(c)).sort(() => M.random() - .5)); i = this.tin.findIndex(c => !used.includes(c)); } return this.tin.splice(M.max(0, i), 1)[0];
    },
    key(p) { return this.C.map((c, i) => near(p, c[0], c[1]) < c[2] ? i : '').join(''); },
    down(p) {
      const k = this.key(p); if (!k) return false;
      const c = this.f[k] || (this.f[k] = { old: null });
      const col = this.pencil(); c.old = c.col; c.col = col; c.x = p.x; c.y = p.y; c.r = 0; this.vz = .9;
      S.bell(69 + { 0: 7, 1: 0, 2: 4, 3: -5, '01': 12, '02': 16, 13: 9, 23: 14 }[k] || 69, .34, pan(p)); S.tick(.12, 2600, pan(p));
    },
    move(p) { if (p.down) { const k = this.key(p); if (k && k !== this.last) this.down(p); this.last = k; } },
    draw(t, dt) {
      sp(this, 'z', 1, 120, 7, dt);
      about(627, 1200, () => ctx.scale(this.z, this.z)); D('bloom');
      for (const k in this.f) {
        const c = this.f[k]; c.r += (300 - c.r) * M.min(1, dt * 3.2);
        ctx.save();
        this.C.forEach((q, i) => { ctx.beginPath(); if (!k.includes(i)) ctx.rect(0, 0, 2000, 3000); ctx.arc(q[0], q[1], q[2], 0, TAU); ctx.clip('evenodd'); });
        ctx.globalCompositeOperation = 'multiply';
        if (c.old && c.r < 290) { ctx.beginPath(); ctx.rect(0, 0, 2000, 3000); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fillStyle = c.old; ctx.fill('evenodd'); }
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fillStyle = c.col; ctx.fill(); ctx.restore();
      }
    } },

  { // fairy, cut out: she flies to your finger and leaves pixel ghosts behind
    name: 'Fairy', peek: [['fwingL', 'fwingR', 'fbody'], 508, 345, 118],
    bg: ['#f4dcdd', '#cda3a7'], root: 57, box: [490, 465, 740, 830], x: 0, y: 0, vx: 0, vy: 0, r: 0, ph: 0, pw: .25, tr: [], since: 0, dg: 0, bt: 0,
    P: [6, 13, 26],
    pose(c, w) { // all layers on one context
      const put = n => { const q = CUTS[n]; c.drawImage(img(n), q.x, q.y, q.w / q.k, q.h / q.k); };
      const m = (n, px, py, s) => { c.save(); c.translate(px, py); c.rotate(s * w * .34); c.scale(1 - M.abs(w) * .1 - (w > 0 ? w * .12 : 0), 1); c.translate(-px, -py); put(n); c.restore(); };
      m('fwingL', 454, 399, 1); m('fwingR', 560, 387, -1); put('fbody');
    },
    pix(l, col) { // pixelated copies, made once and reused
      const k = l + (col || ''); this.pc = this.pc || {}; if (this.pc[k]) return this.pc[k];
      const p = this.P[l], c = document.createElement('canvas'); c.width = M.ceil(800 / p); c.height = M.ceil(850 / p); const x = c.getContext('2d'); x.scale(1 / p, 1 / p); x.translate(-65, -45); this.pose(x, 0);
      if (col) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .62; x.fillStyle = col; x.fillRect(0, 0, 999, 999); }
      return this.pc[k] = c;
    },
    ghost(l, col) { ctx.imageSmoothingEnabled = false; const c = this.pix(l, col), p = this.P[l]; ctx.drawImage(c, 65, 45, c.width * p, c.height * p); ctx.imageSmoothingEnabled = true; },
    down(p) {
      this.id = p.id; this.tx = p.x - 490; this.ty = p.y - 465; this.h = this.h || S.hum('glass'); this.h2 = this.h2 || S.hum('ah');
      if (M.hypot(this.tx - this.x, this.ty - this.y) < 250) { // touched her: she breaks into pixels and reassembles
        this.dg = .62; this.pw = 1.5; this.tx = this.x; this.ty = this.y; this.off = [this.x - (p.x - 490), this.y - (p.y - 465)];
        [0, 4, 7, 11].forEach((n, i) => S.crush([69 + n], [2, 3, 6, 14][i], .2)); for (let i = 0; i < 12; i++) S.tick(.2, 5200 - i * 300, R(-.7, .7), i * .035); S.bell(81, .22, 0, 3, .4);
        for (let i = 0; i < 16; i++) spark(500 + this.x + R(-200, 200), 440 + this.y + R(-160, 160), ['#ffd3ea', '#cfe8ff', '#d9fff0', '#fff'][i % 4], 'px');
      } else { this.off = [0, 0]; this.pw = 1.1; S.puff(.18, 1800, .4, pan(p)); }
    },
    move(p) { if (p.down && p.id === this.id) { this.tx = p.x - 490 + this.off[0]; this.ty = p.y - 465 + this.off[1]; } },
    up(p) { if (p.id === this.id) { this.id = null; S.bell(74 + PENT[M.random() * 6 | 0], .16); } },
    draw(t, dt) {
      const on = this.id != null, tx = on ? this.tx : M.sin(t * .45) * 24, ty = on ? this.ty : M.sin(t * .8) * 16, k = on ? 15 : 3.2, d = on ? 5.2 : 2.6;
      this.vx += ((tx - this.x) * k - this.vx * d) * dt; this.vy += ((ty - this.y) * k - this.vy * d) * dt; this.x += this.vx * dt; this.y += this.vy * dt;
      const v = M.hypot(this.vx, this.vy); this.r += (M.max(-.5, M.min(.5, this.vx * .0007)) - this.r) * M.min(1, dt * 6);
      this.pw += (.3 + M.min(.9, v / 700) - this.pw) * M.min(1, dt * 1.6); const op = this.ph; this.ph += dt * (2 + this.pw * 11);
      if (M.floor(op / TAU + .25) !== M.floor(this.ph / TAU + .25) && this.h && this.pw > .45) { S.puff(.05 + this.pw * .07, 520, .16); S.tick(.1, 2600); }
      if (this.h) { const n = 81 - M.round((this.y + 300) / 60) * 2; this.h.set(n, M.min(.13, v / 5000), .12); this.h2.set(57 + (this.y < 0 ? 7 : 0), on ? .13 : 0, on ? .5 : .6); }
      this.bt += v * dt; if (this.bt > 95) { this.bt = 0; const q = this.n = (this.n || 0) + 1; S.bell(69 + PENT[(q * 3 + M.max(0, M.floor(-this.y / 80))) % 11 | 0], .13, this.x / 500, 2.2); S.crush([81 + PENT[q % 5]], 2, .1); }
      this.since += dt; if (v > 90 && this.since > .085) { this.since = 0; this.tr.push({ x: this.x, y: this.y, r: this.r, a: 1, c: ['#fff0f9', '#a9b8ff', '#9fe8dc', '#ffe3a0'][this.tn = ((this.tn || 0) + 1) % 4] }); spark(236 + this.x, 704 + this.y, '#fff', 'px'); spark(797 + this.x, 579 + this.y, '#ffd3ea', 'px'); }
      const put = (o, f) => { ctx.save(); ctx.translate(o.x, o.y); about(505, 440, () => ctx.rotate(o.r)); f(); ctx.restore(); };
      this.tr = this.tr.slice(-9).filter(g => { g.a -= dt * 1.15; if (g.a <= 0) return false; ctx.globalAlpha = g.a * .5; put(g, () => this.ghost(g.a > .72 ? 0 : g.a > .42 ? 1 : 2, g.c)); return true; }); ctx.globalAlpha = 1;
      put(this, () => {
        if (this.dg > 0) { this.dg -= dt; const l = this.dg > .42 ? 2 : this.dg > .2 ? 1 : 0; for (const [q, c] of [[-1, '#ff7cc4'], [1, '#7fd8ff']]) { ctx.save(); ctx.globalAlpha = .5; ctx.translate(q * this.dg * 60, 0); this.ghost(l, c); ctx.restore(); } this.ghost(l); }
        else { const w = M.sin(this.ph) * M.min(1, .12 + this.pw * .75); this.pose(ctx, w); }
      });
    } },

  { // ink moth on a ratchet: slide to turn it through its stages. Stage five malfunctions
    name: 'Ink moth', peek: ['moth', 215, 545, 112],
    bg: ['#ffffff', '#ffffff'], clean: 1, root: 50, box: [0, 0, 700, 700], u: 2, s: 2, v: 0, n: 2, over: 0, lean: 0, wob: 0, kick: 0, px: [], sl: [], bl: [], va: 0, gt: .2, boost: 0, burst: 0, dx: 0, dy: 0, c: null,
    NOTE: [62, 64, 66, 69, 71, 74, 76, 78],
    down(p) { this.id = p.id; this.X = this.X0 = p.X; this.v = 0; this.mv = 0; this.raw = this.u; this.lt = 0; S.tick(.2, 1900, pan(p)); },
    move(p) {
      if (!p.down || p.id !== this.id) return; const W = G.size().W, st = M.max(26, M.min(54, W / 12)), d = (this.X - p.X) / st; this.X = p.X; this.mv = M.max(this.mv, M.abs(p.X - this.X0));
      this.raw += d; this.raw = M.max(-2, M.min(9, this.raw)); this.u = M.max(0, M.min(7, this.raw)); this.over = this.raw - this.u; this.acc = (this.acc || 0) + d;
      if (M.abs(this.over) > .3 && !this.hit) { this.hit = 1; this.clunk(M.sign(this.over)); } if (!this.over) this.hit = 0;
    },
    up(p) {
      if (p.id !== this.id) return; this.id = null; this.over = 0; this.hit = 0;
      if (this.mv < 7) { this.v = 0; if (this.n === 4) { this.boost = 1.3; this.gt = 0; [0, 4].forEach(k => S.zap(.13, pan(p), k)); } else { this.wob = .55; S.click(this.NOTE[this.n], .24, pan(p)); [0, 7, 12].forEach((n, i) => S.glass(this.NOTE[this.n] + 12 + n, .13, i * .4 - .4)); } }
      else this.v = M.max(-13, M.min(13, this.v * .75));
    },
    clunk(d) { S.wood(43, .4, d * .5); S.thump(.2, 70); S.tick(.25, 1100, d * .5); this.kick = d * .8; },
    spit(n, f) { const c = this.cells; if (!c || !c.length) return; for (let i = 0; i < n && this.px.length < 150; i++) { const q = c[M.random() * c.length | 0], a = R(0, TAU), v = R(20, 230) * f; this.px.push({ x: q[0], y: q[1], c: q[2], vx: M.cos(a) * v, vy: M.sin(a) * v - 90 * f, s: [6, 9, 13, 13, 18][M.random() * 5 | 0], a: R(1, 1.6) }); } },
    setup(F) { // the green version in big pixels, and a list of its coloured cells to shed
      const g = F.green[1], q = 13, c = this.lo = document.createElement('canvas'); c.width = M.ceil(g.w / q); c.height = M.ceil(g.h / q); const x = c.getContext('2d'); x.scale(1 / q, 1 / q); x.drawImage(F.green[0].i, 0, 0); this.cells = [];
      const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const y = m.getContext('2d'); y.scale(1 / q, 1 / q); y.drawImage(g.i, 0, 0);
      try { const d = y.getImageData(0, 0, m.width, m.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 70) this.cells.push([g.x + (i / 4 % m.width + .5) * q, g.y + ((i / 4 / m.width | 0) + .5) * q, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); } catch (e) {}
    },
    glitch(dt, F) { // short bursts with calm holds between, so it stutters without strobing
      this.gt -= dt; this.boost = M.max(0, this.boost - dt); if (this.gt > 0) return; const hard = this.boost > 0;
      if (this.burst > 0) { this.burst--; this.gt = R(.05, .09); }
      else if (this.wasB) { this.wasB = 0; this.gt = hard ? R(.08, .2) : R(.3, .85); this.sl = []; this.bl = []; this.dx = this.dy = 0; return; }
      else { this.burst = hard ? 5 : R(2, 5) | 0; this.va = (this.va + 1 + (M.random() * 2 | 0)) % 3; this.gt = .05; S.zap(hard ? .17 : R(.09, .14), R(-.7, .7)); if (M.random() < .5) S.crush([R(40, 58) | 0], 1.5, .07); }
      this.wasB = 1; const g = F.green[0], a = hard ? 2 : 1; this.dx = R(-9, 9) * a; this.dy = R(-5, 5) * a; this.sl = []; this.bl = [];
      if (!G.still) { let y = 0; while (y < g.h) { const h = R(14, 95); this.sl.push([y, M.min(h, g.h - y), M.random() < .45 ? R(-46, 46) * a : 0, M.random() < .3 ? M.random() * 3 | 0 : this.va]); y += h; } for (let i = R(2, 7) | 0; i--;) this.bl.push([M.random() * (this.lo.width - 7) | 0, M.random() * (this.lo.height - 5) | 0, R(2, 8) | 0, R(1, 5) | 0]); }
      this.spit(hard ? 16 : 7, a);
    },
    draw(t, dt) {
      const F = G.moth(); if (!F) return; if (!this.lo) this.setup(F); const on = this.id != null, K = F.k;
      if (on) { this.lt += dt; if (this.lt > .03) { const k = (this.acc || 0) / this.lt; this.v += (k - this.v) * .5; this.acc = 0; this.lt = 0; } }
      else if (M.abs(this.v) > 1.5) { this.u += this.v * dt; this.v *= M.exp(-dt * 2.4); if (this.u < 0 || this.u > 7) { this.clunk(this.u < 0 ? -1 : 1); this.u = M.max(0, M.min(7, this.u)); this.v *= -.3; } }
      else { this.v = 0; this.u += (M.round(this.u) - this.u) * M.min(1, dt * 12); }
      if (M.abs(this.u - this.n) > .56) { const d = M.sign(this.u - this.n); this.n = M.max(0, M.min(7, M.round(this.u))); const m = this.NOTE[this.n], q = this.n / 3.5 - 1; S.click(m, .34, q * .5); S.bell(m + 12, .1, q * .6, 1.8); this.kick += d * .35; this.gt = .12; this.burst = 0; this.wasB = 0; this.sl = []; this.bl = []; this.va = 0; this.dx = this.dy = 0; if (this.n === 4) { S.zap(.13, 0, 4); this.spit(10, 1); } }
      const f = this.u - this.n, to = this.n + M.sign(f) * M.min(.5, M.abs(2 * f) ** 1.9 / 2); this.s += (to - this.s) * M.min(1, dt * 20); this.wob *= M.exp(-dt * 3.2); sp(this, 'kick', 0, 420, 15, dt); sp(this, 'lean', M.tanh(this.over) * .9, 240, 15, dt);
      const s = M.max(0, M.min(7, this.s + this.kick * .22 + this.wob * M.sin(t * 21))), I = F.frames[M.round(s * K)], ill = this.n === 4 && M.abs(this.s - 4) < .3;
      // a camera that follows gently, since the nearer wing grows as it turns
      const T = [I.x + I.w / 2, I.y + I.h / 2, M.max(I.w, I.h)], c = this.c = this.c || T.slice(); for (let i = 0; i < 3; i++) c[i] += (T[i] - c[i]) * M.min(1, dt * 7);
      const z = 700 * (c[2] / 940) ** .35 / c[2]; ctx.scale(z, z); ctx.translate(-(c[0] * .75 + 537 * .25), -c[1]);
      const fl = c[1] + c[2] * .5 + 34, sw = c[2] * .36; ctx.save(); ctx.translate(c[0], fl); ctx.scale(1, .09); const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, sw); gr.addColorStop(0, ill ? 'rgba(40,190,90,.26)' : 'rgba(20,16,30,.17)'); gr.addColorStop(1, ill ? 'rgba(40,190,90,0)' : 'rgba(20,16,30,0)'); ctx.fillStyle = gr; ctx.fillRect(-sw, -sw, 2 * sw, 2 * sw); ctx.restore();
      ctx.save(); about(537, 460, () => { ctx.rotate(-this.lean * .05); ctx.transform(1, -this.lean * .1, 0, 1 , 0, 0); ctx.scale(1 - M.abs(this.lean) * .06, 1); });
      if (this.h) this.h.set(29 + (ill ? this.va * 6 + (this.burst ? R(-3, 9) : 0) : 0), ill ? .1 + (this.burst ? .12 : 0) : 0, .015); else if (ill) this.h = S.hum('reed');
      if (ill) {
        this.glitch(dt, F); const V = [F.frames[4 * K], F.green[0], F.green[1]], g = V[1]; ctx.translate(this.dx, this.dy);
        if (this.sl.length) for (const [y, h, x, v] of this.sl) { ctx.drawImage(V[v].i, 0, y, g.w, h, g.x + x, g.y + y, g.w, h); if (x && v !== 2) { ctx.globalAlpha = .55; ctx.drawImage(V[2].i, 0, y, g.w, h, g.x - x * .7, g.y + y, g.w, h); ctx.globalAlpha = 1; } }
        else ctx.drawImage(V[this.va].i, g.x, g.y);
        ctx.imageSmoothingEnabled = false; for (const [x, y, w, h] of this.bl) { ctx.fillStyle = '#fff'; ctx.fillRect(g.x + x * 13, g.y + y * 13, w * 13, h * 13); ctx.drawImage(this.lo, x, y, w, h, g.x + x * 13, g.y + y * 13, w * 13, h * 13); } ctx.imageSmoothingEnabled = true;
        if (M.random() < dt * 9) this.spit(1, .5);
      } else {
        let jx = 0; if ((this.n === 3 || this.n === 5) && !on) { this.gt -= dt; if (this.gt < 0) { this.gt = R(.9, 2.6); this.tw = .09; this.spit(2, .5); S.zap(.07, R(-.5, .5), 3); } if ((this.tw = (this.tw || 0) - dt) > 0) jx = R(-7, 7); } // it can feel stage five coming
        ctx.drawImage(I.i, I.x + jx, I.y);
      }
      ctx.restore();
      this.px = this.px.filter(p => { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > fl && !p.l) { p.l = 1; p.y = fl; p.vy *= -.35; p.vx *= .5; S.tick(R(.04, .11), R(3500, 7500), (p.x - 537) / 500); } else if (p.y > fl) { p.y = fl; p.vy = 0; p.vx = 0; } p.a -= dt * (p.l ? 1.3 : .25); if (p.a <= 0) return false; ctx.globalAlpha = M.min(1, p.a); ctx.fillStyle = p.c; ctx.fillRect(M.round(p.x / 5) * 5 - p.s / 2, M.round(p.y / 5) * 5 - p.s / 2, p.s, p.s); return true; }); ctx.globalAlpha = 1;
    } },

  { // the moon, from the artist's own photo: hold, throw, let it bounce around the night
    name: 'Moon', peek: [['moon'], 197, 872, 118],
    bg: ['#141d5e', '#050825'], gl: 0, root: 50, box: [197, 872, 400, 400], x: 0, y: 0, vx: 0, vy: 0, r: 0, q: 0, tr: [],
    down(p) { if (near(p, 197 + this.x, 872 + this.y) > 130) return false; this.id = p.id; this.gx = this.x - p.x; this.gy = this.y - p.y; this.h = this.h || S.hum('mm'); S.thump(.35, 90); this.vq = -4; },
    move(p) { if (p.down && p.id === this.id) { this.tx = p.x + this.gx; this.ty = p.y + this.gy; this.held = 1; } },
    up(p) { if (p.id === this.id) { this.held = 0; this.id = null; this.h && this.h.set(45, 0, .5); } },
    draw(t, dt) {
      const V = G.view(), L = V.x0 - 197 + 97, Q = V.x1 - 197 - 97, T = V.y0 - 872 + 97, B = V.y1 - 872 - 97;
      if (this.held) { const ox = this.x, oy = this.y; this.x += (this.tx - this.x) * M.min(1, dt * 14); this.y += (this.ty - this.y) * M.min(1, dt * 14); this.vx = this.vx * .7 + (this.x - ox) / dt * .3; this.vy = this.vy * .7 + (this.y - oy) / dt * .3; }
      else { this.vx -= (this.x * .5 + this.vx * .45) * dt; this.vy -= (this.y * .5 + this.vy * .45) * dt; this.x += this.vx * dt; this.y += this.vy * dt; }
      const hit = (k, lo, hi) => { if (this[k] < lo || this[k] > hi) { this[k] = M.max(lo, M.min(hi, this[k])); const v = M.abs(this['v' + k]); this['v' + k] *= -.8; if (v > 60 && !this.held) { S.thump(M.min(.6, v / 1400), 70); S.bell(62 + PENT[M.random() * 8 | 0], M.min(.3, v / 2500)); this.vq = -M.min(6, v / 150); ring(197 + this.x, 872 + this.y, 112, '#ffe9a3'); this.gl = 1; } } };
      if (Q > L) hit('x', L, Q); if (B > T) hit('y', T, B);
      const v = M.hypot(this.vx, this.vy);
      if (this.h && this.held) this.h.set(50 - (this.y / 60), .28 + M.min(.3, v / 3000), .1);
      this.r += this.vx * dt / 180; sp(this, 'q', 0, 160, 9, dt);
      if (v > 140) this.tr.push([this.x, this.y, 1]);
      this.tr = this.tr.slice(-26); ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 2;
      this.tr.forEach(a => { a[2] -= dt * 1.6; if (a[2] > 0) { ctx.globalAlpha = a[2] * .4; ctx.beginPath(); ctx.arc(197 + a[0], 872 + a[1], 92 * a[2], 0, TAU); ctx.stroke(); } }); ctx.globalAlpha = 1;
      ctx.translate(this.x, this.y); this.gl += ((this.held ? .75 : 0) - this.gl) * M.min(1, dt * 4);
      const g = ctx.createRadialGradient(197, 872, 79, 197, 872, 190 + this.gl * 40), e = .3 + .04 * M.sin(t * 1.3) + this.gl * .28; g.addColorStop(0, `rgba(255,232,150,${e})`); g.addColorStop(.35, `rgba(255,226,140,${e * .34})`); g.addColorStop(1, 'rgba(255,220,130,0)'); ctx.fillStyle = g; ctx.fillRect(-90, 585, 574, 574); // moonlight
      about(197, 872, () => { ctx.scale(1 + this.q * .12, 1 - this.q * .12); ctx.rotate(this.r); }); D('moon', { sh: 0 });
    } },

  { // two friends who sing when they hop
    name: 'Two friends', peek: [['doll1'], 541, 1116, 47],
    bg: ['#a9d0ff', '#6fa2ea'], root: 53, box: [610, 1322, 330, 600], a: { y: 0, r: 0, s: 0 }, b: { y: 0, r: 0, s: 0 },
    down(p) {
      const k = p.x < 613 ? 'a' : 'b', o = this[k]; o.vy = -520; o.vr = (o.d = -(o.d || (k === 'a' ? 1 : -1))) * 2.6; o.n = (o.n || 0) + 1; o.on = 1.5;
      o.h = o.h || S.hum(k === 'a' ? 'oo' : 'ah'); o.m = (k === 'a' ? [53, 57, 60, 55] : [65, 69, 72, 67])[o.n % 4]; S.wood(k === 'a' ? 64 : 71, .3, pan(p));
      for (let i = 0; i < 5; i++) spark(k === 'a' ? 545 : 700, 1100, '#c8283a', 'star');
    },
    draw(t, dt) {
      [['a', 'doll1', 558, 1525, -14], ['b', 'doll2', 694, 1590, 14]].forEach(([k, n, x, y, off]) => {
        const o = this[k]; o.vy = (o.vy || 0) + 1700 * dt; o.y += o.vy * dt;
        if (o.y > 0) { o.y = 0; if (o.vy > 200) { S.tick(.3, 900); o.vs = -o.vy / 110; o.vy *= -.38; } else o.vy = 0; }
        sp(o, 'r', 0, 60, 3.2, dt); sp(o, 's', 0, 190, 9, dt); o.on = (o.on || 0) - dt;
        if (o.h) o.h.set(o.m + o.r * 2, o.on > 0 ? .3 : 0, o.on > 0 ? .08 : .4);
        const sway = M.sin(t * 1.1 + off) * .015;
        ctx.save(); ctx.translate(off, o.y + (k === 'b' ? -20 : 20)); about(x, y, () => { ctx.rotate(o.r + sway); ctx.scale(1 - o.s * .1, 1 + o.s * .1); }); D(n); ctx.restore();
      });
    } },

  { // beaded tail: run a finger down the beads
    name: 'Beaded tail', peek: [['tail'], 868, 1012, 88],
    bg: ['#d3e66a', '#9fc11f'], root: 55, box: [865, 742, 300, 720], g: [], r: 0,
    B: [[983, 420], [966, 442], [951, 466], [941, 494], [934, 522], [932, 568], [933, 603], [936, 634], [940, 662], [945, 690], [947, 718], [943, 745], [938, 768], [928, 792], [916, 814], [902, 838], [888, 858], [874, 880]],
    hit(p) { let b = -1, d = 75; this.B.forEach((q, i) => { const e = near(p, q[0], q[1]); if (e < d) { d = e; b = i; } }); return b; },
    play(i, v = 1, dl = 0) { this.g[i] = 1; S.wood(88 - PENT[i % 5] - 12 * M.floor(i / 5), .4 * v, 0, dl); S.tick(.3 * v, 3600 - i * 90, 0, dl); this.vr = (this.vr || 0) + .14; },
    down(p) { const i = this.hit(p); this.last = i; if (i >= 0) this.play(i); else if (near(p, 850, 960) < 170) { this.run = 17; this.rt = 0; S.bell(79, .2); } else return false; },
    move(p) { if (!p.down) return; const i = this.hit(p); if (i >= 0 && i !== this.last) { const a = this.last < 0 ? i : this.last, s = M.sign(i - a) || 1; for (let j = a + (a === i ? 0 : s), n = 0; n < 20; j += s, n++) { this.play(j, .9, n * .018); if (j === i) break; } this.last = i; } },
    draw(t, dt) {
      if (this.run >= 0) { this.rt -= dt; if (this.rt <= 0) { this.play(this.run--, .8); this.rt = .07; } }
      sp(this, 'r', 0, 26, 1.8, dt); about(985, 400, () => ctx.rotate(this.r * .12 + M.sin(t * .8) * .02)); D('tail');
      this.B.forEach((b, i) => { const g = this.g[i] || 0; if (g > .01) { this.g[i] = g - dt * .55; ctx.globalAlpha = M.min(1, g * 1.6); ctx.fillStyle = INKS[i % 8]; ctx.beginPath(); ctx.arc(b[0], b[1], (i > 4 && i < 8 ? 13 : 9) + 12 * g * g, 0, TAU); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#161418'; ctx.stroke(); } }); ctx.globalAlpha = 1;
    } },

  { // black hole: spin it, it drones and clicks. Its two stars orbit, and it can swallow them and spit them out
    name: 'Black hole', peek: [['hole'], 134, 446, 46],
    bg: ['#d9c9ff', '#8465dd'], root: 45, box: [127, 440, 305, 350], a: 0, v: .25, dots: [], gulp: 0, fast: 0,
    st: [{ n: 'inkA', a: .5, r: 1, sp: .34, w: 0, z: .52, m: 81, k: 0 }, { n: 'inkB', a: 3.4, r: 1, sp: .46, w: 0, z: .62, m: 74, k: 0 }],
    at(o) { return [127 + M.cos(o.a) * 134 * o.r, 440 + M.sin(o.a) * 176 * o.r]; }, // oval orbit, in units of its home distance
    chime(o, p) { [0, 7, 12].forEach((n, i) => S.bell(o.m + n, .11, p ? pan(p) : 0, 2.6, i * .06)); S.tick(.2, 4200, p ? pan(p) : 0); },
    down(p) {
      const o = this.st.find(o => o.k < 2 && near(p, ...this.at(o)) < 36); this.h = this.h || S.hum('mm'); this.h2 = this.h2 || S.hum('glass');
      if (o && this.star == null) { this.star = o; this.sid = p.id; o.k = 1; o.vw = 16; o.px = p.x; o.py = p.y; this.chime(o, p); for (let i = 0; i < 5; i++) spark(p.x, p.y, '#fff', 'star'); return; }
      if (near(p, 127, 440) > 140) return false; this.id = p.id; this.pa = M.atan2(p.y - 440, p.x - 127);
      if (near(p, 127, 440) < 34) { S.thump(.8, 44); S.bell(57, .3); ring(127, 440, 36, '#fff'); this.v += 5; this.vgulp = 5; } else S.tick(.25, 1400);
    },
    move(p) {
      if (!p.down) return; const o = this.star; if (o && p.id === this.sid) { o.px = p.x; o.py = p.y; return; }
      if (p.id !== this.id) return; const a = M.atan2(p.y - 440, p.x - 127), d = wrap(a - this.pa); this.pa = a; this.a += d; this.acc = (this.acc || 0) + d; this.held = 1;
    },
    up(p) { const o = this.star; if (o && p.id === this.sid) { this.star = null; if (o.r < .5) this.fall(o); else o.k = 0; } if (p.id === this.id) { this.id = null; this.held = 0; } },
    fall(o) { o.k = 2; o.t = 0; S.puff(.25, 1500, .8); for (let i = 0; i < 9; i++) { S.bell(o.m + 12 - PENT[i], .07, M.sin(i) * .6, 1.2, i * .075); S.tick(.18, 5200 - i * 450, M.cos(i) * .6, i * .075); } },
    draw(t, dt) {
      if (this.held) { this.v = this.v * .8 + (this.acc || 0) / dt * .2; this.acc = 0; } else { this.a += this.v * dt; this.v += (.25 - this.v) * dt * .45; }
      this.v = M.max(-22, M.min(22, this.v)); const s = M.abs(this.v), k = M.floor(this.a / (TAU / 20)), da = this.a - (this.la ?? this.a); this.la = this.a; this.a1 = (this.a1 || 0) + da * .66; this.a2 = (this.a2 || 0) + da * .4;
      if (k !== this.k && this.h) S.tick(.1 + M.min(.2, s * .02), 1500 + s * 130, M.sin(this.a) * .5); this.k = k;
      if (this.h) { this.h.set(38 + M.min(14, s * 1.1), M.min(.5, M.max(0, s - .4) * .09), .12); this.h2.set(69 + M.min(12, s * .8), M.min(.12, M.max(0, s - 3) * .012), .2); }
      if (this.dots.length < 46 && M.random() < .3 + s * .1) this.dots.push([R(0, TAU), R(170, 260), R(.8, 2.4)]);
      const g = ctx.createRadialGradient(127, 440, 60, 127, 440, 172); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-50, 260, 360, 360);
      ctx.fillStyle = '#fff'; this.dots = this.dots.filter(d => { d[0] += dt * (.4 + this.v * .5) * 90 / d[1]; d[1] -= dt * (10 + s * 9); ctx.beginPath(); ctx.arc(127 + M.cos(d[0]) * d[1], 440 + M.sin(d[0]) * d[1], d[2], 0, TAU); ctx.fill(); return d[1] > 100; });
      sp(this, 'gulp', 0, 160, 7, dt); const lay = (n, a, z, sh) => { ctx.save(); about(127, 440, () => { ctx.rotate(a); ctx.scale(z, z); }); D(n, { sh }); ctx.restore(); }, q = this.gulp * .25;
      lay('swirl2', this.a2, 1 + q * 1.5 + M.sin(t * .7) * .012, 0); lay('swirl1', this.a1, 1 + q * 1.2 - M.sin(t * .9) * .01, 0); lay('hole', this.a, 1 + q, 1);
      this.fast = M.max(0, this.fast + (s > 5.5 ? dt : -dt * .7)); if (this.fast > .55) { const o = this.st.filter(o => o.k === 0)[M.random() * 2 | 0]; if (o) this.fall(o); this.fast = 0; }
      for (const o of this.st) {
        o.vw = (o.vw || 0) * M.exp(-dt * 1.8); o.w += o.vw * dt; let z = o.z * (1 + M.sin(t * 2.3 + o.m) * .05), str = 1;
        if (o.k === 1) { const X = (o.px - 127) / 134, Y = (o.py - 440) / 176, a = M.atan2(Y, X); o.a = a; o.r += (M.hypot(X, Y) - o.r) * M.min(1, dt * 18); if (o.r < .5 && !o.near) S.tick(.3, 900); o.near = o.r < .5; }
        else if (o.k === 0) { o.a += dt * (o.sp + this.v * .1); o.r += (1 - M.min(.22, s * .014) - o.r) * M.min(1, dt * 2.2); }
        else if (o.k === 2) { o.t += dt; o.a += dt * (2 + o.t * 11) * (this.v < 0 ? -1 : 1); o.r = M.max(0, o.r - dt * (.25 + o.t * 1.3)); z *= M.min(1, .1 + o.r * 1.3); str = 1 + (1 - M.min(1, o.r)) * .9; if (M.random() < .4) spark(...this.at(o), '#fff', 'dot');
          if (o.r < .05) { o.k = 3; o.t = R(.8, 1.3); S.thump(.5, 40); S.crush([45, 52, 57], 3, .12); this.vgulp = -6; ring(127, 440, 30, '#fff'); this.v += (this.v < 0 ? -1 : 1) * 2; } }
        if (o.k === 3) { o.t -= dt; if (o.t < 0) { o.k = 4; o.t = 0; o.a = R(0, TAU); o.r = .05; o.vw = 22; this.vgulp = 8; S.drop(62, .25); S.wood(57, .25); this.chime(o); for (let i = 0; i < 12; i++) spark(127, 440, ['#fff', '#ffe9a8', '#ffc4e6'][i % 3], 'star'); } continue; }
        if (o.k === 4) { o.t += dt; o.a += dt * 1.5; sp(o, 'r', 1, 70, 7, dt); z *= M.min(1, .1 + o.r); if (o.t > 1.4) { o.k = 0; o.vr = 0; } }
        const [x, y] = this.at(o); ctx.save(); ctx.translate(x, y); if (str > 1) { ctx.rotate(o.a); ctx.scale(str, 1 / str); ctx.rotate(-o.a); } ctx.rotate(o.w + M.sin(t * .8 + o.m) * .12); if (o.k === 1) z *= 1.15; ctx.scale(z, z); D(o.n); ctx.restore();
      }
    } },

  { // fairy ascending: touch and she climbs, let go and she hovers. Pink sky and little clouds, clouds turn into stars, space, a black hole, then she falls home
    name: 'Fairy in the sky', peek: [['cloud1'], 968, 2602, 74],
    bg: ['#ffc6e6', '#f287c2'], root: 54, full: 1, own: 1, box: [0, 0, 1, 1], w: [], st: 0, f: 0, alt: 0, va: 0, mode: 'fly', u: 0, ph: 0, y: 0, tr: [], fr: 0,
    CLIMB: .031, SCREENS: 15, // climb speed per second (0 to 1) and how many screens tall the sky is
    PEARL: [[255, 196, 232], [214, 200, 255], [190, 236, 240], [255, 244, 214], [255, 255, 255]],
    SKY: [[0, 240, 128, 190], [.07, 255, 160, 212], [.16, 255, 178, 224], [.27, 222, 156, 236], [.38, 150, 120, 215], [.5, 84, 78, 178], [.64, 38, 38, 110], [.8, 16, 14, 54], [1.1, 6, 5, 20]],
    stars: Array.from({ length: 130 }, (_, i) => ({ x: M.random(), y: M.random(), z: .3 + M.random() * .7, p: M.random() * 6, k: i % 6 === 0 })),
    // the artist's own nine clouds, some as white line, the plain ones also filled solid (f), some flipped; each folds itself up into a star on the way to space. [x, y, depth, which cloud, flipped]
    puffs: [[.2, .09, 1.05, '1'], [.8, .2, .8, 'f3'], [.5, .33, .62, '7', 1], [.08, .46, .95, 'f2'], [.82, .53, 1.1, '0'], [.4, .63, .55, 'f6'], [.72, .74, .9, '4'], [.2, .84, .7, '2', 1], [.55, .01, .7, 'f8'], [.93, .9, .85, 'f5', 1], [.12, .27, .55, '3', 1], [.52, .92, .5, '6'], [.3, .55, .5, '5', 1]].map(([x, y, z, n, m], i) => ({ x, y, z, n: 'cloud' + n, m: m ? -1 : 1, i, at: .24 + (i * 7 % 10) * .021, o: 0 })),
    ss(x, a, b) { const u = M.max(0, M.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); },
    sky(h) { const K = this.SKY; let i = 1; while (i < K.length - 1 && K[i][0] < h) i++; const a = K[i - 1], b = K[i], u = M.max(0, M.min(1, (h - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * u | 0); },
    paint(c, t, low) {
      const { W, H } = G.size(), HT = H * this.SCREENS, y0 = this.alt * HT, a = this.alt;
      const g = c.createLinearGradient(0, 0, 0, H); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgb(${this.sky((y0 + (1 - i / 6) * H) / HT)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const day = 1 - this.ss(a, .16, .42); if (day > 0) { const q = c.createRadialGradient(W * .42, H * .34, 0, W * .5, H * .45, M.hypot(W, H) * .55); q.addColorStop(0, `rgba(255,236,248,${.62 * day})`); q.addColorStop(1, 'rgba(255,236,248,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }
      if (!low && G.grain()) { c.save(); c.globalAlpha = .5; c.globalCompositeOperation = 'soft-light'; c.fillStyle = G.grain(); c.fillRect(0, 0, W, H); c.restore(); }
      const U = M.min(W, H * .75); for (const o of this.puffs) { // clouds, turning into stars
        const m = this.ss(a, o.at, o.at + .055), span = H + U * .5, Y = (((o.y * span + y0 * .3 * (.55 + o.z * .45)) % span) + span) % span - U * .25, X = ((o.x * W + t * (3 + o.z * 5) * (1 - m) + (o.dx || 0)) % (W + U * .76) + W + U * .76) % (W + U * .76) - U * .38, q = CUTS[o.n], sw = U * .56 * M.pow(q.w / 636, .62) * (.8 + o.z * .25), sh = sw * q.h / q.w;
        if (!low) { const up = m > .5; if (up !== o.up && o.up != null && Y > 0 && Y < H) { if (up) { S.glass(84 + PENT[o.i], .13, X / W * 1.4 - .7); S.bell(72 + PENT[o.i], .1, X / W * 1.4 - .7, 2.4); for (let n = 0; n < 5; n++) spark(X, Y, '#fff', 'star'); } else S.puff(.08, 1500, .25, X / W * 1.4 - .7); } o.up = up; }
        c.save(); c.translate(X, Y + M.sin(t * .9 + o.i) * 5);
        if (m < 1) { const z = 1 - m; c.save(); c.globalAlpha = M.min(1, z * 2.2); c.rotate(m * 1.2); c.scale(o.m * z * (1 + M.sin(t * 1.1 + o.i) * .02), z * (1 + m * .5)); c.drawImage(img(o.n), -sw / 2, -sh / 2, sw, sh); c.restore(); }
        if (m > .25) { const z = (m - .25) / .75, rr = U * (.022 + .016 * o.z) * z * (1 + .5 * M.sin(z * M.PI)) * (1 + .12 * M.sin(t * 2.2 + o.i)); if (!this.hl) { this.hl = document.createElement('canvas'); this.hl.width = this.hl.height = 96; const y = this.hl.getContext('2d'), h = y.createRadialGradient(48, 48, 0, 48, 48, 48); h.addColorStop(0, 'rgba(235,220,255,.5)'); h.addColorStop(.35, 'rgba(235,220,255,.16)'); h.addColorStop(.7, 'rgba(235,220,255,.03)'); h.addColorStop(1, 'rgba(235,220,255,0)'); y.fillStyle = h; y.fillRect(0, 0, 96, 96); } c.globalAlpha = z; c.drawImage(this.hl, -rr * 2.4, -rr * 2.4, rr * 4.8, rr * 4.8); c.globalAlpha = 1; c.rotate((1 - z) * 3 + M.sin(t * .5 + o.i) * .15); c.fillStyle = '#fffaf2'; c.beginPath(); for (let n = 0; n < 8; n++) { const q = n * M.PI / 4, R1 = n % 2 ? rr * .27 : rr; c.lineTo(M.sin(q) * R1, -M.cos(q) * R1); } c.fill(); }
        c.restore();
      }
      if (!low && this.ss(a, .34, .62) < 1) { c.fillStyle = '#fffaf2'; for (const s of this.stars) { if (s.k || s.z < .55) continue; const Y = (((s.y * (H + 60) + y0 * .22 * s.z) % (H + 60)) + H + 60) % (H + 60) - 30; c.globalAlpha = (1 - this.ss(a, .34, .62)) * s.z * (.4 + .3 * M.sin(t * 1.4 + s.p)); c.beginPath(); c.arc(s.x * W, Y, s.z * 1.8, 0, TAU); c.fill(); } c.globalAlpha = 1; }
      const sa = this.ss(a, .34, .62); if (sa <= 0) return;
      if (!low) { const len = M.min(90, M.abs(this.sp) * 1.1); c.fillStyle = c.strokeStyle = '#fff'; for (const s of this.stars) { const Y = (((s.y * (H + 60) + y0 * .22 * s.z) % (H + 60)) + H + 60) % (H + 60) - 30, X = s.x * W, r = s.z * (s.k ? 5.5 : 1.5); c.globalAlpha = sa * s.z * (.6 + .4 * M.sin(t * 2 + s.p)); if (len > 14) { c.lineWidth = r * .5 + .4; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - len * s.z); c.stroke(); } if (s.k) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * M.PI / 4, R1 = i % 2 ? r * .22 : r; c.lineTo(X + M.sin(q) * R1, Y - M.cos(q) * R1); } c.fill(); } else c.fillRect(X - r / 2, Y - r / 2, r, r); } c.globalAlpha = 1; }
      const pl = (n, px, h, par, size, rot, col, dy = 0) => { const Y = H * .24 + (a - h) * HT * par + dy, m = CUTS[n], sw = size * m.w / M.max(m.w, m.h), sh = size * m.h / M.max(m.w, m.h); if (Y < -size || Y > H + size) return; c.save(); c.globalAlpha = sa; c.translate(px, Y); c.rotate(rot); c.drawImage(col ? tint(n, col, 'source-in') : img(n), -sw / 2, -sh / 2, sw, sh); c.restore(); };
      const u = M.min(W, H * .7); const mx = W / 2 + u * .32, my = H * .24 + (a - .7) * HT * .3, mr = u * .32; if (my > -mr && my < H + mr) { const g = c.createRadialGradient(mx, my, u * .12, mx, my, mr); g.addColorStop(0, 'rgba(255,232,150,.36)'); g.addColorStop(.35, 'rgba(255,226,140,.12)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.globalAlpha = sa; c.fillStyle = g; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); c.globalAlpha = 1; } pl('moon', mx, .7, .3, u * .3, 0); pl('star', W / 2 - u * .36, .58, .34, u * .1, t * .2); pl('star', W / 2 + u * .38, .86, .38, u * .07, -t * .25);
      pl('inkAD', W / 2 + u * .36, .79, .36, u * .15, M.sin(t * .8) * .2); pl('inkBD', W / 2 - u * .37, .9, .4, u * .12, -M.sin(t * .9) * .25);
      const hy = H * .24 + (a - 1) * HT * .42, hr = u * .5; if (hy > -hr) { // the black hole at the top of the sky, swirls drawn in light
        const h = c.createRadialGradient(W / 2, hy, hr * .4, W / 2, hy, hr); h.addColorStop(0, 'rgba(190,170,255,.42)'); h.addColorStop(1, 'rgba(150,130,255,0)'); c.globalAlpha = sa; c.fillStyle = h; c.fillRect(W / 2 - hr, hy - hr, hr * 2, hr * 2); c.globalAlpha = 1;
        pl('swirl2', W / 2, 1, .42, u * .9, t * .16, '#fffaf2'); pl('swirl1', W / 2, 1, .42, u * .829, t * .26, '#fffaf2'); pl('holeD', W / 2, 1, .42, u * .657, t * .38);
      }
    },
    fairy(c, t) { // the same fairy as in her first world, wings and all
      const { W, H } = G.size(), S1 = M.min(W * .98, H * .66), T = this.tc = this.tc || document.createElement('canvas'), first = this.ft !== t, n = this.ss(this.alt, .3, .7);
      const K = this.K = M.max(.5, M.min(1.25, M.ceil(S1 / 840 * (ctx.canvas.width / W) * 10) / 10)), I = { width: 860 * K, height: 880 * K }, sz = S1 / 840 / K;
      if (first) {
        this.ft = t; if (T.width !== M.ceil(I.width)) { T.width = M.ceil(I.width); T.height = M.ceil(I.height); }
        const x = T.getContext('2d'), w = this.wg || 0, part = m => { const q = CUTS[m]; x.drawImage(img(m), q.x, q.y, q.w / q.k, q.h / q.k); }, wing = (m, px, py, s) => { x.save(); x.translate(px, py); x.rotate(s * w * .34); x.scale(1 - M.abs(w) * .1 - (w > 0 ? w * .12 : 0), 1); x.translate(-px, -py); part(m); x.restore(); };
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, T.width, T.height); x.setTransform(K, 0, 0, K, -75 * K, -25 * K); wing('fwingL', 454, 399, 1); wing('fwingR', 560, 387, -1); part('fbody');
        const q = this.sky(this.alt + .5 / this.SCREENS), col = q.map((v, j) => v * (1 - n) + [138, 124, 246][j] * n | 0); // she picks up the colour of the sky
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .05 + .15 * this.ss(this.alt, .15, .5); x.fillStyle = `rgb(${col})`; x.fillRect(0, 0, T.width, T.height);
        if (n > 0) { const E = this.ec = this.ec || document.createElement('canvas'), k = .4; if (E.width !== M.ceil(T.width * k)) { E.width = M.ceil(T.width * k); E.height = M.ceil(T.height * k); } const y = E.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, E.width, E.height); const o = 1.5 / sz * k; y.imageSmoothingQuality = 'low'; y.drawImage(T, 0, 0, E.width, E.height); y.globalCompositeOperation = 'copy'; y.drawImage(E, 0, 0); y.globalCompositeOperation = 'source-over'; for (const [X, Y] of [[-o, 0], [o * 2, 0], [-o, -o], [0, o * 2]]) y.drawImage(E, X, Y); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#d9ccff'; y.fillRect(0, 0, E.width, E.height); } // a thin moonlit edge, so her black details show in space
      }
      const cx = W / 2 + (this.fx || 0), cy = H * .47 + this.y + M.sin(t * 1.1) * 7; this.cx = cx; this.cy = cy; this.sz = sz * K;
      if (n > 0) { const r = S1 * .56, g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(170,150,255,${.36 * n})`); g.addColorStop(1, 'rgba(120,110,240,0)'); c.fillStyle = g; c.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
      const put = (im, X, Y, r, al, sm) => { c.save(); c.globalAlpha = al; c.imageSmoothingEnabled = sm; c.imageSmoothingQuality = c === ctx ? 'medium' : 'low'; c.translate(X, Y); c.rotate(r); c.scale(sz, sz); c.drawImage(im, -I.width / 2, -I.height / 2, I.width, I.height); c.restore(); };
      if (this.mode === 'fall') { const P = this.px = this.px || document.createElement('canvas'), d = 32 * K; P.width = M.ceil(I.width / d); P.height = M.ceil(I.height / d); P.getContext('2d').drawImage(T, 0, 0, P.width, P.height); this.tr.forEach((g, j) => put(P, cx + g.x, cy - (this.tr.length - j) * 26, g.r, .1 + j * .05, false)); }
      if (n > 0) put(this.ec, cx, cy, this.rot || 0, n * .8, true);
      put(T, cx, cy, this.rot || 0, 1, true);
    },
    heat(x, y, r, a) { const g = this.g, n = this.nx; if (!this.q) return; for (let j = M.max(0, M.floor((y - r) / g)); j <= M.min(this.ny - 1, (y + r) / g); j++) for (let i = M.max(0, M.floor((x - r) / g)); i <= M.min(n - 1, (x + r) / g); i++) { const d = M.hypot((i + .5) * g - x, (j + .5) * g - y) / r; if (d < 1) { const u = j * n + i; this.q[u] = M.min(1.25, M.max(this.q[u], (1 - d * d) * a * R(.8, 1.15))); } } },
    wave(x, y) { this.w.push({ x, y, r: 0 }); this.w = this.w.slice(-4); },
    scale(d) { return [0, 2, 4, 7, 9][d % 5] + 12 * M.floor(d / 5); },
    down(p) {
      this.id = p.id; this.p = p; this.t0 = 0; this.n = (this.n || 0) + 1; this.wave(p.x, p.y); this.h = this.h || S.hum('ah'); this.h2 = this.h2 || S.hum('glass');
      const b = 54 + this.scale(M.floor(this.alt * 5)); S.crush([b, b + 7, b + 12], 4, .2); [0, 7, 12, 16, 19].forEach((n, i) => S.bell(b + 12 + n, .14, i / 3 - .7, 2.8, i * .07)); this.heat(p.x, p.y, 60, 1.1); if (this.mode === 'fly') S.puff(.2, 900, .6);
    },
    move(p) { if (p.down && p.id === this.id) { const o = this.p, n = M.ceil(near(p, o.x, o.y) / 14); for (let i = 1; i <= n; i++) this.heat(o.x + (p.x - o.x) * i / n, o.y + (p.y - o.y) * i / n, 46, 1.1); this.tv = (this.tv || 0) + near(p, o.x, o.y); if (this.tv > 34) { this.tv = 0; const s = PENT[M.max(0, M.min(12, M.floor((1 - p.sy) * 13)))]; S.crush([66 + s], [2, 3, 5][M.random() * 3 | 0], .15); S.glass(78 + s, .09, pan(p)); S.tick(.26, 1500 + p.sx * 3500, pan(p)); } this.p = p; } },
    up(p) { if (p.id === this.id) this.id = null; },
    draw(t, dt) {
      const { W, H } = G.size(), on = this.id != null, HT = H * this.SCREENS, a0 = this.alt; this.t0 = on ? this.t0 + dt : 0;
      if (this.mode === 'fly') {
        this.va += ((on ? this.CLIMB * (1 + M.min(.6, this.t0 * .06)) : 0) - this.va) * M.min(1, dt * (on ? 1.6 : 2.4)); this.alt += this.va * dt; sp(this, 'y', on ? -H * .045 : 0, 26, 6, dt); this.rot = (this.rot || 0) * (1 - dt * 5); this.fx = (this.fx || 0) + ((on ? (this.p.sx - .5) * W * .12 : 0) - (this.fx || 0)) * M.min(1, dt * 1.5);
        if (this.alt >= 1) { this.alt = 1; this.va = 0; this.mode = 'peak'; this.u = 0; this.wave(W / 2, H * .24); S.thump(.7, 44); [0, 7, 11, 14, 19, 23, 26].forEach((n, i) => S.bell(66 + n, .2, i / 3 - 1, 4, i * .1)); S.crush([54, 61, 66], 3, .3); }
      } else if (this.mode === 'peak') { // a held breath at the very top
        this.u += dt; this.y += (-H * .1 - this.y) * M.min(1, dt * 2); this.rot = M.sin(this.u * 30) * .02 * this.u; if (this.u > 1.5) { this.mode = 'fall'; this.u = 0; this.tr = []; this.wave(this.cx, this.cy); S.puff(.5, 1100, 2.6); S.crush([78, 73, 66, 61], 2, .3); }
      } else { // the long tumble home
        this.u += dt / 4.8; const e = M.min(1, this.u); this.alt = 1 - (e < .75 ? this.ss(e, 0, 1) * .97 / this.ss(.75, 0, 1) * 1 : .97 + .03 * (1 - ((1 - e) / .25) ** 2)); this.rot = TAU * 2 * this.ss(e, 0, .97); this.y = H * .1 * M.sin(e * 7) - H * .1 * (1 - e); this.fx = M.sin(e * 11) * W * .1 * (1 - e);
        this.tr.push({ r: this.rot, x: 0 }); this.tr = this.tr.slice(-6); if (M.random() < .5) this.heat(this.cx + R(-90, 90), this.cy - R(40, 200), 30, 1);
        const s = M.floor(e * 26); if (s !== this.fs) { this.fs = s; S.glass(100 - this.scale(s % 15) - (s > 14 ? 12 : 0), .15, M.sin(s) * .7); S.crush([84 - s], 2, .12); S.tick(.3, 5200 - s * 150, M.sin(s) * .6); }
        if (e >= 1) { this.mode = 'fly'; this.alt = 0; this.va = 0; this.rot = 0; this.vy = 520; this.tr = []; this.wave(this.cx, this.cy); S.thump(.9, 48); S.wood(50, .5); [0, 4, 7, 12, 16].forEach((n, i) => S.bell(66 + n, .2, i / 2 - 1, 3, .1 + i * .08)); }
      }
      this.sp = (this.alt - a0) * HT / dt * .035; const rise = this.va > .004;
      const st = M.floor(this.alt * 160), nt = M.floor(this.alt * 34), rg = M.floor(this.alt * 4); if (this.mode === 'fly' && rise) { if (st !== this.sst) S.tick(.13, 1500 + this.alt * 4200, M.sin(st) * .5); if (nt !== this.snt) { S.bell(66 + this.scale(M.floor(this.alt * 10) + [0, 2, 1, 4, 3][nt % 5]), .15, M.sin(nt * 2) * .6, 3); if (this.alt > .45) S.glass(90 + this.scale(nt % 7), .07, M.cos(nt) * .7); } } this.sst = st; this.snt = nt;
      if (rg !== this.srg && this.srg != null) S.rootTo([54, 57, 59, 61, 61][rg]); this.srg = rg;
      if (this.h) { const m = 54 + this.scale(M.floor(this.alt * 9)); this.h.set(m, on && this.mode === 'fly' ? M.min(.3, .08 + this.t0 * .06) : M.min(.08, this.f * .4), .35); this.h2.set(m + 24, on ? M.min(.08, this.t0 * .03) : 0, .4); }
      const fall = this.mode === 'fall', op = this.fr, pw = this.pw = (this.pw || .3) + ((on ? 1 : this.mode === 'peak' ? .15 : .34) - (this.pw || .3)) * M.min(1, dt * 2.5); this.fr += dt * (2.2 + pw * 7.5);
      const wt = fall ? -1.05 + M.sin(t * 31) * .13 : M.sin(this.fr) * (.2 + pw * .75); this.wg = (this.wg || 0) + (wt - (this.wg || 0)) * M.min(1, dt * (fall ? 9 : 26));
      if (on && !fall && M.floor(op / TAU + .25) !== M.floor(this.fr / TAU + .25)) { S.puff(.11, 520, .2); S.tick(.08, 2600); }
      const g = M.max(9, M.min(17, W / 36)), nx = M.ceil(W / g), ny = M.ceil(H / g);
      if (!this.q || nx !== this.nx || ny !== this.ny) { this.nx = nx; this.ny = ny; this.q = new Float32Array(nx * ny); this.lo = document.createElement('canvas'); this.lo.width = nx; this.lo.height = ny; this.lx = this.lo.getContext('2d', { willReadFrequently: true }); }
      this.g = g; const q = this.q; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); this.paint(ctx, t); this.fairy(ctx, t);
      if (on) this.heat(this.p.x, this.p.y, 44, .95);
      if (rise && M.random() < .55) { const s = this.sz; this.heat(this.cx - 264 * s, this.cy + 239 * s, 17, .7); this.heat(this.cx + 296 * s, this.cy + 114 * s, 17, .7); }
      this.w = this.w.filter(w => { w.r += dt * 430; const pw = 1 - w.r / (M.hypot(W, H) * .75); if (pw <= 0) return false; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = M.abs(M.hypot((i + .5) * g - w.x, (j + .5) * g - w.y) - w.r); if (d < g * 2.6) { const u = j * nx + i; q[u] = M.max(q[u], (1 - d / (g * 2.6)) * (.35 + pw * .75)); } } return true; });
      this.st += dt; if (this.st > .06) { this.st = 0; let s = 0; const o = q.slice(), dn = rise ? -1 : 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = j * nx + i, J = j + dn, b = J >= 0 && J < ny ? o[J * nx + (M.random() < .3 && i ? i - 1 : i)] : 0; q[u] = M.max(o[u] * (rise ? .8 : .88) - .012, b * R(.4, rise ? .9 : .93) - .06, 0); s += q[u]; } this.f = s / q.length; const n = M.min(5, this.f * 26 * M.random() * 2); for (let k = 0; k < n - .3; k++) S.tick(R(.05, .17), R(2200, 7600), R(-.9, .9), R(0, .05)); if (this.f > .02 && M.random() < this.f * 1.3) S.glass(78 + PENT[M.random() * 12 | 0], .06, R(-.8, .8)); }
      if (this.f > .0008 || this.w.length || on) {
        this.lx.setTransform(1 / g, 0, 0, 1 / g, 0, 0); this.lx.globalAlpha = 1; this.paint(this.lx, t, 1); this.fairy(this.lx, t); let D8 = null; try { D8 = this.lx.getImageData(0, 0, nx, ny).data; } catch (e) {}
        if (D8) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const h = q[j * nx + i]; if (h < .05) continue;
          const big = h > .82, u = ((big ? j & ~1 : j) * nx + (big ? i & ~1 : i)) * 4, hs = (M.imul(i + 11, 73856093) ^ M.imul(j + 7, 19349663)) >>> 4, z = (hs + (t * 5 | 0)) % 23, P = this.PEARL[((hs >> 5) + (t * 2.2 | 0)) % 5], X = i * g, Y = j * g;
          if (h > .46) { const m = z < 3 ? .6 : .16, c = a => D8[u + a] * (1 - m) + P[a] * m | 0; ctx.fillStyle = `rgb(${c(0)},${c(1)},${c(2)})`; ctx.fillRect(X, Y, g + .6, g + .6); if (z === 5) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(X + g * .3, Y + g * .3, g * .4, g * .4); } }
          else if (hs % 5 < 3) { const s = g * (.35 + h * 1.5) * (.55 + z / 23), cx = X + g / 2, cy = Y + g / 2 - (1 - h) * g * .7 + M.sin(t * 3 + i) * 2, w = s * .2; ctx.fillStyle = `rgba(${P[0]},${P[1]},${P[2]},${M.min(1, h * 2.6)})`; ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + w, cy - w); ctx.lineTo(cx + s, cy); ctx.lineTo(cx + w, cy + w); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - w, cy + w); ctx.lineTo(cx - s, cy); ctx.lineTo(cx - w, cy - w); ctx.fill(); }
        }
      }
      ctx.restore();
    } },

  { // Kyle: runs amok and mutters. Nobody controls Kyle. Press anywhere and he is announced
    name: 'Kyle', peek: [['kyHead'], 408, 926, 92],
    bg: ['#ffffff', '#ffffff'], kyle: 1, root: 45, clean: 1, full: 1, box: [0, 0, 1, 1], x: null, y: 0, vx: 0, vy: 0, ph: 0, sp: 0, f: 1, fl: 1, mode: 'run', mt: 1, ng: 1, gr: 0, hop: 0, vh: 0, sn: 0, dust: [], T: 9, n: 0, shk: 0,
    deal() { // shuffle through every take; never the same recording twice in a row
      const N = (window.KYLE || []).length; if (!N) return 0; if (!this.bag || !this.bag.length) this.bag = Array.from({ length: N }, (_, i) => i).sort(() => M.random() - .5);
      let j = this.bag.findIndex(q => q >> 1 !== this.lastv >> 1); if (j < 0) { this.bag = this.bag.concat(Array.from({ length: N }, (_, i) => i).filter(i => !this.bag.includes(i)).sort(() => M.random() - .5)); j = this.bag.findIndex(q => q >> 1 !== this.lastv >> 1); }
      return this.lastv = this.bag.splice(M.max(0, j), 1)[0];
    }, lastv: -9, hold: 1.5,
    down(p) { if (G.kyleOut()) return false; /* nobody home */ this.hold = M.max(1.5, (S.kyle(this.deal()) || 0) + .15); this.T = 0; this.at = [p.x, p.y]; this.zz = R(.84, 1.16); this.tilt = R(-.3, .26); /* slammed down right where you tapped, never quite the same */ this.hit = 0; this.dir = this.n++ % 2 ? -1 : 1; },
    pick(W, H, k) { // what now, Kyle?
      const r = M.random(), top = 470 * k, bot = H - 100;
      this.mode = r < .5 ? 'run' : r < .72 ? 'sprint' : r < .84 ? 'plot' : r < .93 ? 'spin' : 'leave';
      if (this.mode === 'leave') { this.side = M.random() < .5 ? -1 : 1; this.tx = this.side < 0 ? -260 * k : W + 260 * k; this.ty = R(top, bot); this.mt = 6; this.goal = 620; return; }
      this.tx = R(.1, .9) * W; this.ty = R(top, bot); if (this.mode === 'sprint') { this.tx = this.x > W / 2 ? W * R(.05, .2) : W * R(.8, .95); }
      this.mt = { run: R(.5, 1.5), sprint: R(.5, 1), plot: R(.6, 1.2), spin: R(.5, .9) }[this.mode]; this.goal = { run: R(170, 330), sprint: R(480, 640), plot: 0, spin: 140 }[this.mode];
      if (this.mode === 'plot') this.ng = .1; if (M.random() < .3) this.vh = R(420, 640);
    },
    draw(t, dt) {
      const { W, H } = G.size(), k = M.min(W * .5, H * .34, 330) / 490, u = k * 1.9; if (this.x == null) { this.x = W * .5; this.y = H * .62; this.pick(W, H, k); }
      if (G.kyleOut()) { this.T = 99; this.shk = 0; return; } // he has escaped: an empty page
      this.mt -= dt; const dx = this.tx - this.x, dy = this.ty - this.y, d = M.hypot(dx, dy) + 1;
      if (this.mode === 'leave' && d < 40) { this.x = -this.x + W; this.ty = this.y = R(470 * k, H - 100); this.vx = -this.side * -400 * u; this.mode = 'run'; this.tx = W * R(.3, .7); this.goal = 420; this.mt = 1.4; this.ng = .15; this.kind = 1; }
      else if (this.mt < 0 || (d < 26 && this.mode !== 'plot')) this.pick(W, H, k);
      const go = this.goal * u, wob = M.sin(t * 7.3) * .5 + M.sin(t * 3.1 + 2) * .5, a = M.atan2(dy, dx) + (this.mode === 'leave' ? 0 : wob), g = M.min(1, dt * 6);
      this.vx += (M.cos(a) * go - this.vx) * g; this.vy += (M.sin(a) * go * .75 - this.vy) * g; this.x += this.vx * dt; this.y += this.vy * dt;
      this.y = M.max(440 * k, M.min(H - 92, this.y)); if (this.mode !== 'leave' && this.mode !== 'run') this.x = M.max(W * .04, M.min(W * .96, this.x));
      const v = M.hypot(this.vx, this.vy) / u; this.sp += (v - this.sp) * g; const s0 = M.sin(this.ph); this.ph += dt * (3 + M.min(24, this.sp * .055)) * (this.mode === 'plot' ? .55 : 1); const s = M.sin(this.ph), run = M.min(1, this.sp / 200), on = this.x > -40 && this.x < W + 40, P = M.max(-.8, M.min(.8, this.x / W * 1.6 - .8));
      if (this.hop > 0 || this.vh > 0) { this.hop += this.vh * dt; this.vh -= 2100 * dt; if (this.hop <= 0) { this.hop = 0; this.vh = 0; if (on) S.wood(40, .22, P); } }
      else if (on && run > .3 && s0 * s < 0) { S.tick(.1 + run * .07, s > 0 ? 1500 : 1150, P); S.wood(s > 0 ? 55 : 51, .07, P); this.dust.push({ x: this.x + (s > 0 ? 1 : -1) * 90 * k, y: this.y, a: 1, r: R(-.5, .5), s: -M.sign(this.vx) }); }
      if (M.abs(this.vx) > 50 * u) this.f = this.vx > 0 ? 1 : -1; this.fl += (this.f - this.fl) * M.min(1, dt * 14);
      this.sn = this.mode === 'spin' ? this.sn + dt * 13 : 0; this.gr = M.max(0, this.gr - dt);
      if (this.T < this.hold) this.ng = M.max(this.ng, R(.3, .7)); // even Kyle hushes while he is announced
      this.ng -= dt; if (this.ng < 0) { const q = this.kind != null ? this.kind : M.random() < .45 ? 0 : M.random() * 4 | 0; this.kind = null; if (on) S.grumble(q, .3, P); this.gr = .7; this.ng = R(1.1, 2.6); }
      ctx.save(); this.shk = M.max(0, this.shk - dt * 3.2); if (!G.still) ctx.translate(R(-1, 1) * this.shk * 13, R(-1, 1) * this.shk * 13);
      ctx.lineCap = 'round'; this.dust = this.dust.filter(q => { q.a -= dt * 2.6; if (q.a <= 0) return false; ctx.globalAlpha = q.a * .5; ctx.strokeStyle = '#444'; ctx.lineWidth = 5 * k; for (let i = 0; i < 3; i++) { const l = (24 + i * 9) * k, X = q.x + q.s * (1 - q.a) * 80 * k, Y = q.y - (6 + i * 15) * k; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + q.s * l, Y - (i * 7 + q.r * 12) * k); ctx.stroke(); } return true; }); ctx.globalAlpha = 1;
      const z = k * (.8 + .35 * this.y / H), plot = this.mode === 'plot', roll = s * (.07 + .17 * run) + (plot ? .06 * M.sin(t * 31) : 0), arm = M.sin(this.ph * 1.55), fz = M.cos(this.sn) * (M.abs(this.fl) < .12 ? .12 * (this.f) : this.fl), sq = this.hop > 0 ? 1.06 : 1 - .05 * M.abs(s) * run;
      ctx.translate(this.x, this.y - this.hop * k - M.abs(M.cos(this.ph)) * 26 * z * run); ctx.scale(z * fz, z * sq); ctx.rotate(roll + M.min(.25, this.sp / 2600)); ctx.translate(-392, -1330);
      const part = (n, x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.translate(-x, -y); D(n, { sh: 0 }); ctx.restore(); }, air = this.hop > 0 ? .45 : 0;
      part('kyLegL', 293, 1036, s * .5 * run + air); part('kyLegR', 500, 1078, -s * .5 * run - air);
      part('kyArmL', 312, 1028, plot ? -.35 + .12 * M.sin(t * 23) : arm * .42 * (.35 + run)); part('kyArmR', 504, 1076, plot ? .3 - .12 * M.sin(t * 23) : M.cos(this.ph * 1.35 + 1) * .4 * (.35 + run));
      D('kyBody', { sh: 0 }); part('kyHead', 392, 990, -roll * .7 + M.sin(t * 5.3) * .05 + (this.gr > 0 ? M.sin(t * 38) * .06 : 0)); ctx.restore();
      this.T += dt; const T = this.T; if (T > this.hold) return; // KYLE!
      const IN = .12, K = M.min(W * .62 / 384, H * .36 / 247) * this.zz, hw = (192 * M.cos(this.tilt) + 124 * M.abs(M.sin(this.tilt))) * K + 10, hh = (124 * M.cos(this.tilt) + 192 * M.abs(M.sin(this.tilt))) * K + 10, NX = M.max(hw, M.min(W - hw, this.at[0])), NY = M.max(hh, M.min(H - 84 - hh, this.at[1])), i = M.min(1, T / IN), e = i * i, b = T - IN; if (b > 0 && !this.hit) { this.hit = 1; this.shk = 1; }
      this.lv = b > .25 && !G.still ? (this.lv || 0) + (S.shout() * 1.6 - (this.lv || 0)) * .5 : 0; // the name jumps along with the voice
      const out = M.max(0, (T - this.hold + .24) / .24), sc = b < 0 ? 3.4 - 2.4 * e : (1 + .22 * M.exp(-b * 11) * M.cos(b * 42)) * (1 - out * out);
      ctx.save(); ctx.translate(NX + (1 - e) * W * .7 * this.dir + (b > 0 ? R(-1, 1) * this.shk * 7 : 0), NY + (1 - e) * -H * .15);
      if (b > 0 && b < .26) { const q = b / .26; ctx.strokeStyle = '#c21a12'; ctx.globalAlpha = 1 - q; ctx.lineWidth = 7 * K / 2; for (let j = 0; j < 14; j++) { const A = j / 14 * TAU + .2, r0 = (170 + 90 * q + j % 3 * 14) * K, r1 = r0 + 46 * K * (1 - q); ctx.beginPath(); ctx.moveTo(M.cos(A) * r0, M.sin(A) * r0 * .72); ctx.lineTo(M.cos(A) * r1, M.sin(A) * r1 * .72); ctx.stroke(); } }
      ctx.globalAlpha = M.min(1, i * 1.4) * (1 - out); ctx.rotate(this.tilt + (1 - e) * .7 * this.dir + (b > 0 ? .06 * this.dir * M.exp(-b * 9) * M.sin(b * 50) + this.lv * M.sin(T * 61) * .07 : 0)); ctx.scale(K * sc * (1 + this.lv * .22), K * sc * (1 + this.lv * .22)); ctx.translate(-826, -1065); D('kyName', { sh: 0 }); ctx.restore();
    } },
  { // pink ovals: singing glasses, small ones sing higher
    name: 'Pink ovals', peek: [['oval2', 'oval3', 'oval4'], 762, 1722, 150],
    bg: ['#fff3ea', '#ffd0c0'], root: 60, box: [600, 1640, 640, 760],
    IN: ["M396.5 1317.5L391.5 1317.5L389.5 1318.5L385.5 1322.5L383.5 1323.0L382.0 1325.5L378.0 1329.0L378.0 1330.0L375.5 1332.5L375.5 1334.0L374.0 1335.5L374.0 1336.5L372.0 1339.5L367.0 1353.0L365.0 1354.5L362.5 1364.0L363.0 1369.0L361.0 1370.5L361.0 1374.5L360.0 1377.0L360.0 1380.5L359.0 1381.5L358.0 1393.0L356.0 1396.5L356.0 1399.0L354.5 1400.5L354.5 1403.5L352.5 1405.0L352.5 1408.0L353.5 1410.0L353.0 1410.5L353.0 1413.5L354.0 1418.5L351.0 1420.0L351.0 1428.0L351.5 1428.5L351.0 1437.5L351.5 1439.0L350.0 1441.0L349.5 1443.5L350.0 1450.0L352.0 1451.5L352.0 1455.0L350.0 1458.5L350.5 1466.5L351.5 1468.5L351.0 1470.0L351.0 1482.5L350.5 1483.0L350.5 1486.0L351.0 1486.5L350.5 1496.0L352.0 1498.0L351.5 1502.5L352.5 1504.5L353.0 1512.0L354.0 1515.0L353.5 1520.0L355.0 1522.0L354.0 1523.5L354.0 1527.0L355.0 1528.0L355.0 1530.5L356.0 1532.5L356.0 1537.5L357.0 1539.0L357.0 1543.5L358.0 1544.5L357.5 1552.0L359.0 1553.5L359.0 1555.5L361.5 1558.0L362.0 1566.0L363.0 1567.0L363.5 1573.0L364.5 1574.5L364.5 1578.0L366.0 1579.5L366.0 1581.0L369.5 1585.0L371.0 1585.5L372.5 1587.0L373.0 1588.5L375.5 1591.0L378.0 1591.5L379.5 1592.5L386.0 1592.5L388.0 1591.0L391.5 1591.5L396.5 1588.5L399.0 1588.0L403.5 1583.5L405.0 1580.5L405.0 1579.0L407.5 1577.5L407.5 1571.0L410.5 1566.0L410.5 1564.0L412.0 1562.0L413.0 1554.0L414.5 1551.5L415.0 1549.0L416.5 1547.5L416.5 1544.5L417.5 1542.0L417.0 1534.0L418.0 1530.5L418.0 1527.0L420.0 1522.5L420.5 1517.5L423.0 1516.5L424.0 1514.5L424.0 1511.0L423.5 1510.5L424.5 1509.5L424.5 1506.0L423.5 1505.0L423.5 1496.5L424.0 1496.0L423.5 1488.5L424.0 1488.0L424.0 1483.0L425.0 1480.0L425.5 1471.0L426.5 1469.5L426.0 1460.5L426.5 1460.0L426.5 1456.0L427.5 1451.5L427.5 1442.5L428.5 1440.5L428.5 1437.0L429.0 1436.5L429.0 1433.0L428.5 1432.5L429.0 1424.5L430.5 1418.5L430.5 1414.0L431.5 1412.0L431.5 1405.0L431.0 1404.0L432.0 1402.0L431.5 1395.0L432.0 1394.5L432.5 1378.5L433.0 1378.0L433.0 1372.0L432.5 1371.5L433.0 1370.0L433.0 1357.0L432.5 1356.5L432.5 1354.0L431.5 1352.5L430.5 1346.0L429.5 1344.5L429.5 1342.0L420.0 1332.5L420.5 1331.0L422.0 1329.5L422.0 1326.5L420.0 1324.0L417.0 1323.5L415.0 1322.0L412.0 1322.5L408.5 1319.0L405.5 1319.5L404.0 1318.5L400.0 1318.5Z", "M585.1 1462.3L582.8 1462.3L581.5 1463.2L576.5 1463.2L574.2 1461.4L572.4 1461.4L567.8 1465.5L566.5 1465.0L563.3 1465.5L562.4 1466.8L562.4 1469.5L561.9 1470.0L559.6 1470.5L556.9 1472.7L553.7 1472.3L551.5 1474.1L551.0 1478.6L548.7 1480.9L547.4 1480.9L546.0 1481.8L546.0 1484.5L542.4 1486.8L542.4 1488.2L541.5 1489.1L541.0 1490.9L539.6 1492.3L539.6 1493.2L536.9 1495.0L536.9 1497.7L538.3 1498.6L538.3 1499.5L535.1 1503.6L533.7 1503.6L532.4 1504.5L531.0 1510.5L528.7 1512.3L528.7 1513.6L527.4 1515.5L527.4 1520.0L526.0 1521.8L526.0 1525.5L525.1 1527.7L523.3 1530.0L521.9 1536.4L520.1 1539.1L519.6 1541.4L518.3 1543.6L517.8 1550.5L516.9 1551.8L517.4 1556.4L516.5 1557.7L516.5 1561.4L516.0 1561.8L516.0 1565.0L516.9 1565.9L517.4 1570.0L516.0 1574.5L516.0 1583.6L514.6 1586.4L514.6 1590.9L514.2 1591.4L514.2 1594.1L514.6 1594.5L513.3 1595.9L513.3 1598.6L514.2 1600.5L514.2 1607.3L514.6 1607.7L514.6 1611.8L515.1 1612.3L515.5 1632.7L516.9 1635.9L516.9 1638.6L517.8 1641.4L517.8 1643.6L518.7 1645.0L519.2 1649.5L525.5 1656.4L528.3 1656.8L530.1 1659.1L532.8 1660.5L537.4 1660.9L542.4 1657.7L544.2 1659.1L546.5 1659.1L548.3 1657.7L549.6 1655.0L551.5 1653.2L560.1 1647.3L561.0 1641.4L563.3 1639.5L563.3 1637.3L564.2 1634.1L566.9 1631.4L568.7 1627.7L569.2 1623.6L571.5 1618.6L572.4 1614.1L577.8 1604.5L578.3 1599.1L581.5 1595.9L581.5 1594.5L582.4 1593.2L582.4 1590.5L583.7 1588.6L584.2 1580.9L585.1 1577.3L586.9 1575.9L587.4 1573.2L589.6 1569.1L592.8 1567.3L593.3 1563.2L595.5 1561.4L595.5 1559.1L597.4 1556.8L598.3 1553.6L599.2 1552.7L600.5 1549.1L600.5 1545.9L602.4 1539.5L603.3 1538.6L605.1 1534.1L605.1 1530.9L606.0 1529.1L607.4 1528.2L607.4 1517.3L609.2 1514.1L609.2 1509.1L608.7 1508.6L609.2 1508.2L609.2 1504.5L608.7 1504.1L609.2 1503.6L609.2 1500.0L607.8 1498.6L608.7 1497.7L608.7 1494.1L606.9 1492.7L605.5 1492.7L603.3 1490.0L603.3 1481.8L601.0 1480.0L601.0 1476.4L596.9 1472.3L594.6 1471.4L591.9 1468.2Z", "M755.7 1595.2L751.1 1594.8L748.6 1593.6L742.3 1593.6L741.9 1593.2L739.4 1593.2L739.0 1593.6L736.9 1592.3L734.0 1592.8L733.6 1594.0L731.5 1595.2L726.5 1594.8L726.1 1594.4L723.2 1594.8L720.2 1598.2L716.5 1598.6L715.2 1600.2L709.8 1604.0L706.9 1606.9L706.5 1608.2L703.2 1611.9L702.8 1614.0L701.1 1615.7L699.0 1616.1L698.2 1618.2L696.1 1620.2L695.2 1623.2L693.6 1624.8L690.7 1626.1L690.2 1627.3L685.2 1631.9L684.4 1634.0L681.1 1637.8L678.6 1638.6L677.3 1642.3L670.2 1652.3L666.5 1661.1L664.0 1664.8L663.6 1667.3L661.9 1670.7L661.5 1676.1L659.8 1679.8L659.8 1684.4L659.0 1686.9L659.0 1689.4L658.2 1692.3L658.2 1696.5L657.3 1699.0L657.3 1703.6L657.8 1704.0L657.8 1706.5L657.3 1706.9L657.3 1709.8L657.8 1710.2L657.3 1721.1L658.6 1724.8L660.7 1726.5L660.7 1728.2L663.2 1731.9L665.7 1732.3L667.8 1734.4L670.7 1734.8L672.3 1734.0L675.2 1734.4L676.5 1734.0L677.3 1731.9L679.0 1730.2L683.2 1728.6L687.8 1724.4L689.4 1724.0L691.1 1722.3L691.9 1720.2L693.6 1718.6L696.1 1717.3L697.3 1715.7L699.0 1711.5L705.7 1704.4L707.3 1704.0L707.8 1702.8L709.8 1701.1L713.6 1700.2L714.4 1698.2L720.7 1692.8L721.1 1693.2L724.0 1692.8L724.8 1690.2L726.1 1689.0L728.2 1688.2L730.7 1685.7L733.2 1685.2L734.0 1684.4L734.8 1681.9L738.2 1681.5L739.4 1679.0L743.6 1676.1L747.3 1671.5L749.0 1671.1L749.8 1669.0L752.3 1666.5L752.8 1665.2L755.7 1664.0L757.3 1659.8L759.0 1658.2L761.9 1653.6L764.8 1650.7L765.2 1647.8L766.9 1643.2L766.9 1637.3L768.2 1635.2L768.2 1628.2L768.6 1627.8L768.6 1624.8L769.4 1622.8L769.0 1615.2L768.2 1614.0L768.2 1612.3L765.2 1607.3L764.8 1604.4L762.8 1603.6L761.1 1603.6L760.2 1602.8L759.0 1598.2L757.8 1597.8Z", "M843.0 1759.7L839.0 1754.7L833.7 1752.3L824.7 1752.7L820.3 1754.7L817.0 1755.7L814.7 1758.3L813.0 1759.0L812.0 1760.0L809.3 1760.7L806.0 1764.0L804.7 1764.3L802.0 1766.3L800.7 1766.3L798.3 1767.3L794.0 1771.0L790.7 1772.0L788.7 1774.3L785.3 1775.3L782.0 1779.3L781.3 1779.3L776.7 1784.0L776.7 1784.7L775.3 1785.3L773.7 1787.0L771.0 1791.3L770.3 1793.7L770.3 1797.0L771.3 1800.0L773.7 1802.7L780.0 1805.7L783.7 1806.3L786.3 1807.3L789.0 1807.3L789.3 1807.0L794.7 1807.3L795.0 1807.0L800.0 1807.0L802.0 1806.3L813.3 1806.0L814.3 1805.7L816.0 1804.0L820.0 1804.0L822.0 1803.3L824.7 1801.0L829.3 1799.3L832.0 1797.7L833.7 1795.7L835.0 1795.0L836.7 1793.3L837.3 1793.3L842.0 1789.0L844.0 1786.3L845.7 1782.7L845.7 1779.3L846.7 1776.7L846.7 1770.0L845.0 1764.0L843.7 1762.3Z", "M820.8 1890.8L821.0 1891.5L822.2 1892.8L824.2 1893.8L826.0 1893.5L829.8 1895.0L832.2 1894.8L833.5 1895.5L836.8 1895.2L839.0 1896.0L841.5 1896.0L842.5 1896.5L845.2 1896.5L847.8 1895.8L849.0 1894.8L850.0 1894.8L851.5 1894.0L855.8 1889.2L856.0 1886.8L855.8 1886.0L852.8 1883.2L852.2 1883.2L851.0 1882.2L848.8 1881.5L845.2 1880.8L842.0 1881.0L840.5 1880.2L837.0 1880.2L835.2 1880.8L831.8 1880.5L831.5 1880.8L829.0 1881.0L826.8 1882.5L825.8 1882.2L823.5 1882.5L822.0 1884.2L821.8 1887.0L820.8 1888.0Z", ""].map(d => d && new Path2D(d)), // the true inside of each drawn oval
    O: [['oval0', 396, 1452, 41, 138, 0], ['oval1', 562, 1560, 42, 100, .2], ['oval2', 715, 1650, 40, 78, .55], ['oval3', 810, 1768, 38, 24, -.35], ['oval4', 835, 1874, 17, 9, 0], ['oval5', 818, 1956, 9, 6, 0]].map((o, i) => ({ n: o[0], x: o[1], y: o[2], rx: o[3], ry: o[4], a: o[5], m: [60, 67, 72, 76, 79, 84][i], z: 1, g: 0, q: 1, line: '#c41e5c', fill: null })), crayon: tin(CRAYONS), pencil: tin(PENCILS),
    pick(p) { return this.O.reduce((b, o) => { const d = near(p, o.x, o.y) / (o.ry + 45); return d < b[1] ? [o, d] : b; }, [null, 1.15])[0]; },
    hitO(o, p) { // a new crayon for the outline, a new pencil for the inside, and they stay
      const L = this.crayon(this.O.map(q => q.line)), F = this.pencil(this.O.map(q => q.fill)); o.line0 = o.line; o.fill0 = o.fill; o.line = L; o.fill = F; o.q = 0;
      o.hold = p.id; o.vz = 1.6; o.h = o.h || S.hum('glass'); S.bell(o.m + 12, .2, pan(p), 2.4); S.tick(.2, 2400 + o.m * 12, pan(p)); ring(o.x, o.y, o.ry, o.line); },
    down(p) { const o = this.pick(p); if (!o) return false; this.hitO(o, p); },
    move(p) { if (!p.down) return; const o = this.pick(p); this.O.forEach(q => { if (q !== o && q.hold === p.id) q.hold = null; }); if (o && o.hold !== p.id) this.hitO(o, p); },
    up(p) { this.O.forEach(o => { if (o.hold === p.id) o.hold = null; }); },
    draw(t, dt) {
      this.O.forEach((o, i) => {
        const on = o.hold != null; sp(o, 'z', on ? 1.13 : 1, 130, 6, dt); o.g += ((on ? 1 : 0) - o.g) * dt * (on ? 6 : 1.1);
        if (o.h) o.h.set(o.m + M.sin(t * 5) * .08, on ? .34 : 0, on ? .15 : .6);
        ctx.save(); ctx.translate(0, M.sin(t * .9 + i) * 5); about(o.x, o.y, () => ctx.scale(o.z, o.z));
        o.q = M.min(1, o.q + dt * 3.2); const e = 1 - (1 - o.q) ** 3, blob = (c, k, al) => { ctx.globalAlpha = al; ctx.fillStyle = c; if (!this.IN[i]) return; ctx.save(); about(o.x, o.y, () => ctx.scale(k, k)); ctx.fill(this.IN[i]); ctx.restore(); };
        ctx.save(); const al = .82 + .18 * o.g; blob(o.fill0 || '#fffaf5', 1, o.fill0 ? al : .55); if (o.fill) blob(o.fill, e, M.min(1, al + (1 - e))); ctx.restore();
        const line = (c, a) => { ctx.globalAlpha = a; D(o.n, { sh: 0, tint: c === '#c41e5c' ? null : tint(o.n, c, 'source-in') }); }; if (e < 1 && o.line0) line(o.line0, 1 - e); line(o.line, o.line0 ? e : 1); ctx.globalAlpha = 1; ctx.restore();
      });
    } },

  { // ink web: every tap makes it chunkier and crunchier
    name: 'Ink web', peek: [['web'], 552, 568, 156],
    bg: ['#7be0cd', '#2fa796'], root: 52, box: [553, 600, 930, 980], L: 0, gl: 0,
    P: [1, 7, 13, 24, 42, 70], c: document.createElement('canvas'),
    down(p) { if (p.x < 100 || p.x > 1005 || p.y < 100 || p.y > 1050) { this.sx = null; return false; } this.L = (this.L + 1) % 6; this.gl = 1; const s = [99, 9, 5, 3, 2, 1][this.L]; S.crush([52, 59, 64, 68].map(m => m + this.L * 2 - (this.L ? 0 : 0)), s, .3); for (let i = 0; i < 6; i++) S.tick(.2, 900 + i * 500, R(-.6, .6), i * .028); this.lx = p.x; this.ly = p.y; this.sx = p.x; this.sy = p.y; this.go = 0; this.way = 0; },
    move(p) { this.strum(p); if (p.down && this.lx && near(p, this.lx, this.ly) > 26) { this.lx = p.x; this.ly = p.y; this.gl = M.max(this.gl, .45); S.tick(.22, 1200 + (1000 - p.y) * 3, pan(p)); if (M.random() < .25) { const n = M.random() * 6 | 0; S.crush([64 + PENT[n]], [99, 9, 5, 3, 2, 1][this.L], .18);
      if (this.L > 2) { const q = n - [3, 7, 11][this.L - 3], o = M.floor(q / 5); S.grit(64 + o * 12 + PENT[q - o * 5], [3, 2, 1][this.L - 3], this.GRIT[this.L - 3], pan(p)); } } } }, // the three chunkiest steps swallow that note, so they get one of their own: lower and lower
    GRIT: [.13, .14, .11],
    // sliding strums the chord that a tap plays, on six strings: right or down goes up the strings, left or up comes back
    CHORD: [52, 59, 64, 68, 71, 76], GAIN: [.3, .3, .3, .3, .3, .3],
    strum(p) {
      if (!p.down || this.sx == null) return; const dx = p.x - this.sx, dy = p.y - this.sy, d = M.hypot(dx, dy), n = M.min(6, d / 95 | 0); if (!n) return;
      const way = (M.abs(dx) > M.abs(dy) ? dx : dy) > 0 ? 1 : -1; if (!this.way) this.go = way > 0 ? -1 : 6; else if (way !== this.way) this.go -= way; this.way = way; this.sx = p.x; this.sy = p.y; // turning round plays the last string again, as a hand does
      for (let i = 0; i < n; i++) { const q = this.go = ((this.go + way) % 6 + 6) % 6; S.strum(q, this.CHORD[q] + this.L * 2, [99, 9, 5, 3, 2, 1][this.L], this.GAIN[this.L], pan(p), i * .022); }
    },
    draw(t, dt) {
      this.gl = M.max(0, this.gl - dt * 1.5); const m = CUTS.web, I = img('web'), px = this.P[this.L];
      if (px === 1 && !this.gl) return D('web');
      const w = M.ceil(m.w / px), h = M.ceil(m.h / px), c = this.c, x = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.drawImage(I, 0, 0, w, h);
      ctx.imageSmoothingEnabled = px === 1;
      const rows = 24, rh = h / rows, col = ['#ff4f9a', '#ffe45c', null];
      for (let i = 0; i < rows; i++) {
        const j = this.gl && M.sin(i * 12.9 + M.floor(t * 18) * 7.7) > .35 ? R(-1, 1) * 70 * this.gl : 0, Y = M.floor(i * rh), H = M.floor((i + 1) * rh) - Y; if (H < 1) continue;
        ctx.drawImage(c, 0, Y, w, H, m.x + j, m.y + Y * px, w * px, H * px + .8);
        if (M.abs(j) > 14) { ctx.fillStyle = INKS[(i + this.L) % 8]; ctx.globalAlpha = .75; ctx.fillRect(m.x + (j > 0 ? 0 : m.w - 110), m.y + Y * px, 110, H * px * .5); ctx.globalAlpha = 1; }
      }
      ctx.imageSmoothingEnabled = true;
    } },

  { // wizard: stands at the very bottom of the dark. Press, and he raises his arm and throws lightning at your finger
    name: 'Wizard', peek: [['bolt0', 'boltf0'], 1985, 2085, 235],
    bg: ['#000', '#000'], root: 45, clean: 1, own: 1, full: 1, box: [0, 0, 1, 1], u: 0, on: 0, z: 0, zt: 0, fr: 0, ft: 0, bits: [], end: 0, kick: 0,
    HAND: [1466, 2896], BURST: [[1990, 2088], [1955, 2112]], FRAMES: [[0, 0], [1, 0], [1, 1]], // [drawing, mirrored]
    fit() { const { W, H } = G.size(), k = M.min(W * .95 / 1077, H * .82 / 1391), ox = W / 2 - 1644 * k; return { W, H, k, ox, oy: H + 1.5 - 3300 * k, hx: ox + this.HAND[0] * k, hy: H + 1.5 - (3300 - this.HAND[1]) * k }; }, // his cut edge sits on the edge of the screen
    aim(p) { const f = this.fit(); let dx = p.x - f.hx, dy = p.y - f.hy; const d = M.max(330 * f.k, M.hypot(dx, dy)); let a = M.atan2(dy, dx); if (a > .12) a = a > M.PI / 2 + .2 ? -M.PI + .06 : .12; return [M.cos(a) * d, M.sin(a) * d]; }, // never down through himself
    down(p) { this.id = p.id; this.on = 1; this.min = .5; this.to = this.aim(p); if (this.z <= 0) this.at = this.to.slice(); S.puff(.2, 700, .3, -.3); this.h = this.h || S.volt(); },
    move(p) { if (p.down && p.id === this.id) this.to = this.aim(p); },
    up(p) { if (p.id === this.id) { this.id = null; this.on = 0; } },
    bit(x, y, v, n) { for (let i = 0; i < n && this.bits.length < 70; i++) { const a = R(0, TAU), q = v * R(.25, 1); this.bits.push({ x, y, vx: M.cos(a) * q, vy: M.sin(a) * q - v * .25, r: R(5, 15), w: R(0, 6), vw: R(-9, 9), a: 1, k: M.random() * 3 | 0, f: R(.8, 1.7) }); } },
    draw(t, dt) {
      const { W, H, k, ox, oy, hx, hy } = this.fit(), was = M.round(this.u), pan1 = x => M.max(-.8, M.min(.8, x / W * 1.6 - .8)); ctx.fillStyle = '#000'; ctx.fillRect(-20, -20, W + 40, H + 40);
      const want = this.on || this.min > 0; this.u = want ? M.min(3, this.u + dt * 15) : this.z > 0 || this.end > 0 ? this.u : M.max(0, this.u - dt * 10);
      const ps = M.round(this.u); if (ps !== was) { S.tick(.22, 1200 + ps * 700, -.3); if (ps > was) S.glass(66 + ps * 5, .07, -.3); else S.wood(50 + ps * 3, .1, -.3); }
      if (want && this.u >= 3) { // zapping
        if (this.z <= 0) { this.z = .001; this.zt = 0; this.kick = 1; this.ft = 0; S.strike(.5, pan1(hx + this.at[0])); }
        this.zt += dt; this.z = M.min(1, this.z + dt * 11); this.min -= dt; const g = 1 - M.exp(-dt * 16); this.at[0] += (this.to[0] - this.at[0]) * g; this.at[1] += (this.to[1] - this.at[1]) * g;
      } else if (this.z > 0) { this.z = 0; this.end = 1; if (this.h) this.h.set(0); const x = hx + this.at[0], y = hy + this.at[1]; this.bit(x, y, 420, 22); S.fizzle(.45, pan1(x)); [0, 4, 7, 12, 14].forEach((n, i) => S.bell(81 - n, .1, pan1(x), 2.6, .05 + i * .09)); }
      this.end = M.max(0, this.end - dt * 8); this.kick = M.max(0, this.kick - dt * 6);
      const live = this.z > 0, len = M.hypot(...this.at || [1, 1]), dir = this.at ? M.atan2(this.at[1], this.at[0]) : 0, X = hx + (this.at ? this.at[0] : 0), Y = hy + (this.at ? this.at[1] : 0);
      if (live) {
        this.ft -= dt; if (this.ft <= 0) { // next frame of the flicker, never the same twice
          this.ft = G.still ? .2 : R(.055, .095); this.fr = (this.fr + 1 + (M.random() * (this.FRAMES.length - 1) | 0)) % this.FRAMES.length; this.jit = R(-.045, .045); this.jl = R(.94, 1.07); const q = 1 - Y / H;
          if (this.h) this.h.set(.34 * R(.7, 1.1), q); if (M.random() < .5) S.tick(R(.08, .26), R(2600, 7800), pan1(X)); if (M.random() < .22) S.bell(69 + PENT[M.max(0, M.min(12, q * 10 + R(-1, 3) | 0))], .08, pan1(X), 2.2); if (M.random() < .13) S.glass(86 + PENT[M.random() * 8 | 0], .05, pan1(X)); this.bit(X, Y, 330, 2);
        }
      }
      ctx.save(); if (live && !G.still) ctx.translate(R(-1, 1) * (1 + this.kick * 6), -M.random() * (1 + this.kick * 5) + .5);
      const bolt = n => { if (!live && this.end <= 0) return; const [d, mir] = this.FRAMES[this.fr], B = this.BURST[d], hX = this.HAND[0], hY = this.HAND[1], bx = B[0] - hX, by = B[1] - hY, L = M.hypot(bx, by), A = M.atan2(by, bx), z = len / L * (live ? this.jl * (.2 + .8 * this.z) * (1 + this.kick * .1) : 1);
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(dir + (this.jit || 0)); if (!live) { ctx.translate(len, 0); ctx.scale(this.end, this.end); ctx.translate(-len, 0); } ctx.scale(z, mir ? -z : z); ctx.rotate(-A); ctx.translate(-hX, -hY); D(n + d, { sh: 0 }); ctx.restore(); };
      bolt('bolt'); ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k); D('wiz' + ps, { sh: 0 }); ctx.restore(); if (live) bolt('boltf'); // the pale core goes on last, so the beam flows out of his open hand
      ctx.restore();
      const m = M.max(.7, M.min(1.5, k / .36)); this.bits = this.bits.filter(b => { b.a -= dt * b.f; if (b.a <= 0) return false; b.vy += 520 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.w += b.vw * dt; if (b.y > H - 3 && b.vy > 0) { b.y = H - 3; b.vy *= -.45; if (!b.hit) S.tick(.07, 3800 + b.r * 160, pan1(b.x)); b.hit = 1; }
        const r = b.r * m * M.min(1, b.a * 1.8); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.w); ctx.beginPath(); if (b.k === 2) { ctx.moveTo(-r, -r * .5); ctx.lineTo(-r * .1, r * .15); ctx.lineTo(r * .1, -r * .35); ctx.lineTo(r, r * .5); ctx.lineWidth = r * .3; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = '#95ffa9'; ctx.stroke(); } else { const n = b.k ? 5 : 4; for (let i = 0; i < n * 2; i++) { const a = i * M.PI / n, q = i % 2 ? r * .33 : r; ctx.lineTo(M.sin(a) * q, -M.cos(a) * q); } ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 3 * m; ctx.strokeStyle = '#00c224'; ctx.stroke(); ctx.fillStyle = '#95ffa9'; ctx.fill(); } ctx.restore(); return true; });
    } },
  { // crystal tassel: a wind chime
    off: 1, bg: ['#ff94a6', '#e0476e'], root: 56, box: [150, 1405, 330, 340], a: 0, va: 0, e: 0,
    down(p) { if (near(p, 125, 1410) > 180) return false; this.id = p.id; this.pa = M.atan2(p.y - 1290, p.x - 190); this.va += (p.x > 120 ? 1 : -1) * 2.2; this.chime(1.4, p); },
    chime(v, p) { S.glass(80 + PENT[M.random() * 11 | 0], M.min(.26, .07 + v * .09), p ? pan(p) : R(-.6, .6)); if (M.random() < .6) S.tick(.12, R(3000, 5200), R(-.5, .5)); this.w = .6; },
    move(p) { if (p.down && p.id === this.id) { const a = M.atan2(p.y - 1290, p.x - 190), d = wrap(a - this.pa); this.pa = a; this.a += d; this.va = d / .016 * .5; this.held = 1; } },
    up(p) { if (p.id === this.id) this.held = 0; },
    draw(t, dt) {
      if (!this.held) { this.va += (-M.sin(this.a) * 15 - this.va * .42) * dt + M.sin(t * .7) * .06 * dt; this.va = M.max(-14, M.min(14, this.va)); this.a += this.va * dt; }
      const v = M.abs(this.va); this.e += v * dt; if (this.e > .42 && v > .25) { this.e = R(0, .2); this.chime(v * .6); }
      this.w = M.max(0, (this.w || 0) - dt); ctx.translate(12, -6); about(190, 1290, () => ctx.rotate(this.a)); D('crystal');
      if (this.w > 0) { ctx.globalAlpha = this.w; D('crystal', { sh: 0, tint: tint('crystal', INKS[(t * 3 | 0) % 8], 'multiply') }); ctx.globalAlpha = 1; }
    } },

  { // two ghosts, one above the other, perfectly still. Top: blinks, coos, its eyes change colour. Bottom: empty eyes that fill with scribbles when touched
    name: 'Two ghosts', peek: [['ghost1', 'eyeL', 'eyeR'], 1560, 770, 150],
    bg: ['#ffd98a', '#f5a638'], root: 48, box: [1428, 1080, 700, 1090], calm: 1, ex: 0, ey: 0, bl: 0, nb: 2, c: [0, 0], cz: [1, 1], sc: 0, n: 0, k: 0, sq: [null, null],
    down(p) {
      if (M.abs(p.x - 1428) > 370 || p.y < 500 || p.y > 1660) return false;
      if (p.y > 1085) { this.sc = .85; this.k = 0; this.n = 0; this.id = p.id; this.hold = 1; S.thump(.3, 90); return; }
      const e = near(p, 1223, 795) < 92 ? 0 : near(p, 1540, 798) < 92 ? 1 : -1; this.look = p;
      if (e >= 0) { this.c[e]++; this.cz[e] = 1.7; S.drop(67 + this.c[e] % 5 * 3 + e * 4, .4, pan(p)); S.bell(79 + e * 4, .14); }
      else { this.bl = .22; this.co = .75; this.up_ = p.y < 795 ? 1 : 0; this.h = this.h || S.hum('oo'); S.tick(.2, 1100); }
    },
    move(p) { this.look = p; }, up(p) { if (p.id === this.id) this.hold = 0; },
    shuffle() { // deal each eye a new scribble at a new angle
      const n = this.n++, l = this.sq[0] ? this.sq[0].s : 2; this.sq = [0, 1].map(e => ({ s: (l + 1 + e) % 3, r: R(-M.PI, M.PI), f: M.random() < .5 ? -1 : 1, z: R(.56, .68), x: R(-6, 6), y: R(-5, 5) }));
      S.tick(R(.22, .34), R(1500, 4200), n % 2 ? .35 : -.35); S.puff(.1, R(2200, 4200), .06, n % 2 ? .3 : -.3); if (n % 3 === 0) S.bell(60 + PENT[n / 3 % 6 | 0], .1, 0, 1.4);
    },
    draw(t, dt) {
      const l = this.look, d = l ? M.hypot(l.x - 1382, l.y - 796) + 90 : 1, tx = l ? (l.x - 1382) / d * 22 : M.sin(t * .7) * 13, ty = l ? (l.y - 796) / d * 19 : M.cos(t * .5) * 7;
      this.ex += (tx - this.ex) * M.min(1, dt * 7); this.ey += (ty - this.ey) * M.min(1, dt * 7);
      this.nb -= dt; if (this.nb < 0) { this.nb = R(2, 5); this.bl = .14; } this.bl = M.max(0, this.bl - dt);
      if (this.h) { this.co -= dt; const k = this.co; this.h.set((this.up_ ? 62 : 57) + (k > .35 ? (.75 - k) * 12 : 5 - (.35 - k) * 8), k > 0 ? .42 : 0, k > 0 ? .05 : .16); }
      D('ghost1');
      [['eyeL', 1223, 795], ['eyeR', 1540, 798]].forEach(([n, x, y], i) => {
        this.cz[i] += (1 - this.cz[i]) * M.min(1, dt * 7); const c = this.c[i] % 7;
        ctx.save(); ctx.translate(this.ex, this.ey); about(x, y, () => ctx.scale(this.cz[i], this.cz[i] * (this.bl > 0 ? .1 : 1))); D(n, { sh: 0, tint: c ? tint(n, ['', '#2f6fe0', '#8fc31f', '#f05a28', '#7a4fd0', '#12a594', '#e0b000'][c], 'color') : 0 }); ctx.restore();
      });
      D('ghost2'); if (this.sc <= 0) return;
      if (!this.hold) this.sc -= dt; this.k -= dt; if (this.k <= 0) { this.k = .075; this.shuffle(); }
      this.sq.forEach((q, i) => { const [x, y] = [[1227, 1379], [1574, 1343]][i]; ctx.save(); ctx.translate(x + q.x, y + q.y); ctx.rotate(q.r); ctx.scale(q.z * q.f, q.z); D('scrib' + q.s, { sh: 0 }); ctx.restore(); });
    } },

  { // piano people: play the skirt
    off: 1, bg: ['#ff8069', '#d42d43'], root: 53, box: [640, 1868, 500, 400], N: 10, k: [], z: 0,
    ang(i) { const a = M.atan2(2064 - 1690, 385 - 742), b = M.atan2(2064 - 1690, 892 - 742); return a + (b - a) * i / this.N; },
    hit(p) { if (p.y < 1660 || p.y > 2100) return -1; const a = M.atan2(p.y - 1690, p.x - 742), i = M.floor((a - this.ang(0)) / (this.ang(1) - this.ang(0))); return near(p, 742, 1690) < 45 ? 99 : i >= 0 && i < this.N ? i : -1; },
    play(i, p) {
      if (i === 99) { for (let j = 0; j < 10; j++) S.bell(65 + PENT[j], .12, j / 5 - 1, 2.4, j * .06); this.sw = 0; return; }
      this.k[i] = this.k[i] || { v: 0 }; this.k[i].vv = 9; this.k[i].c = (this.k[i].c || 0) + 1; S.bell(53 + PENT[i], .36, i / 5 - 1, 2.6); S.wood(65 + PENT[i], .14); S.tick(.14, 1700);
    },
    down(p) { const i = this.hit(p); this.last = i; if (i < 0) return false; this.play(i, p); },
    move(p) { if (!p.down) return; const i = this.hit(p); if (i !== this.last && i >= 0 && i < 99) this.play(i, p); this.last = i; },
    draw(t, dt) {
      if (this.sw != null) { this.sw += dt * 16; const j = M.floor(this.sw); if (j !== this.sj && j < this.N) { this.k[j] = this.k[j] || { v: 0 }; this.k[j].vv = 7; this.k[j].c = (this.k[j].c || 0) + 1; } this.sj = j; if (j >= this.N) this.sw = null; }
      about(742, 1690, () => ctx.rotate(M.sin(t * .7) * .015)); D('piano', { only: 1 });
      for (let i = 0; i < this.N; i++) {
        const k = this.k[i] || (this.k[i] = { v: 0 }); sp(k, 'v', 0, 130, 7, dt); const a = this.ang(i), b = this.ang(i + 1), m = (a + b) / 2;
        ctx.save(); ctx.translate(M.cos(m) * k.v * 26, M.sin(m) * k.v * 26);
        ctx.beginPath(); ctx.moveTo(742 - M.cos(m) * 2, 1690); if (i === 0) ctx.lineTo(330, 1660); ctx.lineTo(742 + M.cos(a + (i ? .004 : 0)) * 700, 1690 + M.sin(a) * 700); ctx.lineTo(742 + M.cos(b - .004) * 700, 1690 + M.sin(b) * 700); if (i === this.N - 1) ctx.lineTo(1150, 1660); ctx.closePath(); ctx.clip();
        D('piano', { sh: 0, tint: M.abs(k.v) > .03 && k.c ? tint('piano', INKS[(i + k.c) % 8], 'multiply') : 0 }); ctx.restore();
      }
      ctx.save(); ctx.beginPath(); ctx.rect(400, 1600, 700, 90); ctx.clip(); D('piano', { sh: 0 }); ctx.restore();
    } },

  { // faceted planet: unlatch the pieces, then watch them click home
    off: 1, bg: ['#a98df0', '#6440bb'], root: 50, box: [718, 688, 640, 620],
    F: (() => { const v = { a: [670, 447], b: [975, 580], c: [948, 780], d: [866, 930], e: [772, 916], f: [762, 882], g: [678, 886], h: [610, 882], i: [607, 832], j: [463, 740], k: [502, 545], l: [648, 513], m: [738, 580], n: [787, 544], o: [897, 612], p: [870, 698], q: [700, 654], r: [592, 646], s: [738, 711], t: [635, 751], u: [715, 809], v: [820, 737] };
      return ['abon', 'anml', 'klmqr', 'mnopsq', 'bcpo', 'pcv', 'rqsut', 'krtij', 'tughi', 'spvu', 'vfgu', 'vcdef'].map((s, i) => { const q = [...s].map(c => v[c]), x = q.reduce((a, b) => a + b[0], 0) / q.length, y = q.reduce((a, b) => a + b[1], 0) / q.length; return { q, x, y, o: 0, to: 0, r: 0, tw: (i % 2 ? 1 : -1) * (.2 + i % 3 * .12), c: 0, i }; }); })(),
    down(p) {
      const f = this.F.find(f => { const k = f.o * .42; return inside({ x: p.x - (f.x - 712) * k, y: p.y - (f.y - 690) * k }, f.q); }); if (!f) return false;
      f.to = f.to ? 0 : 1; if (f.to) { f.c++; S.glass(74 + PENT[f.i % 10], .24, pan(p)); S.tick(.4, 2300, pan(p)); S.tick(.3, 3300, pan(p), .05); } else this.home(f);
      if (this.F.every(f => f.to)) this.all = 1.1;
    },
    home(f) { f.to = 0; f.land = 1; S.wood(60 + PENT[f.i % 8], .4); },
    draw(t, dt) {
      if (this.all > 0) { this.all -= dt; if (this.all <= 0) { this.q = 0; } }
      if (this.q != null) { this.q += dt * 11; const j = M.floor(this.q); if (j < 12) { if (this.F[j].to) this.home(this.F[j]); } else { this.q = null; S.bell(74, .3); S.bell(81, .22, 0, 3, .12); } }
      about(712, 690, () => ctx.rotate(M.sin(t * .4) * .04));
      for (const pass of [0, 1]) for (const f of this.F) {
        if (!pass) { sp(f, 'o', f.to, 150, 14, dt); f.r = f.o * f.tw; }
        const k = f.o * .42; ctx.save(); ctx.translate((f.x - 712) * k, (f.y - 690) * k + M.sin(t * 1.5 + f.i) * 5 * f.o); about(f.x, f.y, () => { ctx.rotate(f.r); });
        path(f.q); ctx.lineJoin = 'round';
        if (!pass) { G.shift(() => { ctx.lineWidth = 16; ctx.strokeStyle = ctx.fillStyle = 'rgba(30,12,60,.22)'; path(f.q); ctx.fill(); }); }
        else { ctx.lineWidth = 15; ctx.strokeStyle = '#fbf7f0'; ctx.stroke(); ctx.save(); path(f.q); ctx.lineWidth = 9; ctx.strokeStyle = '#8fae9f'; ctx.stroke(); ctx.clip(); D('poly', { sh: 0, tint: f.c && f.to ? tint('poly', INKS[(f.i + f.c) % 8], 'multiply') : 0 }); ctx.restore(); }
        ctx.restore();
      }
    } },

  { // green smoke: blow it around, it breathes
    off: 1, bg: ['#4c3a86', '#1d1242'], root: 47, box: [262, 855, 350, 330], a: 0, c: 0, ph: 0, px: 0,
    cols: [null, '#ff7fc0', '#6fb4ff', '#ffb050', '#b89aff'],
    down(p) { this.c++; this.fade = 0; this.h = this.h || S.hum('breath'); this.h2 = this.h2 || S.hum('ah'); this.a = M.min(1.6, this.a + .7); S.puff(.3, 700, .9, pan(p)); S.bell(71 + PENT[this.c % 6], .16, pan(p), 4); this.lx = p.x; },
    move(p) { if (!p.down) return; const d = p.x - this.lx; this.lx = p.x; this.a = M.min(1.8, this.a + M.abs(d) * .006); this.px += d * .5; this.py = p.y; },
    draw(t, dt) {
      this.a *= 1 - dt * .55; this.px *= 1 - dt * 1.6; this.ph += dt * (1 + this.a * 3.2); this.fade = M.min(1, (this.fade ?? 1) + dt * 1.1);
      if (this.h) { this.h.set(76 + this.a * 9 + M.sin(t) * 2, M.min(.35, this.a * .22), .12); this.h2.set(59 + (this.c % 3) * 5, M.min(.22, M.max(0, this.a - .15) * .16), .3); }
      const m = CUTS.smoke, N = 90, W = i => tint_(this.cols[i % 5]), tint_ = c => c ? tint('smoke', c, 'source-in') : img('smoke');
      const strip = (I, al) => { ctx.globalAlpha = al; for (let i = 0; i < N; i++) { const y = i / N, Y = m.h * y, H = m.h / N, up = 1 - y, dx = M.sin(y * 7 + this.ph * 1.6) * (4 + this.a * 34) + M.sin(y * 17 - this.ph * 2.3) * this.a * 12 + this.px * (.3 + up * .7), sx = 1 + M.sin(y * 5 + this.ph) * .05 * this.a; ctx.drawImage(I, 0, Y, I.width, H + 1, m.x + dx - m.w / m.k * (sx - 1) / 2, m.y + Y / m.k + M.sin(t * .8) * 6, m.w / m.k * sx, H / m.k + .35); } ctx.globalAlpha = 1; };
      if (this.fade < 1) strip(W(this.c + 4), 1 - this.fade); strip(W(this.c), this.fade);
      if (this.a > .3 && M.random() < this.a * .3) spark(R(130, 400), R(730, 980), this.cols[this.c % 5] || '#b7d334', 'dot');
    } },

  { // gem: twirl it like a coin
    off: 1, bg: ['#7fb3ff', '#2f62cf'], root: 57, box: [447, 888, 250, 270], a: 0, v: 0, n: 0,
    down(p) { if (near(p, 447, 888) > 170) return false; this.id = p.id; this.lx = p.x; this.mv = 0; S.tick(.3, 2900, pan(p)); },
    move(p) { if (p.down && p.id === this.id) { const d = p.x - this.lx; this.lx = p.x; this.mv += M.abs(d); this.a += d * .016; this.v = this.v * .6 + d * .016 / .016 * .4; } },
    up(p) { if (p.id === this.id) { this.id = null; if (this.mv < 8) this.v += 9; } },
    draw(t, dt) {
      if (this.id == null) { this.a += this.v * dt; this.v *= 1 - dt * .75; if (M.abs(this.v) < .9) this.v += -M.sin(this.a * 2) * dt * 6; }
      this.v = M.max(-24, M.min(24, this.v)); const k = M.floor(this.a / (M.PI / 4)); if (k !== this.k && this.k != null && M.abs(this.v) > .3) { S.tick(.16, 4200); if (!(k & 1)) S.glass(81 + PENT[((k / 2 % 8) + 8) % 8], .13, M.sin(this.a) * .6); } this.k = k;
      const c = M.cos(this.a), side = M.floor(this.a / M.PI + .5), GC = [0, 1, 4, 5, 7], col = GC.map(i => INKS[i])[((side % 5) + 5) % 5], w = M.max(.03, M.abs(c));
      about(447, 888, () => { ctx.rotate(M.sin(t * .8) * .05); ctx.scale(c < 0 ? -w : w, 1); }); ctx.save();
      D('gem', { tint: side ? tint('gem', col, 'multiply') : 0 });
      path([[384, 812], [506, 784], [530, 935], [386, 990], [364, 926]]); ctx.clip(); const x = 447 + M.sin(this.a * 1 + .8) * 190, g = ctx.createLinearGradient(x - 45, 0, x + 45, 30); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.globalCompositeOperation = 'soft-light'; ctx.fillRect(340, 760, 220, 250); ctx.restore();
    } },

  { // barrel: pull it open like an accordion
    off: 1, bg: ['#ffc08a', '#f0763a'], root: 53, box: [760, 1202, 860, 480], e: 0,
    down(p) { if (p.x < 440 || p.x > 1060 + this.e || p.y < 940 || p.y > 1460) return false; this.id = p.id; this.g = this.e - p.x * 1; this.tg = this.e; this.h = this.h || S.hum('reed'); this.h2 = this.h2 || S.hum('oo'); S.wood(57, .4); this.tap = 1; },
    move(p) { if (p.down && p.id === this.id) { this.tg = M.max(-105, M.min(330, p.x + this.g + (this.e - this.e))); this.tap = 0; } },
    up(p) { if (p.id === this.id) { this.id = null; if (this.tap) this.ve = 900; } },
    draw(t, dt) {
      const o = this.e; if (this.id != null) this.e += (this.tg - this.e) * M.min(1, dt * 16); else sp(this, 'e', 0, 34, 3.4, dt); this.e = M.max(-110, M.min(340, this.e));
      const v = (this.e - o) / dt, k = M.floor(this.e / 17); if (k !== this.k && this.k != null) S.tick(.22, 1300 + this.e * 5); this.k = k;
      if (this.h) { const vol = M.min(.34, M.abs(v) * .0012), n = 53 + PENT[M.max(0, M.min(9, M.floor((this.e + 110) / 45)))]; this.h.set(n, vol, .07); this.h2.set(n + (v > 0 ? 7 : 4), vol * .9, .09); }
      const m = CUTS.barrel, K = m.k, I = img('barrel'), a = (735 - m.x) * K, b = (850 - m.x) * K, H = m.h / K * (1 - this.e * .0005), y = 1202 - (1202 - m.y) * (1 - this.e * .0005);
      const go = J => { const r = J.width / m.w; ctx.drawImage(J, 0, 0, a * r, J.height, m.x, y, a / K + .4, H); ctx.drawImage(J, a * r, 0, (b - a) * r, J.height, 735, y, 115 + this.e + .4, H); ctx.drawImage(J, b * r, 0, J.width - b * r, J.height, 850 + this.e, y, m.w / K - b / K, H); };
      ctx.translate(-this.e / 2 + 20, 0); G.shift(() => go(G.shadow('barrel'))); go(I);
      const u = M.max(0, this.e) / 330; if (u > .03) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = M.min(1, u * 1.5); [[1005, 1035], [1050, 1120], [1132, 1210], [1222, 1300], [1312, 1380]].forEach((r, i) => { ctx.fillStyle = INKS[(i * 3) % 8]; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(738, r[0], 104 + this.e, r[1] - r[0], 12) : ctx.rect(738, r[0], 104 + this.e, r[1] - r[0]); ctx.fill(); }); ctx.restore(); }
    } },

  { // impossible block: stack copies with wooden toks
    off: 1, bg: ['#a4e6d6', '#5bbba8'], root: 55, box: [640, 1050, 430, 480], st: [], n: 0,
    down(p) { if (near(p, 640, 1040) > 330) return false;
      if (this.st.length >= 8) { this.fall = 1; this.st.forEach((s, i) => { s.vx = R(-260, 260); s.vy = R(-420, -120); s.vr = R(-3, 3); S.wood(76 - i * 3, .35, R(-.6, .6), i * .06); }); return; }
      this.n++; const i = this.st.length; this.st.push({ c: INKS[(this.n * 3) % 8], d: [[0, -34], [30, -17], [-30, -17]][i % 3], k: 0, x: 0, y: 0, r: 0 }); S.wood(60 + PENT[i], .55, pan(p)); S.tick(.3, 1900, pan(p), .03); this.vb = 5; },
    b: 0,
    draw(t, dt) {
      sp(this, 'b', 0, 200, 11, dt); const pos = [[0, 0]]; this.st.forEach(s => { if (!this.fall) sp(s, 'k', 1, 240, 15, dt); const l = pos[pos.length - 1]; pos.push([l[0] + s.d[0] * s.k, l[1] + s.d[1] * s.k]); });
      ctx.translate(0, this.st.length * 9);
      for (let i = this.st.length; i > 0; i--) { const s = this.st[i - 1]; if (this.fall) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; } ctx.save(); ctx.translate(pos[i][0] + s.x, pos[i][1] + s.y); about(635, 1070, () => ctx.rotate(s.r)); D('block', { sh: i === this.st.length || this.fall, tint: tint('block', s.c, 'multiply') }); ctx.restore(); }
      if (this.fall && this.st.every(s => s.y > 1400)) { this.fall = 0; this.st = []; }
      ctx.translate(0, this.b * 14); D('block', { sh: !this.st.length || this.fall });
    } },

  { // crying bear hung from a bow: its tears fall, the bow's tears rise. Pluck the strings, swing the bear, flap the bow
    name: 'Crying bear', peek: [['bear'], 1370, 1262, 172],
    bg: ['#232228', '#232228'], clean: 1, own: 1, sky: [], MAX: 44, root: 52, box: [1378, 1140, 1010, 1070], K: [1378, 935], w: [0, 0], vw: [0, 0], r: 0, y: 0, dr: [], pu: [0, 0], ps: [0, 0], wb: [0, 0], rp: [], dp: [], PX: [1296, 1488], F: 1712, bl: [0, 0, 0, 0], nt: 3,
    E: [[1256, 1224, 72, 52], [1478, 1218, 72, 52], [1158, 915, 54, 42], [1612, 906, 64, 46]], // eyes: bear left and right, bow left and right
    TIP: [[1307, 1500], [1484, 1500], [1167, 735], [1621, 680]],
    turn(q, a) { const [x, y] = this.K, X = q[0] - x, Y = q[1] - y; return [x + X * M.cos(a) - Y * M.sin(a), y + this.y + X * M.sin(a) + Y * M.cos(a)]; },
    // the bow's tears climb and stay: each becomes one of the artist's own stars, until the sky is as full as the puddle
    spot() { // somewhere open, away from the other stars and the drawing
      const V = G.view(), all = this.sky.concat(this.dr.filter(d => d.to).map(d => d.to)); let best = null, bd = -1;
      for (let n = 0; n < 40; n++) { const x = R(V.x0 + 45, V.x1 - 45), y = R(V.y0 + 50, M.max(V.y0 + 120, 1150)); if (x > 800 && x < 1950 && y > 610) continue; const d = all.length ? M.min(...all.map(o => M.hypot(o.x - x, o.y - y))) : 1; if (d > bd) { bd = d; best = { x, y }; } }
      return best || { x: R(850, 1900), y: V.y0 + 70 };
    },
    heavens(t, dt) {
      const gl = this.glow = this.glow || (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,232,.95)'); g.addColorStop(.18, 'rgba(214,226,255,.5)'); g.addColorStop(.5, 'rgba(160,184,255,.14)'); g.addColorStop(1, 'rgba(140,165,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })(), I = img('star'), L = tint('star', '#fffdf4', 'source-in');
      for (const o of this.sky) {
        o.a += dt; o.f = M.max(0, o.f - dt * 1.1); const b = M.min(1, o.a / .45), pop = b < 1 ? 1 - (1 - b) ** 3 + .5 * M.sin(b * M.PI) : 1, tw = G.still ? .8 : .78 + .22 * M.sin(t * o.w + o.p), z = o.s * pop * (1 + .35 * o.f), h = z * (3.3 + 1.5 * o.f) * (.9 + .1 * tw);
        ctx.save(); ctx.translate(o.x, o.y); ctx.globalAlpha = M.min(1, tw * (.72 + .5 * o.f)) * b; ctx.drawImage(gl, -h / 2, -h / 2, h, h); ctx.rotate(o.r + M.sin(t * .6 + o.p) * .1); ctx.globalAlpha = b; ctx.drawImage(I, -z / 2, -z / 2, z, z); ctx.globalAlpha = b * (.25 + .5 * tw * (1 - o.k) + .2 * o.f); ctx.drawImage(L, -z / 2, -z / 2, z, z); ctx.restore();
      }
    },
    twinkle(o, v) { const V = G.view(); o.f = 1; S.glass(o.m, .2 * v + .06, (o.x - V.x0) / (V.x1 - V.x0) * 1.4 - .7); },
    drip(i, v) {
      const [x, y] = this.turn(this.TIP[i], i < 2 ? this.r : this.w[i - 2]);
      if (i > 1) { const full = this.sky.length + this.dr.filter(d => d.to && !d.old).length >= this.MAX, old = full ? this.sky[M.random() * this.sky.length | 0] : null; this.dr.push({ x, y, i, v, x0: x, y0: y, q: 0, to: old || this.spot(), old, m: 74 + PENT[M.random() * 8 | 0] }); return; }
      this.dr.push({ x, y, vy: i < 2 ? 60 : -60, i, v, o: i < 2 ? R(-.12, .12) * this.pr(i) : 0, m: (i < 2 ? 62 : 74) + PENT[M.random() * 8 | 0] }); },
    // the tears gather in two ink puddles, one under each eye, that spread until they run together
    pr(i) { const a = this.ps[i]; return a <= 0 ? 0 : 26 + 330 * M.pow(a, .6); },
    blob(i, t) { const R0 = this.pr(i), X = this.PX[i], w = this.wb[i]; if (!R0) return; for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, q = R0 * (1 + .07 * M.sin(a * 3 + 1 + i * 2) + .05 * M.sin(a * 5 + 2.2 - i) + .025 * M.sin(a * 8 + i * 4) + w * .05 * M.sin(a * 4 + t * 13)), x = X + M.cos(a) * q, y = this.F + M.sin(a) * q * .2; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); },
    wet(p) { return [0, 1].findIndex(i => { const q = this.pr(i) + 30; return q > 40 && M.hypot((p.x - this.PX[i]) / q, (p.y - this.F) / (q * .2 + 26)) < 1; }); },
    plop(x, y, v, n) { this.rp.push({ x, y, r: 6, v }); this.rp = this.rp.slice(-14); for (let k = 0; k < n; k++) this.dp.push({ x, y, f: y + R(-8, 14), vx: R(-190, 190) * v, vy: -R(180, 520) * v, r: R(4, 10) }); this.dp = this.dp.slice(-60); },
    puddle(t, dt) {
      [0, 1].forEach(i => { this.ps[i] += (this.pu[i] - this.ps[i]) * M.min(1, dt * 3); this.wb[i] *= M.exp(-dt * 2.6); }); if (this.ps[0] + this.ps[1] < .002) return;
      ctx.save(); ctx.fillStyle = '#030204'; ctx.beginPath(); this.blob(0, t); this.blob(1, t); ctx.fill();
      [[-1.13, -.5, 15, .25], [1.16, .35, 19, .4], [-1.2, .55, 10, .55], [1.1, -.75, 9, .7], [-.72, 1.32, 12, .85]].forEach(([x, y, q, at]) => { const i = x < 0 ? 0 : 1, z = M.max(0, M.min(1, (this.ps[i] - at) * 8)), R0 = this.pr(i); if (z) { ctx.beginPath(); ctx.ellipse(this.PX[i] + x * R0, this.F + y * R0 * .2, q * z * 1.5, q * z * .55, 0, 0, TAU); ctx.fill(); } }); // stray splats round the edge
      ctx.beginPath(); this.blob(0, t); this.blob(1, t); ctx.clip(); const m = CUTS.bear, [kx, ky] = this.K, top = this.F - 74; // the bear looking back up at himself
      const big = M.max(0, M.min(1, (this.ps[0] + this.ps[1] - .5) / 1.1)); ctx.globalAlpha = .2 * big; ctx.save(); ctx.translate(kx + M.sin(t * 1.6) * 4, top); ctx.scale(1, -.3); ctx.translate(-kx, -(m.y + m.h / m.k)); about(kx, ky, () => ctx.rotate(this.r)); D('bear', { sh: 0 }); ctx.restore();
      ctx.strokeStyle = '#dfe6ff'; this.rp = this.rp.filter(o => { o.r += dt * 170; const a = 1 - o.r / (90 + 130 * o.v); if (a <= 0) return false; ctx.globalAlpha = a * (.3 + .4 * big); ctx.lineWidth = 3 + 2 * big; for (const q of [1, .55]) { ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * q, o.r * q * .2, 0, 0, TAU); ctx.stroke(); } return true; }); ctx.restore();
    },
    cry(e, p) { this.bl[e] = .28; S.tick(.3, e < 2 ? 1500 : 3200, pan(p)); [1, .7, .5].forEach((v, k) => setTimeout(() => this.drip(e, v), k * 190)); },
    down(p) {
      const e = this.E.findIndex((q, i) => { const [x, y] = this.turn(q, i < 2 ? this.r : this.w[i - 2]); return near(p, x, y) < (i < 2 ? 88 : 78); }); if (e >= 0) return this.cry(e, p);
      const u = this.wet(p); if (u >= 0) { this.mode = 'p'; this.id = p.id; this.last = p; this.tv = 0; this.wb[0] = this.wb[1] = 1; this.plop(p.x, p.y, 1, 12); S.puff(.16, 520, .2, pan(p)); [0, 1, 2].forEach(k => S.drop(57 + PENT[M.random() * 7 | 0] + k * 5, .32 - k * .07, pan(p), k * .07)); S.bell(69 + PENT[M.random() * 6 | 0], .12, pan(p), 2.6); return; } // splash
      const X = p.x - this.K[0], Y = p.y - this.y - this.K[1]; this.last = p;
      const st = this.sky.find(o => near(p, o.x, o.y) < 60); if (st && !(M.abs(X) < 520 && Y > -240 && Y < 390)) { this.twinkle(st, 1.4); S.bell(st.m - 12, .14, pan(p), 3); S.tick(.18, 4200, pan(p)); return; } // touch a star and it rings
      if (Y > 10 && Y < 165 && M.abs(X) < Y * 1.45 + 12) { this.mode = 's'; this.id = p.id; this.pluck(this.str(p), p); return; } // the strings
      if (Y > 120 && M.abs(X) < 300 && Y < 500) { this.mode = 'b'; this.id = p.id; this.h = this.h || S.hum('mm'); this.h2 = this.h2 || S.hum('oo'); S.wood(50, .3, pan(p)); this.t0 = .7; this.vr = (this.vr || 0) - M.sign(X) * 1.2; return; }
      if (M.abs(X) < 520 && Y > -240 && Y < 390) { this.mode = X < 0 ? 0 : 1; this.id = p.id; this.vw[this.mode] += (X < 0 ? 1 : -1) * 3.4; this.flap(p, 1); return; }
      return false;
    },
    str(p) { return M.max(0, M.min(4, M.round((p.x - this.K[0]) / M.max(20, p.y - this.y - this.K[1]) / .62 + 2))); },
    pluck(k, p) { this.sk = k; const m = 57 + PENT[k + 2]; S.bell(m + 12, .26, pan(p), 2.6); S.glass(m + 24, .1, pan(p)); S.tick(.25, 2400 + k * 500, pan(p)); this.vib = { k, a: 1 }; this.vr = (this.vr || 0) + (k - 2) * .12; },
    flap(p, v) { S.puff(.2 * v, 620, .3, pan(p)); S.tick(.16 * v, 1300, pan(p)); },
    move(p) {
      if (!p.down || p.id !== this.id) return; const l = this.last, a = q => M.atan2(q.y - this.y - this.K[1], q.x - this.K[0]); this.last = p;
      if (this.mode === 'p') { this.tv += near(p, l.x, l.y); if (this.tv > 60 && this.wet(p) >= 0) { this.tv = 0; this.wb[this.wet(p)] = .7; this.plop(p.x, p.y, .6, 3); S.drop(62 + PENT[M.random() * 8 | 0], .2, pan(p)); S.tick(.12, 1800 + M.random() * 1500, pan(p)); } return; }
      if (this.mode === 's') { const k = this.str(p), Y = p.y - this.y - this.K[1]; if (k !== this.sk && Y > 0 && Y < 260) this.pluck(k, p); return; }
      const d = wrap(a(p) - a(l)); if (this.mode === 'b') { this.r = M.max(-.75, M.min(.75, this.r + d)); this.vr = 0; this.hb = 1; const k = M.round(this.r * 14); if (k !== this.bk) S.tick(.16, 1000 + M.abs(k) * 160, pan(p)); this.bk = k; }
      else { const i = this.mode; this.w[i] = M.max(-.6, M.min(.6, this.w[i] + d)); this.vw[i] = 0; this.hw = i; const k = M.round(this.w[i] * 12); if (k !== this.wk) { S.tick(.14, 1700 + k * 90, pan(p)); S.puff(.06, 700, .15, pan(p)); } this.wk = k; }
    },
    up(p) { if (p.id !== this.id) return; if (this.mode === 'b') this.t0 = 1.6; if (this.hw != null) { this.flap(p, 1); this.vy = (this.vy || 0) - M.abs(this.w[this.hw]) * 420; } this.id = null; this.hb = 0; this.hw = null; this.mode = null; },
    lid(i) { const b = this.bl[i]; if (b <= 0) return; const [x, y, a, h] = this.E[i]; ctx.fillStyle = '#fffbf7'; ctx.beginPath(); ctx.ellipse(x, y, a, h, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#030204'; ctx.lineWidth = i < 2 ? 14 : 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(x, y - h * .25, a * .78, h * .62, 0, .25, M.PI - .25); ctx.stroke(); },
    draw(t, dt) {
      this.nt -= dt; if (this.nt < 0) { this.nt = R(1.6, 3.6); this.drip(M.random() * 4 | 0, .3); }
      const tw = M.sin(t * 1.3) * .035; [0, 1].forEach(i => { if (this.hw === i) return; const o = i ? -tw : tw; this.vw[i] += ((o - this.w[i]) * 90 - this.vw[i] * 5) * dt; this.w[i] += this.vw[i] * dt; });
      if (!this.hb) { this.vr = (this.vr || 0) + ((M.sin(t * .8) * .02 - this.r) * 26 - (this.vr || 0) * 1.5) * dt; this.r += this.vr * dt; } sp(this, 'y', 0, 60, 5, dt);
      this.t0 = (this.t0 || 0) - dt; if (this.h) { const on = this.hb || this.t0 > 0, m = 52 + this.r * 12; this.h.set(m, on ? .5 : 0, .14); this.h2.set(m + 7, on ? .12 + M.abs(this.r) * .2 : 0, .2); }
      this.heavens(t, dt); this.puddle(t, dt); ctx.fillStyle = '#030204';
      this.dr = this.dr.filter(d => {
        if (d.to) { // floating up, brightening as it goes
          d.q = M.min(1, d.q + dt / 1.15); const e = d.q * d.q * (3 - 2 * d.q), o = 1 - e, mx = d.x0 + (d.to.x - d.x0) * .15, my = M.min(d.to.y, d.y0) - 60, X = o * o * d.x0 + 2 * o * e * mx + e * e * d.to.x, Y = o * o * d.y0 + 2 * o * e * my + e * e * d.to.y, A = M.atan2(Y - d.y, X - d.x); if (d.q > .02 && M.hypot(X - d.x, Y - d.y) > .5) d.A = A; d.x = X; d.y = Y;
          if (d.q >= 1) { const P = d.i === 3 ? .4 : -.4; if (d.old) this.twinkle(d.old, d.v); else { this.sky.push({ x: d.to.x, y: d.to.y, s: R(34, 78) * (.8 + .3 * d.v), r: R(-.5, .5), w: R(1, 2.8), p: R(0, 6), k: M.random() * .7, m: d.m, a: 0, f: 1 }); S.glass(d.m, .24 * d.v + .03, P); S.bell(d.m - 12, .12 * d.v + .02, P, 3); } S.tick(.12 * d.v, 5200); for (let n = 0; n < 5; n++) spark(d.x, d.y, '#fffaf2', 'star'); return false; }
          const c = M.max(0, M.min(1, (d.q - .12) * 1.7)), L = 26 + 12 * M.sin(e * M.PI); ctx.save(); ctx.translate(d.x, d.y); ctx.rotate((d.A == null ? -M.PI / 2 : d.A) + M.PI / 2); if (c > 0) { ctx.globalAlpha = c * .6; ctx.drawImage(this.glow, -48, -48, 96, 96); ctx.globalAlpha = 1; } ctx.fillStyle = `rgb(${3 + 252 * c | 0},${2 + 248 * c | 0},${4 + 234 * c | 0})`; ctx.beginPath(); ctx.moveTo(0, L * 1.5); ctx.quadraticCurveTo(18, 0, 0, -13); ctx.quadraticCurveTo(-18, 0, 0, L * 1.5); ctx.fill(); ctx.restore(); return true;
        }
        const g = 1; d.vy += 1700 * dt; d.y += d.vy * dt;
        if (d.y > this.F + d.o) { { const i = M.abs(d.x - this.PX[0]) < M.abs(d.x - this.PX[1]) ? 0 : 1, k = this.pu[i] < 1 ? i : 1 - i, deep = this.ps[i]; this.pu[k] = M.min(1, this.pu[k] + .016 + .05 * d.v); this.wb[i] = M.min(1, this.wb[i] + .5); this.plop(d.x, this.F + d.o, .4 + d.v * .4, 3 + d.v * 4 | 0); S.drop(d.m - M.round(deep * 1.4) * 5, .34 * d.v, d.i ? .3 : -.3); if (deep > .3) S.bell(d.m - 12, .05 * d.v, d.i ? .3 : -.3, 2); } return false; }
        const L = 20 + M.abs(d.vy) * .022; ctx.beginPath(); ctx.moveTo(d.x, d.y - g * L * 1.6); ctx.quadraticCurveTo(d.x + 20, d.y, d.x, d.y + g * 14); ctx.quadraticCurveTo(d.x - 20, d.y, d.x, d.y - g * L * 1.6); ctx.fill(); return true; });
      this.dp = this.dp.filter(o => { o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.vy > 0 && o.y > o.f) return false; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.fill(); return true; });
      const [kx, ky] = this.K, part = (n, a, eyes) => { ctx.save(); ctx.translate(0, this.y); about(kx, ky, () => ctx.rotate(a)); D(n, { sh: 0 }); eyes.forEach(i => this.lid(i)); if (n === 'bear' && this.vib) { const v = this.vib, e = [[1190, 1088], [1247, 1092], [1382, 1098], [1500, 1092], [1592, 1080]][v.k]; ctx.strokeStyle = '#030204'; ctx.lineWidth = 5; ctx.globalAlpha = M.min(1, v.a * 1.5); ctx.beginPath(); ctx.moveTo(kx, ky + 22); ctx.quadraticCurveTo((kx + e[0]) / 2 + M.sin(t * 70) * 26 * v.a, (ky + 22 + e[1]) / 2, e[0], e[1]); ctx.stroke(); v.a -= dt * 1.4; if (v.a <= 0) this.vib = null; } ctx.restore(); };
      part('bowL', this.w[0], [2]); part('bowR', this.w[1], [3]); part('bear', this.r, [0, 1]); this.bl = this.bl.map(b => b - dt);
    } },

  { // dotted wing: brush it apart like sand, it rains back
    name: 'Dotted wing', peek: [['wing'], 900, 1225, 170],
    bg: ['#ffb3dc', '#e36bb0'], root: 54, box: [850, 1436, 1250, 810], q: null, en: 0,
    down(p) { this.push(p, 0, 0, 1); S.puff(.16, 2600, .3, pan(p)); }, move(p) { if (p.down) this.push(p, p.dx, p.dy, .5); },
    push(p, dx, dy, s) { const m = CUTS.wing; this.q = this.q || m.tiles.map(a => ({ a, x: 0, y: 0, vx: 0, vy: 0, r: 0 })); this.q.forEach(o => { const X = m.x + (o.a[0] + 16) / m.k + o.x - p.x, Y = m.y + (o.a[1] + 16) / m.k + o.y - p.y, d = M.hypot(X, Y); if (d < 210) { const f = (1 - d / 210) * s; o.vx += X / (d + 9) * f * 900 * R(.5, 1.3) + dx * f * 9; o.vy += Y / (d + 9) * f * 900 * R(.5, 1.3) + dy * f * 9; } }); this.live = 1; },
    draw(t, dt) {
      if (!this.live) return D('wing'); const m = CUTS.wing, I = img('wing'); let e = 0; ctx.save(); const base = tint('wing', INKS[6], 'multiply');
      for (const o of this.q) { o.vx += (-o.x * 9 - o.vx * 2.6) * dt; o.vy += (-o.y * 9 - o.vy * 2.6) * dt; o.x += o.vx * dt; o.y += o.vy * dt; const d = M.abs(o.x) + M.abs(o.y); e += d; const tw = M.min(32, m.w - o.a[0]), th = M.min(32, m.h - o.a[1]), g = d < 1 ? .6 : 0; ctx.drawImage(d > 60 ? base : I, o.a[0], o.a[1], tw, th, m.x + o.a[0] / m.k + o.x, m.y + o.a[1] / m.k + o.y, tw / m.k + g, th / m.k + g); }
      ctx.restore(); this.en += e / this.q.length * dt * 1.6; let n = 0; while (this.en > 1 && n++ < 4) { this.en -= 1; S.tick(R(.05, .2), R(1800, 6500), R(-.9, .9), R(0, .03)); if (M.random() < .05) S.glass(78 + PENT[M.random() * 9 | 0], .06, R(-.7, .7)); } this.en = M.min(this.en, 2);
      if (e / this.q.length < .25) { this.live = 0; this.q = null; }
    } },

  { // jelly map: stretch and let go
    off: 1, bg: ['#ffe79a', '#f8bd4a'], root: 50, box: [515, 1207, 420, 520], x: 0, y: 0, vx: 0, vy: 0, ax: 515, ay: 1207, n: 0,
    down(p) { if (near(p, 515, 1207) > 290) return false; this.id = p.id; this.ax = p.x; this.ay = p.y; this.x = this.y = 0; this.h = this.h || S.hum('oo'); S.drop(55, .3, pan(p)); this.n++; this.vx = 260; this.vy = -200; },
    move(p) { if (p.down && p.id === this.id) { this.x = (p.x - this.ax); this.y = (p.y - this.ay); const l = M.hypot(this.x, this.y); if (l > 190) { this.x *= 190 / l; this.y *= 190 / l; } this.vx = this.vy = 0; this.held = 1; const k = l / 22 | 0; if (k !== this.k) S.tick(.18, 700 + l * 6); this.k = k; } },
    up(p) { if (p.id === this.id) { this.id = null; this.held = 0; const l = M.hypot(this.x, this.y); if (l > 30) { S.drop(48 + l / 12, .45); S.bell(62 + PENT[M.min(9, l / 20 | 0)], .26); } } },
    draw(t, dt) {
      if (!this.held) { sp(this, 'x', 0, 260, 3.4, dt); sp(this, 'y', 0, 260, 3.4, dt); }
      const l = M.hypot(this.x, this.y); if (this.h) this.h.set(45 + (this.held ? l / 9 : this.x / 12), M.min(.4, l / 260), .05);
      if (l < .6) return D('map'); const m = CUTS.map, I = img('map'), K = m.k, NX = 9, NY = 11, W = m.w / K, H = m.h / K;
      const f = (x, y) => { const d = M.exp(-((x - this.ax) ** 2 + (y - this.ay) ** 2) / 26000); return [x + this.x * d, y + this.y * d]; };
      const tri = (a, b, c, A, B, C2) => { const mx = (A[0] + B[0] + C2[0]) / 3, my = (A[1] + B[1] + C2[1]) / 3, e = q => { const u = q[0] - mx, v = q[1] - my, z = 1 + 1.1 / M.hypot(u, v); return [mx + u * z, my + v * z]; }; ctx.save(); path([e(A), e(B), e(C2)]); ctx.clip();
        const den = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), g = i => { const p1 = B[i] - A[i], p2 = C2[i] - A[i], s = (p1 * (c[1] - a[1]) - p2 * (b[1] - a[1])) / den, u = (p2 * (b[0] - a[0]) - p1 * (c[0] - a[0])) / den; return [s, u, A[i] - s * a[0] - u * a[1]]; }, X = g(0), Y = g(1);
        ctx.transform(X[0], Y[0], X[1], Y[1], X[2], Y[2]); ctx.drawImage(I, 0, 0); ctx.restore(); };
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const s = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(q => [q[0] * m.w / NX, q[1] * m.h / NY]), T = s.map(q => f(m.x + q[0] / K, m.y + q[1] / K)); tri(s[0], s[1], s[2], T[0], T[1], T[2]); tri(s[3], s[2], s[1], T[3], T[2], T[1]); }
    } },

  { // heart: tap along with it, hold to make it race
    off: 1, bg: ['#ffd3cf', '#ff8f9c'], root: 48, box: [222, 1492, 360, 380], z: 1, ph: 0, rate: .8, gh: [], hold: 0,
    beat(v) { S.thump(.75 * v, 54); setTimeout(() => S.thump(.45 * v, 68), 150); this.vz = 1.7 * v; },
    down(p) { this.hold++; this.go = 1; this.ph = 0; this.beat(1.2); this.rate = M.min(3, this.rate + .22); this.gh.push({ z: 1, a: 1, c: INKS[this.n = ((this.n || 0) + 1) % 8] }); S.bell(60 + PENT[this.n + 2], .26, pan(p)); for (let i = 0; i < 9; i++) spark(200, 1497, '#97164a', 'heart'); },
    up() { this.hold = M.max(0, this.hold - 1); },
    draw(t, dt) {
      this.rate += ((this.hold ? 2.8 : .8) - this.rate) * dt * (this.hold ? .8 : .22); this.ph += dt * this.rate; if (this.ph > 1) { this.ph -= 1; if (this.go) this.beat(.5 + this.rate * .12); else this.vz = .8; if (this.hold) { this.gh.push({ z: 1, a: .8, c: INKS[M.random() * 8 | 0] }); S.tick(.2, 2200); } }
      sp(this, 'z', 1, 190, 9, dt);
      this.gh = this.gh.filter(g => { g.z += dt * 1.15; g.a -= dt * .8; if (g.a <= 0) return false; ctx.save(); ctx.globalAlpha = g.a; about(200, 1497, () => ctx.scale(g.z, g.z)); D('heart', { sh: 0, tint: tint('heart', g.c, 'source-in') }); ctx.restore(); return true; });
      about(200, 1497, () => ctx.scale(this.z, this.z)); D('heart');
    } },

  { // ribbon frame: a magic mirror, and a room inside a room inside a room
    name: 'Ribbon frame', camera: 1, peek: [['frame'], 846, 1200, 92],
    bg: ['#fbf8f0', '#fbf8f0'], clean: 1, own: 1, root: 52, box: [846, 1306, 400, 330], n: 0, k: 0, q: 0, z: 0,
    down(p) { if (near(p, 846, 1306) > 260) return false; const C = window.CAMERA;
      if (C.can && C.inGlass((p.x - 646) * 2.2, (p.y - 1139) * 2.2)) { this.id = p.id; this.x0 = p.X; return; } // the glass: let go to look into it, or swipe for another look
      this.vq = 3.2; S.tick(.3, 1700, pan(p));
      if (this.n >= 7) { for (let i = 7; i >= 0; i--) { S.bell(60 + PENT[i], .16, 0, 2, (7 - i) * .07); S.tick(.2, 1200 + i * 300, 0, (7 - i) * .07); } this.n = 0; return; }
      this.n++; for (let e = 0; e < 4; e++) S.bell(60 + PENT[this.n], .3 * .5 ** e, (e % 2 ? 1 : -1) * e * .28, 2.2, e * .23); S.wood(72 + this.n * 2, .22); },
    up(p) { if (p.id !== this.id) return; this.id = null; const C = window.CAMERA, d = p.X - this.x0; if (C.state() === 'off') { this.vq = 2; C.start(); } else if (C.state() === 'live') C.next(d > 24 ? -1 : 1); },
    draw(t, dt) {
      const C = window.CAMERA; this.k += (this.n - this.k) * M.min(1, dt * 6); sp(this, 'q', 0, 120, 6, dt); const tw = M.sin(t * .5) * .06 + this.q * .06, up = C.state() !== 'off'; this.z += ((up ? 1 : 0) - this.z) * (G.still ? 1 : M.min(1, dt * 6));
      about(846, 1306, () => ctx.scale(1 + this.q * .05 + this.z * .13, 1 + this.q * .05 + this.z * .13)); D('frame', { sh: 0 }); ctx.translate(646, 1139); ctx.scale(1 / 2.2, 1 / 2.2); C.draw(ctx, G, this.k, tw, t, dt);
      const m = ctx.getTransform(), r = ctx.canvas.width / G.size().W; this.at = { b: (m.d * 690 + m.f) / r, r: (m.a * 850 + m.e) / r, y: (m.d * 330 + m.f) / r }; ctx.globalAlpha = 1;
    } },

  { // long blue star: flick it into a spin
    off: 1, bg: ['#fff6b0', '#d5e24e'], root: 57, box: [300, 1240, 480, 480], a: 0, v: 0,
    down(p) { if (near(p, 285, 1213) > 290) return false; this.id = p.id; this.pa = M.atan2(p.y - 1213, p.x - 285); this.mv = 0; this.sd = p.x > 285 ? 1 : -1; S.wood(69, .3, pan(p)); },
    move(p) { if (p.down && p.id === this.id) { const a = M.atan2(p.y - 1213, p.x - 285), d = wrap(a - this.pa); this.pa = a; this.a += d; this.ac = (this.ac || 0) + d; this.mv += M.abs(d); } },
    up(p) { if (p.id === this.id) { this.id = null; if (this.mv < .06) this.v += this.sd * 7; } },
    draw(t, dt) {
      if (this.id != null) { this.v = this.v * .75 + (this.ac || 0) / dt * .25; this.ac = 0; } else { this.a += this.v * dt; this.v *= 1 - dt * .5; }
      this.v = M.max(-26, M.min(26, this.v)); const s = M.abs(this.v), k = M.floor(this.a / (TAU / 5));
      if (k !== this.k && this.k != null && s > .1) { this.c = (this.c || 0) + 1; S.tick(.3, 2000 + s * 90); S.bell(69 + PENT[M.min(12, (s / 2.4 | 0) + this.c % 3)], M.min(.24, .08 + s * .02), R(-.4, .4), 1.6); if (s > 6) spark(285 + R(-130, 130), 1213 + R(-130, 130), '#3f6fc0', 'star'); } this.k = k;
      for (let i = 4; i >= 0; i--) { if (i && s < 2) continue; ctx.save(); ctx.globalAlpha = i ? .34 - i * .06 : 1; about(285, 1213, () => { ctx.rotate(this.a - i * this.v * .022); ctx.scale(1 + M.sin(t) * .01, 1); }); D('spin', { sh: !i, tint: i ? tint('spin', INKS[[0, 0, 3, 5, 2][i]], 'color') : 0 }); ctx.restore(); }
    } },

  { // ribbon arrow: pull back, let fly, it comes round again
    off: 1, bg: ['#8fa0ff', '#4450c8'], root: 50, box: [1028, 1405, 300, 700], y: 0, st: 0, tw: 0,
    down(p) { if (M.abs(p.x - 1028) > 130 || this.fly) return false; this.id = p.id; this.g = p.y; this.vtw = 14; this.h = this.h || S.hum('mm'); S.tick(.4, 1300, pan(p)); S.bell(62, .14); },
    move(p) { if (p.down && p.id === this.id) { this.y = M.max(-190, M.min(60, (p.y - this.g) * .7)); const k = this.y / 12 | 0; if (k !== this.k) S.tick(.26, 900 - this.y * 9); this.k = k; } },
    up(p) { if (p.id !== this.id) return; this.id = null; if (this.y < -25) { this.fly = 1; this.vy = -this.y * 17; S.puff(.42, 1400, .7); for (let i = 0; i < 7; i++) S.bell(62 + PENT[8 - i], .16, i / 4 - .8, 2.2, i * .055); } },
    draw(t, dt) {
      const V = G.view(), H = 340;
      if (this.id != null) { this.h.set(50 - this.y / 14, M.min(.4, -this.y / 330), .06); } else if (this.h) this.h.set(50, 0, .15);
      if (this.fly) { this.vy += (this.fly === 1 ? 900 : 0) * dt; this.y += this.vy * dt; if (this.fly === 1 && this.y > V.y1 - 1405 + H + 60) { this.fly = 2; this.y = V.y0 - 1405 - H - 60; this.vy = M.max(900, M.min(this.vy, 2200)); } if (this.fly === 2 && this.y > -90) { this.fly = 0; S.wood(50, .6); S.bell(74, .3); ring(1028, 1720, 20, '#fbf7f0'); } if (M.random() < .8) spark(1028 + R(-30, 30), 1405 + this.y - 250, INKS[M.random() * 8 | 0], 'dot'); }
      else if (this.id == null) sp(this, 'y', 0, 150, 7, dt);
      sp(this, 'tw', 0, 700, 7, dt); const j = this.id != null ? R(-1, 1) * this.y * .012 : 0;
      ctx.translate(j, this.y); about(1028, 1405, () => { ctx.rotate(this.tw * .06 + M.sin(t * .8) * .015); const q = this.id != null ? this.y / 1500 : 0; ctx.scale(1 - q, 1 + q); }); D('arrow');
    } },

  { // candle king: hold to make him hum, he puffs smoke rings
    off: 1, bg: ['#f7b0ff', '#a45fd6'], root: 46, box: [393, 918, 330, 390], q: 0, r: 0, rg: [], e: 0,
    down(p) { if (near(p, 393, 918) > 250) return false; this.id = p.id; this.vq = 4; this.h = this.h || S.hum('oo'); this.h2 = this.h2 || S.hum('mm'); this.m = this.note(p); this.on = 1; this.t0 = .55; S.wood(48, .4); this.puff(); },
    note(p) { return 46 + PENT[M.max(0, M.min(9, M.floor(p.sx * 10)))]; },
    puff() { this.rg.push({ x: 448, y: 845, z: 7, a: 1, d: R(-14, 14) }); S.puff(.1, 600, .35); },
    move(p) { if (p.down && p.id === this.id) { const n = this.note(p); if (n !== this.m) { this.m = n; S.tick(.22, 1500, pan(p)); this.vq = 2; this.puff(); } this.tr = p.sx - .5; } },
    up(p) { if (p.id === this.id) { this.id = null; this.tr = 0; } },
    draw(t, dt) {
      this.t0 = (this.t0 || 0) - dt; const on = this.id != null || this.t0 > 0; if (this.h) { this.h.set(this.m, on ? .42 : 0, on ? .09 : .3); this.h2.set(this.m + 7, on ? .32 : 0, on ? .3 : .4); }
      if (this.id != null) { this.e += dt; if (this.e > .5) { this.e = 0; this.puff(); } }
      sp(this, 'q', on ? .35 + M.sin(t * 26) * .12 : 0, 150, 8, dt); this.r += ((this.tr || 0) * .3 - this.r) * M.min(1, dt * 5);
      ctx.save(); about(460, 1095, () => { ctx.rotate(this.r + M.sin(t * .9) * .015); ctx.scale(1 - this.q * .04, 1 + this.q * .07); }); D('king'); ctx.restore();
      this.rg = this.rg.filter(g => { g.y -= dt * 85; g.x += (g.d + M.sin(t * 2 + g.d) * 14) * dt; g.z += dt * 17; g.a -= dt * .42; if (g.a <= 0) return false; ctx.globalAlpha = g.a; for (const [w, c] of [[9, '#161418'], [5.5, '#fbf7f0']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(g.x, g.y, g.z, g.z * .62, 0, 0, TAU); ctx.stroke(); } return true; }); ctx.globalAlpha = 1;
    } },

  window.makeMusic(G), // the little band, and the loop pedal's home
  window.makeVoyager(G), // the drawings from the Golden Record's cover
  window.makeTimes(G), // the times tables, on the Arakhannah keypad
  window.makeMicro(G), // the microscope and its box of slides
  { // little chess: your pieces, nine squares, and a star that runs away. Some games are one piece against the star, some are real puzzles: true chess rules, with the star as the dark king, won by checkmate
    name: 'Little chess', peek: [['cKnight'], 128, 152, 128],
    root: 50, full: 1, own: 1, clean: 1, box: [0, 0, 1, 1],
    SKY: { blue: [0, 0, 60], black: [24, 23, 28], rose: [24, 146, 148], pale: [246, 140, 214] },
    // z: a puzzle from puzzles.js. one: a single piece; starts are [piece square, star square] as [column, row], row 2 nearest
    ONES: [
      { b: 'blue', one: 'P' },
      { b: 'black', one: 'B', starts: [[[0, 2], [1, 0]], [[0, 2], [2, 1]], [[2, 2], [1, 0]], [[2, 2], [0, 1]], [[0, 2], [0, 1]], [[2, 2], [2, 1]]] },
      { b: 'rose', one: 'Q' },
      { b: 'pale', one: 'K' },
      { b: 'blue', one: 'N', starts: [[[0, 2], [1, 1]], [[2, 2], [1, 1]], [[0, 2], [2, 0]], [[2, 2], [0, 0]]] },
      { b: 'black', one: 'R' },
    ],
    get GAMES() { return CH.games = CH.games || [...window.CHESS_PUZZLES.map((p, z) => ({ z, key: p.z, n: p.n })), ...this.ONES.map(o => ({ ...o, key: o.one }))]; }, // everything there is to play
    get now() { if (CH.at < 0) CH.at = this.next(); const g = this.GAMES[CH.at]; if (!g.b) g.b = this.shade(); CH.hue = g.b; return g; },
    shade() { const L = ['blue', 'rose', 'pale', 'black'].filter(c => c !== CH.hue); return L[M.random() * L.length | 0]; }, // a puzzle turns up on any board, but never the same colour twice running
    next() { // a shuffled pile: nothing comes round again until everything has been out once. Every fourth game is a single piece against the star. The pile is remembered between visits
      const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = M.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, G0 = this.GAMES, D = CH.pile = CH.pile || (() => { try { return JSON.parse(localStorage.getItem('tiny-ink-chess')); } catch (_) {} })() || {}, one = g => !!g.one;
      D.n = +D.n || 0; const solo = D.n % 4 === 3, k = solo ? 'ones' : 'puz', all = G0.filter(g => one(g) === solo).map(g => g.key), first = !Array.isArray(D[k]); let L = first ? [] : D[k].filter(q => all.includes(q));
      if (!L.length) { L = mix(all.slice()); if (L.length > 1 && L[0] === D.last) L.push(L.shift()); if (first && !solo) { const easy = L.filter(q => G0.find(g => g.key === q).n < 4).slice(0, 5); L = [...easy, ...L.filter(q => !easy.includes(q))]; } } // the very first few are gentle ones
      const key = L.splice(solo ? M.max(0, L.findIndex(q => G0.find(g => g.key === q).b !== CH.hue)) : 0, 1)[0]; D[k] = L; D.n++; if (!solo) D.last = key; try { localStorage.setItem('tiny-ink-chess', JSON.stringify(D)); } catch (_) {} const at = G0.findIndex(g => g.key === key); if (!solo) G0[at].b = null; return at;
    },
    CUT: { n: ['Knight', .59, 10], r: ['Rook', .49, 24], q: ['Queen', .47, 22], k: ['King', .53, 22], p: ['Pawn', .5, 30], b: ['Bishop', .5, 26] }, // drawing, where its feet are
    get bg() { const c = 'rgb(' + this.SKY[this.now.b] + ')'; return [c, c]; },
    // ---- one piece against the star
    flee(b) { const s = b.indexOf('s'), r = []; for (let t = 0; t < 9; t++) if (t !== s && b[t] === '.' && M.abs(t % 3 - s % 3) < 2 && M.abs((t / 3 | 0) - (s / 3 | 0)) < 2) r.push(CR.go(b, s, t)); return r; },
    solve(P) { // how many turns until the star can always be caught, for every position; 99 = a perfect star could dodge for ever
      const T = {}, all = [], get = b => T[b] || 99; for (const c of P === 'P' ? 'PQ' : P) for (let i = c === 'P' ? 3 : 0; i < 9; i++) for (let s = 0; s < 9; s++) if (i !== s) { const a = Array(9).fill('.'); a[i] = c; a[s] = 's'; all.push(a.join('')); }
      for (let d = 1; d < 14; d++) { const add = []; for (const b of all) { if (T[b]) continue; const L = CR.all(b, true), sure = c => this.flee(c).every(f => get(f) < d); if (L.length ? L.some(([i, t]) => b[t] === 's' || sure(CR.go(b, i, t))) : sure(b)) add.push(b); } add.forEach(b => { T[b] = d; }); } return get;
    },
    think() { // the star runs as cleverly as it can, but it gets tired and slips up: soon against a piece it could dodge for ever, later in any long game
      const L = this.flee(this.b), v = L.map(this.val), hi = M.max(...v), lo = M.min(...v), slip = lo < hi && M.random() < (hi === 99 && lo < 99 ? [0, .3, .55, .8, 1][M.min(4, this.turn - 1)] : this.turn > 6 ? .4 : 0), w = slip ? lo : hi, O = L.filter((f, i) => v[i] === w); return [this.b.indexOf('s'), O[M.random() * O.length | 0].indexOf('s')];
    },
    answer() { // what the dark side does now: [from, to], or null if nothing can move
      if (!this.g.r) return this.think();
      const k = this.book[this.b]; if (k) return [+k[0], +k[1]]; const L = CR.legal(this.b, false); return L[M.random() * L.length | 0];
    },
    // ---- setting the table
    deal(again) {
      const G0 = this.now, z = G0.z != null ? window.CHESS_PUZZLES[G0.z] : null; this.T = G0; this.g = z || {};
      if (!again) {
        if (z) { this.first = z.z; if (!z.book) { z.book = {}; for (let i = 0; i < z.r.length; i += 11) z.book[z.r.slice(i, i + 9)] = z.r.slice(i + 9, i + 11); z.clue = {}; for (let i = 0; i < z.h.length; i += 11) z.clue[z.h.slice(i, i + 9)] = [+z.h[i + 9], +z.h[i + 10]]; } }
        else { this.val = this.solve(G0.one); const sq = c => c[0] + c[1] * 3, mk = (p, s) => { const a = Array(9).fill('.'); a[p] = G0.one; a[s] = 's'; return a.join(''); }; let L = G0.starts && G0.starts.map(([p, s]) => mk(sq(p), sq(s))), b = 0;
          if (!L) { L = []; for (let p = 6; p < 9; p++) for (let s = 0; s < 9; s++) { const m = mk(p, s); if (p === s || !CR.all(m, true).length) continue; const d = this.val(m); if (d < 99 && d >= b) { if (d > b) L = []; b = d; L.push(m); } } } // the most interesting openings that can always be won
          this.first = L[M.random() * L.length | 0]; }
      }
      this.book = z && z.book; this.b = this.first; this.men = [...this.b].map((c, i) => c === '.' ? null : { c, i, x: i % 3, y: i / 3 | 0, z: 0, fl: 1, spun: 1, n: M.random() * 6 }).filter(Boolean).sort((a, b) => a.i - b.i); this.men.forEach((m, i) => { m.at = i * .09; });
      this.tries = again ? this.tries + 1 : 0; this.idle = 0; this.rock = 0; this.show = null;
      this.size = z ? .78 : 1; this.turn = 0; this.stuck = 0; this.mode = 'in'; this.q = 0; this.hint = 0; this.act = null; this.alarm = 0; this.fear = 0; this.sel = this.mine().length === 1 ? this.mine()[0] : null; this.tw = this.tw || Array.from({ length: 16 }, () => ({ a: M.random() * 1.6 }));
    },
    can(i) { return this.g.r ? CR.legal(this.b, true, i).map(m => m[1]) : CR.from(this.b, i); }, // where this piece may go; in the puzzles never leaving your own king in danger
    king() { return this.men.find(m => m.c === 'K' && !m.gone); },
    mine() { return this.men.filter(m => !m.gone && m.c < 'a'); }, on(i) { return this.men.find(m => !m.gone && m.i === i); },
    // ---- space
    P(x, y, z) { const A = this.A, c = M.cos(A.yaw), n = M.sin(A.yaw), X = x * c - y * n, Q = x * n + y * c, k = A.dist / (A.dist + Q * M.cos(A.el) - z * M.sin(A.el)); return [this.cx + X * k * this.u, this.cy - (Q * M.sin(A.el) + z * M.cos(A.el)) * k * this.u, k * this.u]; },
    at(c, z = 0) { return this.P(c[0] - 1, 1 - c[1], z); }, sq(i, z) { return this.at([i % 3, i / 3 | 0], z); },
    quad(i, g = 0) { const x = i % 3 - 1, y = 1 - (i / 3 | 0), h = .5 - g; ctx.beginPath(); [[-h, h], [h, h], [h, -h], [-h, -h]].forEach(([u, v]) => ctx.lineTo(...this.P(x + u, y + v, 0).slice(0, 2))); ctx.closePath(); },
    cell(X, Y) { // which square is under the finger
      for (let i = 0; i < 9; i++) { const q = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]].map(([u, v]) => this.P(i % 3 - 1 + u, 1 - (i / 3 | 0) + v, 0)); if (q.every((a, j) => { const b = q[(j + 1) % 4]; return (b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0]) >= 0; })) return i; }
      return null;
    },
    tall(m) { return m.c === 's' ? .3 : { p: 330, n: 400, r: 445, b: 450, q: 495, k: 500 }[m.c.toLowerCase()] * .0032 * this.size * .8; }, // how far up it can be touched, in squares
    pick(p, targets) { // the nearest thing the player could mean: a square to go to, or another piece of theirs to choose. A piece can be touched anywhere on its body
      let best = null, bd = .52; const own = this.mine(), seg = (i, h) => { const a = this.sq(i), y = M.max(a[1] - h * a[2], M.min(a[1], p.Y)); return M.hypot(p.X - a[0], p.Y - y) / a[2]; };
      for (const i of targets) { const m = this.on(i), d = m ? seg(i, this.tall(m)) + .02 : seg(i, 0); if (d < bd) { bd = d; best = { go: i }; } }
      if (own.length > 1) for (const m of own) { const d = seg(m.i, this.tall(m)); if (d < bd) { bd = d; best = { take: m }; } }
      return best;
    },
    // ---- when someone is stuck: the right piece gives a tiny wiggle. If the game can no longer be won, the whole board rocks instead, asking to be turned over
    best() { // the move to play next as [from, to], or null when it can no longer be won
      const c = this.g.clue && this.g.clue[this.b]; if (this.g.clue) return c && c[0] < 9 ? c : null;
      const L = CR.all(this.b, true), v = L.map(([i, t]) => this.b[t] === 's' ? 0 : M.max(...this.flee(CR.go(this.b, i, t)).map(this.val))), lo = M.min(...v); let O = L.filter((m, i) => v[i] === lo);
      if (lo === 99) { const n = L.map(([i, t]) => this.flee(CR.go(this.b, i, t)).filter(f => this.val(f) < 99).length), hi = M.max(...n); O = L.filter((m, i) => n[i] === hi); } return O[M.random() * O.length | 0];
    },
    shake() { this.rock = 1; S.wood(40, .22); S.wood(43, .16, 0, .2); S.puff(.08, 500, .5); },
    nudge() {
      const k = this.best(), P = i => (i % 3 - 1) * .5; if (!k) return this.shake(); const [i, t] = k; this.on(i).wig = 1; S.tick(.16, 1700, P(i));
      if (this.g.clue) { S.tick(.13, 2100, P(i), .13); S.bell(76, .05, P(i), 1.6, .08); } else { this.show = { t, a: 1 }; S.glass(88, .06, P(t)); } // only one piece: a good square sparkles as well
    },
    help() { // last resort: the right move plays itself
      if (this.mode !== 'play') return; const k = this.best(); this.idle = 0; if (!k) return this.shake();
      this.auto = k; this.sel = this.on(k[0]); this.sel.vz = 2; this.show = { t: k[1], a: 1 }; this.hint = 0; this.mode = 'auto'; this.q = 0; S.puff(.12, 2200, .5); [0, 5, 9].forEach((n, i) => S.bell(74 + n, .08, (k[i ? 1 : 0] % 3 - 1) * .5, 2, i * .1));
    },
    // ---- fingers: a tap plays, a quick swipe up turns the board over and starts this game again, a quick swipe down plays the right move
    down(p) { this.tap = { X: p.X, Y: p.Y, id: p.id, t: performance.now() }; this.idle = M.min(this.idle || 0, this.wait() - 4); if (!this.A || !this.men) return false; return this.cell(p.X, p.Y) != null || this.pick(p, []) || this.men.some(m => !m.gone && M.abs(p.X - this.sq(m.i)[0]) < this.u * .3 && p.Y < this.sq(m.i)[1] && p.Y > this.sq(m.i)[1] - this.u * 1.2) ? undefined : false; },
    move(p) { const a = this.tap; if (!a || !p.down || p.id !== a.id) return; const dx = p.X - a.X, dy = p.Y - a.Y; if (M.hypot(dx, dy) > 26) a.far = 1; if (M.abs(dy) > 64 && M.abs(dx) < M.abs(dy) * .75 && performance.now() - a.t < 480) { this.tap = null; dy < 0 ? this.again() : this.help(); } },
    up(p) { const a = this.tap; this.tap = null; if (a && a.id === p.id && !a.far) this.press({ X: a.X, Y: a.Y, sx: a.X / G.size().W }); },
    wait() { return this.tries > 2 ? 10 : 20; }, // seconds of thinking before a nudge; sooner after a few tries
    again() { if (!this.men || ['in', 'out', 'win', 'mate'].includes(this.mode)) return; this.redo = 1; this.mode = 'out'; this.q = 0; this.sel = null; S.puff(.3, 1500, .45); S.tick(.3, 900); [12, 7, 4, 0].forEach((n, i) => S.bell(62 + n, .07, i / 2 - .75, 1.6, i * .05)); },
    press(p) {
      if (!this.A || this.mode !== 'play') return; const to = this.sel ? this.can(this.sel.i) : [], h = this.pick(p, to), nope = () => { const s = this.sel; this.hint = 1; S.tick(.3, 620, pan(p)); if (s) { s.vsh = 9; const c = this.cell(p.X, p.Y), K = this.king(); if (this.g.r && K && c != null && CR.from(this.b, s.i).includes(c)) { this.fear = 1; K.vsh = 8; S.bell(57, .1); S.bell(58, .08); } to.forEach((q, i) => S.tick(.09, 2600 + i * 260, (q % 3 - 1) * .5, .07 + i * .045)); } else this.mine().forEach((m, i) => { m.vz = 2.2; S.tick(.1, 2200 + i * 300, (m.x - 1) * .5, i * .05); }); };
      if (h && h.take) { if (this.sel === h.take) { this.sel = null; S.tick(.18, 1200, pan(p)); } else { this.sel = h.take; h.take.vz = 1.6; S.tick(.3, 1900, pan(p)); S.bell(74 + h.take.i, .06, pan(p), 1.4); if (!this.can(h.take.i).length) h.take.vsh = 7; } return; }
      if (h) { this.turn++; this.idle = 0; this.hint = 0; this.stuck = 0; this.go(this.sel, h.go); S.puff(.07, 1500, .2, pan(p)); } else nope(); // not a square it may use: a shake, and the ones it may use glimmer
    },
    go(m, t) { const x = t % 3; this.act = { m, t, hit: this.on(t), fx: m.x, fy: m.y }; if (x !== m.x) m.fl = x > m.x ? -1 : 1; this.b = CR.go(this.b, m.i, t); m.i = t; this.mode = 'move'; this.q = m.c < 'a' ? 0 : -.22; this.sung = 0; if (this.g.r) this.alarm = 0; },
    land() {
      const { m, hit } = this.act, w = m.c < 'a', P = (m.x - 1) * .5, h = this.at([m.x, m.y], .38); m.vsq = -5;
      if (hit) { hit.gone = .001; if (hit.c !== 's') { const col = hit.c < 'a' ? ['#fff', '#ffe9f6', '#d8f4ff'] : ['#2a2436', '#8f86a8', '#fff']; for (let i = 0; i < 14; i++) G.pop(h[0], h[1], 3 + M.random() * 6, col[i % 3], i % 2 ? 'star' : 'px'); S.crush([50, 57], 5, .1); S.wood(43, .5, P); } }
      if (m.c === 's') { S.glass(81 + m.x * 2 + (2 - m.y) * 5, hit ? .3 : .08, P); } else S.clack(hit ? 1 : .85, P);
      if (hit && hit.c === 's') { // caught!
        this.mode = 'win'; this.sel = null; this.burst(h, P);
      } else if (this.b[m.i] !== m.c) { this.mode = 'crown'; this.crowned = 0; } // all the way across: crowned
      else return this.after(w);
      this.q = 0;
    },
    burst(h, P) {
      STATS.add('star');
      for (let i = 0; i < 26; i++) G.pop(h[0], h[1], 4 + M.random() * 8, ['#fff', '#8fdcff', '#4fc3ff', '#d8f4ff'][i % 4], 'star'); for (let i = 0; i < 3; i++) G.pop(h[0], h[1], 8 + i * 22, '#bfeaff');
      [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => S.bell((this.T.b === 'black' ? 57 : 62) + n, .17, i / 3 - 1, 3.4, .05 + i * .075)); S.glass(93, .2, P);
    },
    after(w) { // whose turn is it now
      if (this.g.r) { // real chess: checkmate, stalemate, check
        const st = CR.state(this.b, !w); this.q = 0; this.act = null; this.sel = null; const chk = CR.check(this.b, !w);
        if (st === 1) { this.mode = 'mate'; this.alarm = 1; [0, 4, 7].forEach((n, i) => S.bell(69 + n, .13, 0, 2, i * .1)); S.tick(.3, 4200); return; }
        if (st === 'draw') { this.mode = 'draw'; [0, 5, 0].forEach((n, i) => S.bell(57 + n, .12, (i - 1) * .5, 2.4, i * .22)); this.men.forEach(m => { m.vsh = 6; }); return; } // nobody is in check, but nobody can move: a draw, so it starts again
        if (st === -1) { this.mode = 'lose'; [12, 10, 7, 3, 0].forEach((n, i) => S.bell(57 + n, .13, .8 - i * .4, 3, .1 + i * .13)); return; }
        this.alarm = chk ? 1 : 0; if (chk) { S.glass(w ? 88 : 70, .16, 0); S.bell(w ? 81 : 58, .1, 0, 1.6, .07); if (!w && this.king()) this.king().vsh = 8; }
        if (w) { const a = this.answer(); return this.go(this.on(a[0]), a[1]); } this.mode = 'play'; return;
      }
      const mine = this.mine(); this.q = 0; this.act = null; if (this.sel && this.sel.gone) this.sel = null; if (mine.length === 1) this.sel = mine[0];
      if (!mine.length) { this.mode = 'lose'; this.sel = null; [12, 10, 7, 3, 0].forEach((n, i) => S.bell(57 + n, .13, .8 - i * .4, 3, .1 + i * .13)); return; } // everything taken: the star dances, and the same game comes back
      if (w || !CR.all(this.b, true).length) {
        if (!w) { mine.forEach(m => { m.vsh = 7; }); S.tick(.25, 700); if (++this.stuck > 3) return this.again(); } // nowhere to step: the other side goes again
        const a = this.answer(); if (a) return this.go(this.on(a[0]), a[1]); if (!CR.all(this.b, true).length) return this.again(); this.men.filter(m => !m.gone && m.c >= 'a').forEach(m => { m.vsh = 5; });
      }
      this.mode = 'play'; if (mine.length > 1 && w === false) this.sel = null;
    },
    star(x, y, r, al, spin) { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = al; ctx.rotate(spin); ctx.drawImage(img('cStar'), -r, -r, r * 2, r * 2); ctx.restore(); },
    glim(x, y, r, a) { ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i * M.PI / 4, z = i % 2 ? r * .16 : r; ctx.lineTo(x + M.sin(q) * z, y - M.cos(q) * z); } ctx.closePath(); ctx.fill(); },
    drawMan(m, t, dt) {
      const [n, ax, ay] = this.CUT[m.c.toLowerCase()], w0 = m.c < 'a', name = (w0 ? 'c' : 'd') + n, c = CUTS[name], g = this.at([m.x, m.y]), up = m.gone ? 0 : m.z + (1 - m.in) * 1.6 + (m.pz || 0), f = this.at([m.x, m.y], up), k = f[2] * .0032 * this.size, w = c.w * k, h = c.h * k, die = m.gone ? M.max(0, 1 - m.gone / .3) : 1, q = m.sq || 0;
      ctx.save(); ctx.translate(g[0], g[1]); ctx.scale(1, .5); const r = g[2] * (.42 + up * .1) * this.size, s = ctx.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, 'rgba(10,0,40,.6)'); s.addColorStop(.6, 'rgba(10,0,40,.34)'); s.addColorStop(1, 'rgba(10,0,40,0)'); ctx.globalAlpha = die * m.in * (1 - M.min(.6, up * .5)); ctx.fillStyle = s; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
      ctx.save(); ctx.globalAlpha = M.min(1, m.in * 2) * die; ctx.translate(f[0] + (m.sh || 0) * this.u * .16, f[1]); ctx.rotate((m.tilt || 0) + (m.wig ? M.sin((1 - m.wig) * 26) * .11 * M.sin(m.wig * M.PI) : 0) + (1 - die) * .5); ctx.scale((1 - q * .5) * (m.c.toLowerCase() === 'n' ? m.fl : 1) * (M.abs(m.spun) < .06 ? .06 : m.spun) * (.6 + .4 * die), (1 + q) * (.35 + .65 * die)); ctx.drawImage(img(name), -w * ax, -h + ay * k, w, h); ctx.restore();
    },
    drawStar(m, t, ghost) {
      if (m.gone) return; const sIn = m.in, shiver = this.mode === 'mate' ? M.sin(this.q * 70) * .05 * M.min(1, this.q * 2) : 0, dance = this.mode === 'lose' ? M.abs(M.sin(this.q * 5)) * .5 : 0, hz = .38 + (m.z || 0) + dance + (G.still ? 0 : M.sin(t * 2.1) * .05), h = this.at([m.x + shiver, m.y], hz), o = this.at([m.x, m.y]), R0 = h[2] * .56 * (.55 + .45 * this.size) * (1 + M.sin(t * 3.3) * .06) * (1 - (1 - sIn) ** 3), sp0 = this.mode === 'lose' ? this.q * 5 : M.sin(t * .7) * .12;
      if (ghost) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; this.star(h[0], h[1], R0 * .9, sIn * .3, sp0); ctx.restore(); return; } // still shines through whatever stands in front
      ctx.save(); ctx.translate(o[0], o[1]); ctx.scale(1, .62); const r = o[2] * .5, s = ctx.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, 'rgba(120,215,255,.95)'); s.addColorStop(.45, 'rgba(60,180,255,.5)'); s.addColorStop(1, 'rgba(60,180,255,0)'); ctx.globalAlpha = sIn * (.8 + .2 * M.sin(t * 3.3)); ctx.fillStyle = s; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); // its light on the square below
      ctx.save(); const l = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], R0 * 1.25 + .1); l.addColorStop(0, 'rgba(40,150,255,.4)'); l.addColorStop(1, 'rgba(40,150,255,0)'); ctx.globalAlpha = sIn; ctx.fillStyle = l; ctx.beginPath(); ctx.arc(h[0], h[1], R0 * 1.25 + .1, 0, TAU); ctx.fill(); ctx.restore();
      this.star(h[0], h[1], R0, sIn, sp0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; this.star(h[0], h[1], R0 * .8, sIn * (.35 + .25 * M.sin(t * 5)), -t * .25); ctx.restore();
    },
    draw(t, dt) {
      const { W, H } = G.size(), T0 = this.SKY[this.now.b]; this.col = this.col || T0.slice(); this.col = this.col.map((v, i) => v + (T0[i] - v) * M.min(1, dt * 4.5));
      ctx.fillStyle = 'rgb(' + this.col.map(M.round) + ')'; ctx.fillRect(-9, -9, W + 18, H + 18);
      const A = this.A = G.chess(); if (!A) return; if (!this.men) this.deal(); const io = v => v * v * (3 - 2 * v);
      const Z = M.max(W, H) * 1.12, dx = M.sin(t * .05) * Z * .025, dy = M.cos(t * .04) * Z * .025; ctx.globalAlpha = .9; ctx.drawImage(A.sky, (W - Z) / 2 + dx, (H - Z) / 2 + dy, Z, Z); ctx.globalAlpha = 1;
      this.u = M.min(W * .93 / A.box[2], (H - 150) / (A.box[3] + 1.1), 200); this.cx = W / 2 - (A.box[0] + A.box[2] / 2) * this.u; this.cy = (H - 92) / 2 + this.u * .42 + (G.still ? 0 : M.sin(t * .8) * 6);
      const u = this.u; this.q += dt; let flip = 1;
      // ---- what is happening
      const st = CH.fresh ? .1 : .5;
      if (this.mode === 'in') { const v = M.min(1, this.q / .55), end = st + .45 + this.men.length * .09; flip = CH.fresh ? 1 : M.sin(v * M.PI / 2); for (const m of this.men) { m.in = M.max(0, M.min(1, (this.q - st - m.at) / .4)); if (m.in >= 1 && !m.set) { m.set = 1; if (m.c !== 's') { m.vsq = -4; S.clack(.45, (m.x - 1) * .5); } else S.glass(86, .1, (m.x - 1) * .5); } } if (this.q > end) { this.mode = 'play'; CH.fresh = 0; } }
      if (this.mode === 'auto' && this.q > .5) { this.turn++; this.stuck = 0; this.go(this.sel, this.auto[1]); }
      if (this.mode === 'move') {
        const a = this.act, m = a.m, N = m.c.toLowerCase() === 'n', s = m.c === 's', v = M.max(0, M.min(1, this.q / (s ? .5 : N ? .42 : .3))), e = io(v), tx = a.t % 3, ty = a.t / 3 | 0;
        m.x = a.fx + (tx - a.fx) * e; m.y = a.fy + (ty - a.fy) * e; m.z = M.sin(v * M.PI) * (s ? .28 : N ? .75 : .22); m.tilt = s ? 0 : (tx - a.fx) * .05 * M.sin(v * M.PI);
        if (v > 0 && !this.sung) { this.sung = 1; if (s) { const P = (tx - 1) * .5; S.glass(81 + tx * 2 + (2 - ty) * 5, .13, P); S.bell(74 + tx * 2 + (2 - ty) * 5, .1, P, 2); S.tick(.1, 5200, P); } }
        if (v >= 1) { m.x = tx; m.y = ty; m.z = 0; m.tilt = 0; this.land(); }
      }
      if (this.mode === 'crown') {
        const m = this.act.m; m.z = M.sin(M.min(1, this.q / .8) * M.PI) * .5; m.spun = this.q < .8 ? M.cos(io(this.q / .8) * M.PI * 4) : 1;
        if (this.q > .4 && !this.crowned) { this.crowned = 1; m.c = this.b[m.i]; const h = this.at([m.x, m.y], 1), P = (m.x - 1) * .5, good = m.c < 'a'; for (let i = 0; i < 18; i++) G.pop(h[0], h[1], 4 + M.random() * 6, ['#ffd84a', '#e23a4e', '#8a35d8', '#2c9c4b', '#2f55de', '#fff'][i % 6], 'star'); G.pop(h[0], h[1], 10, '#ffe89a'); (good ? [0, 4, 7, 12, 16] : [0, 3, 6, 9]).forEach((n, i) => S.bell((good ? 67 : 55) + n, .15, P, 2.8, i * .06)); }
        if (this.q > .8 && !this.set) { this.set = 1; m.vsq = -4; S.clack(.8, (m.x - 1) * .5); }
        if (this.q > 1.1) { this.set = 0; m.z = 0; m.spun = 1; this.after(m.c < 'a'); }
      }
      if (this.mode === 'mate' && this.q > .95) { // nowhere left to run: the star gives up and bursts
        const s = this.men.find(m => m.c === 's'), h = this.at([s.x, s.y], .38); s.gone = .001; this.mode = 'win'; this.q = 0; this.alarm = 0; this.burst(h, (s.x - 1) * .5);
      }
      if (this.mode === 'draw' && this.q > 1.7) { this.redo = 1; this.mode = 'out'; this.q = 0; S.puff(.2, 700, .7); }
      if (this.mode === 'win') { this.mine().forEach((m, i) => { const q = M.max(0, this.q - i * .12); m.z = q < 1.6 && !G.still ? M.abs(M.sin(q * 7.5)) * .34 * M.exp(-q * 1.3) : 0; m.tilt = M.sin(q * 11) * .1 * M.exp(-q * 1.4); }); if (this.q > 2.1) { this.redo = 0; this.mode = 'out'; this.q = 0; S.puff(.2, 800, .7); } }
      if (this.mode === 'lose' && this.q > 2.1) { this.redo = 1; this.mode = 'out'; this.q = 0; S.puff(.2, 700, .7); }
      if (this.mode === 'out') { const v = M.min(1, this.q / (this.redo ? .34 : .5)); flip = M.cos(v * M.PI / 2); this.men.forEach(m => { m.in = M.max(0, 1 - v * 1.6); }); if (v >= 1) { if (!this.redo) CH.at = this.next(); this.deal(this.redo); S.wood(46, .3); [0, 7, 12].forEach((n, i) => S.bell(62 + n, .09, i / 2 - .5, 2.4, .1 + i * .08)); this.men.forEach(m => { m.in = 0; }); flip = 0; } } // the board turns over, and there is a game on its other side
      if (this.mode === 'play') { this.idle += dt; if (this.idle > this.wait()) { this.idle = this.wait() - 12; if (this.wait() < 12) this.idle = -2; this.nudge(); } }
      if (this.rock > 0) this.rock = M.max(0, this.rock - dt * .8); if (this.show && (this.show.a -= dt * .6) <= 0) this.show = null;
      for (const m of this.men) { if (m.wig > 0) m.wig = M.max(0, m.wig - dt * 1.1); if (m.gone) m.gone += dt; sp(m, 'sq', 0, 420, 13, dt); sp(m, 'sh', 0, 500, 9, dt); sp(m, 'pz', this.sel === m && this.mine().length > 1 && (this.mode === 'play' || this.mode === 'auto') ? .13 : 0, 300, 14, dt); if (m.vz) { m.vpz = (m.vpz || 0) + m.vz; m.vz = 0; } }
      // ---- board
      const by = this.cy, hop = (1 - flip) * -u * (this.redo ? .9 : .35); ctx.save(); ctx.translate(0, by + hop); ctx.scale(1, M.max(.02, flip)); if (this.rock) { ctx.translate(W / 2, -M.abs(M.sin((1 - this.rock) * 13)) * u * .06 * M.sin(this.rock * M.PI)); ctx.rotate(M.sin((1 - this.rock) * 13) * .035 * M.sin(this.rock * M.PI)); ctx.translate(-W / 2, 0); } ctx.translate(0, -by);
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, u * 2); sg.addColorStop(0, 'rgba(0,0,20,.32)'); sg.addColorStop(1, 'rgba(0,0,20,0)'); ctx.save(); ctx.translate(W / 2, by + u * 1.55); ctx.scale(1, .42); ctx.fillStyle = sg; ctx.fillRect(-u * 2, -u * 2, u * 4, u * 4); ctx.restore();
      ctx.drawImage(A.boards[this.T.b], this.cx + A.box[0] * u, by + A.box[1] * u, A.box[2] * u, A.box[3] * u);
      for (const w of this.tw) { w.a += dt * .8; if (w.a > 1.6) { w.a = 0; w.x = R(-1.42, 1.42); w.y = R(-1.42, 1.42); w.r = R(.05, .13); } if (w.a < 1 && w.x != null) { const [x, y, k] = this.P(w.x, w.y, 0); this.glim(x, y, w.r * k * M.sin(w.a * M.PI), .95); } } // glitter catching the light
      ctx.globalAlpha = 1; this.hint = M.max(0, this.hint - dt * .75); const many = this.mine().length > 1, a = (this.mode === 'play' || this.mode === 'auto') && this.sel ? M.max(M.sin(M.min(1, this.hint) * M.PI) * .9, many ? .72 + .12 * M.sin(t * 4) : 0) : 0;
      if (a > .01) { ctx.lineJoin = 'round'; if (many) { this.quad(this.sel.i, .05); ctx.globalAlpha = .55; ctx.fillStyle = '#ffe45c'; ctx.fill(); } for (const i of this.can(this.sel.i)) { this.quad(i, .07); ctx.globalAlpha = a * .5; ctx.fillStyle = this.b[i] === '.' ? '#7fd8ff' : '#ff5fa8'; ctx.fill(); ctx.globalAlpha = a; ctx.lineWidth = u * .045; ctx.strokeStyle = '#fff'; ctx.stroke(); } ctx.globalAlpha = 1; } // chosen piece in yellow, where it may go in blue, what it may take in pink
      this.fear = M.max(0, (this.fear || 0) - dt * .9); if (this.g.r && (this.alarm || this.fear)) { // a king in check: its square burns red
        const w = this.fear || this.mode === 'play' || this.mode === 'auto' || this.mode === 'lose', m = w && this.mode !== 'mate' ? this.king() : this.men.find(q => q.c === 's'); if (m && !m.gone) { this.quad(m.i, .04); const a = this.fear ? M.sin(this.fear * M.PI) : .7 + .3 * M.sin(t * 9); ctx.globalAlpha = a * .75; ctx.fillStyle = '#ff2f55'; ctx.fill(); ctx.globalAlpha = 1; }
      }
      if (this.show) { const [x, y, k] = this.sq(this.show.t), a = M.sin(this.show.a * M.PI); this.quad(this.show.t, .07); ctx.globalAlpha = a * .3; ctx.fillStyle = '#fff6c8'; ctx.fill(); this.glim(x, y, k * .3 * a, a); ctx.globalAlpha = 1; }
      // ---- who stands on it; nearer things in front
      const L = this.men.filter(m => !m.gone || m.gone < .3).sort((p, q) => this.at([p.x, p.y])[1] - this.at([q.x, q.y])[1]); if (this.mode !== 'in' || this.q > 0) for (const m of L) m.c === 's' ? this.drawStar(m, t) : this.drawMan(m, t, dt);
      const s = L.find(m => m.c === 's'); if (s && L.indexOf(s) < L.length - 1) this.drawStar(s, t, 1);
      ctx.restore(); ctx.globalAlpha = 1;
    } },
  { // the collection: everything you have caught, counted in Arakanian
    name: 'Collection', account: 1,
    bg: ['#fff3c4', '#f8cf72'], root: 53, full: 1, clean: 1, box: [0, 0, 1, 1], q: 0, INK: '#1d1420',
    ROWS: [{ k: 'star', art: 'star' }, { k: 'kyle', art: 'jail' }, { k: 'gold', art: 'gold' }], // one line each; add the next thing to collect here
    icon(x, h) { x.translate(h, h); this.tile(x, this.ROWS[0], h * .86, 0, -h * .3, -h * .32, -.1); this.tile(x, this.ROWS[1], h * .86, 0, h * .3, h * .32, .08); },
    wob(x, u, s) { x.beginPath(); [[-1, -1.02], [.02, -.97], [1.01, -1], [.97, .03], [1, 1.01], [-.03, .98], [-1.01, .99], [-.98, -.02]].forEach(([a, b], i) => { a *= u / 2 * s; b *= u / 2 * s; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); },
    tile(x, r, u, t, X, Y, rot = 0) { // a small framed picture, u wide
      const o = r.o || 0; x.save(); x.translate(X, Y); x.rotate(rot); x.lineJoin = x.lineCap = 'round';
      x.save(); x.translate(u * .035, u * .05); this.wob(x, u, 1.03); x.fillStyle = 'rgba(90,45,0,.22)'; x.fill(); x.restore();
      this.wob(x, u, 1); x.fillStyle = r.art === 'star' ? '#0b0a4e' : r.art === 'gold' ? '#963a57' : '#fffdf8'; x.fill(); x.save(); x.clip();
      if (r.art === 'star') {
        x.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { x.globalAlpha = .35 + .35 * M.sin(t * 2 + i * 2.1); x.beginPath(); x.arc((((i * 37) % 19) / 19 - .47) * u * .92, (((i * 53) % 23) / 23 - .47) * u * .92, u * (.008 + (i % 3) * .004), 0, TAU); x.fill(); } x.globalAlpha = 1;
        const g = x.createRadialGradient(0, 0, 0, 0, 0, u * .5); g.addColorStop(0, 'rgba(90,200,255,.75)'); g.addColorStop(1, 'rgba(60,140,255,0)'); x.fillStyle = g; x.fillRect(-u, -u, u * 2, u * 2);
        const R0 = u * .42 * (1 + M.sin(t * 3.3) * .05 + o * .25); x.rotate(M.sin(t * .7) * .12 + o * o * TAU); x.drawImage(img('cStar'), -R0, -R0, R0 * 2, R0 * 2); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .45; x.drawImage(img('cStar'), -R0 * .8, -R0 * .8, R0 * 1.6, R0 * 1.6);
      } else if (r.art === 'gold') { // ten right answers in the times tables
        x.fillStyle = '#ffd9e4'; for (let i = 0; i < 7; i++) { x.globalAlpha = .4 + .3 * M.sin(t * 2 + i * 1.9); x.beginPath(); x.arc((((i * 41) % 17) / 17 - .47) * u * .92, (((i * 29) % 13) / 13 - .45) * u * .92, u * .014, 0, TAU); x.fill(); } x.globalAlpha = 1;
        x.rotate(o * o * TAU); window.goldStar(x, 0, 0, u * .4 * (1 + M.sin(t * 2.6) * .04 + o * .2), t);
      } else {
        if (!G.kyleOut()) { const c = CUTS.kyHead, k = u * .86 / M.max(c.w, c.h), w = c.w * k, h = c.h * k; x.save(); x.translate(M.sin(t * 1.1) * u * .025 + M.sin(o * 40) * u * .05 * o, u * .02 - M.abs(M.sin(o * 9)) * u * .06); x.rotate(M.sin(t * .8) * .05); x.drawImage(img('kyHead'), -w / 2, -h / 2, w, h); x.restore(); } // an empty cell while he is on the run
        for (const i of [-1, 0, 1]) { const X0 = i * u * .27 + M.sin(o * 50 + i) * u * .02 * o; for (const [c, w] of [[this.INK, .085], ['#8d97ab', .05]]) { x.strokeStyle = c; x.lineWidth = u * w; x.beginPath(); x.moveTo(X0 - u * .006 * i, -u * .6); x.lineTo(X0 + u * .008, u * .6); x.stroke(); } x.strokeStyle = '#e6ebf4'; x.lineWidth = u * .012; x.beginPath(); x.moveTo(X0 - u * .012, -u * .6); x.lineTo(X0 - u * .008, u * .6); x.stroke(); }
      }
      x.restore(); this.wob(x, u, 1); x.strokeStyle = this.INK; x.lineWidth = u * .05; x.stroke(); x.restore();
    },
    P: (window.ARK || []).map(([b, d]) => ({ b, p: new Path2D(d) })), GAP: 105,
    digits(n) { let x = 0; const L = [...String(n)].map(c => { const g = this.P[+c], w = g.b[2] - g.b[0], q = { g, d: +c, x, w }; x += w + this.GAP; return q; }); return { L, w: x - this.GAP }; },
    down(p) {
      const F = this.F; if (!F) return false; for (const r of this.ROWS) { const P = pan(p);
        if (M.abs(p.X - F.x - F.u / 2) < F.u * .56 && M.abs(p.Y - r.y) < F.u * .56) {
          r.o = 1; r.hop = 1; if (r.art === 'star') { S.glass(86, .2, P); [0, 7, 12].forEach((n, i) => S.bell(74 + n, .11, P + i * .2, 2.6, i * .07)); for (let i = 0; i < 9; i++) G.pop(F.x + F.u / 2, r.y, 4 + M.random() * 6, ['#fff', '#8fdcff', '#4fc3ff'][i % 3], 'star'); }
          else if (r.art === 'gold') { S.glass(88, .2, P); [0, 4, 7, 11].forEach((n, i) => S.bell(76 + n, .11, P + i * .15, 2.8, i * .06)); [0, .05, .1, .15].forEach((a, i) => S.tick(.16, 3600 + i * 600, P, a)); for (let i = 0; i < 12; i++) G.pop(F.x + F.u / 2, r.y, 4 + M.random() * 6, ['#ffd35c', '#ff9fbd', '#fff6c9', '#963a57'][i % 4], 'star'); }
          else { [0, .06, .13].forEach((a, i) => S.tick(.3, 2300 + i * 500, P, a)); S.wood(62, .2, P); S.bell(81, .06, P, 1); if (!G.kyleOut()) S.grumble(M.random() * 3 | 0, .26, P); } return; }
        for (const q of r.at || []) if (p.X > q.x - 8 && p.X < q.x + q.w + 8 && M.abs(p.Y - r.y) < F.u * .45) { r.pop[q.i] = 1; S.tick(.3, 1500 + q.d * 220, P); S.bell(65 + PENT[q.d], .13, P, 2.2); return; }
      } return false;
    },
    draw(t, dt) {
      const { W, H } = G.size(), n = this.ROWS.length, top = H - 92; this.q += dt;
      const head = 96, u = M.min(W * .3, (top - head - 10) / (n * 1.32), 190), gap = u * .36, room = W - u - gap - 44, x = ctx; let wide = 0;
      for (const r of this.ROWS) { // the number climbs one by one from what it was when you last looked
        const T = STATS.total(r.k); r.pop = r.pop || []; if (r.n == null) { r.n = STATS.seen[r.k]; r.w8 = .75; } r.w8 -= dt; if (r.n > T) r.n = T;
        if (r.n < T && r.w8 <= 0) { r.n += M.max(1, M.ceil((T - r.n) / 14)); r.w8 = .13; r.hop = 1; r.o = M.max(r.o || 0, .6); S.tick(.28, 1700 + (r.n % 7) * 190, .2); S.bell(65 + PENT[r.n % 13], .12, .2, 2); if (r.n >= T) S.glass(89, .14, .2); } STATS.seen[r.k] = r.n;
        r.o = M.max(0, (r.o || 0) - dt * 1.5); r.hop = M.max(0, (r.hop || 0) - dt * 2.6); r.dg = this.digits(r.n); r.k0 = M.min(u * .62 / 480, room / r.dg.w); wide = M.max(wide, r.dg.w * r.k0);
      }
      const w0 = u + gap + wide; this.w0 = this.w0 == null ? w0 : this.w0 + (w0 - this.w0) * M.min(1, dt * 8); const x0 = (W - this.w0) / 2, mid = M.max(top / 2 + 6, head + n * u * .66); this.F = { x: x0, u };
      this.ROWS.forEach((r, i) => {
        const e = G.still ? 1 : M.min(1, M.max(0, (this.q - i * .12) / .4)), y = r.y = mid + (i - (n - 1) / 2) * u * 1.32 + (G.still ? 0 : M.sin(t * .9 + i * 1.7) * 3);
        this.tile(x, r, u, t, x0 + u / 2, y, (i % 2 ? .025 : -.03) + M.sin((r.o || 0) * 14) * .06 * (r.o || 0)); r.at = [];
        r.dg.L.forEach((q, j) => { r.pop[j] = M.max(0, (r.pop[j] || 0) - dt * 2); const k = r.k0, z = r.pop[j], [a, b, c, d] = q.g.b, X = x0 + u + gap + q.x * k, hop = M.sin(r.hop * M.PI) * u * .09 + M.sin(z * M.PI) * u * .14; r.at.push({ x: X, w: q.w * k, d: q.d, i: j });
          x.save(); x.globalAlpha = e; x.translate(X + q.w * k / 2, y - hop); x.rotate(M.sin(z * 12) * .16 * z); x.scale(k * (1 + z * .12), -k * (1 + z * .12)); x.translate(-(a + c) / 2, -(b + d) / 2); x.fillStyle = this.INK; x.strokeStyle = this.INK; x.lineJoin = 'round'; x.lineWidth = 16; x.fill(q.g.p); x.stroke(q.g.p); x.restore(); });
      });
    } },
  ];
};
