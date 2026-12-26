// The funny narrator: short lines the moderator reads out, in English and Thai.
// PUBLIC lines are read in front of everyone during the game, so they may only joke about what the plain
// announcement already says. A night death never hints at how, "nobody died" never hints at why, and nothing
// hints at a role. SECRET lines name roles and causes: they are for the end of the game only.
// {a} did it, {b} is who it was done to.
import { getLang } from '../../js/i18n.js';
import { parseLine } from '../../js/ui/fx.js';

export const PUBLIC = ['nightfall', 'death', 'quiet', 'voted', 'spared', 'prince', 'shot', 'bow', 'jester', 'winVillage', 'winWolves', 'winJester'];

export const TALES = {
  en: {
    nightfall: ['The moon comes up. Somewhere, a dog decides this is not its problem.', 'The village locks its doors. The windows, as usual, are forgotten.', 'It is a dark night. The lamp budget was spent on cheese.',
      'The owl hoots twice. The second one sounds sarcastic.', 'Everyone says goodnight a little too politely.', 'The fog rolls in, sees the village, and thinks about rolling out again.'],
    death: ['{b} heard a noise and went to look. Everybody knows not to go and look.', '{b} had plans for today. The plans are cancelled.', '{b} always said mornings would be the death of them. Close.',
      '{b} is late for breakfast. Very, very late.', 'The good news is that {b} owes nobody money anymore.', '{b} left behind one shoe, half a sandwich and a lot of questions.'],
    quiet: ['The village counts itself twice. All here. Someone is almost disappointed.', 'The gravedigger puts the shovel back and sighs.', 'Everyone wakes up alive, which is the best way to wake up.',
      'No screaming at all. The rooster feels upstaged.', 'The village celebrates by being suspicious of everyone anyway.'],
    voted: ['{b} asks for a recount. The village asks for a rope.', '{b} gives a moving speech. It moves nobody.', 'Democracy has spoken, and it said {b}.',
      '{b} is shown the door, then the gate, then the ditch.', 'The village thanks {b} for their time and wishes them luck in the afterlife.'],
    spared: ['After a long debate, the village agrees to disagree and have lunch.', 'So many accusing fingers, and not one good point.', 'The village forms a committee. The committee does nothing.',
      'Everyone goes home, sure that it was somebody else.', 'The rope goes back in the shed.'],
    prince: ['{b} opens their coat. There is a crown. This is awkward.', 'It turns out {b} owns the village, the rope and the tree.', 'Everyone who voted for {b} is suddenly very interested in the ground.'],
    shot: ['{a} says "if I go, you go" and, for once, means it.', '{a} never could leave a party quietly. Sorry, {b}.', '{a} has one arrow and one grudge, and {b} is standing right there.', '{b} was only there for the snacks.'],
    bow: ['{a} looks around, sighs, and decides that nobody here is worth the arrow.', '{a} takes aim, remembers their manners, and stops.', '{a} keeps the arrow. It was a birthday present.'],
    jester: ['{b} is laughing. Why is {b} laughing?', '{b} takes a bow. The village takes a while to work it out.', '{b} would like to thank everyone who voted.'],
    winVillage: ['The village is safe. The property prices are not.', 'The last howl fades. The village argues about who gets the credit.', 'They did it, mostly by shouting at each other.'],
    winWolves: ['The wolves would like to thank the village for doing so much of the work.', 'The village is under new management. The new management is hungry.', 'It was a lovely village. It was also delicious.'],
    winJester: ['One of them wanted to be thrown out, and the village was happy to help.', 'The village voted for a clown. It happens.', 'Best joke of the night, and the village was the punchline.'],
    // the end of the game: everything comes out
    protect: ['{a} stood guard outside {b}\'s door all night, mostly by napping on it.', '{a} followed {b} home, for safety. It was not creepy at all.', '{a} spent the night under {b}\'s bed, just in case.', '{a} told every shadow near {b} to move along.'],
    protectSelf: ['{a} thought hard about who deserved protecting, and chose {a}.', '{a} locked the door, sat behind it and called it work.'],
    attack: ['{a} picked {b} off the menu.', '{a} went round to {b}\'s for a late dinner. {b} was the dinner.', '{a} drew straws, and {b} was somehow the straw.', '{a} agreed on {b} without saying a word, which is more than the village ever managed.'],
    attackNone: ['The wolves stared at each other until it got light. Nobody ate.', 'The wolves could not agree, and went to bed hungry.'],
    sick: ['The wolves stayed in with a bucket. The last meal was a mistake.', 'The wolves groaned all night. Always check what you eat.'],
    guardSaved: ['The teeth met a shield. {b} slept through all of it.', '{b} lives, thanks to one very stubborn Bodyguard.', '{b} was one shield away from being breakfast.'],
    checkWolf: ['{a} looked into the crystal ball, saw {b}, and saw far too much fur.', '{a} checked on {b}. Big eyes, big ears, big problem.', '{a} found out what {b} really is and had to sit in a room full of people about it.'],
    checkClean: ['{a} spied on {b} all night and learned only that they snore.', '{a} looked into the crystal ball. {b} is painfully normal.', '{a} checked {b}: not a wolf, just like that.'],
    heal: ['{a} poured something green into {b}. It worked, and nobody asked what it was.', '{a} brought {b} back with one potion and a stern look.', '{b} was gone for a minute there. {a} did not allow it.'],
    healSelf: ['{a} drank their own medicine, which is the best review a potion can get.', '{a} came back from the edge, annoyed about the wasted potion.'],
    poison: ['{a} invited {b} for soup. Never trust the soup.', '{a} slipped something into {b}\'s tea. It was not sugar.', '{a} had a bad feeling about {b}, and a bottle to go with it.'],
    died: ['{b} did not make it to breakfast.', 'And that was that for {b}.', '{b} became a cautionary tale.'],
    left: ['{b} remembered something on the stove and left town.'],
  },
  th: {
    nightfall: ['พระจันทร์ขึ้นแล้ว หมาแถวนี้ตัดสินใจว่าไม่ใช่เรื่องของมัน', 'ทั้งหมู่บ้านล็อกประตูแน่นหนา แต่ลืมหน้าต่างเหมือนเดิม', 'คืนนี้มืดตึ๊ดตื๋อ งบค่าตะเกียงหมดไปกับหมูกระทะ',
      'นกฮูกร้องสองที ทีที่สองฟังดูประชด', 'ทุกคนบอกฝันดีกันสุภาพผิดปกติ', 'หมอกลอยเข้ามา เห็นหมู่บ้านนี้แล้วคิดจะลอยกลับ'],
    death: ['{b} ได้ยินเสียงแปลกๆ เลยออกไปดู ใครๆ ก็รู้ว่าห้ามออกไปดู', '{b} มีนัดวันนี้ ยกเลิกหมดแล้วนะ', '{b} เคยบ่นว่าตื่นเช้าแล้วจะตาย ก็เกือบถูก',
      '{b} มากินข้าวเช้าสาย สายมาก สายตลอดไป', 'ข่าวดีคือ {b} ไม่ต้องใช้หนี้ใครแล้ว', '{b} ทิ้งไว้แค่รองเท้าข้างเดียว ข้าวเหนียวครึ่งห่อ กับคำถามเต็มไปหมด'],
    quiet: ['นับหัวกันสองรอบ อยู่ครบ บางคนแอบผิดหวัง', 'สัปเหร่อถอนหายใจ แล้วเก็บจอบเข้าที่', 'ทุกคนตื่นมาแบบยังมีลมหายใจ ดีที่สุดแล้วสำหรับการตื่นนอน',
      'เช้านี้ไม่มีใครกรี๊ด ไก่ขันแล้วไม่มีคนสนใจ', 'หมู่บ้านฉลองด้วยการระแวงกันเองต่อไป'],
    voted: ['{b} ขอนับคะแนนใหม่ หมู่บ้านขอเชือก', '{b} พูดซึ้งมาก แต่ไม่มีใครซึ้งด้วย', 'ประชาธิปไตยพูดแล้ว และพูดว่า {b}',
      'เชิญ {b} ออกทางประตู แล้วก็ทางรั้ว แล้วก็ลงคู', 'หมู่บ้านขอบคุณ {b} ที่สละเวลา ขอให้โชคดีในชาติหน้า'],
    spared: ['เถียงกันยาวมาก สรุปว่าไปกินข้าวดีกว่า', 'ชี้นิ้วกันทั้งวัน ไม่มีเหตุผลดีๆ สักข้อ', 'หมู่บ้านตั้งคณะกรรมการ แล้วคณะกรรมการก็ไม่ทำอะไร',
      'ทุกคนแยกย้ายกลับบ้าน มั่นใจว่าเป็นคนอื่น', 'เก็บเชือกเข้าโรงเก็บของเหมือนเดิม'],
    prince: ['{b} เปิดเสื้อคลุม มีมงกุฎ บรรยากาศกร่อยทันที', 'ปรากฏว่า {b} เป็นเจ้าของหมู่บ้าน เชือก และต้นไม้ต้นนั้นด้วย', 'คนที่โหวต {b} ก้มมองพื้นกันหมด พื้นน่าสนใจขึ้นมาทันที'],
    shot: ['{a} บอกว่า "ถ้าเราไป เธอก็ต้องไป" แล้วก็ทำจริงด้วย', '{a} ไม่เคยกลับจากงานเลี้ยงเงียบๆ อยู่แล้ว โทษทีนะ {b}', '{a} มีลูกธนูหนึ่งดอก ความแค้นหนึ่งเรื่อง และ {b} ดันยืนอยู่ตรงนั้น', '{b} แค่มากินขนมเอง'],
    bow: ['{a} มองรอบวง ถอนหายใจ แล้วคิดว่าไม่มีใครคุ้มลูกธนูเลย', '{a} เล็งแล้ว นึกถึงมารยาทได้ เลยหยุด', '{a} เก็บลูกธนูไว้ เป็นของขวัญวันเกิดนะ'],
    jester: ['{b} หัวเราะ เดี๋ยวนะ {b} หัวเราะทำไม', '{b} โค้งคำนับ หมู่บ้านใช้เวลาสักพักกว่าจะเข้าใจ', '{b} ขอขอบคุณทุกคนที่โหวตให้'],
    winVillage: ['หมู่บ้านปลอดภัยแล้ว แต่ราคาที่ดินไม่รอด', 'เสียงหอนสุดท้ายจางไป หมู่บ้านเริ่มเถียงกันว่าใครเก่งสุด', 'ทำสำเร็จจนได้ ด้วยการตะโกนใส่กันเป็นหลัก'],
    winWolves: ['หมาป่าขอขอบคุณชาวบ้าน ที่ช่วยทำงานให้ตั้งเยอะ', 'หมู่บ้านเปลี่ยนผู้บริหารแล้ว ผู้บริหารใหม่กำลังหิว', 'เป็นหมู่บ้านที่น่ารักมาก แล้วก็อร่อยมากด้วย'],
    winJester: ['มีคนอยากโดนไล่ออก และหมู่บ้านก็จัดให้ด้วยความยินดี', 'หมู่บ้านโหวตเลือกตัวตลก เรื่องแบบนี้เกิดขึ้นได้', 'มุกเด็ดที่สุดของคืนนี้ และหมู่บ้านคือตัวมุก'],
    protect: ['{a} เฝ้าหน้าประตูบ้าน {b} ทั้งคืน ด้วยการนอนหลับทับประตู', '{a} เดินตาม {b} กลับบ้านเพื่อความปลอดภัย ไม่ได้น่ากลัวเลยจริงๆ', '{a} นอนใต้เตียง {b} ทั้งคืน เผื่อไว้ก่อน', '{a} ไล่เงาทุกเงาที่เข้าใกล้ {b}'],
    protectSelf: ['{a} คิดอยู่นานว่าใครควรได้รับการปกป้อง แล้วก็เลือกตัวเอง', '{a} ล็อกประตู นั่งพิงไว้ แล้วเรียกว่าทำงาน'],
    attack: ['{a} เปิดเมนูแล้วจิ้มที่ {b}', '{a} แวะไปกินมื้อดึกบ้าน {b} โดยมี {b} เป็นมื้อดึก', '{a} จับไม้สั้นไม้ยาวกัน แล้ว {b} ดันเป็นไม้', '{a} ตกลงกันที่ {b} โดยไม่ต้องพูดสักคำ เก่งกว่าทั้งหมู่บ้านรวมกัน'],
    attackNone: ['ฝูงหมาป่านั่งจ้องหน้ากันจนเช้า ไม่มีใครได้กินอะไร', 'ฝูงหมาป่าตกลงกันไม่ได้ เลยเข้านอนทั้งที่ท้องร้อง'],
    sick: ['ฝูงหมาป่านอนกอดถังทั้งคืน มื้อก่อนไม่น่ากินเลย', 'ฝูงหมาป่าครางโอดโอยทั้งคืน คราวหน้าดูของก่อนกินนะ'],
    guardSaved: ['เขี้ยวเจอโล่เข้าเต็มๆ ส่วน {b} หลับไม่รู้เรื่อง', '{b} รอดเพราะบอดี้การ์ดหัวดื้อคนหนึ่ง', '{b} ห่างจากการเป็นมื้อเช้าแค่โล่อันเดียว'],
    checkWolf: ['{a} ส่องลูกแก้ว เห็น {b} แล้วก็เห็นขนเยอะเกินไป', '{a} แอบดู {b} ตาโต หูโต ปัญหาก็โต', '{a} รู้แล้วว่า {b} เป็นอะไร แล้วต้องมานั่งทำหน้านิ่งกลางวง'],
    checkClean: ['{a} แอบดู {b} ทั้งคืน ได้รู้แค่ว่านอนกรน', '{a} ส่องลูกแก้วแล้ว {b} ธรรมดาจนน่าเบื่อ', '{a} ส่อง {b} แล้ว ไม่ใช่หมาป่า จบ'],
    heal: ['{a} กรอกอะไรเขียวๆ ใส่ปาก {b} ได้ผลด้วย ไม่มีใครกล้าถามว่าคืออะไร', '{a} พา {b} กลับมาด้วยยาหนึ่งขวดกับสายตาดุๆ', '{b} ไปแล้วแป๊บนึง แต่ {a} ไม่อนุญาต'],
    healSelf: ['{a} กินยาตัวเอง รีวิวที่ดีที่สุดเท่าที่ยาจะได้รับ', '{a} กลับมาจากปากเหว แล้วบ่นเสียดายยา'],
    poison: ['{a} ชวน {b} มากินซุป อย่าไว้ใจซุป', '{a} แอบใส่อะไรลงในชาของ {b} ไม่ใช่น้ำตาลนะ', '{a} รู้สึกไม่ดีกับ {b} แล้วบังเอิญมีขวดพอดี'],
    died: ['{b} ไม่ได้ตื่นมากินข้าวเช้า', 'แล้วเรื่องของ {b} ก็จบลงตรงนั้น', '{b} กลายเป็นนิทานสอนใจ'],
    left: ['{b} นึกได้ว่าลืมปิดเตา เลยออกจากเมืองไป'],
  },
};

// The nth line of a kind in this game. The seed is fixed per game, so a line stays the same when the screen
// is redrawn, the next one is always a different one, and asking for another way moves on by one.
export function tale(kind, { a = '', b = '' } = {}, { seed = 0, n = 0 } = {}) {
  const list = TALES[getLang()]?.[kind] ?? TALES.en[kind];
  const start = [...kind].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, seed);
  return list[(start + n) % list.length].replaceAll('{a}', a).replaceAll('{b}', b);
}

// The joke that goes with a public announcement, from the announcement alone, or null.
const KIND = { night: 'death', calm: 'quiet', vote: 'voted', tie: 'spared', prince: 'prince', shot: 'shot', spared: 'bow', jester: 'jester' };
export function publicTale(text, at) {
  const e = parseLine(text);
  const kind = KIND[e.type];
  return kind ? tale(kind, { a: e.by ?? e.name, b: e.name }, at) : null;
}
