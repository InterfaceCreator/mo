// Королевский замок 🏰 — жители и дела в комнатах дворца (мир — castle.js, задания короля — castleplay.js).
// Жители (у каждого свой распорядок, с каждым можно поговорить 💬):
//   👸 королева Василиса — гуляет из тронного зала во двор к фонтану; раз в день дарит корону 👑;
//   👧 принцесса Забава — играет во дворе; каждый день теряет куклу 🪆 — найди и принеси;
//   👨‍🍳 повар Пончик — ходит между печью, столом и столовой;
//   🛡️ сэр Ланс — обходит дозором крепостную стену (наверху!);
//   🃏 шут Гоша — жонглирует у фонтана и шутит; 💂 два стражника у моста;
//   🦉 библиотекарь Мудрослав — загадывает загадки (верный ответ — корона 👑).
// Дела в комнатах: 🍗 обед в столовой (бегаешь быстрее), 🥞 блинчики на кухне, 🗡️ чучело в оружейной,
//   🗣️ говорящие доспехи, 🛌 сон на королевской кровати (день ↔ ночь), 🧸 сундук с игрушками, 🐴 лошадка-качалка,
//   🥁 барабан на чердаке, 🔮 хрустальный шар волшебника (подсказки), 🔭 телескоп (ночью — падающая звезда).
import { T, scene, group, box, mat } from './engine.js';
import { solid, addCollider, onLevelReset } from './world.js';
import { makeLabel, puff, confetti, arc } from './fx.js';
import { buildHero, animateHero } from './hero.js';
import { dressHero } from './clothes.js';
import { runSleepScreen, getDayPhase } from './daynight.js';
import { PAL, ROOMS, GOLD, RED, castleSave, today, V3, near, label, addCrowns, addCrownsDaily } from './castlecore.js';

