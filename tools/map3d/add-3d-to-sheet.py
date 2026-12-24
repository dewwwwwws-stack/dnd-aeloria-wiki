# Puts the 3D view, the land and war tools and the newer viewer into a CharacterSheet.html that doesn't have them yet:
#   python3 tools/map3d/add-3d-to-sheet.py CharacterSheet.html CharacterSheet.html
# It changes the World Map app (MAP_APP_HTML) and adds the DM's publish step. It stops, changing nothing, if the
# sheet already has the 3D view or if a piece of code it looks for has changed.
import json,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC,DST=sys.argv[1:3];t=open(SRC,encoding='utf-8',newline='').read()
i=t.index('const MAP_APP_HTML = ')+len('const MAP_APP_HTML = ');j=t.index('\n',i);lit=t[i:j].rstrip('\r').rstrip(';');ORIG,AT,END=t,i,i+len(lit);h=json.loads(lit.replace('<\\/','</'))
enc=lambda x:json.dumps(x,ensure_ascii=True).replace('</','<\\/')
if 'const V3 = (() =>' in h: sys.exit('This sheet already has the 3D view.')
same=enc(h)==lit;print('re-encodes the same:',same)
if not same:
  a=enc(h);k=next(n for n in range(min(len(a),len(lit))) if a[n]!=lit[n]);print(repr(a[k-40:k+60]),repr(lit[k-40:k+60]));sys.exit(1)
def r(a,b,n=1):
  global h
  c=h.count(a);assert c==n,(c,a[:90]);h=h.replace(a,b)
# ---- the viewport: ask the 3D camera while it is on
r("  let anim = 0;\n","  let anim = 0, d3 = null;   // d3: the 3D view's camera (V3), while it is on\n")
r("const scr = (lat, lng) => ({","const scr = (lat, lng) => d3 ? d3.scr(lat, lng) : ({")
r("function mapAt(cx, cy) {","function mapAt(cx, cy) { if (d3) return d3.mapAt(cx, cy);")
r("  function apply() {\n","  function apply() {\n    if (d3) { d3.apply(); return; }\n")
r("function place(a) {","function place(a) { if (d3) { d3.place(a); return; }")
r("  function fit(animate) {\n","  function fit(animate) {\n    if (d3) { d3.fit(animate); return; }\n")
r("  function zoomAt(f, cx, cy) {\n","  function zoomAt(f, cx, cy) {\n    if (d3) { d3.zoomAt(f, cx, cy); return; }\n")
r("  function flyTo(lat, lng, scale) {\n","  function flyTo(lat, lng, scale) {\n    if (d3) { d3.flyTo(lat, lng, scale); return; }\n")
r("pad = padPx == null ? 60 : padPx;\n","pad = padPx == null ? 60 : padPx;\n    if (d3) { d3.bounds(x0, y0, x1, y1, pad); return; }\n")
r("  function onDown(e) {\n","  function onDown(e) {\n    if (d3 && d3.down(e)) return;\n")
r("downAt = { x: e.clientX, y: e.clientY, tx, ty, t: Date.now(), target: e.target };","downAt = { x: e.clientX, y: e.clientY, tx, ty, t: Date.now(), target: e.target }; if (d3) d3.grab(e);")
r("cy: (a.y + b.y) / 2, tx, ty };\n","cy: (a.y + b.y) / 2, tx, ty }; if (d3) d3.pinch(a, b, true);\n")
r("  function onMove(e) {\n","  function onMove(e) {\n    if (d3 && d3.move(e)) return;\n")
r("      const [a, b] = [...ptrs.values()];\n      const d = Math.hypot(a.x - b.x, a.y - b.y), cx","      const [a, b] = [...ptrs.values()];\n      if (d3) { d3.pinch(a, b); return; }\n      const d = Math.hypot(a.x - b.x, a.y - b.y), cx")
r("if (moved) { tx = downAt.tx + dx;","if (moved && d3) d3.pan(e);\n    else if (moved) { tx = downAt.tx + dx;")
r("  function onUp(e) {\n","  function onUp(e) {\n    if (d3 && d3.up(e)) return;\n")
r("vp.addEventListener('contextmenu', e => { e.preventDefault();","vp.addEventListener('contextmenu', e => { e.preventDefault(); if (d3) return;")
r("flyTo(m.lat, m.lng, s * 2); });","flyTo(m.lat, m.lng, (d3 ? d3.scale : s) * 2); });")
r("wasHidden = true; return; }\n","wasHidden = true; return; }\n      if (d3) { wasHidden = false; lastW = r.width; lastH = r.height; d3.apply(); return; }\n")
r("setPen: fn => { pen = fn || null; }, toXY,","setPen: fn => { pen = fn || null; }, setD3: x => { d3 = x; },\n    _: { anchors, fire, get s() { return s; }, get tx() { return tx; }, get ty() { return ty; }, set(a, b, c) { s = a; tx = b; ty = c; clamp(); apply(); } }, toXY,")
r("get scale() { return s; }","get scale() { return d3 ? d3.scale : s; }")
r("screenDist: (a, b) => Math.hypot(","screenDist: (a, b) => d3 ? d3.dist(a, b) : Math.hypot(")
# ---- a map picture that doesn't load must not hide the 3D land
r("#zoom { position: absolute;","""/* the 3D view */
#v3f { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; pointer-events: none; background: var(--bg); }
#vp.d3 #vp-world { transform: none !important; inset: 0; width: 100%; height: 100%; outline: 0 !important; }
#vp.d3 #vp-img { display: none; }
#vp.d3 #vp-svg { width: 100%; height: 100%; }
#vp.d3 #vp-svg .rg-fill { fill-opacity: 0; }
#vp.d3 #g-regions path[fill^="url("], #vp.d3 #vp-msg { display: none; }
.beh { opacity: .3; }
.lbl.beh { opacity: .12; }
#vp.d3.names .mk.beh > b { display: none; }
#v3c { position: absolute; left: 10px; top: 118px; z-index: 20; display: grid; gap: 4px; justify-items: start; pointer-events: none; }
#v3c button { pointer-events: auto; }
#v3c[hidden] { display: none; }
#v3c > div { display: flex; }
#v3c button { min-height: 30px; padding: 4px 9px; background: var(--bg2); border: 1px solid var(--border2, var(--border)); border-radius: var(--radius, 6px); color: var(--text2); font-family: var(--font-label, var(--font-ui)); font-size: 11px; font-weight: 500; letter-spacing: .3px; text-transform: uppercase; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
#v3c > div button { width: 32px; padding: 0; font-size: 15px; }
#v3c button:hover, #v3c button[aria-pressed=true] { color: var(--accent); border-color: var(--accent); }
#v3n { display: inline-block; font-style: normal; font-size: 12px; }
#vp.ug #g-routes, #vp.ug #g-regions, #vp.ug .mk, #vp.ug .lbl { display: none; }
body.v3ug [data-act="t-political"], body.v3ug [data-act="t-pin"], body.v3ug [data-act="t-marker"], body.v3ug [data-act="t-route"], body.v3ug [data-act="t-region"], body.v3ug [data-act="t-border"], body.v3ug [data-act="t-label"], body.v3ug [data-act="t-party"], body.v3ug [data-act="t-scale"] { display: none; }
#v3l { position: absolute; inset: 0; z-index: 21; display: grid; place-content: center; justify-items: center; gap: 10px; background: color-mix(in srgb, var(--bg) 72%, transparent); font-family: var(--font-ui); font-size: 14px; color: var(--text); pointer-events: none; }
#v3l i { width: 200px; height: 4px; border-radius: 2px; background: var(--border); overflow: hidden; }
#v3l i b { display: block; height: 100%; width: 0; background: var(--accent); transition: width .2s; }
#v3e { position: fixed; inset: 0; z-index: 90; display: flex; flex-direction: column; background: var(--bg); }
#v3e iframe { flex: 1; width: 100%; border: 0; }
.v3b { display: flex; align-items: center; gap: 10px; padding: 6px 10px; background: var(--bg2); border-bottom: 1px solid var(--border); font-family: var(--font-ui); font-size: 13px; }
.v3b span { color: var(--text3); font-size: 12px; flex: 1; }
.v3w { flex: 1; display: grid; place-content: center; font-family: var(--font-ui); color: var(--text3); }
@media (max-width: 760px) { #v3c { top: 10px; left: 54px; right: 8px; display: flex; flex-wrap: wrap; } #v3c button { min-height: 36px; padding: 4px 8px; } #v3c > div button { width: 36px; padding: 0; } #vp:has(#hud:not([hidden])) #v3c { display: none; } .v3b span { display: none; } .v3b { justify-content: space-between; } }

#zoom { position: absolute;""")
# ---- the flat map has its names painted on; the 3D land has none, so there they start on
r("lv('names', false));","V3.on ? lv('names3', true) : lv('names', false));")
r("  h += row('names', 'Place names on the map', false);","  h += V3.on ? row('names3', 'Place names on the map', true) : row('names', 'Place names on the map', false);")
r("e.dataset.k = 'marker'; e.dataset.id = m.id;\n","e.dataset.k = 'marker'; e.dataset.id = m.id; e.dataset.cat = m.cat;\n")
r("function goTo(k, id) {\n","function goTo(k, id) {\n  V3.surface();\n")
# ---- buttons
r("  panel: '<svg","  cube: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"><path d=\"M12 2l9 5v10l-9 5-9-5V7z\"/><path d=\"M3 7l9 5 9-5M12 12v10\"/></svg>',\n  hills: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"><path d=\"M2 20l7-13 4 7 3-5 6 11z\"/></svg>',\n  panel: '<svg")
r(" M.url, ok => {"," M.url, ok => { if (!ok && V3.on) return;")
r("  closePop(); drawAll(); renderSide(); renderTools();\n}\n// the sheet gives new data","  closePop(); drawAll(); renderSide(); renderTools(); V3.map();\n}\n// the sheet gives new data")

