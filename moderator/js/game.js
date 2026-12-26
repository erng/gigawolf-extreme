// The moderator's kit: pure state, no DOM. One phone, held by a human moderator who is not playing.
// The players have no phones, so every action the game engine expects from a player is entered here by the
// moderator. All rules (deaths, saves, wins, promotions, shots) come from js/game/engine.js: this file only
// feeds it and tidies its history, so the two apps can never disagree on a rule.
//
// Every function takes a kit and returns a new one. apply* functions may also return { error } from the engine.
import { reduce, createState, nightTargets, checkWinner, PHASE } from '../../js/game/engine.js';
import { ROLES, isWolf } from '../../js/game/roles.js';
import { COUNT_KEYS, COUNT_ROLES, MAX_PLAYERS, presetFor, validate } from '../../js/game/setup.js';
import { createRng } from '../../js/util/rng.js';

export { PHASE, MAX_PLAYERS };
export const MOD = 'moderator'; // the engine's host id; never a player
export const MAX_NAME = 20;
const UNDO_MAX = 30;

export const newKit = () => ({
  v: 3,
  screen: 'setup',   // 'setup' | 'deal' | 'play'
  names: [],         // seating order
  counts: null,      // null = the suggested classic set for this many players
  reveal: true,      // the dead show their card, so the role is said out loud
  dealAt: 0,         // deal: whose turn it is to look at the phone
  meet: null,        // real cards, night 1 only: who has which card, { count key: [player ids], cub: [ids] }
  game: null,        // engine state
  slots: {},         // role id -> player ids called at night, in a fixed order
  draft: null,       // tonight's entries, only sent to the engine at dawn: { step, wolves, picks }
  hands: {},         // today's hand counts: { playerId: n }
  said: 0,           // how many of game.lines were already read out
  deaths: {},        // player id -> { kind: 'night'|'day', round, how }
  deeds: [],         // who did what to whom, all game: { kind: 'night'|'day', round, key, by: [ids], to: id }
  funny: true,       // the funny narrator
  seed: 0,           // picks this game's jokes
  retell: 0,         // how often the moderator asked for another way to tell it
  notes: {},         // player id -> the moderator's own note
  past: [],          // earlier kits, for Undo
});

const copy = (x) => structuredClone(x);
export const byId = (kit, id) => kit.game?.players.find((p) => p.id === id);
export const living = (kit) => kit.game.players.filter((p) => p.alive);

// ---------- undo ----------
function remember(kit) {
  const { past, ...now } = kit;
  return { ...copy(now), past: [...past, copy(now)].slice(-UNDO_MAX) };
}
export const canUndo = (kit) => kit.past.length > 0;
export function undo(kit) {
  if (!canUndo(kit)) return kit;
  // Notes are typed at any time and are not a game step, so Undo keeps them.
  return { ...copy(kit.past.at(-1)), notes: kit.notes, past: kit.past.slice(0, -1) };
}

// ---------- setup ----------
export function addNames(kit, text) {
  const names = [...kit.names];
  for (const raw of String(text).split(/[,\n]/)) {
    const name = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME).trim();
    if (!name || names.length >= MAX_PLAYERS) continue;
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) continue;
    names.push(name);
  }
  return withNames(kit, names);
}
export const removeName = (kit, i) => withNames(kit, kit.names.filter((_, k) => k !== i));

// A changed head count is taken up by plain villagers, so the special roles the moderator chose stay.
function withNames(kit, names) {
  return { ...kit, names, counts: kit.counts && balance(kit.counts, names.length) };
}
function balance(counts, n) {
  const others = COUNT_KEYS.filter((k) => k !== 'villagers').reduce((s, k) => s + counts[k], 0);
  return { ...counts, villagers: Math.max(0, n - others) };
}

const NONE = Object.fromEntries(COUNT_KEYS.map((k) => [k, 0]));
export const countsOf = (kit) => ({ ...NONE, ...(kit.counts ?? presetFor(kit.names.length) ?? { wolves: 1, seer: 1, bodyguard: 1 }) });

export function setCount(kit, key, value) {
  const c = { ...countsOf(kit), [key]: Math.max(0, value) };
  return { ...kit, counts: balance(c, kit.names.length) };
}
export const checkSetup = (kit) => validate(countsOf(kit), kit.names.length);

