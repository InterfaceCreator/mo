// Тайны замка 🗝️ — 10 секретных комнат. Вход в каждую спрятан в замке по-своему: потянуть факел, нажать кирпич,
// расставить книги по радуге, постучать в барабан, повернуть картину, залезть в камин или в шкаф, сесть на облачко…
// Сами комнаты — глубоко под замком (y = −22, туда не попасть иначе как через тайный ход), облачный домик — над Главной башней.
// В каждой комнате — своя забава и сундук с подарком, которого больше нигде нет: королевские питомцы, спутники, след, одежда.
// Найдёшь все 10 — Золотой дракончик тайн. Что найдено — «Карта тайн» 🗺️ у входа в тронный зал (с подсказками).
import { T, scene, group, box, mat } from './engine.js';
import { solid, tree, addCollider, onLevelReset } from './world.js';
import { makeLabel, puff, confetti, sprite, emojiTex } from './fx.js';
import { buildBeast } from './animals.js';
import { ward, dressHero } from './clothes.js';
import { gear, TRAILS, BUDDIES } from './royalgear.js';
import { PAL, TW, GOLD, RED, STONE, DARK, castleSave, V3, near, addCrowns } from './castlecore.js';

const f2 = PAL.f2, f3 = PAL.f3;
export const Y0 = -22;                                            // пол подземных комнат
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const CLOUD = { x: 22, y: 64, z: -72, s: 16 };                    // облачный домик над Главной башней
const RAINBOW = new T.CatmullRomCurve3([[29.6, 64.2, -72], [36, 52, -66], [37, 34, -58], [28, 16, -56], [18, 4, -58], [13.5, 0.4, -60]].map(([x, y, z]) => V3(x, y, z)));

// at: где вход [x, y, z, радиус]; room: комната под землёй (центр, размер, цвета пола и стен)
export const SECRETS = [
  { id: 'candy', icon: '🍭', name: 'Конфетная комната', btn: '🔥', at: [21.6, 0, -91.5, 2],
    room: { x: -48, z: -140, w: 14, d: 14, floor: 0xffd0e6, wall: 0xff9ccc },
    open: '🔥 Щёлк! Факел повернулся — и стена отъехала!', hint: 'в зале с лестницей (1 этаж) на стене горит странный факел — потяни его',
    gift: { kind: 'trail', key: 'candy', text: '🍭 Конфетный след — за тобой сыплются конфетки' } },
  { id: 'echo', icon: '🗣️', name: 'Пещера эха', btn: '🧱', at: [-32, 0, -75, 2],
    room: { x: -24, z: -140, w: 14, d: 14, floor: 0x3a3f7a, wall: 0x262a5c },
    open: '🧱 Тук! Голубой кирпич ушёл в стену — открылся проход!', hint: 'во дворе на левой стене (если стоять лицом к дворцу) есть один голубой кирпич — нажми на него',
    gift: { kind: 'buddy', key: 'bat', text: '🦇 Летучая мышка Пискля — теперь летает с тобой' } },
  { id: 'upside', icon: '🙃', name: 'Комната вверх тормашками', btn: '📚', at: [-12.5, f2, -104.6, 2],
    room: { x: 0, z: -140, w: 14, d: 14, floor: 0xf4f0e8, wall: 0x9ad8c8 },
    open: '📚 Книги встали по радуге — и шкаф отъехал!', hint: 'в библиотеке (2 этаж) у большого шкафа расставь книги по цветам радуги',
    gift: { kind: 'pet', key: 'r_sloth', text: '🦥 Ленивец Вверхтормашкин — королевский питомец' } },
  { id: 'pillow', icon: '🛏️', name: 'Подушечная комната', btn: '⬇️', at: [2.5, f3, -89, 1.6],
    room: { x: 24, z: -140, w: 14, d: 14, h: 9, floor: 0xbfe0ff, wall: 0xffe8a8 },
    open: '⬇️ Ух! Прыг в люк — и прямо на подушки!', hint: 'на чердаке (3 этаж) постучи в барабан ровно пять раз подряд — бум-бум-бум-бум-бум!',
    gift: { kind: 'cloth', key: 's_pajama', text: '🌙 Пижамка со звёздами — уже на тебе' } },
  { id: 'gallery', icon: '🖼️', name: 'Тайная галерея', btn: '🖼️', at: [11, f2, -92.4, 1.8],
    room: { x: 48, z: -140, w: 14, d: 14, floor: 0xc8a070, wall: 0xfff3d6 },
    open: '🖼️ Картина повернулась — а за ней тайный ход!', hint: 'на 2 этаже, в комнате у лестницы, оранжевая картина висит криво — поверни её',
    gift: { kind: 'cloth', key: 'cape_gallery', text: '🟡 Золотой плащ художника — уже на тебе' } },
  { id: 'mouse', icon: '🐭', name: 'Мышиный городок', btn: '🐭', at: [-20.9, 0, -87.5, 1.8],
    room: { x: -48, z: -105, w: 14, d: 14, floor: 0xb08a5a, wall: 0xd8b890 },
    open: '🐭 Ты пролез в камин… и стал маленьким-маленьким!', hint: 'в столовой из камина пищит «пи-пи-пи» — загляни в камин',
    gift: { kind: 'pet', key: 'r_mouse', text: '🐭 Мышонок-рыцарь Пик — королевский питомец' } },
  { id: 'winter', icon: '❄️', name: 'Зимняя комната', btn: '🚪', at: [-21.5, f2, -84.9, 1.6],
    room: { x: -24, z: -105, w: 14, d: 14, floor: 0xf4f8ff, wall: 0xbfe0ff },
    open: '🚪 Скрип… Ты зашёл в шкаф — а там зима!', hint: 'шкаф в спальне короля (2 этаж) холодный-холодный — открой его',
    gift: { kind: 'pet', key: 'r_snowcat', text: '🐱 Снежный барсик — королевский питомец' } },
  { id: 'lava', icon: '🌋', name: 'Огненная пещера', btn: '🪨', at: [5, 0, -143, 2],
    room: { x: 0, z: -105, w: 16, d: 26, h: 9, floor: 0x3a2a2a, wall: 0x4a3030, pit: true },
    open: '🪨 Камень сдвинулся — внизу огненная пещера! Прыгай по камням', hint: 'у логова Золотого дракона лежит камень с огненными трещинами — сдвинь его (только тихо!)',
    gift: { kind: 'pet', key: 'r_ember', text: '🐲 Дракончик Уголёк — королевский питомец' } },
  { id: 'grotto', icon: '🐠', name: 'Подводный грот', btn: '🫧', at: [20, -0.9, -43, 2],
    room: { x: 24, z: -105, w: 14, d: 14, floor: 0xe8d39a, wall: 0x1e5a8a },
    open: '🫧 Буль! Решётка открылась — ты в подводном гроте!', hint: 'во рву у моста (справа, если идти к замку) на дне блестит решётка — нырни в неё',
    gift: { kind: 'pet', key: 'r_pearl', text: '🐢 Жемчужная черепашка — королевский питомец' } },
  { id: 'cloud', icon: '☁️', name: 'Облачный домик', btn: '☁️', at: [24.2, TW.h, -69.8, 1.8], sky: true,
    open: '☁️ Облачко подхватило тебя — и унесло высоко-высоко!', hint: 'на самом верху Главной башни ждёт облачко — сядь на него',
    gift: { kind: 'buddy', key: 'cloud', text: '🌧️ Тучка Капелька — теперь летает с тобой' } },
];
const BY = Object.fromEntries(SECRETS.map(s => [s.id, s]));
const LECTERN = { x: -6, z: -82.6 };
const BOOKS = [['🔴', 'красная'], ['🟠', 'оранжевая'], ['🟡', 'жёлтая'], ['🟢', 'зелёная'], ['🔵', 'голубая'], ['🟣', 'фиолетовая']];
const JOKES = {
  mouse: ['Пи-пи! Ты такой же маленький, как мы! Добро пожаловать в Мышиный городок!', 'Этот кусок сыра мы едим уже сто лет — и он всё не кончается! 🧀',
    'Мы спим в спичечном коробке — там очень уютно!', 'Кот? Какой кот? Тут котов нет… ой, а это кто пушистый? А, это моя подушка 😅', 'Напёрсток — лучший домик: круглый, блестящий и с дырочками для окошек!'],
  upside: ['Тут всё вверх ногами! Даже я думаю задом наперёд…', 'Чтобы попить чаю, надо встать на потолок!', 'Тут люстра растёт из пола, как цветок 💡'],
};

