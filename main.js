// Stage: background, drifting dust, travel between drawings, pointers.
{
  const cv = document.getElementById('c'), ctx = cv.getContext('2d'), TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imgs = {}, shades = {}, tints = new Map();
  let W = 1, H = 1, dpr = 1, cur = 0, old = -1, go = 1, last = 0, t = 0, fx = [], px = 0, py = 0, frameDt = .016;
  const mats = [];
  let fresh = true;

  const img = n => imgs[n];
  function sheet(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }
  function shadow(n) {
    return shades[n] || (shades[n] = sheet(CUTS[n].w >> 1, CUTS[n].h >> 1, x => { x.drawImage(imgs[n], 0, 0, x.canvas.width, x.canvas.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(30,12,60,.22)'; x.fillRect(0, 0, 9999, 9999); }));
  }
  function tint(n, col, mode) {
    const k = n + col + mode; let c = tints.get(k);
    if (c) { tints.delete(k); tints.set(k, c); return c; }
    c = sheet(CUTS[n].w, CUTS[n].h, x => { x.drawImage(imgs[n], 0, 0); x.globalCompositeOperation = mode; x.fillStyle = col; x.fillRect(0, 0, 9999, 9999); if (mode !== 'source-in') { x.globalCompositeOperation = 'destination-in'; x.drawImage(imgs[n], 0, 0); } });
    tints.set(k, c); if (tints.size > 24) tints.delete(tints.keys().next().value);
    return c;
  }
  // draw with the paper-shadow offset, always falling the same way on screen
  function shift(f) { const m = ctx.getTransform(), o = Math.min(W, H) * .014 * dpr; ctx.save(); ctx.setTransform(m.a, m.b, m.c, m.d, m.e + o * .6, m.f + o); f(); ctx.restore(); }
  function D(n, o = {}) {
    const m = CUTS[n], w = m.w / m.k, h = m.h / m.k;
    if (o.sh !== 0 && o.sh !== false) shift(() => ctx.drawImage(shadow(n), m.x, m.y, w, h));
    if (!o.only) ctx.drawImage(o.tint || imgs[n], m.x, m.y, w, h);
  }
  const toScreen = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(mats[cur]); return [p.x / dpr, p.y / dpr]; };
  const pop = (x, y, r, c, k) => { const an = Math.random() * TAU, v = 50 + Math.random() * 190; fx.push(k ? { k, x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 50, r, w: Math.random() * TAU, c, a: 1 } : { k: 'ring', x, y, r, c, a: 1, flat: 1 }); }; // straight in screen pixels
  function ring(x, y, r, c, flat = 1) { if (!mats[cur]) return; const [a, b] = toScreen(x, y); fx.push({ k: 'ring', x: a, y: b, r: r * fit(cur), c, a: 1, flat }); }
  function spark(x, y, c, kind) { if (!mats[cur] || fx.length > 90) return; const [a, b] = toScreen(x, y), an = Math.random() * TAU, v = 50 + Math.random() * 190; fx.push({ k: kind, x: a, y: b, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 50, r: 4 + Math.random() * 7, c, a: 1, w: Math.random() * 6 }); }
  function view() { const m = mats[cur]; if (!m) return { x0: -1e4, x1: 1e4, y0: -1e4, y1: 1e4 }; const i = m.inverse(), a = new DOMPoint(0, 0).matrixTransform(i), b = new DOMPoint(W * dpr, H * dpr).matrixTransform(i); return { x0: a.x, y0: a.y, x1: b.x, y1: b.y }; }

  // the turning moth: loaded quietly after start-up
  let moth = null;
  function loadMoth() {
    const s = document.createElement('script'); s.src = 'moth.js' + (window.VER || '');
    s.onload = () => { const A = window.MOTH, im = f => new Promise(r => { const i = new Image(); i.onload = () => r({ x: f.x, y: f.y, w: f.w, h: f.h, i }); i.src = f.src; });
      Promise.all([Promise.all(A.frames.map(im)), Promise.all(A.green.map(im))]).then(([frames, green]) => { moth = { k: A.k, frames, green }; window.MOTH = null; }); };
    document.body.append(s);
  }
  let chess = null; // the glitter boards, fetched the same way
  function loadChess() {
    const s = document.createElement('script'); s.src = 'chess.js' + (window.VER || '');
    s.onload = () => { const A = window.CHESS, im = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; }), n = Object.keys(A.boards);
      Promise.all([im(A.sky), ...n.map(k => im(A.boards[k]))]).then(([sky, ...b]) => { chess = { ...A, sky, boards: Object.fromEntries(n.map((k, i) => [k, b[i]])) }; window.CHESS = null; }); };
    document.body.append(s);
  }
  const G = { still, pop, chess: () => chess, grain: () => grain, moth: () => moth, size: () => ({ W, H }), D, tint, img, ctx, ring, spark, view, shift, shadow, TAU };
  let ran = null, awake = false; G.kyleOut = () => !!ran && ran.out(); G.kyleScene = () => scenes.find(s => s.kyle); G.busy = () => pts.size > 0 || !awake || !!(map && map.isOpen());
  let scenes = []; const worlds = () => window.makeScenes(G).filter(s => !s.off); // off: 1 tucks a world away for now
  const fit = i => { const b = scenes[i].box; if (scenes[i].full) return 1; return Math.min(W * .86 / b[2], (H - 130) * .82 / b[3]); };

  function starPath(x, r, q = .4, n = 4) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, R = i % 2 ? r * q : r; x.lineTo(Math.cos(a) * R, Math.sin(a) * R); } x.closePath(); }
  const dust = Array.from({ length: 64 }, (_, i) => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: .25 + Math.random() * .75, k: i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0, p: Math.random() * TAU }));
  let grain;

  function bg(i, al) {
    const s = scenes[i], g = ctx.createRadialGradient(W * .42, H * .36, 0, W * .5, H * .5, Math.hypot(W, H) * .62);
    g.addColorStop(0, s.bg[0]); g.addColorStop(1, s.bg[1]); ctx.globalAlpha = al; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
  // the strip behind the phone's clock takes the page's own colour, so the page wears the colour at the top of the world
  const rgb = h => [1, 3, 5].map(i => parseInt(h.length < 5 ? h[(i + 1) / 2] + h[(i + 1) / 2] : h.slice(i, i + 2), 16)), themed = document.querySelector('meta[name=theme-color]'), dab = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); let worn = '', dabbed = 0, sky = null; dab.canvas.width = 9; dab.canvas.height = 1;
  function topOf(i) { // where the background's gradient has got to at the top middle of the screen
    const [a, b] = scenes[i].bg.map(rgb), R1 = Math.hypot(W, H) * .62, X = W * .08, Y = -H * .36, cx = W * .08, cy = H * .14, A = cx * cx + cy * cy - R1 * R1, B = X * cx + Y * cy, k = Math.min(1, (B - Math.sqrt(B * B - A * (X * X + Y * Y))) / A); return a.map((v, j) => v + (b[j] - v) * k);
  }
  // Safari sometimes misses a change, or keeps a colour it saw while the map was open (which is also why nothing full-screen is position:fixed). So: fewer changes on the way, and once it has settled the page says its colour again, twice, one invisible shade apart
  let strip = themed, due = [], said = 0, odd = 0;
  function say(c) { const s = 'rgb(' + c.join(', ') + ')'; document.documentElement.style.backgroundColor = document.body.style.backgroundColor = s; const m = document.createElement('meta'); m.name = 'theme-color'; m.content = s; strip.replaceWith(m); strip = m; }
  function wear(e) {
    let c;
    if (go < 1 && old >= 0) { const a = sky || topOf(old), b = topOf(cur); c = a.map((v, j) => v + (b[j] - v) * e); dabbed = 0; }
    else if (!scenes[cur].own) { sky = null; c = topOf(cur); }
    else { // it paints its own sky: look at what is really there, now and then
      if (t < dabbed && sky) return; dabbed = t + .3; dab.drawImage(cv, 0, 0, cv.width, Math.max(1, 6 * dpr), 0, 0, 9, 1); const d = dab.getImageData(0, 0, 9, 1).data, L = []; for (let i = 0; i < 9; i++) L.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
      c = sky = L.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2])[4];
    }
    c = c.map(Math.round); const s = c.join(), now = performance.now(); if (s !== worn) { if (go < 1 && now - said < 70) return; worn = s; said = now; odd = 0; say(c); due = [now + 260, now + 1300]; } else if (due.length && now > due[0]) { due.shift(); odd ^= 1; say([c[0], c[1], c[2] + (odd ? c[2] > 127 ? -1 : 1 : 0)]); }
  }
  function world(i, z, dt) {
    const s = scenes[i], b = s.box, k = fit(i) * z;
    if (s.full) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(Math.max(1, z), Math.max(1, z)); ctx.translate(-W / 2, -H / 2); mats[i] = ctx.getTransform(); s.draw(t, dt); ctx.restore(); return; }
    ctx.save();
    const fy = still || s.calm ? 0 : Math.sin(t * .75 + i) * 7;
    ctx.translate(W / 2, (H - 92) / 2 + 8 + fy); ctx.scale(k, k); ctx.translate(-b[0], -b[1]);
    mats[i] = ctx.getTransform(); s.draw(t, dt);
    ctx.restore();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.033, Math.max(.001, (now - last) / 1000 || .016)), real = Math.min(1, Math.max(0, (now - last) / 1000 || 0)); last = now; t += dt; frameDt = dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (go < 1) go = Math.min(1, go + dt / (still ? .35 : 1.15));
    if (!fresh && go >= .5) { scenes[old] = worlds()[old]; fresh = true; } // a drawing resets once out of sight
    const e = go < .5 ? 4 * go ** 3 : 1 - (-2 * go + 2) ** 3 / 2;
    if (old >= 0 && go < 1) { bg(old, 1); bg(cur, e); } else bg(cur, 1);
    // dust
    const rush = go < 1 && !still ? Math.sin(go * Math.PI) * 1.5 : 0;
    const clean = go < 1 && old >= 0 ? (scenes[cur].clean ? 1 - e : scenes[old].clean ? e : 1) : scenes[cur].clean ? 0 : 1; // no dust on a pure white page
    ctx.fillStyle = '#fffaf2';
    const own = go >= 1 && scenes[cur].own; // this scene paints its whole sky itself
    if (clean > 0 && !own) for (const d of dust) {
      d.z += dt * (.012 + rush * d.z); if (d.z > 1.5) { d.z = .22; d.x = Math.random() * 2 - 1; d.y = Math.random() * 2 - 1; }
      const x = W / 2 + d.x * W * .62 * d.z - (px - .5) * 26 * d.z, y = H / 2 + d.y * H * .62 * d.z - (py - .5) * 26 * d.z, r = d.z * (d.k ? 7 : 2.4);
      ctx.globalAlpha = clean * Math.min(1, (d.z - .2) * 2) * (.42 + .3 * Math.sin(t * 1.3 + d.p)) * Math.min(1, (1.5 - d.z) * 5);
      ctx.save(); ctx.translate(x, y);
      if (d.k === 1) { starPath(ctx, r, .3); ctx.fill(); } else if (d.k === 2) { ctx.lineWidth = 1.4; ctx.strokeStyle = '#fffaf2'; ctx.beginPath(); ctx.arc(0, 0, r * .6, 0, TAU); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    const gr = go < 1 && old >= 0 ? (scenes[cur].own ? 1 - e : scenes[old].own ? e : 1) : 1; // paper grain melts away on the way into a plain sky
    if (grain && !own && gr > 0) { ctx.globalAlpha = .5 * gr; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = grain; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (go < 1 && old >= 0) {
      if (go < .5) slide(old, still ? 1 : 1 + e * 2.4, 1 - go * 2, dt); else slide(cur, still ? 1 : .25 + .75 * (1 - (2 - go * 2) ** 3), Math.min(1, (go - .5) * 3), dt);
    } else world(cur, 1, dt);
    fx = fx.filter(f => {
      f.a -= dt * (f.k === 'ring' ? 1.1 : .9); if (f.a <= 0) return false;
      ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = f.a;
      if (f.k === 'ring') { f.r += dt * 130; ctx.strokeStyle = f.c; ctx.lineWidth = 1 + 3 * f.a; ctx.beginPath(); ctx.ellipse(0, 0, f.r, f.r * f.flat, 0, 0, TAU); ctx.stroke(); }
      else { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 1.5; f.vy *= 1 - dt * 1.5; ctx.rotate(f.w + t); ctx.fillStyle = f.c; if (f.k === 'star') starPath(ctx, f.r * 1.4, .4, 5); else if (f.k === 'px') { ctx.beginPath(); ctx.rotate(-f.w - t); const q = Math.ceil(f.r / 3) * 4; ctx.rect(-q / 2, -q / 2, q, q); } else if (f.k === 'heart') { const r = f.r; ctx.beginPath(); ctx.moveTo(0, r); ctx.bezierCurveTo(-r * 2, -r * .4, -r * .7, -r * 1.5, 0, -r * .4); ctx.bezierCurveTo(r * .7, -r * 1.5, r * 2, -r * .4, 0, r); } else { ctx.beginPath(); ctx.arc(0, 0, f.r * .6, 0, TAU); } ctx.fill(); }
      ctx.restore(); return true;
    });
    if (ran) ran.tick(real, dt, t, !!scenes[cur].kyle, go >= 1); // Kyle on the loose, in front of everything
    wear(e);
    PEDAL.show(PEDAL.isOn() || (go >= 1 && !!scenes[cur].pedal)); PEDAL.tick(); // once switched on, it comes along to every world
    CAMERA.show(go >= 1 && !!scenes[cur].camera && !(map && map.isOpen()), scenes[cur].at);
    ACCOUNT.on(go >= 1 && !!scenes[cur].account && !(map && map.isOpen()));
  }
  // scenes set their own alpha while drawing, so fade by veiling with the background
  function slide(i, z, al, dt) {
    const e = 1 - al;
    world(i, z, dt);
    if (e > .01) { ctx.save(); ctx.globalAlpha = e; if (go < .5) bg(old, e); else bg(cur, e); ctx.restore(); }
  }

  const pts = new Map();
  function mk(e, kind) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = mats[cur]; if (!m) return null;
    const q = new DOMPoint(x * dpr, y * dpr).matrixTransform(m.inverse()), a = pts.get(e.pointerId);
    px = x / W; py = y / H;
    return { x: q.x, y: q.y, sx: x / W, sy: y / H, X: x, Y: y, id: e.pointerId, down: kind === 'down' || !!a, dx: a ? q.x - a.x : 0, dy: a ? q.y - a.y : 0 };
  }
  function space(p) { // touching empty space: a soft tap and a ripple
    fx.push({ k: 'ring', x: p.X, y: p.Y, r: 4, c: '#fffaf2', a: .9, flat: 1 });
    S.tick(.16, 1200 + (1 - p.sy) * 2600, p.sx * 1.4 - .7); S.bell(S.root + 24 + [0, 2, 4, 7, 9][Math.floor(p.sx * 4.99)], .05, p.sx * 1.4 - .7, 2);
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); S.boot(); awake = true; if (e.isPrimary) lost(); if (go < .8) return; const p = mk(e, 'down'); if (!p) return; if (ran && go >= 1 && ran.hit(p.X, p.Y)) return ran.grab(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, p); if (scenes[cur].down(p) === false) space(p); });
  cv.addEventListener('pointermove', e => { if (go < .8) return; const p = mk(e); if (!p) return; if (p.down) pts.set(e.pointerId, p); scenes[cur].move && scenes[cur].move(p); });
  const end = e => { S.boot(); if (!pts.has(e.pointerId)) return; const p = mk(e) || pts.get(e.pointerId); pts.delete(e.pointerId); scenes[cur].up && scenes[cur].up(p); };
  // a phone sometimes forgets to say that a finger has gone (a screenshot, a swipe off the edge), so nothing may stay held down for ever
  const lost = () => { for (const [id, p] of [...pts]) { pts.delete(id); scenes[cur].up && scenes[cur].up(p); } };
  for (const n of ['touchend', 'touchcancel']) cv.addEventListener(n, e => { if (!e.touches.length) setTimeout(() => { if (!fingers) lost(); }, 60); });
  let fingers = 0; for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => { fingers = e.touches.length; }, { capture: true, passive: true });
  addEventListener('blur', lost); document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['touchstart', 'touchmove']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
  for (const n of ['touchend', 'click']) addEventListener(n, () => S.boot(), true);
  document.addEventListener('gesturestart', e => e.preventDefault());

  function step(d) {
    if (go < .75) return;
    S.boot(); S.hush(); CAMERA.leave(); pts.clear(); fx = [];
    old = cur; cur = (cur + d + scenes.length * 2) % scenes.length;
    go = 0; fresh = false; awake = true; if (ran) ran.left();
    S.root = scenes[cur].root; S.rootTo(scenes[cur].root); S.aside(() => { S.puff(.13, 700, 1);
    [0, 7, 12, 16].forEach((n, i) => S.bell(scenes[cur].root + 12 + n, .1, i / 2 - .75, 3, .12 + i * .09)); });
  }
  S.rootTo = S.root; S.root = 57;
  const btn = document.getElementById('next');
  const next = () => { step(1); if (!still && btn.firstChild.animate) btn.firstChild.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(110deg) scale(.8)', offset: .3 }, { transform: 'rotate(360deg) scale(1)' }], { duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)' }); };
  function goTo(i) { if (go < .75) return void setTimeout(goTo, 60, i); if (i !== cur) step(i - cur); }
  let map = null;
  addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === cv && !e.repeat) { S.boot(); if (ran && ran.K.mode === 'run') return ran.grab(); const b = scenes[cur].box, f = scenes[cur].full, p = { x: f ? W / 2 : b[0], y: f ? H / 2 : b[1], sx: .5, sy: .5, X: W / 2, Y: H / 2, id: -9, down: true, dx: 0, dy: 0 }; scenes[cur].down(p); }
  });
  addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === cv && scenes[cur].up) scenes[cur].up({ id: -9, x: 0, y: 0, sx: .5, sy: .5 }); });
  function size() { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  addEventListener('resize', size); size();

  Promise.all(Object.keys(CUTS).map(n => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = CUTS[n].src; imgs[n] = i; }))).then(() => {
    ran = window.makeRunaway(G); map = window.makeMap(G, { scenes: () => scenes, cur: () => cur, go: goTo, next }); scenes = worlds(); S.root = scenes[0].root;
    const im = new Image(); im.alt = ''; im.src = CUTS.star.src; btn.append(im);
    grain = ctx.createPattern(sheet(160, 160, x => { const d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = 90 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }), 'repeat');
    requestAnimationFrame(frame); setTimeout(loadMoth, 600); setTimeout(loadChess, 600);
  });
}
