// Лагерь юных солдат 🪖 — сектор base_army (sectors.js): на запад от дачи, на юг от луга. Вход — с луга, с дачи и из гаража бункера.
//   🎖️ Командир Пряник: записывает в отряд, повышает в звании (праздник на плацу), показывает, за что дают звёзды ⭐.
//   🚩 Флаг · 🥁 Марш по плацу · 🏃 Полоса препятствий (без времени — просто весело) · 🥤 Полевая кухня с компотом ·
//   🚁 Вертолёт, посылки и парашют (armyfly.js) · 🙈 Прятки и 💦 водная битва (armygames.js) ·
//   👕 Склад формы (бесплатно, по званиям) · 🏠 Казарма · 🚜 Ангар с танком-раскраской · 🎨 Поле красок с роботами (armyplay.js).
// Никаких врагов, тревог и таймеров (см. armycore.js).
import { T, group, box, mat, damp } from './engine.js';
import { solid, tree, addCollider, door, onLevelReset } from './world.js';
import { puff, confetti } from './fx.js';
import { createLampPost } from './daynight.js';
import { relief, noise, flatMask, grassColor } from './relief.js';
import { bunkerData } from './bunker.js';
import { animateHero } from './hero.js';
import { ARMY, PLAZA, FLAG, CHIEF, STORE, HANGAR, KITCHEN, BARRACKS, HELI, TARGET, GROVE, WATER, TUNNEL, GARAGE_SPAWN, FIELD, COURSE, RANKS, TASKS,
  armySave, canPromote, star, starChip, label, sign, near, inArmy, seeded, floorAt, V3, GREEN, GREEN2, OLIVE, SAND, WOOD, STEEL, RAINBOW } from './armycore.js';
import { manModel, squadCommand, squadSize, squadMode, squadCheer, squadNear, updateSquad } from './armysquad.js';
import { updateFly, heliIn, heliNear, heliAway, heliHome, heliLand, recolorHeli, canJump, chuteJump, canDrop, dropParcel } from './armyfly.js';
import { buildPlatoon, updatePlatoon, startParade, paradeOn } from './armyplatoon.js';
import { buildGames, updateGames, toggleBush, hiding, startSeek, startHide, popOut, throwWater, canPillow, addPillow, inGrove, inWater } from './armygames.js';
import { buildPlay, updatePlay, fire, tankIn, tankOut, tankNear, tankAway, tankHome, swapAmmo, isMelon, recolor, TANK_COLORS } from './armyplay.js';

let st = null;
onLevelReset(() => { st = null; });