# ═══════════ the viewer: toolbar, nations, wars, borders, pins, scale bar, phone cards
rd=lambda f:open(os.path.join(HERE,f),encoding='utf-8').read()
r("const DRAWS = ['route', 'region', 'border'];","const DRAWS = ['route', 'region', 'border'];\nlet dmOpen = lsGet('aelmap_edit'); if (dmOpen == null) dmOpen = innerWidth > 760;")
r("function setPen() {\n","function setPen() {\n  if (mode === 'take') { WAR.pen(); return; }\n")
r("  if (d.kind === 'route') { setMode('view'); editRoute(null, d.pts); return; }","  if (d.kind === 'take') { if (d.pts.length >= 3) WAR.finish(d.pts); drawDraft(); renderHud(); return; }\n  if (d.kind === 'route') { setMode('view'); editRoute(null, d.pts); return; }")
r("  if (DRAWS.includes(mode)) {\n","  if (mode === 'take' && WAR.T.pen !== 'points') return;\n  if (DRAWS.includes(mode) || mode === 'take') {\n")
r("draft.pts.push(snapPt(ll, mode)); drawDraft();","draft.pts.push(snapPt(ll, mode === 'take' ? 'region' : mode)); drawDraft();")
r("draft.pts.length >= (draft.kind === 'region' ? 3 : 2)","draft.pts.length >= (['region', 'take'].includes(draft.kind) ? 3 : 2)")
r("  const n = draft ? draft.pts.length : 0;\n  const fh","  if (mode === 'take') { hud.innerHTML = WAR.hud(btn); hud.classList.add('wide'); hud.hidden = false; return; }\n  hud.classList.remove('wide');\n  const n = draft ? draft.pts.length : 0;\n  const fh")
r("if (draft.kind === 'region' && draft.pts.length >= 3) h +=","if (['region', 'take'].includes(draft.kind) && draft.pts.length >= 3) h +=")
r("  gDraw().innerHTML = h;\n","  gDraw().innerHTML = h + WAR.draftSVG(); restroke(gDraw());\n")
r("  gRt().innerHTML = html;\n","  gRt().innerHTML = html; restroke(gRt());\n")
i=h.index("function drawRegions() {");j=h.index("function drawRoutes() {")
h=h[:i]+r"""const regionsOn = () => lv('regions', false) || ['region', 'border', 'take'].includes(mode) || (mode === 'path' && pathEdit && pathEdit.kind === 'region');
function drawRegions() {
  let defs = '', html = '';
  if (regionsOn()) (M.regions || []).forEach(r => {
    if (!r.points || r.points.length < 3) return;
    const c = r.color || '#7c3aed', d = rings(r).filter(g => g.length >= 3).map(g => ptsPath(g, true)).join(' '), line = WAR.outline(r), hid = hidOf(r, null), id = esc(r.id), dark = WAR.readable(c) !== c;
    let flagFill = '';
    if (r.flag && lv('flags', true)) {
      const ap = allPts(r), xs = ap.map(p => p.lng), ys = ap.map(p => VP.H - p.lat);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
      defs += `<pattern id="pf_${id}" patternUnits="userSpaceOnUse" x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}"><image href="${esc(r.flag)}" x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="xMidYMid slice"/></pattern>`;
      flagFill = `<path d="${d}" fill="url(#pf_${id})" opacity="0.45" style="pointer-events:none"/>`;
    }
    defs += `<clipPath id="cp_${id}"><path d="${d}"/></clipPath>`;
    // the colour gathers along the inside of the border, so two neighbours never blur into one line
    html += `<g data-k="region" data-id="${id}" opacity="${hid ? .5 : 1}"><path class="rg-fill" d="${d}" fill="${esc(c)}" fill-opacity=".26"/>${flagFill}<path class="rg-band" d="${line}" clip-path="url(#cp_${id})" fill="none" stroke="${esc(c)}" stroke-opacity=".34" stroke-width="60" data-mw="60"/><path class="rg-band" d="${line}" clip-path="url(#cp_${id})" fill="none" stroke="${esc(c)}" stroke-opacity=".4" stroke-width="24" data-mw="24"/><path d="${line}" fill="none" stroke="${dark ? '#fff' : '#0c0a14'}" stroke-opacity="${dark ? .5 : .6}" stroke-width="6" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${esc(c)}" stroke-width="3" stroke-linejoin="round" ${hid ? 'stroke-dasharray="6 4"' : ''}/><path class="hit" d="${line}" fill="none" stroke="transparent" stroke-width="12"/></g>`;
  });
  const w = WAR.svg();
  $('vp-defs').innerHTML = defs + w.defs;
  gReg().innerHTML = html + w.h; restroke(gReg());
}
// Lines: thinner far away, thicker close by, but never so thin that a border or a road is lost. data-mw: a width in map pixels
function strokeTo(e, z, px) {
  if (e.__w == null) { e.__w = +e.getAttribute('stroke-width') || 0; e.__a = e.getAttribute('stroke-dasharray') || ''; }
  const q = e.dataset.mw ? (px == null ? 1 : px) : e.classList.contains('hit') ? Math.max(px == null ? 1 / VP.scale : 1, z) : z; if (e.__z === q || !e.__w) return; e.__z = q;
  e.setAttribute('stroke-width', (e.__w * q).toFixed(2)); if (e.__a) e.setAttribute('stroke-dasharray', e.__a.split(/[\s,]+/).map(n => (n * q).toFixed(2)).join(' '));
}
let strokeZ = 0;
const lineZ = () => { const s = VP.scale || 1; return Math.max(.42, Math.min(1.7, s)) / s; };
function restroke(g) { if (V3.on) return; const z = lineZ(); (g || VP.svg).querySelectorAll('path').forEach(e => { if (!e.closest('defs')) strokeTo(e, z); }); if (!g) strokeZ = z; }
"""+h[j:]
# far away: small pins, only the names that fit
r("VP.on('view', () => { hideTip(); });","""VP.on('view', () => { hideTip(); VP.vp.classList.toggle('far', zoomRatio() < 1.9); if (!V3.on && Math.abs(lineZ() / strokeZ - 1) > .04) restroke(); scaleBar(); tidySoon(); });
let tidyT = 0; const tidySoon = () => { clearTimeout(tidyT); tidyT = setTimeout(tidyNames, 90); };
function tidyNames() {   // names that would sit on top of each other give way to the more important place
  if (!M || !$('vp').classList.contains('names')) return; const far = $('vp').classList.contains('far'), v = VP.vp.getBoundingClientRect(), used = [];
  const rank = e => e.classList.contains('sel') ? 9 : /^capital/.test(e.dataset.cat || '') ? 6 : e.dataset.cat === 'city' ? 4 : e.dataset.cat === 'fortress' ? 3 : e.dataset.k === 'pin' ? 5 : 2;
  document.querySelectorAll('#vp-layer .tok').forEach(e => { const q = e.getBoundingClientRect(); used.push([q.left - 45, q.left + 45, q.top - 17, q.top + 34]); });
  document.querySelectorAll('#vp-layer .rname > span').forEach(e => { const q = e.getBoundingClientRect(); if (q.width) used.push([q.left, q.right, q.top + 2, q.bottom - 2]); });
  [...document.querySelectorAll('#vp-layer .mk')].map(e => [rank(e), e]).sort((a, b) => b[0] - a[0]).forEach(([k, e]) => {
    const q = e.getBoundingClientRect(), b = e.querySelector('b'), w = (b ? b.textContent.length : 0) * 3.15 + 4, x = q.left, y = q.top; let ok = (!far || k > 5) && x > v.left - 60 && x < v.right + 60;
    const box = [x - w, x + w, y + 11, y + 26]; if (ok && used.some(u => u[0] < box[1] && u[1] > box[0] && u[2] < box[3] && u[3] > box[2])) ok = false;
    if (ok) used.push(box); e.classList.toggle('nb', !ok);
  });
}
function scaleBar() {
  const el = $('sbar'); if (!el) return; const c = M && M.calibration && M.calibration.pixPerHex; if (!c) { el.hidden = true; return; }
  const per = 3 / (c * VP.scale), n = [1, 2, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000].find(x => x / per >= 60) || 2000; el.hidden = false; el.style.width = Math.round(n / per) + 'px'; el.textContent = n + ' mi';
}""")
r("  if (popAt) { $('vp-layer').appendChild(popAt.el);","  scaleBar(); tidySoon();\n  if (popAt) { $('vp-layer').appendChild(popAt.el);")
r("      <div id=\"hud\" class=\"vp-nopan\" hidden></div>","      <div id=\"sbar\" hidden></div>\n      <div id=\"hud\" class=\"vp-nopan\" hidden></div>")
r("e.dataset.cat = m.cat;\n","e.dataset.cat = m.cat; e.style.setProperty('--mc', c.color || '#a875e8'); if (WAR.readable(c.color) !== c.color) e.classList.add('dk');\n")
# names of nations sit in the middle of their land
r("const c = r.labelAt || centroid(r.points);\n    const e = labelEl","const c = r.labelAt || heart(r);\n    const e = labelEl")
r("lv('regions', false) && lv('rnames', false)","lv('regions', false) && lv('rnames', V3.on)")
r("function drawLabels() {","""// the roomiest spot inside a region's largest piece
function heart(r) {
  const g = r.points, xs = g.map(p => p.lng), ys = g.map(p => p.lat), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, E = GEO.edges(g.map(p => [p.lng, p.lat])); let b = null;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const x = x0 + w * i / 16, y = y0 + h * j / 16; if (!GEO.inside(E, x, y)) continue; let d = 1e9; for (const [p, q] of E) { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot((x - p[0] - t * dx) * .6, y - p[1] - t * dy)); } if (!b || d > b.d) b = { d, lng: x, lat: y }; }
  return b || centroid(g);
}
function drawLabels() {""")
for a in("popRegion(r, centroid(r.points))",): r(a,"popRegion(r, heart(r))")
# side panel
r("<button class=\"stab\" data-tab=\"places\" role=\"tab\">Places</button>","<button class=\"stab\" data-tab=\"places\" role=\"tab\">Places</button><button class=\"stab\" data-tab=\"nations\" role=\"tab\">Nations</button>")
r("sideTab === 'layers' ? layersHTML() : placesHTML();\n  body.scrollTop = st;","sideTab === 'layers' ? layersHTML() : sideTab === 'nations' ? WAR.panel() : placesHTML();\n  body.scrollTop = st;")
r("  if (lv('regions', false)) h += row('rnames', 'Region names', false);","  if (lv('regions', false)) h += row('rnames', 'Region names', V3.on) + row('flags', 'Flags across the land', true);\n  if ((M.regions || []).some(r => r.occ || r.con || (r.war || []).length)) h += row('fronts', 'Wars: fronts and occupied land', true);")
r("  h += wikiLink(r.wikiLink, r.name);\n  if (r.flag) h += `<img class=\"pflag\"","  h += WAR.info(r);\n  h += wikiLink(r.wikiLink, r.name);\n  if (r.flag) h += `<img class=\"pflag\"")
r("""<div class="pa"><button class="btn sm" data-act="edit-region\"""","""<div class="pa"><button class="btn sm pri" data-act="take-for" data-id="${esc(r.id)}">Take land</button><button class="btn sm" data-act="edit-region\"""")
r("  const a = t.dataset.act, id = t.dataset.id;\n","""  const a = t.dataset.act, id = t.dataset.id;
  if (WAR.act(a, id, t)) return;
  if (a === 'view-flat') { if (V3.on) V3.toggle(); return; }
  if (a === 't-edit') { dmOpen = !dmOpen; lsSet('aelmap_edit', dmOpen); if (!dmOpen && !['view', 'measure', 'pin'].includes(mode)) setMode('view'); renderTools(); return; }
""")
r("  M = WORLD.maps[MID] || M; loadPins();\n  closePop();","  M = WORLD.maps[MID] || M; loadPins();\n  if (pathEdit && !pathObj()) { pathEdit = null; mode = 'view'; }\n  closePop();")
r("  MID = id; M = WORLD.maps[id];\n","  V3.leave(id); MID = id; M = WORLD.maps[id]; WAR.clear();\n")
# the toolbar
r("""    <div class="tools right" id="tools-side"></div>
  </div>""","""    <div class="tools right" id="tools-side"></div>
  </div>
  <div id="tb2" class="tools"></div>""")
