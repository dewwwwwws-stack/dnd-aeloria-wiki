# Puts the 3D view into a CharacterSheet.html that doesn't have it yet:
#   python3 tools/map3d/add-3d-to-sheet.py CharacterSheet.html CharacterSheet.html
# It changes the World Map app (MAP_APP_HTML) and adds the DM's publish step. It stops, changing nothing, if the
# sheet already has the 3D view or if a piece of code it looks for has changed.
import json,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC,DST=sys.argv[1:3];t=open(SRC,encoding='utf-8',newline='').read()
i=t.index('const MAP_APP_HTML = ')+len('const MAP_APP_HTML = ');j=t.index('\n',i);lit=t[i:j].rstrip('\r').rstrip(';');h=json.loads(lit.replace('<\\/','</'))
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
#vp.d3.names .mk.beh > b, #vp.d3.far.names .mk:not([data-cat^=capital]) > b { display: none; }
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
r("  if (ST.canPin && !DM) a += tbtn('pin'","  if (V3.can()) a += tbtn('v3', 'cube', V3.busy ? 'Loading…' : '3D', V3.on, V3.on ? 'Back to the flat map' : 'See the land in 3D: same pins, routes and distances');\n  if (V3.can() && ST.publish3d) a += tbtn('terrain', 'hills', 'Terrain', false, 'Shape the 3D land: hills, forests, towns, roads');\n  if (ST.canPin && !DM) a += tbtn('pin'")
r(" M.url, ok => {"," M.url, ok => { if (!ok && V3.on) return;")
r("  closePop(); drawAll(); renderSide(); renderTools();\n}\n// the sheet gives new data","  closePop(); drawAll(); renderSide(); renderTools(); V3.map();\n}\n// the sheet gives new data")
r("\nVP.init();\n","\n"+open(os.path.join(HERE,'sheet-3d-view.js'),encoding='utf-8').read()+"\nVP.init();\n")
r("  if (a === 't-political') {","  if (a === 't-v3') { V3.toggle(); return; }\n  if (a === 't-terrain') { V3.editor(); return; }\n  if (a === 't-political') {")
t=t[:i]+enc(h)+t[i+len(lit):]
# ---- the DM's publish step, saved the way map-data.json already is
a="    save: w => { _mapMaster = w; mapScheduleSave(); },\n";assert t.count(a)==1
t=t.replace(a,a+"    // the terrain editor's published land (map3d/edits.json on main: everyone can read it)\n    publish3d: async j => { const f = 'map3d/edits.json', sha = await GH.getFileShaAtPath(f, 'main'); await GH.putBinaryFile(f, btoa(unescape(encodeURIComponent(JSON.stringify(j)))), sha, 'main'); },\n")
open(DST,'w',encoding='utf-8',newline='').write(t);print('written',len(t))
