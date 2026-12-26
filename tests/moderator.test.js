import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../moderator/js/game.js';
import { EN, TH, line } from '../moderator/js/strings.js';
import { TALES, PUBLIC, tale, publicTale } from '../moderator/js/story.js';
import { setLang } from '../js/i18n.js';
import { createRng, randInt, shuffle } from '../js/util/rng.js';
import { randomCounts, roleList, COUNT_KEYS, COUNT_ROLES } from '../js/game/setup.js';
import { isWolf } from '../js/game/roles.js';

const { PHASE } = G;
const NAMES = ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kit', 'Lou', 'Mo', 'Ned', 'Oz'];

// A game with fixed roles in seating order, already at the first night.
function game(roles, { reveal = false } = {}) {
  const counts = Object.fromEntries(COUNT_KEYS.map((k) => [k, roles.filter((r) => r === COUNT_ROLES[k]).length]));
  const kit = { ...G.newKit(), names: NAMES.slice(0, roles.length), counts, reveal };
  const s = G.start(kit, roles);
  assert.equal(s.error, undefined, s.error);
  return G.beginNight({ ...s, screen: 'play' });
}
const id = (kit, name) => kit.game.players.find((p) => p.name === name).id;
const alive = (kit, name) => G.byId(kit, id(kit, name)).alive;
const stepFor = (kit, kind) => G.nightSteps(kit).find((s) => s.kind === kind);
const pick = (kit, kind, value) => { const s = stepFor(kit, kind); return G.pickNight(kit, s, value.replace(/[A-Z]\w+$/, (n) => id(kit, n))); };
const texts = (kit) => kit.game.history.map((e) => e.text ?? e.key);
const hands = (kit, votes) => Object.entries(votes).reduce((k, [n, c]) => G.addHand(k, id(kit, n), c), kit);
const minds = (kit) => G.reminders(kit).map((r) => r.key);

const CLASSIC = ['werewolf', 'seer', 'bodyguard', 'witch', 'villager', 'villager', 'villager'];

test('names: pasted lists are split, trimmed and never doubled', () => {
  let k = G.addNames(G.newKit(), ' Ann, bo ,Ann,ANN,\n  Cy  Lee ,, ');
  assert.deepEqual(k.names, ['Ann', 'bo', 'Cy Lee']);
  k = G.removeName(k, 1);
  assert.deepEqual(k.names, ['Ann', 'Cy Lee']);
});

test('setup: villagers fill the rest, and a changed head count keeps the chosen roles', () => {
  let k = G.addNames(G.newKit(), NAMES.slice(0, 7).join(','));
  k = G.setCount(k, 'witch', 1);
  assert.equal(G.checkSetup(k).ok, true);
  const before = G.countsOf(k).villagers;
  k = G.addNames(k, 'Zed');
  assert.equal(G.countsOf(k).witch, 1);
  assert.equal(G.countsOf(k).villagers, before + 1);
  assert.equal(G.checkSetup(k).ok, true);
});

test('dealing gives out exactly the chosen roles', () => {
  const k = G.startDeal(G.addNames(G.newKit(), NAMES.slice(0, 9).join(',')), createRng(3));
  const want = COUNT_KEYS.flatMap((key) => Array(G.countsOf(k)[key]).fill(COUNT_ROLES[key])).sort();
  assert.deepEqual(k.game.players.map((p) => p.role).sort(), want);
  assert.equal(k.screen, 'deal');
});

const who = (kit, call) => G.nightSteps(kit).find((s) => s.call === call);
const named = (kit, call, ...names) => names.reduce((k, n) => G.meetToggle(k, who(k, call), id(k, n)), kit);
const kinds = (kit) => G.nightSteps(kit).map((s) => s.call ?? s.kind);

