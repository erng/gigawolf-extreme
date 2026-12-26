// The moderator app's screens. State lives in one kit (game.js), saved after every tap, so a locked phone or
// a reload loses nothing. Secrets are on screen most of the time: Hide covers them, and a reload starts covered.
import { h as el, ROLE_LABEL, ROLE_BLURB } from '../../js/ui/dom.js';
import { roleSprite } from '../../js/ui/pixel.js';
import { getLang, setLang, tr } from '../../js/i18n.js';
import { storage } from '../../js/util/storage.js';
import { keepAwake } from '../../js/util/wakelock.js';
import { APP_VERSION } from '../../js/config.js';
import { COUNT_KEYS, COUNT_ROLES } from '../../js/game/setup.js';
import { ROLES } from '../../js/game/roles.js';
import * as G from './game.js';
import { m, line } from './strings.js';
import { TALES, tale, publicTale } from './story.js';

const h = (tag, attrs, ...kids) => el(tag, attrs, kids.flat(Infinity)); // screens nest lists of parts
const KEY = 'gigawolf.moderator';
const { PHASE } = G;
let kit = storage.get(KEY);
if (kit?.v !== 3) kit = G.newKit();
// Only for this screen, never saved.
const ui = { tab: 'now', covered: kit.screen === 'play', holding: false, peeked: false, sheet: null, target: null, quitAsk: false, copied: false, open: {} };

const app = document.getElementById('app');
const over = document.getElementById('over');
const toast = document.getElementById('toast');
let toastTimer;

// ---------- change and redraw ----------
function set(next, { top = false } = {}) {
  const { error, ...clean } = next;
  if (error) say(tr(error)); else kit = clean;
  ui.quitAsk = false; ui.copied = false;
  storage.set(KEY, kit);
  draw();
  if (top && !error) scrollTo(0, 0);
}
const move = (next) => { ui.target = null; ui.open = {}; set(next, { top: true }); };
function say(text) {
  toast.textContent = text; toast.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}

function draw() {
  const focused = document.activeElement?.id;
  const screens = { setup: setupScreen, deal: dealScreen, play: playScreen };
  app.className = kit.screen === 'play' ? '' : 'plain';
  app.replaceChildren(screens[kit.screen]());
  over.replaceChildren(...[ui.sheet && kit.screen === 'play' && sheet(ui.sheet), ui.covered && kit.screen === 'play' && cover()].filter(Boolean));
  app.inert = !!over.firstChild;
  document.documentElement.classList.toggle('sheet-open', !!over.firstChild);
  document.title = m('title');
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  if (kit.screen !== 'setup') keepAwake();
  playMusic();
}

// ---------- small parts ----------
const btn = (label, onClick, cls = '', attrs = {}) => h('button', { type: 'button', class: `btn ${cls}`, onClick, ...attrs }, label);
// Texts are strings, or [text, class] for one that needs its own look. Jokes can be asked for again.
const aloud = (texts, { closing = false, jokes = false, cls = '' } = {}) => h('section', { class: `aloud${closing ? ' closing' : ''} ${cls}`, 'aria-label': m('aloud') },
  h('div', { class: 'label' }, h('span', null, m('aloud')), jokes && kit.funny && h('button', { type: 'button', class: 'again', id: 'again', onClick: () => set({ ...kit, retell: kit.retell + 1 }) }, m('tale.again'))),
  texts.filter(Boolean).map((x) => (Array.isArray(x) ? h('p', { class: x[1] }, x[0]) : h('p', null, x))));
const quiet = (...kids) => h('section', { class: 'quiet' }, h('span', { class: 'label' }, m('quiet')), kids);
const nameOf = (id) => G.byId(kit, id).name;
const names = (ids) => ids.map(nameOf).join(', ');
const roleIcon = (p) => roleSprite(p.role, { scale: 2 });

// Role art only shows while the players' eyes are shut. The day screens can be seen over a shoulder.
function grid(ids, chosen, onPick) {
  const night = kit.game.phase === PHASE.NIGHT;
  return h('div', { class: 'grid' }, kit.game.players.filter((p) => ids.includes(p.id)).map((p) => h('button', { type: 'button', class: 'pickbtn', id: `pick-${p.id}`,
    'aria-pressed': String(chosen.includes(p.id)), onClick: () => onPick(p.id) }, night && G.knownRole(kit, p.id) && roleIcon(p), h('span', null, p.name))));
}
// above: what has to stay in view next to the button, such as the closing line, however long the list is.
const dock = (acts, { tabs = true, above = null } = {}) => h('div', { class: 'dock' }, h('div', null, above, acts?.length ? h('div', { class: 'acts' }, acts) : null, tabs && tabBar()));

