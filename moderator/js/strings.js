// The moderator app's own text, in English and Thai. Role names, setup errors and announcements come from
// the game's js/i18n.js, so both apps call everything the same. tests/moderator.test.js checks both languages match.
import { getLang, t, tr } from '../../js/i18n.js';
import { ROLES } from '../../js/game/roles.js';

export const EN = {
  'title': 'Gigawolf Moderator', 'sub': 'For running a game in person. Only you need a phone.',
  'aloud': 'Read aloud', 'quiet': 'Only you', 'mind': 'Keep in mind',

  'setup.players': 'Players ({n})', 'setup.hint': 'Go round the table in seating order. Paste a list with commas if you have one.',
  'setup.name': 'Add a name', 'setup.add': 'Add', 'setup.remove': 'Remove {name}',
  'setup.roles': 'Cards in the deck ({n})', 'setup.auto': 'Use the suggested set', 'setup.fewer': 'Fewer: {role}', 'setup.more': 'More: {role}',
  'setup.reveal': 'Show the card when someone dies', 'setup.villagers': 'Filled in for you',

  'setup.cards': 'Cards are dealt: start night 1', 'setup.cardsHint': 'Shuffle the deck above and give one to each player. You find out who is who as each role wakes up.',
  'setup.deal': 'No cards? Deal on this phone', 'setup.dealHint': 'Pass the phone round. Each player peeks at their role.',

  'deal.pass': 'Pass the phone to {name}', 'deal.hold': '{name}: press and hold to see your role', 'deal.only': 'Make sure nobody else can see.',
  'deal.next': 'Hidden. Pass it on', 'deal.last': 'Hidden. Give it back', 'deal.count': '{a} of {b}',
  'deal.back': 'Phone back to the moderator', 'deal.backHint': 'The next screen shows every role.',
  'deal.start': "I'm the moderator", 'deal.again': 'Someone saw a card: deal again',

  'open.other': '{role}, open your eyes.',
  'close.other': '{role}, close your eyes.',

  'meet.tap': 'Tap who woke up: {a} of {b}', 'meet.cub': 'Which one is the Wolf Cub?', 'meet.change': 'Change',
  'meet.one': 'There are {of}. Do them one at a time: this is number {nth}.', 'meet.why': 'Nothing to do tonight. You just need to know who it is.',
  'meet.unknown': 'Not known yet', 'meet.fix': 'To fix a role tonight, go Back to its step and tap Change.', 'meet.sides': 'You find out who is who as each role wakes up tonight.',

  'tab.now': 'Now', 'tab.players': 'Players', 'tab.log': 'Log',
  'top.night': 'Night {n}', 'top.day': 'Day {n}', 'top.over': 'Game over', 'top.alive': '{n} alive',
  'top.undo': 'Undo', 'top.hide': 'Hide', 'top.music': 'Music',
  'cover.hold': 'Hold to open', 'cover.hint': 'Moderator only',

  'night.sleep': 'Night falls. Everyone, close your eyes.', 'night.sleepHint': 'Wait until every pair of eyes is shut. Music covers the sound of people pointing.',
  'night.begin': 'All eyes shut', 'night.next': 'Next', 'night.back': 'Back', 'night.nobody': 'Nobody picked',
  'night.wake': 'Wakes up: {names}', 'night.which': '{nth} of {of}. Tap {name} on the shoulder so only they wake.',
  'night.dead': 'They are dead. Say it anyway and wait a few seconds, so nobody can tell.',
  'wolves.first': 'Werewolves, open your eyes. Find each other, then point at someone to kill.',
  'wolves.cub': 'Wolf Cub, raise your hand.',
  'wolves.open': 'Werewolves, open your eyes. Point at someone to kill.', 'wolves.close': 'Werewolves, close your eyes.',
  'wolves.sick': 'They are sick tonight, because they killed the Diseased Villager. Shake your head: no kill.',
  'wolves.two': 'The Wolf Cub died. Hold up two fingers: they kill two tonight.',
  'bodyguard.open': 'Bodyguard, open your eyes. Point at someone to protect.', 'bodyguard.close': 'Bodyguard, close your eyes.',
  'bodyguard.last': 'Not {name}: protected last night.',
  'seer.open': 'Seer, open your eyes. Point at someone to check.', 'seer.close': 'Seer, close your eyes.',
  'seer.wolf': 'Wolf: nod', 'seer.clean': 'Not a wolf: shake your head',
  'seer.promoted': '{name} was the Apprentice and is the Seer now. Tap them on the shoulder the first time.',
  'witch.open': 'Witch, open your eyes. This is the victim. Thumbs up to heal them, or point at someone to poison.', 'witch.close': 'Witch, close your eyes.',
  'witch.victim': 'Point at {names}.', 'witch.noVictim': 'Nobody was attacked. Shake your head at the victim part.',
  'witch.heal': 'Heal {name}', 'witch.healUsed': 'Heal potion used up.', 'witch.pass': 'No potion', 'witch.poison': 'Poison', 'witch.poisonUsed': 'Poison potion used up.',

  'dawn.check': 'Check before you wake them', 'dawn.none': 'nothing entered', 'dawn.wolves': 'Wolves', 'dawn.heals': 'heals {name}', 'dawn.poisons': 'poisons {name}',
  'dawn.dies': 'Dies: {names}', 'dawn.nobody': 'Nobody dies', 'dawn.wake': 'Wake the village',
  'day.open': 'Morning comes. Everyone, open your eyes.', 'day.vote': 'Vote', 'day.voteHint': 'Tap a name once for each hand up. For a quick vote, one tap is enough.',
  'day.less': 'One hand fewer for {name}', 'day.hands': '{name}: {n} hands',
  'day.out': '{name} is voted out', 'day.tie': 'Tie: nobody is out', 'day.nobody': 'Nobody is voted out', 'day.none': 'Nobody',
  'shot.pick': 'Who does {name} point at?', 'shot.fire': '{name} is shot', 'shot.none': 'No shot',
  'vote.night': 'Start night {n}', 'vote.end': 'See who won',
  'over.roles': 'Who was who', 'over.again': 'Same people, new game', 'over.copy': 'Copy the story', 'over.copied': 'Copied',

  'mind.sick': 'The wolves killed the Diseased Villager: no kill next night.', 'mind.cub': 'The Wolf Cub died: two kills next night.',
  'mind.ghost': '{name} (Graveyard Voter) is dead but gets one hand in the next vote.',
  'mind.promoted': '{name} took over as Seer.', 'mind.guard': '{guard} (Bodyguard) can\'t pick {name} again tonight.',
  'mind.potionsNone': '{name} (Witch) has no potions left.', 'mind.potionsPoison': '{name} (Witch) only has poison left.', 'mind.potionsHeal': '{name} (Witch) only has heal left.',
  'mind.prince': '{name} is the Prince: survives the first vote against them.', 'mind.princeUsed': '{name} (Prince) has used their one escape.',

  'players.sides': '{w} wolves, {o} others. Wolves win when it is even.', 'players.tap': 'Tap a player for a note or a fix.',
  'players.night': 'Night {n}', 'players.day': 'Day {n}',
  'how.wolves': 'wolves', 'how.poison': 'poison', 'how.vote': 'voted out', 'how.shot': 'shot', 'how.left': 'left',
  'sheet.note': 'Note', 'sheet.notePlace': 'Claims Seer, keeps blaming Bea', 'sheet.role': 'Fix the role', 'sheet.left': 'Has to leave the game', 'sheet.leftHint': 'Counts as out. Sets off no power.',
  'sheet.back': 'Bring back to life', 'sheet.close': 'Done', 'sheet.locked': 'Finish the shot first, or use Undo.',
  'log.empty': 'Nothing has happened yet.',
  'fix.role': 'Fixed: {name} is {to}, not {from}.', 'fix.back': 'Fixed: {name} is alive.',
  'left': '{name} left the game.', 'quit': 'End this game', 'quit.sure': 'Tap again to end it',
};