i=h.index("function renderTools() {");j=h.index("function renderSide() {")
h=h[:i]+r"""function renderTools() {
  const pressed = (act, t, on, title) => `<button data-act="${act}" aria-pressed="${!!on}" title="${esc(title)}">${t}</button>`;
  let a = V3.can() ? `<span class="seg vw">${pressed('view-flat', 'Flat', !V3.on && !V3.busy, 'The drawn map')}${pressed('t-v3', V3.busy ? 'Loading…' : '3D', V3.on || V3.busy, 'See the land in 3D: same pins, routes and distances')}</span>` : '';
  a += tbtn('political', 'flag', 'Political', lv('regions', false), 'Show the nations, their borders and flags') + tbtn('measure', 'measure', 'Measure', mode === 'measure', 'Measure a journey and how long it takes');
  if (ST.canPin || DM) a += tbtn('pin', 'pin', 'Pin', mode === 'pin', DM ? 'Drop a pin for the players (treasure, enemy, quest…)' : 'Drop your own pin with a note');
  $('tools-main').innerHTML = a;
  $('tools-side').innerHTML = (DM ? `<button class="tb" id="t-undo" data-act="t-undo" title="Undo (Ctrl+Z)" ${undoStack.length ? '' : 'disabled'}>${ICON.undo}<span class="tl">Undo</span></button>` + tbtn('edit', 'border', 'Edit', dmOpen, 'Show or hide the editing tools') : '') + tbtn('panel', 'panel', 'Panel', sideOpen, 'Layers, places and nations');
  const G = (t, b, c) => `<span class="tg ${c || ''}"><em>${t}</em>${b}</span>`;
  $('tb2').hidden = !(DM && dmOpen);
  $('tb2').innerHTML = !DM ? '' : G('Places', tbtn('marker', 'pin', 'Place', mode === 'marker', 'Add a place') + tbtn('label', 'label', 'Label', mode === 'label', 'Write a label on the map')) +
    G('Travel', tbtn('route', 'route', 'Route', mode === 'route', 'Draw a route') + tbtn('party', 'party', 'Party', mode === 'party', "Place a campaign's party")) +
    G('Borders', tbtn('take', 'flag', 'Take land', mode === 'take', 'Annex, occupy or contest land: draw around it or paint over it') + tbtn('border', 'border', 'Move border', mode === 'border', 'Draw a new line: every nation it touches changes') + tbtn('region', 'region', 'New region', mode === 'region', 'Draw a region')) +
    G('Map', (V3.can() && ST.publish3d ? tbtn('terrain', 'hills', 'Terrain', false, 'Shape the 3D land: hills, forests, towns, roads') : '') + tbtn('scale', 'scale', 'Scale', mode === 'scale', 'Set the map\'s scale') + tbtn('gear', 'gear', 'Maps', false, 'Maps and wiki settings'), 'tg-map');
  $('side').classList.toggle('closed', !sideOpen);
}
"""+h[j:]
r("#zoom { position: absolute;",""".seg { display: inline-flex; border: 1px solid var(--border2, var(--border)); border-radius: var(--radius, 6px); overflow: hidden; background: var(--bg3); }
.seg button { border: 0; border-right: 1px solid var(--border); background: none; color: var(--text2); padding: 5px 10px; font-family: var(--font-label, var(--font-ui)); font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.seg button:last-child { border-right: 0; }
.seg button:hover { color: var(--accent); }
.seg button[aria-pressed=true] { background: var(--accent); color: var(--on-accent, #fff); }
.tb:focus-visible, .seg button:focus-visible, .btn:focus-visible, .stab:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
#tb2 { padding: 5px 10px; gap: 6px 16px; background: color-mix(in srgb, var(--bg2) 70%, var(--bg)); border-bottom: 1px solid var(--border); flex: none; z-index: 29; }
#tb2[hidden] { display: none; }
.tg { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.tg > em { font: 600 11px var(--font-ui); font-style: normal; color: var(--text3); margin-right: 3px; }
#tb2 .tb { text-transform: none; letter-spacing: 0; font-size: 12px; background: none; border-color: transparent; }
#tb2 .tb:hover, #tb2 .tb.on { border-color: var(--accent); }
body.v3ug .tg:not(.tg-map) { display: none; }
#hud.wide { max-width: min(760px, calc(100% - 100px)); width: max-content; justify-content: flex-start; gap: 6px 10px; padding: 7px 10px; }
#hud .hbr { flex-basis: 100%; height: 0; }
#hud .hh { flex-basis: 100%; color: var(--text3); font-size: 11px; }
#hud .sel { padding: 4px 8px; max-width: 190px; }
#hud .tk { display: inline-flex; gap: 6px; align-items: center; font-size: 12px; color: var(--text2); }
#hud input[type=range] { width: 110px; accent-color: var(--accent); }
#vp.mode-draw #vp-layer .mk, #vp.mode-draw #vp-layer .tok, #vp.mode-draw #vp-layer .lbl { pointer-events: none; }
#vp-svg .frl, #vp-svg .rg-band { pointer-events: none; }
#vp-svg .rg-occ { pointer-events: fill; cursor: pointer; }
#vp.mode-draw #vp-svg .rg-occ { pointer-events: none; }
#vp.d3 .rg-band { display: none; }
#vp.ug .frl { display: none; }
/* places: an icon on a dark disc, small when the whole map is in view */
.mk:not(.pin) > i { left: -13px; top: -13px; width: 26px; height: 26px; padding: 4px; border-radius: 50%; background: rgba(17, 13, 26, .88); box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--mc, #fff) 75%, #000), 0 2px 5px rgba(0,0,0,.55); filter: none; }
.mk:not(.pin) > i svg { width: 18px; height: 18px; display: block; }
.mk.dk:not(.pin) > i { background: rgba(236, 232, 244, .94); }
.tipa { z-index: 40; }
#vp.far .mk:not(.pin):not(.sel) > i { transform: scale(.56); }
#vp.far .mk[data-cat^=capital]:not(.sel) > i { transform: scale(.82); }
#vp.far .mk:not(.pin) > i:hover { transform: scale(1.1); }
#vp.far .mk.linked:not(.sel) > i { transform: none; }
.mk > b { top: 15px; }
#vp.far .mk > b { top: 11px; }
.mk.nb:not(.sel) > b { display: none !important; }
#sbar { position: absolute; left: 12px; bottom: 12px; z-index: 19; height: 17px; border: 2px solid #fff; border-top: 0; color: #fff; font: 600 11px/13px var(--font-ui); text-align: center; text-shadow: 0 1px 3px #000, 0 0 5px #000; filter: drop-shadow(0 1px 2px rgba(0,0,0,.8)); pointer-events: none; white-space: nowrap; }
#sbar[hidden] { display: none; }
/* nations and wars */
.nbar { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 14px 2px; }
.nat { padding-top: 7px; padding-bottom: 7px; }
.nat .in b { display: block; font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
.nat .in small { color: var(--text3); font-size: 11px; }
.nfl { width: 30px; height: 20px; object-fit: cover; border-radius: 3px; flex: none; box-shadow: 0 0 0 1px var(--border2, var(--border)); }
.swd { width: 15px; height: 15px; vertical-align: -3px; }
.wr, .pwar { color: var(--red, #ff4d5e); }
#pop .pwar { font-family: var(--font-ui); font-size: 12px; margin-top: 6px; }
.it .le.tk2 { font-size: 11px; font-weight: 600; white-space: nowrap; }
.it .le.tk2:hover { color: var(--accent); }

#zoom { position: absolute;""")
r("@media (max-width: 760px) {\n  #side {","""@media (max-width: 760px) {
  #tb { gap: 6px; padding: 6px 8px; }
  #tools-main { order: 1; } #tools-side { order: 2; } #map-sel { order: 3; flex: 0 1 132px; min-width: 0; } #crumb { order: 4; } #app #srch { order: 5; flex: 1 1 120px; min-width: 110px; max-width: none; }
  #crumb .btn, #crumb .tb { max-width: 104px; overflow: hidden; }
  #tb2 { flex-wrap: nowrap; overflow-x: auto; gap: 14px; scrollbar-width: none; }
  #tb2 .tb .tl { display: inline; }
  .tg { flex-wrap: nowrap; flex: none; }
  .seg button { padding: 8px 11px; }
  #hud.wide { left: 8px; right: 8px; width: auto; max-width: none; transform: none; top: auto; bottom: 8px; }
  #vp:has(#hud.wide:not([hidden])) #sbar { display: none; }
  /* a tapped place opens as a card along the bottom */
  #vp-layer > .popa { transform: none !important; visibility: visible !important; position: absolute; top: auto; left: 0; right: 0; bottom: 0; }
  .popa #pop { transform: none !important; position: static; width: 100%; max-width: none; max-height: 48vh; overflow-y: auto; border-radius: 14px 14px 0 0; border-width: 1px 0 0; }
  #pop .px { top: 8px; right: 10px; font-size: 20px; padding: 8px; }
  #side {""")