test('real cards: night 1 names every role before anyone acts', () => {
  const counts = { wolves: 1, wolfcub: 1, seer: 1, bodyguard: 1, hunter: 1, villagers: 3 };
  let k = G.startCards({ ...G.newKit(), names: NAMES.slice(0, 8), counts });
  assert.equal(k.game.phase, PHASE.NIGHT);
  const at = kinds(k).indexOf('roster');
  assert.deepEqual(kinds(k).slice(0, at), ['sleep', 'wolves', 'seer', 'bodyguard', 'hunter'], 'part 1 has every card, with or without a power');
  assert.ok(G.nightSteps(k).slice(1, at).every((s) => s.kind === 'who' && !G.targetsFor(k, s).length), 'and nobody to pick');
  k = G.moveStep(k, 1);
  assert.equal(G.nightPart(k), 1);
  k = named(k, 'wolves', 'Bo', 'Cy');
  assert.equal(G.metAll(k, who(k, 'wolves')), false, 'the cub in the pack is still unknown');
  k = G.nextWho(G.meetCub(k, id(k, 'Cy')));
  assert.equal(G.stepNow(k).call, 'seer');
  assert.equal(named(k, 'seer', 'Bo'), k, 'one card each');
  k = G.nextWho(named(k, 'seer', 'Di'));
  k = G.nextWho(named(k, 'bodyguard', 'Ann'));
  assert.equal(G.allMet(k), false);
  assert.equal(G.knownRole(k, id(k, 'Hal')), false);
  k = G.nextWho(named(k, 'hunter', 'Ed'));
  assert.equal(G.stepNow(k).kind, 'roster');
  assert.equal(G.knownRole(k, id(k, 'Hal')), true, 'the rest are Villagers now');
  assert.deepEqual(k.game.players.map((p) => p.role), ['bodyguard', 'werewolf', 'wolfcub', 'seer', 'hunter', 'villager', 'villager', 'villager']);
  k = G.moveStep(k, 1);
  assert.equal(G.nightPart(k), 2);
  assert.deepEqual(kinds(k).slice(at + 1), ['bodyguard', 'wolves', 'seer', 'dawn'], 'part 2 wakes only the night roles');
  k = G.wakeVillage(pick(k, 'wolves', 'Ed'));
  assert.equal(k.game.phase, PHASE.SHOT, 'the Hunter named on night 1 gets the shot');
  assert.equal(G.meeting(k), false);
  k = G.afterVote(G.endVote(G.shoot(k, null), { nobody: true }));
  assert.equal(G.nightPart(k), null);
  assert.deepEqual(kinds(k), ['sleep', 'bodyguard', 'wolves', 'seer', 'dawn']);
});

test('real cards: a name can be fixed from the list, and picks that no longer fit go with it', () => {
  let k = G.startCards({ ...G.newKit(), names: NAMES.slice(0, 7), counts: { wolves: 2, seer: 1, witch: 1, villagers: 3 } });
  k = named(named(named(k, 'wolves', 'Ann', 'Bo'), 'witch', 'Di'), 'seer', 'Ed');
  k = pick(pick(k, 'wolves', 'Cy'), 'witch', 'heal:Cy');
  k = G.goToStep(k, 'who:wolves');
  k = named(named(k, 'wolves', 'Bo'), 'wolves', 'Cy'); // Bo off, Cy on
  assert.equal(G.stepNow(G.nextWho(k)).kind, 'roster', 'straight back to the list');
  assert.deepEqual([k.draft.wolves, k.draft.picks], [[], {}]);
  assert.equal(G.byId(k, id(k, 'Bo')).role, 'villager');
  assert.equal(G.canCorrect(k), false);
  assert.equal(G.playerLeft(k, id(k, 'Ann')), k, 'nobody can win before the roles are known');
});