// ---------- start ----------
// roles: one role id per player in seating order, or null to deal at random.
export function start(kit, roles = null, rng = createRng()) {
  const s = createState({ hostId: MOD, roomCode: '' });
  Object.assign(s.settings, { counts: countsOf(kit), revealOnDeath: kit.reveal, randomEvents: false, suspicions: false });
  s.players = kit.names.map((name, i) => ({ id: `p${i + 1}`, name, connected: true, role: null, alive: true, ready: false, revealed: false, potions: null }));
  const r = reduce(s, { kind: 'startGame', by: MOD }, rng);
  if (r.error) return { ...kit, error: r.error.message };
  if (roles) r.state.players.forEach((p, i) => giveRole(p, roles[i]));
  const next = { ...copy(kit), game: r.state, slots: {}, draft: null, hands: {}, said: 0, deaths: {}, deeds: [], notes: {}, past: [], meet: null, dealAt: 0, retell: 0, seed: Math.floor(rng() * 1e6) };
  next.slots = fillSlots(next);
  return next;
}
function giveRole(p, role) {
  p.role = role;
  p.potions = role === 'witch' ? { heal: true, poison: true } : null;
}

export const startDeal = (kit, rng) => {
  const k = start(kit, null, rng);
  return k.error ? k : { ...k, screen: 'deal' };
};

// ---------- real cards ----------
// The players were dealt cards and the moderator does not know who has what. Night 1 has two parts. First
// every role in the deck is called and named, the ones with no night power too, because the app has to know
// them before they matter (a Hunter's shot, a Prince's escape). Only when every card has a name do the
// actions start. Until then an untapped player stands in as a Villager; whoever is never tapped is one.
export function startCards(kit) {
  const k = start(kit, kit.names.map(() => 'villager'));
  return k.error ? k : beginNight({ ...k, screen: 'play', meet: {} });
}
export const meeting = (kit) => !!kit.meet && kit.game?.phase === PHASE.NIGHT;

// One step per role: call is its key in the counts, cubs how many of the pack are Wolf Cubs.
function whoSteps(kit) {
  const c = countsOf(kit);
  return COUNT_KEYS.flatMap((k) => {
    if (k === 'villagers' || k === 'wolfcub') return [];
    const need = k === 'wolves' ? c.wolves + c.wolfcub : c[k];
    return need ? [{ key: `who:${k}`, kind: 'who', call: k, role: COUNT_ROLES[k], need, cubs: k === 'wolves' && c.wolves ? c.wolfcub : 0 }] : [];
  });
}
export const metIds = (kit, step) => kit.meet[step.call] ?? [];
export const metAt = (kit, id) => Object.keys(kit.meet).find((k) => k !== 'cub' && kit.meet[k].includes(id)) ?? null;
export const cubIds = (kit) => kit.meet.cub ?? [];
export const metAll = (kit, step) => metIds(kit, step).length === step.need && cubIds(kit).length >= step.cubs;
export const allMet = (kit) => whoSteps(kit).every((s) => metAll(kit, s));
export const knownRole = (kit, id) => !meeting(kit) || metAt(kit, id) !== null || allMet(kit);
// Which part of the first night: 1 naming the roles, 2 the actions. null when there are no parts.
export const nightPart = (kit) => (!meeting(kit) ? null : ['sleep', 'who', 'roster'].includes(stepNow(kit).kind) ? 1 : 2);

export function meetToggle(kit, step, id) {
  const owner = metAt(kit, id);
  if (owner && owner !== step.call) return kit; // already has another card
  return assign(kit, { [step.call]: toggled(metIds(kit, step), id, step.need) });
}
export const meetCub = (kit, id) => assign(kit, { cub: toggled(cubIds(kit), id, countsOf(kit).wolfcub) });
const toggled = (list, id, max) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-max)); // one too many: the oldest tap gives way

function assign(kit, patch) {
  const next = copy(kit);
  Object.assign(next.meet, patch);
  const m = next.meet;
  if (m.cub) m.cub = m.cub.filter((id) => m.wolves?.includes(id));
  const onlyCubs = countsOf(kit).wolves === 0;
  for (const p of next.game.players) {
    const key = metAt(next, p.id);
    const role = !key ? 'villager' : key === 'wolves' && (onlyCubs || m.cub?.includes(p.id)) ? 'wolfcub' : COUNT_ROLES[key];
    if (p.role !== role) giveRole(p, role);
  }
  next.slots = Object.fromEntries(['bodyguard', 'seer', 'witch'].map((k) => [k, [...(m[k] ?? [])]]));
  return dropStale(next);
}
export const goToStep = (kit, key) => ({ ...kit, draft: { ...kit.draft, step: Math.max(0, nightSteps(kit).findIndex((s) => s.key === key)) } });
// After naming a role: the next one, or straight back to the list when a finished list was being fixed.
export const nextWho = (kit) => (allMet(kit) ? goToStep(kit, 'roster') : moveStep(kit, 1));