r("\nVP.init();\n","\n"+rd('sheet-land.js')+rd('sheet-wars.js')+rd('sheet-layers.js')+rd('sheet-tv.js')+rd('sheet-3d-view.js')+"\nVP.init();\n")
r("  if (a === 't-political') {","  if (a === 't-v3') { if (!V3.on) V3.toggle(); return; }\n  if (a === 't-terrain') { V3.editor(); return; }\n  if (a === 't-political') {")
# ═══════════ layers for everyone, and full screen
r("function lv(k, dflt) {\n  if (viewVis[k] !== undefined) return viewVis[k];\n","function lv(k, dflt) {\n  if (viewVis[k] !== undefined) return viewVis[k];\n  if (!DM && M.layerVisibility && M.layerVisibility[k] !== undefined) return M.layerVisibility[k] !== false;   // what the DM starts players with\n")
r("    const c = mcat(m.cat);\n    if (!lv(m.cat)) return;","    const c = mcat(m.cat);\n    if (!lv('places', true) || !lv(m.cat)) return;")
r("    if (!lv('route_' + r.cat)) return;\n    const d = ptsPath","    if (!lv('routes', true) || !lv('route_' + r.cat) || !lv('rt_' + r.id, true)) return;\n    const d = ptsPath")
r("  if (regionsOn()) (M.regions || []).forEach(r => {\n    if (!r.points || r.points.length < 3) return;","  if (regionsOn()) (M.regions || []).forEach(r => {\n    if (!r.points || r.points.length < 3 || !regShown(r)) return;")
r("const regionsOn = () =>","const regShown = r => lv('rg_' + r.id, true) || ['region', 'border', 'take', 'path'].includes(mode);\nconst regionsOn = () =>")
r("lv('rnames', V3.on)) (M.regions || []).forEach(r => {\n    if (!r.points || r.points.length < 3) return;","lv('rnames', V3.on)) (M.regions || []).forEach(r => {\n    if (!r.points || r.points.length < 3 || !regShown(r)) return;")
r("function partyShown(camp) { return DM ? lv('party', true) : (camp === ST.myCamp ? lv('party', true) : lv('party_others', true)); }","function partyShown(camp) { return lv('parties', true) && lv('pt_' + camp, true); }")
r("  if (k === 'marker') { const m = M.markers.find(x => x.id === id); if (!m) return; if (!lv(m.cat)) {","  const need = (L => { let c = false; L.forEach(([q, d]) => { if (!lv(q, d)) { setLv(q, true); c = true; } }); if (c) { drawAll(); renderSide(); renderTools(); } });\n  if (k === 'marker') need([['places', true]]); if (k === 'route') need([['routes', true], ['rt_' + id, true]]); if (k === 'region') need([['rg_' + id, true]]); if (k === 'party') need([['parties', true], ['pt_' + id, true]]);\n  if (k === 'marker') { const m = M.markers.find(x => x.id === id); if (!m) return; if (!lv(m.cat)) {")
r("setLv(k, !lv(k, d)); closePop(); drawAll();","""setLv(k, !lv(k, d));
    if (lv(k, d)) {   // switching one thing on also switches on the kind it belongs to
      const up = (q, dd) => { if (!lv(q, dd)) setLv(q, true); };
      if (k.startsWith('rt_')) { const r = M.routes.find(x => 'rt_' + x.id === k); if (r) up('route_' + r.cat); }
      if (/^(rt_|route_)/.test(k)) up('routes', true); else if (k.startsWith('pt_')) up('parties', true); else if (k.startsWith('rg_') || k === 'rnames' || k === 'flags') up('regions', false); else if ((M.markerCats || {})[k] || k === 'names' || k === 'names3') up('places', true);
    }
    closePop(); drawAll();""")