test('the summary says who did what to whom, forgotten picks included', () => {
  const did = (kit) => G.previewDawn(kit).deeds.map((d) => [d.key, d.by.map((x) => G.byId(kit, x).name).join('+'), d.to && G.byId(kit, d.to).name]);
  let k = game(['werewolf', 'werewolf', 'seer', 'bodyguard', 'witch', 'villager', 'villager', 'villager']);
  assert.deepEqual(did(k), [['protectNone', 'Di', null], ['attackNone', 'Ann+Bo', null], ['checkNone', 'Cy', null], ['pass', 'Ed', null]]);
  k = pick(pick(pick(pick(k, 'bodyguard', 'Flo'), 'wolves', 'Flo'), 'seer', 'Bo'), 'witch', 'poison:Gus');
  assert.deepEqual(did(k), [['protect', 'Di', 'Flo'], ['attack', 'Ann+Bo', 'Flo'], ['checkWolf', 'Cy', 'Bo'], ['poison', 'Ed', 'Gus'], ['guardSaved', '', 'Flo'], ['died', '', 'Gus']]);
  k = G.wakeVillage(k);
  assert.equal(G.lastNight(k).length, 6);
  k = G.endVote(hands(k, { Hal: 2 }));
  assert.deepEqual(k.deeds.slice(-1).map((d) => [d.kind, d.key, d.to]), [['day', 'voted', id(k, 'Hal')]]);
  assert.equal(G.undo(k).deeds.length, 6);
});

test('defaults suit a table with cards: the dead show their card, and a new game keeps the deck', () => {
  const k = G.newKit();
  assert.equal(k.reveal, true);
  const again = G.nextGame({ ...k, names: ['Ann'], counts: { wolves: 1 }, reveal: false });
  assert.deepEqual([again.names, again.counts, again.reveal, again.game], [['Ann'], { wolves: 1 }, false, null]);
});

test('night: nothing counts until the village wakes, and the preview matches what happens', () => {
  let k = game(CLASSIC);
  assert.deepEqual(G.nightSteps(k).map((s) => s.kind), ['sleep', 'bodyguard', 'wolves', 'seer', 'witch', 'dawn']);
  k = pick(k, 'wolves', 'Ed');
  assert.deepEqual(G.previewDawn(k).dead, [id(k, 'Ed')]);
  k = pick(k, 'bodyguard', 'Ed');
  assert.deepEqual(G.previewDawn(k).dead, []);
  assert.equal(alive(k, 'Ed'), true);
  k = G.wakeVillage(pick(k, 'wolves', 'Flo')); // changed their mind: the last pick counts
  assert.equal(alive(k, 'Flo'), false);
  assert.equal(alive(k, 'Ed'), true);
  assert.deepEqual(k.game.lines, ['Flo was killed in the night.']);
  assert.deepEqual(k.deaths[id(k, 'Flo')], { kind: 'night', round: 1, how: 'wolves' });
});

test('Bodyguard: last night\'s player is not offered again, and the moderator is reminded', () => {
  let k = G.wakeVillage(pick(game(CLASSIC), 'bodyguard', 'Ed'));
  assert.ok(minds(k).includes('mind.guard'));
  k = G.afterVote(G.endVote(k, { nobody: true }));
  assert.ok(!G.targetsFor(k, stepFor(k, 'bodyguard')).includes(id(k, 'Ed')));
});

test('two Bodyguards both count, and each has their own no-repeat rule', () => {
  let k = game(['werewolf', 'bodyguard', 'bodyguard', 'villager', 'villager', 'villager']);
  const [one, two] = G.nightSteps(k).filter((s) => s.kind === 'bodyguard');
  k = G.pickNight(G.pickNight(pick(k, 'wolves', 'Ed'), one, id(k, 'Di')), two, id(k, 'Ed'));
  k = G.wakeVillage(k);
  assert.equal(alive(k, 'Ed'), true);
  assert.deepEqual(G.reminders(k).filter((r) => r.key === 'mind.guard').map((r) => r.vars), [{ guard: 'Bo', name: 'Di' }, { guard: 'Cy', name: 'Ed' }]);
  k = G.afterVote(G.endVote(k, { nobody: true }));
  assert.ok(G.targetsFor(k, one).includes(id(k, 'Ed')) && !G.targetsFor(k, one).includes(id(k, 'Di')));
});