// ---------- night ----------
// Who gets woken, in order. The Witch comes after the wolves, because she is shown their victim.
const CALLS = ['bodyguard', 'wolves', 'seer', 'witch'];

// Each caller role keeps a fixed list of who answers to it. A dead player keeps their place, so the call
// goes on and the table cannot tell the role is gone. A promoted Apprentice takes over a dead Seer's place.
function fillSlots(kit) {
  const out = {};
  for (const role of ['bodyguard', 'seer', 'witch']) {
    const has = (id) => byId(kit, id)?.role === role;
    const slots = [...(kit.slots[role] ?? [])];
    for (const p of living(kit).filter((x) => x.role === role && !slots.includes(x.id))) {
      const free = slots.findIndex((id) => !has(id) || !byId(kit, id).alive);
      if (free >= 0) slots[free] = p.id; else slots.push(p.id);
    }
    out[role] = slots.filter(has);
  }
  return out;
}

export function beginNight(kit) {
  const next = copy(kit);
  const rng = createRng();
  // From the reveal the engine passes through The Day Before; the table does its talking without the app.
  do {
    const r = reduce(next.game, { kind: 'nextPhase', by: MOD }, rng);
    if (r.error) return { ...kit, error: r.error.message };
    next.game = r.state;
  } while (next.game.phase === PHASE.DAY);
  // The result screen led to the end of the game: the vote was read out there already.
  if (next.game.phase !== PHASE.NIGHT) return finish({ ...next, said: next.game.lines.length });
  next.slots = fillSlots(next);
  next.draft = { step: 0, wolves: [], picks: {} };
  next.hands = {};
  next.said = 0;
  return next;
}

// The night as a list of steps: { key, kind, role, actorId, n, of }. actorId is null when the role is dead
// and only called for show.
export function nightSteps(kit) {
  const steps = [{ key: 'sleep', kind: 'sleep' }];
  if (meeting(kit)) steps.push(...whoSteps(kit), { key: 'roster', kind: 'roster' });
  for (const call of CALLS) {
    if (call === 'wolves') { steps.push({ key: 'wolves', kind: 'wolves' }); continue; }
    const ids = kit.slots[call] ?? [];
    ids.forEach((id, i) => {
      const alive = byId(kit, id).alive;
      if (!alive && kit.reveal) return; // everyone knows the role is gone: no need to act it out
      steps.push({ key: `${call}:${id}`, kind: call, role: call, actorId: alive ? id : null, n: i + 1, of: ids.length });
    });
  }
  steps.push({ key: 'dawn', kind: 'dawn' });
  return steps;
}
export const stepNow = (kit) => { const s = nightSteps(kit); return s[Math.min(kit.draft.step, s.length - 1)]; };
export function moveStep(kit, by) {
  const last = nightSteps(kit).length - 1;
  return { ...kit, draft: { ...kit.draft, step: Math.max(0, Math.min(last, kit.draft.step + by)) } };
}

export const killsAllowed = (kit) => (kit.game.night.noKill ? 0 : Math.min(kit.game.night.doubleKill ? 2 : 1, wolfTargets(kit).length));
const wolfTargets = (kit) => living(kit).filter((p) => !isWolf(p.role)).map((p) => p.id);
export const targetsFor = (kit, step) => (step.kind === 'wolves' ? wolfTargets(kit)
  : step.actorId ? nightTargets(kit.game, byId(kit, step.actorId)) : []);

export function pickNight(kit, step, value) {
  const next = copy(kit);
  if (step.kind === 'wolves') {
    const now = next.draft.wolves;
    next.draft.wolves = now.includes(value) ? now.filter((x) => x !== value) : [...now, value].slice(-killsAllowed(kit));
    // A changed victim makes a heal for the old one meaningless.
    for (const [id, pick] of Object.entries(next.draft.picks)) {
      const heal = /^heal:(.+)$/.exec(pick);
      if (heal && !next.draft.wolves.includes(heal[1])) delete next.draft.picks[id];
    }
  } else if (next.draft.picks[step.actorId] === value) delete next.draft.picks[step.actorId];
  else next.draft.picks[step.actorId] = value;
  return next;
}