function tabBar() {
  return h('div', { class: 'tabs', role: 'tablist' }, ['now', 'players', 'log'].map((k) => h('button', { type: 'button', role: 'tab', id: `tab-${k}`,
    'aria-selected': String(ui.tab === k), onClick: () => { ui.tab = k; draw(); scrollTo(0, 0); } }, m(`tab.${k}`))));
}
// Anything that names roles stays folded in the day.
function secret(id, title, items) {
  if (!items.length) return null;
  const list = h('ul', null, items.map((x) => h('li', null, x)));
  if (kit.game.phase === PHASE.NIGHT || ui.tab === 'players') return h('section', { class: 'quiet' }, h('span', { class: 'label' }, title), list);
  return h('details', { class: 'quiet', open: ui.open[id] || null, onToggle: (e) => { ui.open[id] = e.currentTarget.open; } }, h('summary', { id }, title), list);
}
const mind = () => { const list = G.reminders(kit); return secret('mind', `${m('mind')} (${list.length})`, list.map((r) => m(r.key, r.vars))); };

// ---------- who did what ----------
const listed = (ids) => ids.map(nameOf).reduce((a, b, i, all) => (i === 0 ? b : i === all.length - 1 ? m('and', { a, b }) : `${a}, ${b}`), '');
// The role someone acted as, from the deed itself, because an Apprentice may be the Seer by now.
const ACTED = { protect: 'bodyguard', guardSaved: 'bodyguard', check: 'seer', attack: 'werewolf', sick: 'werewolf', heal: 'witch', poison: 'witch', pass: 'witch', shot: 'hunter', bow: 'hunter' };
const actedAs = (key) => ACTED[Object.keys(ACTED).find((k) => key.startsWith(k))] ?? null;
function fact(d) {
  const role = actedAs(d.key);
  const label = role === 'werewolf' ? m('dawn.wolves') : role && ROLE_LABEL[role];
  return m(`did.${d.key}`, { a: d.by.length ? `${listed(d.by)} (${label})` : '', b: d.to ? nameOf(d.to) : '' });
}

// The public news, each new line with its joke first and the plain words after it in bold. Lines that were
// already read out are dimmed.
const COUNTED = { night: 'died', vote: 'voted', tie: 'spared', shot: 'shot' };
function news() {
  const seen = {};
  return kit.game.lines.flatMap((text, i) => {
    if (i < kit.said) return [[line(text), 'said']];
    const kind = Object.keys(COUNTED).find((k) => new RegExp({ night: ' was killed in the night', vote: ' was eliminated by vote', tie: '^Nobody was eliminated', shot: ' shot ' }[k]).test(text));
    seen[kind] = (seen[kind] ?? -1) + 1;
    const n = kind ? kit.deeds.filter((d) => d.key === COUNTED[kind]).length + seen[kind] : kit.game.round;
    const joke = kit.funny && publicTale(text, { seed: kit.seed, n: n + kit.retell });
    return joke ? [joke, [line(text), 'fact']] : [line(text)];
  });
}
const joke = (kind, n) => kit.funny && tale(kind, {}, { seed: kit.seed, n: n + kit.retell });

// The end of the game: the whole story with nothing held back, by night and day.
function trueStory() {
  const out = new Map(); const seen = {};
  for (const d of kit.deeds) {
    if (/None$|^pass$/.test(d.key) && !TALES.en[d.key]) continue; // nothing happened
    const title = m(`players.${d.kind}`, { n: d.round });
    if (!out.has(title)) out.set(title, []);
    seen[d.key] = (seen[d.key] ?? -1) + 1;
    const text = kit.funny && TALES.en[d.key] ? tale(d.key, { a: listed(d.by), b: d.to ? nameOf(d.to) : '' }, { seed: kit.seed, n: seen[d.key] + kit.retell }) : fact(d);
    out.get(title).push([text, actedAs(d.key), fact(d)]);
  }
  return [...out];
}

