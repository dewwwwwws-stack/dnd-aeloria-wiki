// ═══════════════════════════════════════════════════════════
// 3D VIEW (map3d/): the living land behind the same map. The pins, routes, regions and tools stay the ones above; only the way
// a map point becomes a screen point changes (VP asks here while 3D is on). A map pixel is always k of the 3D land's own
// units, so the scale (pixPerHex) and every distance are the same in both views. Each map with a land of its own is in LANDS.
// ═══════════════════════════════════════════════════════════
const V3 = (() => {
  const PAGES = 'https://dewwwwwws-stack.github.io/dnd-aeloria-wiki/map3d/', FO = 1 / Math.tan(0.38);
  const KEY3 = ST.tv ? 'aelmap_3d_tv' : 'aelmap_3d';
  let on = false, busy = false, want = ST.tv ? !ST.flat : lsGet(KEY3) === true, frame = null, E = null, base = null, html = null, k = 1, ox = 0, oy = 0, L = null, raf = 0, an = 0; const edits = {};
  let rot = null, pin = null, grab = null, drapeKey = '', drapeT = 0, polys = new Map(), linesAt = 0;
  const HOURS = [[14.5, 'Day'], [17.25, 'Dusk'], [23, 'Night'], [6.75, 'Dawn']];
  // size: the map picture the land was made from; span: how many units wide it lies; ox, oy: where its corner is; near: the closest look
  const LANDS = { dorenia: { size: [4000, 4000], span: 4000, ox: 0, oy: 0, near: 70 }, aeloria: { size: [5724, 3482], span: 3777.84, ox: 111, oy: 851, near: 120 } };
  const landOf = id => { const l = Object.hasOwn(LANDS, id) && LANDS[id], m = WORLD.maps[id]; return l && m && m.w > 0 && Math.abs(m.w / m.h / (l.size[0] / l.size[1]) - 1) < 0.01 ? l : null; };
  const can = () => !!M && !!landOf(MID);
  const box = () => [ox, oy, ox + M.w * k, oy + M.h * k];
  const vr = () => VP.vp.getBoundingClientRect();
  const toC = (lat, lng) => [lng * k + ox, (VP.H - lat) * k + oy];
  const ll = p => ({ lat: VP.H - (p.y - oy) / k, lng: (p.x - ox) / k });
  const scaleOf = d => vr().height * FO / (2 * d) * k, distOf = s => vr().height * FO / 2 / (s / k);
  // map point + height -> screen px (w: how far in front of the camera)
  function pr(x, h, y) { const V = E.VP, r = pr.r, w = V[3] * x + V[7] * h + V[11] * y + V[15]; return [((V[0] * x + V[4] * h + V[8] * y + V[12]) / w + 1) / 2 * r.width, (1 - (V[1] * x + V[5] * h + V[9] * y + V[13]) / w) / 2 * r.height, w]; }
  const ground = (x, y) => (x < 0 || y < 0 || x > 4000 || y > 4000 ? 0 : E.top(x, y)) + 1.5;
  const stand = (x, y) => { const d = E.deck(x, y); return d == null ? ground(x, y) : d + 4; };   // things on Luminos stand up on the city
  const seen = (x, h, y) => E.cam.pit > 1.35 || E.clear(x, h + 4, y);

  // ── the pins, labels, tokens and popups ──
  function place(a) {
    const x = a.x * k + ox, y = a.y * k + oy, h = stand(x, y), p = pr(x, h, y), st = a.el.style;
    if (p[2] < 5 || Math.abs(p[0]) > 9999 || Math.abs(p[1]) > 9999) { st.visibility = 'hidden'; return; }
    st.visibility = ''; st.transform = `translate(${Math.round(p[0])}px,${Math.round(p[1])}px)`;
    if (/\b(mk|lbl|tok)\b/.test(a.el.className)) a.el.classList.toggle('beh', !seen(x, h, y));
  }
  function apply() {
    if (!on) return; pr.r = vr(); if (!pr.r.width) return; if (E.names && MID === 'aeloria') E.names(lv('names3', true), TV.k);
    E.sync(); VP._.anchors.forEach(a => { if (!a.el.isConnected) VP._.anchors.delete(a); else place(a); });
    VP._.fire('view', {}); needle();
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; lines(); });
  }

  // ── routes, borders and drawings: laid along the land, broken where a mountain hides them ──
  function parse(d) {
    let c = polys.get(d); if (c) return c;
    c = (d.match(/M[^M]*/g) || []).map(t => {
      const n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), closed = /z\s*$/i.test(t), P = []; for (let i = 0; i + 1 < n.length; i += 2) P.push([n[i] * k + ox, n[i + 1] * k + oy]);
      if (closed && P.length) P.push(P[0]);
      const Q = [];
      P.forEach((p, i) => { if (i) { const q = P[i - 1], m = Math.min(400, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 10)); for (let j = 1; j < m; j++) Q.push([q[0] + (p[0] - q[0]) * j / m, q[1] + (p[1] - q[1]) * j / m]); } Q.push(p.slice()); });
      Q.forEach(q => { q[2] = ground(q[0], q[1]); });
      // a road that starts or ends in Luminos climbs to it; one that passes beneath stays on the ground
      if (!closed && Q.length) for (const dir of [1, -1]) for (let i = dir > 0 ? 0 : Q.length - 1; Q[i]; i += dir) { const u = E.deck(Q[i][0], Q[i][1]); if (u == null) break; Q[i][2] = u + 4; }
      return { Q, closed };
    });
    if (polys.size > 500) polys.clear();
    polys.set(d, c); return c;
  }
  function shape(d, solid) {
    let o = '';
    for (const { Q, closed } of parse(d)) {
      if (solid && closed) {   // a filled shape is cut where it runs behind the camera
        const V = E.VP, W = q => V[3] * q[0] + V[7] * q[2] + V[11] * q[1] + V[15], R = []; const N = 8;
        for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], wa = W(a), wb = W(b); if (wa > N) R.push(a); if ((wa > N) !== (wb > N)) { const t = (N - wa) / (wb - wa); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
        if (R.length > 2) o += R.map((q, i) => { const p = pr(q[0], q[2], q[1]); return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('') + 'Z';
        continue;
      }
      let pen = false, last = null;
      for (const q of Q) {
        const p = pr(q[0], q[2], q[1]), r = pr.r, off = p[2] < 8 || p[0] < -400 || p[1] < -400 || p[0] > r.width + 400 || p[1] > r.height + 400;
        if (off || !seen(q[0], q[2], q[1])) { pen = false; last = null; continue; }
        if (pen && last && Math.abs(p[0] - last[0]) < 1.5 && Math.abs(p[1] - last[1]) < 1.5 && q !== Q[Q.length - 1]) continue;
        o += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); pen = true; last = p;
      }
    }
    return o || 'M-99 -99';
  }
  // lines get thicker as you come closer, as they do on the flat map (with a floor, since there is no painted road underneath)
  const widths = strokeTo;
  function flatAgain() {   // back to the flat map's own numbers
    VP.svg.querySelectorAll('g path, g circle').forEach(e => { if (e.__d != null) e.setAttribute('d', e.__d); if (e.__w) { e.setAttribute('stroke-width', e.__w); if (e.__a) e.setAttribute('stroke-dasharray', e.__a); } if (e.__c0) for (const a in e.__c0) e.__c0[a] == null || e.setAttribute(a, e.__c0[a]); e.__d = e.__w = e.__a = e.__z = e.__c = e.__c0 = null; });
  }
  function lines() {
    if (!on || !pr.r) return; const done = new Map(), z = Math.max(.42, Math.min(2.2, Math.round(api.scale * 25) / 25));
    VP.svg.querySelectorAll('g path, g circle').forEach(e => {
      if (e.tagName === 'circle') {
        if (!e.__c) { e.__c0 = {}; for (const a of ['cx', 'cy', 'r', 'stroke-width']) e.__c0[a] = e.getAttribute(a); const g = a => +e.getAttribute(a); e.__c = [g('cx') * k + ox, g('cy') * k + oy, g('r') * VP.scale, g('stroke-width') * VP.scale]; }
        const c = e.__c, p = pr(c[0], stand(c[0], c[1]), c[1]); e.setAttribute('cx', p[0]); e.setAttribute('cy', p[1]); e.setAttribute('r', p[2] > 5 ? c[2] : 0); if (c[3]) e.setAttribute('stroke-width', c[3]); return;
      }
      if (e.__d == null) e.__d = e.getAttribute('d');
      const f = e.getAttribute('fill'), solid = f && f !== 'none', key = (solid ? 's' : 'l') + e.__d;
      let v = done.get(key); if (v == null) done.set(key, v = shape(e.__d, solid)); e.setAttribute('d', v); widths(e, z, api.scale);
    });
  }
  const watch = new MutationObserver(m => { if (!on) return; lines(); if (m.some(x => x.target.id === 'g-regions')) drape(); });

  // ── nations: their colours and flags are laid on the land itself ──
  const flags = new Map();
  const flagUrl = u => String(u).replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/([^?]+).*$/, 'https://raw.githubusercontent.com/$1/$2');
  function flag(u) { if (!flags.has(u)) { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { i.ok = true; drapeKey = ''; drape(); }; i.src = flagUrl(u); flags.set(u, i); } return flags.get(u); }
  function drape() { clearTimeout(drapeT); drapeT = setTimeout(drapeNow, 60); }
  function drapeNow() {
    if (!on) return;
    const show = regionsOn() && !E.isUnder, all = (M.regions || []).filter(r => r.points && r.points.length > 2), R = show ? all.filter(regShown) : [], O = E.isUnder || !(lv('fronts', true) || mode === 'take') ? [] : all.filter(r => r.occ || r.con), fl = lv('flags', true), key = JSON.stringify([fl, R.map(r => [r.points, r.extra, r.color, r.flag, r.flag && !!flag(r.flag).ok, hidOf(r, null)]), O.map(r => [r.occ, r.con, r.color])]);
    if (key === drapeKey) return; drapeKey = key;
    if (!R.length && !O.length) { E.drape(null); return; }
    const n = 2048, c = document.createElement('canvas'), g = c.getContext('2d'), q = n / 4000 * k, u0 = ox * n / 4000, v0 = oy * n / 4000; c.width = c.height = n;
    R.forEach(r => {
      const P = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      rings(r).filter(o => o.length > 2).forEach(o => { o.forEach((p, i) => { const x = p.lng * q + u0, y = (VP.H - p.lat) * q + v0; i ? P.lineTo(x, y) : P.moveTo(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); P.closePath(); });
      g.save(); const o = hidOf(r, null) ? 0.5 : 1, im = fl && r.flag && flag(r.flag);
      g.globalAlpha = o * (im && im.ok ? 0.3 : 0.42); g.fillStyle = r.color || '#7c3aed'; g.fill(P);
      if (im && im.ok) { g.clip(P); g.globalAlpha = o * 0.36; const w = x1 - x0, h = y1 - y0, s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; g.drawImage(im, x0 + (w - iw) / 2, y0 + (h - ih) / 2, iw, ih); }
      g.restore(); g.save(); g.clip(P); g.setTransform(q, 0, 0, q, u0, v0); g.strokeStyle = r.color || '#7c3aed'; g.lineJoin = 'round'; g.globalAlpha = o * .34; g.lineWidth = 60; const L = new Path2D(WAR.outline(r)); g.stroke(L); g.globalAlpha = o * .4; g.lineWidth = 24; g.stroke(L);
      g.restore();
    });
    // occupied land is striped in the occupier's colour, contested land cross-hatched
    O.forEach(r => [['occ', 20, 9, .8], ['con', 26, 4, .85]].forEach(([k, step, w, al]) => {
      if (!r[k]) return; const P = new Path2D(r[k].map(o => ptsPath(o, true)).join(' ')); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; r[k].flat().forEach(p => { x0 = Math.min(x0, p.lng); x1 = Math.max(x1, p.lng); y0 = Math.min(y0, VP.H - p.lat); y1 = Math.max(y1, VP.H - p.lat); });
      g.save(); g.setTransform(q, 0, 0, q, u0, v0); g.clip(P); g.fillStyle = g.strokeStyle = r.color || '#7c3aed'; g.globalAlpha = .16; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = al; g.lineWidth = w; g.beginPath(); const h = y1 - y0, t = step * 1.414;
      for (let x = Math.floor((x0 - h) / t) * t; x < x1; x += t) { g.moveTo(x, y1); g.lineTo(x + h, y0); if (k === 'con') { g.moveTo(x, y0); g.lineTo(x + h, y1); } } g.stroke(); g.restore();
    }));
    E.drape(c);
  }

  // ── moving about ──
  const dMin = () => L ? L.near : 70, dMax = () => Math.min(11000, distOf(VP.fitS * 0.6));
  const at = e => { const r = vr(); return [e.clientX - r.left, e.clientY - r.top]; };
  const lim = () => { const c = E.cam; const b = box(); c.d = Math.max(dMin(), Math.min(dMax(), c.d)); c.pit = Math.max(0.2, Math.min(1.55, c.pit)); c.x = Math.max(b[0], Math.min(b[2], c.x)); c.y = Math.max(b[1], Math.min(b[3], c.y)); };
  function go(t, ms, glide) {
    cancelAnimationFrame(an); const c = E.cam, a = { x: c.x, y: c.y, d: c.d, pit: c.pit, yaw: c.yaw }, t0 = performance.now(), D = ms == null ? 600 : ms;
    if (t.yaw != null) { let q = (t.yaw - a.yaw) % (2 * Math.PI); if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; t = Object.assign({}, t, { yaw: a.yaw + q }); }
    const put = e => { for (const q in t) c[q] = q === 'd' ? a.d * Math.pow(t.d / a.d, e) : a[q] + (t[q] - a[q]) * e; lim(); apply(); };
    if (D <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { put(1); return; }
    const step = n => { if (!on) return; const u = Math.min(1, (n - t0) / D), e = glide ? 1 - (1 - u) * (1 - u) : u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; put(e); if (u < 1) an = requestAnimationFrame(step); }; an = requestAnimationFrame(step);
  }
  function zoomAt(f, cx, cy) {
    cancelAnimationFrame(an); const r = vr(), a = E.hit(cx - r.left, cy - r.top), c = E.cam, o = c.d; c.d = Math.max(dMin(), Math.min(dMax(), o / f));
    if (a) { const t = 1 - c.d / o; c.x += (a.x - c.x) * t; c.y += (a.y - c.y) * t; } lim(); apply();
  }
  // the whole map in view at this tilt: the south edge at the bottom, the north edge near the top
  function whole(p) { const T = 1 / FO, U = T * .86, S = T / (Math.sin(p) + T * Math.cos(p)), N = U / (Math.sin(p) - U * Math.cos(p)), b = box(), d = Math.max((b[3] - b[1]) / (S + N), Math.min(distOf(VP.fitS), 9000)); return { x: (b[0] + b[2]) / 2, y: b[3] - d * S, d, yaw: 0, pit: p }; }
  const api = {
    apply, place, zoomAt,
    get scale() { return scaleOf(E.cam.d); },
    scr: (lat, lng) => { const [x, y] = toC(lat, lng); pr.r = vr(); const p = pr(x, stand(x, y), y); return { x: p[0], y: p[1] }; },
    dist: (a, b) => { const p = api.scr(a.lat, a.lng), q = api.scr(b.lat, b.lng); return Math.hypot(p.x - q.x, p.y - q.y); },
    mapAt: (cx, cy) => { const r = vr(), h = E.hit(cx - r.left, cy - r.top); return h ? ll(h) : { lat: -1e6, lng: -1e6 }; },
    fit: anim => go(whole(E.cam.pit), anim ? 600 : 0),
    flyTo: (lat, lng, s) => { const [x, y] = toC(lat, lng); go({ x, y, d: distOf(s || Math.max(api.scale, VP.fitS * 3)) }); },
    bounds: (x0, y0, x1, y1, pad) => { const r = vr(), s = Math.min((r.width - pad * 2) / Math.max(1, x1 - x0), (r.height - pad * 2) / Math.max(1, y1 - y0)); go({ x: (x0 + x1) / 2 * k + ox, y: (y0 + y1) / 2 * k + oy, d: Math.max(dMin() * 2, distOf(Math.max(.01, s))) }); },
    // right-drag, or Shift / Ctrl and drag: turn and tilt
    down: e => { if (e.pointerType !== 'mouse' || e.target.closest('.vp-nopan') && !e.button) return false; if (!(e.button === 2 || e.button === 1 || e.button === 0 && (e.shiftKey || e.ctrlKey) && mode === 'view')) return false; cancelAnimationFrame(an); rot = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: E.cam.yaw, pit: E.cam.pit, m: false, t: e.target, menu: e.button === 2 || e.ctrlKey }; try { VP.vp.setPointerCapture(e.pointerId); } catch (x) {} return true; },
    move: e => { if (!rot || rot.id !== e.pointerId) return false; const dx = e.clientX - rot.x, dy = e.clientY - rot.y; if (!rot.m && Math.hypot(dx, dy) < 5) return true; rot.m = true; E.cam.yaw = rot.yaw - dx * 0.006; E.cam.pit = rot.pit + dy * 0.005; lim(); apply(); return true; },
    up: e => { if (!rot || rot.id !== e.pointerId) return false; const q = rot; rot = null; if (!q.m && q.menu) VP._.fire('contextmenu', Object.assign(api.mapAt(e.clientX, e.clientY), { target: q.t, cx: e.clientX, cy: e.clientY })); return true; },
    grab: e => { cancelAnimationFrame(an); grab = E.hit(...at(e)); },
    // the spot under the finger stays under it
    pan: e => { if (!grab) return; for (let i = 0; i < 2; i++) { const p = E.at(...at(e), grab.h); if (!p || Math.hypot(p.x - grab.x, p.y - grab.y) > E.cam.d * 1.5) return; E.cam.x += grab.x - p.x; E.cam.y += grab.y - p.y; lim(); E.sync(); } apply(); },
    // two fingers: pinch to zoom, twist to turn, slide up or down to tilt
    pinch: (a, b, first) => { const d = Math.hypot(a.x - b.x, a.y - b.y), t = Math.atan2(b.y - a.y, b.x - a.x), y = (a.y + b.y) / 2, x = (a.x + b.x) / 2, c = E.cam; if (first || !pin) { pin = { d, t, y, x }; return; }
      let q = t - pin.t; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; c.yaw += q; c.pit += (y - pin.y) * 0.005; pin.t = t; pin.y = y; const f = d / pin.d; pin.d = d; zoomAt(f, x, y); }
  };

  // ── the little panel ──
  function needle() { const n = $('v3n'); if (n) n.style.transform = `rotate(${E.cam.yaw}rad)`; }
  function ctl() {
    let b = $('v3c'); if (!on) { if (b) b.hidden = true; return; }
    if (!b) { b = document.createElement('div'); b.id = 'v3c'; b.className = 'vp-nopan'; VP.vp.appendChild(b); b.onclick = e => { const t = e.target.closest('[data-v]'); if (t) act(t.dataset.v); }; }
    b.hidden = false; const h = HOURS.find(q => Math.abs(q[0] - E.hour) < .2) || [0, 'Light'];
    const B = (v, t, i, p) => `<button data-v="${v}" title="${t}" aria-label="${t}"${p == null ? '' : ` aria-pressed="${p}"`}>${i}</button>`;
    b.innerHTML = `<div>${B('l', 'Turn left', '↶')}${B('n', 'North up', '<i id="v3n">▲</i>')}${B('r', 'Turn right', '↷')}</div>` + B('t', 'Tilt', E.cam.pit > 1.3 ? 'Tilt' : 'From above') + (E.hasUnder === false ? '' : B('d', 'The Underdark, beneath the same map', E.isUnder ? 'Surface' : 'Underground', E.isUnder)) + (E.isUnder ? '' : B('h', 'Time of day', h[1])) + B('m', 'Moving water, wind and flames', 'Motion', E.motion) + (E.hasLuminos && !E.isUnder ? B('u', 'Show the flying city of Luminos', 'Luminos', E.luminos) : '');
    needle();
  }
  // the Underdark: the same place on the map, one world down. Surface pins and roads stay up there; parties and measuring come along
  let going = false;
  async function below(v) {
    if (!E || going || E.isUnder === v || E.hasUnder === false) return; going = true; if (mode !== 'view' && mode !== 'measure') setMode('view'); closePop(); bar(40); await new Promise(r => setTimeout(r, 60));
    try { await E.under(v); } catch (e) { toast("The Underdark couldn't be opened"); }
    going = false; bar(null); if (!E) return; const u = E.isUnder; VP.vp.classList.toggle('ug', u); document.body.classList.toggle('v3ug', u); polys.clear(); drapeKey = ''; if (u) E.drape(null); drape(); apply(); ctl();
  }
  function act(v) {
    const c = E.cam;
    if (v === 'l' || v === 'r') go({ yaw: c.yaw + (v === 'l' ? -1 : 1) * Math.PI / 4 }, 350);
    else if (v === 'n') go({ yaw: 0 }, 450);
    else if (v === 't') { go({ pit: c.pit > 1.3 ? 0.75 : 1.55 }, 500); setTimeout(ctl, 540); }
    else if (v === 'h') { const i = HOURS.findIndex(q => Math.abs(q[0] - E.hour) < .2); E.hour = HOURS[(i + 1) % HOURS.length][0]; }
    else if (v === 'd') { below(!E.isUnder); return; }
    else if (v === 'm') E.motion = !E.motion;
    else if (v === 'u') { E.luminos = !E.luminos; polys.clear(); apply(); }
    ctl();
  }

  // ── loading ──
  async function source() {
    if (html) return html;
    const tries = []; try { const u = new URL('map3d/', document.baseURI); if (/^https?:$/.test(u.protocol)) tries.push(u.href); } catch (e) {} if (!tries.includes(PAGES)) tries.push(PAGES);
    for (const u of tries) { try { const r = await fetch(u + 'editor.html', { cache: 'no-cache' }); if (r.ok) { const t = await r.text(); if (t.includes('__M3')) { base = u; return (html = t); } } } catch (e) {} }
    throw new Error("The 3D map couldn't be reached");
  }
  // embed: the land alone, driven from here; otherwise the whole editor
  async function page(embed) { const t = await source(), h = `<base href="${esc(base)}">` + `<script>window.__BASE='${MID}'${embed ? ';window.__EMBED=1' : ''}<\/script>`; return /<head[^>]*>/i.test(t) ? t.replace(/<head[^>]*>/i, m => m + h) : h + t; }
  function bar(p) { let b = $('v3l'); if (p == null) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'v3l'; b.setAttribute('role', 'status'); b.innerHTML = '<span>Raising the land…</span><i><b></b></i>'; VP.vp.appendChild(b); } b.querySelector('b').style.width = p + '%'; }
  async function load() {
    if (E) return;
    const c = document.createElement('canvas').getContext('webgl2'); if (!c) throw new Error("This device can't show 3D maps"); c.getExtension('WEBGL_lose_context')?.loseContext();
    bar(3); const src = await page(true); bar(8);
    const f = document.createElement('iframe'); f.id = 'v3f'; f.tabIndex = -1; f.title = 'The land in 3D'; f.setAttribute('aria-hidden', 'true'); if (edits[MID]) f.__m3 = { edits: edits[MID] };
    VP.vp.insertBefore(f, VP.vp.firstChild); f.srcdoc = src; frame = f;
    const t0 = Date.now(); let last = -1, lastT = t0;
    for (;;) {
      await new Promise(r => setTimeout(r, 120)); if (frame !== f) throw new Error('');
      const e = f.contentWindow && f.contentWindow.__M3; if (e && e.err) throw new Error(e.err); if (e && e.ready) { E = e; break; }
      if (!e && Date.now() - t0 > 6000 && f.contentDocument && f.contentDocument.readyState === 'complete') throw new Error("The 3D map didn't start");
      const p = e ? e.prog : 0; if (p !== last) { last = p; lastT = Date.now(); bar(8 + p * .86); } if (Date.now() - lastT > 60000) throw new Error('The 3D map took too long to load');
    }
    E.quiet(); f.contentWindow.addEventListener('error', () => {});
  }
  function drop() { if (frame) frame.remove(); frame = null; E = null; drapeKey = ''; polys.clear(); }
  async function enable() {
    if (on || busy || !can()) return; busy = true; renderTools();
    const id = MID; L = landOf(id);
    try { await load(); if (MID !== id) throw new Error(''); } catch (e) { bar(null); drop(); busy = false; if (MID !== id) { renderTools(); if (want && can()) setTimeout(enable, 60); return; } want = false; lsSet(KEY3, false); renderTools(); if (e.message) toast(e.message + '. Showing the flat map.'); return; }
    bar(null); busy = false; if (!can()) { renderTools(); return; }
    k = L.span / M.w; ox = L.ox; oy = L.oy; const s = VP._.s, r = vr(), c = E.cam;
    c.x = (r.width / 2 - VP._.tx) / s * k + ox; c.y = (r.height / 2 - VP._.ty) / s * k + oy; c.d = distOf(s); c.yaw = 0; c.pit = 1.55;
    on = true; frame.style.visibility = ''; frame.style.display = ''; lim(); VP.vp.classList.add('d3'); VP.svg.removeAttribute('viewBox'); VP.setD3(api); polys.clear(); drapeKey = '';
    watch.observe(VP.svg, { childList: true, subtree: true }); apply(); lines(); drape(); go(s < VP.fitS * 1.15 ? whole(.95) : { pit: .95 }, 900); setTimeout(ctl, 950); ctl(); drawAll(); renderTools(); renderSide();
  }
  function disable() {
    if (!on) return; if (E.isUnder) { below(false); } VP.vp.classList.remove('ug'); document.body.classList.remove('v3ug'); cancelAnimationFrame(an); const s = api.scale, c = { x: (E.cam.x - ox) / k, y: (E.cam.y - oy) / k }, r = vr(); on = false; watch.disconnect(); flatAgain(); VP.setD3(null); VP.vp.classList.remove('d3');
    VP.svg.setAttribute('viewBox', `0 0 ${VP.W} ${VP.H}`); frame.style.display = 'none';
    VP._.anchors.forEach(a => { a.el.style.visibility = ''; a.el.classList.remove('beh'); });
    VP._.set(s, r.width / 2 - c.x * s, r.height / 2 - c.y * s); drawAll(); ctl(); renderTools(); renderSide();
  }
  return {
    get on() { return on; }, get busy() { return busy; }, can, get E() { return E; },
    get wants() { return want; },
    // where this map is looking, and looking there from another screen (the table TV)
    look() { const c = E.cam, r = vr(), a = Math.min(1, r.width / Math.max(1, r.height)), q = n => Math.round(n * 1000) / 1000; return { x: Math.round((c.x - ox) / k * 10) / 10, y: Math.round((c.y - oy) / k * 10) / 10, span: Math.round(2 * c.d / FO * a / k * 10) / 10, pit: q(c.pit), yaw: q(c.yaw), hour: E.hour, under: !!E.isUnder, motion: !!E.motion, lum: !!E.luminos }; },
    async show(o, ms) {
      if (!on) return; const n = (v, a, b, d) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d, c = E.cam;
      if (typeof o.under === 'boolean' && o.under !== !!E.isUnder) await below(o.under); if (!on) return;
      const h = n(o.hour, 0, 24, E.hour); if (Math.abs(h - E.hour) > .01) E.hour = h; if (typeof o.motion === 'boolean' && o.motion !== !!E.motion) E.motion = o.motion; if (!E.isUnder && typeof o.lum === 'boolean' && o.lum !== !!E.luminos) { E.luminos = o.lum; polys.clear(); }
      const r = vr(), a = Math.min(1, r.width / Math.max(1, r.height)); go({ x: o.x * k + ox, y: o.y * k + oy, d: n(o.span * k * FO / 2 / a, 70, 11000, c.d), pit: n(o.pit, .2, 1.55, c.pit), yaw: n(o.yaw, -99, 99, c.yaw) }, ms, true); ctl();
    },
    surface() { if (on && E.isUnder) below(false); },   // a place was picked from the list: it is up there
    toggle() { want = !on; lsSet(KEY3, want); on ? disable() : enable(); },
    // about to open another map: this land is put away first, while its own numbers still hold
    leave(id) { if (id === MID || !E && !busy) return; if (on) disable(); drop(); },
    // another map was opened: 3D is only there for the maps that have it
    map() { if (on && !can()) disable(); else if (on) { VP.svg.removeAttribute('viewBox'); apply(); } else if (want && can()) setTimeout(enable, 60); },
    // the DM's terrain editor, over the map; publishing goes through the sheet
    async editor() {
      if ($('v3e')) return; const o = document.createElement('div'); o.id = 'v3e'; o.innerHTML = '<div class="v3b"><b>Terrain editor</b><span>Drafts stay on this device until you publish</span><button class="btn sm" data-x>Back to the map</button></div><div class="v3w">Opening the editor…</div>'; document.body.appendChild(o);
      const close = () => o.remove(); o.querySelector('[data-x]').onclick = close;
      try {
        const src = await page(false), f = document.createElement('iframe'); f.title = 'Terrain editor'; let sent = false;
        const id = MID; f.__m3 = { publish: async j => { await ST.publish3d(j, id); edits[id] = j; sent = true; } };
        o.querySelector('.v3w').replaceWith(f); f.srcdoc = src;
        o.querySelector('[data-x]').onclick = async () => { const w = f.contentWindow, st = w && w.document.getElementById('state'); if (st && /^(Saving|Unsaved|Not saved|Could not)/.test(st.textContent)) await new Promise(r => setTimeout(r, 1800)); close(); if (sent) { const was = on; if (on) disable(); drop(); if (was || want) enable(); } };
      } catch (e) { close(); toast(e.message); }
    }
  };
})();