// What the Seer is shown for the player they point at.
export const seerSees = (kit, id) => isWolf(byId(kit, id).role);

function enterPicks(kit) {
  let game = copy(kit.game);
  const rng = createRng();
  const wolves = game.players.filter((p) => p.alive && isWolf(p.role));
  const victims = kit.draft.wolves.filter((id) => wolfTargets(kit).includes(id)).slice(0, killsAllowed(kit));
  // The pack points together, so every wolf has the same pick.
  for (const w of wolves) {
    if (victims[0]) game.night.picks[w.id] = victims[0];
    if (victims[1]) game.night.picks2[w.id] = victims[1];
  }
  game.night.victims = victims;
  for (const [by, targetId] of Object.entries(kit.draft.picks)) {
    if (!game.players.find((p) => p.id === by)?.alive) continue;
    const r = reduce(game, { kind: 'nightPick', by, targetId }, rng);
    if (r.error) return { error: r.error.message };
    game = r.state;
  }
  const r = reduce(game, { kind: 'nextPhase', by: MOD }, rng);
  return r.error ? { error: r.error.message } : { game: r.state };
}

// Who did what to whom tonight, in the order it was called, then what came of it. A role that was called and
// picked nobody is listed too, so a forgotten tap shows. Secret: for the moderator, and everyone at the end.
function nightDeeds(kit, dead) {
  const out = []; const d = kit.draft;
  const add = (key, by = [], to = null) => out.push({ kind: 'night', round: kit.game.round, key, by, to });
  const pack = living(kit).filter((p) => isWolf(p.role)).map((p) => p.id);
  const guarded = new Set();
  for (const step of nightSteps(kit)) {
    if (step.kind === 'wolves') {
      if (!killsAllowed(kit)) add('sick', pack);
      else if (!d.wolves.length) add('attackNone', pack);
      for (const id of d.wolves) add('attack', pack, id);
      continue;
    }
    const me = step.actorId; if (!me) continue;
    const pick = d.picks[me];
    if (step.kind === 'bodyguard') { add(!pick ? 'protectNone' : pick === me ? 'protectSelf' : 'protect', [me], pick ?? null); if (pick) guarded.add(pick); }
    if (step.kind === 'seer') add(!pick ? 'checkNone' : seerSees(kit, pick) ? 'checkWolf' : 'checkClean', [me], pick ?? null);
    if (step.kind === 'witch') {
      const [, potion, to] = /^(heal|poison):(.+)$/.exec(pick ?? '') ?? [];
      add(!potion ? 'pass' : potion === 'heal' && to === me ? 'healSelf' : potion, [me], to ?? null);
    }
  }
  for (const id of d.wolves) if (guarded.has(id) && !dead.includes(id)) add('guardSaved', [], id);
  for (const id of dead) add('died', [], id);
  return out;
}

// What would happen if the village woke up now, for the check before dawn. Changes nothing.
export function previewDawn(kit) {
  const r = enterPicks(kit);
  if (r.error) return { error: r.error, dead: [], deeds: [] };
  const dead = living(kit).filter((p) => !r.game.players.find((x) => x.id === p.id).alive).map((p) => p.id);
  return { dead, deeds: nightDeeds(kit, dead) };
}

export function wakeVillage(kit) {
  const r = enterPicks(kit);
  if (r.error) return { ...kit, error: r.error };
  const next = { ...remember(kit), game: r.game, meet: null, draft: null, hands: {}, said: 0 };
  next.deeds.push(...previewDawn(kit).deeds);
  // One line per wolf says the same thing: the pack's victim line is enough.
  tidy(next, kit.game.history.length, (e) => (/ (wanted to kill .+|did not pick a victim|could not kill tonight \(.+\))\.$/.test(e.text) ? null : e));
  return finish(next);
}

// ---------- day ----------
export function addHand(kit, id, by) {
  const n = Math.max(0, (kit.hands[id] ?? 0) + by);
  const hands = { ...kit.hands, [id]: n };
  if (!n) delete hands[id];
  return { ...kit, hands };
}
// Most hands is out; a tie, or no hands at all, is nobody.
export function voteOutcome(kit) {
  const top = Math.max(0, ...Object.values(kit.hands));
  const ids = Object.keys(kit.hands).filter((id) => top > 0 && kit.hands[id] === top);
  return { outId: ids.length === 1 ? ids[0] : null, tie: ids.length > 1, top };
}