const f2 = PAL.f2, f3 = PAL.f3;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- жители: внешность, где живут, маршрут (точки [x, z, ждать сек]), что говорят ----------
const FOLK = {
  queen: { name: '👸 Королева Василиса', y: 0, look: { skin: 0xf6d0b0, shirt: 0x9b3fd8, pants: 0x9b3fd8, shoes: 0xffd23f, sole: 0xc8a020, hair: 0xe8c45a, hairHi: 0xfff0b0, style: 'long', cheeks: true }, wear: { hat: 'tiara', cape: 'cape_royal' },
    route: [[-3, -97, 4], [-3, -86, 0], [0, -82.5, 0], [0, -78.5, 0], [-6, -72, 0], [-8, -63, 6], [-6, -72, 0], [0, -78.5, 0], [0, -82.5, 0], [-3, -86, 0]], spd: 1.5,
    say: ['Какой чудесный день! Ты уже был у фонтана?', 'Король Добрыня очень строгий, но добрый. Выполни его задания!', 'Наш повар печёт самые вкусные блинчики в королевстве 🥞', 'Говорят, привидение Кузя любит чердак…'] },
  princess: { name: '👧 Принцесса Забава', y: 0, kid: true, look: { skin: 0xffdcc0, shirt: 0xff7ac8, pants: 0xff7ac8, shoes: 0xffffff, sole: 0xff7ac8, hair: 0xf2c24a, hairHi: 0xffe08a, style: 'long', cheeks: true }, wear: { hat: 'tiara' },
    play: { x0: -9, x1: 9, z0: -62, z1: -55 }, spd: 2.6, say: ['Давай играть! Догоняй!', 'Я хочу стать рыцарем, как ты!', 'Шут Гоша самый смешной!'] },
  cook: { name: '👨‍🍳 Повар Пончик', y: 0, look: { skin: 0xf8d0ae, shirt: 0xffffff, pants: 0x3a3a44, shoes: 0x2b1a10, sole: 0x111111, hair: 0x6a3a1a, hairHi: 0x8a5a2a, style: 'crop', apron: 0xffffff, beard: 0x6a3a1a }, wear: { hat: 'beanie' },
    route: [[-20.5, -101.2, 5], [-14, -100.4, 4], [-15.5, -96, 0], [-15.5, -91.5, 0], [-12, -91.5, 4], [-15.5, -91.5, 0], [-15.5, -96, 0]], spd: 1.4,
    say: ['Хочешь печь блинчики? Подойди к столу на кухне — жми 🥞!', 'Пироги в печке — для дракончика Огонька. Он их обожает!', 'Королевский обед в столовой — бегаешь как ветер!'] },
  knight: { name: '🛡️ Сэр Ланс', y: 11, look: { skin: 0xf2c29a, shirt: 0xb8bcc8, pants: 0x9aa0ac, shoes: 0x6a6f7a, sole: 0x3a3f48, hair: 0x2a1a10, hairHi: 0x4a2a1a, style: 'crop' }, wear: { hat: 'k_helmet', cape: 'cape_knight' },
    route: [[-27, -49.5, 3], [27, -49.5, 3]], spd: 1.7,
    say: ['Слежу, чтобы в замок не пробрались… гуси!', 'На турнире целься в кольцо, когда оно совсем рядом!', 'С Главной башни видно всю базу. А горка оттуда — прямо в ров!'] },
  jester: { name: '🃏 Шут Гоша', y: 0, look: { skin: 0xffd9b8, shirt: 0x2fbf4a, pants: 0xd8261a, shoes: 0xffd23f, sole: 0xd8261a, hair: 0xff8a1a, hairHi: 0xffb060, style: 'crop' }, wear: { hat: 'jester' },
    at: [6.5, -61.5], juggle: true,
    say: ['Что делает дракон, когда замёрз? Чихает огнём — апчхи! — и сразу тепло! 🔥',
      'Знаешь, кто громче всех храпит в замке? Король! Хр-р-р… Даже флаги на башнях дрожат! 👑😴',
      'Гуси во дворе сторожат яйца. А я сторожу свой нос — вот он, на месте! 👃😄',
      'Смотри фокус! Раз-два-три… у меня в колпаке — ещё один колпак! 🎩',
      'Привидение Кузя боится только щекотки! Защекочешь — сразу станет видно! 👻',
      'Я надел два сапога на одну ногу — и поскакал на одной ножке через весь двор! 🥾',
      'Повар испёк такой большой блин, что мы им накрылись, как одеялом! 🥞',
      'Почему рыцарь гремит? Он не гремит — он так здоровается! Дзынь-дзынь! 🛡️',
      'По секрету: барабан на чердаке любит число пять! Бум-бум-бум-бум-бум… и что-то скрипит 🥁🤫',
      'Я один раз заблудился в лабиринте и нашёл там клубничку! Даже две! 🍓'] },
  guardL: { name: '💂 Стражник', y: 0, look: { skin: 0xf2c29a, shirt: 0xc8262b, pants: 0x1d1d23, shoes: 0x1d1d23, sole: 0x111111, hair: 0x2a1a10, hairHi: 0x2a1a10, style: 'crop' }, wear: { hat: 'k_helmet' }, at: [-4.6, -38.4], face: 0,
    say: ['Проходи, юный рыцарь! Король ждёт в тронном зале.', 'Рычаг моста — во дворе, справа от ворот.'] },
  guardR: { name: '💂 Стражник', y: 0, look: { skin: 0xe8b48a, shirt: 0xc8262b, pants: 0x1d1d23, shoes: 0x1d1d23, sole: 0x111111, hair: 0x1d1410, hairHi: 0x3a2a20, style: 'crop' }, wear: { hat: 'k_helmet' }, at: [4.6, -38.4], face: 0,
    say: ['Стою на посту! Не отвлекай… ну ладно, привет! 👋', 'На ярмарке продают пироги для дракончика.'] },
  librarian: { name: '🦉 Мудрослав', y: f2, look: { skin: 0xf6d0b0, shirt: 0x3a6fd8, pants: 0x2b2b3a, shoes: 0x2b1a10, sole: 0x111111, hair: 0xd8d8d8, hairHi: 0xf0f0f0, style: 'crop', beard: 0xeeeeee }, wear: { glasses: 'round' }, at: [-20.5, -96.2], face: Math.PI / 2 },
};
const RIDDLES = [
  ['Зимой и летом одним цветом. Что это?', ['🎄 Ёлка', '🍎 Яблоко', '☀️ Солнце'], 0],
  ['Сидит дед, во сто шуб одет. Кто его раздевает, тот слёзы проливает.', ['🥕 Морковка', '🧅 Лук', '🥔 Картошка'], 1],
  ['Не лает, не кусает, а в дом не пускает.', ['🐶 Собака', '🔒 Замок', '🚪 Окно'], 1],
  ['Висит груша — нельзя скушать.', ['💡 Лампочка', '🍐 Груша', '🎈 Шарик'], 0],
  ['Без рук, без ног, а ворота отворяет.', ['🌬️ Ветер', '🐱 Кошка', '🐉 Дракон'], 0],
  ['Что можно увидеть с закрытыми глазами?', ['🌈 Радугу', '💭 Сон', '🌙 Луну'], 1],
  ['У кого есть шляпа, но нет головы, и одна нога без сапога?', ['🍄 Гриб', '🎩 Фокусник', '🦩 Фламинго'], 0],
  ['Сколько лап у двух котят?', ['4', '6', '8'], 2],
  ['Кто ходит утром на четырёх лапах, днём на двух… а в замке — на коне?', ['🛡️ Рыцарь', '🐔 Курица', '🐸 Лягушка'], 0],
];
// где теряется кукла принцессы
const DOLL_SPOTS = [[-21, 0, -97, 'на кухне'], [-12, 0, -84, 'в столовой'], [20, 0, -101, 'в оружейной'], [-11, f2, -104, 'в библиотеке'], [-20, f2, -91, 'в спальне'],
  [2, f3, -104, 'на чердаке'], [20, f3, -84, 'в обсерватории'], [-20, f3, -84, 'у волшебника'], [-28, 0, -100, 'во дворе у гусей'], [28, 0, -60, 'во дворе у лестницы на стену']];