const sv = save => { const cs = castleSave(save); return cs.sec || (cs.sec = { found: {}, got: {}, open: {} }); };
export const secretsFound = save => Object.keys(sv(save).found).length;

let sc = null;
onLevelReset(() => { sc = null; });

// ---------- кусочки ----------
const glowMat = c => new T.MeshBasicMaterial({ color: c });
function chest(g, x, y, z) {
  const c = group(g, x, y, z); c.userData.dynamic = true;
  box(c, 1.8, 1, 1.2, 0xa0622a, 0, 0.5, 0); box(c, 1.9, 0.14, 1.3, GOLD, 0, 0.8, 0);
  const lid = group(c, 0, 1, -0.6); box(lid, 1.8, 0.4, 1.2, 0xb8742f, 0, 0.2, 0.6); box(lid, 0.35, 0.35, 0.1, GOLD, 0, 0.05, 1.22);
  addCollider({ x0: x - 0.9, x1: x + 0.9, y0: y, y1: y + 1.1, z0: z - 0.6, z1: z + 0.6 });
  return { g: c, lid, x, y, z };
}
function plaque(g, x, y, z, face, text, w = 4.2, color = '#ffffff') { const p = makeLabel(w, w / 4, { face }); p.position.set(x, y, z); g.add(p); p.userData.set(text, { color }); return p; }
function sphere(g, r, color, x, y, z, basic = false) { const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), basic ? glowMat(color) : mat(color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
function disc(g, r, h, color, x, y, z, rx = 0) { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 20), mat(color)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; }

// подземная комната: пол, стены, потолок (камера сквозь них не проходит), светильник, дверь «Выход», табличка с названием
function shell(g, S) {
  const R = S.room, { x, z, w, d } = R, h = R.h || 6, b = R.pit ? Y0 - 3 : Y0;
  solid(g, w + 2, 1, d + 2, R.floor, x, b - 1, z, { cam: true });
  solid(g, w + 2, 1, d + 2, R.wall, x, Y0 + h, z, { cam: true, studs: false });
  for (const sz of [-1, 1]) solid(g, w + 2, Y0 + h - b, 1, R.wall, x, b, z + sz * (d / 2 + 0.5), { cam: true, studs: false });
  for (const sx of [-1, 1]) solid(g, 1, Y0 + h - b, d, R.wall, x + sx * (w / 2 + 0.5), b, z, { cam: true, studs: false });
  for (const [lx, lz] of d > 18 ? [[x, z - d / 4], [x, z + d / 4]] : [[x, z]]) { const l = new T.Mesh(new T.BoxGeometry(1.6, 0.3, 1.6), glowMat(0xfff0b0)); l.position.set(lx, Y0 + h - 0.2, lz); g.add(l); }
  const dz = z + d / 2 - 0.08;                                                      // дверь на южной стене — назад в замок
  box(g, 2.6, 3.8, 0.12, GOLD, x, Y0 + 1.9, dz, { shadow: false }); box(g, 2.2, 3.5, 0.14, 0x8a5a2b, x, Y0 + 1.75, dz - 0.02, { shadow: false });
  box(g, 0.25, 0.25, 0.2, GOLD, x + 0.7, Y0 + 1.7, dz - 0.1, { shadow: false });
  plaque(g, x, Y0 + 4.4, dz - 0.06, Math.PI, '🚪 Назад в замок', 3.2);
  plaque(g, x, Y0 + 4.6, z - d / 2 + 0.07, 0, `${S.icon} ${S.name}`, 5.2, '#ffe14d');
}
const spawnOf = S => S.sky ? V3(CLOUD.x - 4, CLOUD.y + 0.1, CLOUD.z + 4) : V3(S.room.x, Y0 + 0.1, S.room.z + S.room.d / 2 - (S.id === 'lava' ? 3.2 : 4.6));   // не у самой двери — иначе камера упирается в стену
const chestAt = S => S.sky ? [CLOUD.x - 3, CLOUD.y, CLOUD.z - 5] : S.id === 'pillow' ? [S.room.x + 4.8, Y0 + 3.6, S.room.z - 4.8] : S.id === 'lava' ? [S.room.x, Y0, S.room.z - S.room.d / 2 + 2] : [S.room.x, Y0, S.room.z - S.room.d / 2 + 2];
const actAt = S => S.sky ? null : S.id === 'pillow' || S.id === 'lava' ? null : [S.room.x, S.room.z + 0.5];   // где кнопка забавы в комнате

