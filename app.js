// The console: which screen is showing, how you move around it, and what each press does.
// Keyboard, mouse, touch, a real gamepad and the on-screen controller all go through act().

// If sound.js did not arrive (bad network), the site carries on in silence.
var Sound = window.Sound || { play() {}, wake() {}, sleep() {}, setTheme() {}, setMuted() {}, setMusic() {}, onChange(f) { f({ muted: true }); }, muted: true, music: false, state: 'none' };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, body = document.body;
const start = $('#start'), home = $('#home'), stage = $('#stage'), track = $('#track');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 859px), (max-height: 559px)');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* not remembered */ } } };

const ICONS = {
  ...GLYPHS,
  on: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  off: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
  power: '<path d="M12 3.500v8M7 6.500a7.500 7.500 0 1 0 10 0"/>',
  keys: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.500 10h.01M13 10h.01M16.500 10h.01M8 14h8"/>',
  quick: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  pad: '<path d="M8 7h8a5 5 0 0 1 4.800 3.700l1.100 4.600a2.500 2.500 0 0 1-4.400 2.100L15.500 15h-7l-2 2.400a2.500 2.500 0 0 1-4.400-2.100l1.100-4.600A5 5 0 0 1 8 7ZM8 9.500v3M6.500 11h3M15.500 10h.01M17.500 12h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5.500v-5h-5v5H4z"/>',
  out: '<path d="M9 5H5v14h14v-4M13 4h7v7M20 4l-9.500 9.500"/>',
  dots: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  mail: '<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const logo = (p) => `<img class="logo" src="${p.mark.src}" alt="" style="--m:${p.mark.size}%">`; // sits on a .plate
const plate = (p) => `style="--c1:${p.orb[0]};--c2:${p.orb[1]}"`;
const NEW = '<span class="sr"> (opens in a new tab)</span>';
const ext = (href, cls, inner) => `<a class="${cls}" href="${href}" target="_blank" rel="noopener" data-sfx="launch">${inner}${NEW}</a>`;

// ---------- What is on the row ----------
const TILES = [
  { id: 'home', view: 'explore', name: 'Explore', glyph: 'explore' },
  ...PROJECTS.map((p) => ({ id: p.id, view: 'project', name: p.name, project: p })),
  { id: 'contact', view: 'contact', name: 'Contact', glyph: 'contact' },
];
const indexOf = (id) => TILES.findIndex((t) => t.id === id);
let at = { screen: 'start', id: PROJECTS[0].id, detail: false }; // the one source of truth
let recent = store.get('rk-recent');

// The welcome screen opens on the first project, placed in the middle of the row.
const ORBS = PROJECTS.slice(1); ORBS.splice(ORBS.length >> 1, 0, PROJECTS[0]);
$('#orbs').innerHTML = ORBS.map((p, i) => `<button class="orb" data-orb="${p.id}" style="--i:${i};--c1:${p.orb[0]};--c2:${p.orb[1]}"><i>${logo(p)}</i><span>${p.short}</span></button>`).join('');
track.innerHTML = TILES.map((t) => `<button class="tile ${t.glyph ? 'sys' : 'plate'}" ${t.project ? plate(t.project) : ''} data-tile="${t.id}" aria-label="${t.name}${t.project ? ', ' + t.project.status : ''}">${t.project ? logo(t.project) : ic(t.glyph)}</button>`).join('');
$('#hints').innerHTML = '<span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Move</span><span><kbd>Enter</kbd> Select</span><span><kbd>Esc</kbd> Back</span><span><kbd>O</kbd> Options</span><span><kbd>M</kbd> Mute</span><span><kbd>?</kbd> All keys</span>';
$$('[data-do=rest]').forEach((b) => b.innerHTML = ic('power'));
$$('[data-do=keys].icon').forEach((b) => b.innerHTML = ic('keys'));
$$('[data-do=quick].icon').forEach((b) => b.innerHTML = ic('quick'));
for (const d of ['up', 'down', 'left', 'right']) $(`[data-pad=${d}]`).innerHTML = ic(d);

// ---------- Views ----------
const projectView = (p) => `
  <div class="hero"><h2 class="word">${p.word}</h2><p class="tag">${p.tag}</p>
    <div class="acts">${p.live ? ext(p.live.href, 'btn main', p.live.label + ic('out')) : `<button class="btn main" data-shot="0">${ic('image')}See it in pictures</button>`}
      <button class="btn det" data-do="detail">Details</button>
      <button class="btn dot" data-do="options" aria-label="More options for ${p.short}" title="More options">${ic('dots')}</button></div>
    ${p.liveNote ? `<p class="note">${p.liveNote}</p>` : ''}</div>
  <div class="panels">
    <section class="panel"><h3>${ic('info')}About</h3><p>${p.about}</p><ul>${p.points.map((x) => `<li>${x}</li>`).join('')}</ul></section>
    <section class="panel"><h3>${ic('user')}My part</h3><p>${p.role}</p><ul class="chips" aria-label="Built with">${p.stack.map((x) => `<li>${x}</li>`).join('')}</ul>
      <p class="code">${[p.repo ? ext(p.repo, '', 'Read the code on GitHub') : p.code, p.more && ext(p.more.href, '', p.more.label)].filter(Boolean).join('<br>')}</p></section>
    <section class="panel"><h3>${ic('image')}Pictures</h3><div class="shots">${p.shots.slice(0, 4).map((s, i) => `<button class="shot" data-shot="${i}" aria-label="Picture ${i + 1} of ${p.shots.length}: ${s.cap}"><img src="${s.src}" alt="" loading="lazy" width="${s.w}" height="${s.h}"></button>`).join('')}</div></section>
  </div>`;

const exploreView = () => {
  const r = PROJECTS.find((p) => p.id === recent);
  return `<h2 class="big">Welcome. I build software in Nairobi.</h2><div class="bento">
    <div class="side">
      <div class="panel"><div class="nums"><span><b>${PROJECTS.length}</b>projects</span><span><b>${PROJECTS.filter((p) => p.status === 'Live').length}</b>live</span><span><b>${PROJECTS.filter((p) => p.repo).length}</b>with public code</span></div></div>
      <button class="panel" data-do="about"><b>About me</b><p>Student, founder and developer.</p></button>
      ${r ? `<button class="panel" data-open="${r.id}"><b>Last viewed</b><p>${r.name}</p></button>` : ''}
      <div class="panel"><b id="pad-state">${padName ? 'Controller connected' : 'No controller'}</b><p>${padName ? 'Use the stick or D-pad.' : 'Plug in a gamepad and it just works.'}</p></div>
    </div>
    ${PROJECTS.map((p) => `<button class="card" data-open="${p.id}" style="--tint:${p.tint}"><i class="plate" ${plate(p)}>${logo(p)}</i><span>${p.short}<small>${p.tag}</small></span></button>`).join('')}
  </div>`;
};

const ways = (first) => `<div class="ways">
  ${ext(ME.whatsapp, 'way' + (first ? ' first' : ''), ic('contact') + `<span><b>WhatsApp me</b><small>${ME.phone}</small></span>`)}
  <a class="way" href="mailto:${ME.email}">${ic('mail')}<span><b>Email</b><small>${ME.email}</small></span></a>
  ${ext(ME.linkedin, 'way', ic('user') + '<span><b>LinkedIn</b><small>Rooney Odhiambo</small></span>')}
  ${ext(ME.github, 'way', ic('code') + '<span><b>GitHub</b><small>KabuorJnr</small></span>')}</div>`;

const aboutView = () => `<div class="about"><img src="img/rooney.webp" alt="Rooney Odhiambo" width="320" height="320"><div>
  <h2 class="big">I’m Rooney. I build Kenyan software for Kenyan problems.</h2>
  <p>I’m a fourth-year college student and the founder of Kabuor Technologies in Nairobi. I make tools for running a shop, a restaurant, a school, or the machines on a hospital ward.</p>
  <p>I start with the person holding the phone. That usually means M-Pesa first, plain words in English or Kiswahili, and screens that still work when the network is bad.</p>
  <div class="panels"><section class="panel"><h3>${ic('code')}What I work with</h3><ul class="chips">${['TypeScript', 'React', 'C# and .NET', 'Python', 'PHP and Laravel', 'PostgreSQL', 'Supabase', 'M-Pesa Daraja', 'Microsoft Fabric'].map((x) => `<li>${x}</li>`).join('')}</ul></section>
  <section class="panel"><h3>${ic('info')}Good to know</h3><p>Microsoft Certified: Fabric Data Engineer Associate (DP-700).</p><p class="code">${ext(ME.company, 'kt', '<img src="img/logo-kabuor.svg" alt="Kabuor Technologies" width="708" height="170">')}</p></section></div>
  <h3>Get in touch</h3>${ways(true)}</div></div>`;

const contactView = () => `<div class="contact"><h2 class="big">Have something in mind? Say hello.</h2><p>Work, a project, or a question about anything you saw here. WhatsApp is the quickest way to reach me.</p>${ways(true)}</div>`;

// ---------- Backdrop art ----------
let artTimer;
function art(p) {
  clearTimeout(artTimer);
  artTimer = setTimeout(() => {
    const box = $('#art'); $$('.scene', box).forEach((s) => { s.classList.add('bye'); setTimeout(() => s.remove(), 520); });
    body.classList.toggle('has-art', !!p); lights();
    if (!p) return;
    const a = p.art, el = document.createElement('div'), img = (src, cls = '') => `<img src="${src}" class="${cls}" alt="">`;
    el.className = 'scene ' + { full: 'full', screens: 'screens', phones: 'phones', }[a.kind]; el.style.setProperty('--tint', p.tint);
    el.innerHTML = a.kind === 'full' ? img(a.src) : a.kind === 'screens' ? img(a.desk, 'd') + (a.phone ? img(a.phone, 'p') : '')
      : a.phones.map((s, i) => img(s, `p ${a.phones.length === 1 ? 'solo' : 'p' + i}`)).join('');
    const show = () => box.append(el); // wait for the picture, so it never pops in half-drawn; give up waiting after a moment
    Promise.race([Promise.all($$('img', el).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 900))]).then(() => { if (current()?.project === p && at.screen === 'home') show(); });
  }, 110);
}

