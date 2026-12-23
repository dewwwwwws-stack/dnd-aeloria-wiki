// ═══════════════════════════════════════════════════════════
// LAND: adding, cutting and overlapping shapes of land exactly, so neighbours always share one border.
// A shape is a list of rings of [x, y]; a ring may carry a hole on a cut (in and out along the same line), which is how a hole is
// kept in the map's data, so every older viewer still reads it.
// ═══════════════════════════════════════════════════════════
const GEO = (() => {
  const G = 1000, q = v => Math.round(v * G) / G, K = p => p[0] + ',' + p[1], EK = (a, b) => { const x = K(a), y = K(b); return x < y ? x + '|' + y : y + '|' + x; };
  const area2 = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s; };   // > 0: counter-clockwise (y up)
  // the real outline of one ring: a stretch walked both ways is a cut, not a border
  function edges(ring) {
    const R = ring.map(p => [q(p[0]), q(p[1])]), m = new Map();
    for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[j], b = R[i]; if (a[0] === b[0] && a[1] === b[1]) continue; const k = EK(a, b); if (m.has(k)) m.delete(k); else m.set(k, [a, b]); }
    return [...m.values()];
  }
  function inside(E, x, y) { let c = false; for (const [a, b] of E) if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; return c; }
  const boxOf = E => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of E) for (const p of s) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
  // every segment, cut wherever another one meets it
  function split(S) {
    for (let pass = 0; pass < 4; pass++) {
      const B = S.map(([a, b]) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]), cut = S.map(() => null); let any = false;
      const add = (i, p) => { const [a, b] = S[i]; if ((p[0] === a[0] && p[1] === a[1]) || (p[0] === b[0] && p[1] === b[1])) return; (cut[i] = cut[i] || []).push(p); any = true; };
      const ord = S.map((_, i) => i).sort((i, j) => B[i][0] - B[j][0]);
      for (let u = 0; u < ord.length; u++) {
        const i = ord[u], A = B[i], [a, b] = S[i];
        for (let v = u + 1; v < ord.length; v++) {
          const j = ord[v], C = B[j]; if (C[0] > A[2] + .002) break; if (C[1] > A[3] + .002 || C[3] < A[1] - .002) continue;
          const [c, d] = S[j], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], D = rx * sy - ry * sx, L = Math.hypot(rx, ry), N = Math.hypot(sx, sy);
          // ends that lie on the other segment
          const on = (p, o, ex, ey, l) => { const t = ((p[0] - o[0]) * ex + (p[1] - o[1]) * ey) / (l * l); return t > 0 && t < 1 && Math.abs((p[0] - o[0]) * ey - (p[1] - o[1]) * ex) / l < .0015; };
          let touch = false;
          for (const p of [c, d]) if (on(p, a, rx, ry, L)) { add(i, p); touch = true; }
          for (const p of [a, b]) if (on(p, c, sx, sy, N)) { add(j, p); touch = true; }
          if (touch || Math.abs(D) < 1e-9 * L * N) continue;
          const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / D, w = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / D;
          if (t > 0 && t < 1 && w > 0 && w < 1) { const p = [q(a[0] + t * rx), q(a[1] + t * ry)]; add(i, p); add(j, p); }
        }
      }
      if (!any) break;
      const o = [];
      S.forEach(([a, b], i) => { if (!cut[i]) { o.push([a, b]); return; } const dx = b[0] - a[0], dy = b[1] - a[1], P = [a, ...cut[i].sort((m, n) => (m[0] - n[0]) * dx + (m[1] - n[1]) * dy), b]; for (let k = 1; k < P.length; k++) if (K(P[k]) !== K(P[k - 1])) o.push([P[k - 1], P[k]]); });
      S = o;
    }
    return S;
  }
  // combine(shapes, rule): rule gets, for a spot, whether it is in each shape, and says whether it is in the answer
  function combine(shapes, rule) {
    const parts = shapes.map(sh => (sh || []).map(edges).filter(e => e.length > 2)), boxes = parts.map(ps => ps.map(boxOf));
    const m = new Map(); split(parts.flat(2)).forEach(s => m.set(EK(s[0], s[1]), s));
    const at = (x, y) => rule(parts.map((ps, i) => ps.some((E, k) => { const b = boxes[i][k]; return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside(E, x, y); })));
    const D = [];
    for (const [a, b] of m.values()) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .004) continue;
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, e = .0025, L = at(x - dy / l * e, y + dx / l * e), R = at(x + dy / l * e, y - dx / l * e);
      if (L !== R) D.push(L ? [a, b] : [b, a]);
    }
    return stitch(D);
  }
  // loose directed edges (land on the left) -> closed rings
  function stitch(D) {
    const from = new Map(), used = new Set(); D.forEach((e, i) => { const k = K(e[0]); (from.get(k) || from.set(k, []).get(k)).push(i); });
    const out = [];
    for (let i = 0; i < D.length; i++) {
      if (used.has(i)) continue; const r = []; let c = i;
      for (let n = 0; n <= D.length; n++) {
        used.add(c); r.push(D[c][0]); const [a, b] = D[c]; if (K(b) === K(D[i][0])) { out.push(r); break; }
        const next = (from.get(K(b)) || []).filter(j => !used.has(j)); if (!next.length) { if (r.length > 2 && Math.hypot(b[0] - D[i][0][0], b[1] - D[i][0][1]) < 1) out.push(r); break; }
        const h = Math.atan2(b[1] - a[1], b[0] - a[0]); let best = next[0], bt = -9;
        for (const j of next) { let t = Math.atan2(D[j][1][1] - D[j][0][1], D[j][1][0] - D[j][0][0]) - h; while (t <= -Math.PI) t += 2 * Math.PI; while (t > Math.PI) t -= 2 * Math.PI; if (t > bt) { bt = t; best = j; } }
        c = best;
      }
    }
    return out;
  }
  const per = r => r.reduce((s, p, i) => { const o = r[(i + 1) % r.length]; return s + Math.hypot(p[0] - o[0], p[1] - o[1]); }, 0);
  // rings of an answer -> what is stored: scraps swept up, holes tied to the land around them, the largest piece first
  function store(R, known) {
    const keepPt = known || new Set();
    R = R.map(r => r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return keepPt.has(K(p)) || Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > .02 * Math.hypot(b[0] - a[0], b[1] - a[1]); })).filter(r => r.length > 2);
    R = R.filter(r => { const a = Math.abs(area2(r)) / 2; return a > 45 && a / per(r) > .8; });
    const O = R.filter(r => area2(r) > 0).map(r => ({ r: r.slice(), e: edges(r), a: area2(r) })).sort((a, b) => b.a - a.a), H = R.filter(r => area2(r) < 0);
    const home = h => { const [a, b] = [h[0], h[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2 - (b[1] - a[1]) / l * .01, y = (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * .01; return O.filter(o => inside(o.e, x, y)).pop(); };
    H.map(h => ({ h, o: home(h), x: Math.max(...h.map(p => p[0])) })).filter(t => t.o).sort((a, b) => b.x - a.x).forEach(({ h, o }) => {
      // the shortest clear cut from the hole to the ring so far
      const c = []; h.forEach((p, i) => o.r.forEach((s, j) => c.push([Math.hypot(p[0] - s[0], p[1] - s[1]), i, j]))); c.sort((a, b) => a[0] - b[0]);
      const X = (a, b, s, t) => { const f = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return f(a, b, s) * f(a, b, t) < 0 && f(s, t, a) * f(s, t, b) < 0; };
      const all = [...edges(o.r), ...H.flatMap(edges)], ok = c.slice(0, 400).find(([, i, j]) => !all.some(([s, t]) => X(h[i], o.r[j], s, t))) || c[0], [, i, j] = ok;
      o.r.splice(j + 1, 0, ...h.slice(i), ...h.slice(0, i + 1), o.r[j]);
    });
    return O.map(o => o.r);
  }
  const area = sh => (sh || []).reduce((s, r) => s + Math.abs(area2(r)) / 2, 0);
  const pts = sh => { const s = new Set(); (sh || []).forEach(r => r.forEach(p => s.add(K([q(p[0]), q(p[1])])))); return s; };
  const run = (sh, rule) => { const k = new Set(); sh.forEach(s => pts(s).forEach(x => k.add(x))); return store(combine(sh, rule), k); };
  // thin unclaimed gaps shut in between shapes
  const gaps = sh => combine(sh, a => a.some(Boolean)).filter(r => { const a = -area2(r) / 2; return a > 0 && a < 6000 && a / per(r) < 5; }).map(r => r.reverse());
  return { combine: run, gaps, area, edges, inside, K,
    add: (a, b) => run([a, b], ([x, y]) => x || y), cut: (a, b) => run([a, b], ([x, y]) => x && !y), both: (a, b) => run([a, b], ([x, y]) => x && y),
    hit: (sh, x, y) => (sh || []).some(r => inside(edges(r), x, y)) };
})();