r("sideTab === 'layers' ? layersHTML() :","sideTab === 'layers' ? LAY.html() :")
i=h.index("function layersHTML() {");j=h.index("let placeFilter = '';");h=h[:i]+h[j:]
r("  if (WAR.act(a, id, t)) return;\n","  if (WAR.act(a, id, t) || LAY.act(a, id, t)) return;\n")
r(" + tbtn('panel', 'panel', 'Panel', sideOpen, 'Layers, places and nations');"," + tbtn('layers', 'layers', 'Layers', sideOpen, 'Choose what the map shows; places and nations are here too') + (LAY.can() ? tbtn('full', 'full', 'Full screen', false, 'The map alone, over everything') : '');")
r("  cube: '<svg","  layers: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"><path d=\"M12 3l9 5-9 5-9-5z\"/><path d=\"M3 12.5l9 5 9-5\"/><path d=\"M3 17l9 5 9-5\"/></svg>',\n  full: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7\"/></svg>',\n  small: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7\"/></svg>',\n  tools: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M4 7h16M4 12h16M4 17h16\"/></svg>',\n  cube: '<svg")
r("role=\"tab\">Nations</button>","role=\"tab\">Nations</button><button class=\"sx\" data-act=\"t-panel\" aria-label=\"Close\">✕</button>")
r("      <div id=\"sbar\" hidden></div>","      <div id=\"fs\" class=\"vp-nopan\"></div>\n      <div id=\"sbar\" hidden></div>")
r("\nVP.init();\n","\n$('fs').innerHTML = `<button data-act=\"fs-tools\" aria-label=\"Tools\" title=\"Tools\">${ICON.tools}</button><button data-act=\"t-layers\" aria-label=\"Layers\" title=\"Layers\">${ICON.layers}</button><button data-act=\"t-full\" aria-label=\"Leave full screen\" title=\"Leave full screen\">${ICON.small}</button>`;\nVP.init();\n")
r("/* nations and wars */","""/* layers */
.lk { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 6px; padding: 10px 14px 6px; }
.lk button { min-height: 36px; padding: 6px 4px; border-radius: 8px; border: 1px solid var(--border2, var(--border)); background: none; color: var(--text3); font: 500 12.5px var(--font-ui); cursor: pointer; text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--text3) 60%, transparent); }
.lk button[aria-pressed=true] { background: color-mix(in srgb, var(--accent) 24%, var(--bg3)); border-color: var(--accent); color: var(--text); text-decoration: none; }
.lk button:focus-visible, .lp button:focus-visible, .lgt:focus-visible, .lr:focus-visible, #fs button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.lp { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; padding: 2px 14px 10px; font: 12px var(--font-ui); color: var(--text3); border-bottom: 1px solid var(--border); }
.lp button { background: none; border: 0; padding: 5px 0; color: var(--accent); font: 500 12.5px var(--font-ui); cursor: pointer; }
.lp button:hover { text-decoration: underline; }
.lg { border-bottom: 1px solid var(--border); }
.lgh { display: flex; align-items: center; gap: 6px; padding-right: 14px; }
.lgt { flex: 1; display: flex; align-items: center; gap: 8px; min-height: 42px; padding: 4px 0 4px 14px; background: none; border: 0; color: var(--text); font: 600 13px var(--font-ui); text-align: left; cursor: pointer; }
.lgt i { font-style: normal; width: 10px; color: var(--text3); font-size: 11px; }
.lgt small { margin-left: auto; font-weight: 400; font-size: 11px; color: var(--text3); }
.lr.sub { padding-left: 46px; font-size: 12.5px; }
.lr.dim { opacity: .5; }
.sx { background: none; border: 0; color: var(--text3); font-size: 15px; padding: 0 14px; cursor: pointer; }
.sx:hover { color: var(--text); }
/* full screen: the map alone, with three small buttons */
#fs { display: none; position: absolute; right: 10px; top: calc(10px + var(--st, 0px)); z-index: 23; flex-direction: column; gap: 6px; }
body.full #fs { display: flex; }
#fs button { width: 40px; height: 40px; display: grid; place-content: center; border-radius: 10px; border: 1px solid var(--border2, var(--border)); background: color-mix(in srgb, var(--bg2) 88%, transparent); color: var(--text); cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.35); }
#fs button svg { width: 19px; height: 19px; }
body.full:not(.fstools) #tb, body.full:not(.fstools) #tb2 { display: none; }
body.full:not(.fstools) #vp { --st: var(--sat, 0px); }
body.full.fstools #tb { padding-top: calc(6px + var(--sat, 0px)); }
body.full.fstools [data-act=fs-tools] { background: var(--accent); color: var(--on-accent, #fff); }
body.full #zoom { top: calc(10px + var(--st, 0px)); } body.full #v3c { top: calc(118px + var(--st, 0px)); } body.full #hud { top: calc(10px + var(--st, 0px)); }
body.full #sbar { bottom: calc(12px + var(--sab, 0px)); } body.full #meas { bottom: calc(14px + var(--sab, 0px)); }
body.full #side { padding-top: var(--sat, 0px); padding-bottom: var(--sab, 0px); }
/* nations and wars */""")
r("  #side { position: absolute; right: 0; top: 0; bottom: 0; width: min(320px, 88vw); z-index: 28; box-shadow: -8px 0 30px rgba(0,0,0,.45); }","""  /* the panel is a sheet along the bottom, so the map stays in view while layers change */
  #side { position: absolute; left: 0; right: 0; bottom: 0; top: auto; width: auto; height: min(56%, 460px); z-index: 28; border-left: 0; border-top: 1px solid var(--border2, var(--border)); border-radius: 14px 14px 0 0; overflow: hidden; box-shadow: 0 -8px 30px rgba(0,0,0,.45); }
  body.full #side { padding-top: 0; }
  .lr { min-height: 42px; }
  body.full #v3c { top: calc(10px + var(--st, 0px)); right: 58px; }
  body.full #hud.wide { top: auto; bottom: calc(8px + var(--sab, 0px)); }
  body.full .popa #pop { padding-bottom: var(--sab, 0px); }""")