// ================= постройка =================
export function buildArmy(g, save) {
  const A = ARMY, R = seeded(1941), mx = (A.x0 + A.x1) / 2, mz = (A.z0 + A.z1) / 2;
  st = { g, save, t: 0, march: null, course: null, flagUp: 0, said: {}, raise: 0, gate: [], sm: 0 };
  solid(g, A.x1 - A.x0, 1, A.z1 - A.z0, 0x79c25a, mx, -1, mz, { studs: true });
  for (const [x0, x1, z0, z1] of [[A.x0, A.x1, A.z1 - 1.4, A.z1], [A.x0, A.x0 + 1.4, A.z0, A.z1], [-131.4, -130, A.z0 - 1.4, A.z0 + 1], [A.x1 - 1, A.x1, 213, A.z1]]) solid(g, x1 - x0, 3, z1 - z0, 0x3f8a3a, (x0 + x1) / 2, 0, (z0 + z1) / 2, { cam: true });
  // дороги и плац
  const road = (x0, x1, z0, z1, y = 0.03, c = 0xd9c08a) => box(g, x1 - x0, 0.06, z1 - z0, c, (x0 + x1) / 2, y, (z0 + z1) / 2, { shadow: false });
  road(-100, -96, A.z0, PLAZA.z0); road(-98, A.x1, 179, 183); road(-100, -96, PLAZA.z1, 210, 0.032); road(-134, PLAZA.x0, 161, 165, 0.034); road(-127.5, -123.5, 149, 163, 0.033); road(-109, -100, 143.6, 146, 0.036);
  road(PLAZA.x0, PLAZA.x1, PLAZA.z0, PLAZA.z1, 0.05, 0x9aa0a8); road(PLAZA.x0 + 0.6, PLAZA.x1 - 0.6, PLAZA.z0 + 0.6, PLAZA.z1 - 0.6, 0.06, 0xaab0b8);
  for (let i = 0; i < 4; i++) box(g, 26, 0.02, 0.18, 0xffffff, -98, 0.1, 153.5 + i * 6.3, { shadow: false });
  st.marks = [[-109, 153], [-87, 153], [-87, 173], [-109, 173]].map(([x, z], i) => {   // круги для марша
    const m = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.08, 24), new T.MeshLambertMaterial({ color: 0xffd93b, emissive: 0x000000 })); m.position.set(x, 0.1, z); m.userData.dynamic = true; g.add(m); return { m, x, z, i };
  });
  // холмы с соснами по краям
  const N = noise(53), flat = flatMask([[-133, A.x1 + 3, A.z0 - 2, 200], [FIELD.x0 - 1, FIELD.x1 + 3, FIELD.z0 - 2, FIELD.z1 + 1], [COURSE.x0 - 8, COURSE.x1 + 8, COURSE.z - 7, COURSE.z + 7], [-103, -93, 196, 214], [GROVE.x0, GROVE.x1 + 4, GROVE.z0, GROVE.z1], [WATER.x0, WATER.x1 + 8, WATER.z0 - 3, WATER.z1]], 9);
  const H = relief(g, { id: 'army', x0: A.x0 + 1.4, x1: A.x1 - 1.4, z0: A.z0 + 1.4, z1: A.z1 - 1.4, height: (x, z) => (1.2 + N(x, z, 18) * 6) * flat(x, z), color: grassColor(0.29) });
  for (let i = 0, n = 0; i < 500 && n < 52; i++) { const x = A.x0 + 3 + R() * (A.x1 - A.x0 - 6), z = A.z0 + 3 + R() * (A.z1 - A.z0 - 6); if (H(x, z) < 1) continue; tree(g, x, z, 0.9 + R() * 0.6, H(x, z), R() < 0.75 ? 'pine' : 'birch'); n++; }
  // две арки со шлагбаумами: сами поднимаются
  gate(g, -98, A.z0 + 5, 0, '🪖 Лагерь юных солдат'); gate(g, -73, 181, Math.PI / 2, '🪖 Лагерь юных солдат');
  // трибуна, флагшток и командир
  solid(g, 3.4, 0.5, 9, WOOD, -117, 0, 162, { studs: false }); box(g, 0.2, 1.1, 9, 0xc8262b, -118.5, 1.0, 162); for (const z of [158, 166]) box(g, 0.25, 1.3, 0.25, WOOD, -118.5, 1.1, z);
  box(g, 1.2, 0.3, 1.2, 0xe8e4dc, FLAG.x, 0.65, FLAG.z); box(g, 0.18, 10, 0.18, 0xe8ecf0, FLAG.x, 5.6, FLAG.z); const top = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), mat(0xffd23f)); top.position.set(FLAG.x, 10.7, FLAG.z); g.add(top);
  const fl = group(g, FLAG.x, 1.7, FLAG.z); fl.userData.dynamic = true; st.flag = fl; st.flagP = [];
  [0x4fd35f, 0xffd93b, 0xff7a3a].forEach((c, r) => { for (let i = 0; i < 6; i++) { const p = box(fl, 0.52, 0.55, 0.06, c, 0.36 + i * 0.5, 0.55 - r * 0.55, 0, { shadow: false }); st.flagP.push({ p, i }); } });
  const star5 = box(fl, 0.62, 0.62, 0.1, 0xffffff, 1.6, 0, 0, { shadow: false }); star5.rotation.z = 0.785; st.flagP.push({ p: star5, i: 2.5 });
  const done = armySave(save).got.flag; st.flagUp = done ? 1 : 0;
  const { g: cg, m: cm } = manModel({ skin: 0xf2c29a, hair: 0x8a8f96, hairHi: 0xa8aeb6, style: 'crop', beard: 0xd8dce2 }, { suit: 'a_sergeant', hat: 'a_cap' });
  g.add(cg); cg.position.set(CHIEF.x, 0, CHIEF.z); cg.rotation.y = Math.PI / 2; cg.scale.setScalar(1.12); st.chief = { g: cg, m: cm };
  addCollider({ x0: CHIEF.x - 0.5, x1: CHIEF.x + 0.5, z0: CHIEF.z - 0.5, z1: CHIEF.z + 0.5, y0: 0, y1: 2.6 });
  st.chiefLab = label(CHIEF.x, 4.6, CHIEF.z, '🎖️ Командир Пряник', '#ffe14d', 5.4, 1.25);
  store(g); hangar(g); kitchen(g); barracks(g); heli(g); course(g); tents(g); tunnel(g, save);
  for (const [x, z] of [[-101.5, 140], [-116, 148], [-80.5, 178], [-101.5, 186], [-131, 168], [-101.5, 205]]) createLampPost(g, x, z, 0);
  buildPlay(g, save); buildGames(g, save); buildPlatoon(g);
}
function gate(g, x, z, rot, text) {
  const q = group(g, x, 0, z); q.rotation.y = rot;
  for (const s of [-1, 1]) { box(q, 0.8, 5, 0.8, GREEN2, s * 4, 2.5, 0); box(q, 0.86, 0.5, 0.86, 0xffd23f, s * 4, 4.6, 0); }
  box(q, 9, 0.9, 0.5, GREEN, 0, 5.2, 0); label(x, 6.8, z, text, '#ffe14d', 7.4, 1.7);
  const c = Math.cos(rot), s = Math.sin(rot); for (const k of [-4, 4]) addCollider({ x0: x + k * c - 0.4, x1: x + k * c + 0.4, z0: z - k * s - 0.4, z1: z - k * s + 0.4, y0: 0, y1: 5 });
  const arm = group(q, -3.4, 1.1, 0.7); arm.userData.dynamic = true; for (let i = 0; i < 8; i++) box(arm, 0.82, 0.22, 0.16, i % 2 ? 0xffffff : 0xe2442a, 0.45 + i * 0.82, 0, 0, { shadow: false });
  st.gate.push({ arm, x, z });
}
function hut(g, x0, x1, z0, z1, h, wall, roof, { open = 's' } = {}) {   // домик без одной стены (вход — вся сторона)
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, t = 0.4;
  box(g, W, 0.08, D, 0xc8b48a, mx, 0.05, mz, { shadow: false });
  if (open !== 'n') solid(g, W, h, t, wall, mx, 0, z0 + t / 2, { cam: true, studs: false });
  if (open !== 's') solid(g, W, h, t, wall, mx, 0, z1 - t / 2, { cam: true, studs: false });
  if (open !== 'w') solid(g, t, h, D, wall, x0 + t / 2, 0, mz, { cam: true, studs: false });
  if (open !== 'e') solid(g, t, h, D, wall, x1 - t / 2, 0, mz, { cam: true, studs: false });
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) box(g, 0.6, h + 0.2, 0.6, GREEN2, x, h / 2, z);
  solid(g, W + 1, 0.35, D + 1, roof, mx, h, mz, { cam: true }); box(g, W - 1.5, 0.35, D - 1.5, roof, mx, h + 0.5, mz);
}
function store(g) {
  hut(g, STORE.x - 4, STORE.x + 4, 136, 142, 3.4, OLIVE, GREEN); label(STORE.x, 5.6, 142, '👕 Склад формы', '#ffffff', 5, 1.2);
  box(g, 3, 0.1, 2, 0x4fd35f, STORE.pad.x, 0.08, STORE.pad.z, { shadow: false });
  solid(g, 5, 1, 0.8, WOOD, STORE.x, 0, 140.3, { studs: false });
  for (let i = 0; i < 4; i++) { box(g, 0.9, 1.1, 0.4, [0x6a7a3a, 0x3a4a5a, 0x6a7a3a, 0xf6f8fa][i], STORE.x - 2.4 + i * 1.6, 1.9, 136.9); box(g, 0.7, 0.35, 0.6, [0x55652f, 0x2b2b33, 0x2a5ad8, 0xffffff][i], STORE.x - 2.4 + i * 1.6, 2.75, 136.9); }
}
function hangar(g) {
  const B = HANGAR; hut(g, B.x0, B.x1, B.z0, B.z1, 5, STEEL, 0x6a7480); label((B.x0 + B.x1) / 2, 7.4, B.z1, '🚜 Ангар', '#ffffff', 4.4, 1.2);
  for (let i = 0; i < 4; i++) box(g, 0.3, 0.02, 1.2, 0xffd23f, -128.7, 0.12, 138.5 + i * 2.4, { shadow: false }), box(g, 0.3, 0.02, 1.2, 0xffd23f, -122.3, 0.12, 138.5 + i * 2.4, { shadow: false });
  for (const [x, z, k] of [[-120.6, 137.6, 0], [-120.6, 139, 3], [-130.8, 137.6, 4]]) { solid(g, 1, 1.2, 1, 0xd8dde4, x, 0, z, { studs: false }); box(g, 1.05, 0.25, 1.05, RAINBOW[k], x, 1.15, z, { shadow: false }); }
  box(g, 3, 2, 0.15, WOOD, -125.5, 2.6, 136.6); for (let i = 0; i < 5; i++) box(g, 0.14, 0.9, 0.1, 0xb9c2cc, -126.7 + i * 0.6, 2.6, 136.75);   // стенд с инструментами
}
function kitchen(g) {
  const { x, z } = KITCHEN; for (const [dx, dz] of [[-4.5, -3.5], [4, -3.5], [-4.5, 3.5], [4, 3.5]]) solid(g, 0.3, 3.2, 0.3, WOOD, x + dx, 0, z + dz, { studs: false });
  for (let i = 0; i < 6; i++) box(g, 1.6, 0.18, 8, i % 2 ? 0xffffff : 0x5fae4a, x - 4.2 + i * 1.6, 3.35, z);
  label(x - 1, 4.8, z, '🥤 Полевая кухня', '#ffffff', 5, 1.2);
  solid(g, 1.7, 1.3, 1.7, 0x5a6470, x + 2.6, 0, z - 1.6, { studs: false }); const pot = new T.Mesh(new T.CylinderGeometry(0.75, 0.7, 0.7, 14), mat(0xb9c2cc)); pot.position.set(x + 2.6, 1.6, z - 1.6); g.add(pot); const soup = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.06, 14), mat(0xe2445a)); soup.position.set(x + 2.6, 1.95, z - 1.6); g.add(soup);
  solid(g, 1.3, 1, 5.4, WOOD, x - 1.6, 0, z, { studs: false }); for (const s of [-1.5, 1.5]) solid(g, 0.6, 0.5, 5.2, 0x8a5a2b, x - 1.6 + s, 0, z, { studs: false });
  for (let i = 0; i < 5; i++) { box(g, 0.28, 0.34, 0.28, RAINBOW[i], x - 1.3 - (i % 2) * 0.6, 1.17, z - 2 + i, { shadow: false }); }
  box(g, 0.8, 0.2, 0.8, 0xf6f8fa, x - 1.6, 1.1, z + 0.5, { shadow: false }); for (let i = 0; i < 4; i++) box(g, 0.28, 0.2, 0.28, 0xd8a050, x - 1.75 + (i % 2) * 0.32, 1.28, z + 0.35 + Math.floor(i / 2) * 0.32, { shadow: false });   // пирожки
}
function barracks(g) {
  const B = BARRACKS; hut(g, B.x0, B.x1, B.z0, B.z1, 3.8, OLIVE, GREEN, { open: 'w' }); label(B.x0, 6, (B.z0 + B.z1) / 2, '🏠 Казарма', '#ffffff', 4.4, 1.2);
  for (let i = 0; i < 4; i++) {                                         // двухъярусные кровати
    const z = B.z0 + 2.6 + i * 4.6, x = B.x1 - 3; solid(g, 4, 0.7, 1.9, WOOD, x, 0, z, { studs: false }); box(g, 3.8, 0.25, 1.7, [0x3fa7ff, 0x4fd35f, 0xff9a1a, 0xff7ac8][i], x, 0.82, z); box(g, 0.9, 0.2, 1.4, 0xffffff, x + 1.4, 1.0, z);
    solid(g, 4, 0.2, 1.9, WOOD, x, 2.1, z, { studs: false }); box(g, 3.8, 0.2, 1.7, [0x4fd35f, 0xffd93b, 0x9b6bff, 0x3fa7ff][i], x, 2.4, z); for (const [a, b] of [[-1.9, -0.9], [1.9, -0.9], [-1.9, 0.9], [1.9, 0.9]]) box(g, 0.15, 2.6, 0.15, 0x6a3f1e, x + a, 1.3, z + b);
  }
  for (let i = 0; i < 3; i++) { box(g, 1.1, 0.5, 0.8, OLIVE, B.x0 + 3 + i * 0.1, 0.3, B.z0 + 4 + i * 5); box(g, 0.3, 0.2, 0.05, 0xffd23f, B.x0 + 3 + i * 0.1, 0.35, B.z0 + 4.42 + i * 5, { shadow: false }); }
}
function heli(g) {                                                     // площадка; сам вертолёт — armyfly.js (улетает куда угодно)
  const { x, z } = HELI, c = new T.Mesh(new T.CylinderGeometry(6, 6, 0.1, 28), mat(0x8a929c)); c.position.set(x, 0.05, z); g.add(c);
  for (const [w, d, dx] of [[0.7, 5, -1.6], [0.7, 5, 1.6], [3, 0.7, 0]]) box(g, w, 0.03, d, 0xffffff, x + dx, 0.12, z, { shadow: false });
  label(x, 8.6, z, '🚁 Вертолёт', '#ffffff', 4.6, 1.2);
  const tg = TARGET; for (const [r, c, y] of [[tg.r, 0xff5a4a, 0.05], [2.4, 0xffffff, 0.065], [1.2, 0xff5a4a, 0.08]]) { const m = new T.Mesh(new T.CylinderGeometry(r, r, 0.06, 28), mat(c)); m.position.set(tg.x, y, tg.z); g.add(m); }   // «яблочко» парашютистов
}
function tents(g) {
  for (const [x, z, c, r] of [[-84, 192, GREEN, 0], [-77, 194, OLIVE, 0.2], [-88, 199, SAND, -0.2]]) { const t = group(g, x, 0, z); t.rotation.y = r; for (const s of [-1, 1]) { const b = box(t, 3.1, 0.15, 4.4, c, s * 1.05, 1.15, 0); b.rotation.z = -s * 0.83; } box(t, 0.15, 2.4, 0.15, WOOD, 0, 1.2, 2.1); addCollider({ x0: x - 2, x1: x + 2, z0: z - 2.2, z1: z + 2.2, y0: 0, y1: 2.2 }); }
  for (const [x, z, h] of [[-104, 178.6, 1], [-91.5, 178.6, 1], [-80.4, 162, 1]]) for (let i = 0; i < 3; i++) box(g, 1.1, 0.42, 0.62, i % 2 ? 0xcdb884 : SAND, x + (i - 1) * (i < 2 ? 1.1 : 0.55) + (i === 2 ? -0.55 : 0), 0.21 + (i === 2 ? 0.42 : 0), z);
  // вышка: лесенка и вид на весь лагерь
  const x = -71.5, z = 197; for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) solid(g, 0.35, 5, 0.35, WOOD, x + a, 0, z + b, { studs: false });
  solid(g, 4, 0.35, 4, 0xa0703f, x, 4.75, z, { studs: false }); for (const [a, b, w, d] of [[0, -1.9, 4, 0.15], [1.9, 0, 0.15, 4], [0, 1.9, 4, 0.15]]) solid(g, w, 1, d, WOOD, x + a, 5.1, z + b, { studs: false });
  for (let i = 0; i < 6; i++) solid(g, 0.95, 0.3, 1.7, 0xb07a3a, x - 7.3 + i * 0.95, 0.55 + i * 0.85, z, { studs: false });
  box(g, 4.6, 0.3, 4.6, GREEN, x, 8, z); for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) box(g, 0.2, 2.8, 0.2, WOOD, x + a, 6.5, z + b); label(x, 9.3, z, '🔭 Вышка', '#ffffff', 3.6, 1);
}
function tunnel(g, save) {                                             // тайный тоннель в гараж бункера: открыт, когда гараж откопан
  const { x, z } = TUNNEL; for (const s of [-1, 1]) solid(g, 3, 2.9, 0.5, STEEL, x, 0, z + s * 1.5, { cam: true, studs: false });
  solid(g, 0.5, 2.9, 3.4, STEEL, x + 1.5, 0, z, { cam: true, studs: false }); solid(g, 3.6, 0.5, 4, 0x6a7480, x, 2.9, z, { cam: true }); box(g, 2.6, 0.06, 2.5, 0x2b2b33, x, 0.05, z, { shadow: false });
  const open = !!bunkerData(save).r?.garage; label(x - 1.6, 4.4, z, open ? '🛡️ Тоннель в бункер' : '🔒 Тоннель: откопай гараж в бункере', '#ffffff', 5.4, 1.2);
  if (open) door({ x: x + 0.3, z, w: 2, side: true, to: 'bunker', label: '🛡️ Бункер', spawn: GARAGE_SPAWN });
  else solid(g, 0.3, 2.9, 2.6, 0x8a5a2b, x - 0.8, 0, z, { studs: false });
}