test('Witch: heals the victim, one potion a night, and a changed victim drops the heal', () => {
  let k = pick(pick(game(CLASSIC), 'wolves', 'Ed'), 'witch', 'heal:Ed');
  assert.deepEqual(G.previewDawn(k).dead, []);
  const changed = pick(k, 'wolves', 'Flo');
  assert.deepEqual(changed.draft.picks, {});
  k = G.wakeVillage(k);
  assert.equal(alive(k, 'Ed'), true);
  assert.ok(minds(k).includes('mind.potionsPoison'));
  k = G.afterVote(G.endVote(k, { nobody: true }));
  k = G.wakeVillage(pick(pick(k, 'wolves', 'Ed'), 'witch', 'poison:Flo'));
  assert.equal(k.deaths[id(k, 'Ed')].how, 'wolves');
  assert.equal(k.deaths[id(k, 'Flo')].how, 'poison');
  assert.ok(minds(k).includes('mind.potionsNone'));
});

test('a dead role is still called, unless roles are said out loud', () => {
  for (const reveal of [false, true]) {
    let k = G.wakeVillage(pick(game(CLASSIC, { reveal }), 'wolves', 'Bo')); // the Seer
    k = G.afterVote(G.endVote(k, { nobody: true }));
    const seer = stepFor(k, 'seer');
    if (reveal) assert.equal(seer, undefined); else assert.equal(seer.actorId, null);
  }
});

test('a promoted Apprentice answers the dead Seer\'s call, so there is still one call', () => {
  let k = game(['werewolf', 'seer', 'apprentice', 'villager', 'villager', 'villager']);
  k = G.wakeVillage(pick(k, 'wolves', 'Bo'));
  assert.ok(minds(k).includes('mind.promoted'));
  k = G.afterVote(G.endVote(k, { nobody: true }));
  const calls = G.nightSteps(k).filter((s) => s.kind === 'seer');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].actorId, id(k, 'Cy'));
});

test('two Seers: when the first dies the second keeps their own place', () => {
  let k = game(['werewolf', 'seer', 'seer', 'villager', 'villager', 'villager']);
  k = G.wakeVillage(pick(k, 'wolves', 'Bo'));
  k = G.afterVote(G.endVote(k, { nobody: true }));
  assert.deepEqual(G.nightSteps(k).filter((s) => s.kind === 'seer').map((s) => s.actorId), [null, id(k, 'Cy')]);
});

test('Wolf Cub: two kills the next night; Diseased: none', () => {
  let k = game(['werewolf', 'wolfcub', 'diseased', 'villager', 'villager', 'villager', 'villager', 'villager']);
  k = G.endVote(hands(G.wakeVillage(k), { Bo: 3 }));
  assert.ok(minds(k).includes('mind.cub'));
  k = G.afterVote(k);
  assert.equal(G.killsAllowed(k), 2);
  k = G.wakeVillage(pick(pick(k, 'wolves', 'Cy'), 'wolves', 'Di'));
  assert.equal(alive(k, 'Cy') || alive(k, 'Di'), false);
  assert.ok(minds(k).includes('mind.sick'));
  k = G.afterVote(G.endVote(k, { nobody: true }));
  assert.equal(G.killsAllowed(k), 0);
  assert.equal(k.game.history.some((e) => /wanted to kill|did not pick/.test(e.text)), false);
});

test('a revenge night with one pick kills one', () => {
  let k = game(['werewolf', 'wolfcub', 'villager', 'villager', 'villager', 'villager', 'villager']);
  k = G.afterVote(G.endVote(hands(G.wakeVillage(k), { Bo: 1 })));
  k = G.wakeVillage(pick(k, 'wolves', 'Cy'));
  assert.equal(Object.keys(k.deaths).length, 2);
});