// ---------- Moving between screens ----------
const current = () => TILES[indexOf(at.id)];
const hashFor = (s) => s.screen === 'start' ? '#/' : s.screen === 'about' ? '#/about' : `#/${s.id}${s.detail ? '/details' : ''}`;
function parse() {
  const [id, more] = location.hash.replace(/^#\/?/, '').split('/');
  if (id === 'about') return { screen: 'about', id: at.id, detail: false };
  if (indexOf(id) >= 0) return { screen: 'home', id, detail: more === 'details' };
  return { screen: 'start', id: PROJECTS.some((p) => p.id === at.id) ? at.id : PROJECTS[0].id, detail: false };
}
let drawn = '';
function go(next, { push = false, focus = true } = {}) {
  at = { ...at, detail: false, ...next };
  if (at.screen === 'home' && current().view !== 'project') at.detail = false;
  const h = hashFor(at);
  if (location.hash !== h) push ? history.pushState({ in: true }, '', h) : history.replaceState(history.state, '', h);
  draw(); if (focus) land();
}
function draw() {
  const t = current(), onStart = at.screen === 'start', about = at.screen === 'about', p = t.project;
  start.hidden = !onStart; home.hidden = onStart; body.classList.toggle('on-start', onStart);
  Sound.setTheme(onStart ? 'start' : 'home');
  document.title = (about ? 'About · ' : !onStart && t.id !== 'home' ? t.name + ' · ' : '') + 'Rooney Odhiambo · Projects';
  if (onStart) {
    $$('.orb').forEach((o) => { const on = o.dataset.orb === at.id; o.classList.toggle('on', on); o.tabIndex = on ? 0 : -1; on ? o.setAttribute('aria-current', 'true') : o.removeAttribute('aria-current'); });
    $('#start-line').textContent = p.tag; drawn = ''; art(null); return;
  }
  const view = about ? 'about' : t.view, key = about ? 'about' : t.id;
  home.dataset.view = view; body.classList.toggle('detail', at.detail);
  $$('.tabs button').forEach((b) => (b.dataset.do === 'about') === about ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const i = indexOf(at.id);
  $$('.tile').forEach((el, k) => { el.classList.toggle('on', k === i); el.tabIndex = k === i ? 0 : -1; k === i ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'); });
  track.style.transform = `translateX(calc(${-i} * (var(--s) + var(--gap))))`;
  if (drawn === key) return;
  drawn = key;
  $('#tile-name').innerHTML = `<span class="nm">${t.name}</span>${p ? ` <span class="pill">${p.status}</span>` : ''}`;
  $('#mini').innerHTML = p ? `<i class="plate" ${plate(p)}>${logo(p)}</i>${p.name}` : '';
  const html = view === 'project' ? projectView(p) : view === 'explore' ? exploreView() : view === 'about' ? aboutView() : contactView();
  stage.innerHTML = html.replaceAll('M-Pesa', 'M-\u2060Pesa'); // a hyphen that never breaks across lines
  stage.classList.remove('fresh'); void stage.offsetWidth; stage.classList.add('fresh'); stage.scrollTop = 0;
  if (p) { recent = p.id; store.set('rk-recent', p.id); }
  art(view === 'project' ? p : null);
}
/** Put the focus where the hand expects it after a screen change. */
function land() {
  if (topDialog()) return;
  const el = at.screen === 'start' ? $('.orb.on') : at.screen === 'about' ? $('.tabs [data-do=about]') : at.detail ? $('.acts .main') : $('.tile.on');
  el?.focus({ preventScroll: true });
}
addEventListener('popstate', () => { at = { ...at, ...parse() }; closeAll(); draw(); land(); });

function back() {
  const d = topDialog();
  if (d) return close(d);
  if (at.screen === 'start') return Sound.play('bump');
  Sound.play('back');
  if (at.screen === 'home' && !at.detail && stage.contains(document.activeElement)) { stage.scrollTop = 0; return land(); }
  if (history.state?.in) return history.back();
  go(at.detail || at.screen === 'about' ? { screen: 'home' } : { screen: 'start', id: PROJECTS.some((p) => p.id === at.id) ? at.id : PROJECTS[0].id });
}
function enter(id) { Sound.play('enter'); go({ screen: 'home', id }, { push: true }); }
function openTile(id) { // pressing the tile that is already selected
  if (indexOf(id) < 0) return;
  Sound.play('select');
  if (current().project && !compact.matches) return go({ screen: 'home', id, detail: true }, { push: true });
  const first = focusables(stage)[0]; first?.focus();
}
function shift(n) {
  const list = at.screen === 'start' ? ORBS : TILES, i = list.findIndex((t) => t.id === at.id), k = Math.max(0, Math.min(list.length - 1, i + n));
  if (k === i) return Sound.play('bump');
  Sound.play('move'); go({ id: list[k].id });
}

// ---------- Overlays ----------
const topDialog = () => $$('dialog[open]').pop();
let shot = 0;
function open(id, html) { const d = $('#' + id); if (html) d.innerHTML = html; if (!d.open) { d.showModal(); Sound.play(id === 'viewer' ? 'select' : 'menu'); } return d; }
function close(d, quiet) { if (!quiet) Sound.play('menuClose'); d.close(); if (d.id === 'rest' && !Sound.muted) Sound.wake(); }
const closeAll = () => $$('dialog[open]').forEach((d) => d.close());

function viewer(i) {
  const s = current().project.shots, n = s.length; shot = (i + n) % n; const x = s[shot];
  const d = open('viewer', `<div class="view"><header><p>${current().name} · ${shot + 1} of ${n}</p><button class="round" data-do="close" aria-label="Close pictures" title="Close">${ic('close')}</button></header>
    <figure><img src="${x.src}" alt="${x.cap}" width="${x.w}" height="${x.h}"></figure>
    <footer><button class="round" data-step="-1" aria-label="Previous picture" title="Previous">${ic('left')}</button><p role="status">${x.cap}</p><button class="round" data-step="1" aria-label="Next picture" title="Next">${ic('right')}</button></footer></div>`);
  $('[data-step="1"]', d).focus();
}
function options() {
  const p = current()?.project; if (!p || at.screen !== 'home') return Sound.play('bump');
  open('options', `<h2>${p.name}</h2>${p.live ? ext(p.live.href, 'item', p.live.label) : ''}${p.more ? ext(p.more.href, 'item', p.more.label) : ''}${p.repo ? ext(p.repo, 'item', 'Read the code on GitHub') : ''}
    <button class="item" data-shot="0">See pictures</button><button class="item" data-do="copy">Copy link to this project</button><button class="item" data-do="close">Close</button>`);
}
function quick() {
  const r = PROJECTS.find((p) => p.id === recent) || PROJECTS[0], q = (d, i, l, x = '') => `<button class="qb" data-do="${d}" ${x}><i>${ic(i)}</i>${l}</button>`;
  open('quick', `<div class="deck"><button data-do="music" aria-pressed="${Sound.music}">${ic('music')}<small>Background music</small><b>${Sound.muted ? 'Sound is off' : Sound.music ? 'Playing' : 'Paused'}</b></button>
    <button data-open="${r.id}"><i class="plate" ${plate(r)}>${logo(r)}</i><small>Last viewed</small><b>${r.name}</b></button>
    <button data-open="contact">${ic('contact')}<small>Get in touch</small><b>WhatsApp, email, LinkedIn</b></button></div>
    <div class="bar">${q('to-start', 'home', 'Welcome')}${q('projects', 'explore', 'Explore')}${q('about', 'user', 'About')}${q('mute', Sound.muted ? 'off' : 'on', Sound.muted ? 'Sound off' : 'Sound on')}${q('pad', 'pad', 'Controller')}${q('keys', 'keys', 'Keys')}${q('rest', 'power', 'Power')}</div>`);
}
const KEYS = [['← ↑ ↓ →', 'Move'], ['Enter', 'Select or open'], ['Esc', 'Back'], ['O', 'Options for this project'], ['Home', 'Quick menu'], ['M', 'Sound on or off'], ['Q E', 'Projects or About'], ['?', 'This guide'], ['Wheel', 'Scroll through projects']];
const keys = () => open('keys', `<h2 id="keys-title">Controls</h2><dl>${KEYS.map(([k, t]) => `<div><dt>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</dt><dd>${t}</dd></div>`).join('')}</dl>
  <p class="note">On a phone, tap or swipe the row. With a gamepad, use the stick or D-pad, the bottom button to open and the right button to go back.</p><button class="btn main" data-do="close">Got it</button>`);
let toastTimer;
function toast(t) { const el = $('#toast'), host = topDialog() || body; host.append(el); el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2200); }

function pad(on, save = true) {
  $('#pad').hidden = !on; body.classList.toggle('pad-on', on); root.style.setProperty('--pad-h', on ? '190px' : '0px');
  const b = $('#pad-toggle'); b.setAttribute('aria-expanded', on); b.innerHTML = ic('pad'); b.title = on ? 'Hide the controller' : 'Show the controller'; b.setAttribute('aria-label', b.title);
  if (save) store.set('rk-pad', on ? '1' : '0');
}

let aboutFrom = ''; // where About was opened from, so Projects can go straight back there
const DO = {
  mute() { const m = !Sound.muted; Sound.setMuted(m); if (!m) Sound.play('select'); toast(m ? 'Sound off' : 'Sound on'); if ($('#quick').open) { quick(); $('#quick [data-do=mute]').focus(); } },
  music() { if (Sound.muted) { Sound.setMuted(false); Sound.setMusic(true); } else Sound.setMusic(!Sound.music); quick(); $('#quick [data-do=music]').focus(); },
  projects() { closeAll(); Sound.play('select'); if (at.screen === 'about' && aboutFrom === 'home' && history.state?.in) return history.back(); go({ screen: 'home', id: at.screen === 'about' ? at.id : 'home' }, { push: at.screen !== 'home' }); },
  about() { closeAll(); if (at.screen === 'about') return; Sound.play('select'); aboutFrom = at.screen; go({ screen: 'about' }, { push: true }); },
  'to-start'() { closeAll(); Sound.play('back'); go({ screen: 'start', id: current().project ? at.id : PROJECTS[0].id }, { push: true }); },
  detail() { openTile(at.id); }, options, quick, keys,
  close() { close(topDialog()); }, wake() { close($('#rest')); },
  rest() { closeAll(); open('rest'); setTimeout(() => $('#rest').open && Sound.sleep(), 600); },
  pad() { const on = $('#pad').hidden; if (topDialog()) close(topDialog(), true); pad(on); Sound.play(on ? 'menu' : 'menuClose'); },
  async copy() { const u = location.href; try { await navigator.clipboard.writeText(u); toast('Link copied'); } catch { toast('Could not copy. The link is in the address bar.'); } },
};
Sound.onChange(({ muted }) => $$('.round[data-do=mute], .icon[data-do=mute]').forEach((b) => { b.innerHTML = ic(muted ? 'off' : 'on'); b.title = muted ? 'Turn sound on' : 'Turn sound off'; b.setAttribute('aria-label', b.title); }));

// ---------- Moving the focus with arrows ----------
const focusables = (r) => $$('a[href], button', r).filter((e) => e.offsetParent !== null && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden');
function nearest(dir, from, list) {
  const a = from.getBoundingClientRect(), h = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1;
  let best, score = Infinity;
  for (const e of list) {
    if (e === from) continue;
    const b = e.getBoundingClientRect();
    const ahead = h ? (sign > 0 ? b.left - a.right : a.left - b.right) : (sign > 0 ? b.top - a.bottom : a.top - b.bottom);
    if (ahead < -4) continue;
    const off = h ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
    if (h && off > 0) continue; // sideways never jumps to another line
    const centre = h ? Math.abs((b.top + b.bottom) - (a.top + a.bottom)) / 2 : Math.abs((b.left + b.right) - (a.left + a.right)) / 2;
    const s = ahead + off * 2 + centre * 0.2; if (s < score) { score = s; best = e; }
  }
  return best;
}
function move(dir) {
  const d = topDialog(), f = document.activeElement, sideways = dir === 'left' || dir === 'right', n = dir === 'left' || dir === 'up' ? -1 : 1;
  if (d?.id === 'viewer' && sideways) { Sound.play('move'); return viewer(shot + n); }
  if (d?.id === 'rest') return close(d);
  const inside = d || (at.screen === 'start' ? start : home);
  if (!inside.contains(f)) { if (d) return focusables(d)[0]?.focus(); land(); if (!inside.contains(document.activeElement)) return; return move(dir); }
  if (!d && sideways && (f.matches('.orb') || f.matches('.tile'))) return shift(n);
  let list = focusables(inside);
  if (!d && f.matches('.tile')) {
    if (dir === 'up') list = [$('.tabs [aria-current]')];
    else { if (current().project && !compact.matches) { Sound.play('move'); return go({ screen: 'home', detail: true }, { push: true }); } const x = focusables(stage)[0]; Sound.play('move'); return x?.focus(); }
  } else if (!d && f.matches('.orb')) list = dir === 'down' ? $$('.start-foot button') : [];
  else if (!d && !sideways && at.screen === 'start') list = dir === 'up' ? [$('.orb.on')] : [];
  else if (!d && dir === 'down' && f.closest('.top')) list = at.screen === 'about' ? focusables(stage) : [$('.tile.on')];
  else if (!d && stage.contains(f)) list = focusables(stage);
  else if (!d && sideways && f.closest('.top')) list = focusables($('.top'));
  const next = list.length === 1 ? list[0] : nearest(dir, f, list);
  if (next) { Sound.play('move'); next.focus(); next.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); return; }
  if (!d && dir === 'up' && stage.contains(f)) { // off the top of a project: return to the row
    Sound.play('move');
    if (at.detail) return history.state?.in ? history.back() : go({ screen: 'home' });
    stage.scrollTop = 0; return at.screen === 'about' ? $('.tabs [aria-current]').focus() : land();
  }
  if (!d && dir === 'down' && stage.contains(f) && stage.scrollTop + stage.clientHeight < stage.scrollHeight - 4) return stage.scrollBy({ top: 160, behavior: calm.matches ? 'auto' : 'smooth' });
  Sound.play('bump');
}
function act(a) {
  Sound.wake();
  if ($('#rest').open) return close($('#rest'));
  if (['left', 'right', 'up', 'down'].includes(a)) return move(a);
  if (a === 'open') { const f = document.activeElement; if (f && f !== body && f.matches('a, button')) return f.click(); return land(); }
  if (a === 'back') return back();
  if (a === 'options') return $('#options').open ? close($('#options')) : topDialog() ? undefined : options();
  if (a === 'quick') return $('#quick').open ? close($('#quick')) : (closeAll(), quick());
  if (a === 'hide') return DO.pad();
}

// ---------- Input: keyboard ----------
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('#rest').open) { if (e.key !== 'Tab') { e.preventDefault(); Sound.wake(); close($('#rest')); } return; }
  const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Escape: 'back', Home: 'quick', F1: 'quick', o: 'options', O: 'options' }[e.key];
  if (map) { e.preventDefault(); return act(map); }
  if (e.repeat) return;
  if (e.key === 'm' || e.key === 'M') return DO.mute();
  if (e.key === '?') return $('#keys').open ? close($('#keys')) : (closeAll(), keys());
  if ((e.key === 'q' || e.key === 'Q' || e.key === 'e' || e.key === 'E') && at.screen !== 'start' && !topDialog()) return e.key.toLowerCase() === 'q' ? at.screen === 'about' && DO.projects() : DO.about();
  if (e.key === 'Enter' || e.key === ' ') { Sound.wake(); if (document.activeElement === body) { e.preventDefault(); land(); } }
});
$$('dialog').forEach((d) => { d.addEventListener('cancel', (e) => { e.preventDefault(); close(d); }); d.addEventListener('click', (e) => { if (e.target === d) close(d); }); });