// полоса препятствий: бежим на запад. Упал — просто залезь снова
function course(g) {
  const z = COURSE.z, W = 6; box(g, 74, 0.05, W + 2, 0xe0c48a, -113, 0.03, z, { shadow: false });
  arch(g, COURSE.x1, z, '🏃 Старт', 0x4fd35f); arch(g, COURSE.x0, z, '🏁 Финиш', 0xff9a1a);
  for (let i = 0; i < 3; i++) solid(g, 0.7, 1.3, W, RAINBOW[i], -83 - i * 3.6, 0, z, { studs: true });                       // барьеры
  for (let i = 0; i < 7; i++) { const x = -94 - i * 1.7, dz = i % 2 ? 1.5 : -1.5; solid(g, 1.5, 0.5 + (i % 3) * 0.25, 1.5, WOOD, x, 0, z + dz, { studs: false }); box(g, 1.3, 0.05, 1.3, 0xd8b078, x, 0.53 + (i % 3) * 0.25, z + dz, { shadow: false }); }   // пеньки
  for (let i = 0; i < 3; i++) solid(g, 1, 0.55 * (i + 1), 3, 0xb07a3a, -108 - i, 0, z, { studs: false });                    // ступеньки → бревно → ступеньки
  solid(g, 11, 0.4, 1.3, 0x9a6a3a, -116, 1.25, z, { studs: false }); for (const x of [-113.5, -118.5]) box(g, 0.5, 1.25, 0.9, 0x6a3f1e, x, 0.62, z);
  for (let i = 0; i < 2; i++) solid(g, 1, 1.1 - i * 0.55, 3, 0xb07a3a, -122 - i, 0, z, { studs: false });
  for (let i = 0; i < 8; i++) { const t = new T.Mesh(new T.TorusGeometry(0.75, 0.24, 7, 16), mat(i % 2 ? 0x3a3f48 : 0x55606a)); t.rotation.x = Math.PI / 2; t.position.set(-126.3 - Math.floor(i / 2) * 1.9, 0.2, z + (i % 2 ? 1 : -1)); g.add(t); }   // покрышки
  for (let i = 0; i < 4; i++) solid(g, 1.1, 0.8 * (i + 1), W, RAINBOW[(i + 3) % 7], -135 - i * 1.1, 0, z, { studs: true });           // горка из кубов
  for (let i = 0; i < 4; i++) solid(g, 1.1, 0.8 * (4 - i) - 0.4, W, RAINBOW[(i + 1) % 7], -139.4 - i * 1.1, 0, z, { studs: true });
  st.bell = group(g, COURSE.x0, 3.4, z); st.bell.userData.dynamic = true; box(st.bell, 0.9, 0.9, 0.9, 0xffc23a, 0, -0.5, 0); box(st.bell, 1.15, 0.22, 1.15, 0xe8a820, 0, -0.98, 0); box(st.bell, 0.22, 0.25, 0.22, 0x6a4a1a, 0, -1.2, 0);
}
function arch(g, x, z, t, c) { for (const s of [-4, 4]) solid(g, 0.6, 4, 0.6, c, x, 0, z + s, { studs: false }); box(g, 0.6, 0.7, 8.6, c, x, 4.1, z); label(x, 5.5, z, t, '#ffffff', 4.4, 1.2); }