test('vote: most hands is out, a tie is nobody, and the log has the real hands and no made-up ballots', () => {
  const day = G.wakeVillage(game(CLASSIC));
  let k = hands(day, { Ed: 2, Flo: 2 });
  assert.deepEqual(G.voteOutcome(k), { outId: null, tie: true, top: 2 });
  k = G.endVote(k);
  assert.ok(texts(k).includes('Tally: Ed 2, Flo 2.') && texts(k).includes('Tied vote: nobody was eliminated.'));
  k = G.endVote(hands(day, { Ed: 3, Flo: 1 }));
  assert.equal(alive(k, 'Ed'), false);
  assert.ok(texts(k).includes('Tally: Ed 3, Flo 1.'));
  assert.ok(texts(k).includes('Ed (Villager) died: eliminated by vote (3 votes).'));
  assert.ok(!texts(k).some((x) => / voted /.test(x)));
  assert.ok(!texts(G.endVote(day)).some((x) => x.startsWith('Tally')));
  assert.equal(alive(G.endVote(hands(day, { Ed: 3 }), { nobody: true }), 'Ed'), true);
});

test('Prince survives once, Jester wins alone, Graveyard Voter gets a reminder', () => {
  let k = G.wakeVillage(game(['werewolf', 'prince', 'jester', 'poltergeist', 'villager', 'villager', 'villager']));
  assert.ok(minds(k).includes('mind.prince'));
  k = G.endVote(hands(k, { Bo: 4 }));
  assert.equal(alive(k, 'Bo'), true);
  assert.ok(minds(k).includes('mind.princeUsed'));
  k = G.wakeVillage(pick(G.afterVote(k), 'wolves', 'Di'));
  assert.ok(minds(k).includes('mind.ghost'));
  k = G.endVote(hands(k, { Cy: 4 }));
  assert.ok(!minds(k).includes('mind.ghost'));
  k = G.afterVote(k);
  assert.equal(k.game.phase, PHASE.GAMEOVER);
  assert.equal(k.game.winner, 'jester');
  assert.equal(k.said, k.game.lines.length, 'the vote is not read out a second time');
});

test('Hunter: the shot is asked for, and lines already read out are marked', () => {
  let k = G.wakeVillage(pick(game(['werewolf', 'hunter', 'villager', 'villager', 'villager', 'villager']), 'wolves', 'Bo'));
  assert.equal(k.game.phase, PHASE.SHOT);
  const none = G.shoot(k, null);
  assert.equal(none.game.phase, PHASE.DAY);
  k = G.shoot(k, id(k, 'Cy'));
  assert.equal(k.said, 1);
  assert.deepEqual(k.game.lines, ['Bo was killed in the night.', 'Bo shot Cy.']);
  assert.equal(k.deaths[id(k, 'Cy')].how, 'shot');
});

test('undo goes back over dawn with the night\'s entries still there, and keeps notes', () => {
  const night = pick(game(CLASSIC), 'wolves', 'Ed');
  let k = G.wakeVillage(night);
  k = { ...k, notes: { [id(k, 'Ed')]: 'quiet' } };
  k = G.undo(k);
  assert.equal(k.game.phase, PHASE.NIGHT);
  assert.deepEqual(k.draft, night.draft);
  assert.equal(alive(k, 'Ed'), true);
  assert.equal(k.notes[id(k, 'Ed')], 'quiet');
  assert.equal(G.canUndo(k), false);
});

