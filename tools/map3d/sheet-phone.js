// phones: the DM header is measured whenever its size changes (it used to be measured once, before it wrapped, and then covered the top of the map); the map gets the room that is left
{ const st = document.createElement('style'); st.id = 'map-phone-css'; st.textContent = 'body.vault-legacy #vt-tools{display:none}body:has(#map-overlay[data-full="1"]) #vault-root{display:none!important}@media (max-width:820px){body.vault-legacy .vt-filterbtn{display:none}body.vault-legacy #page-dm > div:has(#dm-pane-worldmap:not([style*="display: none"]):not([style*="display:none"])){padding:6px!important}body.vault-legacy #map-overlay:not([data-full="1"]){height:calc(100vh - var(--vt-top,48px) - 14px)!important;height:calc(100dvh - var(--vt-top,48px) - 14px)!important;min-height:400px!important;margin-bottom:6px!important}#map-overlay > div:first-child{padding:6px 8px!important;gap:8px!important;flex-wrap:nowrap!important}#map-overlay > div:first-child > span:first-child,#map-overlay label[for=map-ov-view]{display:none}#map-overlay > div:first-child > span:last-child{flex:1;min-width:0}#map-ov-view{flex:1;min-width:0!important;max-width:none!important}#map-ov-fs{flex:none;white-space:nowrap}}'; document.head.appendChild(st);
  const fit = r => { if (document.body.classList.contains('vault-legacy') && r.offsetHeight) document.documentElement.style.setProperty('--vt-top', r.offsetHeight + 'px'); };
  const find = () => { const r = document.getElementById('vault-root'); if (!r) return false; new ResizeObserver(() => fit(r)).observe(r); fit(r); return true; };
  if (window.ResizeObserver && !find()) { const m = new MutationObserver(() => { if (find()) m.disconnect(); }); m.observe(document.body, { childList: true }); } }
// the World Map really full screen, for the DM and for players: the map alone, over everything. Phones and tablets that can, also lose the browser's bars
{ const st = document.createElement('style'); st.id = 'map-full-css'; st.textContent = '.mf-anc{transform:none!important;filter:none!important;backdrop-filter:none!important;contain:none!important;container-type:normal!important;overflow:visible!important;clip-path:none!important;will-change:auto!important;perspective:none!important;animation:none!important}.mf-anc:not(html):not(body){z-index:2147483000!important}#map-player-host.mf-host,#map-ov-host.mf-host{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;min-height:0!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147483000!important;background:var(--bg)}#map-ov-fs{display:none!important}body.map-full{overflow:hidden!important}body.map-full #vault-root{display:none!important}'; document.head.appendChild(st);
  let host = null, scr = [], api = false;
  const inset = s => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-' + s + ',0px)'; document.body.appendChild(p); const h = p.offsetHeight; p.remove(); return h; };
  const tell = () => { const f = host && host.querySelector('iframe'), w = f && f.contentWindow; if (w && w.MAP_full) w.MAP_full(!!host, inset('top'), inset('bottom')); };
  window._mapFull = (on, frame) => {
    if (on == null) on = !host; if (!!host === !!on) return;
    if (on) {
      const f = frame || document.querySelector('#map-ov-host iframe') || document.querySelector('#map-player-host iframe'); if (!f) return; host = f.parentElement; scr = [];
      for (let e = host.parentElement; e; e = e.parentElement) { scr.push([e, e.scrollTop]); e.classList.add('mf-anc'); }
      host.classList.add('mf-host'); document.body.classList.add('map-full');
      const go = host.requestFullscreen || host.webkitRequestFullscreen; api = false; if (go) try { const p = go.call(host, { navigationUI: 'hide' }); api = true; if (p && p.catch) p.catch(() => { api = false; }); } catch (e) { api = false; }
      tell();
    } else {
      const h = host; host = null; const w = h.querySelector('iframe') && h.querySelector('iframe').contentWindow; if (w && w.MAP_full) w.MAP_full(false, 0, 0);
      h.classList.remove('mf-host'); document.body.classList.remove('map-full'); scr.forEach(([e, t]) => { e.classList.remove('mf-anc'); }); scr.forEach(([e, t]) => { e.scrollTop = t; });
      if (document.fullscreenElement || document.webkitFullscreenElement) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
    }
  };
  const left = () => { if (host && api && !(document.fullscreenElement || document.webkitFullscreenElement)) window._mapFull(false); }; document.addEventListener('fullscreenchange', left); document.addEventListener('webkitfullscreenchange', left);
  addEventListener('resize', () => { if (host) setTimeout(tell, 60); });
  const old = _dmInlineFull; window._dmInlineFull = pre => pre === 'map' ? window._mapFull() : old(pre);
  addEventListener('DOMContentLoaded', () => { const o = window.mapOpenParty; if (o) window.mapOpenParty = function () { window._mapFull(false); return o.apply(this, arguments); }; });
  // added to the Home Screen, the sheet opens without Safari's bars
  if (/iP(hone|od|ad)/.test(navigator.userAgent) && !document.querySelector('meta[name="apple-mobile-web-app-capable"]')) { const m = document.createElement('meta'); m.name = 'apple-mobile-web-app-capable'; m.content = 'yes'; document.head.appendChild(m); } }