// ================= кнопки =================
export function armyItems(hero, save) {
  const a = armySave(save), p = hero.pos;
  if (hero.tank) return [{ id: 'g_army_out', icon: '🛬' }, { id: isMelon() ? 'g_army_shot2' : 'g_army_shot', icon: isMelon() ? '🍉' : '🎨' }, { id: isMelon() ? 'g_army_swap2' : 'g_army_swap', icon: '🔁' }];
  if (hero.heli) return [{ id: hero.heliDown ? 'g_army_hland2' : 'g_army_hland', icon: hero.grounded || !hero.heliDown ? '🛬' : '⬇️' }, ...(canJump(hero) ? [{ id: 'g_army_jump', icon: '🪂' }] : []), ...(canDrop(hero) ? [{ id: 'g_army_drop', icon: '📦' }] : [])];
  if (hero.chute) return [];
  const out = [], game = hiding(); if (hero.climb || hero.fly || hero.passenger) return out;
  if (st && inArmy(p)) {
    if (near(p, CHIEF.x, CHIEF.z, 4)) out.push({ id: 'g_army_chief', icon: '🎖️' });
    if (near(p, FLAG.x, FLAG.z, 3.4) && !near(p, CHIEF.x, CHIEF.z, 2.6)) out.push({ id: 'g_army_flag', icon: '🚩' });
    if (near(p, STORE.pad.x, STORE.pad.z, 2.4)) out.push({ id: 'g_army_store', icon: '👕' });
    if (near(p, KITCHEN.x - 1.6, KITCHEN.z, 4.4)) out.push({ id: 'g_army_compote', icon: '🥤' });
    if (a.rank && !st.march && p.x > PLAZA.x0 && p.x < PLAZA.x1 && p.z > PLAZA.z0 && p.z < PLAZA.z1) out.push({ id: 'g_army_march', icon: '🥁' });
    if (game === 'hide') out.push({ id: 'g_army_pop', icon: '🌿' });
    else if (a.rank && inGrove(p) && !game) out.push({ id: 'g_army_hide', icon: '🙈' });
    if (a.rank && inWater(p)) { out.push({ id: 'g_army_water', icon: '💦' }); if (canPillow(p)) out.push({ id: 'g_army_pillow', icon: '🛏️' }); }
    else if (a.rank && !game) out.push({ id: 'g_army_shot', icon: '🎨' });
  }
  if (heliNear(p)) out.push({ id: 'g_army_heli', icon: '🚁' });
  else if (st && heliAway() && near(p, HELI.x, HELI.z, 7)) out.push({ id: 'g_army_hcall', icon: '🔔' });
  if (game !== 'hide' && (hero.bush || save.ward?.wear?.suit === 'a_ghillie')) out.push({ id: 'g_army_bush', icon: '🌿' });
  if (tankNear(p)) out.push({ id: 'g_army_tank', icon: '🚜' });
  else if (st && tankAway() && p.x > HANGAR.x0 - 2 && p.x < HANGAR.x1 + 2 && p.z > HANGAR.z0 && p.z < HANGAR.z1 + 5) out.push({ id: 'g_army_call', icon: '🔔' });
  if (a.rank && !game && ((st && inArmy(p)) || squadMode() !== 'home')) out.push({ id: 'g_army_cmd', icon: '🫡' });
  return out;
}
// ctx: { toast, SFX, persist, cam, carrying, riding, mama, talk(title, line, opts), wardrobe(), wear(ids), party() }
export function armyUse(id, hero, save, ctx) {
  const a = armySave(save), { toast, SFX } = ctx;
  if (id === 'shot' || id === 'shot2') { if (ctx.carrying) return; if (fire(hero, ctx.cam)) SFX.pop(); return; }
  if (id === 'swap' || id === 'swap2') { const m = swapAmmo(); SFX.tap(); toast(m ? '🍉 Заряжаем арбузы!<small>роботы их обожают</small>' : '🎨 Снова краска!'); return; }
  if (id === 'out') { const r = tankOut(hero, save); SFX.tap(); toast(r === 'home' ? '🚜 Танк сам поехал в ангар' : '🚜 Танк подождёт тут<small>вернуть его домой — колокольчик 🔔 в ангаре</small>'); return; }
  if (id === 'call') { tankHome(save); SFX.bell(); toast('🔔 Танк вернулся в ангар'); return; }
  if (id === 'tank') {
    if (a.rank < 2) { SFX.nope(); toast(`🚜 Танк дают сержантам<small>собери ${RANKS[2].need} звезды ⭐ и подойди к командиру Прянику</small>`); return; }
    if (ctx.carrying) { SFX.nope(); toast('🚜 Сначала отнеси яйцо'); return; }
    if (ctx.riding) return;
    tankIn(hero, save, ctx.cam); SFX.boing(); if (!a.drove) { a.drove = 1; ctx.persist(); }
    toast('🚜 Поехали!<small>башня смотрит туда, куда камера · 🎨 — стрелять краской · 🍉 — арбузы · ехать можно куда угодно, даже по воде</small>'); return;
  }
  if (id === 'heli') {
    if (a.rank < 4) { SFX.nope(); toast(`🚁 Вертолёт дают капитанам<small>собери ${RANKS[4].need} звёзд ⭐ — у тебя уже ${a.stars}</small>`); return; }
    if (ctx.carrying) { SFX.nope(); toast('🚁 Сначала отнеси яйцо'); return; }
    if (ctx.riding) return;
    heliIn(hero, save, ctx.cam); SFX.whoosh(); if (!a.flew) { a.flew = 1; ctx.persist(); }
    toast('🚁 Держи прыжок ⏫ — взлетаем!<small>отпустишь — вертолёт повиснет на месте · 🛬 — сам мягко сядет · с высоты можно прыгнуть с парашютом 🪂</small>'); return;
  }
  if (id === 'hcall') { heliHome(save); SFX.bell(); toast('🔔 Вертолёт вернулся на площадку'); return; }
  if (id === 'hland' || id === 'hland2') { const r = heliLand(hero); SFX.tap(); if (r === 'down') toast('🛬 Садимся потихоньку…<small>передумал — держи прыжок</small>'); return; }
  if (id === 'jump') { if (chuteJump(hero)) { SFX.whoosh(); toast('🪂 Ух ты, летим!<small>джойстик — куда лететь · лови звёздочки · вертолёт сам улетит домой</small>'); } return; }
  if (id === 'drop') { if (dropParcel(hero)) { SFX.whoosh(); toast('📦 Посылка полетела!'); } return; }
  if (id === 'bush') { const on = toggleBush(hero); SFX.rustle(); if (on) toast('🌿 Ты теперь кустик!<small>замри — никто не догадается · 🌿 — снова стать собой</small>'); return; }
  if (id === 'hide') return ctx.talk('🙈 Прятки', '«Сыграем? Тут никто не проигрывает!»', [
    ['🔎 Я ищу!', () => { ctx.close(); startSeek(hero); SFX.fanfare(); toast('🔎 Отряд спрятался в кустах!<small>ищи, кто хихикает 🤭 — просто подойди поближе</small>'); }],
    ['🌿 Я прячусь!', () => { ctx.close(); startHide(hero); SFX.rustle(); toast('🌿 Ты теперь кустик! Выбери местечко и замри<small>роботы считают, пока не спрячешься — торопиться не надо</small>'); }],
    ['👌 Потом', () => ctx.close()]]);
  if (id === 'water') { if (!ctx.carrying && throwWater(hero, ctx.cam, ctx.mate?.(), ctx.send)) SFX.swish(); return; }
  if (id === 'pop' || id === 'pillow') { const ev = { sfx: [], mama: ctx.mama }; if (id === 'pop') popOut(hero, save, ev); else addPillow(hero, save, ev); for (const k of new Set(ev.sfx)) SFX[k]?.(); if (ev.save) ctx.persist(); if (ev.say) toast(ev.say); return; }
  if (id === 'store') { SFX.tap(); ctx.wardrobe(); return; }
  if (id === 'compote') {
    hero.boostT = Math.max(hero.boostT || 0, 40); for (const e of ['🥤', '😋']) puff(e, hero.pos.clone().setY(hero.pos.y + 3), { size: 1, rise: 1 }); SFX.bubbles(); squadCheer('🥤');
    const s = squadNear(hero.pos, 16).length ? star(save, 'compote') : ''; ctx.persist();
    toast(`🥤 Вкусный компот!<small>${s ? 'весь отряд доволен · ' + s : squadNear(hero.pos, 16).length ? 'весь отряд доволен · бежишь быстрее' : 'бежишь быстрее · позови отряд 🫡 — вместе вкуснее'}</small>`); return;
  }
  if (id === 'flag') {
    if (!a.rank) { toast('🚩 Флаг поднимают солдаты<small>запишись у командира Пряника 🎖️</small>'); return; }
    st.flagUp = 0; st.raise = 1; SFX.fanfare(); squadCommand('salute', hero); const s = star(save, 'flag'); ctx.persist();
    toast(`🚩 Флаг поднимается! Отряд, салют!<small>${s || 'как красиво он развевается'}</small>`); return;
  }
  if (id === 'march') {
    st.march = { i: 0, beat: 0 }; if (squadMode() !== 'follow') squadCommand('follow', hero); SFX.kick();
    toast('🥁 Шагом марш!<small>пройди по жёлтым кругам — отряд идёт за тобой</small>'); return;
  }
  if (id === 'cmd') {
    const n = squadSize(save), cmd = (c, t) => () => { ctx.close(); squadCommand(c, hero); SFX.pick(); toast(t); };
    return ctx.talk('🫡 Команды отряду', `С тобой ${n} ${n > 4 ? 'солдат' : 'солдата'}. Что прикажешь, ${RANKS[a.rank].name.toLowerCase()}?`, [
      ['🚶 За мной!', cmd('follow', '🚶 «Есть идти за тобой!»<small>отряд пойдёт куда угодно: к морю, в замок, к динозаврам</small>')],
      ['💃 Танцуй!', cmd('dance', '💃 «Есть танцевать!»')], ['🫡 Отдать честь!', cmd('salute', '🫡 «Здравия желаем!»')],
      ['↔️ В шеренгу!', cmd('line', '↔️ «Есть построиться!»')], ['✋ Стой тут', cmd('stay', '✋ «Есть стоять!»')], ['🏠 Вольно, домой', cmd('home', '🏠 «Есть! Будем ждать на плацу»')],
      ...(a.rank >= 6 && !paradeOn() ? [['🎺 Парад!', () => { ctx.close(); if (!near(hero.pos, -98, 163, 60)) { toast('🎺 Парад будет на плацу<small>подойди поближе — и командуй</small>'); return; } if (startParade()) { SFX.fanfare(); toast('🎺 «Парад — шагом марш!»<small>взвод, золотой танк и вертолёт пройдут по плацу</small>'); } }]] : []),
      ...(a.rank >= 6 ? [['🎆 Салют!', () => { ctx.close(); squadCommand('salute', hero); ctx.party(); toast('🎆 «Салют в честь генерала!»'); }]] : []),
    ]);
  }
  if (id === 'chief') return chief(hero, save, ctx);
}
function chief(hero, save, ctx) {
  const a = armySave(save), { SFX, toast } = ctx, end = ctx.mama ? 'а' : '';
  if (!a.rank) return ctx.talk('🎖️ Командир Пряник', '«Здравствуй! Это Лагерь юных солдат. Мы тут маршируем, красим роботов, пьём компот и никого не обижаем. Хочешь к нам?»', [
    ['🪖 Да, записывай меня!', () => {
      ctx.close(); a.rank = 1; a.since = Date.now(); ctx.wear({ suit: 'a_private', hat: 'a_helmet' }); squadCommand('follow', hero); ctx.persist(); SFX.fanfare(); ctx.party(); confetti(hero.pos.clone().setY(3), 80);
      setTimeout(() => squadCommand('follow', hero), 300);
      toast(`🪖 Ты теперь рядовой! Форма уже на тебе<small>с тобой Булочкин и Огурчик · команды — кнопка 🫡</small>`);
      toast('⭐ Собирай звёзды — будут новые звания<small>3 звезды — сержант и танк 🚜 · что делать, расскажет командир</small>');
    }], ['🤔 Пока просто посмотрю', () => ctx.close()]]);
  if (canPromote(save)) return ctx.talk('🎖️ Командир Пряник', `«У тебя ${a.stars} ⭐! Молодец! Пора тебе новое звание — ${RANKS[a.rank + 1].name.toLowerCase()}!»`, [['🎉 Ура! Давай!', () => { ctx.close(); promote(hero, save, ctx); }]]);
  const N = RANKS[a.rank + 1], rows = TASKS.filter(t => a.rank >= (t.rank || 0)).map(t => { const n = a.got[t.id] || 0; return `<div style="display:flex;gap:8px;align-items:center;padding:5px 10px;border-radius:12px;background:${n >= t.cap ? '#d8f5c8' : '#f2f0ea'}"><b style="font-size:1.25em">${t.icon}</b><span style="flex:1;text-align:left">${t.name}</span><b>${'⭐'.repeat(n)}${'☆'.repeat(t.cap - n)}</b></div>`; }).join('');
  ctx.talk('🎖️ Командир Пряник', `«Привет, ${RANKS[a.rank].name.toLowerCase()}! ${N ? `До звания «${N.name}» — ещё ${N.need - a.stars} ⭐` : `У тебя ${a.stars} ⭐ — выше звания не бывает! Гордость всего лагеря!`}»
    <div style="display:flex;flex-direction:column;gap:4px;margin:8px 0;max-height:46vh;overflow:auto">${rows}</div><small>${N ? `«${N.name}»: ${N.gift}. ` : ''}Торопиться не надо: завтра звёздочки можно собрать снова.</small>`, [
    ...(a.rank >= 3 ? [['🎨 Перекрасить танк', () => ctx.talk('🎨 Цвет танка', 'Какой танк хочешь?', TANK_COLORS.map(([n], i) => [n, () => { ctx.close(); recolor(save, i); ctx.persist(); SFX.pop(); toast(`🎨 Танк теперь ${n.split(' ')[1].toLowerCase()}!`); }]))]] : []),
    ...(a.rank >= 5 ? [['🚁 Перекрасить вертолёт', () => ctx.talk('🎨 Цвет вертолёта', 'Какой вертолёт хочешь?', TANK_COLORS.map(([n], i) => [n, () => { ctx.close(); recolorHeli(save, i); ctx.persist(); SFX.pop(); toast(`🎨 Вертолёт теперь ${n.split(' ')[1].toLowerCase()}!`); }]))]] : []),
    ['👌 Понял' + end, () => ctx.close()]]);
}
function promote(hero, save, ctx) {
  const a = armySave(save); a.rank++; const Rk = RANKS[a.rank]; ctx.persist();
  squadCommand('line', hero); setTimeout(() => { squadCommand('salute', hero); }, 1200); setTimeout(() => squadCheer('🎉'), 4300); setTimeout(() => squadCommand('follow', hero), 9000);
  const M = ctx.mama; ctx.wear([null, null, { suit: M ? 'a_medic' : 'a_sergeant', hat: M ? 'a_medcap' : 'a_helmet' }, { suit: M ? 'a_pilot' : 'a_tanker', hat: M ? 'a_pilothat' : 'a_tankhat' }, { suit: 'a_captain', hat: 'a_cap' }, { suit: 'a_major', hat: 'a_cap' }, { suit: 'a_general', hat: 'a_gencap' }][a.rank]);
  ctx.SFX.fanfare(); ctx.party(); confetti(hero.pos.clone().setY(3), 120); ctx.news(Rk);
  ctx.toast(`${Rk.icon} Новое звание: ${Rk.name}!<small>${Rk.gift}</small>`);
  if (a.rank === 2) ctx.toast('🚜 Танк-раскраска твой!<small>он стоит в ангаре рядом с плацем — подойди и жми 🚜</small>');
  if (a.rank === 4) ctx.toast('🚁 Вертолёт твой!<small>он на площадке южнее плаца · над ней сама прицепится посылка для друга 📦</small>');
  if (a.rank === 6) ctx.toast('🎆 Генералу — салют!<small>кнопка 🫡 → «Парад» и «Салют», когда захочется</small>');
}