// ---------- Input: mouse and touch ----------
let wasOn = null;
addEventListener('pointerdown', (e) => { wasOn = e.target.closest?.('.tile.on, .orb.on') || null; Sound.wake(); }, true);
addEventListener('click', (e) => {
  const b = e.target.closest('a, button'); if (!b) return;
  const pressed = e.detail === 0 || wasOn === b, D = b.dataset; // a key press, or a click on the one already chosen
  if (D.orb) { if (at.id === D.orb && pressed) return enter(D.orb); Sound.play('move'); return go({ screen: 'start', id: D.orb }); }
  if (D.tile) { if (at.id === D.tile && pressed) return openTile(D.tile); Sound.play('move'); return go({ screen: 'home', id: D.tile }); }
  if (D.shot) { if ($('#options').open) $('#options').close(); return viewer(+D.shot); }
  if (D.step) { Sound.play('move'); viewer(shot + +D.step); return $(`#viewer [data-step="${D.step}"]`).focus(); }
  if (D.open) { closeAll(); Sound.play('select'); return go({ screen: 'home', id: D.open }, { push: at.screen !== 'home' || at.id === 'home' }); }
  if (D.do) return DO[D.do]();
  if (D.sfx) Sound.play(D.sfx); else Sound.play('select');
});
$('#pad').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-pad]'); e.preventDefault(); if (!b) return; // keep the focus where it was
  b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 130); if (!calm.matches) navigator.vibrate?.(8);
  if (b.dataset.pad !== 'open') return act(b.dataset.pad); // opening waits for the finger to lift, so new tabs are allowed
});
$('#pad').addEventListener('mousedown', (e) => e.preventDefault());
$('#pad').addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-pad=open]')) act('open'); });
let wheelAt = 0;
addEventListener('wheel', (e) => {
  if (topDialog() || at.detail || compact.matches || at.screen === 'about' || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return;
  if (at.screen === 'home' && current().view !== 'project' && !e.target.closest('.row')) return; // these views scroll
  if (e.timeStamp - wheelAt < 190) return; wheelAt = e.timeStamp;
  shift((e.deltaY || e.deltaX) > 0 ? 1 : -1);
}, { passive: true });
let sx, sy, zone;
addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; zone = e.touches.length > 1 ? null : e.target.closest('#viewer, .row, .stage, #start'); }, { passive: true });
addEventListener('touchend', (e) => {
  if (!zone) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
  const n = dx < 0 ? 1 : -1;
  if (zone.id === 'viewer') { Sound.play('move'); return viewer(shot + n); }
  if (topDialog() || at.screen === 'about') return;
  shift(zone.matches('.row') ? n * Math.max(1, Math.round(Math.abs(dx) / 75)) : n);
}, { passive: true });