// ---------- setup ----------
function setupScreen() {
  const n = kit.names.length; const c = G.countsOf(kit); const v = G.checkSetup(kit);
  const add = (e) => {
    e.preventDefault();
    const input = document.getElementById('newname');
    const text = input.value;
    if (text.trim()) set(G.addNames(kit, text));
    document.getElementById('newname').focus();
  };
  const go = (fn) => { ui.tab = 'now'; ui.peeked = false; ui.target = null; set(fn(kit), { top: true }); };
  return h('main', { class: 'screen' },
    h('header', { class: 'head' }, h('div', null, h('h1', null, m('title')), h('p', { class: 'sub' }, m('sub'))),
      h('button', { type: 'button', class: 'chip', id: 'lang', style: 'position:static', onClick: () => { setLang(getLang() === 'th' ? 'en' : 'th'); draw(); } }, getLang() === 'th' ? 'EN' : 'ไทย')),
    h('h2', null, m('setup.players', { n })),
    h('form', { class: 'addrow', onSubmit: add },
      h('input', { type: 'text', id: 'newname', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', placeholder: m('setup.name'), 'aria-label': m('setup.name') }),
      h('button', { class: 'btn', type: 'submit' }, m('setup.add'))),
    n === 0 ? h('p', { class: 'sub', style: 'text-align:left' }, m('setup.hint'))
      : h('ul', { class: 'names' }, kit.names.map((name, i) => h('li', null, h('button', { type: 'button', 'aria-label': m('setup.remove', { name }), onClick: () => set(G.removeName(kit, i)) }, name)))),
    n >= 5 && [
      h('h2', null, m('setup.roles', { n })),
      h('div', { class: 'card' }, COUNT_KEYS.map((k) => countRow(k, c[k])),
        kit.counts && h('button', { type: 'button', class: 'linkbtn', onClick: () => set({ ...kit, counts: null }) }, m('setup.auto'))),
      h('label', { class: 'row toggle' }, h('span', null, m('setup.reveal')),
        h('input', { type: 'checkbox', role: 'switch', id: 'reveal', checked: kit.reveal || null, onChange: (e) => set({ ...kit, reveal: e.target.checked }) })),
      h('label', { class: 'row toggle' }, h('span', null, m('setup.funny')),
        h('input', { type: 'checkbox', role: 'switch', id: 'funny', checked: kit.funny || null, onChange: (e) => set({ ...kit, funny: e.target.checked }) })),
    ],
    !v.ok && n > 0 && h('p', { class: 'errors', role: 'alert' }, v.errors.filter((_, i) => n >= 5 || i === v.errors.findIndex((x) => x.startsWith('Need at least'))).map(tr).join(' ')),
    n >= 5 && [['cards', G.startCards, 'primary'], ['deal', G.startDeal, '']].map(([k, fn, cls]) => h('button', { type: 'button', class: `btn choice ${cls}`, id: `go-${k}`, disabled: !v.ok, onClick: () => go(fn) },
      h('span', null, m(`setup.${k}`)), h('small', null, m(`setup.${k}Hint`)))),
    h('p', { class: 'ver' }, `v${APP_VERSION}`));
}
function countRow(key, value) {
  const role = ROLE_LABEL[COUNT_ROLES[key]];
  const left = h('span', { class: 'rolelabel' }, roleSprite(COUNT_ROLES[key], { scale: 2 }), role);
  if (key === 'villagers') return h('div', { class: 'row' }, left, h('span', { class: 'sub small' }, m('setup.villagers')), h('span', { class: 'num' }, value));
  return h('div', { class: 'row' }, left, h('div', { class: 'stepper' },
    btn('−', () => set(G.setCount(kit, key, value - 1)), 'small', { id: `less-${key}`, 'aria-label': m('setup.fewer', { role }), disabled: value <= 0 }),
    h('span', { class: 'num' }, value),
    btn('+', () => set(G.setCount(kit, key, value + 1)), 'small', { id: `more-${key}`, 'aria-label': m('setup.more', { role }), disabled: value >= 15 })));
}

// ---------- deal: the phone goes round the table ----------
function dealScreen() {
  const players = kit.game.players; const p = players[kit.dealAt];
  if (!p) {
    return h('main', { class: 'screen deal' }, h('h1', null, m('deal.back')), h('p', { class: 'sub' }, m('deal.backHint')),
      btn(m('deal.start'), () => move(G.beginNight({ ...kit, screen: 'play' })), 'primary', { id: 'deal-start' }),
      h('button', { type: 'button', class: 'linkbtn', onClick: () => { ui.peeked = false; set(G.startDeal(kit)); } }, m('deal.again')));
  }
  const hold = (on) => { if (ui.holding === on) return; ui.holding = on; if (on) ui.peeked = true; draw(); };
  dealHold = hold;
  const last = kit.dealAt === players.length - 1;
  return h('main', { class: 'screen deal' },
    h('p', { class: 'sub' }, m('deal.count', { a: kit.dealAt + 1, b: players.length })),
    h('h1', null, m('deal.pass', { name: p.name })),
    h('div', { class: `rolecard${ui.holding ? ' shown' : ''}`, id: 'card', tabindex: '0', role: 'button', 'aria-label': m('deal.hold', { name: p.name }),
        onPointerdown: (e) => { e.preventDefault(); hold(true); }, onContextmenu: (e) => e.preventDefault(),
        onKeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }, onKeyup: () => hold(false) },
      h('div', { class: 'front' }, m('deal.hold', { name: p.name })),
      // The role is only in the page while the card is held.
      ui.holding && h('div', { class: `back role-${p.role}` }, roleSprite(p.role, { scale: 8 }), h('div', { class: 'rolename' }, ROLE_LABEL[p.role]), h('p', { class: 'roledesc' }, ROLE_BLURB[p.role]))),
    h('p', { class: 'sub' }, m('deal.only')),
    btn(m(last ? 'deal.last' : 'deal.next'), () => { ui.peeked = false; ui.holding = false; set({ ...kit, dealAt: kit.dealAt + 1 }); }, 'primary', { id: 'deal-next', disabled: !ui.peeked || ui.holding }));
}
let dealHold = null;
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => dealHold?.(false));

