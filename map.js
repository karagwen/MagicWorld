// Hold the star: a grid of little round windows pops up, one per world, each with a detail of its drawing. Slide up, let go, and off you go.
window.makeMap = (G, api) => {
  const M = Math, TAU = M.PI * 2, btn = document.getElementById('next'), box = document.createElement('div'), still = G.still;
  box.id = 'map'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'All worlds'); box.inert = true; document.body.insertBefore(box, btn);
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36]; let cells = [], open = false, stick = false, hot = -1, timer = 0, press = null, slid = false, cell = 80;
  function paint(c, s, t) { // one window
    const S2 = 192, x = c.getContext('2d'), h = S2 / 2; c.width = c.height = S2; x.save(); x.beginPath(); x.arc(h, h, h + 2, 0, TAU); x.clip();
    const g = x.createRadialGradient(h * .8, h * .7, 0, h, h, h * 1.15); g.addColorStop(0, s.bg[0]); g.addColorStop(1, s.bg[1]); x.fillStyle = g; x.fillRect(0, 0, S2, S2);
    if (s.icon) s.icon(x, h, t); else if (s.peek && !(s.kyle && G.kyleOut())) { const [names, X, Y, r] = s.peek, F = names === 'moth' ? G.moth() : null; x.imageSmoothingQuality = 'high'; x.translate(h, h); x.scale(h / r, h / r); x.translate(-X, -Y); // Kyle's window is empty while he is on the run
      if (names === 'moth') { if (F) x.drawImage(F.frames[0].i, 0, 0); } else for (const n of names) { const q = CUTS[n]; x.drawImage(G.img(n), q.x, q.y, q.w / q.k, q.h / q.k); } }
    x.restore();
  }
  function lay() {
    const { W, H } = G.size(), n = cells.length, b = btn.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, top = 22, room = b.top - 26 - top; let cols = W > H * 1.15 ? M.min(n, M.ceil(n / 2)) : 4;
    const rows = () => M.ceil(n / cols); cell = M.min((W - 24) / cols, room / rows(), 112); const d = cell * .84, R0 = rows(), y0 = b.top - 26 - R0 * cell;
    cells.forEach((c, i) => { const row = i / cols | 0, inRow = row === R0 - 1 ? n - row * cols : cols; c.x = W / 2 + (i % cols - (inRow - 1) / 2) * cell; c.y = y0 + (row + .5) * cell; const e = c.el.style; e.width = e.height = d + 'px'; e.left = c.x - d / 2 + 'px'; e.top = c.y - d / 2 + 'px'; e.setProperty('--x', bx - c.x + 'px'); e.setProperty('--y', by - c.y + 'px'); c.from = M.hypot(bx - c.x, by - c.y); });
  }
  function show(sticky) {
    if (open) return; const L = api.scenes(), now = api.cur(); open = true; stick = !!sticky; hot = -1; box.textContent = '';
    cells = L.map((s, i) => { const el = document.createElement('button'), c = document.createElement('canvas'); el.type = 'button'; el.className = 'w' + (i === now ? ' here' : ''); el.setAttribute('aria-label', (s.name || 'World ' + (i + 1)) + (i === now ? ', you are here' : '')); paint(c, s); el.append(c); box.append(el); el.addEventListener('click', e => { if (e.detail === 0) go(i); }); el.addEventListener('focus', () => { if (el.matches(':focus-visible')) light(i); }); return { el, c, s }; });
    lay(); const far = M.max(...cells.map(c => c.from)); cells.forEach(c => c.el.style.setProperty('--d', (still ? 0 : c.from / far * 170 | 0) + 'ms'));
    if (!still) { const mine = cells, L2 = mine.filter(q => q.s.drift), t0 = performance.now(), f = () => { if (!open || cells !== mine) return; L2.forEach(q => paint(q.c, q.s, (performance.now() - t0) / 1000)); requestAnimationFrame(f); }; if (L2.length) requestAnimationFrame(f); } // a window or two that never sits still
    box.inert = false; btn.classList.add('held'); void box.offsetWidth; box.classList.add('on');
    S.aside(() => { S.puff(.16, 900, .35); cells.forEach((c, i) => { const f = c.from / far * .17; S.tick(.1, 1500 + i * 210, (c.x / G.size().W - .5) * 1.2, f); }); [0, 7, 14].forEach((n, i) => S.bell(69 + n, .1, 0, 2, i * .06)); });
  }
  function hide() { if (!open) return; open = stick = false; hot = -1; box.inert = true; box.classList.remove('on'); btn.classList.remove('held'); cells.forEach(c => { c.el.classList.remove('hot'); c.el.style.setProperty('--d', '0ms'); }); if (box.contains(document.activeElement)) btn.focus({ preventScroll: true }); }
  function light(i) { if (i === hot) return; if (hot >= 0) cells[hot].el.classList.remove('hot'); hot = i; if (i < 0) return; cells[i].el.classList.add('hot'); const p = (cells[i].x / G.size().W - .5) * 1.2; S.aside(() => { S.tick(.26, 1900 + i * 160, p); S.bell(64 + PENT[i % 16], .13, p, 1.8); }); }
  const at = (x, y) => { let b = -1, bd = cell * .62; cells.forEach((c, i) => { const d = M.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; b = i; } }); return b; };
  function go(i) { const here = i === api.cur(); hide(); if (here) S.aside(() => S.glass(81, .12, 0)); else api.go(i); }

  // the star: tap for the next world, hold (or slide up) for the map
  for (const n of ['touchstart', 'touchmove']) for (const el of [btn, box]) el.addEventListener(n, e => e.preventDefault(), { passive: false });
  for (const el of [btn, box]) el.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('pointerdown', e => {
    if (e.button || press) return; S.boot(); if (open) { press = { id: e.pointerId, shut: 1 }; return; }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY }; slid = false; try { btn.setPointerCapture(e.pointerId); } catch (_) {} timer = setTimeout(() => press && show(), 320);
  });
  const move = e => { if (!press || e.pointerId !== press.id || press.shut) return; if (!open) { if (press.y - e.clientY > 22) { clearTimeout(timer); show(); } else return; } const i = at(e.clientX, e.clientY); if (press.x != null && M.hypot(e.clientX - press.x, e.clientY - press.y) > 30) slid = true; light(i); };
  btn.addEventListener('pointermove', move); box.addEventListener('pointermove', move);
  btn.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return; const p = press; press = null; clearTimeout(timer); S.boot(); if (p.shut) return hide();
    if (!open) { const b = btn.getBoundingClientRect(); if (M.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < 70) api.next(); return; }
    if (hot >= 0) go(hot); else if (slid) hide(); else stick = true; // let go without sliding: it waits for a tap
  });
  btn.addEventListener('click', e => { if (e.detail === 0 && !press) { if (open) hide(); else api.next(); } }); // keyboard and screen readers
  box.addEventListener('pointerdown', e => { if (!open || press) return; press = { id: e.pointerId }; try { box.setPointerCapture(e.pointerId); } catch (_) {} light(at(e.clientX, e.clientY)); });
  box.addEventListener('pointerup', e => { if (!press || e.pointerId !== press.id) return; press = null; S.boot(); if (hot >= 0) go(hot); else hide(); });
  const drop = e => { if (press && e.pointerId === press.id) { press = null; clearTimeout(timer); hide(); } };
  btn.addEventListener('pointercancel', drop); box.addEventListener('pointercancel', drop);
  addEventListener('blur', () => { press = null; clearTimeout(timer); hide(); }); addEventListener('resize', () => { if (open) lay(); });
  addEventListener('keydown', e => { // arrow up opens it too
    if (!open) { if (e.key === 'ArrowUp') { e.preventDefault(); show(true); cells[api.cur()].el.focus({ preventScroll: true }); light(api.cur()); } return; }
    const n = cells.length, i = hot < 0 ? api.cur() : hot, row = cells.filter(c => c.y === cells[0].y).length, to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowUp: i - row, ArrowDown: i + row }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); hide(); } else if (to != null) { e.preventDefault(); e.stopImmediatePropagation(); if (to >= 0 && to < n) { cells[to].el.focus({ preventScroll: true }); light(to); } }
  }, true);
  return { isOpen: () => open };
};
