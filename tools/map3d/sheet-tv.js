// ═══════════════════════════════════════════════════════════
// THE TABLE TV (MapTV.html): the players' map on a big screen, in OBS or in Obsidian. It has only what players may see. The DM's
// map steers it: where it looks, the light, the layers, a card, a pointer. Only ids and numbers travel, never text.
// ═══════════════════════════════════════════════════════════
const TV = (() => {
  const IS = !!ST.tv, num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const link = () => { try { return parent._mapTv; } catch (e) { return null; } };
  const S = Object.assign({ follow: false, layers: true, cards: true, party: '' }, lsGet('aelmap_tvset') || {}, { follow: false }); let point = false, blank = false, seen = 0, card = null, last = '', timer = 0, started = false;
  // ── what this map is showing, in map units, so a phone and a wide TV frame the same land ──
  function look() {
    const r = VP.vp.getBoundingClientRect(), a = Math.min(1, r.width / Math.max(1, r.height));
    if (V3.on) return Object.assign({ v3: true }, V3.look());
    const m = VP.mapAt(r.left + r.width / 2, r.top + r.height / 2); return { v3: false, x: r1(m.lng), y: r1(VP.H - m.lat), span: r1(r.height * a / VP.scale) };
  }
  // ── the DM's side ──
  const state = () => ({ map: MID, party: S.party, look: look(), vis: S.layers ? LAY.all() : null, card: S.cards ? card : null, meas: meas.pts.length > 1 && meas.pts.length < 60 ? meas.pts.map(p => [r1(p.lat), r1(p.lng)]) : null, blank });
  function send(force) { const L = link(); if (!L || !DM) return; const o = state(), j = JSON.stringify(o); if (!force && j === last) return; last = j; L.send('view', o); }
  function tick() { if (!S.follow || timer) return; timer = setTimeout(() => { timer = 0; send(); }, 220); }
  const begin = () => { const L = link(); if (!L || !DM || started) return; started = true; if (!S.used) { S.used = true; keep(); } L.start(e => { if (e === 'here') { const was = on(); seen = Date.now(); if (S.follow) { last = ''; tick(); } if (!was) draw(); } }); setInterval(() => { if (sideTab === 'tv' && sideOpen) mark(); }, 5000); };
  const on = () => Date.now() - seen < 45000;
  const mark = () => { const e = $('tvst'); if (e) { e.textContent = on() ? 'A TV is connected' : 'No TV is open yet'; e.classList.toggle('ok', on()); } };
  const draw = () => { renderTools(); if (sideTab === 'tv') renderSide(); };
  function html() {
    begin(); const u = link() && link().url ? link().url(S.party) : ''; const t = (k, n, note) => `<div class="lr ${S[k] ? '' : 'off'}" role="switch" tabindex="0" aria-checked="${!!S[k]}" data-act="tv-set" data-k="${k}"><span class="ln">${n}<small class="tvn">${note}</small></span>${swHTML(S[k])}</div>`;
    return `<div class="tvh"><span id="tvst" class="${on() ? 'ok' : ''}">${on() ? 'A TV is connected' : 'No TV is open yet'}</span></div>
      ${t('follow', 'TV follows my map', 'It moves as you move')}
      <div class="tvb"><button class="btn sm pri" data-act="tv-send">Show this view</button><button class="btn sm ${point ? 'on' : ''}" data-act="tv-point">${point ? 'Pointing: tap the map' : 'Point at a spot'}</button><button class="btn sm ${blank ? 'on' : ''}" data-act="tv-blank">${blank ? 'Bring the map back' : 'Blank the TV'}</button></div>
      <div class="sh">What it shows</div><div class="tvb"><select class="sel" data-tv="party" aria-label="Whose map" style="flex:1;min-width:0"><option value="">What everyone sees</option>${camps().map(c => `<option value="${esc(c.id)}"${c.id === S.party ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      ${t('layers', 'Same layers as mine', 'Hidden places never reach the TV')}${t('cards', 'Cards I open', 'Players see the player version')}
      <div class="sh">Set it up</div><div class="note"><b>TV or OBS:</b> open this link in the TV's browser, or add it to OBS as a Browser source at 1920 × 1080.</div><div class="tvb"><button class="btn sm" data-act="tv-copy" data-u="${esc(u)}">Copy link</button><button class="btn sm" data-act="link" data-url="${esc(u)}">Open it</button></div>
      <div class="note"><b>Obsidian:</b> paste this into a note.</div><div class="tvb"><button class="btn sm" data-act="tv-copy" data-u="${esc(`<iframe src="${u}" style="width:100%;height:80vh;border:0" allow="fullscreen"></iframe>`)}">Copy for Obsidian</button></div>`;
  }
  async function copy(t) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); } toast('Copied'); }
  const keep = () => lsSet('aelmap_tvset', S);
  function act(a, id, t) {
    if (a === 't-tv') { const was = sideOpen && sideTab === 'tv'; sideOpen = !was; sideTab = 'tv'; renderTools(); renderSide(); return true; }
    if (!a.startsWith('tv-') || !DM) return false; begin();
    if (a === 'tv-set') { const k = t.dataset.k; S[k] = !S[k]; keep(); if (k === 'follow' && S.follow) last = ''; draw(); if (S.follow || k !== 'follow') send(true); }
    if (a === 'tv-send') { blank = false; send(true); toast(on() ? 'Shown on the TV' : 'Sent. No TV has answered yet'); draw(); }
    if (a === 'tv-point') { point = !point; draw(); if (point && innerWidth <= 760) { sideOpen = false; renderTools(); } }
    if (a === 'tv-blank') { blank = !blank; send(true); draw(); }
    if (a === 'tv-copy') copy(t.dataset.u);
    return true;
  }
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.tv === 'party') { S.party = e.target.value; keep(); draw(); send(true); } });
  function pulse(lat, lng) { const e = mkEl('tvping', '<i></i><i></i><i></i>'); VP.anchor(e, lat, lng); setTimeout(() => e.remove(), 4200); }
  function tap(e) { if (!point || !DM || mode !== 'view') return false; const L = link(); pulse(e.lat, e.lng); if (L) L.send('ping', { map: MID, lat: r1(e.lat), lng: r1(e.lng) }); return true; }
  const opened = (k, id) => { if (!DM) return; card = k ? { k, id } : null; tick(); };

  // ── the TV's side ──
  let busy = false, next = null;
  async function get(o) {
    next = o; if (busy) return; busy = true;
    try {
      while (next) {
        const m = next; next = null; $('tvblank').classList.toggle('on', !!m.blank);
        if (typeof m.party === 'string' && ST.setParty) ST.setParty(m.party);
        if (m.map && m.map !== MID && WORLD.maps[m.map]) { showMap(m.map); await new Promise(r => setTimeout(r, 400)); }
        if (m.vis && typeof m.vis === 'object') { const v = {}; Object.keys(m.vis).slice(0, 600).forEach(k => { v[k] = !!m.vis[k]; }); if (JSON.stringify(v) !== JSON.stringify(viewVis)) { viewVis = v; drawAll(); renderSide(); renderTools(); } }
        const l = m.look || {}; for (let i = 0; i < 600 && V3.busy; i++) await new Promise(r => setTimeout(r, 100)); if (V3.can() && !!l.v3 !== V3.on && !V3.busy) { V3.toggle(); for (let i = 0; i < 400 && (V3.busy || !!l.v3 !== V3.on) && V3.wants === !!l.v3; i++) await new Promise(r => setTimeout(r, 100)); }
        const x = num(l.x, 0, 1e5, VP.W / 2), y = num(l.y, 0, 1e5, VP.H / 2), sp = num(l.span, 20, 1e5, VP.H);
        if (V3.on) await V3.show(Object.assign({}, l, { x, y, span: sp }), 420); else { const r = VP.vp.getBoundingClientRect(); VP.flyTo(VP.H - y, x, r.height * Math.min(1, r.width / r.height) / sp); }
        meas = { pts: (Array.isArray(m.meas) ? m.meas : []).slice(0, 60).map(p => ({ lat: num(p[0], -1e5, 1e5, 0), lng: num(p[1], -1e5, 1e5, 0) })) }; drawDraft(); showCard(m.card);
      }
    } catch (e) { console.warn('[tv]', e); }
    busy = false; if (next) get(next);
  }
  let shownC = null;
  function showCard(c) {
    shownC = c || null; const el = $('tvcard'); let o = null, sub = '', col = '', pic = '';
    if (c && c.k === 'marker' && (o = M.markers.find(q => q.id === c.id))) { const t = mcat(o.cat); sub = t.label; col = t.color; }
    if (c && c.k === 'region' && (o = M.regions.find(q => q.id === c.id))) { sub = o.faction || ''; col = WAR.readable(o.color); pic = o.flag || ''; }
    if (c && c.k === 'route' && (o = M.routes.find(q => q.id === c.id))) { sub = rcat(o.cat).label + (o.dist ? ` · ${o.dist.miles} miles` : ''); col = rcat(o.cat).color; }
    if (!o) { el.classList.remove('on'); return; }
    el.innerHTML = `${pic ? `<img src="${esc(pic)}" alt="">` : ''}<div><h1>${esc(o.name)}</h1>${sub ? `<h2 style="color:${esc(col)}">${esc(sub)}</h2>` : ''}${o.notes ? `<p>${esc(o.notes)}</p>` : ''}</div>`; el.classList.add('on');
  }
  if (IS) {
    document.body.classList.add('tv', 'full', 'idle'); let idleT = 0; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (!sideOpen && $('modal').hidden) document.body.classList.add('idle'); }, 3500); }; ['pointermove', 'pointerdown', 'keydown'].forEach(n => addEventListener(n, wake));
    window.MAP_tv = { view: get, ping: p => { if (p && (!p.map || p.map === MID)) pulse(num(p.lat, -1e5, 1e5, 0), num(p.lng, -1e5, 1e5, 0)); } };
  }
  if (DM) { VP.on('view', tick); setInterval(tick, 1500); if (S.used) begin(); }
  return { again: () => { if (IS) showCard(shownC); }, is: IS, html, act, tap, opened, get follow() { return S.follow; }, get k() { return IS ? ST.textScale || 1 : 1; }, look };
})();