// ================= постройка =================
export function buildSecrets(g, save) {
  const s = sv(save);
  sc = { g, t: 0, petQ: [], drum: { n: 0, t: 0 }, books: null, flip: 0, flipTo: 0, snowmen: [], fish: [], weeds: [], mice: [], sparkT: 0, roomFx: 0, cam: false };
  // --- входы в замке ---
  // 🔥 факел на стене зала с лестницей
  box(g, 0.3, 0.3, 0.6, DARK, 22.85, 2.2, -91.5); box(g, 0.25, 0.9, 0.25, 0x6a3f1e, 22.6, 2.6, -91.5);
  const fl = box(g, 0.4, 0.5, 0.4, 0xff9a2a, 22.6, 3.25, -91.5, { shadow: false }); fl.material = glowMat(0xffa030); fl.userData.dynamic = true; sc.torch = fl;
  // 🧱 голубой кирпич на западной стене двора
  box(g, 0.1, 0.55, 1.1, 0x5ab8ff, -32.97, 1.3, -75, { shadow: false });
  // ⬇️ люк на чердаке (открывается барабаном)
  sc.hatch = box(g, 1.8, 0.06, 1.8, 0x1d1410, 2.5, f3 + 0.04, -89, { shadow: false }); sc.hatch.userData.dynamic = true; sc.hatch.visible = !!s.open.pillow;
  box(g, 2, 0.04, 2, 0x6a3f1e, 2.5, f3 + 0.02, -89, { shadow: false });
  // 🪨 камень с огненными трещинами у логова дракона
  box(g, 1.8, 0.6, 1.4, 0x5a5a66, 5, 0.3, -143); for (const [dx, dz, r] of [[-0.4, 0.2, 0.5], [0.3, -0.2, -0.6], [0, 0.4, 0.2]]) { const c = box(g, 0.9, 0.62, 0.08, 0xff7a1a, 5 + dx, 0.31, -143 + dz, { shadow: false }); c.material = glowMat(0xff8a2a); c.rotation.y = r; }
  // 🫧 решётка на дне рва
  for (let i = 0; i < 5; i++) { box(g, 0.12, 0.06, 2, 0x8a8f9a, 19.2 + i * 0.4, -0.86, -43, { shadow: false }); box(g, 2, 0.06, 0.12, 0x8a8f9a, 20, -0.86, -43.8 + i * 0.4, { shadow: false }); }
  // ☁️ облачко на Главной башне
  const cs0 = group(g, 24.2, TW.h + 1, -69.8); cs0.userData.dynamic = true; sc.seat = cs0;
  for (const [dx, dy, dz, r] of [[0, 0, 0, 0.7], [0.6, 0.1, 0.2, 0.5], [-0.6, 0.05, -0.1, 0.55], [0.1, 0.35, -0.3, 0.45]]) sphere(cs0, r, 0xffffff, dx, dy, dz);
  // 🗺️ карта тайн у входа в тронный зал
  box(g, 0.25, 1.2, 0.25, 0x6a3f1e, LECTERN.x, 0.6, LECTERN.z); const top = box(g, 1.2, 0.12, 0.9, 0x8a5a2b, LECTERN.x, 1.3, LECTERN.z); top.rotation.x = -0.4;
  const map = box(g, 1, 0.04, 0.7, 0xf2dca0, LECTERN.x, 1.38, LECTERN.z, { shadow: false }); map.rotation.x = -0.4;
  plaque(g, -7.62, 3, LECTERN.z, Math.PI / 2, '🗺️ Карта тайн', 2.6, '#ffe14d');   // табличка на стене за пюпитром
  addCollider({ x0: LECTERN.x - 0.4, x1: LECTERN.x + 0.4, y0: 0, y1: 1.3, z0: LECTERN.z - 0.4, z1: LECTERN.z + 0.4 });

  // --- комнаты ---
  sc.chests = {};
  for (const S of SECRETS) {
    if (!S.sky) shell(g, S);
    const [cx, cy, cz] = chestAt(S); const c = chest(g, cx, cy, cz); if (s.got[S.id]) c.lid.rotation.x = -1.2; sc.chests[S.id] = c;
  }
  buildCandy(g, BY.candy.room); buildEcho(g, BY.echo.room); buildUpside(g, BY.upside.room); buildPillow(g, BY.pillow.room); buildGallery(g, BY.gallery.room);
  buildMouse(g, BY.mouse.room); buildWinter(g, BY.winter.room); buildLava(g, BY.lava.room); buildGrotto(g, BY.grotto.room); buildCloud(g);
}