// ---------- play ----------
function playScreen() {
  const s = kit.game; const night = s.phase === PHASE.NIGHT;
  const title = s.phase === PHASE.GAMEOVER ? m('top.over') : m(night ? 'top.night' : 'top.day', { n: s.round });
  const now = { [PHASE.NIGHT]: nightNow, [PHASE.DAY]: dayNow, [PHASE.VOTE]: resultNow, [PHASE.SHOT]: shotNow, [PHASE.GAMEOVER]: overNow }[s.phase];
  const [body, acts, above] = ui.tab === 'players' ? [playersTab(), null] : ui.tab === 'log' ? [logTab(), null] : now();
  return h('main', { class: 'screen' },
    h('header', { class: 'top' }, h('h1', null, title, h('small', null, m('top.alive', { n: G.living(kit).length }))),
      night && h('button', { type: 'button', class: 'chip', id: 'music', 'aria-pressed': String(!!storage.get(`${KEY}.music`)), onClick: () => { storage.set(`${KEY}.music`, !storage.get(`${KEY}.music`)); draw(); } }, m('top.music')),
      h('button', { type: 'button', class: 'chip', id: 'undo', disabled: !G.canUndo(kit), onClick: () => { ui.tab = 'now'; move(G.undo(kit)); } }, m('top.undo')),
      h('button', { type: 'button', class: 'chip', id: 'hide', onClick: () => { ui.covered = true; draw(); } }, m('top.hide'))),
    night && ui.tab === 'now' && parts(), body, dock(acts, { above }));
}

// The first night with real cards has two parts, and this says which one it is.
function parts() {
  const part = G.nightPart(kit);
  return part && h('ol', { class: 'parts', 'aria-label': m('part.now', { n: part }) }, [1, 2].map((n) => h('li', { class: n === part ? 'on' : n < part ? 'done' : null, 'aria-current': n === part ? 'step' : null }, h('b', null, n), m(`part.${n}`))));
}

