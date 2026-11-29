// Королевский замок 🏰 — чем там заняться. «Путь рыцаря»: король Добрыня даёт 8 заданий, за все — посвящение в рыцари
// (доспехи, радужное легендарное яйцо, короны 👑). Короны — своя валюта замка (castlecore.js), тратятся на ярмарке. Задания и занятия:
//   🗝️ 5 золотых ключей спрятаны по замку (башня, ров, тайная комната, шкаф в спальне, логово дракона) → 💰 сокровищница;
//   📖 тайная комната: в библиотеке один шкаф — дверь (потяни красную книгу);
//   🛏️ королевская кровать прыгает как батут — так достаёшь до верха шкафа;
//   🧪 волшебник Звездочёт: собери перо, кувшинку и звёздочку → зелье суперпрыжка (потом — раз в 3 минуты);
//   🏇 рыцарский турнир: скачешь на лошадке, прыжок — удар копьём, снимай кольца;
//   🏹 тир: мишени ездят, жми 🏹 вовремя;
//   👻 прятки с привидением Кузей: он прячется по комнатам и хихикает, 5 раз в день;
//   🥧 кухня: печь даёт пироги → отнеси дракончику Огоньку (через калитку) → 3 пирога — друг, катает над замком 🐉.
import { T, scene, group, box, mat } from './engine.js';
import { addCollider, onLevelReset } from './world.js';
import { makeLabel, puff, confetti, sprite, emojiTex } from './fx.js';
import { buildHero } from './hero.js';
import { dressHero } from './clothes.js';
import { buildDino } from './animals.js';
import { B } from './balance.js';
import { CASTLE, PAL, ROOMS, SHOPS, FAIR_Z, STONE2, GOLD, RED, castleSave, today, V3, near, label, fmt, crowns, addCrowns, addCrownsDaily, crownChip } from './castlecore.js';
import { SPECIES } from './pets.js';
import { hatOn } from './clothes.js';
import { gear, MOUNTS, BUDDIES, TRAILS } from './royalgear.js';
import { makeEgg } from './world.js';

const f2 = PAL.f2, f3 = PAL.f3;
const KEYS = [
  { id: 'tower', x: 19.4, y: 32, z: -69.2, where: 'на верхушке Главной башни' },
  { id: 'moat', x: -41, y: -0.9, z: -100, where: 'на дне рва, с западной стороны' },
  { id: 'secret', x: -21, y: f2, z: -104.8, where: 'в тайной комнате библиотеки' },
  { id: 'wardrobe', x: -21.5, y: f2 + 3, z: -82.9, where: 'на шкафу в спальне короля (прыгай с кровати!)' },
  { id: 'lair', x: 7, y: 0, z: -158, where: 'у спящего Золотого дракона' },
];
const ING = [
  { id: 'feather', icon: '🪶', name: 'гусиное перо', x: -20, y: 0, z: -60, where: 'во дворе, слева от ворот, где гуси' },
  { id: 'lily', icon: '🪷', name: 'кувшинка', x: -41, y: -0.9, z: -62, where: 'во рву' },
  { id: 'star', icon: '⭐', name: 'звёздочка', x: 27, y: f3, z: -95, where: 'на балконе обсерватории' },
];
// где прячется Кузя: координаты и «где-то …» для подсказки
const SPOTS = [
  [-12, 0, -84, 'в столовой'], [-21, 0, -97.5, 'на кухне'], [21, 0, -101, 'в оружейной'], [6.6, 0, -97, 'в тронном зале'],
  [-11, f2, -104, 'в библиотеке'], [-21, f2, -91, 'в спальне'], [-20, f3, -84, 'у волшебника'], [0, f3, -105, 'на чердаке'],
  [20, f3, -83.5, 'в обсерватории'], [20, 32, -74.5, 'на Главной башне'], [-34.5, 11, -49.5, 'в башенке на стене'], [3.5, 0, -64, 'у фонтана'],
  [18, 0, -91, 'в зале с лестницей'], [-34.5, 11, -110.5, 'в дальней башенке'],
];
const LISTS = { x: -56, z0: -46, z1: -112, rings: [-64, -80, -96], ringX: -54.2 };
const RANGE = { x: 27.5, z: -85, tz: -105 };
const DRAGON = { x: 37, z: -148 }, TROUGH = { x: 29, z: -141 };
const FLY = new T.CatmullRomCurve3([[36, 4, -146], [26, 22, -130], [-10, 32, -128], [-46, 34, -95], [-40, 36, -45], [0, 38, -28], [44, 36, -50], [46, 32, -100], [40, 18, -136], [34, 3, -144]].map(([x, y, z]) => V3(x, y, z)));
export const PLAY_BUSY = [[-64, -46, -116, -40], [18, 48, -162, -126]];   // тут деревья не сажать

export const TASKS = [
  { id: 'keys', icon: '🗝️', t: 'Найди 5 золотых ключей', n: cs => Object.keys(cs.keys || {}).length, of: 5 },
  { id: 'treasury', icon: '💰', t: 'Открой сокровищницу (2 этаж)', n: cs => cs.treasury ? 1 : 0, of: 1 },
  { id: 'secret', icon: '📖', t: 'Найди тайную комнату в библиотеке', n: cs => cs.secret ? 1 : 0, of: 1 },
  { id: 'potion', icon: '🧪', t: 'Свари зелье у волшебника (3 этаж)', n: cs => cs.brewed ? 1 : 0, of: 1 },
  { id: 'joust', icon: '🏇', t: 'Турнир: сними 3 кольца за заезд', n: cs => cs.joustBest || 0, of: 3 },
  { id: 'archery', icon: '🏹', t: 'Тир: 10 попаданий', n: cs => cs.hits || 0, of: 10 },
  { id: 'ghost', icon: '👻', t: 'Найди привидение Кузю 5 раз', n: cs => cs.gtotal || 0, of: 5 },
  { id: 'dragon', icon: '🐉', t: 'Подружись с дракончиком: 3 пирога', n: cs => cs.fed || 0, of: 3 },
];
// 🐾 Королевский зверинец: за каждый подвиг — свой особый питомец (в яйцах не встречается, «небесный» доход, с короной)
export const ROYAL = [
  { s: 'r_lion', why: 'открыть сокровищницу', ok: cs => !!cs.treasury },
  { s: 'r_ogonyok', why: 'подружиться с Огоньком (3 пирога)', ok: cs => (cs.fed || 0) >= 3 },
  { s: 'r_pony', why: 'снять 3 кольца на турнире', ok: cs => (cs.joustBest || 0) >= 3 },
  { s: 'r_ghostcat', why: 'найти Кузю 5 раз', ok: cs => (cs.gtotal || 0) >= 5 },
  { s: 'r_owl', why: 'отгадать 9 загадок Мудрослава', ok: cs => (cs.riddles || 0) >= 9 },
  { s: 'r_frog', why: 'испечь с поваром 3 тарелки блинчиков', ok: cs => (cs.pancakes || 0) >= 3 },
  { s: 'r_swan', why: 'вернуть принцессе куклу 3 раза', ok: cs => (cs.dolls || 0) >= 3 },
  { s: 'r_unicorn', why: 'стать рыцарем', ok: cs => !!cs.knight },
];
const done = (cs, T0) => Math.min(T0.n(cs), T0.of) >= T0.of;
export const allDone = cs => TASKS.every(t => done(cs, t));

let pl = null;
const pie = { mesh: null };                                  // пирог на голове живёт дольше сектора
onLevelReset(() => { pl = null; dropPie(); const el = document.getElementById('crownChip'); if (el) el.style.display = 'none'; });
function dropPie() { if (pie.mesh?.parent) pie.mesh.parent.remove(pie.mesh); pie.mesh = null; }