// the campaign-route settings under the map belong to the map: they only change while the map's Edit is on
{ const st = document.createElement('style'); st.id = 'map-lock-css'; st.textContent = 'body:not(.map-editing) #map-dm-box :is(select,button[onclick^="mapDmDelRouteType"],button[onclick^="mapDmImportMore"],input[onchange^="mapDmSetting"]){opacity:.5;cursor:not-allowed}body:not(.map-editing) #map-dm-box:has(select,input[onchange^="mapDmSetting"])::before{content:"Turn on Edit on the map to change these";display:block;font:11px var(--font-ui);color:var(--text3);margin:4px 0 8px}'; document.head.appendChild(st);
  const hold = e => { if (document.body.classList.contains('map-editing') || !e.target.closest) return; const t = e.target.closest('#map-dm-box :is(select,button[onclick^="mapDmDelRouteType"],button[onclick^="mapDmImportMore"],input[onchange^="mapDmSetting"])'); if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'change') try { mapDmRender(); } catch (x) {} };
  ['mousedown', 'click', 'change', 'keydown'].forEach(n => addEventListener(n, e => { if (n !== 'keydown' || !/^(Tab|Shift)$/.test(e.key)) hold(e); }, { capture: true, passive: false })); }
// the table TV (MapTV.html): the DM's map tells it where to look, over the same live channel service the sheet already uses
window._mapTv = (() => { let ch = null, cb = null, ready = false, q = [];
  const open = () => { if (ch) return; const sb = typeof getSupabaseClient === 'function' ? getSupabaseClient() : null; if (!sb) return; ch = sb.channel('map-tv'); ch.on('broadcast', { event: 'here' }, () => cb && cb('here')); ch.subscribe(s => { if (s === 'SUBSCRIBED') { ready = true; ch.send({ type: 'broadcast', event: 'ask', payload: {} }); q.splice(0).forEach(m => ch.send(m)); } }); };
  return { start: f => { cb = f; open(); if (ready) ch.send({ type: 'broadcast', event: 'ask', payload: {} }); }, send: (event, payload) => { open(); if (!ch) return; const m = { type: 'broadcast', event, payload }; if (ready) ch.send(m); else { q = q.filter(x => x.event !== event); q.push(m); } },
    url: p => { let b = 'https://dewwwwwws-stack.github.io/dnd-aeloria-wiki/'; try { if (/^https?:$/.test(location.protocol)) b = new URL('.', location.href).href; } catch (e) {} return b + 'MapTV.html' + (p ? '?party=' + encodeURIComponent(p) : ''); } }; })();
