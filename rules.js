// Tiny chess brain. A position is 9 letters, back row first: PNBRQK are the player's, pnbrq the dark ones, s the star (the dark king), . is empty.
window.ChessRules = (() => {
  const O = [[0, 1], [1, 0], [0, -1], [-1, 0]], X = [[1, 1], [1, -1], [-1, 1], [-1, -1]], A = [...O, ...X], N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const on = (x, y) => x >= 0 && y >= 0 && x < 3 && y < 3, line = {}, hop = {};
  for (let i = 0; i < 9; i++) { const x = i % 3, y = i / 3 | 0, ray = D => D.map(([u, v]) => { const r = []; for (let a = x + u, b = y + v; on(a, b); a += u, b += v) r.push(a + b * 3); return r; }).filter(r => r.length), st = D => D.filter(([u, v]) => on(x + u, y + v)).map(([u, v]) => x + u + (y + v) * 3); line[i] = { r: ray(O), b: ray(X), q: ray(A) }; hop[i] = { n: st(N), k: st(A) }; }
  const mine = (c, w) => c !== '.' && (c < 'a') === w;
  function from(b, i) { // where the piece on square i may go
    const c = b[i], w = c < 'a', k = c === 's' ? 'k' : c.toLowerCase(), r = [];
    if (k === 'p') { const d = w ? -3 : 3, f = i + d; if (f >= 0 && f < 9) { if (b[f] === '.') r.push(f); if (i % 3 > 0 && mine(b[f - 1], !w)) r.push(f - 1); if (i % 3 < 2 && mine(b[f + 1], !w)) r.push(f + 1); } }
    else if (hop[i][k]) { for (const t of hop[i][k]) if (!mine(b[t], w)) r.push(t); }
    else for (const L of line[i][k]) for (const t of L) { if (mine(b[t], w)) break; r.push(t); if (b[t] !== '.') break; }
    return r;
  }
  function go(b, i, t) { let c = b[i]; if (c === 'P' && t < 3) c = 'Q'; if (c === 'p' && t > 5) c = 'q'; const a = b.split(''); a[i] = '.'; a[t] = c; return a.join(''); }
  function all(b, w) { const r = []; for (let i = 0; i < 9; i++) if (mine(b[i], w)) for (const t of from(b, i)) r.push([i, t]); return r; }
  const val = { p: 1, n: 3, b: 3, r: 5, q: 9, s: 0, k: 4 }, worth = b => { let v = 0; for (const c of b) if (c !== '.') v += (c < 'a' ? 1 : -1) * val[c.toLowerCase()]; return v; };
  // ---- real chess: nobody may leave their own king (K, or the star) where it can be taken
  function hitBy(b, i, w) { for (let f = 0; f < 9; f++) if (mine(b[f], w)) { const k = b[f].toLowerCase(), dx = Math.abs(f % 3 - i % 3), dy = (i / 3 | 0) - (f / 3 | 0); if (k === 'p') { if (dx === 1 && dy === (w ? -1 : 1)) return true; } else if (dx + Math.abs(dy) && from(b, f).includes(i)) return true; } return false; }
  function check(b, w) { const i = b.indexOf(w ? 'K' : 's'); return i >= 0 && hitBy(b, i, !w); }
  function legal(b, w, i) { const r = []; for (let f = 0; f < 9; f++) if ((i == null || i === f) && mine(b[f], w)) for (const t of from(b, f)) if (b[t] !== 's' && b[t] !== 'K' && !check(go(b, f, t), w)) r.push([f, t]); return r; }
  const bare = b => { for (const c of b) if (c >= 'A' && c <= 'Z' && c !== 'K') return false; return true; };
  // how it stands with this side to move: 1 the star is checkmated, -1 the player is checkmated or has only a king left, 'draw' stalemate, 0 play on
  function state(b, w) { if (bare(b)) return -1; if (legal(b, w).length) return 0; return check(b, w) ? (w ? -1 : 1) : 'draw'; }
  // Every position that can come up, solved backwards from the checkmates, in half moves. d(b, whiteToMove): + the player can force mate, - the dark side wins, 0 neither.
  function solve(start, cap = 4e5) {
    const id = new Map(), S = [], kids = [], res = [], add = (b, w) => { const k = (w ? '+' : '-') + b; let i = id.get(k); if (i == null) { id.set(k, i = S.length); S.push([b, w]); } return i; }; add(start, true);
    for (let i = 0; i < S.length; i++) {
      if (S.length > cap) return null; const [b, w] = S[i]; res[i] = 0; kids[i] = []; if (bare(b)) { res[i] = -1; continue; }
      const L = legal(b, w); if (!L.length) { if (check(b, w)) res[i] = w ? -1 : 1; continue; } kids[i] = L.map(([f, t]) => add(go(b, f, t), !w));
    }
    const par = S.map(() => []), left = kids.map(k => k.length); kids.forEach((k, i) => k.forEach(j => par[j].push(i))); let q = []; res.forEach((r, i) => { if (r) q.push(i); });
    while (q.length) { const nx = []; for (const i of q) for (const p of par[i]) { if (res[p]) continue; const w = S[p][1], win = res[i] > 0; if (w === win || --left[p] === 0) { res[p] = win ? res[i] + 1 : res[i] - 1; nx.push(p); } } q = nx; }
    const d = (b, w) => { const i = id.get((w ? '+' : '-') + b); return i == null ? null : res[i]; }; d.size = S.length; return d;
  }
  // the dark side's answer: hold out as long as it can, take what it can, never help
  function reply(b, d) {
    const L = legal(b, false); if (!L.length) return null; let best = [], bs = -1e9;
    for (const [f, t] of L) { const n = go(b, f, t), r = d(n, true), s = (r > 0 ? -1000 + r * 10 : r < 0 ? 1000 + r : 0) - worth(n) * .5; if (s > bs + 1e-6) { bs = s; best = [[f, t]]; } else if (s > bs - 1e-6) best.push([f, t]); }
    return best[Math.random() * best.length | 0];
  }
  return { from, go, all, legal, check, state, solve, reply, worth, mine };
})();