// ---------- Input: a real gamepad ----------
let padName = '', held = {}, polling = false;
function poll() {
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) { polling = false; return; }
  const b = (i) => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, now = performance.now();
  const want = { up: b(12) || y < -0.6, down: b(13) || y > 0.6, left: b(14) || x < -0.6, right: b(15) || x > 0.6, open: b(0), back: b(1), options: b(3) || b(9), quick: b(16) || b(8) };
  for (const k in want) {
    if (!want[k]) { held[k] = 0; continue; }
    const arrow = 'up down left right'.includes(k);
    if (!held[k]) { held[k] = now + 380; act(k); } else if (arrow && now > held[k]) { held[k] = now + 130; act(k); }
  }
  requestAnimationFrame(poll);
}
addEventListener('gamepadconnected', (e) => { padName = e.gamepad.id; toast('Controller connected'); refreshPad(); if (!polling) { polling = true; poll(); } });
addEventListener('gamepaddisconnected', () => { padName = ''; toast('Controller disconnected'); refreshPad(); });
function refreshPad() { const b = $('#pad-state'); if (b) { b.textContent = padName ? 'Controller connected' : 'No controller'; b.nextElementSibling.textContent = padName ? 'Use the stick or D-pad.' : 'Plug in a gamepad and it just works.'; } }