# ═══════════ the DM's edit mode: the map only looks until Edit is switched on
r("let dmOpen = lsGet('aelmap_edit'); if (dmOpen == null) dmOpen = innerWidth > 760;",r"""// Edit mode (DM). Off every time the map opens: until it is on, nothing on the map can be moved, drawn, renamed or deleted
let dmOpen = false;
const ED = () => DM && dmOpen;
const EDITS = /^(edit-.+|path-.+|add-part|extend-.+|vx-del|part-del|scale-clear|party-(back|join|end|remove)|del-route|cat-(new|edit)|map-(add|edit)|take-.+|war-.+|hist-(save|back|del)|lay-start|finish|draft-undo|freehand|meas-cal|t-(marker|label|route|region|border|party|scale|terrain|gear|undo|pin|take))$/;
let lockT = 0;
const locked = () => { if (!DM || dmOpen) return false; if (Date.now() - lockT > 1200) { lockT = Date.now(); toast('Turn on Edit to change the map'); } return true; };
function lockLook() { document.body.classList.toggle('locked', DM && !dmOpen); document.body.classList.toggle('editing', ED()); try { parent.document.body.classList.toggle('map-editing', ED()); } catch (e) {} }
function setEdit(v) {
  if (!DM || dmOpen === v) return;
  if (!v) { if (!['view', 'measure'].includes(mode)) setMode('view'); if (!$('modal').hidden) closeForm(); }   // finish what is open while it can still be saved
  dmOpen = v; closePop(); lockLook(); drawAll(); renderTools(); renderSide(); toast(v ? 'Edit mode is on' : 'Edit mode is off');
}""")
r("dmOpen = !dmOpen; lsSet('aelmap_edit', dmOpen); if (!dmOpen && !['view', 'measure', 'pin'].includes(mode)) setMode('view'); renderTools(); return;","setEdit(!dmOpen); return;")
r("  if (WAR.act(a, id, t) || LAY.act(a, id, t)) return;\n","  if (DM && !dmOpen && EDITS.test(a)) { locked(); return; }\n  if (WAR.act(a, id, t) || LAY.act(a, id, t)) return;\n")
r("function setMode(m, keepMeasure) {\n","function setMode(m, keepMeasure) {\n  if (!['view', 'measure'].includes(m) && locked()) return;\n")
r("function snap() { if (!DM) return;","function snap() { if (!DM) return; if (locked()) throw new Error('The map is not in edit mode');")
r("  if (DM && ST.save) ST.save(WORLD);","  if (ED() && ST.save) ST.save(WORLD);")
r("function undo() {\n","function undo() {\n  if (locked()) return;\n")
r("(DM ? ' drag vp-nopan' : '')","(ED() ? ' drag vp-nopan' : '')")
r("(DM ? 'ed vp-nopan' : '')","(ED() ? 'ed vp-nopan' : '')")
r("(p.dm ? DM : ST.canPin)","(p.dm ? ED() : ST.canPin)")
r("' grp' : '') + (DM ? ' vp-nopan' : '')","' grp' : '') + (ED() ? ' vp-nopan' : '')")
r("else if (h.k === 'label' && DM) editLabel(h.id);","else if (h.k === 'label' && ED()) editLabel(h.id);")
r("</div>${DM ? `<div class=\"pa\"><button class=\"btn sm pri\" data-act=\"take-for\"","</div>${ED() ? `<div class=\"pa\"><button class=\"btn sm pri\" data-act=\"take-for\"")
r("tbtn('edit', 'border', 'Edit', dmOpen, 'Show or hide the editing tools')","`<button class=\"tb ${dmOpen ? 'on' : ''}\" id=\"t-edit\" data-act=\"t-edit\" aria-pressed=\"${dmOpen}\" title=\"${dmOpen ? 'Stop editing: nothing can be changed by accident' : 'Turn on editing: until then nothing on the map can be changed'}\">${dmOpen ? ICON.done : ICON.lock}<span class=\"tl\">${dmOpen ? 'Done editing' : 'Edit'}</span></button>`")
r("  layers: '<svg","  lock: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20l1-4L16 5l3 3L8 19zM14 7l3 3\"/></svg>',\n  done: '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 13l4.5 4.5L19 7\"/></svg>',\n  layers: '<svg")
r("\nVP.init();\n","\nlockLook();\nVP.init();\n")
r("/* layers */\n","""/* edit mode */
body.locked :is([data-act^="edit-"], [data-act^="path-"], [data-act="add-part"], [data-act="party-join"], [data-act="party-end"], [data-act="party-remove"], [data-act="del-route"], [data-act^="cat-"], [data-act="map-add"], [data-act="map-edit"], [data-act^="take-"], [data-act^="war-"], [data-act="hist-save"], [data-act="hist-back"], [data-act="hist-del"], [data-act="lay-start"], [data-act="meas-cal"], [data-act="t-undo"], [data-act="t-pin"], .nbar, .lockhide) { display: none !important; }
body.editing #vp::after { content: ''; position: absolute; inset: 0; z-index: 18; border: 2px solid var(--accent); pointer-events: none; }
body.editing #t-edit { background: var(--accent); border-color: var(--accent); color: var(--on-accent, #fff); }
/* layers */
""")
r("if (DM) h += `<div class=\"sh\">Players</div><div class=\"note\">Players choose","if (ED()) h += `<div class=\"sh\">Players</div><div class=\"note\">Players choose")
r("|| '<div class=\"note\">No wars. Add one and the front line is drawn wherever the two sides meet.</div>'","|| `<div class=\"note\">No wars. ${ED() ? 'Add one' : 'Turn on Edit to add one'} and the front line is drawn wherever the two sides meet.</div>`")
# ═══════════ the table TV
r("  M = WORLD.maps[MID]; drawAll(); renderSide();\n};","  M = WORLD.maps[MID]; drawAll(); renderSide(); TV.again();   // a card on the TV goes when its place is hidden\n};")
r("sideOpen = innerWidth > 760 ? (lsGet('aelmap_side') !== false) : false;","sideOpen = !ST.tv && innerWidth > 760 ? (lsGet('aelmap_side') !== false) : false;")
r("role=\"tab\">Nations</button>","role=\"tab\">Nations</button>${TVTAB}")
h=h.replace("${TVTAB}","<button class=\"stab\" data-tab=\"tv\" id=\"tvtab\" role=\"tab\" hidden>TV</button>")
r("sideTab === 'nations' ? WAR.panel() :","sideTab === 'nations' ? WAR.panel() : sideTab === 'tv' ? TV.html() :")
r("|| LAY.act(a, id, t)) return;","|| LAY.act(a, id, t) || TV.act(a, id, t)) return;")
r("VP.on('click', e => {\n  const h = hitAt(e.target);","VP.on('click', e => {\n  if (TV.tap(e)) return;\n  const h = hitAt(e.target);")
r("function closePop() { if (popAt) {","function closePop() { TV.opened(); if (popAt) {")
i=h.index("function popMarker(m) {");j=h.index("function popPin(p) {",i);b=h[i:j]
for k,v in(('marker','m'),('route','r'),('region','r')):
  n={'marker':'popMarker','route':'popRoute','region':'popRegion'}[k];x=b.index('function '+n);y=b.index('  openPop(h,',x);e=b.index('\n',y);b=b[:e]+f" TV.opened('{k}', {v}.id);"+b[e:]