export function endVote(kit, { nobody = false } = {}) {
  const { outId, tie, top } = voteOutcome(kit);
  const target = nobody ? null : outId;
  const next = remember(kit);
  const before = kit.game.history.length;
  const rng = createRng();
  let r = reduce(next.game, { kind: 'startVote', by: MOD }, rng);
  if (r.error) return { ...kit, error: r.error.message };
  // The moderator counts hands, so the engine is given the outcome, not who voted for whom.
  for (const p of r.state.players) if (p.alive) r.state.vote.votes[p.id] = target ?? 'skip';
  for (const id of r.state.vote.ghosts) r.state.vote.votes[id] = 'pass';
  r = reduce(r.state, { kind: 'nextPhase', by: MOD }, rng);
  if (r.error) return { ...kit, error: r.error.message };
  next.game = r.state;
  next.said = 0;
  const r2 = next.game.vote.result;
  const day = (key, to = null) => next.deeds.push({ kind: 'day', round: next.game.round, key, by: [], to });
  if (r2.princeId) day('prince', r2.princeId);
  else if (r2.eliminatedId) { day('voted', r2.eliminatedId); if (next.game.winner === 'jester') day('jester', r2.eliminatedId); } else day('spared');
  // Replace the made-up ballots in the history with the hands that were really counted.
  const tallyAt = next.game.history.findIndex((e, i) => i >= before && e.text.startsWith('Tally:'));
  const hands = Object.entries(kit.hands).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${byId(kit, id).name} ${n}`);
  tidy(next, before, (e, i) => {
    if (i < tallyAt) return null;
    if (i === tallyAt) return hands.length ? { ...e, text: `Tally: ${hands.join(', ')}.` } : null;
    if (tie && !nobody && e.text === 'Nobody was eliminated.') return { ...e, text: 'Tied vote: nobody was eliminated.' };
    return { ...e, text: e.text.replace(/\(\d+ votes?\)/, `(${top} vote${top === 1 ? '' : 's'})`) };
  });
  return finish(next);
}

// ---------- the Hunter's last shot ----------
export function shoot(kit, targetId) {
  const next = remember(kit);
  const by = kit.game.shots[0];
  const said = kit.game.lines.length;
  const r = reduce(next.game, targetId ? { kind: 'shoot', by, targetId } : { kind: 'nextPhase', by: MOD }, createRng());
  if (r.error) return { ...kit, error: r.error.message };
  next.deeds.push({ kind: kit.game.afterShot === 'day' ? 'night' : 'day', round: kit.game.round, key: targetId ? 'shot' : 'bow', by: [by], to: targetId });
  return finish({ ...next, game: r.state, hands: {}, said });
}

// From the vote result: on to the night, or the end of the game.
export const afterVote = (kit) => beginNight(remember(kit));

// ---------- corrections ----------
// Not on a card game's first night: the taps there are the roles, and Back changes them.
export const canCorrect = (kit) => !meeting(kit) && [PHASE.NIGHT, PHASE.DAY, PHASE.VOTE].includes(kit.game?.phase);

// Someone has to go home. The engine takes them out without setting off any power.
export function playerLeft(kit, id) {
  if (meeting(kit)) return kit;
  const next = remember(kit);
  const said = kit.game.phase === PHASE.NIGHT ? 0 : kit.game.lines.length;
  const r = reduce(next.game, { kind: 'kick', by: MOD, targetId: id }, createRng());
  if (r.error) return { ...kit, error: r.error.message };
  delete next.hands[id];
  next.deeds.push({ kind: kit.game.phase === PHASE.NIGHT ? 'night' : 'day', round: kit.game.round, key: 'left', by: [], to: id });
  return keepStep(kit, finish({ ...next, game: r.state, said }));
}

export function changeRole(kit, id, role) {
  if (!canCorrect(kit) || !ROLES[role] || byId(kit, id).role === role) return kit;
  const next = remember(kit);
  const p = byId(next, id);
  log(next, 'fix.role', { name: p.name, from: p.role, to: role });
  giveRole(p, role);
  p.promoted = false;
  return keepStep(kit, settle(next));
}

export function bringBack(kit, id) {
  if (!canCorrect(kit)) return kit;
  const next = remember(kit);
  const p = byId(next, id);
  p.alive = true; p.haunt = false; delete p.kicked;
  delete next.deaths[id];
  log(next, 'fix.back', { name: p.name });
  return keepStep(kit, settle(next));
}

function log(kit, key, vars) {
  kit.game.history.push({ kind: kit.game.phase === PHASE.NIGHT ? 'night' : 'day', round: kit.game.round, key, vars });
}
// A correction on the vote result can change who has won.
function settle(kit) {
  if (kit.game.phase === PHASE.VOTE && kit.game.winner !== 'jester') kit.game.winner = checkWinner(kit.game);
  kit.slots = fillSlots(kit);
  return kit;
}
// A correction in the night can add or drop a call: stay on the same step, and forget entries that no longer fit.
function keepStep(before, kit) {
  if (kit.error || kit.game.phase !== PHASE.NIGHT || !before.draft) return kit;
  const key = stepNow(before).key;
  const steps = nightSteps(kit);
  const at = steps.findIndex((s) => s.key === key);
  kit.draft.step = at >= 0 ? at : Math.min(kit.draft.step, steps.length - 1);
  return dropStale(kit);
}
function dropStale(kit) {
  const d = kit.draft; const steps = nightSteps(kit);
  d.wolves = d.wolves.filter((id) => wolfTargets(kit).includes(id));
  d.picks = Object.fromEntries(Object.entries(d.picks).filter(([by, pick]) => {
    const step = steps.find((s) => s.actorId === by);
    const [, kind, id] = /^(?:(heal|poison):)?(.+)$/.exec(pick);
    return step && (kind === 'heal' ? d.wolves.includes(id) : targetsFor(kit, step).includes(id));
  }));
  return kit;
}

// ---------- shared ----------
function tidy(kit, from, fn) {
  kit.game.history = kit.game.history.flatMap((e, i) => { const x = i < from ? e : fn(e, i); return x ? [x] : []; });
}
// Record who died and how, for the players list. The engine's history has the cause as text.
const HOW = [[/ died: .*poisoned by the Witch\.$/, 'poison'], [/ died: killed by the wolves\.$/, 'wolves'], [/ died: eliminated by vote/, 'vote'],
  [/ died: shot by the Hunter/, 'shot'], [/ was removed by the host\.$/, 'left']];
function finish(next) {
  for (const p of next.game.players) {
    if (p.alive || next.deaths[p.id]) continue;
    const e = next.game.history.findLast((x) => x.text?.startsWith(`${p.name} (`) && HOW.some(([re]) => re.test(x.text)));
    next.deaths[p.id] = { kind: e?.kind ?? 'night', round: e?.round ?? next.game.round, how: e ? HOW.find(([re]) => re.test(e.text))[1] : 'left' };
  }
  if (next.game.phase !== PHASE.NIGHT) next.draft = null;
  next.slots = fillSlots(next);
  return next;
}

// Things a moderator forgets. Private: { key, vars } for the strings table.
export function reminders(kit) {
  const s = kit.game; const out = [];
  const add = (key, vars = {}) => out.push({ key, vars });
  if (s.phase === PHASE.GAMEOVER) return out;
  if (s.phase !== PHASE.NIGHT) {
    if (s.diseasedDied) add('mind.sick');
    else if (s.cubDied) add('mind.cub');
    for (const p of s.players) if (p.haunt && !s.winner) add('mind.ghost', { name: p.name });
  }
  for (const p of s.players.filter((x) => x.promoted && x.alive)) add('mind.promoted', { name: p.name });
  for (const g of s.players.filter((p) => p.role === 'bodyguard' && p.alive)) {
    const last = byId(kit, s.guarded[g.id]);
    if (last?.alive) add('mind.guard', { guard: g.name, name: last.name });
  }
  for (const w of s.players.filter((p) => p.role === 'witch' && p.alive)) {
    if (!w.potions.heal && !w.potions.poison) add('mind.potionsNone', { name: w.name });
    else if (!w.potions.heal) add('mind.potionsPoison', { name: w.name });
    else if (!w.potions.poison) add('mind.potionsHeal', { name: w.name });
  }
  for (const p of s.players.filter((x) => x.role === 'prince' && x.alive)) add(p.revealed ? 'mind.princeUsed' : 'mind.prince', { name: p.name });
  return out;
}

// The latest night's deeds, for the moderator's own recap in the day.
export const lastNight = (kit) => kit.deeds.filter((d) => d.kind === 'night' && d.round === kit.game.round);

export const sides = (kit) => {
  const wolves = living(kit).filter((p) => isWolf(p.role)).length;
  return { wolves, others: living(kit).length - wolves };
};

// Same people, same cards in the deck, new game.
export const nextGame = (kit) => ({ ...newKit(), names: kit.names, counts: kit.counts, reveal: kit.reveal, funny: kit.funny });