export const TH = {
  'title': 'Gigawolf Moderator', 'sub': 'สำหรับคนคุมเกมที่เล่นกันต่อหน้า ใช้มือถือแค่เครื่องเดียว',
  'aloud': 'อ่านออกเสียง', 'quiet': 'รู้แค่เธอ', 'mind': 'อย่าลืม',

  'setup.players': 'ผู้เล่น ({n})', 'setup.hint': 'ใส่ชื่อวนตามที่นั่งรอบโต๊ะ มีรายชื่ออยู่แล้วก็วางได้เลย คั่นด้วยลูกน้ำ',
  'setup.name': 'ใส่ชื่อ', 'setup.add': 'เพิ่ม', 'setup.remove': 'เอา {name} ออก',
  'setup.roles': 'ไพ่ในสำรับ ({n})', 'setup.auto': 'ใช้ชุดแนะนำ', 'setup.fewer': 'ลด: {role}', 'setup.more': 'เพิ่ม: {role}',
  'setup.reveal': 'คนตายเปิดไพ่ให้ดู', 'setup.villagers': 'เติมให้เอง',

  'setup.cards': 'แจกไพ่แล้ว เริ่มคืนที่ 1', 'setup.cardsHint': 'สับไพ่ตามข้างบนแล้วแจกคนละใบ เดี๋ยวก็รู้ว่าใครเป็นใครตอนแต่ละบทบาทลืมตา',
  'setup.deal': 'ไม่มีไพ่? แจกในเครื่องนี้', 'setup.dealHint': 'ส่งมือถือวนรอบโต๊ะ แต่ละคนแอบดูบทบาทตัวเอง',

  'deal.pass': 'ส่งมือถือให้ {name}', 'deal.hold': '{name}: กดค้างไว้เพื่อดูบทบาท', 'deal.only': 'ระวังอย่าให้คนอื่นเห็นนะ',
  'deal.next': 'ซ่อนแล้ว ส่งต่อ', 'deal.last': 'ซ่อนแล้ว ส่งคืน', 'deal.count': '{a} จาก {b}',
  'deal.back': 'ส่งมือถือคืนคนคุมเกม', 'deal.backHint': 'หน้าถัดไปเห็นบทบาทของทุกคน',
  'deal.start': 'เราคือคนคุมเกม', 'deal.again': 'มีคนเห็นไพ่: แจกใหม่',

  'open.other': '{role} ลืมตา',
  'close.other': '{role} หลับตา',

  'meet.tap': 'แตะคนที่ลืมตา: {a} จาก {b}', 'meet.cub': 'คนไหนคือลูกหมาป่า?', 'meet.change': 'เปลี่ยน',
  'meet.one': 'มี {of} คน ทำทีละคน คนนี้คือคนที่ {nth}', 'meet.why': 'คืนนี้ไม่ต้องทำอะไร แค่ให้รู้ว่าเป็นใคร',
  'meet.unknown': 'ยังไม่รู้', 'meet.fix': 'ถ้าจะแก้บทบาทคืนนี้ กดย้อนกลับไปที่บทบาทนั้นแล้วแตะเปลี่ยน', 'meet.sides': 'เดี๋ยวก็รู้ว่าใครเป็นใคร ตอนแต่ละบทบาทลืมตาคืนนี้',

  'tab.now': 'ตอนนี้', 'tab.players': 'ผู้เล่น', 'tab.log': 'บันทึก',
  'top.night': 'คืนที่ {n}', 'top.day': 'วันที่ {n}', 'top.over': 'จบเกม', 'top.alive': 'รอด {n} คน',
  'top.undo': 'ย้อน', 'top.hide': 'ซ่อน', 'top.music': 'เพลง',
  'cover.hold': 'กดค้างเพื่อเปิด', 'cover.hint': 'เฉพาะคนคุมเกม',

  'night.sleep': 'ค่ำแล้ว ทุกคนหลับตา', 'night.sleepHint': 'รอจนทุกคนหลับตาสนิท เปิดเพลงช่วยกลบเสียงตอนคนชี้ได้',
  'night.begin': 'หลับตาครบแล้ว', 'night.next': 'ต่อไป', 'night.back': 'ย้อนกลับ', 'night.nobody': 'ไม่ได้เลือกใคร',
  'night.wake': 'คนที่ตื่น: {names}', 'night.which': 'คนที่ {nth} จาก {of} แตะไหล่ {name} ให้ตื่นคนเดียว',
  'night.dead': 'ตายไปแล้ว แต่พูดตามปกติแล้วรอสักพัก คนอื่นจะได้ไม่รู้',
  'wolves.first': 'หมาป่า ลืมตา มองหาพวกเดียวกัน แล้วชี้คนที่จะงับ',
  'wolves.cub': 'ลูกหมาป่า ยกมือ',
  'wolves.open': 'หมาป่า ลืมตา ชี้คนที่จะงับ', 'wolves.close': 'หมาป่า หลับตา',
  'wolves.sick': 'คืนนี้ฝูงป่วย เพราะงับชาวบ้านป่วยไป ส่ายหน้าบอกว่างับใครไม่ได้',
  'wolves.two': 'ลูกหมาป่าตายแล้ว ชูสองนิ้ว คืนนี้งับได้สองคน',
  'bodyguard.open': 'บอดี้การ์ด ลืมตา ชี้คนที่จะปกป้อง', 'bodyguard.close': 'บอดี้การ์ด หลับตา',
  'bodyguard.last': 'เลือก {name} ไม่ได้ เพิ่งปกป้องไปเมื่อคืน',
  'seer.open': 'หมอดู ลืมตา ชี้คนที่อยากส่อง', 'seer.close': 'หมอดู หลับตา',
  'seer.wolf': 'หมาป่า: พยักหน้า', 'seer.clean': 'ไม่ใช่หมาป่า: ส่ายหน้า',
  'seer.promoted': '{name} เคยเป็นลูกศิษย์ ตอนนี้เป็นหมอดูแล้ว คืนแรกแตะไหล่บอกด้วย',
  'witch.open': 'แม่มด ลืมตา นี่คือเหยื่อ ยกนิ้วโป้งถ้าจะชุบชีวิต หรือชี้คนที่จะวางยาพิษ', 'witch.close': 'แม่มด หลับตา',
  'witch.victim': 'ชี้ไปที่ {names}', 'witch.noVictim': 'คืนนี้ไม่มีใครโดนงับ ส่ายหน้าตอนพูดถึงเหยื่อ',
  'witch.heal': 'ชุบชีวิต {name}', 'witch.healUsed': 'ยาชุบชีวิตหมดแล้ว', 'witch.pass': 'ไม่ใช้ยา', 'witch.poison': 'วางยาพิษ', 'witch.poisonUsed': 'ยาพิษหมดแล้ว',

  'dawn.check': 'เช็กก่อนปลุกทุกคน', 'dawn.none': 'ยังไม่ได้ใส่', 'dawn.wolves': 'หมาป่า', 'dawn.heals': 'ชุบชีวิต {name}', 'dawn.poisons': 'วางยา {name}',
  'dawn.dies': 'ตาย: {names}', 'dawn.nobody': 'ไม่มีใครตาย', 'dawn.wake': 'ปลุกทั้งหมู่บ้าน',
  'day.open': 'เช้าแล้ว ทุกคนลืมตา', 'day.vote': 'โหวต', 'day.voteHint': 'แตะชื่อหนึ่งครั้งต่อหนึ่งมือที่ยก ถ้ารีบ แตะครั้งเดียวก็พอ',
  'day.less': 'ลดหนึ่งมือของ {name}', 'day.hands': '{name}: {n} มือ',
  'day.out': '{name} โดนโหวตออก', 'day.tie': 'เสมอ: ไม่มีใครออก', 'day.nobody': 'ไม่มีใครโดนโหวตออก', 'day.none': 'ไม่มีใคร',
  'shot.pick': '{name} ชี้ไปที่ใคร?', 'shot.fire': '{name} โดนยิง', 'shot.none': 'ไม่ยิง',
  'vote.night': 'เริ่มคืนที่ {n}', 'vote.end': 'ดูว่าใครชนะ',
  'over.roles': 'ใครเป็นใคร', 'over.again': 'คนเดิม เกมใหม่', 'over.copy': 'ก๊อปเรื่องราวทั้งหมด', 'over.copied': 'ก๊อปแล้ว',

  'mind.sick': 'หมาป่างับชาวบ้านป่วยไป คืนหน้างับใครไม่ได้', 'mind.cub': 'ลูกหมาป่าตายแล้ว คืนหน้างับได้สองคน',
  'mind.ghost': '{name} (ผีโหวต) ตายแล้ว แต่ยกมือได้หนึ่งครั้งในโหวตรอบหน้า',
  'mind.promoted': '{name} รับช่วงเป็นหมอดูแล้ว', 'mind.guard': '{guard} (บอดี้การ์ด) เลือก {name} ซ้ำคืนนี้ไม่ได้',
  'mind.potionsNone': '{name} (แม่มด) ยาหมดแล้ว', 'mind.potionsPoison': '{name} (แม่มด) เหลือแค่ยาพิษ', 'mind.potionsHeal': '{name} (แม่มด) เหลือแค่ยาชุบชีวิต',
  'mind.prince': '{name} คือเจ้าชาย รอดโหวตครั้งแรก', 'mind.princeUsed': '{name} (เจ้าชาย) ใช้สิทธิ์รอดไปแล้ว',

  'players.sides': 'หมาป่า {w} คนอื่น {o} ถ้าเท่ากันเมื่อไหร่หมาป่าชนะ', 'players.tap': 'แตะผู้เล่นเพื่อจดโน้ตหรือแก้ไข',
  'players.night': 'คืนที่ {n}', 'players.day': 'วันที่ {n}',
  'how.wolves': 'โดนงับ', 'how.poison': 'ยาพิษ', 'how.vote': 'โดนโหวต', 'how.shot': 'โดนยิง', 'how.left': 'ออกจากเกม',
  'sheet.note': 'โน้ต', 'sheet.notePlace': 'อ้างว่าเป็นหมอดู โทษบีตลอด', 'sheet.role': 'แก้บทบาท', 'sheet.left': 'ต้องออกจากเกม', 'sheet.leftHint': 'นับว่าออกแล้ว ไม่มีพลังไหนทำงาน',
  'sheet.back': 'ให้กลับมามีชีวิต', 'sheet.close': 'เสร็จ', 'sheet.locked': 'จัดการเรื่องยิงให้เสร็จก่อน หรือกดย้อน',
  'log.empty': 'ยังไม่มีอะไรเกิดขึ้น',
  'fix.role': 'แก้ไข: {name} เป็น{to} ไม่ใช่{from}', 'fix.back': 'แก้ไข: {name} ยังมีชีวิตอยู่',
  'left': '{name} ออกจากเกมแล้ว', 'quit': 'จบเกมนี้', 'quit.sure': 'แตะอีกครั้งเพื่อจบ',
};

export function m(key, vars = {}) {
  let s = (getLang() === 'th' && TH[key]) || EN[key] || key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

// An engine announcement or history line in the current language. The engine says "removed by the host",
// which would sound like a punishment when a moderator reads it out about someone who had to go home.
export function line(text) {
  const out = /^(.+?)(?: \([^)]+\))? was removed by the host\.(?: They were a (.+)\.)?$/.exec(text);
  if (!out) return tr(text);
  const role = Object.values(ROLES).find((r) => r.name === out[2]);
  return m('left', { name: out[1] }) + (role ? ` (${t(`role.${role.id}`)})` : '');
}