function buildCandy(g, R) {
  const { x, z, w, d } = R;
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) box(g, 0.06, 5.6, 1, i % 2 ? 0xffffff : 0xff5a8a, x + sx * (w / 2 - 0.03), Y0 + 2.8, z - d / 2 + 1 + i * 2, { shadow: false });
  for (const [dx, dz, c] of [[-5, -4, 0xff3b6a], [5, -4, 0x3fa7ff], [-5, 2.5, 0xffd23f], [5, 2.5, 0x7fd84a]]) {
    box(g, 0.3, 3.2, 0.3, 0xffffff, x + dx, Y0 + 1.6, z + dz); disc(g, 1.2, 0.3, c, x + dx, Y0 + 3.8, z + dz, Math.PI / 2); disc(g, 0.6, 0.34, 0xffffff, x + dx, Y0 + 3.8, z + dz, Math.PI / 2);
    addCollider({ x0: x + dx - 0.2, x1: x + dx + 0.2, y0: Y0, y1: Y0 + 3.2, z0: z + dz - 0.2, z1: z + dz + 0.2 });
  }
  solid(g, 4, 1, 1.8, 0x9a5a2a, x, Y0, z - 0.5); box(g, 4.2, 0.15, 2, 0xffffff, x, Y0 + 1.05, z - 0.5);   // пряничный стол с глазурью
  for (let i = 0; i < 6; i++) box(g, 0.4, 0.25, 0.4, [0xff3b6a, 0xffd23f, 0x3fa7ff, 0x7fd84a, 0x9b6bff, 0xff8a1a][i], x - 1.5 + i * 0.6, Y0 + 1.25, z - 0.5 + (i % 2 ? 0.4 : -0.4));
  for (const sx of [-1, 1]) { solid(g, 2.2, 2.2, 2.2, 0x8a4a1a, x + sx * 5, Y0, z - 6 + 0.6); box(g, 2.3, 0.3, 2.3, 0xffffff, x + sx * 5, Y0 + 2.3, z - 6 + 0.6); }   // пряники-кубики
  const cf = box(g, 1.6, 0.1, 1.6, 0x6a3a1a, x + 3, Y0 + 1.3, z + 4.5); cf.material = glowMat(0x7a4420); solid(g, 2, 1.2, 2, 0xffd0a0, x + 3, Y0, z + 4.5);   // шоколадный фонтанчик
  box(g, 0.3, 1.2, 0.3, 0x6a3a1a, x + 3, Y0 + 1.9, z + 4.5);
}
function buildEcho(g, R) {
  const { x, z } = R;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.3 || Math.abs(Math.sin(a) + 1) < 0.3) continue;   // не у двери и не у сундука
    const c = [0x7fe8ff, 0xb08aff, 0x8affd0][i % 3], m = box(g, 0.7, 1.6 + (i % 3) * 0.9, 0.7, c, x + Math.cos(a) * 5.6, Y0 + 0.8 + (i % 3) * 0.45, z + Math.sin(a) * 5.6, { shadow: false });
    m.material = new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.55 }); m.rotation.set(0.15, a, 0.2);
  }
  for (let i = 0; i < 18; i++) { const st = box(g, 0.15, 0.15, 0.15, 0xffffff, x - 6 + (i * 37 % 12), Y0 + 5.8, z - 6 + (i * 53 % 12), { shadow: false }); st.material = glowMat(0xdff4ff); }
  solid(g, 1.6, 0.4, 1.6, 0x4a4f8a, x, Y0, z + 0.5);                                // камень-«сцена» — встань и крикни
}
function buildUpside(g, R) {
  const { x, z } = R;
  // настоящий пол выглядит как потолок: люстра «растёт» из пола
  const lp = box(g, 1.2, 0.3, 1.2, 0xfff0b0, x - 4, Y0 + 0.15, z + 3); lp.material = glowMat(0xfff0b0); box(g, 0.1, 1, 0.1, 0x6a3f1e, x - 4, Y0 + 0.8, z + 3);
  // мебель на потолке (вверх ногами); кнопка 🙃 переворачивает комнату
  const fg = group(g, x, Y0 + 3, z); fg.userData.dynamic = true; fg.rotation.z = Math.PI; sc.upside = fg;
  box(fg, 7, 0.05, 5, 0xd8261a, 0, -2.97, 0, { shadow: false }); box(fg, 6.4, 0.06, 4.4, 0xffd23f, 0, -2.96, 0, { shadow: false });
  box(fg, 3, 0.2, 1.6, 0x8a5a2b, 0, -2, 0); for (const [lx, lz] of [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]]) box(fg, 0.15, 1, 0.15, 0x6a3f1e, lx, -2.5, lz);
  box(fg, 0.6, 0.3, 0.6, 0xffffff, 0, -1.8, 0); box(fg, 0.4, 0.4, 0.4, 0xff8a3d, 0.8, -1.7, 0.2);   // чайник и торт
  for (const sx of [-1, 1]) { box(fg, 0.9, 0.12, 0.9, 0x6a3f1e, sx * 2.3, -2.4, 0); box(fg, 0.9, 1.1, 0.12, 0x6a3f1e, sx * 2.75, -1.8, 0); }
  box(fg, 3, 0.6, 2, 0x3fa7ff, -4, -2.7, -4); box(fg, 3, 0.3, 0.6, 0xffffff, -4, -2.3, -4.6);   // кровать
  box(fg, 0.3, 2.6, 0.3, 0x555a6a, 5, -1.7, -4); const sh = box(fg, 1.2, 0.6, 1.2, 0xffe680, 5, -0.2, -4); sh.material = glowMat(0xffe680);   // торшер
}
function buildPillow(g, R) {
  const { x, z } = R;
  for (let i = 0; i < 26; i++) { const p = box(g, 1.4, 0.45, 1, [0xff8ac0, 0x8ad0ff, 0xffe680, 0xb8f08a, 0xc8a8ff][i % 5], x - 6 + (i * 37 % 12), Y0 + 0.22, z - 6 + (i * 53 % 11), { shadow: false }); p.rotation.y = i * 0.7; }
  solid(g, 3, 3.6, 3, 0xff8ac0, x + 4.8, Y0, z - 4.8, { cam: true }); box(g, 3.2, 0.3, 3.2, 0xffffff, x + 4.8, Y0 + 3.6, z - 4.8);   // высокая подушечная башня — до сундука допрыгнешь
  plaque(g, x, Y0 + 7, z - 6.9, 0, '🛏️ Прыгай! Пол — батут', 4.4, '#ff5a9a');
  for (let i = 0; i < 12; i++) { const st = box(g, 0.25, 0.25, 0.06, 0xffe14d, x - 6 + (i * 29 % 12), Y0 + 6 + (i % 3), z - 6.95, { shadow: false }); st.material = glowMat(0xffe14d); }
}
function buildGallery(g, R) {
  const { x, z, w } = R;
  const ART = [['🛡️', 'Храбрый рыцарь'], ['🐉', 'Дракончик Огонёк'], ['🥚', 'Волшебное яйцо'], ['🏰', 'Наш замок'], ['👑', 'Король Добрыня'], ['🦄', 'Единорог']];
  ART.forEach(([e, t], i) => {
    const side = i < 3 ? -1 : 1, zz = z - 4 + (i % 3) * 4, wx = x + side * (w / 2 - 0.08), face = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    box(g, 0.1, 2.6, 2.6, GOLD, wx, Y0 + 2.8, zz, { shadow: false }); box(g, 0.12, 2.2, 2.2, [0xbfe9ff, 0xffe0c0, 0xd8ffd0][i % 3], wx - side * 0.02, Y0 + 2.8, zz, { shadow: false });
    const s = sprite(emojiTex(e), 1.6); s.position.set(wx - side * 0.25, Y0 + 2.8, zz); g.add(s);
    plaque(g, wx - side * 0.05, Y0 + 1.15, zz, face, t, 2.4);
  });
  // мольберт: жми 🎨 — нарисуешь картину
  for (const sx of [-1, 1]) { const l = box(g, 0.12, 2.6, 0.12, 0x8a5a2b, x + sx * 0.6, Y0 + 1.2, z + 0.4); l.rotation.z = -sx * 0.12; }
  box(g, 1.8, 1.6, 0.1, 0xffffff, x, Y0 + 2, z + 0.3); sc.canvas = sprite(emojiTex('🎨'), 1.2); sc.canvas.position.set(x, Y0 + 2, z + 0.42); g.add(sc.canvas);
  for (const sx of [-1, 1]) { box(g, 0.8, 0.8, 0.8, 0xe0d8c4, x + sx * 4, Y0 + 0.4, z - 5.5); box(g, 0.5, 0.7, 0.5, 0xffd23f, x + sx * 4, Y0 + 1.15, z - 5.5); }   // золотые вазы
}
function buildMouse(g, R) {
  const { x, z } = R;
  solid(g, 5, 3, 4, 0xffd23f, x - 3.5, Y0, z - 3.5, { cam: true });                // огромный сыр
  for (const [dx, dy, dz] of [[-1.2, 1, 2.02], [1, 2, 2.02], [0.2, 0.6, 2.02], [-2.52, 1.6, 0.8], [-2.52, 0.8, -1]]) box(g, dz > 2 ? 0.7 : 0.06, 0.7, dz > 2 ? 0.06 : 0.7, 0xe0a810, x - 3.5 + dx, Y0 + dy, z - 3.5 + (dz > 2 ? 2.02 : dz), { shadow: false });
  const sp = box(g, 0.5, 0.2, 7, 0xd8dce8, x + 4.5, Y0 + 0.1, z - 1); sp.rotation.y = 0.3; box(g, 1.6, 0.4, 2, 0xd8dce8, x + 3.6, Y0 + 0.2, z - 4.4);   // ложка
  for (const [dx, dz, c] of [[4, 4, 0xb8bcc8], [-4.5, 3.5, 0xc8ccd8]]) {             // домики-напёрстки
    const t = new T.Mesh(new T.CylinderGeometry(1.2, 1.4, 2.6, 16), mat(c)); t.position.set(x + dx, Y0 + 1.3, z + dz); t.castShadow = true; g.add(t);
    addCollider({ x0: x + dx - 1.2, x1: x + dx + 1.2, y0: Y0, y1: Y0 + 2.6, z0: z + dz - 1.2, z1: z + dz + 1.2 });
    box(g, 0.7, 1, 0.1, RED, x + dx, Y0 + 0.5, z + dz + (dx > 0 ? -1.33 : 1.33), { shadow: false });
  }
  solid(g, 3, 1, 2, 0xd8261a, x - 4.5, Y0, z + 0.5); box(g, 3.1, 0.1, 1.2, 0x5a3a1e, x - 4.5, Y0 + 1, z + 0.5);   // спичечный коробок-кровать
  for (let i = 0; i < 4; i++) {                                                      // мышки бегают кругами
    const mg = group(g, x, Y0, z); mg.userData.dynamic = true;
    const m = buildBeast(mg, { body: 0xb8b8c8, head: 0xc8c8d8, ear: 'round', earC: 0xffb8c8, tail: 'long', tailC: 0xffb8c8, snout: 0xffd0d8, nose: 0xff7a9a, leg: 0.16, w: 0.5, h: 0.4, d: 0.7, hd: 0.45 });
    m.root.scale.setScalar(1.7); sc.mice.push({ g: mg, a: i * Math.PI / 2, r: 2.2 + (i % 2) * 1.2, sp: 0.6 + i * 0.1 });
  }
}
function buildWinter(g, R) {
  const { x, z } = R;
  for (const [dx, dz] of [[-5, -4], [5, -4], [-5.5, 1], [5.5, 1.5], [-4.5, 4.5], [4.5, 4.5]]) tree(g, x + dx, z + dz, 0.55, Y0, 'pine');
  for (const [dx, dz] of [[-5, -4], [5, -4], [-5.5, 1], [5.5, 1.5], [-4.5, 4.5], [4.5, 4.5]]) box(g, 1.3, 0.25, 1.3, 0xffffff, x + dx, Y0 + 4.05, z + dz, { shadow: false });   // снег на макушках
  snowman(g, x - 2, z - 3, 1);
  const ice = box(g, 5, 0.06, 3, 0xbfe9ff, x + 2, Y0 + 0.04, z - 2, { shadow: false }); ice.material = new T.MeshLambertMaterial({ color: 0xcff0ff, emissive: 0x3a6a8a, emissiveIntensity: 0.3 });
}
function snowman(g, x, z, s = 1, dyn = false) {
  const sg = group(g, x, Y0, z); if (dyn) sg.userData.dynamic = true;
  sphere(sg, 0.8 * s, 0xffffff, 0, 0.7 * s, 0); sphere(sg, 0.6 * s, 0xffffff, 0, 1.8 * s, 0); sphere(sg, 0.42 * s, 0xffffff, 0, 2.65 * s, 0);
  box(sg, 0.12 * s, 0.12 * s, 0.4 * s, 0xff8a1a, 0, 2.65 * s, 0.5 * s, { shadow: false }); for (const sx of [-1, 1]) box(sg, 0.1 * s, 0.1 * s, 0.05, 0x1d1d23, sx * 0.15 * s, 2.8 * s, 0.4 * s, { shadow: false });
  box(sg, 0.6 * s, 0.5 * s, 0.6 * s, [0xd8261a, 0x3a6fd8, 0x2e8b3a][Math.floor(Math.random() * 3)], 0, 3.2 * s, 0);
  return sg;
}
// огненная пещера: пол — лава глубоко внизу, к сундуку ведут камни
const STONES = [[0, -99], [1.8, -101.4], [-0.6, -103.8], [-2.4, -106.2], [-0.4, -108.6], [1.4, -111]];
function buildLava(g, R) {
  const { x, z, w, d } = R, startZ0 = z + d / 2 - 5, endZ1 = z - d / 2 + 5;
  solid(g, w, 3, 5, 0x5a4a44, x, Y0 - 3, z + d / 2 - 2.5, { cam: true }); solid(g, w, 3, 5, 0x5a4a44, x, Y0 - 3, z - d / 2 + 2.5, { cam: true });
  for (const [dx, sz] of STONES) { solid(g, 1.8, 3, 1.8, 0x6a5a54, x + dx, Y0 - 3, sz); box(g, 1.9, 0.08, 1.9, 0xffb020, x + dx, Y0 + 0.02, sz, { shadow: false }); }
  const lv = box(g, w, 0.1, startZ0 - endZ1, 0xff6a1a, x, Y0 - 2.2, (startZ0 + endZ1) / 2, { shadow: false }); lv.material = glowMat(0xff6a1a);
  for (let i = 0; i < 14; i++) { const b = box(g, 0.6, 0.12, 0.6, 0xffd23f, x - 7 + (i * 37 % 14), Y0 - 2.12, endZ1 + 1 + (i * 53 % 14), { shadow: false }); b.material = glowMat(0xffd23f); }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const c = box(g, 0.1, 0.6, 2, 0xff7a1a, x + sx * (w / 2 - 0.05), Y0 + 1 + i * 2.4, z - 8 + i * 8, { shadow: false }); c.material = glowMat(0xff8a2a); }
  plaque(g, x, Y0 + 3.2, z + d / 2 - 0.1, Math.PI, '🔥 Прыгай по камням — в лаву не падай!', 5, '#ffe14d');
  sc.lava = { x0: x - w / 2, x1: x + w / 2, z0: endZ1, z1: startZ0 };
}
function buildGrotto(g, R) {
  const { x, z } = R;
  for (let i = 0; i < 9; i++) {                                                      // водоросли качаются
    const wg = group(g, x - 6 + (i * 37 % 12), Y0, z - 5.5 + (i * 53 % 10)); wg.userData.dynamic = true;
    for (let k = 0; k < 4; k++) box(wg, 0.3, 0.9, 0.3, k % 2 ? 0x2e9b4a : 0x3fbf5a, 0, 0.45 + k * 0.9, 0, { shadow: false });
    sc.weeds.push(wg);
  }
  for (let i = 0; i < 7; i++) { const f = sprite(emojiTex(['🐠', '🐟', '🐡', '🐠', '🦀', '🐙', '🐟'][i]), i === 4 ? 0.9 : 1.1); g.add(f); sc.fish.push({ s: f, a: i, r: 2 + (i % 3) * 1.6, y: Y0 + (i === 4 ? 0.4 : 1.5 + (i % 3)), sp: (i % 2 ? 1 : -1) * (0.4 + i * 0.05), cx: x, cz: z - 1 }); }
  const sh = disc(g, 1.4, 0.5, 0xffc8d8, x + 4, Y0 + 0.25, z - 4); sh.scale.z = 0.8; sphere(g, 0.35, 0xffffff, x + 4, Y0 + 0.75, z - 4, true);   // ракушка с жемчужиной
  for (const [dx, dz, s] of [[-5, -5, 1.4], [5.5, 3, 1], [-5.5, 4, 1.2]]) solid(g, s * 1.6, s, s * 1.4, 0x6a7a8a, x + dx, Y0, z + dz);
  for (let i = 0; i < 16; i++) { const b = box(g, 0.2, 0.2, 0.2, 0xbfe9ff, x - 6 + (i * 29 % 12), Y0 + 5.7, z - 6 + (i * 41 % 12), { shadow: false }); b.material = glowMat(0x9fdfff); }
}
// облачный домик над Главной башней: облака, домик, радуга-горка обратно во двор
function buildCloud(g) {
  const { x, y, z, s } = CLOUD;
  solid(g, s, 1, s, 0xffffff, x, y - 1, z, { studs: false });
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = s / 2 - 0.4 + (i % 3) * 0.3; sphere(g, 1.2 + (i % 3) * 0.4, 0xffffff, x + Math.cos(a) * r, y - 0.3, z + Math.sin(a) * r); }
  for (const [dx, dz] of [[-5, -2], [3, 3], [-1, 5], [5, -5]]) sphere(g, 1, 0xf4f8ff, x + dx, y - 0.2, z + dz);
  for (const [a, b] of [[x - s / 2, z], [x + s / 2, z]]) addCollider({ x0: a - 0.3, x1: a + 0.3, y0: y, y1: y + 4, z0: z - s / 2, z1: z + s / 2 });
  for (const b of [z - s / 2, z + s / 2]) addCollider({ x0: x - s / 2, x1: x + s / 2, y0: y, y1: y + 4, z0: b - 0.3, z1: b + 0.3 });
  // домик
  solid(g, 5, 3, 4, 0xfdfcff, x - 3, y, z - 5.6, { cam: true }); for (let i = 0; i < 3; i++) box(g, 5.6 - i * 1.6, 0.7, 4.6 - i * 1.2, i % 2 ? 0x8ad0ff : 0x5ab8ff, x - 3, y + 3.35 + i * 0.7, z - 5.6, { studs: true });
  box(g, 1.2, 1.2, 0.08, 0xffe680, x - 4.4, y + 1.8, z - 3.56, { shadow: false }); box(g, 1.1, 2, 0.08, 0xff8ac0, x - 1.6, y + 1, z - 3.56, { shadow: false });
  // радуга-горка
  const pts = RAINBOW.getSpacedPoints(70), COL = [0xff4a4a, 0xff9f1a, 0xffd23f, 0x4ad04a, 0x3fa7ff, 0x9b6bff];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], md = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    COL.forEach((c, k) => { const m = new T.Mesh(new T.BoxGeometry(0.36, 0.2, len + 0.05), mat(c)); m.position.copy(md); m.lookAt(b); m.translateX((k - 2.5) * 0.36); m.translateY(-0.15); g.add(m); });
  }
  plaque(g, x + 6.8, y + 3, z, -Math.PI / 2, '🌈 Горка во двор', 3.6, '#ffe14d');
}

