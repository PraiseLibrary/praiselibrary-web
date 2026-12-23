/*
 * Praise Library floating player.
 * Ported from the Bubble HTML element bTGUL (9 Dec 2026) with as few changes as possible:
 *  - wrapped in initPlayer() so it starts once, on the client, and never again;
 *  - "Open song page" calls P.onOpen(item) instead of clicking a hidden Bubble button;
 *  - "Close" just tears the player down (no Bubble workflow to run).
 * The player builds its own element on document.body. React never renders or re-renders it,
 * so page changes cannot rebuild its iframe. Pages talk to it only through window.CMPlayer.
 * Colours and fonts use the old Bubble style-variable names with the design-token hex values
 * as fallbacks; app/app.css defines nothing for them, so the fallbacks apply.
 * The "dock" mode (Song for the day in its card on Home) is added by dock.ts; its styles are in app.css.
 * Playlist hooks kept from the Bubble version: P.qBtns, P.onQ, P.onLoad, P.afterLoad, P.onEnded.
 */
export function initPlayer() {
if (typeof window === 'undefined') return null;
if (!window.CMPlayer) { (function () {
var P = window.CMPlayer = { mode: 'card', url: null, playing: true, src: '' };
try { var sm = sessionStorage.getItem('cmpMode'); if (sm === 'mini' || sm === 'card') P.mode = sm; } catch (e) {}
var css = [
'.cmp{position:fixed;z-index:9001;right:24px;bottom:24px;width:420px;max-width:calc(100vw - 32px);background:var(--color_bTGQm_default,#1A1D2A);color:var(--color_bTGQj_default,#FAF6EE);border-radius:16px;box-shadow:0 28px 60px -16px rgba(var(--color_bTGQm_default_rgb,26,29,42),.55);overflow:hidden;font-family:var(--font_bTGQs_default,Inter),system-ui,sans-serif;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"media media" "info btns" "extra extra";box-sizing:border-box}',
'.cmp[hidden]{display:none}',
'.cmp *{box-sizing:border-box}',
'.cmp-media{grid-area:media;position:relative;background:var(--color_bTGwj_default,#0E1018);aspect-ratio:var(--ar,16/9);max-height:62vh;width:100%}',
'.cmp-media iframe,.cmp-media audio{position:absolute;left:0;top:0;width:100%;height:100%;border:0;display:block}',
'.cmp-info{grid-area:info;display:flex;align-items:center;gap:12px;padding:12px 0 12px 16px;min-width:0}',
'.cmp-tile{width:44px;height:44px;border-radius:10px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:var(--bk,var(--color_bTGQd_default,#1F2A54));color:var(--bki,var(--color_bTGQi_default,#F1E4C4))}',
'.cmp-tb{font:500 7px/1 var(--font_bTGQt_default,"JetBrains Mono"),monospace;letter-spacing:.1em;text-transform:uppercase}',
'.cmp-tn{font:600 20px/1 var(--font_bTGQr_default,"Cormorant Garamond"),Georgia,serif}',
'.cmp-txt{min-width:0;flex:1}',
'.cmp-trow{display:flex;align-items:center;gap:8px;min-width:0}',
'.cmp-title{font:600 22px/1.15 var(--font_bTGQr_default,"Cormorant Garamond"),Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
'.cmp-sub{font-size:12px;color:var(--color_bTGwl_default,#C4BAA0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}',
'.cmp-eq{display:none;align-items:flex-end;gap:2px;height:12px;flex:none}',
'.cmp-eq i{display:block;width:3px;border-radius:2px;background:var(--color_bTGQg_default,#C99A37);animation:cmpeq 1s ease-in-out infinite}',
'.cmp-eq i:nth-child(2){animation-delay:-.4s}.cmp-eq i:nth-child(3){animation-delay:-.7s}',
'@keyframes cmpeq{0%,100%{height:4px}50%{height:12px}}',
'.cmp[data-mode=mini][data-playing=true] .cmp-eq{display:flex}',
'.cmp-btns{grid-area:btns;display:flex;align-items:center;gap:2px;padding:0 6px}',
'.cmp-btn{width:44px;height:44px;border:0;border-radius:10px;background:transparent;color:var(--color_bTGQi_default,#F1E4C4);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex:none}',
'.cmp-btn:hover,.cmp-btn:focus-visible{background:rgba(var(--color_bTGQi_default_rgb,241,228,196),.14);outline:none}',
'.cmp-btn[disabled]{opacity:.32;cursor:default;background:transparent}',
'.cmp-extra{grid-area:extra;display:flex;align-items:center;gap:10px;padding:0 16px 14px 16px;min-width:0}',
'.cmp-src{font:500 10px var(--font_bTGQt_default,"JetBrains Mono"),monospace;letter-spacing:.08em;text-transform:uppercase;color:rgba(var(--color_bTGQi_default_rgb,241,228,196),.62)}',
'.cmp-link{margin-left:auto;border:0;background:none;color:var(--color_bTGQg_default,#C99A37);font:500 13px var(--font_bTGQs_default,Inter),system-ui,sans-serif;cursor:pointer;padding:8px 0;white-space:nowrap}',
'.cmp-link:hover,.cmp-link:focus-visible{color:var(--color_bTGQi_default,#F1E4C4);outline:none}',
'.cmp-note{font-size:12px;line-height:1.3;color:var(--color_bTGwl_default,#C4BAA0);min-width:0}',
'.cmp-note:empty{display:none}',
'.cmp-note a{color:var(--color_bTGQg_default,#C99A37);font-weight:500;text-decoration:underline}',
'.cmp-note a:hover,.cmp-note a:focus-visible{color:var(--color_bTGQi_default,#F1E4C4);outline:none}',
'.cmp[data-mode=mini]{width:440px;grid-template-areas:"info btns"}',
'.cmp[data-mode=mini][data-q=on]{width:520px}',
'.cmp[data-mode=mini] .cmp-media{position:absolute;left:0;top:0;width:2px;height:2px;max-height:none;aspect-ratio:auto;opacity:0;pointer-events:none;overflow:hidden}',
'.cmp[data-mode=mini] .cmp-extra{display:none}',
'.cmp[data-mode=mini] .cmp-info{padding:14px 0 14px 14px}',
'.cmp[data-kind=audio][data-mode=card]{left:0;right:0;bottom:0;width:auto;max-width:none;border-radius:0;grid-template-columns:300px minmax(0,640px) minmax(0,1fr) auto;grid-template-areas:"info media extra btns";align-items:center;column-gap:20px;padding:14px 8px;box-shadow:0 -12px 30px -18px rgba(var(--color_bTGQm_default_rgb,26,29,42),.6)}',
'.cmp[data-kind=audio][data-mode=card] .cmp-media{aspect-ratio:auto;height:var(--ah,80px);max-height:none;border-radius:12px;overflow:hidden;background:var(--color_bTGwk_default,#2A2E3D)}',
'.cmp[data-kind=audio][data-mode=card] .cmp-info{padding:0 0 0 16px}',
'.cmp[data-src=drive] .cmp-media iframe{height:140px;bottom:auto}',
'.cmp[data-kind=audio][data-mode=card] .cmp-extra{padding:0;justify-content:flex-end;gap:16px}',
'.cmp[data-kind=audio][data-mode=card] .cmp-note{text-align:right}',
'.cmp[data-kind=audio][data-mode=card] .cmp-link{margin-left:0}',
'.cmp-backdrop{position:fixed;inset:0;z-index:9000;background:rgba(var(--color_bTGQm_default_rgb,20,22,33),.74);display:none}',
'.cmp-backdrop.on{display:block}',
'.cmp[data-mode=expanded]{right:auto;bottom:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1120px,94vw);max-width:none;border-radius:20px;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:auto auto 1fr;grid-template-areas:"media btns" "media info" "media extra";box-shadow:0 40px 80px -20px rgba(0,0,0,.6)}',
'.cmp[data-mode=expanded] .cmp-media{max-height:84vh;align-self:center}',
'.cmp[data-mode=expanded] .cmp-btns{justify-content:flex-end;padding:12px 10px 0 0}',
'.cmp[data-mode=expanded] .cmp-info{flex-direction:column;align-items:flex-start;padding:4px 24px 0 24px;gap:12px}',
'.cmp[data-mode=expanded] .cmp-title{font-size:40px;line-height:1.05;white-space:normal}',
'.cmp[data-mode=expanded] .cmp-sub{font-size:14px;white-space:normal}',
'.cmp[data-mode=expanded] .cmp-extra{flex-direction:column;align-items:flex-start;padding:18px 24px 24px 24px;align-self:start}',
'.cmp[data-mode=expanded] .cmp-link{margin-left:0;font-size:14px}',
'.cmp-book{display:none;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--bk,var(--color_bTGQd_default,#1F2A54));color:var(--bki,var(--color_bTGQi_default,#F1E4C4))}',
'.cmp[data-mode=expanded] .cmp-book{display:inline-block}',
'.cmp[data-mode=expanded] .cmp-tile{display:none}',
'@media (max-width:767px){',
'.cmp{left:0;right:0;bottom:0;width:auto;max-width:none;border-radius:18px 18px 0 0}',
'.cmp[data-mode=mini],.cmp[data-mode=mini][data-q=on]{left:8px;right:8px;bottom:12px;width:auto;border-radius:14px}',
'.cmp[data-mode=mini][data-q=on] .cmp-btn{width:38px}',
'.cmp[data-mode=mini][data-q=on] .cmp-btns{padding:0 2px}',
'.cmp[data-mode=mini][data-q=on] .cmp-info{gap:8px;padding:12px 0 12px 10px}',
'.cmp[data-mode=mini][data-q=on] .cmp-tile{width:38px;height:38px}',
'.cmp[data-kind=audio][data-mode=card]{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"info btns" "media media" "extra extra";padding:8px 4px 14px 4px;border-radius:18px 18px 0 0;row-gap:10px}',
'.cmp[data-kind=audio][data-mode=card] .cmp-media{margin:0 12px;width:auto}',
'.cmp[data-kind=audio][data-mode=card] .cmp-extra{padding:0 16px;justify-content:space-between}',
'.cmp[data-kind=audio][data-mode=card] .cmp-note{text-align:left}',
'.cmp[data-mode=expanded]{left:0;top:0;right:0;bottom:0;transform:none;width:auto;border-radius:0;overflow:auto;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto 1fr;grid-template-areas:"btns" "media" "info" "extra"}',
'.cmp[data-mode=expanded] .cmp-title{font-size:32px}',
'}'
].join('\n');
var st = document.createElement('style'); st.id = 'cmp-style'; st.textContent = css; document.head.appendChild(st);
var bd = document.createElement('div'); bd.className = 'cmp-backdrop'; document.body.appendChild(bd);
var el = document.createElement('div'); el.className = 'cmp'; el.hidden = true; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Now playing');
el.innerHTML = '<div class="cmp-media"></div><div class="cmp-info"><div class="cmp-tile" aria-hidden="true"><span class="cmp-tb"></span><span class="cmp-tn"></span></div><div class="cmp-txt"><span class="cmp-book"></span><div class="cmp-trow"><div class="cmp-title"></div><span class="cmp-eq" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="cmp-sub"></div></div></div><div class="cmp-btns"></div><div class="cmp-extra"><span class="cmp-note" role="note"></span><button type="button" class="cmp-link" data-a="open">Open song page &gt;</button></div>';
document.body.appendChild(el);
P.el = el; P.bd = bd;
var $ = function (s) { return el.querySelector(s); };
var ic = {
min: '<path d="M6 9l6 6 6-6"/>',
up: '<path d="M6 15l6-6 6 6"/>',
exp: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
pip: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="12" width="7" height="5" rx="1"/>',
x: '<path d="M18 6L6 18M6 6l12 12"/>',
pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z" fill="currentColor" stroke="none"/>',
play: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
prev: '<path d="M6 5v14"/><path d="M19 5L9 12l10 7z" fill="currentColor" stroke="none"/>',
next: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z" fill="currentColor" stroke="none"/>'
};
function btn(a, i, label) { return '<button type="button" class="cmp-btn" data-a="' + a + '" aria-label="' + label + '" title="' + label + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic[i] + '</svg></button>'; }
P.btn = btn;
var BOOKS = { orange: ['var(--color_bTGwt_default,#e0862b)', 'var(--color_bTGQm_default,#1A1D2A)', 'Orange Worship Book'], blue: ['var(--color_bTGwu_default,#3a5aa8)', 'var(--color_bTGQj_default,#FAF6EE)', 'Blue Worship Book'], purple: ['var(--color_bTGwv_default,#6b4a8a)', 'var(--color_bTGQj_default,#FAF6EE)', 'Purple Worship Book'], green: ['var(--color_bTGww_default,#4f7a4e)', 'var(--color_bTGQj_default,#FAF6EE)', 'Green Hymn Book'] };
function kindOf(u) {
 if (/youtube\.com|youtu\.be/.test(u)) return ['video', 'yt', 'YouTube'];
 if (/vimeo\.com/.test(u)) return ['video', 'vimeo', 'Vimeo'];
 if (/spotify\.com/.test(u)) return ['audio', 'spotify', 'Spotify'];
 if (/music\.apple\.com/.test(u)) return ['audio', 'apple', 'Apple Music'];
 if (/soundcloud\.com/.test(u)) return ['audio', 'sc', 'SoundCloud'];
 if (/bandcamp\.com/.test(u)) return ['audio', 'bc', 'Bandcamp'];
 if (/drive\.google\.com/.test(u)) return ['audio', 'drive', 'Google Drive'];
 if (/\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(u)) return ['audio', 'file', 'Audio file'];
 return ['video', 'other', 'Player'];
}
P.kindOf = kindOf;
var AH = { spotify: '80px', apple: '150px', sc: '120px', bc: '120px', drive: '104px', file: '54px', other: '96px' };
/* reads a colour token as 6-digit hex (for embeds that need a hex colour, e.g. the Vimeo accent) */
function tokHex(n, f) { try { var v = getComputedStyle(document.body).getPropertyValue(n), m = v.match(/\d+/g); if (!m || m.length < 3) return f; return m.slice(0, 3).map(function (x) { return ('0' + Math.min(255, +x).toString(16)).slice(-2); }).join(''); } catch (e) { return f; } }
function enhance(u, src) {
 try { var x = new URL(u); var s = x.searchParams;
  if (src === 'yt') { s.set('rel', '0'); s.set('playsinline', '1'); s.set('enablejsapi', '1'); s.set('autoplay', '1'); s.set('modestbranding', '1'); s.set('origin', location.origin); }
  if (src === 'vimeo') { s.set('autoplay', '1'); s.set('title', '0'); s.set('byline', '0'); s.set('portrait', '0'); s.set('color', tokHex('--color_bTGQg_default', 'C99A37')); s.set('dnt', '1'); s.set('api', '1'); }
  if (src === 'spotify') { s.set('theme', '0'); }
  return x.toString(); } catch (e) { return u; }
}
function canControl() { return P.src === 'yt' || P.src === 'vimeo' || P.src === 'file'; }
function render() {
 var m = P.mode, k = el.getAttribute('data-kind'), h = '', q = !!(P.qBtns && P.qBtns('qprev'));
 if (m === 'mini') {
  if (q) h += P.qBtns('qprev');
  if (canControl()) h += P.playing ? btn('pp', 'pause', 'Pause') : btn('pp', 'play', 'Play');
  if (q) h += P.qBtns('qnext');
  h += btn('restore', 'up', k === 'video' ? 'Show video' : 'Show player') + btn('close', 'x', 'Close player');
 } else if (m === 'expanded') {
  h += btn('shrink', 'pip', 'Shrink to corner') + btn('min', 'min', 'Minimise player') + btn('close', 'x', 'Close player');
 } else {
  h += btn('min', 'min', 'Minimise player');
  if (k === 'video') h += btn('expand', 'exp', 'Expand player');
  h += btn('close', 'x', 'Close player');
 }
 if (q && m !== 'mini') h = P.qBtns('qprev') + P.qBtns('qnext') + h;
 $('.cmp-btns').innerHTML = h;
 el.setAttribute('data-mode', m); el.setAttribute('data-playing', P.playing ? 'true' : 'false'); el.setAttribute('data-q', q ? 'on' : 'off');
 bd.classList.toggle('on', m === 'expanded');
}
/* used by dock.ts: carry on if paused (sources the page can control) */
P.resume = function () { if (canControl() && !P.playing) { P.playing = true; send('play'); render(); } };
P.rerender = function () { if (!el.hidden) render(); };
function setMode(m) {
 if (m === 'expanded' && el.getAttribute('data-kind') !== 'video') m = 'card';
 P.mode = m; if (m !== 'expanded') { try { sessionStorage.setItem('cmpMode', m); } catch (e) {} }
 render();
}
function post(f, o) { try { f.contentWindow.postMessage(JSON.stringify(o), '*'); } catch (e) {} }
function send(cmd) {
 var f = $('.cmp-media iframe'), a = $('.cmp-media audio');
 if (P.src === 'file' && a) { cmd === 'pause' ? a.pause() : a.play(); return; }
 if (!f || !f.contentWindow) return;
 if (P.src === 'yt') post(f, { event: 'command', func: cmd === 'pause' ? 'pauseVideo' : 'playVideo', args: [] });
 if (P.src === 'vimeo') post(f, { method: cmd });
}
/* finish detection: subscribe to each embed's events; ended() fires at most once per item */
function hello(f, src) {
 if (!f) return;
 if (src === 'yt') post(f, { event: 'listening', id: 'cmp', channel: 'widget' });
 if (src === 'vimeo') { post(f, { method: 'addEventListener', value: 'ended' }); post(f, { method: 'addEventListener', value: 'play' }); post(f, { method: 'addEventListener', value: 'pause' }); }
 if (src === 'sc') post(f, { method: 'addEventListener', value: 'finish' });
}
function ended() { if (!P.url || P.endedUrl === P.url) return; P.endedUrl = P.url; P.playing = false; render(); if (P.onEnded) P.onEnded(); }
function setPlaying(v) { if (P.playing !== v) { P.playing = v; render(); } }
window.addEventListener('message', function (e) {
 var f = $('.cmp-media iframe'); if (!f || e.source !== f.contentWindow) return;
 var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
 if (!d || typeof d !== 'object') return;
 if (P.src === 'yt') {
  var s = null;
  if (d.event === 'onReady') hello(f, 'yt');
  if (d.event === 'onStateChange') s = d.info;
  else if ((d.event === 'infoDelivery' || d.event === 'initialDelivery') && d.info && typeof d.info.playerState === 'number') s = d.info.playerState;
  if (s === 0) ended(); else if (s === 1) setPlaying(true); else if (s === 2) setPlaying(false);
 } else if (P.src === 'vimeo') {
  if (d.event === 'ready') hello(f, 'vimeo');
  else if (d.event === 'ended' || d.event === 'finish') ended();
  else if (d.event === 'play') setPlaying(true);
  else if (d.event === 'pause') setPlaying(false);
 } else if (P.src === 'sc') {
  if (d.method === 'ready') hello(f, 'sc'); else if (d.method === 'finish') ended();
 } else if (P.src === 'spotify') {
  var pl = d.payload || (d.data && d.data.payload);
  if (d.type === 'playback_update' && pl && pl.duration > 0 && pl.isPaused && pl.position >= pl.duration - 1500) ended();
 }
});
el.addEventListener('click', function (e) {
 var t = e.target.closest('[data-a]'); if (!t || t.disabled) return; var a = t.getAttribute('data-a');
 if (a === 'min') setMode('mini');
 else if (a === 'restore' || a === 'shrink') setMode('card');
 else if (a === 'expand') setMode('expanded');
 else if (a === 'pp') { P.playing = !P.playing; send(P.playing ? 'play' : 'pause'); render(); }
 else if (a === 'qprev' || a === 'qnext') { if (P.onQ) P.onQ(a); }
 else if (a === 'open') { if (P.onOpen) P.onOpen(P.cur); if (P.mode === 'expanded') setMode('card'); }
 else if (a === 'close') { P.teardown(); }
});
bd.addEventListener('click', function () { setMode('card'); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && P.mode === 'expanded') setMode('card'); });
P.teardown = function () { P.url = null; P.cur = null; $('.cmp-media').innerHTML = ''; el.hidden = true; bd.classList.remove('on'); if (P.onLoad) P.onLoad(null); };
function ytId(u) { var m = String(u).match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/); return m ? m[1] : ''; }
function vmId(u) { var m = String(u).match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? m[1] : ''; }
P.load = function (D) {
 if (P.onLoad) P.onLoad(D);
 if (!D || !D.url) { P.teardown(); return; }
 P.cur = D;
 var sub = (D.sub || '').replace(/^\s*·\s*/, '').trim();
 var bm = sub.match(/(orange|blue|purple|green)\s*#\s*(\d+)/i);
 var bk = bm ? BOOKS[bm[1].toLowerCase()] : null;
 el.style.setProperty('--bk', bk ? bk[0] : 'var(--color_bTGQd_default,#1F2A54)'); el.style.setProperty('--bki', bk ? bk[1] : 'var(--color_bTGQi_default,#F1E4C4)');
 $('.cmp-tb').textContent = bm ? bm[1] : ''; $('.cmp-tn').textContent = bm ? bm[2] : '♪';
 $('.cmp-book').textContent = bm ? (bk[2] + ' #' + bm[2]) : '';
 $('.cmp-title').textContent = D.title || 'Now playing';
 var kd = kindOf(D.url);
 var nt = $('.cmp-note'); nt.textContent = '';
 if (kd[1] === 'spotify') { var ou = D.url.replace(/open\.spotify\.com\/embed(-podcast)?\//, 'open.spotify.com/').split('?')[0]; var oa = document.createElement('a'); oa.href = ou; oa.target = '_blank'; oa.rel = 'noopener'; oa.textContent = 'Open in Spotify'; nt.appendChild(document.createTextNode('30-second preview only. ')); nt.appendChild(oa); nt.appendChild(document.createTextNode(' to play the full recording.')); }
 else if (kd[1] === 'apple') nt.textContent = '30-second preview unless you’re signed in to Apple Music';
 $('.cmp-sub').textContent = sub + (sub ? ' · ' : '') + kd[2];
 if (D.url !== P.url) {
  var media = $('.cmp-media'), of = $('.cmp-media iframe'), oa2 = $('.cmp-media audio'), reused = false;
  /* same source as the current item: switch inside the existing player so it keeps playing (also while minimised and on phones) */
  if (P.url && kd[1] === P.src) {
   if (kd[1] === 'yt' && of && ytId(D.url)) { post(of, { event: 'command', func: 'loadVideoById', args: [ytId(D.url)] }); reused = true; }
   else if (kd[1] === 'vimeo' && of && vmId(D.url)) { post(of, { method: 'loadVideo', value: +vmId(D.url) }); setTimeout(function () { post(of, { method: 'play' }); }, 600); reused = true; }
   else if (kd[1] === 'file' && oa2) { oa2.src = D.url; try { var pr = oa2.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} reused = true; }
  }
  P.url = D.url; P.src = kd[1]; P.playing = true; P.endedUrl = null;
  el.setAttribute('data-kind', kd[0]); el.setAttribute('data-src', kd[1]);
  if (!reused) {
   el.style.setProperty('--ar', '16 / 9'); el.style.setProperty('--ah', AH[kd[1]] || '96px');
   if (kd[1] === 'file') { media.innerHTML = '<audio controls autoplay preload="auto"></audio>'; media.firstChild.src = D.url; media.firstChild.addEventListener('ended', ended); media.firstChild.addEventListener('play', function () { setPlaying(true); }); media.firstChild.addEventListener('pause', function (e) { if (P.url && !e.target.ended) setPlaying(false); }); }
   else {
    var f = document.createElement('iframe');
    f.src = enhance(D.url, kd[1]); f.title = (D.title || 'Song') + ' – ' + kd[2] + ' player';
    f.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write');
    f.setAttribute('allowfullscreen', ''); f.setAttribute('loading', 'eager');
    f.addEventListener('load', function () { var s = kd[1]; hello(f, s); setTimeout(function () { hello(f, s); }, 1000); setTimeout(function () { hello(f, s); }, 3000); });
    media.innerHTML = ''; media.appendChild(f);
   }
  }
  if (kd[1] === 'vimeo') {
   var id = vmId(D.url);
   if (id) fetch('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent('https://vimeo.com/' + id)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.width && j.height && P.url === D.url) el.style.setProperty('--ar', j.width + ' / ' + j.height); }).catch(function () {});
  }
 }
 if (P.afterLoad) P.afterLoad(D, kd);
 el.hidden = false;
 setMode(P.mode);
};
})(); }
return window.CMPlayer;
}