h=h[:i]+b+h[j:]
r("      <div id=\"fs\" class=\"vp-nopan\"></div>","      <div id=\"fs\" class=\"vp-nopan\"></div><button id=\"tvon\" class=\"vp-nopan\" data-act=\"t-tv\" hidden>The TV follows this map</button>\n      <div id=\"tvcard\"></div><div id=\"tvblank\"></div>")
r("  $('side').classList.toggle('closed', !sideOpen);\n}","  $('side').classList.toggle('closed', !sideOpen); $('tvon').hidden = !(DM && TV.follow);\n}")
r("\nlockLook();\n","\nlockLook(); { let t = false; try { t = DM && !!parent._mapTv; } catch (e) {} $('tvtab').hidden = !t; }\n")
r("const lineZ = () => { const s = VP.scale || 1; return Math.max(.42, Math.min(1.7, s)) / s; };","const lineZ = () => { const s = VP.scale || 1; return Math.max(.42, Math.min(1.7, s)) * TV.k / s; };")
r("textContent.length : 0) * 3.15 + 4, x = q.left","textContent.length : 0) * 3.15 * TV.k + 4, x = q.left")
r("const box = [x - w, x + w, y + 11, y + 26];","const box = [x - w, x + w, y + 11 * TV.k, y + 26 * TV.k];")
r("/* edit mode */\n","""/* the table TV: only the map until the pointer moves */
.stab[hidden] { display: none; }
.tvh { padding: 12px 14px 6px; font: 600 13px var(--font-ui); color: var(--text3); } .tvh span::before { content: ''; display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--text3); margin-right: 8px; } .tvh .ok { color: var(--text); } .tvh .ok::before { background: #4caf76; }
.tvn { display: block; font-size: 11px; color: var(--text3); white-space: normal; }
.tvb { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 14px 10px; }
#tvon { position: absolute; right: 10px; bottom: 12px; z-index: 19; padding: 5px 11px; border-radius: 14px; border: 1px solid #4caf76; background: color-mix(in srgb, var(--bg2) 88%, transparent); color: var(--text); font: 500 12px var(--font-ui); cursor: pointer; } #tvon[hidden] { display: none; }
.tvping { width: 0; height: 0; pointer-events: none !important; z-index: 9; } .tvping i { position: absolute; left: -60px; top: -60px; width: 120px; height: 120px; border-radius: 50%; border: 5px solid #ffd34d; box-shadow: 0 0 18px #ffd34d, inset 0 0 14px #ffd34d; opacity: 0; animation: tvp 1.4s ease-out 3; } .tvping i:nth-child(2) { animation-delay: .35s; } .tvping i:nth-child(3) { width: 16px; height: 16px; left: -8px; top: -8px; background: #ffd34d; opacity: 1; animation: none; }
@keyframes tvp { from { transform: scale(.1); opacity: 1; } to { transform: scale(1); opacity: 0; } }
#tvblank { position: absolute; inset: 0; z-index: 60; background: #000; opacity: 0; pointer-events: none; transition: opacity .9s; } #tvblank.on { opacity: 1; }
#tvcard { display: none; }
body.tv #tvcard { display: flex; gap: calc(22px * var(--tvk, 1)); align-items: center; position: absolute; left: 4vw; bottom: 5vh; z-index: 24; max-width: min(56vw, 1100px); padding: calc(18px * var(--tvk, 1)) calc(26px * var(--tvk, 1)); background: color-mix(in srgb, var(--bg) 86%, transparent); border: 1px solid var(--border2, var(--border)); border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.6); opacity: 0; transform: translateY(24px); transition: opacity .45s, transform .45s; pointer-events: none; }
body.tv #tvcard.on { opacity: 1; transform: none; }
#tvcard img { height: calc(120px * var(--tvk, 1)); max-width: 26vw; object-fit: contain; border-radius: 8px; flex: none; }
#tvcard h1 { margin: 0; font: 600 calc(36px * var(--tvk, 1))/1.15 var(--font-title, var(--font-ui)); color: var(--text); text-wrap: balance; } #tvcard h2 { margin: calc(4px * var(--tvk, 1)) 0 0; font: 600 calc(19px * var(--tvk, 1)) var(--font-ui); } #tvcard p { margin: calc(12px * var(--tvk, 1)) 0 0; font: calc(20px * var(--tvk, 1))/1.45 var(--font-ui); color: var(--text2); white-space: pre-wrap; max-height: 42vh; overflow: hidden; }
body.tv #zoom, body.tv #v3c, body.tv #fs, body.tv #tb, body.tv #tb2 { transition: opacity .4s; }
body.tv.idle #zoom, body.tv.idle #v3c, body.tv.idle #fs, body.tv.idle:not(.fstools) #tb { opacity: 0; pointer-events: none; } body.tv.idle, body.tv.idle * { cursor: none !important; }
body.tv .mk > i, body.tv .mk > b, body.tv .tok > i, body.tv .tok > b, body.tv .lbl > span, body.tv .tvping > i, body.tv #sbar { zoom: var(--tvk, 1); }
body.tv #toast, body.tv #tip { display: none; }
@media (prefers-reduced-motion: reduce) { .tvping i { animation-duration: 3s; animation-iteration-count: 1; } #tvcard, #tvblank { transition: none !important; } }
/* edit mode */
""")
APPF=os.path.join(HERE,'..','..','map3d','app.html')
open(APPF,'w',encoding='utf-8',newline='').write(h)   # the same map app, for the table TV
t=t[:AT]+enc(h)+t[END:]
# ---- the DM's publish step, saved the way map-data.json already is
a="    save: w => { _mapMaster = w; mapScheduleSave(); },\n";assert t.count(a)==1
t=t.replace(a,a+"    // the terrain editor's published land (map3d/edits.json, or map3d/aeloria/edits.json, on main: everyone can read it)\n    publish3d: async (j, id) => { const f = id === 'aeloria' ? 'map3d/aeloria/edits.json' : 'map3d/edits.json', sha = await GH.getFileShaAtPath(f, 'main'); await GH.putBinaryFile(f, btoa(unescape(encodeURIComponent(JSON.stringify(j)))), sha, 'main'); },\n")
LVA="    Object.entries(m.layerVisibility || {}).forEach(([k, v]) => { if (mc[k] || (k.startsWith('route_') && rc[k.slice(6)])) lv[k] = v; });"
LVB=LVA.replace("rc[k.slice(6)])) lv","rc[k.slice(6)]) || (!wiki && (/^(places|names3?|routes|regions|rnames|flags|fronts|parties|pins|labels|pt_.+)$/.test(k) || (m.routes || []).some(r => 'rt_' + r.id === k && sees(r)) || (m.regions || []).some(r => 'rg_' + r.id === k && sees(r))))) lv")
assert t.count(LVA)==1 and LVA!=LVB;t=t.replace(LVA,LVB)
a="window._dmInlineFull = _dmInlineFull;\n";assert t.count(a)==1
PH=rd('sheet-phone.js');t=t.replace(a,a+PH)
# the only things that may differ are the map app's own line, the phone and full-screen code, the line that sends players their starting layers, and the two lines added to the DM's store
def outside(x):
  L=x.split('\n');k=[n for n,l in enumerate(L) if l.startswith('const MAP_APP_HTML = ')];assert len(k)==1,'map app line';L[k[0]]='';return L
A_,B_=outside(ORIG.replace(LVA,LVB)),outside(t);P_=PH.rstrip('\n').split('\n');x_=P_+[l for l in B_ if "the terrain editor's published land" in l or l.lstrip().startswith('publish3d: async')]
assert len(x_)==2+len(P_) and len(B_)==len(A_)+len(x_) and [l for l in B_ if l not in x_]==[l for l in A_ if l not in x_],'the sheet outside the map would change: stopped, nothing written'
l_=next(l for l in t.split('\n') if l.startswith('const MAP_APP_HTML = '));assert json.loads(l_[len('const MAP_APP_HTML = '):].rstrip('\r').rstrip(';').replace('<\\/','</'))==h,'map app did not survive'
print('checked: nothing else in the sheet changes')
open(DST,'w',encoding='utf-8',newline='').write(t);print('written',len(t))