function nightNow() {
  const step = G.stepNow(kit); const s = kit.game; const d = kit.draft;
  const met = G.meeting(kit); // real cards, first night
  const back = d.step === 0 && met ? btn(m('night.back'), () => move(G.nextGame(kit)), '', { id: 'back' })
    : btn(m('night.back'), () => move(G.moveStep(kit, -1)), '', { id: 'back', disabled: d.step === 0 });
  // Moving on with nothing entered is allowed, but it should not look like the thing to do.
  const next = (label, plain = false) => btn(label, () => move(G.moveStep(kit, 1)), plain ? 'grow' : 'primary', { id: 'next' });
  const pick = (v) => set(G.pickNight(kit, step, v));

  if (step.kind === 'sleep') return [[aloud([joke('nightfall', s.round), [m('night.sleep'), kit.funny ? 'fact' : null]], { jokes: true }), quiet(h('p', null, m('night.sleepHint'))), mind()], [met && back, next(m('night.begin'))].filter(Boolean)];
  if (step.kind === 'who') return whoNow(step, back);
  if (step.kind === 'roster') return rosterNow(back);
  if (step.kind === 'dawn') return dawnCheck(back);

  const closing = aloud([m(`${step.kind}.close`)], { closing: true });
  if (step.kind === 'wolves') {
    const pack = G.living(kit).filter((p) => ROLES[p.role].team === 'wolves');
    const kills = G.killsAllowed(kit);
    return [[
      aloud([m(s.round === 1 && !met ? 'wolves.first' : 'wolves.open')]),
      quiet(h('div', { class: 'who' }, roleSprite('werewolf', { scale: 2 }), h('span', null, m('night.wake', { names: pack.map((p) => p.name).join(', ') }))),
        kills === 0 && h('p', null, m('wolves.sick')), kills === 2 && h('p', null, m('wolves.two'))),
      kills > 0 && grid(G.targetsFor(kit, step), d.wolves, pick),
    ], [back, kills > 0 && !d.wolves.length ? next(m('night.nobody'), true) : next(m('night.next'))], closing];
  }

  const p = step.actorId && G.byId(kit, step.actorId);
  const head = aloud([m(`${step.kind}.open`)]);
  if (!p) return [[head, quiet(h('div', { class: 'who' }, roleSprite(step.role, { scale: 2 }), h('span', null, m('night.dead'))))], [back, next(m('night.next'))], closing];
  const mine = d.picks[p.id];
  const targets = G.targetsFor(kit, step);
  const wakes = [h('div', { class: 'who' }, roleIcon(p), h('span', null, m('night.wake', { names: p.name }))),
    step.of > 1 && h('p', null, m('night.which', { nth: step.n, of: step.of, name: p.name }))];
  const go = mine ? next(m('night.next')) : next(m(step.kind === 'witch' ? 'witch.pass' : 'night.nobody'), true);

  if (step.kind === 'bodyguard') {
    const no = G.byId(kit, s.guarded[p.id]);
    return [[head, quiet(wakes, no?.alive && h('p', null, m('bodyguard.last', { name: no.name }))), grid(targets, [mine], pick)], [back, go], closing];
  }
  if (step.kind === 'seer') {
    const wolf = mine && G.seerSees(kit, mine);
    return [[head, quiet(wakes, p.promoted && h('p', null, m('seer.promoted', { name: p.name }))), grid(targets, [mine], pick)], [back, go],
    [mine && h('div', { class: `verdict${wolf ? ' wolf' : ''}`, role: 'status' }, m(wolf ? 'seer.wolf' : 'seer.clean')), closing]];
  }
  // Witch: at most one potion a night, so heal and poison share one choice.
  const poisoned = /^poison:(.+)$/.exec(mine ?? '')?.[1];
  return [[head,
    quiet(wakes, h('p', null, d.wolves.length ? m('witch.victim', { names: names(d.wolves) }) : m('witch.noVictim'))),
    p.potions.heal ? d.wolves.map((id) => h('button', { type: 'button', class: 'pickbtn wide', id: `heal-${id}`, 'aria-pressed': String(mine === `heal:${id}`), onClick: () => pick(`heal:${id}`) }, h('span', null, m('witch.heal', { name: nameOf(id) }))))
      : h('p', { class: 'sub', style: 'text-align:left' }, m('witch.healUsed')),
    p.potions.poison ? [h('h2', null, m('witch.poison')), grid(targets, [poisoned], (id) => pick(`poison:${id}`))] : h('p', { class: 'sub', style: 'text-align:left' }, m('witch.poisonUsed'))], [back, go], closing];
}

// Part 1: one role at a time, names only. Nobody picks a target here.
function whoNow(step, back) {
  const role = ROLE_LABEL[step.role]; const have = G.metIds(kit, step); const wolves = step.call === 'wolves';
  const full = have.length === step.need; const ready = G.metAll(kit, step);
  const button = (p, on, id, onClick, off = false) => h('button', { type: 'button', class: 'pickbtn', id, 'aria-pressed': String(on), disabled: off || null, onClick }, G.metAt(kit, p.id) && roleIcon(p), h('span', null, p.name));
  const goOn = btn(m(G.allMet(kit) ? 'who.done' : 'night.next'), () => move(G.nextWho(kit)), 'primary', { id: 'next', disabled: !ready });
  return [[
    aloud(wolves ? [m('who.wolves'), step.cubs > 0 && m('who.cub')] : [m('who.open', { role })]),
    h('div', { class: 'ask' }, roleSprite(step.role, { scale: 4 }), h('div', null, h('h2', null, m(step.need > 1 ? 'who.titles' : 'who.title', { role, n: step.need })),
      h('p', null, step.need > 1 ? `${m('who.tap')} ${m('who.count', { a: have.length, b: step.need })}` : m('who.tap')))),
    step.cubs > 0 && full && h('section', { class: 'quiet' }, h('div', { class: 'who' }, roleSprite('wolfcub', { scale: 2 }), h('span', null, m('meet.cub'))),
      h('div', { class: 'grid', style: 'margin-top:10px' }, have.map((id) => button(G.byId(kit, id), G.cubIds(kit).includes(id), `cub-${id}`, () => set(G.meetCub(kit, id)))))),
    h('div', { class: 'grid' }, kit.game.players.map((p) => {
      const at = G.metAt(kit, p.id);
      return button(p, at === step.call, `pick-${p.id}`, () => { const to = G.meetToggle(kit, step, p.id); set(to, { top: step.cubs > 0 && G.metIds(to, step).length === step.need }); }, !!at && at !== step.call);
    })),
  ], [back, goOn], aloud([wolves ? m('who.wolvesClose') : m('close.other', { role })], { closing: true })];
}

