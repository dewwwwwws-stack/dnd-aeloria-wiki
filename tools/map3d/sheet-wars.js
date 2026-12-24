// ═══════════════════════════════════════════════════════════
// NATIONS AT WAR: taking land, occupying it, contested ground, front lines and saved borders.
// On a region: war = [ids it is at war with], occ = land it holds beyond its border, con = land it is fighting over (rings, like
// points / extra). On a map: history = saved borders (only the DM's copy has it).
// ═══════════════════════════════════════════════════════════
const WAR = (() => {
  const T = Object.assign({ who: '', how: 'annex', from: 'any', pen: 'lasso', size: 60, coast: true }, lsGet('aelmap_take') || {});
  const HOW = { annex: 'Annex', occupy: 'Occupy', contest: 'Contest', free: 'Withdraw' };
  const HELP = { annex: 'The land becomes theirs: the border moves', occupy: 'They hold it, but the border stays where it was', contest: 'Marked as fought over', free: 'Ends their occupation and claims here' };
  let live = null, ghost = null, coast = null, coastAsked = false;
  const reg = id => (M.regions || []).find(r => r.id === id), xy = g => g.map(p => [p.lng, p.lat]), ll = g => g.map(p => ({ lat: r1(p[1]), lng: r1(p[0]) }));
  const land = r => rings(r).filter(g => g.length > 2).map(xy), side = (r, k) => (r[k] || []).filter(g => g.length > 2).map(xy);
  const alive = r => rings(r).some(g => g.length > 2);
  const setSide = (r, k, R) => { if (R.length) r[k] = R.map(ll); else delete r[k]; };
  const at = (a, b) => (a.war || []).includes(b.id) || (b.war || []).includes(a.id);
  // ── sizes ──
  const cache = new Map(), memo = (k, f) => { if (cache.has(k)) return cache.get(k); if (cache.size > 400) cache.clear(); const v = f(); cache.set(k, v); return v; };
  const clean = R => memo('c' + JSON.stringify(R), () => R.length === 1 && GEO.edges(R[0]).length === R[0].length && R[0].length < 4 ? R : GEO.combine([R], ([x]) => x));
  const px2 = R => R.length ? GEO.area(clean(R)) : 0;
  const mi = v => M.calibration && M.calibration.pixPerHex ? v * Math.pow(3 / M.calibration.pixPerHex, 2) : null;
  const say = v => { const m = mi(v); if (m == null) return ''; return (m >= 10000 ? Math.round(m / 100) * 100 : m >= 100 ? Math.round(m / 10) * 10 : Math.round(m)).toLocaleString('en-GB') + ' sq mi'; };
  const size = r => say(px2(land(r)));

  // ── the coast, for the maps that have one to follow: file, picture size ──
  const COASTS = { dorenia: ['coast.json', 4000, 4000], aeloria: ['aeloria/coast.json', 5724, 3482] };
  async function loadCoast() {
    const id = MID, C = Object.hasOwn(COASTS, id) && COASTS[id]; if (!C || coastAsked === id) return; coastAsked = id; coast = null;
    const tries = []; try { const u = new URL('map3d/', document.baseURI); if (/^https?:$/.test(u.protocol)) tries.push(u.href); } catch (e) {} tries.push('https://dewwwwwws-stack.github.io/dnd-aeloria-wiki/map3d/');
    for (const u of tries) try { const r = await fetch(u + C[0]); if (r.ok) { const j = await r.json(); if (coastAsked !== id) return; coast = j.map(g => g.map(p => [p[0], C[2] - p[1]])); if (mode === 'take') renderHud(); return; } } catch (e) {}
    if (coastAsked === id) coastAsked = false;
  }
  const shore = () => coastAsked === MID && Object.hasOwn(COASTS, MID) && M.w === COASTS[MID][1] && coast;

  // ── taking land ──
  // a line drawn close to a border is meant to be on it
  function hug(ring) {
    const tol = Math.min(9, 9 / VP.scale), G = (M.regions || []).flatMap(r => rings(r)).filter(g => g.length > 2);
    return ring.map(p => { let b = null; for (const g of G) { const n = nearestOnRing(g, { lng: p[0], lat: p[1] }); if (n && n.d < tol && (!b || n.d < b.d)) b = n; } return b ? [r1(b.q.lng), r1(b.q.lat)] : p; });
  }
  function take(S) {
    const W = reg(T.who); if (!W) { toast('Choose a nation first'); return; }
    const all = (M.regions || []).filter(alive), others = all.filter(r => r !== W), L = new Map(all.map(r => [r, land(r)]));
    const bx = R => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; R.forEach(g => g.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); return [a, b, c, d]; };
    const near = (R, B) => { const A = bx(R); return R.length && A[0] < B[2] && A[2] > B[0] && A[1] < B[3] && A[3] > B[1]; };
    let area = S; const B0 = bx(S), touched = others.filter(r => near(L.get(r), B0));
    if (T.from !== 'any' && T.from !== 'empty') { const F = reg(T.from); if (!F) { toast('Choose who it is taken from'); return; } area = GEO.both(S, L.get(F)); }
    else if (T.from === 'empty') area = GEO.combine([S, ...[...touched, W].map(r => L.get(r) || [])], ([s, ...o]) => s && !o.some(Boolean));
    if (T.how === 'annex' && T.coast && shore() && ['any', 'empty'].includes(T.from)) area = GEO.combine([area, coast, ...touched.map(r => L.get(r))], ([a, c, ...o]) => a && (c || o.some(Boolean)));
    if (T.how === 'occupy' || T.how === 'contest') area = GEO.combine([area, L.get(W) || [], ...touched.map(r => L.get(r))], ([a, w, ...o]) => a && !w && o.some(Boolean));
    if (T.how !== 'free' && !area.length) { toast(T.how === 'annex' ? 'There is no land to take there' : 'There is no other nation\'s land there'); return; }
    const was = new Map(all.map(r => [r, px2(L.get(r))])), next = [], gone = [];
    if (T.how === 'annex') {
      let nw = GEO.add(L.get(W) || [], area);
      // a sliver of no-man's-land left shut in along the new border goes with it
      const G = GEO.gaps([nw, ...others.filter(r => near(L.get(r), B0)).map(r => GEO.cut(L.get(r), area))]).filter(g => g.some(p => { const b = B0; return p[0] >= b[0] - 6 && p[0] <= b[2] + 6 && p[1] >= b[1] - 6 && p[1] <= b[3] + 6; }));
      G.forEach(g => { nw = GEO.add(nw, [g]); });
      touched.forEach(r => { const n = GEO.cut(L.get(r), area); if (!n.length) gone.push(r); next.push([r, n]); }); next.push([W, nw]);
      if (gone.length && !confirm(`${gone.map(r => r.name).join(' and ')} would have no land left, and would leave the map. Go ahead? (Undo brings it back.)`)) return;
    }
    if (T.how === 'free' && !(W.occ || W.con)) { toast(W.name + ' holds nothing beyond its border'); return; }
    snap();
    next.forEach(([r, R]) => { if (!R.length) return; const P = R.map(ll); r.points = P[0]; if (P.length > 1) r.extra = P.slice(1); else delete r.extra; delete r.labelAt; });
    if (gone.length) { const ids = gone.map(r => r.id); M.regions = M.regions.filter(r => !gone.includes(r)); M.regions.forEach(r => { if (r.war) { r.war = r.war.filter(x => !ids.includes(x)); if (!r.war.length) delete r.war; } }); }
    M.regions.forEach(r => ['occ', 'con'].forEach(k => {
      let R = side(r, k); const mine = r === W && ((T.how === 'occupy' && k === 'occ') || (T.how === 'contest' && k === 'con'));
      if (mine) R = R.length ? GEO.add(R, area) : area;
      else if (!R.length) return;
      else if (T.how === 'annex' || T.how === 'occupy' && (k === 'occ' || r === W) || T.how === 'contest' && r === W && k === 'occ' || T.how === 'free' && r === W) R = GEO.cut(R, T.how === 'free' ? S : area);
      else return;
      setSide(r, k, R);
    }));
    if (T.how === 'annex') setLv('regions', true); else setLv('fronts', true);
    changed(); renderTools();
    const lost = touched.map(r => [r, was.get(r) - (gone.includes(r) ? 0 : px2(land(r)))]).filter(x => x[1] > 60);
    const n = px2(T.how === 'annex' ? [].concat(area) : area), sz = say(T.how === 'annex' ? Math.max(0, px2(land(W)) - (was.get(W) || 0)) : n);
    toast(T.how === 'annex' ? `${W.name} took ${sz}${lost.length ? ' from ' + lost.map(x => x[0].name).join(', ') : ''}` : T.how === 'occupy' ? `${W.name} occupies ${sz}` : T.how === 'contest' ? `${sz} marked as contested` : `${W.name} withdrew`);
  }
  // a brush stroke, as a shape
  function stroke(P, R) {
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs) - R - 2, y0 = Math.min(...ys) - R - 2, w = Math.max(...xs) + R + 2 - x0, h = Math.max(...ys) + R + 2 - y0, c = Math.max(R / 9, Math.max(w, h) / 900, .4);
    const cv = document.createElement('canvas'), W = cv.width = Math.ceil(w / c) + 2, H = cv.height = Math.ceil(h / c) + 2, g = cv.getContext('2d', { willReadFrequently: true });
    g.lineWidth = 2 * R / c; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p[0] - x0) / c + .5, (p[1] - y0) / c + .5)); if (P.length === 1) g.lineTo((P[0][0] - x0) / c + .51, (P[0][1] - y0) / c + .5); g.stroke();
    const A = g.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && A[(y * W + x) * 4 + 3] > 127, next = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
      const e = (a, b, u, v) => { const k = a + ',' + b; (next.get(k) || next.set(k, []).get(k)).push([u, v]); };
      if (!on(x, y - 1)) e(x, y, x + 1, y); if (!on(x + 1, y)) e(x + 1, y, x + 1, y + 1); if (!on(x, y + 1)) e(x + 1, y + 1, x, y + 1); if (!on(x - 1, y)) e(x, y + 1, x, y);
    }
    const out = [];
    for (const k of next.keys()) while (next.get(k).length) {
      const s = k.split(',').map(Number), r = [s]; let p = next.get(k).pop(); while (p[0] !== s[0] || p[1] !== s[1]) { r.push(p); const n = next.get(p.join(',')); p = n.pop(); }
      // round off the grid's steps, then thin it out
      const m = r.map((q, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return { lng: (a[0] + 2 * q[0] + b[0]) / 4, lat: (a[1] + 2 * q[1] + b[1]) / 4 }; }), half = m.length >> 1;
      const t = [...simplify(m.slice(0, half + 1), .7).slice(0, -1), ...simplify([...m.slice(half), m[0]], .7).slice(0, -1)];
      if (t.length > 2) out.push(t.map(q => [r1((q.lng - .5) * c + x0), r1((q.lat - .5) * c + y0)]));
    }
    return out;
  }
  let space = false; document.addEventListener('keydown', e => { if (e.code === 'Space' && mode === 'take' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) { space = true; e.preventDefault(); } }); document.addEventListener('keyup', e => { if (e.code === 'Space') space = false; });
  function pen() {
    if (T.pen === 'points') { VP.setPen(null); return; }
    VP.setPen(s => {
      if (space || !reg(T.who)) return null;
      const P = [[r1(s.lng), r1(s.lat)]]; let last = s; live = P; drawDraft();
      return {
        move: l => { if (l.lat < -9e5 || VP.screenDist(last, l) < 5) return; last = { lat: l.lat, lng: l.lng }; P.push([r1(l.lng), r1(l.lat)]); drawDraft(); },
        end: () => {
          live = null; let S;
          if (T.pen === 'brush') S = stroke(P, T.size); else { if (P.length < 6) { drawDraft(); return; } S = [hug(simplify(P.map(p => ({ lng: p[0], lat: p[1] })), 1.2 / VP.scale).map(p => [r1(p.lng), r1(p.lat)]))]; }
          drawDraft(); done(S);
        }
      };
    });
  }
  const done = S => { try { S = GEO.combine([S], ([x]) => x); if (S.length) take(S); } catch (e) { console.warn('[map] take', e); toast("That shape couldn't be used. Nothing was changed."); } };
  const finish = pts => done([hug(pts.map(p => [p.lng, p.lat]))]);
  function start(id) {
    if (!(M.regions || []).length) { toast('Draw a region first'); return; }
    if (id) T.who = id; if (!reg(T.who)) T.who = (M.regions.find(r => (r.war || []).length) || M.regions.find(r => /rimmar/i.test(r.name)) || M.regions[0]).id;
    if (!['any', 'empty'].includes(T.from) && (!reg(T.from) || T.from === T.who)) T.from = 'any';
    loadCoast();
    if (mode !== 'take') setMode('take'); else { renderHud(); drawAll(); }
  }
  function hud(btn) {
    const o = (v, t, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${esc(t)}</option>`, N = M.regions.slice().sort((a, b) => a.name.localeCompare(b.name)), W = reg(T.who);
    const seg = (k, L, v) => `<span class="seg">${Object.entries(L).map(([x, t]) => `<button data-act="take-set" data-k="${k}" data-v="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</span>`;
    const n = draft ? draft.pts.length : 0, whole = !['any', 'empty'].includes(T.from) && ['annex', 'occupy', 'contest'].includes(T.how);
    return `<span class="ht" style="color:${esc(readable(W && W.color))}">Land</span><select class="sel" data-take="who" aria-label="Nation">${N.map(r => o(r.id, r.name, T.who)).join('')}</select>${seg('how', HOW, T.how)}` +
      (T.how === 'free' ? '' : `<label class="tk">from <select class="sel" data-take="from">${o('any', 'anyone', T.from)}${T.how === 'annex' ? o('empty', 'unclaimed land', T.from) : ''}${N.filter(r => r.id !== T.who).map(r => o(r.id, r.name, T.from)).join('')}</select></label>`) +
      `<i class="hbr"></i>${seg('pen', { lasso: 'Lasso', brush: 'Brush', points: 'Points' }, T.pen)}${T.pen === 'brush' ? `<label class="tk">Size <input type="range" min="8" max="220" value="${T.size}" data-take="size" aria-label="Brush size"></label>` : ''}` +
      (T.how === 'annex' && shore() ? `<label class="chk" style="margin:0"><input type="checkbox" data-take="coast"${T.coast ? ' checked' : ''}> Stop at the coast</label>` : '') +
      (T.pen === 'points' ? (n >= 3 ? btn('finish', 'Take it', 'pri') : '') + (n ? btn('draft-undo', 'Undo point') : '') : '') + (whole ? btn('take-all', 'All of it') : '') + btn('mode-view', 'Done') + `<small class="hh">${HELP[T.how]}. ${T.pen === 'points' ? 'Tap around it' : T.pen === 'brush' ? 'Paint over it' : 'Draw around it'}${T.pen === 'points' ? '' : matchMedia('(pointer: coarse)').matches ? ' · two fingers move the map' : ' · hold Space to move the map'}.</small>`;
  }
  const readable = c => { if (!/^#[0-9a-f]{6}$/i.test(c || '')) return 'var(--accent)'; const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return .3 * v[0] + .59 * v[1] + .11 * v[2] < 70 ? 'var(--text)' : c; };
  function set(k, v) { T[k] = v; if (k === 'how' && v !== 'annex' && T.from === 'empty') T.from = 'any'; lsSet('aelmap_take', T); if (k === 'pen') draft = null; if (T.from === T.who) T.from = 'any'; pen(); drawDraft(); if (k !== 'size') renderHud(); }
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.take; if (k) set(k, k === 'coast' ? e.target.checked : k === 'size' ? +e.target.value : e.target.value); });

  // ── drawing ──
  // an outline without the cuts that tie holes to their ring
  const line = g => { const E = GEO.edges(xy(g)); if (E.length === g.length) return ptsPath(g, true); let o = '', p = null; const c = p => r1(p[0]) + ' ' + r1(VP.H - p[1]); for (const [a, b] of E) { o += (p && p[0] === a[0] && p[1] === a[1] ? '' : 'M' + c(a)) + 'L' + c(b); p = b; } return o; };
  const outline = r => rings(r).filter(g => g.length > 2).map(line).join(' ');
  // where two nations at war touch
  function fronts() {
    const R = (M.regions || []).filter(alive), F = [];
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (at(R[i], R[j])) F.push(...memo('f' + JSON.stringify([R[i].points, R[i].extra, R[i].occ, R[j].points, R[j].extra, R[j].occ]), () => front(R[i], R[j])));
    return F;
  }
  function front(a, b) {
    const A = clean(land(a)), B = clean(land(b)), oa = side(a, 'occ'), ob = side(b, 'occ'), EB = B.flatMap(GEO.edges), out = [];
    const dist = (E, x, y) => { let m = 1e9; for (const [p, q] of E) { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy)); if (m < 1) break; } return m; };
    const walk = (E, ok) => { let run = null; for (const [p, q] of E) { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 22)); for (let k = 0; k < n; k++) { const s = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], e = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n]; if (ok((s[0] + e[0]) / 2, (s[1] + e[1]) / 2, (e[0] - s[0]), (e[1] - s[1]))) { if (run && Math.hypot(run[run.length - 1][0] - s[0], run[run.length - 1][1] - s[1]) < .01) run.push(e); else out.push(run = [s, e]); } else run = null; } } };
    const held = (x, y, dx, dy) => { const l = Math.hypot(dx, dy) || 1, u = -dy / l * 7, v = dx / l * 7; return [[x + u, y + v], [x - u, y - v]].some(([m, n]) => GEO.hit(oa, m, n) || GEO.hit(ob, m, n)); };
    walk(A.flatMap(GEO.edges), (x, y, dx, dy) => dist(EB, x, y) < 9 && !held(x, y, dx, dy));   // the old border is quiet where one of them already holds the far side
    for (const [O, own, foe] of [[oa, A, B], [ob, B, A]]) if (O.length) { const EO = own.flatMap(GEO.edges); walk(clean(O).flatMap(GEO.edges), (x, y, dx, dy) => { const l = Math.hypot(dx, dy) || 1, u = -dy / l * 5, v = dx / l * 5, s = GEO.hit(foe, x + u, y + v) && GEO.hit(foe, x - u, y - v); return s && dist(EO, x, y) > 6; }); }
    return out.map(r => 'M' + r.map(p => r1(p[0]) + ' ' + r1(VP.H - p[1])).join('L'));
  }
  const hatch = r => { const c = esc(r.color || '#7c3aed'), id = esc(r.id); return `<pattern id="oc_${id}" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="rotate(45)"><rect width="20" height="20" fill="${c}" fill-opacity=".16"/><rect width="9" height="20" fill="${c}" fill-opacity=".78"/></pattern><pattern id="cn_${id}" patternUnits="userSpaceOnUse" width="26" height="26" patternTransform="rotate(45)"><path d="M0 5H26M5 0V26" stroke="${c}" stroke-width="4" stroke-opacity=".8"/></pattern>`; };
  const shown = () => lv('fronts', true) && (M.regions || []).some(r => r.occ || r.con || (r.war || []).length);
  function svg() {   // over the regions
    let defs = '', h = '';
    if (lv('fronts', true) || mode === 'take') {
      (M.regions || []).forEach(r => { if (!r.occ && !r.con) return; defs += hatch(r); const c = esc(r.color || '#7c3aed');
        [['con', 'cn_', '4 7'], ['occ', 'oc_', '']].forEach(([k, p, da]) => { if (!r[k]) return; const d = r[k].map(g => ptsPath(g, true)).join(' '), l = r[k].map(line).join(' '); h += `<g data-k="region" data-id="${esc(r.id)}"><path d="${d}" fill="url(#${p}${esc(r.id)})" class="rg-occ"/><path d="${l}" fill="none" stroke="${c}" stroke-width="3" ${da ? `stroke-dasharray="${da}"` : ''}/></g>`; }); });
      fronts().forEach(d => { h += `<g class="frl"><path d="${d}" fill="none" stroke="#0c0a14" stroke-opacity=".78" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff4d5e" stroke-width="15" stroke-dasharray="3 12"/><path d="${d}" fill="none" stroke="#ff4d5e" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd9c9" stroke-width="1.4" stroke-linejoin="round"/></g>`; });
    }
    const g = ghost && (M.history || []).find(x => x.id === ghost);
    if (g) g.regions.forEach(r => { h += `<path d="${[r.points, ...(r.extra || [])].map(line).join(' ')}" fill="none" stroke="#0c0a14" stroke-opacity=".6" stroke-width="6"/><path d="${[r.points, ...(r.extra || [])].map(line).join(' ')}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="9 7"/>`; });
    return { defs, h };
  }
  function draftSVG() {
    if (!live || !live.length) return ''; const W = reg(T.who), c = esc((W && W.color) || '#fff'), d = 'M' + live.map(p => p[0] + ' ' + r1(VP.H - p[1])).join('L') + (live.length < 2 ? 'L' + (live[0][0] + .1) + ' ' + r1(VP.H - live[0][1]) : '');
    return T.pen === 'brush' ? `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".55" data-mw="${T.size * 2}" stroke-width="${T.size * 2}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}Z" fill="${c}" fill-opacity=".28"/><path d="${d}" fill="none" stroke="#0c0a14" stroke-opacity=".6" stroke-width="6"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="7 5"/>`;
  }

  // ── nations, wars and saved borders (the side panel) ──
  const foes = r => (M.regions || []).filter(x => x !== r && at(r, x));
  const sword = '<svg class="swd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-label="At war"><path d="M4 4l11 11M20 4L9 15M6 17l-3 3M18 17l3 3M5 14l5 5M19 14l-5 5"/></svg>';
  function info(r) {
    const f = foes(r), h = side(r, 'occ'), c = side(r, 'con'), held = (M.regions || []).filter(x => x !== r && x.occ && GEO.both(side(x, 'occ'), land(r)).length); let o = '', z = size(r);
    if (z) o += `<div class="pd">About ${z}</div>`; if (f.length) o += `<div class="pwar">${sword} At war with ${f.map(x => esc(x.name)).join(', ')}</div>`;
    if (h.length) o += `<div class="pd">Occupies ${say(px2(h)) || 'land'} beyond its border</div>`; if (c.length) o += `<div class="pd">Fighting over ${say(px2(c)) || 'land'}</div>`; held.forEach(x => { o += `<div class="pd">Partly occupied by ${esc(x.name)}</div>`; });
    return o;
  }
  function panel() {
    const R = (M.regions || []).filter(alive).map(r => [r, px2(land(r))]).sort((a, b) => b[1] - a[1]); let h = '';
    if (DM) h += `<div class="nbar"><button class="btn sm pri" data-act="t-take">Take land</button><button class="btn sm" data-act="t-border">Move a border</button><button class="btn sm" data-act="t-region">New region</button></div>`;
    const W = []; R.forEach(([a], i) => R.slice(i + 1).forEach(([b]) => { if (at(a, b)) W.push([a, b]); }));
    if (W.length || DM) h += `<div class="sh">Wars${DM && R.length > 1 ? '<button class="btn sm" data-act="war-new">+ War</button>' : ''}</div>` + (W.map(([a, b]) => `<div class="it" data-act="go-region" data-id="${esc(a.id)}"><span class="wr">${sword}</span><span class="in">${esc(a.name)} <span style="color:var(--text3)">and</span> ${esc(b.name)}</span>${DM ? `<button class="le" data-act="war-end" data-id="${esc(a.id)}" data-b="${esc(b.id)}" title="Make peace" aria-label="Make peace">✕</button>` : ''}</div>`).join('') || '<div class="note">No wars. Add one and the front line is drawn wherever the two sides meet.</div>');
    h += `<div class="sh">Nations and regions</div>` + (R.map(([r, v]) => `<div class="it nat ${hidOf(r, null) ? 'hid' : ''}" data-act="go-region" data-id="${esc(r.id)}">${r.flag ? `<img class="nfl" src="${esc(r.flag)}" alt="" loading="lazy">` : `<span class="nfl" style="background:${esc(r.color)}"></span>`}<span class="in"><b>${esc(r.name)}</b><small>${esc([say(v), r.faction].filter(Boolean).join(' · '))}</small></span>${foes(r).length ? `<span class="wr">${sword}</span>` : ''}${DM ? `<button class="le tk2" data-act="take-for" data-id="${esc(r.id)}" title="Take land for ${esc(r.name)}" aria-label="Take land">+ Land</button>` : ''}</div>`).join('') || '<div class="empty">No regions on this map</div>');
    if (DM) h += `<div class="sh">Saved borders<button class="btn sm" data-act="hist-save">Save now</button></div>` + ((M.history || []).map(x => `<div class="it" style="cursor:default"><span class="in">${esc(x.name)}<small style="display:block;color:var(--text3);font-size:11px">${esc(new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</small></span><button class="btn sm ${ghost === x.id ? 'on' : ''}" data-act="hist-show" data-id="${esc(x.id)}">Compare</button><button class="btn sm" data-act="hist-back" data-id="${esc(x.id)}">Restore</button><button class="le" data-act="hist-del" data-id="${esc(x.id)}" aria-label="Delete saved borders">✕</button></div>`).reverse().join('') || '<div class="note">Save the borders before a campaign turn, then compare or go back to them later. Players don\'t see these.</div>');
    return h;
  }
  const setWar = (a, b, on) => { [[a, b], [b, a]].forEach(([x, y]) => { const s = new Set(x.war || []); on ? s.add(y.id) : s.delete(y.id); if (s.size) x.war = [...s]; else delete x.war; }); };
  const names = (id, cur) => `<select class="sel" id="${id}" style="width:100%">${M.regions.slice().sort((a, b) => a.name.localeCompare(b.name)).map(r => `<option value="${esc(r.id)}"${r.id === cur ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`;
  function act(a, id, t) {
    if (a === 't-take') { mode === 'take' ? setMode('view') : start(); return true; }
    if (a === 'take-for') { closePop(); if (innerWidth <= 760) { sideOpen = false; } start(id); renderTools(); return true; }
    if (a === 'take-set') { set(t.dataset.k, t.dataset.v); return true; }
    if (a === 'take-all') { const F = reg(T.from); if (F) done(land(F)); return true; }
    if (a === 'war-new') { const r = M.regions.find(x => /rimmar/i.test(x.name)) || M.regions[0]; form('New war', `<div class="fg"><label class="fl" for="w-a">Between</label>${names('w-a', r.id)}</div><div class="fg"><label class="fl" for="w-b">And</label>${names('w-b', (M.regions.find(x => x !== r) || r).id)}</div><div class="fh">Players see the war and its front line, unless you hide one of the regions.</div>`, [{ t: 'Cancel' }, { t: 'Add', cls: 'pri', fn: () => { const A = reg($('w-a').value), B = reg($('w-b').value); if (A === B) { toast('Choose two different nations'); return false; } snap(); setWar(A, B, true); setLv('fronts', true); changed(); toast(`${A.name} and ${B.name} are at war`); } }]); return true; }
    if (a === 'war-end') { const A = reg(id), B = reg(t.dataset.b); if (A && B) { snap(); setWar(A, B, false); changed(); toast(`Peace between ${A.name} and ${B.name}`); } return true; }
    if (a === 'hist-save') { form('Save the borders', `<div class="fg"><label class="fl" for="h-n">Name</label><input class="inp" id="h-n" value="${esc(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }))}" placeholder="Before the siege of…"></div>`, [{ t: 'Cancel' }, { t: 'Save', cls: 'pri', fn: () => { snap(); M.history = (M.history || []).concat([{ id: uid(), name: val('h-n') || 'Borders', at: Date.now(), regions: M.regions.map(r => JSON.parse(JSON.stringify({ id: r.id, name: r.name, points: r.points, extra: r.extra, occ: r.occ, con: r.con, war: r.war, all: Object.assign({}, r, { points: undefined, extra: undefined, occ: undefined, con: undefined }) }))) }]).slice(-30); changed({ draw: false }); toast('Borders saved'); } }]); return true; }
    if (a === 'hist-show') { ghost = ghost === id ? null : id; if (ghost) setLv('regions', true); drawAll(); renderSide(); renderTools(); return true; }
    if (a === 'hist-del') { const x = (M.history || []).find(q => q.id === id); if (x && confirm(`Delete the saved borders "${x.name}"?`)) { snap(); M.history = M.history.filter(q => q !== x); if (ghost === id) ghost = null; changed(); } return true; }
    if (a === 'hist-back') { const x = (M.history || []).find(q => q.id === id); if (x && confirm(`Put the borders back to "${x.name}"? Names, notes and flags stay as they are now. (Undo brings today's borders back.)`)) { snap(); x.regions.forEach(o => { let r = reg(o.id); if (!r) { r = JSON.parse(JSON.stringify(o.all)); M.regions.push(r); } ['points', 'extra', 'occ', 'con', 'war'].forEach(k => { if (o[k]) r[k] = JSON.parse(JSON.stringify(o[k])); else if (k !== 'points') delete r[k]; }); }); ghost = null; setLv('regions', true); changed(); renderTools(); toast('Borders restored'); } return true; }
    return false;
  }
  return { T, start, pen, hud, finish, svg, draftSVG, panel, info, act, shown, outline, line, clean, land, side, size, foes, at, readable, get ghost() { return ghost; }, clear() { ghost = null; live = null; }, test: { take, stroke, set, fronts } };
})();
