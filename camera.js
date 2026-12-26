// The magic mirror in the ribbon frame: the camera, live, behind the glass, with a few looks to choose from, and a photo to keep.
// Everything happens on the phone itself. No picture is ever sent anywhere, unless the player shares it. The camera is on only while the mirror is.
window.CAMERA = (() => {
  const M = Math, TAU = M.PI * 2, KEY = 'tiny-ink-camera', INK = [29, 20, 32], can = !window.claude && window.isSecureContext && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const GLASS = [202,244,201,253,208,256,209,266,202,278,202,287,208,291,214,299,214,307,209,315,209,323,218,331,220,340,210,353,210,360,220,372,219,378,211,388,211,397,219,408,219,418,213,425,212,437,219,444,220,450,219,454,214,460,214,470,221,475,224,481,224,488,215,500,215,507,220,512,225,522,224,531,215,540,215,550,223,563,216,575,216,583,221,588,224,599,222,609,215,618,215,626,221,629,229,639,235,639,242,632,254,631,262,634,267,643,274,643,280,639,283,634,294,629,307,635,311,644,319,644,326,637,339,636,342,634,345,637,352,639,354,642,363,642,370,637,386,639,393,650,402,650,411,640,419,636,432,641,435,646,443,646,458,635,468,637,478,646,488,646,494,641,498,641,504,637,509,637,524,648,533,647,543,641,552,641,567,648,577,648,594,641,601,641,615,648,619,655,627,655,636,646,649,640,660,644,667,652,674,652,680,645,680,635,675,621,678,612,687,605,687,597,680,584,684,572,684,561,678,556,675,547,680,537,688,529,688,521,684,516,685,507,690,500,690,487,686,483,685,477,691,466,691,459,685,454,685,443,691,431,691,421,686,416,685,411,681,406,687,393,687,386,681,380,679,371,687,359,687,348,680,340,679,331,682,324,682,315,672,308,668,301,671,288,670,277,663,275,655,267,655,265,642,265,637,269,626,270,611,261,601,261,590,266,574,261,557,262,552,265,536,264,530,260,515,260,509,263,500,263,492,258,470,259,461,253,444,255,440,252,435,252,428,246,418,247,408,254,399,254,393,250,384,250,373,256,369,256,361,253,356,245,347,245,344,248,334,252,329,250,324,243,314,243,306,251,299,252,295,249,293,242,283,242,272,252,262,253,254,250,251,238,243,238,238,248,234,251,224,251,218,247,215,247,212,241,205,241]; // the edge of the glass, in pixels of the frame drawing
  let X0 = 1e9, Y0 = 1e9, X1 = 0, Y1 = 0; const path = new Path2D(); for (let i = 0; i < GLASS.length; i += 2) { const x = GLASS[i], y = GLASS[i + 1]; path[i ? 'lineTo' : 'moveTo'](x, y); X0 = M.min(X0, x); X1 = M.max(X1, x); Y0 = M.min(Y0, y); Y1 = M.max(Y1, y); } path.closePath();
  const GW = X1 - X0, GH = Y1 - Y0, sheet = (w, h, often) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', often ? { willReadFrequently: true } : undefined); };
  const LW = 448, LH = M.round(LW * GH / GW), glass = sheet(LW, LH), store = { get: () => { try { return localStorage.getItem(KEY); } catch (_) {} }, set: v => { try { localStorage.setItem(KEY, v); } catch (_) {} } };
  let state = 'off', stream = null, turn = 0, look = 0, photo = null, file = null, count = 0, beat = 0, flash = 0, skip = 0, art = null, slide = 0, seen = null;

  // ---- asking. Once, as the game opens, so that it never interrupts later
  const want = () => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }), off = s => s && s.getTracks().forEach(t => t.stop());
  async function ask() {
    if (!can || store.get() === 'no') return; try { const p = await navigator.permissions.query({ name: 'camera' }); if (p.state !== 'prompt') return; } catch (_) {}
    try { off(await want()); store.set('yes'); } catch (e) { if (e && e.name === 'NotAllowedError') store.set('no'); } // a no is a no: we don't ask at the door again, but touching the glass still can
  }
  if (can) addEventListener('load', () => setTimeout(ask, 300));

  // ---- on and off
  const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('aria-hidden', 'true'); video.className = 'eye';
  async function start() {
    if (!can || state === 'wait') return; const me = ++turn; state = 'wait'; say(''); face(); S.glass(76, .16); S.puff(.12, 1500, .5);
    try { const s = await want(); if (me !== turn) return off(s); stream = s; store.set('yes'); s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s) stop(); }); video.srcObject = s; if (!video.isConnected) document.body.append(video); await video.play(); if (me !== turn) return; state = 'live'; slide = 1; S.boot(); [0, 4, 7, 12, 16].forEach((n, i) => S.bell(69 + n, .12, i / 2 - 1, 2.4, i * .06)); }
    catch (e) { if (me !== turn) return; stop(); const no = e && e.name === 'NotAllowedError'; if (no) store.set('no'); say(no ? 'The camera isn’t allowed yet. Turn it on for this site in your browser’s settings, then tap the mirror.' : 'I couldn’t find a camera to use.'); S.tick(.3, 500); }
    face();
  }
  function stop() { turn++; off(stream); stream = null; video.srcObject = null; state = 'off'; photo = file = null; count = 0; face(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && stream) { if (state === 'shot') { off(stream); stream = null; } else stop(); } });

  // ---- the looks
  function eye(c, w, h) { const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return false; const k = M.max(w / vw, h / vh), sw = w / k, sh = h / k; c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, w, h); c.restore(); return true; } // the right way round for a mirror
  const tiny = {}, small = (k, w, h, often) => { const q = tiny[k]; if (q && q.canvas.width === w && q.canvas.height === h) return q; return tiny[k] = sheet(w, h, often); };
  const star = (c, x, y, r, a, n = 4, q = .2) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < n * 2; i++) { const g = i * M.PI / n, s = i % 2 ? r * q : r; c.lineTo(M.cos(g) * s, M.sin(g) * s); } c.closePath(); c.fill(); c.restore(); };
  function soft(c, w, h, a) { const b = small('soft', 28, 24), d = small('soft2', 112, 96); b.drawImage(c.canvas, 0, 0, 28, 24); d.drawImage(b.canvas, 0, 0, 112, 96); c.save(); c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'screen'; c.globalAlpha = a; c.drawImage(d.canvas, 0, 0, w, h); c.restore(); }
  const LOOKS = [
    { name: 'Dream', on(c, w, h, t) { // rosy, glowing, a little out of this world
      eye(c, w, h); soft(c, w, h, .3); c.save(); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff9ad5'); g.addColorStop(.55, '#ffc7b8'); g.addColorStop(1, '#a98bff'); c.fillStyle = g; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .8; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'screen'; c.globalAlpha = .08; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; for (let i = 0; i < 22; i++) { const s = M.sin(t * (1.1 + i % 5 * .22) + i * 2.4); if (s < 0) continue; const x = (i * 61 % 97) / 97, y = (i * 37 % 89) / 89, e = M.hypot(x - .5, y - .5); c.globalAlpha = s * (e > .3 ? .95 : .3); star(c, x * w, y * h, w * (.012 + (i % 4) * .008) * (.6 + s * .6), 0); } c.restore(); } },
    { name: 'Crunch', on(c, w, h) { // big square pixels and too few colours
      const a = 56, b = M.round(a * h / w), s = small('px', a, b, true); if (!eye(s, a, b)) return; const d = s.getImageData(0, 0, a, b), p = d.data, B = [-.375, .125, -.125, .375];
      for (let i = 0; i < p.length; i += 4) { const n = i >> 2, o = B[(n % a & 1) + ((n / a | 0) & 1) * 2] * 20, l = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; for (let k = 0; k < 3; k++) { const v = l + (p[i + k] - l) * 1.7; p[i + k] = M.round(M.max(0, M.min(255, (v - 118) * 1.18 + 128 + o)) / 51) * 51; } } s.putImageData(d, 0, 0);
      c.save(); c.imageSmoothingEnabled = false; c.drawImage(s.canvas, 0, 0, w, h); c.restore(); } },
    { name: 'Ink', on(c, w, h) { // drawn with a pen: black lines, a little hatching, cream paper
      const a = w > 600 ? 440 : 230, z = a / 230, b = M.round(a * h / w), s = small('ink' + a, a, b, true), m = small('mean', 26, 22), n = small('meanbig' + a, a, b, true); if (!eye(s, a, b)) return; m.drawImage(s.canvas, 0, 0, 26, 22); n.imageSmoothingQuality = 'high'; n.drawImage(m.canvas, 0, 0, a, b);
      const d = s.getImageData(0, 0, a, b), p = d.data, q = n.getImageData(0, 0, a, b).data; let sum = 0; for (let i = 0; i < q.length; i += 64) sum += q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11; const mid = M.max(40, sum / (q.length / 64));
      for (let y = 0, i = 0; y < b; y++) for (let x = 0; x < a; x++, i += 4) { const g = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, u = q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11, r = g / mid, v = (g + 6) / (u + 6), H = 5 * z; const k = v < .8 || r < .3 || (r < .62 && (x + y) % H < 1.7 * z) || (r < .44 && (x - y + 4e3) % H < 1.7 * z); p[i] = k ? INK[0] : 252; p[i + 1] = k ? INK[1] : 248; p[i + 2] = k ? INK[2] : 238; }
      s.putImageData(d, 0, 0); c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(s.canvas, 0, 0, w, h); c.restore(); } },
    { name: 'Stars', on(c, w, h, t) { // the stars from the game, floating round you
      eye(c, w, h); soft(c, w, h, .2); c.save(); const g = c.createRadialGradient(w / 2, h * .5, h * .3, w / 2, h * .5, h * .85); g.addColorStop(0, 'rgba(11,10,78,0)'); g.addColorStop(1, 'rgba(11,10,78,.72)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + t * .22, k = i % 3, x = w * (.5 + M.cos(a) * (.43 + .03 * M.sin(t + i))), y = h * (.5 + M.sin(a) * (.42 + .03 * M.cos(t * 1.2 + i))), r = w * [.062, .04, .075][k] * (1 + .1 * M.sin(t * 2 + i * 1.7)), im = art && art.img(k === 2 ? 'cStar' : 'star'); if (!im) continue; c.save(); c.translate(x, y); c.rotate(M.sin(t * .8 + i) * .4); if (k === 2) c.globalCompositeOperation = 'lighter'; c.drawImage(im, -r, -r, r * 2, r * 2); c.restore(); } c.restore(); } }
  ];

  // ---- the frame, and frames inside frames, each with the mirror in it
  const COL = ['#ffd6ea', '#c9f0ff', '#fff0a8', '#d9ffd0', '#e3d4ff', '#ffdcc2', '#c8fff1'];
  function mirror(c, src) { c.save(); c.clip(path); c.imageSmoothingQuality = 'high'; c.drawImage(src, X0, Y0, GW, GH); c.restore(); }
  function nest(c, src, k, tw) { const go = i => { const a = M.min(1, k - i + 1); if (a <= .02) return; c.save(); c.translate(X0 + GW / 2, Y0 + GH / 2); c.rotate(tw * (i % 2 ? 1 : -1)); c.scale(.6 * a, .6 * a); c.translate(-432, -388); c.drawImage(art.tint('frame', COL[(i - 1) % 7], 'multiply'), 0, 0); if (src) mirror(c, src); if (i < 7) go(i + 1); c.restore(); }; go(1); }
  function digit(c, d, x, y, h, z) { const [[a, b, e, f], q] = window.ARK[d], k = h / 560 * z; c.save(); c.translate(x, y); c.scale(k, -k); c.translate(-(a + e) / 2, -(b + f) / 2); const p = new Path2D(q); c.lineJoin = 'round'; c.lineWidth = 95; c.strokeStyle = '#1d1420'; c.stroke(p); c.lineWidth = 34; c.strokeStyle = c.fillStyle = '#fffdf8'; c.stroke(p); c.fill(p); c.restore(); }
  function draw(c, G, k, tw, t, dt) { // c is already in pixels of the frame drawing
    art = G; flash = M.max(0, flash - dt * 2.2); slide = M.max(0, slide - dt * 3.5); const live = state === 'live' || state === 'count';
    if (live && !(skip ^= 1) && video.readyState >= 2) LOOKS[look].on(glass, LW, LH, t);
    if (state === 'count') { beat += dt; if (beat >= .85) { beat = 0; count--; if (!count) snap(t, k); else tock(); } }
    const src = live ? glass.canvas : state === 'shot' ? photo : null, cx = X0 + GW / 2, cy = Y0 + GH / 2; if (src) mirror(c, src);
    if (can && !src && k < .05) { const a = state === 'wait'; c.save(); c.translate(cx, cy + (G.still ? 0 : M.sin(t * 1.4) * 6)); c.scale(1.05, 1.05); c.rotate(M.sin(t * .8) * .04); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#1d1420'; c.lineWidth = 11; // a little camera: this mirror can see
      c.beginPath(); c.moveTo(-84, -44); c.lineTo(-40, -47); c.lineTo(-24, -72); c.lineTo(27, -70); c.lineTo(41, -45); c.lineTo(86, -42); c.lineTo(83, 56); c.lineTo(-86, 58); c.closePath(); c.fillStyle = '#ff9ad5'; c.fill(); c.stroke(); c.beginPath(); c.arc(0, 5, 34, 0, TAU); c.fillStyle = '#fffdf8'; c.fill(); c.stroke(); c.beginPath(); c.arc(a ? M.cos(t * 7) * 11 : 0, 5 + (a ? M.sin(t * 7) * 11 : 0), 13, 0, TAU); c.fillStyle = '#1d1420'; c.fill(); c.restore(); }
    nest(c, src, k, tw);
    if (state === 'count') digit(c, count, cx, cy, GH * .52, 1.25 - M.min(.25, beat * 1.6));
    if (slide > 0 || flash > 0) { c.save(); c.globalAlpha = M.max(flash, slide * .6); c.fillStyle = '#fffdf8'; c.fill(path); c.restore(); }
  }
  function next(d = 1) { if (state !== 'live') return; look = (look + d + LOOKS.length) % LOOKS.length; slide = 1; S.click(66 + look * 3, .3); [0, 7].forEach((n, i) => S.bell(74 + look * 2 + n, .12, d * .3, 2, i * .06)); say(LOOKS[look].name, 1); }
  const tock = () => { S.wood(72, .4); S.bell(81 - count * 3, .16, 0, 1.4); };
  function shoot() { if (state !== 'live') return; state = 'count'; count = 3; beat = 0; tock(); face(); }
  function snap(t, k) {
    const big = sheet(960, M.round(960 * GH / GW)); LOOKS[look].on(big, big.canvas.width, big.canvas.height, t); photo = big.canvas; state = 'shot'; flash = 1; S.click(84, .8); S.puff(.35, 3000, .25); [0, 4, 7, 12].forEach((n, i) => S.bell(76 + n, .13, i / 2 - .7, 2.6, .12 + i * .06));
    const W = 1440, H = 1440, c = sheet(W, H), g = c.createRadialGradient(W * .42, H * .36, 0, W / 2, H / 2, W * .75); g.addColorStop(0, '#5cc4bd'); g.addColorStop(1, '#1c7f86'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fffaf2'; for (let i = 0; i < 46; i++) { c.globalAlpha = .35 + (i % 5) * .12; star(c, (i * 389 % 997) / 997 * W, (i * 571 % 991) / 991 * H, 6 + (i % 4) * 5, 0, 4, .3); } c.globalAlpha = 1;
    c.save(); c.imageSmoothingQuality = 'high'; const z = 1.56; c.translate(W / 2 - 440 * z, H / 2 - 360 * z); c.scale(z, z); c.save(); c.translate(9, 13); c.globalAlpha = .9; c.drawImage(art.shadow('frame'), 0, 0, 864, 704); c.restore(); c.drawImage(art.img('frame'), 0, 0, 864, 704); mirror(c, photo); nest(c, photo, M.round(k), 0); c.restore();
    file = null; const mine = photo; c.canvas.toBlob(b => { if (photo === mine && b) { file = new File([b], 'magic-mirror.jpg', { type: 'image/jpeg' }); face(); } }, 'image/jpeg', .92); off(stream); stream = null; face(); // the camera rests while you look at your picture
  }
  async function save() { // on a phone: the share sheet, with Save Image in it. On a computer: a download
    if (!file) return; S.boot(); if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); S.glass(88, .2); } catch (e) { if (e && e.name !== 'AbortError') down(); } } else down();
  }
  function down() { const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); S.glass(88, .2); }
  const again = () => { S.tick(.3, 900); photo = file = null; if (state === 'shot') { state = 'off'; start(); } else stop(); };

  // ---- the buttons under the mirror
  const el = (tag, cls, say, d) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') { e.type = 'button'; e.setAttribute('aria-label', say); e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; } return e; };
  const bar = el('div', 'mirror'), quit = el('button', '', 'Turn the camera off', 'M6 6 18 18M18 6 6 18'), shot = el('button', 'big', 'Take a photo', 'M12 7a5 5 0 1 0 .01 0Z'), swap = el('button', '', 'Next look', 'M12 3 14 10 21 12 14 14 12 21 10 14 3 12 10 10Z'), redo = el('button', '', 'Throw it away and try again', 'M6 6 18 18M18 6 6 18'), keep = el('button', 'big', 'Save or share the photo', 'M12 4V15M7 10.500 12 15.500 17 10.500M5 20H19'), word = el('p', ''); word.setAttribute('role', 'status'); bar.append(quit, shot, swap, redo, keep, word); document.body.append(bar); bar.inert = true;
  quit.addEventListener('click', () => { S.tick(.3, 700); stop(); }); shot.addEventListener('click', shoot); swap.addEventListener('click', () => next(1)); redo.addEventListener('click', again); keep.addEventListener('click', save); bar.addEventListener('contextmenu', e => e.preventDefault());
  let quiet = 0; function say(s, brief) { word.textContent = s; clearTimeout(quiet); if (brief) quiet = setTimeout(() => { word.textContent = ''; }, 1300); }
  function face() { const l = state === 'live', s = state === 'shot'; quit.hidden = shot.hidden = swap.hidden = !l; redo.hidden = keep.hidden = !s; keep.disabled = !file; }
  face();
  return {
    can, start, next, draw, state: () => state, look: () => LOOKS[look].name, file: () => file, ask,
    inGlass: (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1,
    show(v, under) { if (v !== seen) { seen = v; bar.classList.toggle('on', v); bar.inert = !v; } if (v && under) { const wide = innerWidth > innerHeight * 1.2; bar.classList.toggle('side', wide); bar.style.top = (wide ? under.y : M.min(under.b + 12, innerHeight - 172)) + 'px'; bar.style.left = wide ? under.r + 14 + 'px' : '0'; } },
    leave() { if (state !== 'off') stop(); say(''); }
  };
})();