// The end of part 1: every card with its name, before anyone acts.
function rosterNow(back) {
  const steps = G.nightSteps(kit).filter((x) => x.kind === 'who');
  const plain = kit.game.players.filter((p) => !G.metAt(kit, p.id));
  const row = (role, ids) => [roleSprite(role, { scale: 2 }), h('span', { class: 'pname' }, h('b', null, listed(ids)), h('i', null, ROLE_LABEL[role]))];
  const isCub = (id) => G.byId(kit, id).role === 'wolfcub';
  return [[
    h('h2', null, m('roster.title')), h('p', { class: 'sub', style: 'text-align:left' }, m('roster.hint')),
    h('ul', { class: 'players board' }, steps.flatMap((x) => {
      const ids = G.metIds(kit, x); const groups = [[x.role, ids.filter((id) => !(x.call === 'wolves' && isCub(id)))], ['wolfcub', x.call === 'wolves' ? ids.filter(isCub) : []]];
      return groups.filter(([, list]) => list.length).map(([role, list]) => h('li', null, h('button', { type: 'button', class: 'player', id: `fix-${role}`, onClick: () => move(G.goToStep(kit, x.key)) }, row(role, list))));
    }), plain.length > 0 && h('li', null, h('div', { class: 'player' }, row('villager', plain.map((p) => p.id))))),
    aloud([m('roster.aloud')]),
  ], [back, btn(m('roster.go'), () => move(G.moveStep(kit, 1)), 'primary', { id: 'next', disabled: !G.allMet(kit) })]];
}

// The last look before the picks count: who did what to whom, a forgotten pick in amber, and who dies.
function dawnCheck(back) {
  const { dead, deeds, error } = G.previewDawn(kit);
  return [[h('h2', null, m('dawn.check')),
    h('section', { class: 'quiet deeds' }, h('span', { class: 'label' }, m('quiet')), h('ul', null, deeds.filter((x) => x.key !== 'died').map((x) => h('li', { class: /None$/.test(x.key) ? 'none' : null }, roleSprite(actedAs(x.key), { scale: 2 }), h('span', null, fact(x)))))),
    h('p', { class: 'total', role: 'status' }, error ? tr(error) : dead.length ? m('dawn.dies', { names: listed(dead) }) : m('dawn.nobody'))],
  [back, btn(m('dawn.wake'), () => move(G.wakeVillage(kit)), 'primary', { id: 'next' })]];
}

// The moderator's own recap of the night, in the day.
const recap = () => secret('recap', m('recap.night'), G.lastNight(kit).map(fact));

function dayNow() {
  const s = kit.game; const { outId, tie } = G.voteOutcome(kit);
  const main = outId ? btn(m('day.out', { name: nameOf(outId) }), () => move(G.endVote(kit)), 'primary', { id: 'next' })
    : btn(m(tie ? 'day.tie' : 'day.nobody'), () => move(G.endVote(kit)), tie ? 'primary' : 'grow', { id: 'next' });
  return [[aloud([!kit.said && m('day.open'), ...news()], { jokes: true }), recap(), mind(),
    h('h2', null, m('day.vote')), h('p', { class: 'sub', style: 'text-align:left' }, m('day.voteHint')),
    h('div', { class: 'screen', style: 'gap:8px' }, G.living(kit).map((p) => {
      const n = kit.hands[p.id] ?? 0;
      return h('div', { class: 'hand' },
        h('button', { type: 'button', class: 'pickbtn', id: `pick-${p.id}`, 'aria-pressed': String(outId === p.id), 'aria-label': m('day.hands', { name: p.name, n }), onClick: () => set(G.addHand(kit, p.id, 1)) },
          h('span', null, p.name), n > 0 && h('span', { class: 'count' }, n)),
        n > 0 && btn('−', () => set(G.addHand(kit, p.id, -1)), 'less', { id: `less-${p.id}`, 'aria-label': m('day.less', { name: p.name }) }));
    }))],
  [outId && btn(m('day.none'), () => move(G.endVote(kit, { nobody: true })), '', { id: 'nobody' }), main]];
}

