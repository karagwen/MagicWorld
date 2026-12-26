// Kyle escapes. Every so often he bolts out of his world and tears back and forth across whichever one you are in, shouting, until you tap him.
window.makeRunaway = G => {
  const { ctx, img, pop } = G, { R } = S, M = Math, TAU = M.PI * 2;
  const PARTS = ['kyLegL', 'kyLegR', 'kyArmL', 'kyArmR', 'kyBody', 'kyHead'], edge = {};
  // mostly 5 to 15 minutes apart; about one time in five he is extra mischievous and it is sooner
  const nap = () => 60 * (M.random() < .8 ? R(5, 15) : R(1, 5));
  const K = { mode: 'home', wait: nap(), dir: 1, x: 0, y: 0, ph: 0, hop: 0, vh: 0, said: 0, quiet: 0, dust: [], c: 0 };
  const dealer = { lastv: -9 };
  function outline(n) { // a white paper edge, so his pencil lines show up on any colour
    if (edge[n]) return edge[n]; const q = CUTS[n], p = 16, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = q.w + 2 * p; c.height = q.h + 2 * p;
    for (const r of [13, 7]) for (let i = 0; i < 20; i++) x.drawImage(img(n), p + M.cos(i / 20 * TAU) * r, p + M.sin(i / 20 * TAU) * r);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fffdf8'; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 3; i++) x.drawImage(c, 0, 0); // solid, not see-through
    return edge[n] = { c, p };
  }
  const size = () => { const { W, H } = G.size(); return M.min(W * .5, H * .34, 330) / 490; };
  function fig(x, y, z, face, ph, run, spin, sq, mad) {
    const s = M.sin(ph), roll = s * (.07 + .17 * run), arm = M.sin(ph * 1.55);
    const P = [[293, 1036, s * .55 * run], [500, 1078, -s * .55 * run], [312, 1028, arm * .5], [504, 1076, M.cos(ph * 1.35 + 1) * .5], [0, 0, 0], [392, 990, -roll * .7 + M.sin(mad * 38) * .06]];
    ctx.save(); ctx.translate(x, y); if (spin) { ctx.translate(0, -240 * z); ctx.rotate(spin); ctx.translate(0, 240 * z); }
    ctx.scale(z * face, z * sq); ctx.rotate(roll + .2 * run); ctx.translate(-392, -1330);
    for (const pass of [0, 1]) PARTS.forEach((n, i) => { const q = CUTS[n], [px, py, r] = P[i]; ctx.save(); ctx.translate(px, py); ctx.rotate(r); ctx.translate(-px, -py); if (pass) ctx.drawImage(img(n), q.x, q.y, q.w / q.k, q.h / q.k); else { const o = outline(n); ctx.drawImage(o.c, q.x - o.p / q.k, q.y - o.p / q.k, o.c.width / q.k, o.c.height / q.k); } ctx.restore(); });
    ctx.restore();
  }
  const pan = x => M.max(-.8, M.min(.8, x / G.size().W * 1.6 - .8));
  const say = () => { K.said = 1; const kyle = G.kyleScene(); K.quiet = (kyle && S.kyleSay(kyle.deal.call(dealer), pan(K.x))) || 0; };
  function enter() { // from one side, at a new height every time
    const { W, H } = G.size(), z = size(); K.mode = 'run'; K.said = 0; K.m = 270 * z; K.x = K.dir > 0 ? -K.m : W + K.m; K.y0 = R(M.min(H * .5, 560 * z), H - 105); K.y = K.y0; K.v = (W + 2 * K.m) / M.max(2.3, M.min(3.6, 1.7 + W / 620)); K.wv = R(0, 6); K.hop = K.vh = 0; K.nh = R(.5, 1.6);
  }
  return {
    K,
    out: () => K.mode !== 'home' && K.mode !== 'caught',
    left() { if (K.mode === 'caught') { K.mode = 'home'; K.wait = nap(); } if (K.mode === 'home') return; K.mode = 'gap'; K.dir = M.random() < .5 ? -1 : 1; K.wait = R(.9, 2.6); K.quiet = 0; K.dust = []; }, // you changed worlds: he turns up there too
    hit(x, y) { if (K.mode !== 'run') return false; const z = size(), X = (x - K.x - K.dir * 14) / M.max(66, 235 * z), Y = (y - K.y + K.hop + 235 * z) / M.max(110, 330 * z); return X * X + Y * Y < 1; },
    grab() { // got him! back to your own world, Kyle
      STATS.add('kyle');
      const { W } = G.size(), z = size(), P = pan(K.x), cy = K.y - K.hop - 240 * z; K.mode = 'caught'; K.c = 0; K.cx = K.x; K.cy = K.y - K.hop; K.cd = K.x > W / 2 ? -1 : 1; S.kyleShush();
      S.thump(.6, 78); S.click && S.click(74, .4, P); S.wood(43, .4, P); S.puff(.32, 1500, .7, P); S.grumble(1, .34, P); [0, 4, 7, 12, 16, 19].forEach((n, i) => S.bell(69 + n, .14, P * (1 - i / 6), 2.4, .1 + i * .065));
      pop(K.x, cy, 20, '#fffaf2'); for (let i = 0; i < 14; i++) pop(K.x + R(-40, 40), cy + R(-50, 50), R(4, 10), ['#fff', '#ffe45c', '#ff9ecb', '#8fe0cf'][i % 4], 'star');
    },
    tick(real, dt, t, inKyle, ready) {
      const { W, H } = G.size(), z = size(); if (!ready) return; K.quiet = M.max(0, K.quiet - dt);
      if (K.mode === 'home') { K.wait -= real; if (K.wait > 0 || G.busy()) return;
        if (!inKyle) { K.dir = M.random() < .5 ? -1 : 1; enter(); }
        else { const s = G.kyleScene(); enter(); K.x = s.x == null ? W / 2 : M.max(0, M.min(W, s.x)); K.dir = K.x > W / 2 ? 1 : -1; K.y = K.y0 = s.y || K.y0; K.v *= 1.15; S.kyleShush(); } // you saw him go!
      }
      if (K.mode === 'gap') { if (inKyle) return; K.wait -= dt; if (K.wait > 0) return; enter(); }
      if (K.mode === 'run') {
        const s0 = M.sin(K.ph); K.x += K.dir * K.v * dt; K.ph += dt * 15; const s = M.sin(K.ph), on = K.x > -20 && K.x < W + 20; K.y = M.min(H - 95, K.y0 + M.sin(t * 2.6 + K.wv) * 26 * z * 2);
        if (!K.said && on && K.quiet <= 0) say();
        K.nh -= dt; if (K.nh < 0 && K.hop <= 0) { K.nh = R(.9, 2.2); K.vh = R(420, 640); }
        if (K.hop > 0 || K.vh > 0) { K.hop += K.vh * dt * z * 2; K.vh -= 2100 * dt; if (K.hop <= 0) { K.hop = K.vh = 0; if (on) S.wood(40, .2, pan(K.x)); } }
        else if (on && s0 * s < 0) { S.tick(.15, s > 0 ? 1500 : 1150, pan(K.x)); S.wood(s > 0 ? 55 : 51, .07, pan(K.x)); K.dust.push({ x: K.x - K.dir * 60 * z, y: K.y, a: 1, r: R(-.5, .5) }); }
        if (K.dir > 0 ? K.x > W + K.m : K.x < -K.m) { K.mode = 'gap'; K.wait = 1; K.dir *= -1; } // one second, then back the other way
      }
      ctx.save(); ctx.lineCap = 'round'; K.dust = K.dust.filter(q => { q.a -= dt * 2.4; if (q.a <= 0) return false; ctx.globalAlpha = q.a * .75; ctx.strokeStyle = inKyle ? '#777' : '#fffaf2'; ctx.lineWidth = 7 * z; for (let i = 0; i < 3; i++) { const l = (30 + i * 12) * z, X = q.x - K.dir * (1 - q.a) * 80 * z, Y = q.y - (6 + i * 17) * z; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - K.dir * l, Y - (i * 7 + q.r * 12) * z); ctx.stroke(); } return true; }); ctx.restore();
      if (K.mode === 'run') fig(K.x, K.y - K.hop - M.abs(M.cos(K.ph)) * 26 * z, z, K.dir, K.ph, 1, 0, K.hop > 0 ? 1.06 : 1 - .05 * M.abs(M.sin(K.ph)), t);
      if (K.mode === 'caught') { // squashed for a blink, then flung home, spinning and shrinking to nothing
        K.c += dt; const a = M.min(1, K.c / .16), b = M.max(0, (K.c - .16) / .95); if (b >= 1) { pop(K.lx, K.ly, 9, '#fff', 'star'); S.glass(93, .16, pan(K.lx)); K.mode = 'home'; K.wait = nap(); return; }
        const e = b * b, X = K.cx + (W / 2 - K.cx) * .7 * b, Y = K.cy - M.sin(b * M.PI * .62) * H * .34 - e * 40, q = z * (1 - e * .97); K.lx = X; K.ly = Y - 240 * q;
        fig(X, Y, q, K.dir, K.ph + K.c * 26, 1, K.cd * b * 11, b ? 1 : 1 - .42 * M.sin(a * M.PI), t);
      }
    }
  };
};
