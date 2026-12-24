// ═══════════════════════════════════════════════════════════
// LAYERS: what shows on the map. Big switches for whole kinds of thing, then each type, route, party and region on its own.
// Everyone has their own (kept on this device); the DM can also set what players start with.
// ═══════════════════════════════════════════════════════════
const LAY = (() => {
  const open = new Set(lsGet('aelmap_layopen') || []), names = () => V3.on ? 'names3' : 'names';
  const P = () => partyList(), mine = p => !DM && p.camp === ST.myCamp;
  // key, name, on at first, is there anything of it here
  const KINDS = () => [
    ['places', 'Places', true, (M.markers || []).length], [names(), 'Place names', V3.on, (M.markers || []).length], ['routes', 'Paths', true, (M.routes || []).length],
    ['regions', 'Regions', false, (M.regions || []).length], ['rnames', 'Region names', V3.on, (M.regions || []).length], ['flags', 'Flags', true, (M.regions || []).some(r => r.flag)],
    ['fronts', 'Wars', true, (M.regions || []).some(r => r.occ || r.con || (r.war || []).length)], ['parties', 'Parties', true, P().length], ['pins', 'Pins', true, PINS.some(p => p.map === MID) || ST.canPin], ['labels', 'Labels', true, (M.annotations || []).length]
  ].filter(k => k[3]);
  const on = (k, d) => lv(k, d);
  const sw = (k, t, d, x = '', cls = '', pre = '') => `<div class="lr ${on(k, d) ? '' : 'off'} ${cls}" role="switch" tabindex="0" aria-checked="${!!on(k, d)}" data-act="lv" data-k="${esc(k)}"${d === undefined ? '' : ` data-d="${d}"`}>${pre}<span class="ln">${t}</span>${x}${swHTML(on(k, d))}</div>`;
  const cnt = (arr, k) => (arr || []).filter(x => x.cat === k).length;
  function group(id, title, keys, body, act = '') {
    const n = keys.filter(([k, d]) => on(k, d)).length, o = open.has(id);
    return `<div class="lg"><div class="lgh"><button class="lgt" data-act="lay-open" data-id="${id}" aria-expanded="${o}"><i>${o ? '▾' : '▸'}</i>${title}<small>${n === keys.length ? 'all' : n + ' of ' + keys.length}</small></button>${o ? `${act}<button class="btn sm" data-act="lay-all" data-id="${id}" data-v="${n === keys.length ? 0 : 1}">${n === keys.length ? 'None' : 'All'}</button>` : ''}</div>${o ? body : ''}</div>`;
  }
  const vis = c => DM && visOf(c) !== 'all' ? (visOf(c) === 'dm' ? `<span class="tag dm" title="${esc(visText(c))}">Hidden</span>` : `<span class="tag dm" title="${esc(visText(c))}">Some</span>`) : '';
  const edit = (kind, k) => DM ? `<button class="le" data-act="cat-edit" data-kind="${kind}" data-k="${esc(k)}" aria-label="Edit type">✎</button>` : '';
  const keysOf = id => ({
    places: () => Object.keys(M.markerCats || {}).filter(k => DM || cnt(M.markers, k)).map(k => [k]),
    routes: () => [...Object.keys(M.routeCats || {}).filter(k => DM || cnt(M.routes, k)).map(k => ['route_' + k]), ...(M.routes || []).map(r => ['rt_' + r.id, true])],
    parties: () => P().map(p => ['pt_' + p.camp, true]), regions: () => (M.regions || []).map(r => ['rg_' + r.id, true])
  }[id]());
  function html() {
    const K = KINDS(), mc = M.markerCats || {}, rc = M.routeCats || {}; let h = `<div class="lk">${K.map(([k, t, d]) => `<button data-act="lv" data-k="${k}" data-d="${d}" aria-pressed="${!!on(k, d)}">${t}</button>`).join('')}</div>`;
    h += `<div class="lp"><span>Show</span>${[['all', 'Everything'], ['travel', 'Travel'], ['political', 'Political'], ['clean', 'Just the land']].map(([k, t]) => `<button data-act="lay-set" data-v="${k}">${t}</button>`).join('')}<button data-act="lay-set" data-v="reset" title="${DM ? 'Back to how the map starts' : 'Back to how your DM set it'}">Reset</button></div>`;
    const pk = keysOf('places'); if (pk.length) h += group('places', 'Places by type', pk, pk.map(([k]) => sw(k, esc(mc[k].label), undefined, `${vis(mc[k])}<span class="lc">${cnt(M.markers, k)}</span>${edit('marker', k)}`, '', shapeSVG(mc[k].shape, mc[k].color, 18))).join(''), DM ? '<button class="btn sm" data-act="cat-new" data-kind="marker">+ Type</button>' : '');
    const rk = keysOf('routes'); if (rk.length) h += group('routes', 'Paths', rk, Object.keys(rc).filter(k => DM || cnt(M.routes, k)).map(k => sw('route_' + k, esc(rc[k].label), undefined, `${vis(rc[k])}${edit('route', k)}`, '', routeSVG(rc[k])) + (M.routes || []).filter(r => r.cat === k).map(r => sw('rt_' + r.id, esc(r.name), true, '', 'sub' + (on('route_' + k) ? '' : ' dim'))).join('')).join(''), DM ? '<button class="btn sm" data-act="cat-new" data-kind="route">+ Type</button>' : '');
    const yk = keysOf('parties'); if (yk.length) h += group('parties', 'Parties', yk, P().map(p => sw('pt_' + p.camp, esc(mine(p) ? 'Your party' : campName(p.camp)), true, '', '', `<span class="dot" style="width:10px;height:10px;border-radius:50%;flex:none;background:${esc(campColor(p.camp))}"></span>`)).join(''));
    const gk = keysOf('regions'); if (gk.length) h += group('regions', 'Regions', gk, (M.regions || []).slice().sort((a, b) => a.name.localeCompare(b.name)).map(r => sw('rg_' + r.id, esc(r.name), true, '', on('regions', false) ? '' : 'dim', `<span class="dot" style="width:12px;height:12px;border-radius:3px;flex:none;background:${esc(r.color || '#7c3aed')}"></span>`)).join(''));
    if (DM) h += `<div class="sh">Players</div><div class="note">Players choose their own layers. This sets what they see the first time, and when they press Reset.</div><div style="padding:0 14px 8px"><button class="btn sm" data-act="lay-start">Start players with my layers</button></div>`;
    h += `<div class="sh">Scale</div><div class="note">${M.calibration ? `1 hex = 3 miles = 5 km${DM && M.calibration.hexes ? ` · set from ${M.calibration.hexes} hex${M.calibration.hexes === 1 ? '' : 'es'}` : ''}` : DM ? 'No scale yet: use Scale and tap two points a known distance apart.' : 'No scale set on this map.'}</div>`;
    if (DM) h += '<div class="note" style="margin-top:6px">Faded things are hidden from some or all players. Players only ever get what they may see.</div>';
    return h;
  }
  // everything as it is set now
  function all() { const o = {}; ['places', 'routes', 'parties', 'regions'].flatMap(keysOf).concat(['places', 'routes', 'regions', 'rnames', 'flags', 'fronts', 'parties', 'pins', 'labels', 'names', 'names3'].map(k => [k, ({ regions: false, rnames: V3.on, names: false, names3: true })[k] ?? true])).forEach(([k, d]) => { o[k] = !!on(k, d); }); return o; }
  const redo = () => { lsSet(KEYP + 'vis_' + MID, viewVis); closePop(); drawAll(); renderSide(); renderTools(); };
  const put = (ks, v) => ks.forEach(k => { viewVis[k] = v; });
  function preset(v) {
    const all = ['places', 'routes', 'parties', 'regions'].flatMap(g => keysOf(g).map(k => k[0]));
    if (v === 'reset') viewVis = {};
    else {
      const w = { all: ['places', 'routes', 'regions', 'rnames', 'flags', 'fronts', 'parties', 'pins', 'labels'], travel: ['places', 'names', 'names3', 'routes', 'parties', 'pins', 'labels'], political: ['regions', 'rnames', 'flags', 'fronts', 'labels'], clean: [] }[v];
      put(all, true); ['places', 'names', 'names3', 'routes', 'regions', 'rnames', 'flags', 'fronts', 'parties', 'pins', 'labels'].forEach(k => { viewVis[k] = w.includes(k); });
      if (v === 'all') { viewVis.names3 = true; delete viewVis.names; }
    }
    redo();
  }
  function act(a, id, t) {
    if (a === 't-layers') { const was = sideOpen && sideTab === 'layers'; sideOpen = !was; sideTab = 'layers'; lsSet('aelmap_side', sideOpen); renderTools(); renderSide(); return true; }
    if (a === 'lay-open') { open.has(id) ? open.delete(id) : open.add(id); lsSet('aelmap_layopen', [...open]); renderSide(); return true; }
    if (a === 'lay-all') { put(keysOf(id).map(k => k[0]), t.dataset.v === '1'); if (t.dataset.v === '1') viewVis[id] = true; redo(); return true; }
    if (a === 'lay-set') { preset(t.dataset.v); return true; }
    if (a === 'lay-start') { snap(); M.layerVisibility = Object.assign(M.layerVisibility || {}, all()); changed({ draw: false }); toast('Players now start with these layers'); return true; }
    if (a === 't-full') { full(); return true; }
    if (a === 'fs-tools') { document.body.classList.toggle('fstools'); return true; }
    return false;
  }
  // ── full screen ──
  let isFull = false;
  const can = () => { try { return typeof parent._mapFull === 'function'; } catch (e) { return false; } };
  function full(v) { try { parent._mapFull(v == null ? !isFull : v, window.frameElement); } catch (e) {} }
  window.MAP_full = (v, top, bottom) => {
    const was = isFull; isFull = v; const s = document.documentElement.style; s.setProperty('--sat', (v ? top : 0) + 'px'); s.setProperty('--sab', (v ? bottom : 0) + 'px'); document.body.classList.toggle('full', v); document.body.classList.remove('fstools');
    if (v && !was) { if (innerWidth <= 760 && sideOpen) { sideOpen = false; } renderTools();
      const nav = navigator, home = nav.standalone || matchMedia('(display-mode: standalone)').matches; if (/iP(hone|od)/.test(nav.userAgent) && !home && !lsGet('aelmap_fshint')) { lsSet('aelmap_fshint', true); toast('To lose Safari\'s own bars too: Share, then Add to Home Screen'); } }
    else if (!v) renderTools();
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isFull && mode === 'view' && !popAt && $('modal').hidden) full(false); if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'switch') { e.preventDefault(); e.target.click(); } });
  return { html, act, can, all, get full() { return isFull; } };
})();