function resultNow() {
  const s = kit.game;
  return [[aloud(news(), { jokes: true }), mind()],
    [btn(s.winner ? m('vote.end') : m('vote.night', { n: s.round + 1 }), () => move(G.afterVote(kit)), 'primary', { id: 'next' })]];
}

function shotNow() {
  const s = kit.game; const hunter = G.byId(kit, s.shots[0]);
  const ask = kit.reveal ? `${hunter.name} was the Hunter! One last shot…` : `${hunter.name} gets one last shot…`;
  return [[aloud([s.afterShot === 'day' && !kit.said && m('day.open'), ...news(), [tr(ask), 'fact']], { jokes: true }), h('h2', null, m('shot.pick', { name: hunter.name })),
    grid(G.living(kit).map((p) => p.id), [ui.target], (id) => { ui.target = ui.target === id ? null : id; draw(); })],
  [btn(m('shot.none'), () => move(G.shoot(kit, null)), ui.target ? '' : 'grow', { id: 'none' }),
    ui.target && btn(m('shot.fire', { name: nameOf(ui.target) }), () => move(G.shoot(kit, ui.target)), 'primary', { id: 'next' })]];
}

function overNow() {
  const s = kit.game;
  const win = s.history.findLast((e) => e.kind === 'end')?.text ?? '';
  const cls = s.winner === 'village' ? 'villwin' : s.winner === 'jester' ? 'jesterwin' : 'wolfwin';
  const story = trueStory(); const kind = { village: 'winVillage', wolves: 'winWolves', jester: 'winJester' }[s.winner];
  // A game that ends at dawn still has a village to wake first.
  const wake = !kit.said && kit.deeds.at(-1)?.kind === 'night';
  const fresh = kit.said < s.lines.length ? [wake && m('day.open'), ...news()] : [];
  return [[fresh.length > 0 && aloud(fresh, { jokes: true }),
    aloud([kind && joke(kind, 0), [tr(win), 'big']], { cls, jokes: !fresh.length }),
    story.length > 0 && h('h2', null, m('over.story')),
    story.map(([title, items]) => h('section', { class: 'aloud tale' }, h('h3', null, title), h('ul', null, items.map(([text, role, plain]) => h('li', null, role ? roleSprite(role, { scale: 2 }) : h('span', { class: 'gap' }), h('div', null, h('p', null, text), text !== plain && h('small', null, plain))))))),
    h('h2', null, m('over.roles')), board(false),
    btn(m(ui.copied ? 'over.copied' : 'over.copy'), copyStory, '', { id: 'copy' })],
  [btn(m('over.again'), () => { ui.tab = 'now'; move(G.nextGame(kit)); }, 'primary', { id: 'next' })]];
}
async function copyStory() {
  const roles = kit.game.players.map((p) => `${p.name}: ${ROLE_LABEL[p.role]}`).join('\n');
  const told = trueStory().map(([title, items]) => `${title}\n${items.map(([x]) => x).join('\n')}`).join('\n\n');
  const facts = rounds().map(([title, items]) => `${title}\n${items.map((x) => `- ${x}`).join('\n')}`).join('\n\n');
  try { await navigator.clipboard.writeText(`${roles}\n\n${kit.funny ? `${told}\n\n---\n\n` : ''}${facts}`); ui.copied = true; draw(); } catch { /* clipboard blocked */ }
}

// ---------- players ----------
function board(tappable = true) {
  return h('ul', { class: 'players board' }, kit.game.players.map((p) => {
    const d = kit.deaths[p.id];
    const known = G.knownRole(kit, p.id);
    const bits = [known ? ROLE_LABEL[p.role] : m('meet.unknown'), !p.alive && d && `${m(`players.${d.kind}`, { n: d.round })}, ${m(`how.${d.how}`)}`].filter(Boolean).join(' · ');
    return h('li', null, h(tappable ? 'button' : 'div', { type: tappable ? 'button' : null, id: tappable ? `row-${p.id}` : null, class: `player${p.alive ? '' : ' dead'}`, onClick: tappable ? () => { ui.sheet = p.id; draw(); } : null },
      known && roleIcon(p), h('span', { class: 'pname' }, h('b', null, p.name), h('i', null, bits), kit.notes[p.id] && h('i', null, kit.notes[p.id]))));
  }));
}
function playersTab() {
  const { wolves, others } = G.sides(kit);
  return [h('p', { class: 'sub', style: 'text-align:left' }, G.meeting(kit) ? m('meet.sides') : [m('players.sides', { w: wolves, o: others }), ' ', m('players.tap')]), mind(), board()];
}