// ================= кнопки =================
const inRoom = (p, S) => !S.sky ? Math.abs(p.x - S.room.x) < S.room.w / 2 + 0.5 && Math.abs(p.z - S.room.z) < S.room.d / 2 + 0.5 && p.y < Y0 + 10 && p.y > Y0 - 5
  : Math.abs(p.x - CLOUD.x) < CLOUD.s / 2 + 1 && Math.abs(p.z - CLOUD.z) < CLOUD.s / 2 + 1 && p.y > CLOUD.y - 2 && p.y < CLOUD.y + 8;
export const inSecret = p => p.y < -3 && p.y > Y0 - 6 && p.x > -66 && p.x < 66 && p.z > -175 && p.z < -5;   // под замком (тайные комнаты, подземелье): для «глубокой воды» в game.js — это не вода
const roomOf = p => SECRETS.find(S => inRoom(p, S));
const atSpot = (p, x, y, z, r, dy = 1.6) => near(p, x, z, r) && Math.abs(p.y - y) < dy;

export function secretsItems(hero, save) {
  if (!sc || hero.climb) return [];
  const p = hero.pos, s = sv(save), out = [];
  if (atSpot(p, LECTERN.x + 1.2, 0, LECTERN.z, 1.8)) out.push({ id: 'g_castle_sec_album', icon: '🗺️' });
  for (const S of SECRETS) {
    const [x, y, z, r] = S.at;
    if (S.id === 'pillow' && !s.open.pillow) continue;
    if (atSpot(p, x, y, z, r)) out.push({ id: 'g_castle_sec_go_' + S.id, icon: S.btn });
  }
  const S = roomOf(p); if (!S) return out;
  if (S.sky) { if (near(p, CLOUD.x + 6.2, CLOUD.z, 2.4)) out.push({ id: 'g_castle_sec_out_cloud', icon: '🌈' }); }
  else if (near(p, S.room.x, S.room.z + S.room.d / 2 - 1.4, 2.2) && Math.abs(p.y - Y0) < 1.6) out.push({ id: 'g_castle_sec_out_' + S.id, icon: '🚪' });
  const [cx, cy, cz] = chestAt(S); if (!s.got[S.id] && atSpot(p, cx, cy, cz + 1.1, 2, 1.8)) out.push({ id: 'g_castle_sec_gift_' + S.id, icon: '🎁' });
  const A = actAt(S); if (A && near(p, A[0], A[1], 2.4) && Math.abs(p.y - Y0) < 2) out.push({ id: 'g_castle_sec_do_' + S.id, icon: { candy: '🍬', echo: '🗣️', upside: '🙃', gallery: '🎨', mouse: '🐭', winter: '⛄', grotto: '🫧' }[S.id] });
  return out;
}