// ================= постройка =================
export function buildPlay(g, save) {
  const cs = castleSave(save);
  if (!cs.keys) cs.keys = {};
  if (!cs.ing) cs.ing = {};
  if (!cs.done) cs.done = {};
  pl = { g, t: 0, keys: [], ings: [], hint: 0, bedT: 0, joust: null, arrow: null, cool: 0, ghost: null, ride: null };
  // король Добрыня у трона и волшебник Звездочёт у котла
  pl.king = npc(g, ROOMS.king, 0, { skin: 0xf2c29a, shirt: 0xc8262b, pants: 0x6a2a8a, shoes: 0x2b1a10, sole: 0x1a1010, hair: 0xeeeeee, hairHi: 0xffffff, style: 'crop', beard: 0xf4f4f4, apron: 0x8a2ab8 }, { hat: 'crown', cape: 'cape_red' }, '👑 Король Добрыня');
  pl.wizard = npc(g, ROOMS.wizard, Math.PI / 2, { skin: 0xf6d0b0, shirt: 0x5a3fbf, pants: 0x3a2a8a, shoes: 0x2b1a10, sole: 0x111111, hair: 0xd8d8d8, hairHi: 0xf0f0f0, style: 'crop', beard: 0xffffff, apron: 0x4a3aa8 }, { hat: 'r_wizard', cape: 'cape_star' }, '🧙 Звездочёт');
  // ключи (ещё не найденные)
  for (const k of KEYS) if (!cs.keys[k.id]) pl.keys.push({ ...k, m: keyMesh(g, k.x, k.y + 0.9, k.z) });
  // ингредиенты зелья (пока зелье не сварено)
  // крупно, на светящемся круге и с подписью — чтобы было видно издалека
  if (!cs.brewed) for (const i of ING) if (!cs.ing[i.id]) {
    const s = sprite(emojiTex(i.icon), 1.7); s.position.set(i.x, i.y + 1.3, i.z); g.add(s);
    const ring = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.06, 20), new T.MeshBasicMaterial({ color: 0xc8ff9a, transparent: true, opacity: 0.6 })); ring.position.set(i.x, i.y + 0.05, i.z); ring.userData.dynamic = true; g.add(ring);
    const l = label(i.x, i.y + 2.7, i.z, `${i.icon} для зелья`, '#c8ffb0', 3, 0.75);
    pl.ings.push({ ...i, s, ring, l });
  }
  // 📖 тайная дверь-шкаф: потяни красную книгу
  const Bc = ROOMS.bookcase, bg = group(g, Bc.x, f2, Bc.z); bg.userData.dynamic = true;
  box(bg, 0.6, 5.6, 2.4, 0x7a4a24, 0, 2.8, 0);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(bg, 0.1, 0.7, 0.26, [0x3a6fd8, 0x2e8b3a, 0xffd23f, 0x9b6bff][(i + r) % 4], 0.33, 0.75 + r * 1.1, -1 + i * 0.36, { shadow: false });
  box(bg, 0.3, 0.8, 0.26, RED, 0.42, 0.8 + 2 * 1.1, 0.4, { shadow: false });           // та самая книга
  pl.book = { g: bg, col: addCollider({ x0: Bc.x - 0.3, x1: Bc.x + 0.3, y0: f2, y1: f2 + 6, z0: Bc.z - 1.2, z1: Bc.z + 1.2 }), open: cs.secret ? 1 : 0 };
  if (cs.secret) { bg.position.z = Bc.z + 2.4; pl.book.col.off = true; }
  // 💰 дверь сокровищницы и сундук внутри
  const Td = ROOMS.treasuryDoor, dg = group(g, Td.x - 1.2, f2, Td.z); dg.userData.dynamic = true;
  box(dg, 2.4, 3.6, 0.3, 0x8a5a2b, 1.2, 1.8, 0); for (const y of [0.8, 2.8]) box(dg, 2.4, 0.2, 0.34, 0x555a6a, 1.2, y, 0);
  box(dg, 0.5, 0.6, 0.4, GOLD, 1.2, 1.8, 0.05);
  pl.door = { g: dg, col: addCollider({ x0: Td.x - 1.2, x1: Td.x + 1.2, y0: f2, y1: f2 + 3.6, z0: Td.z - 0.3, z1: Td.z + 0.3 }), a: cs.treasury ? -1.5 : 0 };
  pl.door.lbl = makeLabel(3, 0.75, { face: 0 }); pl.door.lbl.position.set(Td.x, f2 + 4.2, Td.z + 0.36); g.add(pl.door.lbl);   // табличка на стене над дверью
  if (cs.treasury) { dg.rotation.y = -1.5; pl.door.col.off = true; }
  const Ch = ROOMS.chest, cg = group(g, Ch.x, f2, Ch.z); cg.userData.dynamic = true;
  box(cg, 1.8, 1, 1.2, 0xa0622a, 0, 0.5, 0); box(cg, 1.9, 0.14, 1.3, GOLD, 0, 0.8, 0);
  const lid = group(cg, 0, 1, -0.6); box(lid, 1.8, 0.4, 1.2, 0xb8742f, 0, 0.2, 0.6); box(lid, 0.35, 0.35, 0.1, GOLD, 0, 0.05, 1.22);
  addCollider({ x0: Ch.x - 0.9, x1: Ch.x + 0.9, y0: f2, y1: f2 + 1.1, z0: Ch.z - 0.6, z1: Ch.z + 0.6 });
  pl.chest = { lid, lbl: label(Ch.x, f2 + 2.5, Ch.z, '', '#ffffff', 3.6, 0.9) };
  // 🍽️ кормушка и дракончик Огонёк
  solid0(g, 3, 0.8, 1.6, 0x8a5a2b, TROUGH.x, 0, TROUGH.z); box(g, 2.6, 0.1, 1.2, 0x5a3a1e, TROUGH.x, 0.82, TROUGH.z, { shadow: false });
  label(TROUGH.x, 3, TROUGH.z, '🍽️ Принеси сюда пирог', '#ffffff', 4.6, 1.1);
  buildFair(g);
  const drg = group(g, DRAGON.x, 0, DRAGON.z); drg.userData.dynamic = true; drg.rotation.y = -Math.PI / 2 - 0.4;
  const dm = buildDino(drg, { body: 0xff8a1a, belly: 0xffe0a0, spikes: 0xffd23f, wings: 0xff5a3d }); dm.root.scale.setScalar(2.4);
  pl.dragon = { g: drg, m: dm, home: drg.position.clone(), rot: drg.rotation.y, lbl: label(DRAGON.x, 7, DRAGON.z, '', '#ffd23f', 6, 1.4) };
  // 🏇 ристалище: песок, ограда, стойки с кольцами, лошадка
  box(g, 7, 0.06, 70, 0xe8d39a, LISTS.x + 1, 0.03, (LISTS.z0 + LISTS.z1) / 2, { shadow: false, studs: true });
  for (const x of [LISTS.x - 3.4, LISTS.x + 4.6]) { box(g, 0.25, 0.25, 68, x < LISTS.x ? RED : 0x3a6fd8, x, 1, (LISTS.z0 + LISTS.z1) / 2); for (let z = LISTS.z0; z > LISTS.z1; z -= 6) box(g, 0.3, 1.2, 0.3, 0x6a3f1e, x, 0.6, z); }
  pl.rings = LISTS.rings.map(z => {
    box(g, 0.3, 3.8, 0.3, 0x6a3f1e, LISTS.ringX + 1.6, 1.9, z); box(g, 1.6, 0.2, 0.2, 0x6a3f1e, LISTS.ringX + 0.8, 3.7, z);
    const r = group(g, LISTS.ringX, 3.0, z); r.userData.dynamic = true;
    for (const [w, h, dy, dz] of [[0.15, 0.15, 0.45, 0], [0.15, 0.15, -0.45, 0], [0.15, 1, 0, 0.45], [0.15, 1, 0, -0.45]]) box(r, w, dz ? h : 0.15, dz ? 0.15 : 1, GOLD, 0, dy, dz, { shadow: false });
    return { z, g: r, taken: false };
  });
  pl.horse = horse(g, LISTS.x, LISTS.z0 + 2);
  label(LISTS.x, 5, LISTS.z0 + 2, '🏇 Рыцарский турнир', '#ffe14d', 6, 1.4);
  pl.joustLbl = label(LISTS.x + 4, 3.6, LISTS.z0, '', '#ffffff', 4.6, 1);
  // 🏹 тир во дворе: коврик, мишени ездят туда-сюда
  box(g, 2.4, 0.08, 2.4, 0xff8a1a, RANGE.x, 0.04, RANGE.z, { shadow: false });
  box(g, 6.5, 0.2, 0.2, 0x6a3f1e, RANGE.x + 0.5, 1.2, RANGE.tz - 0.6); box(g, 6.5, 0.2, 0.2, 0x6a3f1e, RANGE.x + 0.5, 3.4, RANGE.tz - 0.6);
  pl.targets = [[0.9, 0], [1.4, 2], [1.9, 4]].map(([sp, ph], i) => {
    const t = group(g, RANGE.x, 1.4 + i * 0.85, RANGE.tz - i * 0.01); t.userData.dynamic = true;
    for (const [s, c] of [[1.3, 0xffffff], [0.95, RED], [0.6, 0xffffff], [0.28, RED]]) box(t, s, s, 0.1 + (1.3 - s) * 0.1, c, 0, 0, 0, { shadow: false });
    return { g: t, sp, ph, spin: 0 };
  });
  const ar = group(g, 0, -10, 0); ar.userData.dynamic = true; box(ar, 0.08, 0.08, 1.2, 0x8a5a2b); box(ar, 0.18, 0.18, 0.2, 0xd8dce8, 0, 0, -0.6); box(ar, 0.25, 0.04, 0.25, RED, 0, 0, 0.55);
  pl.arrowM = ar;
  pl.rangeLbl = label(RANGE.x, 3.4, RANGE.z + 0.4, '', '#ffffff', 3.8, 0.9);
  label(RANGE.x, 4.5, RANGE.z + 0.4, '🏹 Тир', '#ffe14d', 2.6, 0.9);
  // 👻 привидение Кузя
  const gh = group(g, 0, -20, 0); gh.userData.dynamic = true;
  const gm = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, emissive: 0x8090b0, emissiveIntensity: 0.3 });
  const body = new T.Mesh(new T.BoxGeometry(1.1, 1.3, 0.9), gm); body.position.y = 0.9; gh.add(body);
  for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.BoxGeometry(0.32, 0.35, 0.9), gm); t.position.set(-0.36 + i * 0.36, 0.12 - (i % 2) * 0.1, 0); gh.add(t); }
  for (const sx of [-1, 1]) { box(gh, 0.2, 0.28, 0.05, 0x1d1d23, sx * 0.22, 1.15, 0.46, { shadow: false }); const a = new T.Mesh(new T.BoxGeometry(0.4, 0.2, 0.3), gm); a.position.set(sx * 0.7, 0.95, 0); gh.add(a); }
  box(gh, 0.22, 0.18, 0.05, 0x1d1d23, 0, 0.75, 0.46, { shadow: false });
  pl.ghost = { g: gh, k: 0, i: cs.gspot ?? 0, lbl: makeLabel(3, 0.8) }; scene.add(pl.ghost.lbl); pl.ghost.lbl.visible = false;
  refreshLabels(cs);
  // 👑 монетки-короны по всему замку: до 8 сразу, новая — каждые 15 секунд в другом месте
  pl.crownMs = []; pl.crownT = 0;
  for (let i = 0; i < 8; i++) spawnCrown(g);
}
// где появляются коронки: двор, стены, дворец (3 этажа), Главная башня, ров, луг вокруг
const CROWN_SPOTS = [
  [-28, 0, -58], [-20, 0, -56], [10, 0, -58], [20, 0, -57], [-8, 0, -74], [8, 0, -74], [28, 0, -66], [-30, 0, -82], [30, 0, -92], [-29, 0, -104], [29, 0, -104], [0, 0, -62],
  [-20, 11, -49.5], [20, 11, -49.5], [-34.5, 11, -68], [34.5, 11, -95], [0, 11, -110.5], [-34.5, 11, -100], [34.5, 11, -62],
  [-15, 0, -84], [-20, 0, -99], [19, 0, -104], [14, 0, -90], [-4, 0, -92], [-12, f2, -102], [-20, f2, -90], [15, f2, -92.6], [0, f2, -82.5],
  [0, f3, -100], [-15, f3, -90], [17, f3, -92], [22, 32, -72], [-41, -0.9, -80], [41, -0.9, -60], [0, -0.9, -117],
  [-40, 0, -25], [40, 0, -24], [-55, 0, -90], [55, 0, -90], [-48, 0, -140], [30, 0, -160], [-20, 0, -128], [55, 0, -130],
];
function spawnCrown(g) {
  const used = new Set(pl.crownMs.map(c => c.i)); let i, n = 0;
  do i = Math.floor(Math.random() * CROWN_SPOTS.length); while (used.has(i) && ++n < 50);
  const [x, y, z] = CROWN_SPOTS[i], big = Math.random() < 0.12, s = big ? 1.5 : 1;
  const c = group(g, x, y + 0.9, z); c.userData.dynamic = true;
  box(c, 0.6 * s, 0.22 * s, 0.6 * s, GOLD, 0, 0, 0, { shadow: false });
  for (const [dx, dz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) box(c, 0.12 * s, 0.25 * s, 0.12 * s, GOLD, dx * s, 0.2 * s, dz * s, { shadow: false });
  box(c, 0.15 * s, 0.15 * s, 0.05, big ? 0x3fa7ff : 0xff3a6a, 0, 0, 0.31 * s, { shadow: false });
  pl.crownMs.push({ i, x, y, z, m: c, n: big ? 3 : 1 });
}
const solid0 = (g, w, h, d, c, x, y, z) => { box(g, w, h, d, c, x, y + h / 2, z); addCollider({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 }); };
function npc(g, at, face, look, wear, name) {
  const m = buildHero(g, look); dressHero(m, wear);
  m.root.position.set(at.x, at.y, at.z); m.root.rotation.y = face; m.root.userData.dynamic = true;
  addCollider({ x0: at.x - 0.5, x1: at.x + 0.5, y0: at.y, y1: at.y + 2.6, z0: at.z - 0.5, z1: at.z + 0.5 });
  label(at.x, at.y + 3.5, at.z, name, '#ffe14d', 3.2, 0.8);
  return { m, at };
}
function keyMesh(g, x, y, z) {
  const k = group(g, x, y, z); k.userData.dynamic = true;
  for (const [w, h, dx, dy] of [[0.7, 0.14, 0, 0.3], [0.7, 0.14, 0, -0.06], [0.14, 0.5, -0.28, 0.12], [0.14, 0.5, 0.28, 0.12]]) box(k, w, h, 0.14, GOLD, dx, dy, 0, { shadow: false });
  box(k, 0.14, 0.9, 0.14, GOLD, 0, -0.55, 0, { shadow: false }); box(k, 0.3, 0.12, 0.14, GOLD, 0.15, -0.8, 0, { shadow: false }); box(k, 0.22, 0.12, 0.14, GOLD, 0.11, -0.6, 0, { shadow: false });
  return k;
}
function horse(g, x, z) {
  const h = group(g, x, 0, z); h.userData.dynamic = true; h.rotation.y = Math.PI;
  box(h, 1, 1, 2.2, 0xf4f0e8, 0, 1.4, 0); for (const [dx, dz] of [[-0.35, -0.8], [0.35, -0.8], [-0.35, 0.8], [0.35, 0.8]]) box(h, 0.3, 1, 0.3, 0xe8e0d0, dx, 0.5, dz);
  const nk = box(h, 0.5, 1.2, 0.6, 0xf4f0e8, 0, 2.1, 1); nk.rotation.x = 0.5; box(h, 0.5, 0.5, 1, 0xf4f0e8, 0, 2.7, 1.5);
  box(h, 0.15, 1, 0.8, 0xc8762a, 0, 2.5, 0.9); box(h, 0.2, 0.9, 0.2, 0xc8762a, 0, 1.3, -1.2);
  box(h, 1.1, 0.2, 1, RED, 0, 1.95, 0); box(h, 1.12, 0.5, 0.9, 0x3a6fd8, 0, 1.4, 0);
  return h;
}
function placePie(hero) {
  dropPie();
  const p = group(null); box(p, 0.9, 0.3, 0.9, 0xd8a050, 0, 0, 0); box(p, 0.7, 0.08, 0.7, 0x9a3a2a, 0, 0.18, 0); for (const dx of [-0.2, 0.2]) box(p, 0.08, 0.06, 0.7, 0xe8b860, dx, 0.24, 0);
  p.position.set(0, 3.15, 0.05); hero.model.root.add(p); pie.mesh = p;
}

const PIE_ROUTE = '🥧 Пирог у тебя на голове!<small>неси дракончику Огоньку: он живёт за замком — обойди ров справа (или через калитку в северной стене). Подойди к нему — он сам съест</small>';
const SELLER = {
  atelier: [{ skin: 0xf6d0b0, shirt: 0xff5a5a, pants: 0x3a2a5a, shoes: 0x2b1a10, sole: 0x111111, hair: 0x2a1a10, hairHi: 0x4a2a1a, style: 'long', cheeks: true }, { hat: 'tiara' }],
  eggs: [{ skin: 0xf2c29a, shirt: 0x3fa7ff, pants: 0x5a4a3a, shoes: 0x3a2a1a, sole: 0x1a1a1a, hair: 0xb0b0b0, hairHi: 0xd0d0d0, style: 'crop', beard: 0xd0d0d0, apron: 0xffffff }, { hat: 'cap_blue' }],
  bakery: [{ skin: 0xf8d0ae, shirt: 0xffffff, pants: 0x8a5a2b, shoes: 0x3a2a1a, sole: 0x1a1a1a, hair: 0xc8762a, hairHi: 0xe8a050, style: 'crop', apron: 0xffe8c0 }, {}],
  stable: [{ skin: 0xf2c29a, shirt: 0x3fae4a, pants: 0x6a4a2a, shoes: 0x4a2a12, sole: 0x2b1a0a, hair: 0x8a5a2a, hairHi: 0xa87a4a, style: 'crop', beard: 0x8a5a2a }, { hat: 'k_hood' }],
  potions: [{ skin: 0xf6d0b0, shirt: 0x9b6bff, pants: 0x3a2a8a, shoes: 0x2b1a10, sole: 0x111111, hair: 0xe8e8e8, hairHi: 0xffffff, style: 'long' }, { hat: 'r_wizard' }],
};
function buildFair(g) {
  for (const S of SHOPS) {
    const [look, wear] = SELLER[S.id];
    npc(g, { x: S.x, y: 0, z: FAIR_Z - 1.6 }, 0, look, wear, S.name);
    const top = 1.05, z = FAIR_Z + 0.3;
    if (S.id === 'atelier') ['k_helmet', 'tiara', 'jester'].forEach((id, i) => { const hd = group(g, S.x - 1.1 + i * 1.1, top + 0.35, z); box(hd, 0.7, 0.64, 0.66, 0xf2d2b8, 0, 0, 0); hd.scale.setScalar(0.6); hatOn(hd, id); });
    if (S.id === 'eggs') [[0xfff3d6, 0xc8a070, 'spots'], [0x3fa7ff, 0xffffff, 'stripes'], [0xffd23f, 0xff8a1a, 'stars']].forEach(([a, b, pt], i) => makeEgg(g, S.x - 1.1 + i * 1.1, top, z, 0.55, a, b, 0, pt));
    if (S.id === 'bakery') for (let i = 0; i < 3; i++) { box(g, 0.8, 0.3, 0.8, 0xd8a050, S.x - 1.1 + i * 1.1, top + 0.15, z); box(g, 0.6, 0.08, 0.6, [0x9a3a2a, 0xffd23f, 0x6a3f1e][i], S.x - 1.1 + i * 1.1, top + 0.33, z, { shadow: false }); }
    if (S.id === 'stable') { for (const [dx, c] of [[-1.1, 0xc8864a], [0, 0xfdfcff], [1.1, 0xffd23f]]) { box(g, 0.5, 0.35, 0.8, c, S.x + dx, top + 0.35, z); box(g, 0.25, 0.35, 0.25, c, S.x + dx, top + 0.6, z + 0.4); } box(g, 0.12, 0.25, 0.05, 0xffd23f, S.x, top + 0.9, z + 0.5); }
    if (S.id === 'potions') for (let i = 0; i < 4; i++) { const c = [0x7fff7a, 0xff5a8a, 0x3fa7ff, 0xffd23f][i]; box(g, 0.35, 0.5, 0.35, c, S.x - 1.2 + i * 0.8, top + 0.25, z); box(g, 0.15, 0.2, 0.15, 0xc8a070, S.x - 1.2 + i * 0.8, top + 0.6, z); }
  }
}
// окно лавки: что продают и почём (в коронах 👑). Купить — короны списываются, вещь сразу работает
function shopMenu(id, hero, save, ctx) {
  const { toast, SFX } = ctx, S = SHOPS.find(q => q.id === id);
  if (id === 'atelier') return ctx.atelier();
  const buy = (price, fn) => () => {
    if (crowns(save) < price) { SFX.nope(); toast(`👑 Не хватает корон<small>нужно ${price}, у тебя ${crowns(save)} · короны дают за дела в замке: задания короля, ключи, Кузю, куклу принцессы, блинчики…</small>`); return; }
    if (fn() === false) return;
    addCrowns(save, -price); SFX.buy(); ctx.persist();
  };
  // покупается один раз: потом в меню — «взять с собой» / «убрать» (бесплатно)
  const own = (slot, k, T0, text) => {
    const G = gear(save), key = slot + ':' + k;
    if (!G.own[key]) return [text, T0.price, () => { G.own[key] = true; G[slot] = k; confetti(hero.pos.clone().setY(hero.pos.y + 2), 40);
      toast(slot === 'mount' ? `${T0.icon} ${T0.name} — твой!<small>на улице жми кнопку ${T0.icon} — и скачи · ${T0.what}</small>` : slot === 'buddy' ? `${T0.icon} ${T0.name} теперь летает с тобой!<small>везде, куда бы ты ни пошёл</small>` : `${T0.icon} ${T0.name}!<small>побеги — и увидишь след</small>`); }];
    const on = G[slot] === k;
    return [text, 0, () => { G[slot] = on ? null : k; toast(on ? `${T0.icon} ${T0.name} отдыхает` : `${T0.icon} ${T0.name} снова с тобой!`); }, on ? `❌ Убрать: ${T0.icon} ${T0.name}` : `✅ Взять с собой: ${T0.icon} ${T0.name}`];
  };
  const busy = () => { if (ctx.carrying || pie.mesh) { SFX.nope(); toast('🙌 Руки заняты<small>сначала донеси то, что несёшь</small>'); return true; } return false; };
  const items = {
    eggs: [
      ['🥚 Легендарное яйцо', 15, () => ctx.egg(4, null)],                  // индексы — как в RARITY (pets.js): 4 легендарное, 5 мифическое, 6 небесное
      ['🥚 Мифическое яйцо', 45, () => ctx.egg(5, null)],
      ['🥚 Небесное яйцо', 120, () => ctx.egg(6, null)],
      ['🌈 Радужное мифическое яйцо', 250, () => ctx.egg(5, 'rainbow')],
      ['✨ Золотое мифическое: золотой питомец в 5 раз чаще', 80, () => ctx.egg(5, 'gold')],
      ['🔵 Пятнистое мифическое: большой питомец в 3 раза чаще', 70, () => ctx.egg(5, 'spots')],
      ['⚡ Быстрое небесное: вылупится в 2,5 раза быстрее', 150, () => ctx.egg(6, 'quick')],
    ],
    bakery: [
      ['🥧 Пирог для дракончика Огонька', 1, () => { if (busy()) return false; placePie(hero); toast(PIE_ROUTE); }],
      ['🍪 Пряник-попрыгунчик: прыжок выше 1 минуту', 2, () => { hero.jumpT = 60; toast('🍪 Хрум! Прыгаешь выше целую минуту'); }],
      ['🥐 Булочка-скороход: бегаешь быстрее 1 минуту', 2, () => { hero.boostT = 60; toast('🥐 Ам! Бегаешь быстрее целую минуту'); }],
    ],
    potions: [
      ['🧪 Зелье суперпрыжка (1 минута)', 4, () => { hero.potionT = 60; puff('✨', hero.pos.clone().setY(hero.pos.y + 3), { size: 1.4 }); toast('🧪 Буль-буль! Суперпрыжок на минуту<small>попробуй запрыгнуть на стену замка!</small>'); }],
      ['🎆 Волшебный салют над замком', 2, () => { ctx.fireworks(); toast('🎆 Бабах! Салют в честь тебя!'); }],
      ['⚡ Зелье скорости (1 минута)', 3, () => { hero.boostT = 60; toast('⚡ Вжух! Бегаешь быстрее целую минуту'); }],
      ['🎆 Салют-хлопушки ×3 — запускай где угодно (кнопка 🎆)', 3, () => { ctx.gear('fwork', 3); toast('🎆 Три хлопушки в рюкзаке!<small>жми 🎆 — и над тобой салют</small>'); }],
      ...Object.entries(TRAILS).filter(([, T0]) => !T0.secret).map(([k, T0]) => own('trail', k, T0, `✨ ${T0.icon} ${T0.name} — след за тобой, когда бежишь`)),
    ],
    stable: [
      ...Object.entries(MOUNTS).map(([k, T0]) => own('mount', k, T0, `${T0.icon} ${T0.name} — ${T0.what}`)),
      ...Object.entries(BUDDIES).filter(([, T0]) => !T0.secret).map(([k, T0]) => own('buddy', k, T0, `${T0.icon} ${T0.name} — летает рядом с тобой`)),
    ],
  }[id];
  ctx.talk(S.name, `Что желаете? У тебя 👑 ${crowns(save)}`, [...items.map(([n, price, fn, plain]) => [plain || `${n} — ${price} 👑`, buy(price, fn)]), ['👋 Пока', null]]);
}
function refreshLabels(cs) {
  if (!pl) return;
  const n = Object.keys(cs.keys).length;
  pl.door.lbl.userData.set(cs.treasury ? '' : `🔒 Ключей: ${n}/5`, { color: n >= 5 ? '#ffe14d' : '#ffffff' });
  pl.dragon.lbl.userData.set((cs.fed || 0) >= 3 ? '🐉 Огонёк — твой друг! Жми 🐲' : `🐉 Огонёк голодный: принеси 🥧 ${cs.fed || 0}/3`, { color: '#ffd23f' });
  pl.joustLbl.userData.set(`🏆 Рекорд: ${cs.joustBest || 0}/3`, { color: '#ffffff' });
  pl.rangeLbl.userData.set(`🎯 Попаданий: ${cs.hits || 0}`, { color: '#ffffff' });
}
const chestLeft = cs => Math.max(0, Math.ceil(((cs.chest || 0) + B.CHEST_EVERY * 1000 - Date.now()) / 1000));
const potionLeft = cs => Math.max(0, Math.ceil(((cs.potionAt || 0) + 180000 - Date.now()) / 1000));
function ghostDay(cs) { if (cs.gday !== today()) { cs.gday = today(); cs.gn = 0; } return cs.gn; }

// ================= кнопки =================
const at = (p, x, y, z, r, dy = 1.5) => near(p, x, z, r) && Math.abs(p.y - y) < dy;
export function playItems(hero, save) {
  if (!pl) return [];
  const p = hero.pos, cs = castleSave(save), out = [];
  if (hero.climb) return out;
  if (at(p, ROOMS.king.x, ROOMS.king.y, ROOMS.king.z, 2.8, 1.6)) out.push({ id: 'g_castle_king', icon: '💬' });
  if (at(p, ROOMS.throne.x, ROOMS.throne.y, ROOMS.throne.z + 0.8, 1.8, 1.2)) out.push({ id: 'g_castle_throne', icon: '👑' });
  if (at(p, ROOMS.wizard.x, f3, ROOMS.wizard.z, 2.6)) out.push({ id: 'g_castle_wizard', icon: '💬' });
  if (at(p, ROOMS.cauldron.x, f3, ROOMS.cauldron.z, 2.8)) out.push({ id: 'g_castle_potion', icon: '🧪' });
  if (!cs.secret && at(p, ROOMS.bookcase.x + 0.9, f2, ROOMS.bookcase.z, 1.9)) out.push({ id: 'g_castle_book', icon: '📖' });
  if (!cs.treasury && at(p, ROOMS.treasuryDoor.x, f2, ROOMS.treasuryDoor.z + 1, 2.2)) out.push({ id: 'g_castle_tdoor', icon: Object.keys(cs.keys).length >= 5 ? '🗝️' : '🔒' });
  if (cs.treasury && at(p, ROOMS.chest.x, f2, ROOMS.chest.z + 1, 2.4) && chestLeft(cs) === 0) out.push({ id: 'g_castle_chest', icon: '💰' });
  if (at(p, ROOMS.oven.x, 0, ROOMS.oven.z + 2.2, 2.4) && !pie.mesh) out.push({ id: 'g_castle_pie', icon: '🥧' });
  for (const S of SHOPS) if (near(p, S.x, FAIR_Z + 2.4, 2.4) && p.y < 1.5) out.push({ id: 'g_castle_shop_' + S.id, icon: '🛒' });
  if ((cs.fed || 0) >= 3 && near(p, DRAGON.x, DRAGON.z, 4.5) && p.y < 2) out.push({ id: 'g_castle_fly', icon: '🐲' });
  if (near(p, LISTS.x, LISTS.z0 + 2, 3.2) && p.y < 1.5) out.push({ id: 'g_castle_joust', icon: '🏇' });
  if (near(p, RANGE.x, RANGE.z, 1.8) && p.y < 1) out.push({ id: 'g_castle_shoot', icon: '🏹' });
  const G = pl.ghost; if (G.k > 0.6 && ghostDay(cs) < 5) { const s = SPOTS[G.i]; if (at(p, s[0], s[1], s[2], 2.8, 2)) out.push({ id: 'g_castle_ghost', icon: '🙈' }); }
  return out;
}

// ================= действия =================
export function playUse(act, hero, save, ctx) {
  if (!pl) return;
  const { toast, SFX } = ctx, cs = castleSave(save), p = hero.pos, he = ctx.mama ? 'а' : '';
  if (act === 'king') return kingTalk(cs, ctx);
  if (act === 'throne') {
    const T0 = ROOMS.throne;
    hero.climb = { t: 1, dur: 1e9, face: 0, seat: true, ride: () => V3(T0.x, T0.y + 0.45, T0.z + 0.1), exit: V3(0, 0.5, 1.5) };
    hero.relax = true; hero.sit = true;
    SFX.fanfare(); confetti(p.clone().setY(p.y + 3), 60);
    const first = !cs.crowned; cs.crowned = true; ctx.persist(); ctx.crown(first);
    return;
  }
  if (act === 'wizard') {
    const miss = ING.filter(i => !cs.ing[i.id]);
    const line = cs.brewed ? `Зелье суперпрыжка готово для тебя каждые 3 минуты — жми 🧪 у котла. С ним можно запрыгнуть даже на стену замка!`
      : miss.length ? `Хочешь зелье суперпрыжка? Принеси мне:<br>${ING.map(i => `${cs.ing[i.id] ? '✅' : '⬜'} ${i.icon} ${i.name} — ${i.where}`).join('<br>')}`
      : 'Всё собрано! Жми 🧪 у котла — сварим зелье!';
    ctx.talk('🧙 Волшебник Звездочёт', line, [['👍 Понятно', null]]);
    return;
  }
  if (act === 'potion') {
    if (!cs.brewed) {
      const miss = ING.filter(i => !cs.ing[i.id]);
      if (miss.length) { SFX.nope(); toast(`🧪 Не хватает: ${miss.map(i => i.icon).join(' ')}<small>${miss.map(i => i.name + ' — ' + i.where).join(' · ')}</small>`); return; }
      cs.brewed = true;
    } else if (potionLeft(cs) > 0) { SFX.nope(); toast(`🧪 Зелье ещё варится<small>будет готово через ${Math.ceil(potionLeft(cs) / 60)} мин</small>`); return; }
    cs.potionAt = Date.now(); hero.potionT = 60; ctx.persist();
    SFX.bubbles?.(); confetti(p.clone().setY(p.y + 2), 40); puff('✨', p.clone().setY(p.y + 3), { size: 1.6 });
    toast('🧪 Буль-буль! Зелье суперпрыжка!<small>минуту прыгаешь очень высоко — попробуй запрыгнуть на стену замка!</small>');
    return;
  }
  if (act === 'book') {
    cs.secret = true; pl.book.open = 0.001; pl.book.col.off = true; ctx.persist();
    SFX.chest(); toast(`📖 Щёлк! Шкаф отъехал — тайная комната!<small>что там внутри?</small>`);
    return;
  }
  if (act === 'tdoor') {
    const n = Object.keys(cs.keys).length;
    if (n < 5) { SFX.nope(); toast(`🔒 Заперто на 5 замков<small>ключей у тебя: ${n} из 5 · король знает, где искать</small>`); return; }
    cs.treasury = true; pl.door.col.off = true; ctx.persist(); refreshLabels(cs);
    SFX.fanfare(); confetti(p.clone().setY(p.y + 2), 70); toast('🗝️ Пять ключей — пять замков! Сокровищница открыта!');
    return;
  }
  if (act === 'chest') {
    if (chestLeft(cs) > 0) return;
    cs.chest = Date.now(); ctx.persist();
    pl.chest.lid.rotation.x = -1.1; setTimeout(() => { if (pl?.chest) pl.chest.lid.rotation.x = 0; }, 1800);
    SFX.chest(); confetti(V3(ROOMS.chest.x, f2 + 1.5, ROOMS.chest.z), 40);
    const won = 8; ctx.crowns(won); toast(`💰 Королевский сундук! +${won} 👑<small>снова наполнится через 10 минут</small>`);
    return;
  }
  if (act === 'pie') {
    if (ctx.carrying) { SFX.nope(); toast('🥚 Руки заняты яйцом'); return; }
    placePie(hero); SFX.pop(); puff('🔥', V3(ROOMS.oven.x, 2, ROOMS.oven.z + 1.6), { size: 1.2 });
    toast(PIE_ROUTE);
    return;
  }
  if (act.startsWith('shop_')) return shopMenu(act.slice(5), hero, save, ctx);
  if (act === 'fly') {
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом лететь нельзя'); return; }
    hero.climb = { t: 0, dur: 30, sitPose: true, dragonRide: true, ride: k => FLY.getPointAt(k).clone().add(V3(0, 3.1, 0)), exit: V3(-1, 0, 2) };
    pl.ride = true; SFX.whoosh(); toast('🐉 Полетели! Держись крепче!<small>видно весь замок, ров и базу</small>');
    cs.flights2 = (cs.flights2 || 0) + 1; ctx.persist();
    return;
  }
  if (act === 'joust') {
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом на турнир нельзя'); return; }
    for (const r of pl.rings) { r.taken = false; r.g.visible = true; r.g.position.set(LISTS.ringX, 3, r.z); }
    pl.joust = { n: 0, cool: 0 };
    const L0 = LISTS;
    hero.climb = { t: 0, dur: 9, sitPose: true, joust: true, face: Math.PI, ride: k => V3(L0.x, 1.85, L0.z0 - (L0.z0 - L0.z1) * k), onJump: () => thrust(hero, ctx), exit: V3(0, 0, -2) };
    SFX.boing(); toast('🏇 Вперёд, рыцарь!<small>когда кольцо рядом — жми прыжок: удар копьём!</small>');
    return;
  }
  if (act === 'shoot') {
    if (pl.arrow || pl.cool > 0) return;
    hero.face = Math.PI; hero.model.root.rotation.y = Math.PI;
    pl.arrow = { t: 0 }; pl.arrowM.position.set(RANGE.x, 1.4 + 0.85, RANGE.z - 1); SFX.swish();
    return;
  }
  if (act === 'ghost') {
    const G = pl.ghost; ghostDay(cs);
    cs.gn++; cs.gtotal = (cs.gtotal || 0) + 1;
    SFX.star(); confetti(G.g.position.clone().setY(G.g.position.y + 1), 40); const won = 3, big = 15; ctx.crowns(won);
    if (cs.gn >= 5) { ctx.crowns(big); toast(`👻 Нашёл${he} Кузю в пятый раз! +${won + big} 👑<small>Кузя устал и спит на чердаке — поиграет снова завтра</small>`); G.i = 7; }
    else { let n; do n = Math.floor(Math.random() * SPOTS.length); while (n === G.i); G.i = n; toast(`👻 Ой! Нашёл${he}! +${won} 👑<small>Кузя улетел прятаться… хихикает где-то ${SPOTS[n][3]} · сегодня ${cs.gn}/5</small>`); }
    cs.gspot = G.i; G.k = 0; ctx.persist();
  }
}
function thrust(hero, ctx) {
  const J = pl?.joust; if (!J || J.cool > 0) return;
  J.cool = 0.45;
  const r = pl.rings.find(q => !q.taken && Math.abs(hero.pos.z - q.z) < 2.6);
  if (r) { r.taken = true; J.n++; ctx.SFX.collect(); puff('⭐', V3(LISTS.ringX, 3.6, r.z), { size: 1.3 }); }
  else { ctx.SFX.swish(); puff('💨', hero.pos.clone().add(V3(1, 1.8, -1)), { size: 0.9 }); }
}
function kingTalk(cs, ctx) {
  const hero = ctx.mama ? 'Прекрасная дама' : 'Юный герой';
  if (cs.knight) {
    const gn = ghostDay(cs);
    ctx.talk('👑 Король Добрыня', `Здравствуй, ${ctx.mama ? 'леди' : 'сэр'} ${ctx.name}! Замок рад тебе.<br>Каждый день: 👻 Кузя хочет играть в прятки (${gn}/5) · 💰 сундук в сокровищнице · 🧪 зелье у волшебника · 🐉 Огонёк катает над замком · 🏇 побей рекорд турнира!<br><br>🐾 <b>Королевский зверинец: ${ROYAL.filter(r => cs.royal?.[r.s]).length}/${ROYAL.length}</b><br>${ROYAL.map(r => cs.royal?.[r.s] ? `✅ ${SPECIES[r.s].name}` : `🔒 ??? — ${r.why}`).join('<br>')}`, [['👍 Слушаюсь, ваше величество!', null]]);
    return;
  }
  const list = TASKS.map(t => `${done(cs, t) ? '✅' : '⬜'} ${t.icon} ${t.t}${t.of > 1 ? ` — ${Math.min(t.n(cs), t.of)}/${t.of}` : ''}` +
    (t.id === 'keys' && !done(cs, t) ? '<br>' + KEYS.map(k => `&nbsp;&nbsp;&nbsp;${cs.keys[k.id] ? '✅' : '🔸'} ключ ${k.where}`).join('<br>') : '')).join('<br>');
  const first = !cs.met; cs.met = true; ctx.persist();
  const intro = first ? `${hero}! Я король Добрыня. Хочешь стать настоящим ${ctx.mama ? 'рыцаршей' : 'рыцарем'}? Выполни мои задания — и я посвящу тебя!<br><br>` : '';
  const zoo = `<br><br>🐾 <b>Королевский зверинец: ${ROYAL.filter(r => cs.royal?.[r.s]).length}/${ROYAL.length}</b><br>` +
    ROYAL.map(r => cs.royal?.[r.s] ? `✅ ${SPECIES[r.s].name}` : `🔒 ??? — ${r.why}`).join('<br>');
  const ready = allDone(cs);
  const tip = ready ? '<br><br>Все задания выполнены! Преклони колено…' : `<br><br>💡 ${tipFor(cs)}`;
  const purse = `<br><br>👑 Твои королевские короны: <b>${cs.crowns || 0}</b> — за них на ярмарке у замка продают одежду, небесные яйца, пироги и зелья`;
  ctx.talk('👑 Король Добрыня', intro + list + tip + purse + zoo, ready
    ? [[`⚔️ Посвятите меня в ${ctx.mama ? 'рыцарши' : 'рыцари'}!`, () => { cs.knight = true; ctx.persist(); ctx.knight(); }]]
    : [['👍 Иду выполнять!', null]]);
}
// подсказка хрустального шара волшебника: где сейчас Кузя, что делать дальше
export function hintText(save) {
  const cs = castleSave(save), gn = ghostDay(cs);
  const ghost = gn < 5 ? `Привидение Кузя прячется ${SPOTS[cs.gspot ?? 0][3]}. ` : '';
  return ghost + (cs.knight ? 'Ты уже рыцарь! Загляни к принцессе Забаве — вдруг она снова что-то потеряла.' : tipFor(cs));
}
function tipFor(cs) {
  const k = KEYS.find(k => !cs.keys[k.id]);
  if (!cs.secret) return 'В библиотеке (2 этаж) один шкаф — не простой. Потяни за красную книгу! Там один из ключей.';
  if (k) return `Ключи блестят искорками ✨ — ищи их ${k.where}.`;
  if (!cs.treasury) return 'Все ключи у тебя — открывай сокровищницу на 2 этаже!';
  if (!cs.brewed) return 'Для зелья волшебника: 🪶 перо — во дворе у гусей, 🪷 кувшинка — во рву слева от моста, ⭐ звёздочка — на балконе обсерватории (3 этаж).';
  if ((cs.fed || 0) < 3) return 'Дракончик Огонёк за калиткой в северной стене любит пироги из нашей кухни.';
  if ((cs.joustBest || 0) < 3) return 'Ристалище — на лугу к западу от рва. Прыжок — удар копьём!';
  if ((cs.hits || 0) < 10) return 'Тир — во дворе, справа от дворца. Жди, когда мишень проедет мимо!';
  return 'Привидение Кузя где-то в замке — прислушайся, где хихикают!';
}

// ================= раз в кадр =================
export function updatePlay(dt, hero, save, ev) {
  if (!pl) return;
  pl.t += dt;
  if ((pl.chipT = (pl.chipT || 0) - dt) <= 0) { pl.chipT = 0.5; crownChip(save, true); }   // 👑 в углу, пока герой у замка
  const p = hero.pos, cs = castleSave(save);
  ev.says = ev.says || [];
  // во дворце камера ближе: комнаты 6 м высотой, на 10 м она упиралась в стены и пряталась у героя в лице
  const inPal = p.x > PAL.x0 && p.x < PAL.x1 && p.z > PAL.z0 && p.z < PAL.z1 && p.y < PAL.roof;
  hero.camMax = inPal && !hero.climb?.dragonRide ? 6 : undefined;
  // 👑 монетки-короны: крутятся; подобрал — +1 (большая — +3); новые появляются сами
  for (let i = pl.crownMs.length - 1; i >= 0; i--) {
    const c = pl.crownMs[i]; c.m.rotation.y += dt * 2.5; c.m.position.y = c.y + 0.9 + Math.sin(pl.t * 3 + i) * 0.15;
    if (near(p, c.x, c.z, 1.4) && Math.abs(p.y - c.y) < 2) {
      c.m.parent?.remove(c.m); pl.crownMs.splice(i, 1); addCrowns(save, c.n); ev.save = true; ev.sfx.push('collect');
      puff(c.n > 1 ? '👑✨' : '👑', p.clone().setY(p.y + 3), { size: c.n > 1 ? 1.3 : 0.9, rise: 1.2 });
    }
  }
  if (pl.crownMs.length < 8 && (pl.crownT += dt) > 15) { pl.crownT = 0; spawnCrown(pl.g); }
  // ключи: крутятся, подобрал — +1
  for (let i = pl.keys.length - 1; i >= 0; i--) {
    const k = pl.keys[i]; k.m.rotation.y += dt * 2; k.m.position.y = k.y + 0.9 + Math.sin(pl.t * 2 + i) * 0.15;
    if (near(p, k.x, k.z, 1.5) && Math.abs(p.y - k.y) < 2) {
      cs.keys[k.id] = true; k.m.parent?.remove(k.m); pl.keys.splice(i, 1); ev.save = true; ev.sfx.push('fanfare'); confetti(p.clone().setY(p.y + 2), 30);
      const n = Object.keys(cs.keys).length; refreshLabels(cs); addCrowns(save, 10);
      ev.says.push(n < 5 ? `🗝️ Золотой ключ! ${n} из 5 · +10 👑<small>все пять откроют сокровищницу на 2 этаже</small>` : '🗝️ Все 5 ключей! Беги открывать сокровищницу!<small>2 этаж дворца, восточное крыло</small>');
    }
  }
  if ((pl.hint -= dt) <= 0) { pl.hint = 2.5; for (const k of [...pl.keys, ...pl.ings]) if (near(p, k.x, k.z, 40)) puff('✨', V3(k.x, k.y + 2, k.z), { size: 1.1, rise: 0.8 }); }
  // ингредиенты
  for (let i = pl.ings.length - 1; i >= 0; i--) {
    const g = pl.ings[i]; g.s.position.y = g.y + 1 + Math.sin(pl.t * 2.5 + i) * 0.2;
    if (near(p, g.x, g.z, 1.5) && Math.abs(p.y - g.y) < 2) {
      cs.ing[g.id] = true; g.s.parent?.remove(g.s); g.ring.parent?.remove(g.ring); g.l.visible = false; pl.ings.splice(i, 1); ev.save = true; ev.sfx.push('collect');
      const left = ING.filter(q => !cs.ing[q.id]).length; addCrowns(save, 3);
      ev.says.push(`${g.icon} ${g.name[0].toUpperCase() + g.name.slice(1)}! +3 👑<small>${left ? `для зелья нужно ещё ${left}` : 'всё для зелья есть — неси волшебнику на 3 этаж!'}</small>`);
    }
  }
  // тайный шкаф отъезжает
  if (pl.book.open > 0 && pl.book.open < 1) { pl.book.open = Math.min(1, pl.book.open + dt * 0.8); pl.book.g.position.z = ROOMS.bookcase.z + 2.4 * pl.book.open; }
  // дверь сокровищницы
  if (cs.treasury && pl.door.a > -1.5) { pl.door.a = Math.max(-1.5, pl.door.a - dt * 1.5); pl.door.g.rotation.y = pl.door.a; }
  if (cs.treasury && !cs.tgift && p.x > 8.5 && p.x < 23 && p.z > -107 && p.z < -95 && Math.abs(p.y - f2) < 1.5) {
    cs.tgift = true; ev.save = true; const tg = 60; addCrowns(save, tg); ev.big = true; ev.sfx.push('coins');
    ev.says.push(`💰 Королевская сокровищница! +${tg} 👑<small>в сундуке короны появляются каждые 10 минут</small>`);
  }
  if (cs.treasury && near(p, ROOMS.chest.x, ROOMS.chest.z, 14) && (pl.chestT = (pl.chestT || 0) - dt) <= 0) {
    pl.chestT = 1; const left = chestLeft(cs); pl.chest.lbl.userData.set(left > 0 ? `⏳ ${Math.ceil(left / 60)} мин` : '✨ Открой!', { color: left > 0 ? '#ffffff' : '#ffe14d' });
  }
  // королевская кровать — батут
  const Bd = ROOMS.bed; pl.bedT -= dt;
  if (hero.grounded && Math.abs(p.x - Bd.x) < 2 && Math.abs(p.z - Bd.z) < 2.5 && Math.abs(p.y - (f2 + 1.1)) < 0.25) { hero.vel.y = 13; hero.grounded = false; if (pl.bedT <= 0) { ev.sfx.push('boing'); pl.bedT = 0.4; } }
  // дракончик: дышит, радуется; в полёте — под героем
  const D = pl.dragon;
  if (hero.climb?.dragonRide) { D.g.position.copy(p).add(V3(Math.sin(hero.face) * 0.9, -3, Math.cos(hero.face) * 0.9)); D.g.rotation.y = hero.face; D.m.body.rotation.z = Math.sin(pl.t * 2) * 0.08; }
  else {
    if (pl.ride) { pl.ride = false; D.g.position.copy(D.home); D.g.rotation.y = D.rot; cs.flown = true; ev.save = true; ev.says.push('🐉 Приземлились! Огонёк катает когда угодно — жми 🐲 рядом с ним'); }
    D.happy = Math.max(0, (D.happy || 0) - dt);
    D.g.position.y = D.happy > 0 ? Math.abs(Math.sin(pl.t * 8)) * 0.8 : 0;
    D.m.body.scale.y = 1 + Math.sin(pl.t * 1.6) * 0.03;
  }
  // 🥧 пирог: подошёл с ним к кормушке или к Огоньку — тот сам съедает
  if (pie.mesh && p.y < 2.5 && (near(p, TROUGH.x, TROUGH.z, 3.2) || near(p, DRAGON.x, DRAGON.z, 5.5))) {
    dropPie(); cs.fed = (cs.fed || 0) + 1; ev.save = true; refreshLabels(cs); D.happy = 2; ev.sfx.push('collect');
    for (let i = 0; i < 3; i++) puff('❤️', V3(DRAGON.x, 5 + i, DRAGON.z), { size: 1.2, life: 1.6 });
    if (cs.fed === 3) { ev.sfx.push('fanfare'); ev.big = true; ev.says.push('🐉 Огонёк наелся и хочет дружить!<small>теперь жми 🐲 рядом с ним — покатает над замком!</small>'); }
    else if (cs.fed < 3) ev.says.push(`🐉 Ам-ням! Огонёк съел пирог: ${cs.fed} из 3<small>ещё пирог — в печке на кухне дворца или в пекарне на ярмарке</small>`);
    else { addCrowns(save, 1); ev.says.push('🐉 Ам-ням! Спасибо! +1 👑'); }
  }
  // турнир
  if (pl.joust) {
    const J = pl.joust; J.cool = Math.max(0, J.cool - dt);
    if (hero.climb?.joust) { pl.horse.position.set(p.x, Math.abs(Math.sin(pl.t * 10)) * 0.25, p.z); pl.horse.rotation.y = Math.PI; }
    for (const r of pl.rings) if (r.taken && r.g.visible) { r.g.position.lerp(V3(p.x + 0.6, p.y + 1.2, p.z - 1.4), Math.min(1, dt * 10)); }
    if (!hero.climb?.joust) {
      const n = J.n; pl.joust = null; pl.horse.position.set(LISTS.x, 0, LISTS.z0 + 2);
      for (const r of pl.rings) { r.g.visible = !r.taken; r.g.position.set(LISTS.ringX, 3, r.z); r.taken = false; r.g.visible = true; }
      const best = Math.max(cs.joustBest || 0, n), rec = n > (cs.joustBest || 0); cs.joustBest = best; cs.jousts = (cs.jousts || 0) + 1; ev.save = true; refreshLabels(cs); const jc = n ? addCrownsDaily(save, 'joust', n * 2, 60) : 0;
      ev.sfx.push(n === 3 ? 'fanfare' : 'tap');
      ev.says.push(n === 3 ? `🏆 Три кольца из трёх! Настоящий рыцарь!${jc ? ` +${jc} 👑` : ''}` : `🏇 Колец: ${n} из 3${jc ? ` · +${jc} 👑` : ''}${rec ? ' — новый рекорд!' : ''}<small>жми прыжок, когда кольцо совсем рядом</small>`);
      if (n === 3) confetti(p.clone().setY(p.y + 2), 60);
    }
  }
  // тир: мишени ездят, стрела летит
  pl.cool = Math.max(0, pl.cool - dt);
  for (const t of pl.targets) { t.g.position.x = RANGE.x + 0.3 + Math.sin(pl.t * t.sp + t.ph) * 3.2; if (t.spin > 0) { t.spin -= dt; t.g.rotation.x += dt * 14; } else t.g.rotation.x = 0; }
  if (pl.arrow) {
    const A = pl.arrow; A.t += dt / 0.45;
    pl.arrowM.position.z = RANGE.z - 1 + (RANGE.tz - RANGE.z + 1) * Math.min(1, A.t);
    if (A.t >= 1) {
      pl.arrow = null; pl.cool = 0.6;
      const hit = pl.targets.find(t => Math.abs(t.g.position.x - RANGE.x) < 0.75 && t.spin <= 0);
      if (hit) { hit.spin = 0.7; cs.hits = (cs.hits || 0) + 1; addCrownsDaily(save, 'archery', 1, 50); ev.save = true; ev.sfx.push('star'); puff('🎯', hit.g.position.clone().setZ(hit.g.position.z + 0.5), { size: 1.2 }); refreshLabels(cs); if (cs.hits === 10) ev.says.push('🏹 Десять попаданий! Меткий глаз!'); }
      else { ev.sfx.push('tap'); puff('💨', V3(RANGE.x, 2, RANGE.tz + 0.4), { size: 0.8 }); }
      pl.arrowM.position.y = -10;
    }
  }
  // привидение Кузя: видно только вблизи, издалека — хихиканье
  const G = pl.ghost, s = SPOTS[G.i], gn = ghostDay(cs), sleep = gn >= 5;
  const gp = V3(s[0], s[1] + 0.3 + Math.sin(pl.t * 2) * 0.25, s[2]); G.g.position.copy(gp); G.g.rotation.y = Math.sin(pl.t * 0.7) * 0.6;
  const dd = Math.hypot(p.x - s[0], p.z - s[2], (p.y - s[1]) * 2);
  G.k = Math.max(0, Math.min(1, G.k + (dd < 7 ? dt * 2 : -dt * 2))); G.g.scale.setScalar(Math.max(0.001, G.k));
  G.lbl.visible = G.k > 0.5; G.lbl.position.set(s[0], s[1] + 3, s[2]);
  G.lbl.userData.set(sleep ? '💤 Кузя спит' : '👻 Хи-хи! Нашёл?', { color: '#ffffff' });
  if (!sleep && dd < 24 && dd > 7 && (G.gig = (G.gig || 0) - dt) <= 0) { G.gig = 3.5; puff('🤭', V3(s[0], s[1] + 2.2, s[2]), { size: 1, rise: 0.8 }); }
  // королевский зверинец: подвиг совершён — питомец (по одному за кадр, чтобы праздники не слиплись)
  if (!cs.royal) cs.royal = {};
  const rp = ROYAL.find(r => r.ok(cs) && !cs.royal[r.s]);
  if (rp) { cs.royal[rp.s] = true; ev.save = true; ev.pet = rp; }
  // задания короля: выполнено новое — награда
  for (const t of TASKS) if (done(cs, t) && !cs.done[t.id]) {
    cs.done[t.id] = true; ev.save = true; const tw = 25; addCrowns(save, tw); ev.sfx.push('fanfare'); ev.big = true;
    const left = TASKS.filter(q => !done(cs, q)).length;
    ev.says.push(`✅ Задание короля: ${t.icon} ${t.t}! +${tw} 👑<small>${left ? `осталось заданий: ${left} · король ждёт в тронном зале` : 'все задания выполнены — иди к королю!'}</small>`);
  }
}
export function playIdle(hero) { if (hero) hero.camMax = undefined; if (pl !== undefined) { const el = document.getElementById('crownChip'); if (el) el.style.display = 'none'; } }