test('corrections: role fix, bring back, and leaving', () => {
  let k = G.moveStep(game(CLASSIC), 3); // on the Seer
  assert.equal(G.stepNow(k).kind, 'seer');
  k = G.changeRole(k, id(k, 'Di'), 'villager'); // no Witch after all
  assert.equal(stepFor(k, 'witch'), undefined);
  assert.equal(G.stepNow(k).kind, 'seer');
  k = G.changeRole(k, id(k, 'Ed'), 'witch');
  assert.equal(stepFor(k, 'witch').actorId, id(k, 'Ed'));
  k = pick(k, 'wolves', 'Flo');
  k = G.playerLeft(k, id(k, 'Flo'));
  assert.deepEqual(k.draft.wolves, [], 'a pick on someone who left is dropped');
  assert.equal(k.deaths[id(k, 'Flo')].how, 'left');
  k = G.bringBack(k, id(k, 'Flo'));
  assert.equal(alive(k, 'Flo'), true);
  assert.equal(k.deaths[id(k, 'Flo')], undefined);
  k = G.playerLeft(k, id(k, 'Ann')); // the only wolf goes home
  assert.equal(k.game.winner, 'village');
});

test('a role fixed on the vote result changes who has won', () => {
  let k = G.endVote(hands(G.wakeVillage(game(CLASSIC)), { Ann: 5 }));
  assert.equal(k.game.winner, 'village');
  k = G.changeRole(k, id(k, 'Ed'), 'werewolf');
  assert.equal(k.game.winner, null);
});