// ================= действия =================
function warp(hero, v, face = Math.PI) { hero.climb = null; hero.pos.copy(v); hero.vel.set(0, 0, 0); hero.face = face; hero.model.root.rotation.y = face; hero.camSnap = true; }
function enter(S, hero, save, ctx, first) {
  const s = sv(save);
  if (first) {
    s.found[S.id] = true; ctx.persist(); ctx.SFX.chest();
    const n = Object.keys(s.found).length;
    ctx.toast(`${S.open}<small>🗝️ Тайна ${n} из ${SECRETS.length}: ${S.icon} ${S.name} · найди сундук 🎁</small>`);
    if (n === 1) ctx.kid?.();
  } else ctx.SFX.whoosh();
  if (S.sky) {                                                                       // облачко везёт наверх
    const a = hero.pos.clone(), b = spawnOf(S);
    hero.climb = { t: 0, dur: 2.6, sitPose: true, ride: k => V3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * (1 - Math.cos(k * Math.PI)) / 2 + Math.sin(k * Math.PI) * 3, a.z + (b.z - a.z) * k), exit: V3(0, 0, 0) };
    sc.ride = true; return;
  }
  puff('💫', hero.pos.clone().setY(hero.pos.y + 2), { size: 1.4 });
  warp(hero, spawnOf(S));
}
export function secretsUse(act, hero, save, ctx) {
  if (!sc) return;
  const { toast, SFX } = ctx, s = sv(save);
  if (act === 'album') return album(save, ctx);
  if (act.startsWith('go_')) {
    const S = BY[act.slice(3)]; if (!S) return;
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом в тайный ход не пролезть<small>сначала отнеси яйцо домой</small>'); return; }
    if (S.id === 'upside' && !s.found.upside) return books(S, hero, save, ctx, []);
    return enter(S, hero, save, ctx, !s.found[S.id]);
  }
  if (act.startsWith('out_')) {
    const S = BY[act.slice(4)]; if (!S) return;
    if (S.sky) {                                                                     // 🌈 по радуге — во двор
      hero.climb = { t: 0, dur: 4.5, sitPose: true, coast: true, ride: k => RAINBOW.getPointAt(k).add(V3(0, 0.2, 0)), exit: V3(-2, -1, -1) };
      SFX.whoosh(); toast('🌈 Ух-х-х! По радуге — во двор!'); return;
    }
    const [x, y, z] = S.at; SFX.whoosh(); puff('💫', hero.pos.clone().setY(hero.pos.y + 2), { size: 1.2 });
    warp(hero, V3(x, y + 0.2, z), hero.face);
    return;
  }
  if (act.startsWith('gift_')) return openGift(BY[act.slice(5)], hero, save, ctx);
  if (act.startsWith('do_')) return play(act.slice(3), hero, save, ctx);
}
// 📚 книги по радуге: каждый раз выбираешь, какая книга следующая
function books(S, hero, save, ctx, got) {
  const next = BOOKS[got.length];
  if (!next) return enter(S, hero, save, ctx, true);
  const wrong = BOOKS.filter((b, i) => i !== got.length); const opts = [next, ...[...wrong].sort(() => Math.random() - 0.5).slice(0, 2)].sort(() => Math.random() - 0.5);
  const row = got.map(i => BOOKS[i][0]).join(' ') + (got.length ? ' ' : '') + '❓';
  ctx.talk('📚 Книги по радуге', `На полке ${BOOKS.length} книг — поставь их по цветам радуги!<br><small>🌈 как у радуги: сверху — красный, а дальше?</small><br><br><b style="font-size:26px">${row}</b><br><br>Какая книга следующая?`,
    [...opts.map(b => [`${b[0]} ${b[1][0].toUpperCase() + b[1].slice(1)}`, () => {
      if (b === next) { ctx.SFX.collect(); books(S, hero, save, ctx, [...got, BOOKS.indexOf(b)]); }
      else { ctx.SFX.nope(); ctx.toast(`📚 Не-а, ${b[1]} не подходит — книги упали!<small>начинай сначала: сначала красная, потом оранжевая…</small>`); }
    }]), ['👋 Потом', null]]);
}
// 🥁 барабан на чердаке: 5 ударов подряд — открывается люк (castle.js зовёт при каждом ударе)
export function secretsDrum(save, ctx) {
  if (!sc) return;
  const s = sv(save), D = sc.drum;
  if (s.open.pillow) return;
  D.n = D.t > 0 ? D.n + 1 : 1; D.t = 2.5;
  if (D.n >= 5) { s.open.pillow = true; ctx.persist(); sc.hatch.visible = true; ctx.SFX.chest(); puff('✨', V3(2.5, f3 + 1, -89), { size: 1.6 }); ctx.toast('🥁 Бум-бум-бум-бум-бум! Скрип… В полу открылся люк!<small>подойди к люку рядом с барабаном и жми ⬇️</small>'); }
  else ctx.toast(`🥁 Бум! ${'🥁'.repeat(D.n)}`);
}
function openGift(S, hero, save, ctx) {
  const s = sv(save); if (!S || s.got[S.id]) return;
  s.got[S.id] = true; sc.chests[S.id].lid.rotation.x = -1.2;
  const G = S.gift, [cx, cy, cz] = chestAt(S);
  ctx.SFX.fanfare(); confetti(V3(cx, cy + 1.5, cz), 70); addCrowns(save, 10);
  if (G.kind === 'pet') sc.petQ.push({ s: G.key, why: `найти тайную комнату «${S.name}»`, note: `Это питомец из тайной комнаты замка «${S.name}». Таких нет ни в одном яйце! Всего тайн в замке ${SECRETS.length} — подсказки на 🗺️ Карте тайн у входа в тронный зал.` });
  else if (G.kind === 'trail' || G.kind === 'buddy') { const GR = gear(save); GR.own[G.kind + ':' + G.key] = true; GR[G.kind] = G.key; }
  else if (G.kind === 'cloth') { const W = ward(save); W.own[G.key] = true; const slot = G.key.startsWith('s_') ? 'suit' : 'cape'; W.wear[slot] = G.key; if (slot === 'suit') W.wear.shirt = null; dressHero(hero.model, W.wear); }
  ctx.persist();
  const left = SECRETS.length - Object.keys(s.got).length;
  ctx.toast(`🎁 ${G.text}! +10 👑<small>${left ? `тайн осталось: ${left} · подсказки — на 🗺️ Карте тайн у входа в тронный зал` : 'ВСЕ ТАЙНЫ НАЙДЕНЫ!'}</small>`);
  if (G.kind !== 'pet') ctx.kid?.();
}
function play(id, hero, save, ctx) {
  const { toast, SFX } = ctx, p = hero.pos, R = BY[id]?.room;
  if (id === 'candy') { hero.jumpT = 40; SFX.pop(); puff(pick(['🍬', '🍭', '🍫', '🧁']), p.clone().setY(p.y + 3), { size: 1.3 }); toast(pick(['🍬 Ням! Конфета-попрыгунчик: прыгаешь выше!', '🍭 Хрум! Леденец-скакунец!', '🧁 Ам! Кексик-прыгексик!'])); return; }
  if (id === 'echo') {
    const w = pick(['Ау', 'Привет', ctx.name, 'Я рыцарь', 'Ку-ку']); SFX.boom();
    [0, 700, 1400, 2100].forEach((ms, i) => setTimeout(() => { if (!sc) return; puff('🗣️', V3(R.x + rnd(-4, 4), Y0 + 2 + i * 0.6, R.z + rnd(-4, 2)), { size: 1.4 - i * 0.25, rise: 1 }); }, ms));
    toast(`🗣️ «${w}!» … «${w.toLowerCase()}!» … «${w.toLowerCase().slice(-2)}…» … «${w.toLowerCase().slice(-1)}…»`); return;
  }
  if (id === 'upside') { sc.flipTo = sc.flipTo ? 0 : Math.PI; SFX.whoosh(); toast(sc.flipTo ? '🙃 Вжух! Комната перевернулась — теперь всё на полу!' : `🙃 Оп! Всё снова вверх тормашками!<small>${pick(JOKES.upside)}</small>`); return; }
  if (id === 'gallery') { const e = pick(['🐱', '🐶', '🦖', '🚀', '🌈', '🍕', '🐙', '🌻', '🦄', '🐉', '⛵', '🍦']); sc.canvas.material.map = emojiTex(e); SFX.pop(); confetti(V3(R.x, Y0 + 2.5, R.z + 0.6), 20); toast(`🎨 Ты нарисовал${ctx.mama ? 'а' : ''} ${e}! Настоящий художник!`); return; }
  if (id === 'mouse') { SFX.meow?.(); toast(`🐭 Мышонок: «${pick(JOKES.mouse)}»`); return; }
  if (id === 'winter') {
    if (sc.snowmen.length >= 6) { const o = sc.snowmen.shift(); o.parent?.remove(o); }
    const f = hero.face, m = snowman(sc.g, p.x + Math.sin(f) * 1.8, p.z + Math.cos(f) * 1.8, 0.6 + Math.random() * 0.3, true); m.rotation.y = f + Math.PI; sc.snowmen.push(m);
    SFX.pop(); puff('❄️', p.clone().setY(p.y + 2), { size: 1.2 }); toast(pick(['⛄ Снеговик готов!', '⛄ Ещё один снеговичок!', '⛄ Морковку на нос — и готово!'])); return;
  }
  if (id === 'grotto') { hero.bubT = 12; SFX.bubbles?.(); toast('🫧 Буль-буль-буль! Пузыри!'); }
}
// 🗺️ карта тайн: что найдено, подсказки к остальным, спутники и след из тайных комнат (взять / убрать)
function album(save, ctx) {
  const s = sv(save), n = Object.keys(s.found).length, G = gear(save);
  const rows = SECRETS.map(S => s.found[S.id] ? `✅ ${S.icon} <b>${S.name}</b>${s.got[S.id] ? ` — 🎁 ${S.gift.text.split(' — ')[0]}` : ' — сундук 🎁 ещё не открыт!'}` : `🔒 ??? — 💡 ${S.hint}`).join('<br>');
  const fin = s.final ? '<br><br>🏆 Все тайны найдены! Золотой дракончик тайн живёт в загоне.' : `<br><br>🏆 Найди все ${SECRETS.length} — получишь Золотого дракончика тайн!`;
  const toggles = SECRETS.filter(S => s.got[S.id] && (S.gift.kind === 'trail' || S.gift.kind === 'buddy')).map(S => {
    const k = S.gift.kind, on = G[k] === S.gift.key, T0 = (k === 'trail' ? TRAILS : BUDDIES)[S.gift.key];
    return [on ? `❌ Убрать: ${T0.icon} ${T0.name}` : `✅ Взять с собой: ${T0.icon} ${T0.name}`, () => { G[k] = on ? null : S.gift.key; ctx.persist(); ctx.toast(on ? `${T0.icon} ${T0.name} отдыхает` : `${T0.icon} ${T0.name} снова с тобой!`); }];
  });
  ctx.talk(`🗺️ Карта тайн замка · ${n}/${SECRETS.length}`, rows + fin, [...toggles, ['👍 Пойду искать!', null]]);
}
// подсказка для хрустального шара: следующая не найденная тайна
export function secretHint(save) {
  const s = sv(save), S = SECRETS.find(q => !s.found[q.id]);
  return S ? `Говорят, ${S.hint}…` : null;
}