const SPOT = {                                                   // дела в комнатах: где кнопка (x, y, z, радиус)
  feast: [-15.4, 0, -90.6, 1.8], pancake: [-14, 0, -100.7, 2], dummy: [15.5, 0, -99.4, 2.4], armor: [10.4, 0, -91.2, 1.9],
  sleep: [-12.9, f2, -88, 2], toys: [-10.5, f2, -91.2, 1.8], horse: [-3, f3, -98.4, 2], drum: [5, f3, -85.4, 1.9],
  ball: [-11, f3, -102, 2.2], scope: [17, f3, -99.6, 2.6],
};

let fs = null;
onLevelReset(() => { fs = null; });

export function buildFolk(g, save) {
  const cs = castleSave(save);
  fs = { g, t: 0, folk: [], riddle: Math.floor(Math.random() * RIDDLES.length), pancakes: [], dummyHits: 0, dummyT: 0, doll: null };
  for (const [id, F] of Object.entries(FOLK)) {
    const root = group(g); root.userData.dynamic = true;
    const m = buildHero(root, F.look); dressHero(m, F.wear || {});
    if (F.kid) m.root.scale.setScalar(0.8);
    const st0 = F.route ? F.route[0] : F.play ? [rnd(F.play.x0, F.play.x1), rnd(F.play.z0, F.play.z1)] : F.at;
    root.position.set(st0[0], F.y, st0[1]); root.rotation.y = F.face ?? 0;
    const lb = makeLabel(3.2, 0.8); lb.position.y = (F.kid ? 2.9 : 3.5); root.add(lb); lb.userData.set(F.name, { color: '#ffe0c0' });
    const n = { id, F, root, m, k: 0, wait: rnd(0, 2), target: null, speed: 0 };
    if (F.juggle) { n.balls = [0xff3b3b, 0xffd23f, 0x3fa7ff].map(c => { const b = box(root, 0.25, 0.25, 0.25, c, 0, 3, 0.5, { shadow: false }); return b; }); }
    fs.folk.push(n);
  }
  // кухня: тарелка для блинчиков; оружейная: соломенное чучело; волшебник: хрустальный шар
  box(g, 1, 0.06, 1, 0xffffff, -12.6, 1.03, -103, { shadow: false });
  fs.plate = V3(-12.6, 1.06, -103);
  const dm = group(g, 15.5, 0, -101); dm.userData.dynamic = true;
  box(dm, 0.25, 1.4, 0.25, 0x6a3f1e, 0, 0.7, 0); box(dm, 0.9, 1.1, 0.6, 0xe8c44a, 0, 1.9, 0); box(dm, 0.6, 0.6, 0.6, 0xf2d25e, 0, 2.75, 0); box(dm, 1.8, 0.2, 0.2, 0x6a3f1e, 0, 2.1, 0); box(dm, 0.5, 0.5, 0.06, RED, 0, 1.95, 0.32, { shadow: false });
  addCollider({ x0: 15, x1: 16, y0: 0, y1: 2.6, z0: -101.4, z1: -100.6 });
  fs.dummy = dm;
  solid(g, 0.9, 1.1, 0.9, 0x4a3fa8, -11, f3, -103.5); const ball = new T.Mesh(new T.SphereGeometry(0.55, 14, 12), new T.MeshLambertMaterial({ color: 0xbfe0ff, emissive: 0x6a5aff, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 })); ball.position.set(-11, f3 + 1.65, -103.5); ball.userData.dynamic = true; g.add(ball); fs.ball = ball;
  // кукла принцессы, если сегодня потерялась и ещё не найдена
  ensureDoll(cs);
}
function ensureDoll(cs) {
  const D = cs.doll;
  if (fs.doll) { fs.doll.parent?.remove(fs.doll); fs.doll = null; }
  if (!D || D.day !== today() || D.found) return;
  const [x, y, z] = DOLL_SPOTS[D.spot];
  const d = group(fs.g, x, y, z); d.userData.dynamic = true;
  box(d, 0.4, 0.5, 0.3, 0xff7ac8, 0, 0.45, 0); box(d, 0.35, 0.35, 0.35, 0xffdcc0, 0, 0.9, 0); box(d, 0.4, 0.15, 0.38, 0xf2c24a, 0, 1.12, 0); box(d, 0.5, 0.2, 0.36, 0xff7ac8, 0, 0.2, 0);
  fs.doll = d; fs.dollAt = [x, y, z];
}