// ================= раз в кадр =================
export function updateArmy(dt, hero, save, cam, active) {
  const p = hero.pos, here = active && !!st && inArmy(p), a = armySave(save);
  updateSquad(dt, hero, save, { tank: !!hero.tank });
  const ev = updatePlay(dt, hero, save, cam, active && !!st);
  updateFly(dt, hero, save, active && !!st, ev); updateGames(dt, hero, save, active && !!st, ev);
  updatePlatoon(dt, hero, active && !!st, ev);
  starChip(save, here);
  if (!active || !st) return ev;
  st.t += dt; const t = st.t;
  for (const q of st.gate) q.arm.rotation.z = damp(q.arm.rotation.z, near(p, q.x, q.z, 13) ? 1.35 : 0, 4, dt);
  // флаг
  if (st.raise) { st.flagUp = Math.min(1, st.flagUp + dt * 0.28); if (st.flagUp >= 1) { st.raise = 0; confetti(V3(FLAG.x, 10, FLAG.z), 40); ev.sfx.push('star'); } }
  st.flag.position.y = 1.9 + st.flagUp * 7.8; for (const { p: q, i } of st.flagP) q.position.z = Math.sin(t * 4 - i * 0.9) * 0.05 * (i + 1);
  // командир: поворачивается и отдаёт честь
  const C = st.chief, cd = Math.hypot(p.x - CHIEF.x, p.z - CHIEF.z); animateHero(C.m, dt, { speed: 0 });
  if (cd < 9) { const f = Math.atan2(p.x - CHIEF.x, p.z - CHIEF.z); C.g.rotation.y += Math.atan2(Math.sin(f - C.g.rotation.y), Math.cos(f - C.g.rotation.y)) * Math.min(1, dt * 5); if (cd < 6) { C.m.armR.rotation.x = -2.35; C.m.armR.rotation.z = -0.55; } }
  const want = !a.rank ? '🎖️ Командир Пряник · запишись!' : canPromote(save) ? '🎉 Новое звание ждёт тебя!' : '🎖️ Командир Пряник'; st.chiefLab.userData.set(want, { color: canPromote(save) ? '#9dffb0' : '#ffe14d' });
  if ((st.sm -= dt) <= 0) { st.sm = 0.9; if (near(p, KITCHEN.x, KITCHEN.z, 45)) puff('💨', V3(KITCHEN.x + 2.6, 2.6, KITCHEN.z - 1.6), { size: 0.9, rise: 1, life: 1.6 }); }
  if (here && !a.visited) { a.visited = Date.now(); ev.save = true; ev.welcome = true; }
  // марш: круги загораются по очереди, под шаги стучит барабан
  const M = st.march;
  st.marks.forEach(m => { const on = M && M.i === m.i; m.m.material.emissive.setHex(on ? 0x886600 : 0); m.m.scale.setScalar(on ? 1 + Math.sin(t * 6) * 0.12 : 1); m.m.visible = !M || m.i >= M.i; });
  if (M) {
    if (hero.speed > 1.5 && (M.beat -= dt) <= 0) { M.beat = 0.42; ev.sfx.push('step'); if ((M.n = (M.n || 0) + 1) % 4 === 0) ev.sfx.push('kick'); }
    const m = st.marks[M.i]; if (near(p, m.x, m.z, 1.9)) { M.i++; ev.sfx.push('collect'); puff('🥁', V3(m.x, 2, m.z), { size: 1 }); if (M.i >= 4) { st.march = null; const s = star(save, 'march'); ev.save = true; ev.sfx.push('fanfare'); ev.big = !!s; squadCheer('👏'); confetti(p.clone().setY(3), 50); ev.say = `🥁 Раз-два, раз-два! Отличный марш!<small>${s || 'весь отряд шёл в ногу'}</small>`; } }
    else if (!near(p, -98, 163, 34)) st.march = null;                  // ушёл с плаца — ну и ладно
  }
  // полоса препятствий: без времени
  if (near(p, COURSE.x1, COURSE.z, 3.4) && !st.course) { st.course = { beam: 0, hill: 0 }; ev.sfx.push('collect'); if (!st.said.course) { st.said.course = 1; ev.say = '🏃 Полоса препятствий! Беги к колокольчику 🔔<small>торопиться не надо · упал — просто залезь снова</small>'; } }
  const Q = st.course;
  if (Q) {
    if (p.x < -114 && p.x > -118 && p.y > 1.3 && Math.abs(p.z - COURSE.z) < 1.4 && !Q.beam) { Q.beam = 1; ev.sfx.push('collect'); puff('👍', p.clone().setY(p.y + 3), { size: 1 }); }
    if (p.x < -136 && p.x > -142 && p.y > 2 && !Q.hill) { Q.hill = 1; ev.sfx.push('collect'); puff('👍', p.clone().setY(p.y + 3), { size: 1 }); }
    if (near(p, COURSE.x0, COURSE.z, 3)) {
      if (Q.beam && Q.hill) { st.course = null; st.ring = 2; const s = star(save, 'course'), first = !a.beret && a.rank; if (first) { a.beret = 1; ev.beret = true; } ev.save = true; ev.big = !!s; ev.sfx.push('bell'); squadCheer('👏'); confetti(p.clone().setY(3), 60); ev.say = `🔔 Дзынь! Вся полоса пройдена!<small>${s || 'можно пробежать ещё — просто так'}</small>`; }
      else if (!Q.told) { Q.told = 1; ev.say = `🔔 Почти! Осталось пройти по ${Q.beam ? 'горке из кубов' : 'бревну'}<small>оно сзади — никто не торопит</small>`; }
    }
    if (!near(p, -113, COURSE.z, 55)) st.course = null;
  }
  if (st.ring > 0) { st.ring -= dt; st.bell.rotation.x = Math.sin(st.ring * 12) * st.ring * 0.3; }
  return ev;
}
export function armyIdle(hero) { starChip(null, false); if (hero) { hero.heli = hero.heliDown = hero.chute = hero.bush = false; } }