// ================= раз в кадр =================
export function updateSecrets(dt, hero, save, ev) {
  if (!sc) return;
  sc.t += dt;
  const p = hero.pos, s = sv(save), S = roomOf(p);
  sc.drum.t = Math.max(0, sc.drum.t - dt);
  sc.torch.scale.y = 1 + Math.sin(sc.t * 12) * 0.15;
  sc.seat.position.y = TW.h + 1 + Math.sin(sc.t * 2) * 0.2;
  // камера: под землёй не ниже пола комнаты и ближе к герою
  const under = !!S && !S.sky;
  if (under || (S && S.sky)) { hero.camFloor = under ? (S?.room.pit ? Y0 - 2.6 : Y0 + 0.4) : undefined; hero.camMax = S?.sky ? undefined : 7; sc.cam = true; }
  else if (sc.cam) { hero.camFloor = undefined; sc.cam = false; }
  // искорки у ещё не найденных входов — чтобы было с чего начать
  if ((sc.sparkT -= dt) <= 0) {
    sc.sparkT = 3;
    for (const Q of SECRETS) { if (s.found[Q.id] || (Q.id === 'pillow' && !s.open.pillow)) continue; const [x, y, z] = Q.at; if (near(p, x, z, 12) && Math.abs(p.y - y) < 5) puff('✨', V3(x, y + 1.8, z), { size: 0.9, rise: 0.6 }); }
    if (near(p, -21.5, -87.5, 12) && p.y < 3 && !s.found.mouse) puff('🐭', V3(-21.6, 1.2, -87.5), { size: 0.8, rise: 0.5 });
    if (near(p, -21.5, -84, 10) && Math.abs(p.y - f2) < 3 && !s.found.winter) puff('❄️', V3(-21.5, f2 + 2.4, -84.2), { size: 0.8, rise: 0.4 });
  }
  if (sc.ride && !hero.climb) { sc.ride = false; }
  // комнаты
  if (S?.id === 'pillow' && hero.grounded && p.y < Y0 + 0.3 && !near(p, S.room.x, S.room.z + S.room.d / 2 - 1.4, 2.6)) {   // пол-батут (у двери — нет, чтобы выйти)
    hero.vel.y = 17.5; hero.grounded = false; ev.sfx.push('boing'); puff(pick(['🪶', '💨', '⭐']), p.clone().setY(p.y + 0.5), { size: 0.9, rise: 0.8 });
  }
  if (S?.id === 'lava' && p.y < Y0 - 1.2 && !hero.climb) {                        // упал в лаву — назад на старт
    ev.sfx.push('caught'); puff('🔥', p.clone().setY(p.y + 1.5), { size: 1.8 }); warp(hero, spawnOf(S)); ev.says = ev.says || []; ev.says.push('🔥 Ой, горячо! Попробуй ещё раз<small>прыгай с камня на камень</small>');
  }
  if (S && (sc.roomFx -= dt) <= 0) {
    sc.roomFx = S.id === 'winter' ? 0.25 : 0.8;
    if (S.id === 'winter') puff('❄️', V3(S.room.x + rnd(-6, 6), Y0 + 5, S.room.z + rnd(-6, 6)), { size: 0.7, rise: -1.6, life: 2.6 });
    if (S.id === 'lava') puff('🔥', V3(S.room.x + rnd(-7, 7), Y0 - 1.8, S.room.z + rnd(-7, 7)), { size: 1, rise: 1.4 });
    if (S.id === 'grotto') puff('🫧', V3(S.room.x + rnd(-6, 6), Y0 + 0.5, S.room.z + rnd(-6, 6)), { size: 0.7, rise: 2.4, life: 2.2 });
    if (S.id === 'cloud') puff(pick(['☀️', '🌈', '✨']), V3(CLOUD.x + rnd(-6, 6), CLOUD.y + 3, CLOUD.z + rnd(-6, 6)), { size: 0.9, rise: 0.6 });
  }
  if (sc.upside) { sc.flip += (sc.flipTo - sc.flip) * Math.min(1, dt * 2.5); sc.upside.rotation.z = Math.PI - sc.flip; }
  for (const m of sc.mice) { m.a += dt * m.sp; const R = BY.mouse.room; m.g.position.set(R.x + Math.cos(m.a) * m.r, Y0, R.z + 1 + Math.sin(m.a) * m.r); m.g.rotation.y = -m.a; }
  for (const f of sc.fish) { f.a += dt * f.sp; f.s.position.set(f.cx + Math.cos(f.a) * f.r, f.y + Math.sin(sc.t * 1.5 + f.a) * 0.3, f.cz + Math.sin(f.a) * f.r); }
  sc.weeds.forEach((w, i) => { w.rotation.z = Math.sin(sc.t * 1.3 + i) * 0.15; w.rotation.x = Math.cos(sc.t * 1.1 + i) * 0.1; });
  // подарки-питомцы — по одному; все тайны — Золотой дракончик тайн
  if (!s.final && SECRETS.every(Q => s.got[Q.id])) {
    s.final = true; ev.save = true; addCrowns(save, 100); ev.big = true;
    sc.petQ.push({ s: 'r_keeper', why: `найти все ${SECRETS.length} тайн замка`, note: `Ты нашёл все тайные комнаты замка! Король Добрыня дарит Золотого дракончика тайн и 100 королевских корон 👑.` });
  }
  if (!ev.pet && sc.petQ.length) ev.pet = sc.petQ.shift();
}