// ---------- кнопки ----------
const at = (p, s) => near(p, s[0], s[2], s[3]) && Math.abs(p.y - s[1]) < 1.6;
export function folkItems(hero, save) {
  if (!fs || hero.climb) return [];
  const p = hero.pos, out = [];
  const who = nearFolk(p); if (who) out.push({ id: 'g_castle_folk_' + who.id, icon: '💬' });
  for (const [k, s] of Object.entries(SPOT)) if (at(p, s)) out.push({ id: 'g_castle_do_' + k, icon: { feast: '🍗', pancake: '🥞', dummy: '🗡️', armor: '🗣️', sleep: '🛌', toys: '🧸', horse: '🐴', drum: '🥁', ball: '🔮', scope: '🔭' }[k] });
  return out;
}
function nearFolk(p) {
  let best = null, bd = 2.8;
  for (const n of fs.folk) { const q = n.root.position, d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd && Math.abs(p.y - q.y) < 1.8) { bd = d; best = n; } }
  return best;
}

// ---------- действия ----------
// ctx: { toast, SFX, persist, coins(n), talk(title, line, opts), mama, carrying, sleepDone(toNight) }
export function folkUse(act, hero, save, ctx) {
  if (!fs) return;
  const { toast, SFX } = ctx, cs = castleSave(save), p = hero.pos, he = ctx.mama ? 'а' : '';
  if (act.startsWith('folk_')) {
    const n = fs.folk.find(q => q.id === act.slice(5)); if (!n) return;
    n.talkT = 4; n.root.rotation.y = Math.atan2(p.x - n.root.position.x, p.z - n.root.position.z);   // повернулся к герою
    return talkTo(n, cs, ctx);
  }
  const what = act.slice(3);
  if (what === 'feast') {
    if ((cs.feastAt || 0) + 120000 > Date.now()) { toast('🍗 Ты уже сыт' + he + '!<small>следующий обед — через пару минут</small>'); return; }
    cs.feastAt = Date.now(); ctx.persist();
    hero.climb = { t: 1, dur: 1e9, face: 0, seat: true, ride: () => V3(-15.4, 0.55, -89.4), exit: V3(0, 0.5, -1.5) }; hero.relax = true; hero.sit = true;
    hero.boostT = 90; SFX.coins?.(); for (const e of ['🍗', '🥗', '🍰']) puff(e, V3(-15.4 + rnd(-1, 1), 1.8, -87.5), { size: 1.1, rise: 1 });
    toast('🍗 Королевский обед! Ням-ням!<small>полторы минуты бегаешь быстрее · встать — джойстик или прыжок</small>');
    return;
  }
  if (what === 'pancake') {
    if ((cs.pancakeAt || 0) + 300000 > Date.now()) { toast('🥞 Повар: «Хватит пока блинов! Приходи через пару минут»'); return; }
    if (fs.flip) return;
    const k = fs.pancakes.length, m = box(fs.g, 0.8, 0.12, 0.8, 0xe8b860, -14, 1.1, -102.6); m.userData.dynamic = true;
    fs.flip = true; SFX.swish();
    arc(m, V3(-14, 1.2, -102.6), V3(fs.plate.x, fs.plate.y + 0.07 + k * 0.13, fs.plate.z), 0.7, 2.2, () => {
      fs.flip = false; fs.pancakes.push(m); SFX.pop(); m.rotation.y = rnd(-0.3, 0.3);
      if (fs.pancakes.length >= 5) {
        cs.pancakeAt = Date.now(); cs.pancakes = (cs.pancakes || 0) + 1; ctx.persist(); const won = addCrownsDaily(save, 'pancake', 10, 80); SFX.fanfare();
        confetti(fs.plate.clone().setY(2), 40); toast(`🥞 Пять блинчиков! Повар Пончик: «Молодец! ${won ? `Держи ${won} 👑!` : 'Завтра будут ещё короны!'}»`);
        setTimeout(() => { if (!fs) return; for (const q of fs.pancakes) q.parent?.remove(q); fs.pancakes.length = 0; }, 3000);
      } else toast(`🥞 Оп! Блинчик на тарелке: ${fs.pancakes.length} из 5`);
    });
    return;
  }
  if (what === 'dummy') {
    fs.dummyHits++; fs.dummyT = 3; fs.wobble = 1; SFX.kick(); puff(pick(['💥', '⭐', '💫']), V3(15.5, 2.4, -100.4), { size: 1 });
    if (fs.dummyHits >= 10) {
      fs.dummyHits = 0; const fresh = (cs.dummyAt || 0) + 180000 < Date.now();
      const won = fresh ? addCrownsDaily(save, 'dummy', 5, 50) : 0; if (fresh) { cs.dummyAt = Date.now(); ctx.persist(); }
      SFX.fanfare(); toast(`🗡️ Десять ударов! Сильн${ctx.mama ? 'ая' : 'ый'} как настоящий рыцарь!${won ? `<small>+${won} 👑</small>` : ''}`);
    } else toast(`🗡️ Бац! ${fs.dummyHits} из 10`);
    return;
  }
  if (what === 'armor') {
    SFX.kick(); toast(`🗣️ Доспехи: «${pick(['Бу! Испугался? Я пустой внутри!', 'Я стою тут уже сто лет. Ноги затекли…', 'Не щекочи меня, я железный!', 'Пароль? Ладно, проходи без пароля.', 'Тсс… Привидение Кузя иногда прячется рядом со мной!'])}»`);
    return;
  }
  if (what === 'sleep') {
    const Bd = ROOMS.bed;
    hero.climb = { t: 1, dur: 1e9, face: Math.PI / 2, seat: true, sleep: true, ride: () => V3(Bd.x, f2 + 1.25, Bd.z), exit: V3(1.5, 0.5, 0) }; hero.sleeping = true; hero.sleep = true;
    SFX.yawn?.(); puff('💤', V3(Bd.x, f2 + 2.6, Bd.z), { size: 1.2, rise: 1.3, life: 1.8 });
    runSleepScreen(toNight => {
      if (!hero.sleeping && !hero.climb?.sleep) return;
      hero.sleeping = false; hero.sleep = false; hero.climb = null; hero.pos.set(Bd.x + 2.6, f2 + 0.1, Bd.z); hero.vel.set(0, 0, 0);
      ctx.sleepDone(toNight);
    });
    return;
  }
  if (what === 'toys') {
    const toy = pick(['🧸', '🪀', '🪁', '🎈', '🚂', '🪆', '🎲', '⚽']); puff(toy, V3(-10.5, f2 + 2, -92.6), { size: 1.6, rise: 1.5, life: 2 }); SFX.pop();
    if (cs.toysDay !== today()) { cs.toysDay = today(); const won = 3; ctx.crowns(won); ctx.persist(); toast(`🧸 В сундуке ${toy} и корона! +${won} 👑<small>игрушки — каждый день новые</small>`); }
    else toast(`🧸 Ура, ${toy}!`);
    return;
  }
  if (what === 'horse') {
    hero.climb = { t: 1, dur: 1e9, face: Math.PI / 2, seat: true, ride: () => V3(-3, f3 + 1.05 + Math.abs(Math.sin(performance.now() * 0.005)) * 0.25, -100), exit: V3(1.5, 0.5, 0) }; hero.sit = true;
    SFX.boing(); toast('🐴 Иго-го! Качаемся!<small>встать — джойстик или прыжок</small>');
    return;
  }
  if (what === 'drum') { SFX.boom(); puff('🥁', V3(5, f3 + 2, -87), { size: 1.2, rise: 1 }); return; }
  if (what === 'ball') {
    SFX.bubbles?.(); puff('✨', fs.ball.position.clone().setY(fs.ball.position.y + 0.8), { size: 1.2 });
    toast(`🔮 Хрустальный шар шепчет: «${ctx.hint()}»`);
    return;
  }
  if (what === 'scope') {
    const night = getDayPhase() === 'night';
    if (night && cs.starNight !== today()) { cs.starNight = today(); const won = 10; ctx.crowns(won); ctx.persist(); SFX.star(); toast(`🌠 Падающая звезда! Загадай желание!<small>+${won} 👑 · ночью в телескоп видно больше</small>`); return; }
    toast(night ? `🔭 ${pick(['Вон Большая Медведица — как ковшик!', 'Луна сегодня улыбается 🌙', 'Видно Полярную звезду — она показывает на север ⭐'])}`
      : `🔭 ${pick(['Днём звёзд не видно… Видно облака и птиц! 🐦', 'Видно Долину динозавров и вулкан! 🌋', 'Вдали — Пиратская бухта и маяк 🗼'])}<small>приходи ночью — может, увидишь падающую звезду 🌠</small>`);
  }
}
function talkTo(n, cs, ctx) {
  const F = n.F, line = pick(F.say || ['Привет!']);
  if (n.id === 'queen') {
    if (cs.queenDay !== today()) { cs.queenDay = today(); const won = 5; ctx.crowns(won); ctx.persist(); return ctx.talk(F.name, `Здравствуй, дорогой гость! Вот тебе королевская корона — на ярмарке на неё можно что-нибудь купить 🥧<br><b>+${won} 👑</b>`, [['💐 Спасибо, ваше величество!', null]]); }
    return ctx.talk(F.name, line, [['👋 До свидания!', null]]);
  }
  if (n.id === 'princess') {
    const D = cs.doll;
    if (D && D.day === today() && D.found && !D.given) {
      D.given = true; cs.dolls = (cs.dolls || 0) + 1; const won = 25; ctx.crowns(won); ctx.persist(); ctx.SFX.fanfare(); confetti(n.root.position.clone().setY(2), 60);
      return ctx.talk(F.name, `Моя куколка Маша! Ты её нашёл! Спасибо-спасибо! 🤗<br><b>+${won} 👑</b>`, [['😊 Пожалуйста!', null]]);
    }
    if (!D || D.day !== today()) {
      cs.doll = { day: today(), spot: Math.floor(Math.random() * DOLL_SPOTS.length), found: false, given: false }; ctx.persist(); ensureDoll(cs);
      return ctx.talk(F.name, `Ой-ой! Я потеряла куколку Машу 🪆 Она где-то ${DOLL_SPOTS[cs.doll.spot][3]}… Найдёшь её?`, [['🔍 Найду!', null]]);
    }
    if (!D.found) return ctx.talk(F.name, `Куколка Маша 🪆 где-то ${DOLL_SPOTS[D.spot][3]}. Поищи, пожалуйста!`, [['🔍 Ищу!', null]]);
    return ctx.talk(F.name, line + '<br><small>(завтра я снова что-нибудь потеряю 😅)</small>', [['👋 Пока!', null]]);
  }
  if (n.id === 'librarian') {
    const [q, opts, ok] = RIDDLES[fs.riddle];
    return ctx.talk(F.name, `Отгадай загадку!<br><br><b>${q}</b>`, opts.map((o, i) => [o, () => {
      if (i === ok) {
        fs.riddle = (fs.riddle + 1) % RIDDLES.length; ctx.SFX.star();
        const fresh = (cs.riddles || 0) < 30; cs.riddles = (cs.riddles || 0) + 1; const won = 2; if (fresh) ctx.crowns(won); ctx.persist();
        ctx.toast(`🦉 Верно! Умни${ctx.mama ? 'ца' : 'ца'}!${fresh ? ` +${won} 👑` : ''}<small>поговори со мной ещё — у меня много загадок</small>`);
      } else { ctx.SFX.nope(); ctx.toast('🦉 Не-а! Подумай ещё и попробуй снова'); }
    }]));
  }
  if (n.id === 'knight' && cs.knight) return ctx.talk(F.name, `Приветствую, ${ctx.mama ? 'леди' : 'сэр'} рыцарь! ${line}`, [['⚔️ Привет!', null]]);
  return ctx.talk(F.name, line, [['👋 Пока!', null]]);
}