// Whole random games, entered the way a moderator would, with a win check that does not use the engine's.
// A card game's steps grow as roles are named, so walk them as they are at the time.
function* allSteps(kit) {
  const c = G.countsOf(kit);
  yield* G.nightSteps(kit).filter((s) => ['sleep', 'who', 'roster'].includes(s.kind));
  for (const r of ['bodyguard', 'wolves', 'seer', 'witch']) if (r === 'wolves') yield { key: r }; else for (let i = 0; i < (c[r] ?? 0); i++) yield { key: `${r}#${i}` };
}
test('random games: every tap is accepted, deaths are explained, and the right side wins', () => {
  const seen = { village: 0, wolves: 0, jester: 0, shots: 0, undone: 0, dead: 0, cards: 0 };
  for (let seed = 1; seed <= Number(process.env.SIM_SEEDS ?? 400); seed++) {
    const rng = createRng(seed); const n = randInt(rng, 5, 15);
    const counts = randomCounts(n, rng, { noVillagers: rng() < 0.3 });
    let k = { ...G.newKit(), names: NAMES.slice(0, n), counts, reveal: rng() < 0.5 };
    if (!G.checkSetup(k).ok) continue;
    const cards = rng() < 0.5;
    const dealt = shuffle(rng, roleList(counts)); // the real cards, known to nobody but the players
    k = cards ? G.startCards(k) : G.beginNight({ ...G.startDeal(k, rng), screen: 'play' });
    if (cards) seen.cards++;
    const some = (list) => list[Math.floor(rng() * list.length)];
    const ok = (next) => { assert.equal(next.error, undefined, `seed ${seed}: ${next.error}`); return next; };
    let turns = 0;
    while (k.game.phase !== PHASE.GAMEOVER) {
      assert.ok(++turns < 200, `seed ${seed} never ends`);
      const before = k;
      if (k.game.phase === PHASE.NIGHT) {
        for (const { key } of cards && G.meeting(k) ? allSteps(k) : G.nightSteps(k)) {
          const nth = /^(\w+)#(\d)$/.exec(key);
          const step = nth ? G.nightSteps(k).filter((s) => s.kind === nth[1])[nth[2]] : G.nightSteps(k).find((s) => s.key === key);
          if (step.kind === 'who') { // tap whoever really holds the card
            const want = step.call === 'wolves' ? ['werewolf', 'wolfcub'] : [step.role];
            k.game.players.forEach((p, i) => { if (want.includes(dealt[i])) k = G.meetToggle(k, step, p.id); });
            if (step.cubs) k.game.players.forEach((p, i) => { if (dealt[i] === 'wolfcub') k = G.meetCub(k, p.id); });
            assert.ok(G.metAll(k, step), `seed ${seed}: ${key} not settled`);
            continue;
          }
          if (step.kind === 'roster') { assert.deepEqual(k.game.players.map((p) => p.role), dealt, `seed ${seed}: roles from the taps`); continue; }
          const targets = G.targetsFor(k, step);
          if (step.kind === 'wolves') { for (const v of shuffle(rng, targets).slice(0, G.killsAllowed(k))) k = G.pickNight(k, step, v); continue; }
          if (step.actorId === null) seen.dead++;
          if (!step.actorId || rng() < 0.15 || !targets.length) continue;
          const potions = G.byId(k, step.actorId).potions;
          if (step.kind !== 'witch') k = G.pickNight(k, step, some(targets));
          else if (potions.heal && k.draft.wolves.length && rng() < 0.4) k = G.pickNight(k, step, `heal:${some(k.draft.wolves)}`);
          else if (potions.poison && rng() < 0.3) k = G.pickNight(k, step, `poison:${some(targets)}`);
        }
        const want = G.previewDawn(k);
        assert.equal(want.error, undefined);
        const was = G.living(k).map((p) => p.id);
        const next = ok(G.wakeVillage(k));
        assert.deepEqual(was.filter((x) => !G.byId(next, x).alive), want.dead);
        k = next;
      } else if (k.game.phase === PHASE.DAY) {
        for (const p of G.living(k)) if (rng() < 0.8) k = G.addHand(k, some(G.living(k)).id, 1);
        const { outId } = G.voteOutcome(k);
        const prince = outId && G.byId(k, outId).role === 'prince' && !G.byId(k, outId).revealed;
        const next = ok(G.endVote(k));
        const gone = G.living(k).filter((p) => !G.byId(next, p.id).alive).map((p) => p.id);
        assert.deepEqual(gone, outId && !prince ? [outId] : []);
        k = next;
      } else if (k.game.phase === PHASE.SHOT) { seen.shots++; k = ok(G.shoot(k, rng() < 0.8 ? some(G.living(k)).id : null)); }
      else k = ok(G.afterVote(k));
      if (rng() < 0.1 && G.canUndo(k) && k.game !== before.game) { const redo = k; k = G.undo(k); assert.notEqual(k.game.phase, undefined); seen.undone++; k = redo; }
      const told = k.deeds.filter((d) => ['died', 'voted', 'shot'].includes(d.key)).map((d) => d.to);
      assert.deepEqual([...told].sort(), Object.keys(k.deaths).sort(), `seed ${seed}: the story has every death once`);
      for (const p of k.game.players) assert.equal(p.alive, !k.deaths[p.id], `seed ${seed}: ${p.name} death record`);
      assert.ok(!Object.values(k.deaths).some((d) => d.how === 'left'), `seed ${seed}: an unexplained death`);
      if (k.game.phase === PHASE.NIGHT) { // the calls the table hears never shrink while roles are secret
        if (!k.reveal) for (const r of ['bodyguard', 'seer', 'witch']) assert.equal(G.nightSteps(k).filter((s) => s.kind === r).length, G.countsOf(k)[r] ?? 0, `seed ${seed}: ${r} calls`);
      }
    }
    const w = G.living(k).filter((p) => isWolf(p.role)).length; const o = G.living(k).length - w;
    if (k.game.winner === 'jester') assert.ok(k.game.players.some((p) => p.role === 'jester' && k.deaths[p.id]?.how === 'vote'));
    else assert.equal(k.game.winner, w === 0 ? 'village' : 'wolves', `seed ${seed}: ${w} wolves, ${o} others`);
    if (k.game.winner === 'wolves') assert.ok(w >= o);
    seen[k.game.winner]++;
  }
  for (const [what, count] of Object.entries(seen)) assert.ok(count > 0, `${what} never came up`);
});

