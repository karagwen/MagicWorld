// The times tables: every pair from 2 to 15, answered on a keypad, in Arakanian or in glowing calculator digits. Colours, keypad, slots and switch follow the artist's own Arakhannah pages, light or dark like the phone.
(() => {
  const M = Math, TOP = 15, fair = v => v >= TOP && v % TOP > 0, /* nothing times one: too easy */ KEY = 'tiny-ink-times', R = M.random;
  const LIGHT = { bg: '#f2ecef', surface: '#fffbfc', sunk: '#e8dde2', ink: '#2a1426', muted: '#6c5565', line: '#ddcbd3', accent: '#963a57', on: '#ffffff', brass: '#8f6a22', gold: '#d9a93c', shade: 'rgba(0,0,0,.22)', knob: '#fffbfc' };
  const DARK = { bg: '#181016', surface: '#231920', sunk: '#2d2029', ink: '#f2e5eb', muted: '#b5a0ad', line: '#3e2d38', accent: '#e68ca7', on: '#2a1020', brass: '#d8b464', gold: '#f0cf7c', shade: 'rgba(0,0,0,.45)', knob: '#f2e5eb' };
  const night = window.matchMedia ? matchMedia('(prefers-color-scheme:dark)') : { matches: false };
  const look = () => { const s = document.documentElement.dataset.theme; return (s ? s === 'dark' : night.matches) ? DARK : LIGHT; };
  const PADS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'];

  // kept while you travel, and on this device: which digits, how many stars, and the pairs still to come, so all 196 turn up before any comes back
  let kept = { digital: false, stars: 0, left: [] };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) kept = { digital: !!o.digital, stars: M.min(9, M.max(0, o.stars | 0)), left: (Array.isArray(o.left) ? o.left : []).filter(v => Number.isInteger(v) && v < TOP * TOP && fair(v)) }; } catch (_) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (_) {} };
  const deal = last => {
    if (!kept.left.length) { const a = Array.from({ length: TOP * TOP }, (_, i) => i).filter(fair); for (let i = a.length - 1; i > 0; i--) { const j = M.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a[0] === last) a.push(a.shift()); kept.left = a; }
    const v = kept.left[0]; return { v, a: M.floor(v / TOP) + 1, b: v % TOP + 1 };
  };

  // ---- the two kinds of digits, each drawn centred on X, Y and h tall
  const ARK = (window.ARK || []).map(([b, d]) => ({ b, p: new Path2D(d) }));
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  function digital(c, d, X, Y, h, col, ghost) { // seven little lights, with the unlit ones just showing
    const w = h * .52, k = h * .125, g = k * .16, H2 = h / 2 - k / 2, W2 = w / 2 - k / 2;
    c.save(); c.translate(X, Y); c.transform(1, 0, -.09, 1, 0, 0); c.fillStyle = col; const a0 = c.globalAlpha;
    const bar = (x, y, len, up) => { const q = len / 2 - g, r = k / 2; c.beginPath(); [[-q, 0], [-q + r, -r], [q - r, -r], [q, 0], [q - r, r], [-q + r, r]].forEach(([m, n], i) => { const u = up ? n : m, v = up ? m : n; i ? c.lineTo(x + u, y + v) : c.moveTo(x + u, y + v); }); c.closePath(); c.fill(); };
    for (const [s, x, y, up] of [['a', 0, -H2, 0], ['g', 0, 0, 0], ['d', 0, H2, 0], ['f', -W2, -H2 / 2, 1], ['b', W2, -H2 / 2, 1], ['e', -W2, H2 / 2, 1], ['c', W2, H2 / 2, 1]]) { const lit = SEG[d].includes(s); c.globalAlpha = a0 * (lit ? 1 : ghost); if (lit || ghost) bar(x, y, up ? H2 : W2 * 2, up); }
    c.restore();
  }
  function inked(c, d, X, Y, h, col) { const g = ARK[d]; if (!g) return; const [a, b, e, f] = g.b, k = h / 560; c.save(); c.translate(X, Y); c.scale(k, -k); c.translate(-(a + e) / 2, -(b + f) / 2); c.fillStyle = c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = 12; c.fill(g.p); c.stroke(g.p); c.restore(); }
  const wide = (d, h, dig) => dig ? h * .6 : ARK[d] ? M.max(260, ARK[d].b[2] - ARK[d].b[0]) * h / 560 : h * .6;
  const glyph = (c, d, X, Y, h, col, dig, ghost = .04) => dig ? digital(c, d, X, Y, h * .94, col, ghost) : inked(c, d, X, Y, h, col);
  const box = (c, x, y, w, h, r) => { c.beginPath(); r = M.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const cross = (c, X, Y, r, w, col, dig) => { // the times sign: brushed, or built out of small lights
    c.fillStyle = c.strokeStyle = col; if (dig) { const q = r * .4; for (const [i, j] of [[-2, -2], [-1, -1], [0, 0], [1, 1], [2, 2], [2, -2], [1, -1], [-1, 1], [-2, 2]]) c.fillRect(X + i * q - q * .44, Y + j * q - q * .44, q * .88, q * .88); return; }
    c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - r, Y - r * .94); c.lineTo(X + r * .95, Y + r); c.moveTo(X + r, Y - r); c.lineTo(X - r * .96, Y + r * .95); c.stroke();
  };
  const spark = (c, X, Y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * M.PI / 4 - M.PI / 2, q = i % 2 ? r * .36 : r; c.lineTo(X + M.cos(a) * q, Y + M.sin(a) * q); } c.closePath(); };

  window.goldStar = (c, X, Y, r, t = 0) => { // the special one, for ten right answers: a star on a star, with a glint going round
    c.save(); c.translate(X, Y); c.lineJoin = 'round'; const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.25); g.addColorStop(0, 'rgba(255,226,140,.75)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.25, 0, M.PI * 2); c.fill();
    c.save(); c.rotate(M.PI / 4 - M.sin(t * .8) * .1); spark(c, 0, 0, r * .68); c.fillStyle = '#ff9fbd'; c.fill(); c.strokeStyle = '#2a1426'; c.lineWidth = r * .075; c.stroke(); c.restore();
    c.rotate(M.sin(t * .8) * .1); spark(c, 0, 0, r); const f = c.createLinearGradient(-r * .5, -r * .7, r * .5, r * .7); f.addColorStop(0, '#fff6c9'); f.addColorStop(.45, '#ffd35c'); f.addColorStop(1, '#e79a2b'); c.fillStyle = f; c.fill(); c.strokeStyle = '#2a1426'; c.lineWidth = r * .085; c.stroke();
    c.fillStyle = '#fffdf4'; spark(c, -r * .11, -r * .15, r * (.17 + .05 * M.sin(t * 5))); c.fill(); for (let i = 0; i < 4; i++) { const a = t * .9 + i * M.PI / 2 + .5; c.globalAlpha = .5 + .5 * M.sin(t * 4 + i * 2); spark(c, M.cos(a) * r * .95, M.sin(a) * r * .95, r * .11); c.fill(); } c.restore();
  };

  let now = null, seen = 0; // a real keyboard works too, while this world is on screen
  addEventListener('keydown', e => { if (!now || performance.now() - seen > 150 || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'x' : ''; if (!k || document.querySelector('#map.on')) return; e.preventDefault(); S.boot(); now.press(k); });

  window.makeTimes = G => {
    const c0 = G.ctx, rnd = n => M.floor(R() * n);
    return {
      name: 'Times tables', full: 1, own: 1, clean: 1, root: 57, box: [0, 0, 1, 1], get bg() { const C = look(); return [C.bg, C.bg]; },
      q: null, typed: '', miss: 0, won: 0, shake: 0, flip: 0, beat: 0, oops: 0, slide: kept.digital ? 1 : 0, glow: 0, hot: {}, hops: {}, held: new Map(), party: 0, prize: 0, starHop: 0, pops: [],
      icon(c, h) {
        const C = look(); c.fillStyle = C.sunk; c.fillRect(0, 0, h * 2, h * 2); const u = h * .5, g = h * .1, D = ['3', '7', 'X', '5'];
        D.forEach((d, i) => { const x = h + (i % 2 ? g / 2 : -u - g / 2), y = h + (i > 1 ? g / 2 : -u - g / 2), on = d === 'X'; box(c, x, y + h * .03, u, u, h * .12); c.fillStyle = C.line; c.fill(); box(c, x, y, u, u, h * .12); c.fillStyle = on ? C.accent : C.surface; c.fill(); on ? cross(c, x + u / 2, y + u / 2, u * .2, u * .1, C.on) : inked(c, +d, x + u / 2, y + u / 2, d === '7' ? u * .5 : u * .62, C.ink); });
      },
      lay() { // where everything sits: bar on top, then the card; side by side when the screen is short and wide
        const { W, H } = G.size(), hh = 56, room = H - 92 - hh, side = room < 330 && W > 520, L = { W, H, hh };
        if (side) { const h = room - 12, w = M.min(W - 24, 640), x = (W - w) / 2, y = hh + 6, pw = w * .5; L.card = [x, y, w, h]; L.pad = [x + w - pw - 10, y + 10, pw, h - 20]; L.qx = x + (w - pw - 10) / 2; L.qw = w - pw - 44; L.qh = h * .3; L.qy = y + h * .3; L.sh = M.min(64, h * .32); L.sy = y + h * .7; }
        else { const k = M.min(1.25, (room - 20) / 520), w = M.min(W - 24, 350 * M.max(1, k)), h = 520 * k, x = (W - w) / 2, y = hh + (room - h) / 2; L.card = [x, y, w, h]; L.pad = [x + 14, y + h - 14 - 286 * k, w - 28, 286 * k]; L.qx = W / 2; L.qw = w - 56; L.qh = 70 * k; L.qy = y + 66 * k; L.sh = 64 * k; L.sy = y + 164 * k; }
        const [px, py, pw, ph] = L.pad, g = 8, kw = (pw - 20 - g * 2) / 3, kh = (ph - 20 - g * 3) / 4; L.keys = PADS.map((n, i) => ({ n, x: px + 10 + (i % 3) * (kw + g), y: py + 10 + M.floor(i / 3) * (kh + g), w: kw, h: kh })).filter(k => k.n);
        L.sw = [W - 16 - 76, (hh - 38) / 2, 76, 38]; return L;
      },
      want() { return String(this.q.a * this.q.b); },
      slots(L) { const n = this.want().length, w = L.sh * .86, g = 12, x = L.qx - (n * w + (n - 1) * g) / 2; return Array.from({ length: n }, (_, i) => ({ x: x + i * (w + g), y: L.sy - L.sh / 2, w, h: L.sh })); },
      burst(X, Y, n, big = 1) { const C = look(), P = [C.gold, C.accent, C.brass, '#ffd9e4', '#fff3c9']; for (let i = 0; i < n; i++) G.pop(X, Y, (3 + R() * 6) * big, P[i % 5], i % 4 === 3 ? 'dot' : 'star'); },
      clack(k, P) { // each key has its own little voice: a plastic snap, a wooden bottom and the spring
        if (k === 'x') { S.wood(45, .34, P); S.tick(.3, 1300, P); S.tick(.2, 900, P, .045); S.puff(.08, 900, .12, P); return; }
        S.tick(.36, 2300 + k * 170, P); S.wood(55 + k * 1.5, .3, P); S.click(74 + +k, .2, P); S.tick(.13, 4600, P, .03);
      },
      press(k) {
        const L = this.lay(), K = L.keys.find(q => q.n === k), P = (K.x + K.w / 2) / L.W * 1.4 - .7; this.hot[k] = 1; this.clack(k, P); if (this.won > 0 || !this.q) return; if (this.oops > 0) { this.oops = this.shake = 0; this.typed = ''; } // typing again straight away is fine
        if (k === 'x') { this.typed = this.typed.slice(0, -1); return; }
        const w = this.want(); if (this.typed.length >= w.length) return; this.typed += k; this.pops[this.typed.length - 1] = 1; if (this.typed.length === w.length) this.typed === w ? this.right(L) : this.wrong(L);
      },
      right(L) {
        this.won = 1.05; const n = kept.stars, up = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n], P = [0, 4, 7, 12]; S.glass(81 + up % 12, .2, .1); P.forEach((v, i) => S.bell(69 + up + v, .15, i * .3 - .45, 2.6, .05 + i * .065)); for (let i = 0; i < 7; i++) S.tick(.1, 4200 + i * 520, R() * 1.6 - .8, .1 + i * .05);
        this.slots(L).forEach(s => this.burst(s.x + s.w / 2, s.y + s.h / 2, 12)); G.ring(L.qx, L.sy, 30, look().gold);
        const missed = this.miss > 0, v = kept.left.shift(); if (missed) kept.left.splice(M.min(4, kept.left.length), 0, v); // a tricky one comes round again soon
        kept.stars++; this.starHop = 1; if (kept.stars >= 10) { this.party = 1.7; this.won = 2.5; this.prize = 2.4; STATS.add('gold'); kept.stars = 0; this.shower = 0; [0, 4, 7, 11, 12, 16, 19, 24].forEach((v, i) => S.bell(69 + v, .15, i / 4 - .9, 3.6, .35 + i * .085)); } keep();
      },
      wrong(L) { this.oops = .62; this.shake = 1; this.miss++; S.wood(43, .5, -.1); S.wood(40, .42, .1, .11); S.tick(.25, 700, 0, .02); S.puff(.12, 320, .3); },
      flipSwitch(P) { kept.digital = !kept.digital; keep(); this.glow = 1; this.flip = M.max(this.flip, .3); S.tick(.42, 1500, P); S.wood(kept.digital ? 64 : 57, .4, P); S.tick(.34, 3300, P, .07); S.click(kept.digital ? 88 : 79, .28, P); if (kept.digital) { S.crush && S.crush([81, 88], 5, .09, P); } else S.bell(81, .15, P, 2.4); },
      down(p) {
        if (!this.q) return; const L = this.lay(), P = p.X / L.W * 1.4 - .7, [sx, sy, sw, sh] = L.sw; if (p.id === -9) return void this.chime(L, 0, 0);
        if (p.X > sx - 12 && p.Y < L.hh) { this.flipSwitch(P); return; }
        const K = L.keys.find(k => p.X >= k.x - 4 && p.X <= k.x + k.w + 4 && p.Y >= k.y - 4 && p.Y <= k.y + k.h + 4); if (K) { this.held.set(p.id, K.n); this.press(K.n); return; }
        if (p.Y < L.hh) { const s = this.starsAt(L), i = s.findIndex(q => M.abs(q[0] - p.X) < s.gap / 2); if (i < 0) return false; this.hops['s' + i] = 1; S.glass(81 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i], .13, P); S.tick(.2, 3800, P); return; }
        const i = (this.at || []).findIndex(q => M.abs(p.X - q[0]) < q[1] / 2 + 6 && M.abs(p.Y - L.qy) < L.qh * .7); if (i >= 0) return void this.chime(L, i, P);
        const s = this.slots(L).findIndex(q => p.X > q.x && p.X < q.x + q.w && p.Y > q.y && p.Y < q.y + q.h); if (s >= 0) { this.pops[s] = 1; S.tick(.3, 2000 + s * 500, P); S.wood(60 + s * 4, .25, P); return; } return false;
      },
      chime(L, i, P) { this.hops[i] = 1; S.click(72 + i * 3, .25, P); S.bell(69 + i * 4, .12, P, 2); },
      up(p) { const k = this.held.get(p.id); this.held.delete(p.id); if (k) S.tick(.14, k === 'x' ? 1700 : 3000 + k * 130, 0); },
      starsAt(L) { const a = 62, b = L.sw[0] - 20, gap = M.min(24, (b - a) / 9), x = (a + b) / 2 - gap * 4.5, o = Array.from({ length: 10 }, (_, i) => [x + i * gap, L.hh / 2]); o.gap = gap; return o; },
      ask(first) { const last = this.q && this.q.v; this.q = deal(last); this.typed = ''; this.miss = 0; this.pops = []; this.flip = G.still ? 0 : first ? .35 : .5; this.beat = 0; },
      draw(t, dt) {
        now = this; seen = performance.now(); if (!this.q) this.ask(1); const c = c0, C = look(), L = this.lay(), dig = kept.digital, { W, H, hh } = L, ease = (v, r) => M.max(0, v - dt * r);
        if (this.won > 0 && (this.won -= dt) <= 0) { this.won = 0; this.ask(); } if (this.oops > 0 && (this.oops -= dt) <= 0) { this.oops = 0; this.typed = ''; }
        this.shake = ease(this.shake, 2.6); this.starHop = ease(this.starHop, 2); this.glow = ease(this.glow, 2); for (const k in this.hot) this.hot[k] = [...this.held.values()].includes(k) ? 1 : ease(this.hot[k], 6); for (const k in this.hops) this.hops[k] = ease(this.hops[k], 2.2); this.slide += ((dig ? 1 : 0) - this.slide) * M.min(1, dt * 16);
        if (this.flip > 0) { this.flip = ease(this.flip, 1); this.beat -= dt; if (this.beat <= 0) { this.beat = .055; this.any = [0, 1, 2, 3].map(() => rnd(10)); S.tick(.15, 1500 + R() * 900, R() - .5); } } // the digits rattle round like an old station board
        if (this.party > 0) { this.party -= dt; this.shower -= dt; if (this.shower <= 0) { this.shower = .11; this.burst(W * (.12 + R() * .76), hh + R() * (H - 92 - hh) * .8, G.still ? 3 : 10, 1.3); S.tick(.12, 3500 + R() * 4000, R() * 1.6 - .8); } }
        c.save(); c.fillStyle = C.bg; c.fillRect(-W, -H, W * 3, H * 3);
        // ---- the bar: a times sign, ten little stars to earn, and the switch
        c.fillStyle = C.surface; c.fillRect(-W, -H, W * 3, H + hh); c.fillStyle = C.line; c.fillRect(-W, hh, W * 3, 1); cross(c, 32, hh / 2, 8.5, 3.6, C.accent, dig);
        const L0 = this.starsAt(L); L0.forEach(([x, y], i) => { const lit = i < kept.stars || this.party > 0, h = this.hops['s' + i] || 0, z = M.max(h, i === kept.stars - 1 ? this.starHop : 0, this.party > 0 ? .5 + .5 * M.sin(t * 9 - i * .8) : 0); spark(c, x, y - M.sin(z * M.PI) * 5, M.min(8.4, L0.gap * .43) * (1 + z * .35)); if (lit) { c.fillStyle = C.gold; c.fill(); } c.strokeStyle = lit ? C.brass : C.muted; c.globalAlpha = lit ? 1 : .5; c.lineWidth = 1.2; c.lineJoin = 'round'; c.stroke(); c.globalAlpha = 1; });
        const [sx, sy, sw, sh] = L.sw, s = this.slide; box(c, sx, sy, sw, sh, sh); c.fillStyle = C.sunk; c.fill(); c.globalAlpha = s; c.fillStyle = C.accent; c.fill(); c.globalAlpha = 1; c.strokeStyle = s > .5 ? C.accent : C.line; c.lineWidth = 1; c.stroke();
        inked(c, 3, sx + sh / 2 + 2, sy + sh / 2, 22, C.accent); digital(c, 3, sx + sw - sh / 2 - 1, sy + sh / 2, 19, C.on, .09);
        const kx = sx + sw - sh / 2 - (sw - sh) * s, kr = sh / 2 - 3.5; c.beginPath(); c.arc(kx, sy + sh / 2 + 1.2, kr, 0, G.TAU); c.fillStyle = C.shade; c.fill(); c.beginPath(); c.arc(kx, sy + sh / 2, kr, 0, G.TAU); c.fillStyle = C.knob; c.fill();
        // ---- the card
        const [x, y, w, h] = L.card; box(c, x, y, w, h, 18); c.fillStyle = C.surface; c.fill(); c.strokeStyle = C.line; c.lineWidth = 1; c.stroke();
        const Q = [...String(this.q.a)].map(Number).concat(-1, [...String(this.q.b)].map(Number)); let qh = L.qh, wd; const gap = () => qh * (dig ? .16 : .2), size = () => { wd = Q.map(d => d < 0 ? qh * 1.1 : wide(d, qh, dig)); return wd.reduce((a, b) => a + b, 0) + gap() * (Q.length - 1); }, tot = size(); if (tot > L.qw) { qh *= L.qw / tot; size(); }
        let X = L.qx - (wd.reduce((a, b) => a + b, 0) + gap() * (Q.length - 1)) / 2, n = 0; this.at = [];
        Q.forEach((d, i) => { const cx = X + wd[i] / 2, z = this.hops[i] || 0, Y = L.qy - M.sin(z * M.PI) * qh * .16 - (this.won > 0 && !G.still ? M.max(0, M.sin((1.05 - this.won) * 9 - i * .7)) * qh * .07 : 0); this.at.push([cx, wd[i]]); if (d < 0) cross(c, cx, L.qy, qh * .2, qh * .085, C.accent, dig); else { const sh = this.flip > 0 && this.any ? this.any[n % 4] : d; n++; c.globalAlpha = this.flip > 0 ? .55 : 1; glyph(c, sh, cx, Y, qh, C.ink, dig); c.globalAlpha = 1; } X += wd[i] + gap(); });
        // ---- the slots
        const off = this.shake > 0 && !G.still ? M.sin(this.shake * 22) * 6 * this.shake : 0, want = this.want(), ok = this.won > 0;
        this.slots(L).forEach((q, i) => { this.pops[i] = ease(this.pops[i] || 0, 4); const d = this.typed[i], z = 1 + M.sin(this.pops[i] * M.PI) * .08; c.save(); c.translate(q.x + q.w / 2 + off, q.y + q.h / 2); c.scale(z, z); box(c, -q.w / 2, -q.h / 2, q.w, q.h, 12); c.fillStyle = ok ? C.accent : C.bg; c.fill(); c.strokeStyle = d != null ? C.accent : C.line; c.lineWidth = 1.5; c.stroke(); const fit = v => dig ? q.h * .58 : M.min(q.h * .62, (q.w - 12) / ((ARK[v].b[2] - ARK[v].b[0]) / 560));
          if (d != null) { c.globalAlpha = this.oops > 0 ? M.min(1, this.oops * 2.4) : 1; glyph(c, +d, 0, 0, fit(+d), ok ? C.on : C.ink, dig, ok ? .08 : .04); } else if (this.miss > 1 && !this.oops) { c.globalAlpha = .3; glyph(c, +want[i], 0, 0, fit(+want[i]), C.accent, dig, 0); } // stuck twice: the answer shows through, to trace over
          else if (i === this.typed.length && !this.oops) { c.globalAlpha = .35 + .35 * M.sin(t * 4); c.fillStyle = C.accent; c.fillRect(-q.w * .18, q.h * .28, q.w * .36, 2.5); } c.restore(); });
        // ---- the keypad
        box(c, ...L.pad, 14); c.fillStyle = C.sunk; c.fill();
        for (const k of L.keys) { const v = this.hot[k.n] || 0, dy = v * 2.5, col = v > .35 ? C.on : C.ink, mx = k.x + k.w / 2, my = k.y + k.h / 2 + dy; box(c, k.x, k.y + 1.6, k.w, k.h, 9); c.fillStyle = C.line; c.fill(); box(c, k.x, k.y + dy * .6, k.w, k.h, 9); c.fillStyle = v > .35 ? C.accent : C.surface; c.fill();
          if (k.n !== 'x') { const d = +k.n, u = M.min(k.h * .56, 36); glyph(c, d, mx, my, dig ? u : M.min(u, (k.w - 20) / ((ARK[d].b[2] - ARK[d].b[0]) / 560)), col, dig); }
          else { const r = M.min(k.h * .19, 11); c.strokeStyle = col; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(mx - r * 1.8, my); c.lineTo(mx - r * .8, my - r); c.lineTo(mx + r * 1.5, my - r); c.lineTo(mx + r * 1.5, my + r); c.lineTo(mx - r * .8, my + r); c.closePath(); c.moveTo(mx - r * .15, my - r * .42); c.lineTo(mx + r * .7, my + r * .42); c.moveTo(mx + r * .7, my - r * .42); c.lineTo(mx - r * .15, my + r * .42); c.stroke(); } }
        if (this.prize > 0) { // the special star swells up, twirls, then dives into the star button on its way to the collection
          const was = this.prize; this.prize = ease(was, 1); const a = 2.4 - this.prize, up = M.min(1, a / .55), out = M.max(0, (a - 1.75) / .65), e = 1 - (1 - up) ** 3 * M.cos(up * 7), o = out * out, y0 = hh + (H - 92 - hh) * .45, big = M.min(W, H) * .21;
          c.globalAlpha = M.min(1, up * 3) * (1 - M.max(0, out - .85) / .15); c.save(); c.translate(W / 2, y0 + (H - 52 - y0) * o); if (!G.still) c.rotate((1 - up) * -2.4 + o * 5); window.goldStar(c, 0, 0, M.max(1, big * e * (1 - o * .82)), t); c.restore(); c.globalAlpha = 1;
          if (was > .06 && this.prize <= .06) { this.burst(W / 2, H - 52, 14); S.glass(93, .2, 0); S.wood(69, .3, 0); S.tick(.3, 3600, 0); }
        }
        c.restore();
      }
    };
  };
})();