// ---------- раз в кадр ----------
export function updateFolk(dt, hero, save, ev) {
  if (!fs) return;
  fs.t += dt;
  const p = hero.pos, cs = castleSave(save);
  for (const n of fs.folk) {
    const F = n.F, r = n.root, q = r.position;
    n.talkT = Math.max(0, (n.talkT || 0) - dt);
    let moving = false;
    if (n.talkT <= 0 && (F.route || F.play)) {
      if (n.wait > 0) n.wait -= dt;
      else {
        if (!n.target) {
          if (F.route) { n.k = (n.k + 1) % F.route.length; const [x, z, w] = F.route[n.k]; n.target = [x, z]; n.pause = w; }
          else { n.target = [rnd(F.play.x0, F.play.x1), rnd(F.play.z0, F.play.z1)]; n.pause = rnd(0.5, 2.5); }
        }
        const dx = n.target[0] - q.x, dz = n.target[1] - q.z, d = Math.hypot(dx, dz), step = F.spd * dt;
        if (d <= step) { q.x = n.target[0]; q.z = n.target[1]; n.target = null; n.wait = n.pause; }
        else { q.x += dx / d * step; q.z += dz / d * step; r.rotation.y = Math.atan2(dx, dz); moving = true; }
      }
    }
    animateHero(n.m, dt, { speed: moving ? F.spd : 0, maxSpeed: 4 });
    if (n.balls) {                                                        // шут жонглирует: руки вверх, мячики по кругу
      n.m.armL.rotation.x = n.m.armR.rotation.x = -2.4 + Math.sin(fs.t * 8) * 0.3;
      n.balls.forEach((b, i) => { const a = fs.t * 4 + i * 2.1; b.position.set(Math.cos(a) * 0.55, 3.2 + Math.sin(a) * 0.55, 0.45); });
    }
  }
  // чучело качается после удара; серия ударов обнуляется, если долго не бить
  if (fs.wobble > 0) { fs.wobble = Math.max(0, fs.wobble - dt * 1.5); fs.dummy.rotation.z = Math.sin(fs.t * 20) * 0.25 * fs.wobble; }
  if (fs.dummyT > 0 && (fs.dummyT -= dt) <= 0) fs.dummyHits = 0;
  fs.ball.material.emissiveIntensity = 0.4 + Math.sin(fs.t * 2) * 0.2;
  // кукла: нашёл — неси принцессе
  if (fs.doll) {
    fs.doll.rotation.y += dt * 1.5;
    const [x, y, z] = fs.dollAt;
    if (near(p, x, z, 1.5) && Math.abs(p.y - y) < 2) {
      cs.doll.found = true; fs.doll.parent?.remove(fs.doll); fs.doll = null; ev.save = true; ev.sfx.push('collect');
      ev.says.push('🪆 Куколка Маша нашлась!<small>неси её принцессе Забаве — она играет во дворе</small>');
    } else if ((fs.dollHint = (fs.dollHint || 0) - dt) <= 0 && near(p, x, z, 22)) { fs.dollHint = 3; puff('✨', V3(x, y + 1.6, z), { size: 0.9, rise: 0.6 }); }
  }
}