test('funny narrator: both languages, no repeats before a kind runs out, and the same line on every redraw', () => {
  assert.deepEqual(Object.keys(TALES.th).sort(), Object.keys(TALES.en).sort());
  const blanks = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
  for (const [kind, list] of Object.entries(TALES.en)) {
    assert.equal(TALES.th[kind].length, list.length, kind);
    assert.equal(new Set(list).size, list.length, kind);
    list.forEach((x, i) => { assert.equal(blanks(TALES.th[kind][i]), blanks(x), `${kind} ${i}`); assert.match(TALES.th[kind][i], /[\u0E00-\u0E7F]/); });
    const told = list.map((_, n) => tale(kind, { a: 'Ann', b: 'Bo' }, { seed: 7, n }));
    assert.equal(new Set(told).size, list.length, `${kind} repeats`);
    assert.ok(told.every((x) => !/[{}]/.test(x)));
  }
  assert.equal(tale('death', { b: 'Bo' }, { seed: 5, n: 1 }), tale('death', { b: 'Bo' }, { seed: 5, n: 1 }));
});

test('funny narrator: jokes told in front of everyone give nothing away', () => {
  // Before a card is shown, no public joke may name a role, a cause of death or a reason nobody died.
  const hints = /wol(f|ves)|seer|witch|bodyguard|guard|shield|potion|poison|heal|saved|bite|teeth|claw|fur|villager|apprentice|hunter|crystal/i;
  for (const kind of PUBLIC.filter((k) => !/^(win|jester|prince)/.test(k))) for (const x of TALES.en[kind]) assert.doesNotMatch(x, hints, kind);
  const thai = /หมาป่า|หมอดู|แม่มด|บอดี้การ์ด|โล่|ยาพิษ|ชุบ|เขี้ยว|ขน[^ม]|นายพราน|ลูกแก้ว/;
  for (const kind of PUBLIC.filter((k) => !/^(win|jester|prince)/.test(k))) for (const x of TALES.th[kind]) assert.doesNotMatch(x, thai, kind);
  // The joke is chosen from the public words only, so poison and wolves read the same.
  assert.equal(publicTale('Bo was killed in the night.', { seed: 3, n: 2 }), publicTale('Bo was killed in the night. They were a Seer.', { seed: 3, n: 2 }));
  assert.match(publicTale('Ann shot Bo.', { seed: 0, n: 0 }), /Ann|Bo/);
  assert.equal(publicTale('Bo was removed by the host.', { seed: 0, n: 0 }), null, 'nobody is mocked for going home');
});

test('text: English and Thai have the same lines and blanks, and every line is used', () => {
  assert.deepEqual(Object.keys(TH).sort(), Object.keys(EN).sort());
  const blanks = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  for (const k of Object.keys(EN)) assert.equal(blanks(TH[k]), blanks(EN[k]), k);
  for (const k of Object.keys(EN)) if (k !== 'title') assert.match(TH[k], /[\u0E00-\u0E7F]/, k);
  const src = readFileSync(new URL('../moderator/js/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../moderator/js/game.js', import.meta.url), 'utf8') + readFileSync(new URL('../moderator/js/strings.js', import.meta.url), 'utf8').split('export function m(')[1];
  const built = /^(open|close|tab|how|did|part\.\d|dawn\.(heals|poisons)|players\.(night|day)|setup\.(deal|cards)|(wolves|bodyguard|seer|witch)\.(open|close))/;
  for (const k of Object.keys(EN)) assert.ok(src.includes(`'${k}'`) || built.test(k), `${k} is never used`);
  for (const [, k] of src.matchAll(/\bm\('([\w.]+)'/g)) assert.ok(k in EN, `${k} has no text`);
  for (const [, k] of src.matchAll(/'(mind\.\w+)'/g)) assert.ok(k in EN, `${k} has no text`);
});

test('someone who left is announced without blame, in both languages', () => {
  assert.equal(line('Bo was removed by the host. They were a Seer.'), 'Bo left the game. (Seer)');
  assert.equal(line('Bo (Seer) was removed by the host.'), 'Bo left the game.');
  setLang('th');
  assert.match(line('Bo was removed by the host.'), /^Bo [\u0E00-\u0E7F]/);
  setLang('en');
});