// ---------- Clock and floating lights ----------
const tick = () => $$('[data-clock]').forEach((c) => c.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
tick(); setInterval(tick, 10000);

const cv = $('#bg'), cx = cv.getContext('2d'); let W, H, dots = [], raf, last = 0;
const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
{ const s = sprite.getContext('2d'), g = s.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,226,180,1)'); g.addColorStop(0.55, 'rgba(240,176,112,.75)'); g.addColorStop(1, 'rgba(220,130,80,0)'); s.fillStyle = g; s.fillRect(0, 0, 64, 64); }
function size() {
  const r = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
  const n = Math.min(54, Math.round(W * H / 17000)) + 10;
  dots = Array.from({ length: n }, () => { const z = Math.random() ** 3; return { x: Math.random() * W, y: H * (0.5 + Math.random() * 0.5), r: 1 + z * 13, a: 0.25 + Math.random() * 0.6, vx: (Math.random() - 0.4) * (0.05 + z * 0.12), vy: -(0.03 + Math.random() * 0.1), p: Math.random() * 6.28 }; });
  paint(0);
}
function paint(t) {
  const cool = at.screen !== 'start', g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, cool ? '#1c2348' : '#33302f'); g.addColorStop(0.45, cool ? '#121735' : '#1b1c25'); g.addColorStop(1, cool ? '#0c0e20' : '#0d1020'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  const s = Math.sin(t / 5200) * 0.08, beam = cx.createRadialGradient(W * (0.06 + s * 0.3), -H * 0.1, 0, W * 0.06, -H * 0.1, H * 0.95); beam.addColorStop(0, cool ? 'rgba(120,142,235,.3)' : `rgba(238,196,170,${0.5 + s})`); beam.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = beam; cx.fillRect(0, 0, W, H);
  for (const d of dots) {
    d.x += d.vx; d.y += d.vy; if (d.y < H * 0.42) d.y = H + 12; if (d.x < -20) d.x = W + 12; if (d.x > W + 20) d.x = -12;
    cx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(t / 1400 + d.p)) * Math.min(1, (d.y - H * 0.42) / (H * 0.12)) * (cool ? 0.6 : 1); cx.drawImage(sprite, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
  }
  cx.globalAlpha = 1;
}
/** The lights only animate when they can be seen, to save battery. 30 frames a second is plenty. */
function lights() {
  cancelAnimationFrame(raf); paint(performance.now());
  if (calm.matches || document.hidden || body.classList.contains('has-art')) return;
  const loop = (t) => { if (t - last > 32) { last = t; paint(t); } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
}
let sizeTimer; addEventListener('resize', () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { size(); lights(); if (at.detail && compact.matches) go({ screen: 'home' }, { focus: false }); }, 120); });
document.addEventListener('visibilitychange', lights); calm.addEventListener('change', lights);

// ---------- Go ----------
at = { ...at, ...parse() }; size(); draw(); lights(); land();
const saved = store.get('rk-pad'); // tall phones start with the controller out, like the real thing; the choice is remembered
pad(saved === null ? innerWidth < 600 && innerHeight >= 740 && matchMedia('(pointer: coarse)').matches : saved === '1', false);