function sheet(id) {
  const p = G.byId(kit, id); const ok = G.canCorrect(kit); const running = kit.game.phase !== PHASE.GAMEOVER && !G.meeting(kit);
  const close = () => { ui.sheet = null; draw(); };
  const fix = (next) => { ui.sheet = null; set(next); };
  return h('div', null, h('div', { class: 'sheet-backdrop', onClick: close }),
    h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': p.name },
      h('h3', null, p.name),
      h('label', null, m('sheet.note'), h('textarea', { id: 'note', placeholder: m('sheet.notePlace'), maxlength: '200',
        onInput: (e) => { kit = { ...kit, notes: { ...kit.notes, [id]: e.target.value } }; storage.set(KEY, kit); } }, kit.notes[id] ?? '')),
      G.meeting(kit) && h('p', { class: 'sub' }, m('meet.fix')),
      running && !ok && h('p', { class: 'sub' }, m('sheet.locked')),
      ok && p.alive && h('details', null, h('summary', { class: 'btn', style: 'display:block' }, m('sheet.role')),
        h('div', { class: 'grid', style: 'margin-top:8px' }, Object.keys(ROLES).filter((r) => r !== p.role).map((r) => h('button', { type: 'button', class: 'pickbtn', id: `role-${r}`, onClick: () => fix(G.changeRole(kit, id, r)) }, roleSprite(r, { scale: 2 }), h('span', null, ROLE_LABEL[r]))))),
      ok && !p.alive && btn(m('sheet.back'), () => fix(G.bringBack(kit, id)), '', { id: 'revive' }),
      running && p.alive && h('button', { type: 'button', class: 'btn choice', id: 'left', onClick: () => fix(G.playerLeft(kit, id)) }, h('span', null, m('sheet.left')), h('small', null, m('sheet.leftHint'))),
      btn(m('sheet.close'), close, 'primary', { id: 'sheet-close' })));
}

// ---------- log ----------
function rounds() {
  const out = new Map();
  for (const e of kit.game.history) {
    const title = e.kind === 'end' ? m('top.over') : m(`players.${e.kind}`, { n: e.round });
    const text = e.key ? m(e.key, { ...e.vars, ...(e.vars.from ? { from: ROLE_LABEL[e.vars.from], to: ROLE_LABEL[e.vars.to] } : {}) }) : line(e.text);
    if (!out.has(title)) out.set(title, []);
    out.get(title).push(text);
  }
  return [...out];
}
function logTab() {
  const list = rounds();
  const quit = () => { if (!ui.quitAsk) { ui.quitAsk = true; draw(); return; } ui.tab = 'now'; move(G.nextGame(kit)); };
  return [list.length ? h('div', { class: 'rounds' }, list.reverse().map(([title, items]) => [h('h3', null, title), h('ul', null, items.map((x) => h('li', null, x)))])) : h('p', { class: 'sub' }, m('log.empty')),
    kit.game.phase !== PHASE.GAMEOVER && h('button', { type: 'button', class: 'linkbtn danger', id: 'quit', onClick: quit }, m(ui.quitAsk ? 'quit.sure' : 'quit'))];
}

// ---------- cover ----------
// Hold for half a second, so a phone picked up from the table does not open by accident.
function cover() {
  let timer = null;
  const open = () => { ui.covered = false; draw(); };
  const stop = (e) => { clearTimeout(timer); e.currentTarget.classList.remove('held'); };
  const press = (e) => { if (e.repeat || (e.key && e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); e.currentTarget.classList.add('held'); clearTimeout(timer); timer = setTimeout(open, 500); };
  return h('div', { class: 'cover', role: 'dialog', 'aria-modal': 'true', 'aria-label': m('cover.hint') },
    h('button', { type: 'button', id: 'uncover', onPointerdown: press, onPointerup: stop, onPointerleave: stop, onPointercancel: stop, onKeydown: press, onKeyup: stop, onContextmenu: (e) => e.preventDefault() }, m('cover.hold')),
    h('p', null, m('cover.hint')));
}

// ---------- night music ----------
let track = null;
function playMusic() {
  const on = kit.screen === 'play' && kit.game.phase === PHASE.NIGHT && !!storage.get(`${KEY}.music`);
  if (!on) { track?.pause(); return; }
  if (!track) { track = new Audio(`../assets/night-loop.mp3?v=${APP_VERSION}`); track.loop = true; }
  if (track.paused) track.play().catch(() => { /* needs a tap: the next one redraws and tries again */ });
}

setLang(getLang());
draw();
