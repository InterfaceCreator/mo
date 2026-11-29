// Королевский замок 🏰 — часть открытого мира за северной стеной базы (сектор base_castle, sectors.js).
// Вход — Королевские ворота в стене с порталами (справа, у Дорожки): дорога по лугу мимо ярмарки к рву и замку.
//   🌉 подъёмный мост через ров (рычаг у ворот), ворота между двумя башнями, 🚪 калитка в северной стене;
//   🧱 высокие стены с зубцами — по ним можно обойти весь замок, на углах и посередине — башни с комнатками наверху;
//   🏯 Главная башня (32 м): винтовая лестница, сверху видно всю базу, и 🛝 горка с башни — прямо в ров;
//   🏰 Дворец в три этажа:
//      1 этаж — 👑 тронный зал (в два этажа высотой, с галереей), 🍽️ столовая, 🍳 кухня, 🛡️ оружейная, зал с лестницей;
//      2 этаж — 📚 библиотека (с тайной комнатой за книжным шкафом), 🛏️ королевская спальня, 💰 сокровищница (5 ключей);
//      3 этаж — 🧙 комната волшебника с котлом, 🧸 чердак с игрушками (тут живёт привидение Кузя), 🔭 обсерватория с балконом.
//   🗝️ 10 тайных комнат (castlesecrets.js) и 🌿 Королевский лабиринт за замком — каждый день новый (castlemaze.js);
//   ⛏️ подземелье старого короля под всем замком — вход через погреб на кухне (castledungeon.js).
// Занятия и задания короля («Путь рыцаря») — castleplay.js; общие координаты — castlecore.js.
import { T, scene, group, box, mat } from './engine.js';
import { solid, tree, addCollider, onLevelReset } from './world.js';
import { makeLabel, puff } from './fx.js';
import { addButterfly, addCritter } from './fun.js';
import { water } from './terrain.js';
import { createLampPost } from './daynight.js';
import { defineNests } from './eggs.js';
import { CASTLE, PAL, STAIRS, ROOMS, SHOPS, FAIR_Z, W, M, TW, L, IN, YARD, STONE, STONE2, DARK, ROOF_R, ROOF_B, GOLD, RED, GRASS, castleSave, label, seeded, sign, addCrowns } from './castlecore.js';
import { buildPlay, playItems, playUse, updatePlay, playIdle, PLAY_BUSY, hintText } from './castleplay.js';
import { buildFolk, folkItems, folkUse, updateFolk } from './castlefolk.js';
import { buildSecrets, secretsItems, secretsUse, updateSecrets, secretsDrum, secretHint } from './castlesecrets.js';
import { buildMaze, mazeItems, mazeUse, updateMaze, mazeIdle, MAZE_RECT } from './castlemaze.js';
import { buildDungeon, dungeonItems, dungeonUse, updateDungeon, dungeonIdle } from './castledungeon.js';

export { CASTLE } from './castlecore.js';
const BRIDGE = { x0: -3, x1: 3, z0: M.z1 - 6, z1: M.z1 };                  // мост над южным рвом
// катапульты: где стоит и куда летит (там стог сена)
const CATS = [
  { id: 'in', x: -30, z: -30, to: { x: -26, z: -64 }, label: '🎯 Катапульта: в замок!' },
  { id: 'out', x: -14, z: -64, to: { x: -14, z: -30 }, label: '🎯 Катапульта: на луг!' },
];
// горка с Главной башни: по дуге над восточной стеной — в ров
const SLIDE = new T.CatmullRomCurve3([[26.8, 32.2, -75], [30, 30.6, -80], [33, 27.4, -87], [36.5, 22.6, -93], [39.5, 16, -98], [41, 9, -102], [41, 3.4, -106], [41, -0.3, -109]].map(([x, y, z]) => new T.Vector3(x, y, z)));

// гнёзда замка: два — во дворе у гусей, одно — у Золотого дракона за замком
defineNests('base', [
  { x: -20, z: -71, r: 2, guard: 'goose', s: 1.1, zone: { kind: 'ring', x: -20, z: -71 } },
  { x: -28.5, z: -95, r: 3, guard: 'goose', s: 1.2, zone: { kind: 'ring', x: -28.5, z: -95 } },
  { x: CASTLE.dragon.x, z: CASTLE.dragon.z, r: 4, guard: 'golddragon', s: 1.6, zone: { kind: 'ring', x: CASTLE.dragon.x, z: CASTLE.dragon.z } },
], 'castle');

let st = null;
onLevelReset(() => { st = null; });

// ================= Королевские ворота в стене базы (строятся вместе с базой) =================
export function buildCastleGate(w) {
  const { x, w: gw } = CASTLE.gate, half = gw / 2 + 1.7;
  for (const sx of [-1, 1]) {
    const tx = x + sx * half;
    solid(w, 3.4, 10, 3.4, STONE, tx, 0, -6, { cam: true });
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2], [0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) box(w, 0.8, 0.9, 0.8, STONE2, tx + dx, 10.45, -6 + dz);
    box(w, 1.6, 3.4, 0.15, RED, tx, 6.2, -4.2); box(w, 1.6, 0.35, 0.16, GOLD, tx, 7.6, -4.19);   // знамёна на базу
  }
  solid(w, gw + 0.2, 1.6, 3, STONE2, x, 7.2, -6, { cam: true });                      // перемычка над проходом
  for (let i = 0; i < 5; i++) box(w, 0.8, 0.8, 3.1, i % 2 ? STONE : DARK, x - 3 + i * 1.5, 9.2, -6);
  box(w, gw, 0.08, 4, 0xe9d9a6, x, 0.04, -6, { shadow: false });                       // дорожка сквозь ворота
  const l = makeLabel(7, 1.7); l.position.set(x, 12.6, -4.6); scene.add(l); l.userData.set('🏰 К замку', { color: '#ffe14d' });
}

// ================= строительные кусочки =================
const hedge = (g, x0, x1, z0, z1) => solid(g, x1 - x0, 3, z1 - z0, 0x3f9e3a, (x0 + x1) / 2, 0, (z0 + z1) / 2, { cam: true });
const road = (g, x0, x1, z0, z1, c = 0xe9d9a6, y = 0) => box(g, x1 - x0, 0.08, z1 - z0, c, (x0 + x1) / 2, y + 0.04, (z0 + z1) / 2, { shadow: false });
// флаг на шесте: развевается (update)
function flag(g, x, y, z, color = RED, s = 1) {
  box(g, 0.2, 3 * s, 0.2, 0x6a3f1e, x, y + 1.5 * s, z);
  const f = group(g, x, y + 2.4 * s, z); f.userData.dynamic = true;
  box(f, 2 * s, 1.1 * s, 0.1, color, 1 * s + 0.1, 0, 0, { shadow: false });
  box(f, 0.5 * s, 0.5 * s, 0.12, GOLD, 1 * s + 0.1, 0, 0, { shadow: false });
  st.flags.push(f);
}
// крепостная стена: сплошная до верха (по верху гуляют), снаружи — бортик с зубцами; gap — проход снизу [a0, a1, высота]
function wall(g, x0, x1, z0, z1, outer, gap = null) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, along = w > d;
  if (!gap) solid(g, w, W.h, d, STONE, cx, 0, cz, { cam: true });
  else {
    const [a0, a1, gh] = gap;                                                    // только вдоль x (северная стена)
    solid(g, a0 - x0, W.h, d, STONE, (x0 + a0) / 2, 0, cz, { cam: true }); solid(g, x1 - a1, W.h, d, STONE, (a1 + x1) / 2, 0, cz, { cam: true });
    solid(g, a1 - a0, W.h - gh, d, STONE2, (a0 + a1) / 2, gh, cz, { cam: true });
  }
  for (let y = gap ? 5 : 2; y < W.h; y += 3) for (const s of [-1, 1]) {                  // ряды кладки — тонкие полоски на гранях (не сквозь!)
    if (along) box(g, w, 0.25, 0.06, STONE2, cx, y, s < 0 ? z0 - 0.02 : z1 + 0.02, { shadow: false });
    else box(g, 0.06, 0.25, d, STONE2, s < 0 ? x0 - 0.02 : x1 + 0.02, y, cz, { shadow: false });
  }
  const len = along ? w : d, n = Math.floor(len / 2);
  const ox = along ? cx : (outer < 0 ? x0 + 0.3 : x1 - 0.3), oz = along ? (outer < 0 ? z0 + 0.3 : z1 - 0.3) : cz;
  solid(g, along ? w : 0.6, 0.7, along ? 0.6 : d, STONE2, ox, W.h, oz);           // бортик: не свалиться случайно
  for (let i = 0; i < n; i += 2) {
    const t = (i + 0.5) / n * len - len / 2;
    box(g, along ? 1 : 0.7, 1, along ? 0.7 : 1, STONE, along ? cx + t : ox, W.h + 1.2, along ? oz : cz + t);
  }
}
// крыша-шатёр из ступенек и флаг
function spire(g, x, z, y, s, roof, steps = 6, flagC = GOLD, fs = 1) {
  for (let i = 0; i < steps; i++) { const w = s * (1 - i / steps * 0.85); box(g, w, 1.3, w, i % 2 ? roof : new T.Color(roof).multiplyScalar(0.85).getHex(), x, y + 0.65 + i * 1.25, z, { studs: true }); }
  flag(g, x, y + steps * 1.25, z, flagC, fs);
}
// башня: низ — сплошной до уровня стены (по нему проходит дорожка по стенам), наверху комнатка с проходами и крыша-шатёр
function turret(g, x, z, s, roof, tall = 0) {
  const top = W.h;
  solid(g, s, top, s, STONE, x, 0, z, { cam: true });
  for (const y of [4, 7.5]) for (const sz of [-1, 1]) box(g, 0.9, 1.6, 0.12, 0x2b2b38, x, y, z + sz * (s / 2 + 0.02), { shadow: false });   // окошки-бойницы
  const rh = 4 + tall, gap = 2.4, sideLen = (s - gap) / 2;
  for (const [dx, dz, along] of [[0, -1, true], [0, 1, true], [-1, 0, false], [1, 0, false]]) {
    for (const k of [-1, 1]) {
      const off = k * (gap / 2 + sideLen / 2);
      if (along) solid(g, sideLen, rh, 0.6, STONE, x + off, top, z + dz * (s / 2 - 0.3), { cam: true });
      else solid(g, 0.6, rh, sideLen, STONE, x + dx * (s / 2 - 0.3), top, z + off, { cam: true });
    }
  }
  solid(g, s + 0.6, 0.6, s + 0.6, STONE2, x, top + rh, z, { cam: true });          // потолок комнатки
  spire(g, x, z, top + rh + 0.6, s + 0.8, roof, 6, roof === ROOF_R ? 0x3a6fd8 : RED);
}
// стог сена: мягко приземлиться после катапульты
function hay(g, x, z) {
  solid(g, 4, 1, 4, 0xe8c44a, x, 0, z, { studs: true });
  box(g, 3, 0.7, 3, 0xf2d25e, x, 1.35, z, { studs: true });
  addCollider({ x0: x - 1.5, x1: x + 1.5, y0: 1, y1: 1.7, z0: z - 1.5, z1: z + 1.5 });
}
// катапульта: рама, колёса, рычаг с ложкой (рычаг качается при выстреле)
function catapult(g, c) {
  const face = Math.atan2(c.to.x - c.x, c.to.z - c.z);
  const cg = group(g, c.x, 0, c.z); cg.rotation.y = face;
  for (const sx of [-1, 1]) { box(cg, 0.4, 0.6, 4, 0x8a5a2b, sx * 1.2, 0.8, 0); for (const sz of [-1.4, 1.4]) { const wh = box(cg, 0.3, 1.1, 1.1, 0x5a3a1e, sx * 1.55, 0.55, sz); wh.rotation.x = 0.78; } }
  for (const sx of [-1, 1]) box(cg, 0.3, 2.2, 0.3, 0x8a5a2b, sx * 1.2, 2.1, 0.4);
  box(cg, 2.8, 0.3, 0.3, 0x8a5a2b, 0, 3.1, 0.4);
  const arm = group(cg, 0, 1.1, 0.4); arm.userData.dynamic = true;
  box(arm, 0.35, 0.35, 4.2, 0x9c6a3c, 0, 0, -1.6); box(arm, 1.4, 0.3, 1.4, 0x7a4a24, 0, 0.2, -3.6);
  arm.rotation.x = 0.35;
  addCollider({ x0: c.x - 1.8, x1: c.x + 1.8, y0: 0, y1: 1.1, z0: c.z - 1.8, z1: c.z + 1.8 });
  label(c.x, 5.2, c.z, c.label, '#ffe14d', 6.4, 1.4);
  hay(g, c.to.x, c.to.z);
  st.cats.push({ ...c, arm, kick: 0 });
}

// ---------- дворец: стены с проёмами ----------
// стена вдоль оси x (z = fixed) или z (x = fixed); gaps: [[a0, a1, высота проёма от y0]]
function pwall(g, along, fixed, a0, a1, y0, y1, th, gaps = [], color = STONE) {
  const pieces = []; let a = a0;
  for (const [g0, g1, gh] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > a) pieces.push([a, g0, y0, y1]); if (y0 + gh < y1) pieces.push([g0, g1, y0 + gh, y1]); a = g1; }
  if (a < a1) pieces.push([a, a1, y0, y1]);
  for (const [p0, p1, b0, b1] of pieces) {
    const len = p1 - p0, c = (p0 + p1) / 2;
    if (along === 'x') solid(g, len, b1 - b0, th, color, c, b0, fixed, { cam: true });
    else solid(g, th, b1 - b0, len, color, fixed, b0, c, { cam: true });
  }
}
const slab = (g, x0, x1, z0, z1, y, c = 0xf1e6cc) => solid(g, x1 - x0, 0.5, z1 - z0, c, (x0 + x1) / 2, y - 0.5, (z0 + z1) / 2, { cam: true, studs: true });
// комната: цветной пол-ковёр, цветной пояс по стенам (выше дверей), светильник под потолком, подпись над входом
function room(g, r) {
  const { x0, x1, z0, z1, y, floor, band, name, lx, lz, hole } = r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = r.h || 6;
  // ковёр: если в полу проём над лестницей — ковёр кладём вокруг него (иначе он «закрывает» лестницу)
  const rug = (a0, a1, b0, b1) => { if (a1 - a0 > 0.3 && b1 - b0 > 0.3) box(g, a1 - a0, 0.05, b1 - b0, floor, (a0 + a1) / 2, y + 0.03, (b0 + b1) / 2, { shadow: false, studs: true }); };
  const X0 = x0 + 0.1, X1 = x1 - 0.1, Z0 = z0 + 0.1, Z1 = z1 - 0.1;
  if (!hole) rug(X0, X1, Z0, Z1);
  else { const [hx0, hx1, hz0, hz1] = hole; rug(X0, X1, Z0, Math.max(Z0, hz0)); rug(X0, X1, Math.min(Z1, hz1), Z1); rug(X0, Math.max(X0, hx0), hz0, hz1); rug(Math.min(X1, hx1), X1, hz0, hz1); }
  if (band) for (const [w, d, x, z] of [[x1 - x0, 0.06, cx, z0 + 0.03], [x1 - x0, 0.06, cx, z1 - 0.03], [0.06, z1 - z0, x0 + 0.03, cz], [0.06, z1 - z0, x1 - 0.03, cz]]) box(g, w, 0.5, d, band, x, y + 4.2, z, { shadow: false });
  const lamp = new T.Mesh(new T.BoxGeometry(1.2, 0.3, 1.2), new T.MeshBasicMaterial({ color: 0xfff0b0 })); const lpx = r.lampX ?? cx, lpz = r.lampZ ?? cz; lamp.position.set(lpx, y + h - 0.6, lpz); g.add(lamp);
  box(g, 0.1, 0.5, 0.1, 0x6a3f1e, lpx, y + h - 0.25, lpz, { shadow: false });
  // название — плоская табличка на стене напротив входа (облачко-спрайт в тесной комнате лезло в камеру)
  if (name && r.plaque) { const [px, pz, face, py = 4.9] = r.plaque; const pq = makeLabel(3.4, 0.85, { face }); pq.position.set(px, y + py, pz); g.add(pq); pq.userData.set(name, { color: '#ffffff' });
    const bx = Math.abs(Math.sin(face)) > 0.5; box(g, bx ? 0.06 : 3.6, 1, bx ? 3.6 : 0.06, 0x5a3a1e, px - Math.sin(face) * 0.03, y + py, pz - Math.cos(face) * 0.03, { shadow: false }); }
}
const shelf = (g, x, y, z, w, d, rot, colors) => {     // книжный шкаф / полка с цветными корешками
  const s = group(g, x, y, z); s.rotation.y = rot;
  box(s, w, 4.4, d, 0x7a4a24, 0, 2.2, 0);
  for (let r = 0; r < 4; r++) for (let i = 0; i < Math.floor(w / 0.32); i++) box(s, 0.24, 0.7 + (i % 3) * 0.08, 0.1, colors[(i + r) % colors.length], -w / 2 + 0.2 + i * 0.32, 0.65 + r * 1.05, d / 2 + 0.02, { shadow: false });
  return s;
};

function buildPalace(g) {
  const { x0, x1, z0, z1, f2, f3, roof } = PAL, mid = PAL.mid;
  const ix0 = x0 + 1, ix1 = x1 - 1, iz0 = z0 + 1, iz1 = z1 - 1;          // внутренние грани наружных стен
  const H = roof + 0.6;
  // наружные стены (1 м), парадный вход с юга, дверь на балкон обсерватории (восток, 3 этаж)
  pwall(g, 'x', z1 - 0.5, x0, x1, 0, H, 1, [[-1.8, 1.8, 5]]);
  pwall(g, 'x', z0 + 0.5, x0, x1, 0, H, 1);
  pwall(g, 'z', x0 + 0.5, z0 + 1, z1 - 1, 0, H, 1);
  pwall(g, 'z', x1 - 0.5, z0 + 1, z1 - 1, 0, f3, 1);
  pwall(g, 'z', x1 - 0.5, z0 + 1, z1 - 1, f3, H, 1, [[-96.2, -93.8, 3.6]]);
  for (const y of [6.25, 9.5, 12.75]) for (const [w, d, x, z] of [[x1 - x0, 0.06, 0, z1 + 0.02], [x1 - x0, 0.06, 0, z0 - 0.02], [0.06, z1 - z0, x0 - 0.02, (z0 + z1) / 2], [0.06, z1 - z0, x1 + 0.02, (z0 + z1) / 2]]) box(g, w, 0.25, d, STONE2, x, y, z, { shadow: false });
  // перекрытия: 2 этаж (с дырой над лестницей и галереей над тронным залом), 3 этаж (дыра над второй лестницей), крыша
  slab(g, ix0, -7.7, iz0, iz1, f2);
  slab(g, 7.7, ix1, iz0, -84.5, f2); slab(g, 7.7, 10, -84.5, iz1, f2); slab(g, 21.5, ix1, -84.5, iz1, f2);   // проём над лестницей x 10…21.5, площадка наверху — у восточной стены
  slab(g, -7.7, 7.7, -84, iz1, f2, 0xe0c890);
  solid(g, 15.4, 1.1, 0.3, GOLD, 0, f2, -84.15);                                         // перила галереи
  box(g, 15.4, 0.6, 0.08, RED, 0, f2 - 0.25, -84.05, { shadow: false }); box(g, 15.4, 0.12, 0.1, GOLD, 0, f2 - 0.55, -84.05, { shadow: false });   // край балкона — красный с золотом
  for (let i = 0; i < 8; i++) box(g, 0.2, 1, 0.2, 0xc8a020, -7 + i * 2, f2 + 0.5, -84.15);
  slab(g, ix0, ix1, iz0, -90.8, f3); slab(g, ix0, ix1, -87.7, iz1, f3); slab(g, ix0, 10.5, -90.8, -87.7, f3);
  slab(g, x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, H + 0.5, STONE2);
  // перегородки: 1 и 2 этажи — между крыльями и тронным залом (x = ±8), поперёк крыльев (z = −94); 3 этаж — x = ±8
  const D = 3.6;
  for (const sx of [-1, 1]) {
    pwall(g, 'z', sx * 8, iz0, iz1, 0, f2 - 0.5, 0.6, [[-88.7, -86.3, D]]);
    pwall(g, 'z', sx * 8, iz0, iz1, f2, f3 - 0.5, 0.6, [[-83.7, -81.3, D]]);
    pwall(g, 'z', sx * 8, iz0, iz1, f3, H, 0.6, [[-95.2, -92.8, D]]);
    const wx0 = sx < 0 ? ix0 : 8.3, wx1 = sx < 0 ? -8.3 : ix1;
    pwall(g, 'x', mid, wx0, wx1, 0, f2 - 0.5, 0.6, [[sx * 15.5 - 1.2, sx * 15.5 + 1.2, D]]);
    pwall(g, 'x', mid, wx0, wx1, f2, f3 - 0.5, 0.6, [[sx * 15.5 - 1.2, sx * 15.5 + 1.2, D]]);
  }
  // тайная комната в библиотеке: стенка с книжным шкафом-дверью (дверь — castleplay.js)
  pwall(g, 'x', -99, ix0, -18, f2, f3 - 0.5, 0.6);
  pwall(g, 'z', -18.3, iz0, -99.3, f2, f3 - 0.5, 0.6, [[-105, -102.6, 6]]);
  // лестницы (сплошные ступени — под ними не пролезть)
  const A = STAIRS.a, Bs = STAIRS.b;
  for (let i = 0; i < A.n; i++) solid(g, 1, f2 * (i + 1) / A.n, A.z1 - A.z0, i % 2 ? 0xa0703f : 0x8f6234, 11 + i, 0, (A.z0 + A.z1) / 2, { studs: true, cam: true });
  solid(g, 11.5, 1, 0.25, GOLD, 15.75, f2, -84.62); solid(g, 0.25, 1, 3.5, GOLD, 10.12, f2, -82.75);   // перила вокруг проёма над лестницей (2 этаж)
  for (let i = 0; i < Bs.n; i++) solid(g, 1, 0.5 * (i + 1), Bs.z1 - Bs.z0, i % 2 ? 0xa0703f : 0x8f6234, 11 + i, f2, (Bs.z0 + Bs.z1) / 2, { studs: true, cam: true });
  // таблички на стене у начала лестниц (плоские — не лезут в камеру)
  { const a = makeLabel(2.6, 0.65, { face: Math.PI }); a.position.set(10.2, 2.4, -81.08); g.add(a); a.userData.set('⬆️ 2 этаж', { color: '#ffe14d' });
    const b = makeLabel(2.6, 0.65, { face: Math.PI / 2 }); b.position.set(8.32, f2 + 2.6, -89.2); g.add(b); b.userData.set('⬆️ 3 этаж', { color: '#ffe14d' }); }

  // ---------- комнаты ----------
  const RMS = [
    { x0: -7.7, x1: 7.7, z0: iz0, z1: -84, y: 0, h: f3 - 0.5, floor: 0xe8dcc0, band: null },
    { x0: ix0, x1: -8.3, z0: -93.7, z1: iz1, y: 0, floor: 0xb07a4a, band: 0xc8262b, name: '🍽️ Столовая', plaque: [-22.93, -87.5, Math.PI / 2] },
    { x0: ix0, x1: -8.3, z0: iz0, z1: -94.3, y: 0, floor: 0xf2ecd8, band: 0x3fa7ff, name: '🍳 Кухня', plaque: [-14, -106.93, 0] },
    { x0: 8.3, x1: ix1, z0: -93.7, z1: iz1, y: 0, floor: 0x9ab8e8, band: 0x3a6fd8, name: '🏰 Зал с лестницей', plaque: [22.93, -90, -Math.PI / 2], lampZ: -90.5 },
    { x0: 8.3, x1: ix1, z0: iz0, z1: -94.3, y: 0, floor: 0xa0a4b0, band: 0x555a6a, name: '🛡️ Оружейная', plaque: [15.5, -106.93, 0, 5.2] },
    { x0: ix0, x1: -8.3, z0: iz0, z1: -94.3, y: f2, floor: 0x7a5aa8, band: 0xffd23f, name: '📚 Библиотека', plaque: [-12.5, -106.93, 0, 5.2] },
    { x0: ix0, x1: -8.3, z0: -93.7, z1: iz1, y: f2, floor: 0xffb8d8, band: 0xff5a9a, name: '🛏️ Спальня короля', plaque: [-22.93, -88, Math.PI / 2] },
    { x0: 8.3, x1: ix1, z0: -93.7, z1: iz1, y: f2, floor: 0x8fd88a, band: 0x3fae3a, hole: [10, 21.5, -84.5, -81], lampX: 15.5, lampZ: -92.8 },
    { x0: 8.3, x1: ix1, z0: iz0, z1: -94.3, y: f2, floor: 0xffe680, band: GOLD, name: '💰 Сокровищница', plaque: [15.5, -106.93, 0] },
    { x0: ix0, x1: -8.3, z0: iz0, z1: iz1, y: f3, floor: 0x4a3fa8, band: 0xffd23f, name: '🧙 Волшебник', plaque: [-22.93, -96, Math.PI / 2] },
    { x0: -7.7, x1: 7.7, z0: iz0, z1: iz1, y: f3, floor: 0xf2c48a, band: 0xff8a1a, name: '🧸 Чердак', plaque: [0, -106.93, 0] },
    { x0: 8.3, x1: ix1, z0: iz0, z1: iz1, y: f3, floor: 0x2a3a7a, band: 0xffffff, name: '🔭 Обсерватория', plaque: [16, -106.93, 0], hole: [10.5, 23, -90.8, -87.7], lampZ: -97 },
  ];
  for (const r of RMS) room(g, r);

  // 👑 тронный зал: ковёр, колонны, знамёна, помост с троном, люстры
  box(g, 3, 0.08, iz1 - iz0 - 5, RED, 0, 0.07, (iz0 + iz1) / 2 + 2.5, { shadow: false });
  box(g, 3.4, 0.07, iz1 - iz0 - 4.6, GOLD, 0, 0.06, (iz0 + iz1) / 2 + 2.5, { shadow: false });
  for (const z of [-101, -95.5, -90]) for (const sx of [-1, 1]) { solid(g, 1.2, f3 - 0.5, 1.2, 0xe0d8c4, sx * 5.6, 0, z, { cam: true }); box(g, 1.6, 0.5, 1.6, GOLD, sx * 5.6, f3 - 0.9, z); box(g, 1.6, 0.5, 1.6, GOLD, sx * 5.6, 0.25, z); }
  for (const z of [-102, -96, -90]) for (const sx of [-1, 1]) { box(g, 0.12, 4.5, 2, sx < 0 ? RED : ROOF_B, sx * 7.62, 8.6, z, { shadow: false }); box(g, 0.14, 1, 1, GOLD, sx * 7.6, 9, z, { shadow: false }); }
  for (const z of [-99, -91]) { const ch = new T.Mesh(new T.BoxGeometry(3, 0.4, 3), new T.MeshBasicMaterial({ color: 0xfff0b0 })); ch.position.set(0, 10, z); g.add(ch); box(g, 3.4, 0.2, 3.4, GOLD, 0, 9.7, z, { shadow: false }); box(g, 0.1, 2.5, 0.1, 0x555a6a, 0, 11.2, z, { shadow: false }); }
  const T0 = ROOMS.throne;
  solid(g, 9, 0.4, 5, RED, 0, 0, iz0 + 2.5); solid(g, 6, 0.4, 3.4, 0xa01e22, 0, 0.4, iz0 + 1.7);   // помост в две ступеньки
  box(g, 1.8, 0.7, 1.4, GOLD, 0, T0.y + 0.35, T0.z);
  box(g, 1.5, 0.15, 1.2, RED, 0, T0.y + 0.78, T0.z, { shadow: false });
  box(g, 2, 3.2, 0.4, GOLD, 0, T0.y + 1.6, T0.z - 0.8); box(g, 1.5, 2.6, 0.1, RED, 0, T0.y + 1.7, T0.z - 0.57, { shadow: false });
  for (const sx of [-1, 1]) box(g, 0.3, 0.6, 1.4, GOLD, sx * 0.95, T0.y + 1, T0.z);
  for (const [dx, dy] of [[-0.6, 3.4], [0, 3.6], [0.6, 3.4]]) box(g, 0.3, 0.4, 0.3, GOLD, dx, T0.y + dy, T0.z - 0.8);
  addCollider({ x0: -1, x1: 1, y0: T0.y, y1: T0.y + 3.2, z0: T0.z - 1, z1: T0.z - 0.6 });
  { const tq = makeLabel(5, 1.25, { face: 0 }); tq.position.set(0, 7.2, iz0 + 0.07); g.add(tq); tq.userData.set('👑 Тронный зал', { color: '#ffe14d' }); }

  // 🍽️ столовая: длинный стол с едой, стулья, камин
  solid(g, 10, 1, 2.4, 0x8a5a2b, -15.5, 0, -87.5);
  for (let i = 0; i < 6; i++) { box(g, 0.6, 0.15, 0.6, 0xffffff, -19.5 + i * 1.6, 1.08, -87.5); box(g, 0.4, 0.3, 0.4, [0xff8a3d, 0xffd23f, 0xd8261a, 0x8fd84a][i % 4], -19.5 + i * 1.6, 1.3, -87.5); }
  for (let i = 0; i < 5; i++) for (const sz of [-1.9, 1.9]) { solid(g, 0.9, 0.6, 0.9, 0x6a3f1e, -19 + i * 1.8, 0, -87.5 + sz, { studs: false }); box(g, 0.9, 1.2, 0.15, 0x6a3f1e, -19 + i * 1.8, 1.2, -87.5 + sz * 1.22); }
  solid(g, 1.2, 3.2, 4, 0x8a8f9a, ix0 + 0.6, 0, -87.5); box(g, 0.2, 1, 2, 0xff8a1a, ix0 + 1.25, 0.6, -87.5, { shadow: false }).material = new T.MeshBasicMaterial({ color: 0xff9a2a });
  // 🍳 кухня: большая печь (пироги — castleplay.js), стол, кастрюли, бочки, окорок
  const O = ROOMS.oven;
  solid(g, 4, 3.2, 3, 0xb0503a, O.x, 0, O.z); box(g, 2, 1.2, 0.1, 0x2b1a10, O.x, 1.2, O.z + 1.52, { shadow: false });
  box(g, 1.6, 0.6, 0.1, 0xff8a1a, O.x, 1, O.z + 1.54, { shadow: false }).material = new T.MeshBasicMaterial({ color: 0xff9a2a });
  solid(g, 1, 3, 1, 0xa04a34, O.x + 1, 3.2, O.z - 0.5);
  { const op = makeLabel(3.4, 0.85, { face: 0 }); op.position.set(O.x, 3.9, O.z + 1.53); g.add(op); op.userData.set('🥧 Пироги для Огонька', { color: '#ffe14d' }); }
  solid(g, 5, 1, 2, 0xc8a070, -14, 0, -103); for (let i = 0; i < 4; i++) box(g, 0.6, 0.5, 0.6, [0x8a8f9a, 0xd8261a, 0x555a6a, 0xffd23f][i], -16 + i * 1.3, 1.25, -103);
  for (const [x, z] of [[-10, -105.5], [-11.3, -105.5], [-10, -96.2]]) solid(g, 1, 1.4, 1, 0x9c6a3c, x, 0, z);
  // 🛡️ оружейная: стойки с доспехами, щиты на стенах, мечи, соломенное чучело
  for (const x of [11, 14, 17, 20]) armorStand(g, x, 0, -105.8);
  for (const [x, c] of [[11, RED], [15, ROOF_B], [19, GOLD]]) { box(g, 1.4, 1.8, 0.12, c, x, 3.4, iz0 + 0.08); box(g, 0.5, 0.5, 0.14, 0xffffff, x, 3.5, iz0 + 0.1); }
  for (let i = 0; i < 4; i++) { const s = box(g, 0.12, 1.8, 0.3, 0xd8dce8, ix1 - 0.15, 1.6, -103 + i * 1.6); s.rotation.x = 0.1; }
  // зал с лестницей: доспехи у стены, картина
  armorStand(g, 9.5, 0, -92.6); armorStand(g, 11.3, 0, -92.6);
  box(g, 3, 2, 0.1, 0x3fa7ff, 20.5, 3.2, -93.6, { shadow: false }); box(g, 3.3, 2.3, 0.08, GOLD, 20.5, 3.2, -93.65, { shadow: false });   // не на двери в оружейную

  // 📚 библиотека: шкафы вдоль стен, стол с книгой, глобус
  const BOOKS = [0xd8261a, 0x3a6fd8, 0x2e8b3a, 0xffd23f, 0x9b6bff, 0xff8a1a];
  shelf(g, -12.5, f2, iz0 + 0.35, 6, 0.7, 0, BOOKS);
  shelf(g, -8.8, f2, -100, 4, 0.7, -Math.PI / 2, BOOKS);
  shelf(g, -11, f2, -94.8, 5, 0.7, Math.PI, BOOKS);
  solid(g, 3, 1, 1.6, 0x8a5a2b, -13, f2, -100.5); box(g, 0.8, 0.12, 0.6, 0xfff3d6, -13, f2 + 1.06, -100.5);
  solid(g, 0.3, 1, 0.3, 0x6a3f1e, -10, f2, -96.5); const gl = new T.Mesh(new T.SphereGeometry(0.6, 12, 10), mat(0x3fa7ff)); gl.position.set(-10, f2 + 1.6, -96.5); g.add(gl);
  // тайная комната: стол с картой, свечи (ключ и сундучок — castleplay.js)
  solid(g, 2, 1, 1.4, 0x6a3f1e, -21, f2, -101.5); box(g, 1.6, 0.05, 1.1, 0xf2dca0, -21, f2 + 1.03, -101.5, { shadow: false });
  for (const [x, z] of [[-22.3, -106.2], [-19.2, -106.2]]) { box(g, 0.2, 0.6, 0.2, 0xfff3d6, x, f2 + 0.3, z); box(g, 0.12, 0.2, 0.12, 0xffb020, x, f2 + 0.7, z, { shadow: false }).material = new T.MeshBasicMaterial({ color: 0xffc040 }); }
  // 🛏️ спальня: большая кровать с балдахином (прыгает как батут!), шкаф, сундук с игрушками
  const Bd = ROOMS.bed;
  solid(g, 4, 1.1, 5, 0xff5a9a, Bd.x, f2, Bd.z); box(g, 3.8, 0.2, 4.8, 0xffffff, Bd.x, f2 + 1.2, Bd.z); box(g, 3.8, 0.4, 1, 0xfff0f6, Bd.x, f2 + 1.4, Bd.z - 2);
  for (const [dx, dz] of [[-1.9, -2.4], [1.9, -2.4], [-1.9, 2.4], [1.9, 2.4]]) box(g, 0.25, 4.4, 0.25, GOLD, Bd.x + dx, f2 + 2.2, Bd.z + dz);
  box(g, 4.2, 0.3, 5.2, 0xff8ac0, Bd.x, f2 + 4.5, Bd.z);
  const Wd = ROOMS.wardrobe;
  solid(g, 2.4, 3, 1.6, 0x9c6a3c, Wd.x, f2, Wd.z); box(g, 0.08, 2.6, 0.05, 0x5a3a1e, Wd.x, f2 + 1.5, Wd.z - 0.82, { shadow: false });
  solid(g, 1.8, 0.9, 1.2, 0x3fa7ff, -10.5, f2, -92.6); box(g, 1.9, 0.15, 1.3, GOLD, -10.5, f2 + 0.85, -92.6);
  // комната у лестницы на 2 этаже: картины
  for (const [x, c] of [[11, 0xff8a3d], [20.5, 0x5fd84a]]) {   // двери в сокровищницу (x 14.3…16.7) не закрываем
    const a = box(g, 2.4, 1.8, 0.1, c, x, f2 + 3, -93.6, { shadow: false }), b = box(g, 2.7, 2.1, 0.08, GOLD, x, f2 + 3, -93.65, { shadow: false });
    if (x === 11) a.rotation.z = b.rotation.z = 0.2; }                                    // оранжевая висит криво — за ней тайный ход (castlesecrets.js)
  // 💰 сокровищница: горы золота, кубки, самоцветы
  for (const [x, z, s] of [[11, -105, 1.4], [20, -105.5, 1.2], [21, -98, 1], [10.5, -98.5, 0.9]]) { box(g, s * 1.6, s * 0.6, s * 1.6, GOLD, x, f2 + s * 0.3, z); box(g, s, s * 0.5, s, 0xffe680, x, f2 + s * 0.85, z); }
  for (const [x, z, c] of [[13, -99, 0xff3a6a], [18, -100, 0x3fa7ff], [16, -97, 0x5fd84a]]) { box(g, 0.8, 1.2, 0.8, 0xe8dcc0, x, f2 + 0.6, z); box(g, 0.5, 0.5, 0.5, c, x, f2 + 1.5, z); }
  // 🧙 волшебник: котёл, полки с зельями, звёздная карта
  const Cd = ROOMS.cauldron;
  solid(g, 2.4, 1.2, 2.4, 0x2b2b33, Cd.x, f3, Cd.z); const brew = new T.Mesh(new T.BoxGeometry(2, 0.1, 2), new T.MeshBasicMaterial({ color: 0x7fff7a })); brew.position.set(Cd.x, f3 + 1.22, Cd.z); g.add(brew);
  for (const sx of [-1, 1]) box(g, 0.3, 0.5, 0.3, 0x555a6a, Cd.x + sx * 0.9, f3 + 0.1, Cd.z);
  for (let r = 0; r < 3; r++) { box(g, 6, 0.2, 0.8, 0x7a4a24, -15.5, f3 + 1.2 + r * 1.3, iz0 + 0.4); for (let i = 0; i < 7; i++) box(g, 0.35, 0.6, 0.35, [0xff3a6a, 0x3fa7ff, 0x7fff7a, 0xffd23f, 0x9b6bff][(i + r) % 5], -18 + i * 0.8, f3 + 1.6 + r * 1.3, iz0 + 0.4, { shadow: false }); }
  box(g, 0.1, 3, 4, 0x1e2a5a, ix0 + 0.08, f3 + 3, -88, { shadow: false }); for (let i = 0; i < 8; i++) box(g, 0.12, 0.25, 0.25, 0xffe680, ix0 + 0.12, f3 + 1.8 + (i * 37 % 10) / 4, -89.7 + (i * 53 % 10) / 3, { shadow: false });
  // 🧸 чердак: лошадка-качалка, кубики, мячи, барабан
  box(g, 0.4, 1, 2, 0xc8762a, -3, f3 + 0.9, -100); box(g, 0.5, 0.7, 0.6, 0xc8762a, -3, f3 + 1.6, -99.2); const rk = box(g, 0.6, 0.15, 2.6, 0xd8261a, -3, f3 + 0.2, -100); rk.rotation.x = 0.08;
  for (let i = 0; i < 6; i++) box(g, 0.7, 0.7, 0.7, [0xff3b3b, 0xffd23f, 0x3fa7ff, 0x5fd84a][i % 4], 2 + (i % 3) * 0.8, f3 + 0.35 + Math.floor(i / 3) * 0.7, -103);
  for (const [x, z, c] of [[4, -96, 0xff5a8a], [-5, -90, 0x3fa7ff]]) { const b = new T.Mesh(new T.SphereGeometry(0.5, 10, 8), mat(c)); b.position.set(x, f3 + 0.5, z); g.add(b); }
  solid(g, 1.2, 1, 1.2, 0xd8261a, 5, f3, -87); box(g, 1.3, 0.1, 1.3, 0xffffff, 5, f3 + 1.02, -87);
  // 🔭 обсерватория: большой телескоп, звёздный потолок, глобус Луны
  solid(g, 1.4, 1.6, 1.4, 0x555a6a, 17, f3, -102); const tl = box(g, 0.8, 0.8, 5, 0x3a3f48, 17, f3 + 3, -100.5); tl.rotation.x = 0.6;
  for (let i = 0; i < 14; i++) box(g, 0.2, 0.05, 0.2, 0xffffff, 9.5 + (i * 37 % 13), f3 + 5.95, -106 + (i * 53 % 17), { shadow: false }).material = new T.MeshBasicMaterial({ color: 0xffffff });
  // балкон обсерватории (снаружи, с перилами)
  const Bl = ROOMS.balcony;
  slab(g, Bl.x0, Bl.x1, Bl.z0, Bl.z1, f3, STONE2);
  solid(g, 0.4, 1, Bl.z1 - Bl.z0, STONE, Bl.x1 - 0.2, f3, (Bl.z0 + Bl.z1) / 2);
  for (const z of [Bl.z0 + 0.2, Bl.z1 - 0.2]) solid(g, Bl.x1 - Bl.x0, 1, 0.4, STONE, (Bl.x0 + Bl.x1) / 2, f3, z);

  // ---------- снаружи: окна, башенки на углах, крыши, шпиль ----------
  for (const y of [2.5, 9, 15.5]) for (const x of [-20, -14, -8, 8, 14, 20]) { box(g, 1.6, 2.6, 0.12, GOLD, x, y + 0.8, z1 + 0.06, { shadow: false }); box(g, 1.2, 2.2, 0.14, 0x7fd4ff, x, y + 0.8, z1 + 0.08, { shadow: false }); }
  for (const y of [2.5, 9, 15.5]) for (const z of [-104, -98, -90, -84]) for (const sx of [-1, 1]) { if (sx > 0 && y > 14 && z > -97 && z < -92) continue; box(g, 0.12, 2.6, 1.6, GOLD, sx * (x1 + 0.06), y + 0.8, z, { shadow: false }); box(g, 0.14, 2.2, 1.2, 0x7fd4ff, sx * (x1 + 0.08), y + 0.8, z, { shadow: false }); }
  for (const sx of [-1, 1]) box(g, 0.35, 5.2, 1.15, GOLD, sx * 1.98, 2.6, z1 - 0.5);                     // золотая рамка входа
  box(g, 4.3, 0.4, 1.15, GOLD, 0, 5.2, z1 - 0.5); box(g, 1.2, 0.8, 0.2, RED, 0, 5.9, z1 + 0.12); box(g, 0.6, 0.4, 0.22, GOLD, 0, 5.95, z1 + 0.13);
  box(g, 5, 0.1, 3, RED, 0, 0.05, z1 + 1.5, { shadow: false });
  for (const [x, z] of [[-20.5, -104.5], [20.5, -104.5], [-20.5, -83.5], [20.5, -83.5]]) { solid(g, 4, 7, 4, STONE, x, H + 0.5, z, { cam: true }); spire(g, x, z, H + 7.5, 5, z > -94 ? ROOF_B : ROOF_R, 6, GOLD); }   // башенки на крыше
  for (let i = 0; i < 4; i++) box(g, 46 - i * 6, 1.3, 26 - i * 5, i % 2 ? ROOF_R : 0xc0302a, 0, H + 1.15 + i * 1.3, (z0 + z1) / 2, { studs: true });
  solid(g, 7, 10, 7, STONE, 0, H + 5, -94, { cam: true });
  for (const sz of [-1, 1]) box(g, 1.2, 2.4, 0.12, 0x2b2b38, 0, H + 10, -94 + sz * 3.56, { shadow: false });
  spire(g, 0, -94, H + 15, 8.4, ROOF_R, 7, GOLD, 1.8);
  label(0, H + 3, z1 + 1, '🏰 Дворец', '#ffe14d', 6, 1.5);
}
// стойка с доспехами
function armorStand(g, x, y, z) {
  box(g, 0.9, 0.2, 0.9, 0x6a3f1e, x, y + 0.1, z);
  box(g, 0.8, 1, 0.45, 0xb8bcc8, x, y + 1.6, z); box(g, 0.7, 0.7, 0.65, 0xc8ccd8, x, y + 2.5, z); box(g, 0.5, 0.1, 0.05, 0x2b2b38, x, y + 2.55, z + 0.34, { shadow: false });
  box(g, 0.18, 0.45, 0.18, RED, x, y + 3.05, z); for (const sx of [-0.22, 0.22]) box(g, 0.3, 0.9, 0.35, 0xa8acb8, x + sx, y + 0.65, z);
  addCollider({ x0: x - 0.45, x1: x + 0.45, y0: y, y1: y + 3, z0: z - 0.4, z1: z + 0.4 });
}

// ================= ЗАМОК (сектор base_castle) =================
export function buildCastle(g, save) {
  const R = seeded(2024);
  st = { g, t: 0, save, flags: [], cats: [], bridge: null, wet: false };
  // земля: всё вокруг рва, остров замка и дно рва (по колено в воде)
  const sg = (x0, x1, z0, z1, c = GRASS) => solid(g, x1 - x0, 1, z1 - z0, c, (x0 + x1) / 2, -1, (z0 + z1) / 2, { studs: true });
  sg(L.x0, L.x1, M.z1, L.z1); sg(L.x0, L.x1, L.z0, M.z0); sg(L.x0, M.x0, M.z0, M.z1); sg(M.x1, L.x1, M.z0, M.z1);
  sg(IN.x0, IN.x1, IN.z0, IN.z1, 0xd6cdb5);
  solid(g, M.x1 - M.x0, 1.1, M.z1 - M.z0, 0x7a9a7a, 0, -2, (M.z0 + M.z1) / 2, { studs: false });
  for (const [x0, x1, z0, z1] of [[M.x0, M.x1, IN.z1, M.z1], [M.x0, M.x1, M.z0, IN.z0], [M.x0, IN.x0, IN.z0, IN.z1], [IN.x1, M.x1, IN.z0, IN.z1]]) {
    const wm = water(g, 6, -0.3, 0x3fb0ff); wm.scale.set((x1 - x0) / 6, (z1 - z0) / 6, 1); wm.position.set((x0 + x1) / 2, -0.3, (z0 + z1) / 2);
    wm.material.map.repeat.set((x1 - x0) / 8, (z1 - z0) / 8); wm.userData.dynamic = true;
  }
  // края: живая изгородь (за порталами — тоже, чтобы не зайти в портал сзади)
  hedge(g, L.x0, 48.6, -10.5, -9); hedge(g, 48.6, 50.2, -10.5, -7.4);
  hedge(g, L.x0, L.x0 + 1.4, L.z0, -9); hedge(g, L.x1 - 1.4, L.x1, L.z0, -7.4); hedge(g, L.x0, L.x1, L.z0, L.z0 + 1.4);

  // дорога: от ворот базы на север, потом на запад и по Королевской аллее к мосту
  road(g, 52, 58, -27, -5); road(g, -3, 58, -27, -21); road(g, -3, 3, M.z1, -21, 0xd9c48a);
  for (const z of [-30, -36]) for (const sx of [-1, 1]) createLampPost(g, sx * 4.4, z, 0);
  createLampPost(g, 20, -19.5, 0); createLampPost(g, 40, -19.5, 0); createLampPost(g, 60, -14, 0);
  for (const z of [-27, -33, -39]) for (const sx of [-1, 1]) { box(g, 0.2, 4, 0.2, 0x6a3f1e, sx * 6, 2, z); box(g, 0.1, 2, 1.2, sx < 0 ? RED : ROOF_B, sx * 6, 3, z + 0.7, { shadow: false }); }
  sign(g, 60.5, -12, '🏰 Королевский замок ↑');
  sign(g, 8, -18.5, '🏰 Замок · 🎪 Ярмарка');
  // ярмарка у дороги: шатры с полосатыми крышами; продавцы и товар — castleplay.js
  for (const S of SHOPS) {
    const x = S.x, z = FAIR_Z;
    solid(g, 3.6, 1, 2, 0xa0703f, x, 0, z);
    for (const [dx, dz] of [[-1.7, -0.9], [1.7, -0.9], [-1.7, 0.9], [1.7, 0.9]]) box(g, 0.2, 3, 0.2, 0x6a3f1e, x + dx, 1.5, z + dz);
    for (let k = 0; k < 4; k++) box(g, 1, 0.3, 2.6, k % 2 ? 0xffffff : S.color, x - 1.5 + k, 3.15, z, { shadow: false });
    box(g, 3.2, 0.06, 1.4, 0xffd23f, x, 0.05, z + 1.9, { shadow: false });                      // коврик у прилавка — сюда встать
  }
  sign(g, 32, -29.6, '🐉 Пирог Огоньку — за замок ↗');
  sign(g, 50, -46, '🐉 К дракончику Огоньку ↑');
  // мост через ров (поднимается рычагом)
  const bg = group(g, 0, 0, BRIDGE.z0); bg.userData.dynamic = true;
  box(bg, 6, 0.4, 6, 0x9c6a3c, 0, -0.2, 3);
  for (let i = 0; i < 6; i++) box(bg, 6.1, 0.08, 0.5, 0x7a4a24, 0, 0.02, 0.5 + i, { shadow: false });
  for (const sx of [-1, 1]) box(bg, 0.3, 0.6, 6, 0x6a3f1e, sx * 2.9, 0.3, 3);
  const bcol = addCollider({ x0: BRIDGE.x0, x1: BRIDGE.x1, y0: -0.4, y1: 0, z0: BRIDGE.z0, z1: BRIDGE.z1 });
  st.bridge = { g: bg, col: bcol, a: 0, up: 0 };
  const lv = CASTLE.lever;
  box(g, 1, 0.8, 1, DARK, lv.x, 0.4, lv.z); const lh = group(g, lv.x, 0.8, lv.z); lh.userData.dynamic = true;
  box(lh, 0.15, 1.4, 0.15, 0x555a6a, 0, 0.7, 0); box(lh, 0.4, 0.4, 0.4, RED, 0, 1.45, 0); lh.rotation.x = 0.5;
  addCollider({ x0: lv.x - 0.5, x1: lv.x + 0.5, y0: 0, y1: 0.8, z0: lv.z - 0.5, z1: lv.z + 0.5 });
  st.lever = lh;
  label(lv.x, 3.4, lv.z, '🌉 Рычаг моста', '#ffffff', 4.4, 1.1);

  // ---------- стены ----------
  const gx = 3.5, P = CASTLE.postern;
  wall(g, W.x0, -gx, W.z1 - W.t, W.z1, 1); wall(g, gx, W.x1, W.z1 - W.t, W.z1, 1);   // южная (с воротами)
  wall(g, W.x0, W.x1, W.z0, W.z0 + W.t, -1, [P.x - P.w / 2, P.x + P.w / 2, 3.6]);     // северная (с калиткой)
  wall(g, W.x0, W.x0 + W.t, W.z0 + W.t, W.z1 - W.t, -1); wall(g, W.x1 - W.t, W.x1, W.z0 + W.t, W.z1 - W.t, 1);
  solid(g, gx * 2, W.h - 6.5, W.t, STONE2, 0, 6.5, W.z1 - W.t / 2, { cam: true });   // над воротами — стена дальше
  for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI; box(g, 1.1, 0.8, W.t + 0.1, i % 2 ? STONE : DARK, -Math.cos(a) * gx, 5.2 + Math.sin(a) * 1.2, W.z1 - W.t / 2); }
  const pc = group(g, 0, 5.4, W.z1 + 0.15);
  for (let i = 0; i < 6; i++) box(pc, 0.18, 1.2, 0.18, 0x444852, -2.5 + i, 0, 0, { shadow: false });
  box(pc, 6.4, 0.2, 0.2, 0x444852, 0, -0.5, 0, { shadow: false });
  road(g, -gx, gx, W.z1 - W.t, W.z1, 0xb8ae98);
  // калитка: мостик через северный ров
  solid(g, P.w + 0.6, 0.4, M.z1 - M.z0 - (IN.z1 - IN.z0) - 2, 0x9c6a3c, P.x, -0.4, (M.z0 + IN.z0) / 2, { studs: false });
  for (const sx of [-1, 1]) box(g, 0.2, 0.8, 6, 0x6a3f1e, P.x + sx * (P.w / 2 + 0.2), 0.4, (M.z0 + IN.z0) / 2);
  label(P.x, 5.4, W.z0 - 0.5, '🚪 Калитка', '#ffffff', 3.6, 0.9);
  for (const x of [-26, -14, 14, 26]) { box(g, 2.2, 5, 0.15, RED, x, 6.5, W.z1 + 0.1, { shadow: false }); box(g, 2.2, 0.5, 0.17, GOLD, x, 8.6, W.z1 + 0.11, { shadow: false }); box(g, 0.9, 0.9, 0.17, GOLD, x, 6.2, W.z1 + 0.12, { shadow: false }); }
  // лестницы на стену изнутри: вдоль южной стены, на запад и на восток
  const stepN = 16, rise = W.h / stepN;
  for (let i = 0; i < stepN; i++) for (const sx of [-1, 1]) solid(g, 1, rise * (i + 1), 3, i % 2 ? STONE : STONE2, sx * (12.5 + i), 0, W.z1 - W.t - 1.5, { studs: true });
  turret(g, W.x0 + 1.5, W.z1 - 1.5, 9, ROOF_R); turret(g, W.x1 - 1.5, W.z1 - 1.5, 9, ROOF_R);
  turret(g, W.x0 + 1.5, W.z0 + 1.5, 9, ROOF_B); turret(g, W.x1 - 1.5, W.z0 + 1.5, 9, ROOF_B);
  turret(g, W.x0 + 1.5, -80, 8, ROOF_B); turret(g, W.x1 - 1.5, -80, 8, ROOF_B);
  turret(g, -gx - 3, W.z1 - 1.5, 6, ROOF_R, 3); turret(g, gx + 3, W.z1 - 1.5, 6, ROOF_R, 3);
  label(0, 22.5, W.z1 + 1, '🏰 Королевский замок', '#ffe14d', 10, 2.4);

  // ---------- двор ----------
  road(g, -2.5, 2.5, PAL.z1, W.z1 - W.t, 0xb8ae98);
  const F = { x: 0, z: -68 };
  for (const [dx, dz, w, d] of [[0, -3.2, 7, 0.6], [0, 3.2, 7, 0.6], [-3.2, 0, 0.6, 5.8], [3.2, 0, 0.6, 5.8]]) solid(g, w, 0.7, d, STONE2, F.x + dx, 0, F.z + dz);
  const fw = water(g, 5.8, 0.55, 0x5fc8ff); fw.position.set(F.x, 0.55, F.z); fw.userData.dynamic = true;
  solid(g, 1, 2.4, 1, STONE, F.x, 0, F.z); box(g, 2.2, 0.3, 2.2, STONE2, F.x, 2.5, F.z); box(g, 0.6, 0.8, 0.6, 0x7fd4ff, F.x, 3, F.z);
  for (const [x, z] of [[-28, -60], [28, -60], [-10, -76], [10, -76], [-29, -86], [-6, -60]]) { box(g, 3, 0.3, 3, 0x4cc23a, x, 0.15, z, { studs: true }); for (let k = 0; k < 4; k++) box(g, 0.4, 0.4, 0.4, [0xff5a8a, 0xffd23f, 0xffffff, 0x9b6bff][k], x - 0.8 + (k % 2) * 1.6, 0.45, z - 0.8 + (k >> 1) * 1.6, { shadow: false }); }
  for (const sx of [-1, 1]) knight(g, sx * 4.5, PAL.z1 + 2.2);

  buildPalace(g);

  // ---------- Главная башня с винтовой лестницей ----------
  const th = TW.h, ph = 4.4;
  solid(g, 8, th - 0.6, 8, STONE, TW.x, 0, TW.z, { cam: true });
  for (let y = 3; y < th; y += 4) for (const [w, d, dx, dz] of [[8, 0.06, 0, -4.02], [8, 0.06, 0, 4.02], [0.06, 8, -4.02, 0], [0.06, 8, 4.02, 0]]) box(g, w, 0.4, d, STONE2, TW.x + dx, y, TW.z + dz, { shadow: false });
  for (let i = 0; i < 4; i++) box(g, 1, 1.8, 0.12, 0x2b2b38, TW.x, 6 + i * 6.5, TW.z + 4.02, { shadow: false });
  solid(g, ph * 2, 0.6, ph * 2, STONE2, TW.x, th - 0.6, TW.z);
  const SN = 64, sr = 6.6;
  for (let i = 0; i < SN; i++) {
    const a = 0.6 - (SN - 1 - i) * 0.3, y = 0.5 * (i + 1), x = TW.x + Math.cos(a) * sr, z = TW.z + Math.sin(a) * sr;
    solid(g, 2, 0.35, 2, i % 2 ? 0xa0703f : 0x8f6234, x, y - 0.35, z, { studs: false });
    if (i % 3 === 0) box(g, 0.25, y - 0.35, 0.25, 0x6a3f1e, x + Math.cos(a) * 0.8, (y - 0.35) / 2, z + Math.sin(a) * 0.8);
  }
  solid(g, ph * 2, 0.9, 0.4, STONE, TW.x, th, TW.z - ph + 0.2); solid(g, ph * 2, 0.9, 0.4, STONE, TW.x, th, TW.z + ph - 0.2);
  solid(g, 0.4, 0.9, ph * 2, STONE, TW.x - ph + 0.2, th, TW.z);
  for (const [dx, dz] of [[-ph + 0.4, -ph + 0.4], [-ph + 0.4, ph - 0.4], [0, -ph + 0.4], [0, ph - 0.4], [-ph + 0.4, 0]]) box(g, 0.8, 0.8, 0.8, STONE2, TW.x + dx, th + 1.3, TW.z + dz);
  flag(g, TW.x - 2, th + 0.9, TW.z - 2, GOLD, 1.8);
  box(g, 0.2, 0.8, 0.2, 0x2b2b33, TW.x - 2.6, th + 0.4, TW.z + 2.6); const tel = box(g, 0.25, 0.25, 1.1, 0x3a3f48, TW.x - 2.6, th + 0.9, TW.z + 2.6); tel.rotation.y = 2.4; tel.rotation.x = -0.3;
  label(TW.x, th + 5, TW.z, '🏯 Главная башня', '#ffffff', 6.4, 1.5);
  const pts = SLIDE.getSpacedPoints(90);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], md = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const seg = new T.Mesh(new T.BoxGeometry(2, 0.2, len + 0.05), mat(i % 2 ? 0xffb020 : 0xff8a1a)); seg.position.copy(md).y -= 0.15; seg.lookAt(b.x, b.y - 0.15, b.z); seg.castShadow = true; g.add(seg);
    for (const sx of [-1, 1]) { const side = new T.Mesh(new T.BoxGeometry(0.15, 0.5, len + 0.05), mat(0xff5a3d)); side.position.copy(md); side.lookAt(b); side.translateX(sx * 1); g.add(side); }
    if (i % 12 === 6 && md.y > 2) box(g, 0.3, md.y, 0.3, 0x8a5a2b, md.x, md.y / 2, md.z);
  }
  box(g, 2.4, 0.12, 2.4, 0xffb020, 25.6, th + 0.06, -75, { shadow: false });
  label(25.6, th + 2.8, -75, '🛝 Горка в ров', '#ffe14d', 4.8, 1.1);

  for (const c of CATS) catapult(g, c);

  // ---------- за замком: логово Золотого дракона ----------
  const D = CASTLE.dragon;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 11 + (i % 3); solid(g, 2.4 + (i % 2), 1.6 + (i % 3) * 0.8, 2.4, 0x9a9aa6, D.x + Math.cos(a) * r, 0, D.z + Math.sin(a) * r, { cam: true }); }
  for (const [dx, dz, s] of [[4, 3, 1.2], [-4, 3.5, 1], [3, -4, 0.9], [-3.5, -3.5, 1.1]]) { box(g, s * 1.6, s * 0.5, s * 1.6, GOLD, D.x + dx, s * 0.25, D.z + dz); box(g, s, s * 0.4, s, 0xffe680, D.x + dx, s * 0.65, D.z + dz); }
  label(D.x, 9, D.z, '🐉 Логово Золотого дракона', '#ffd23f', 8, 1.8);
  sign(g, -50, -125, '🐉 Дракон спит — тихонько!');

  buildPlay(g, save);                                 // король, ключи, тайник, турнир, тир, привидение, дракончик…
  buildFolk(g, save);                                 // жители замка и дела в комнатах
  buildSecrets(g, save);                              // 🗝️ тайные комнаты
  buildMaze(g, save);                                 // 🌿 лабиринт
  buildDungeon(g, save);                              // ⛏️ подземелье

  // деревья и цветы по краям (не на дороге, не у построек)
  const busy = (x, z) => (x > M.x0 - 3 && x < M.x1 + 3 && z > M.z0 - 3 && z < M.z1 + 3) || (z > -38 && z < -16) || (x > 48 && z > -30) || Math.hypot(x - D.x, z - D.z) < 16 || CATS.some(c => Math.hypot(x - c.x, z - c.z) < 6 || Math.hypot(x - c.to.x, z - c.to.z) < 5) || (z > -14) || [...PLAY_BUSY, MAZE_RECT].some(([a0, a1, b0, b1]) => x > a0 && x < a1 && z > b0 && z < b1);
  for (let i = 0, n = 0; i < 500 && n < 40; i++) {
    const x = L.x0 + 4 + R() * (L.x1 - L.x0 - 8), z = L.z0 + 4 + R() * (L.z1 - L.z0 - 8);
    if (busy(x, z)) continue;
    tree(g, x, z, 0.9 + R() * 0.5, 0, ['oak', 'pine', 'apple'][Math.floor(R() * 3)]); n++;
  }
  for (let i = 0; i < 80; i++) {
    const x = L.x0 + 3 + R() * (L.x1 - L.x0 - 6), z = L.z0 + 3 + R() * (L.z1 - L.z0 - 6);
    if (busy(x, z)) continue;
    box(g, 0.08, 0.4, 0.08, 0x3fae3a, x, 0.2, z, { shadow: false, studs: false }); box(g, 0.3, 0.2, 0.3, [0xff5a8a, 0xffd23f, 0xffffff, 0x9b6bff][i % 4], x, 0.45, z, { shadow: false, studs: false });
  }
  [['bunny', 50, -140], ['squirrel', 10, -168], ['hedgehog', 54, -90]].forEach(([k, x, z]) => addCritter(k, x, z, { x, z, r: 8 }));
  for (const [x, z] of [[-20, -28], [30, -26], [50, -60], [20, -160]]) addButterfly(x, z);
}

// рыцарь-статуя: доспехи, щит, копьё
function knight(g, x, z) {
  solid(g, 1.6, 0.6, 1.6, STONE2, x, 0, z);
  box(g, 0.9, 1.1, 0.5, 0xb8bcc8, x, 1.75, z); box(g, 0.8, 0.8, 0.7, 0xc8ccd8, x, 2.7, z); box(g, 0.6, 0.12, 0.05, 0x2b2b38, x, 2.75, z + 0.36, { shadow: false });
  box(g, 0.2, 0.5, 0.2, RED, x, 3.3, z); for (const sx of [-0.25, 0.25]) box(g, 0.35, 0.9, 0.4, 0xa8acb8, x + sx, 0.95, z);
  box(g, 0.1, 1, 0.8, RED, x + 0.55, 1.8, z + 0.1); box(g, 0.12, 0.3, 0.3, GOLD, x + 0.6, 1.9, z + 0.1);
  box(g, 0.12, 3.6, 0.12, 0x6a3f1e, x - 0.6, 2.2, z + 0.2); box(g, 0.25, 0.5, 0.25, 0xd8dce8, x - 0.6, 4.2, z + 0.2);
}

// ================= кнопки и действия =================
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
export function castleItems(hero, save) {
  if (!st) return [];
  const out = [...playItems(hero, save), ...folkItems(hero, save), ...secretsItems(hero, save), ...mazeItems(hero), ...dungeonItems(hero, save)];
  if (hero.climb) return out;
  const p = hero.pos;
  for (const c of st.cats) if (near(p, c.x, c.z, 3) && p.y < 1.5) out.push({ id: 'g_castle_cat_' + c.id, icon: '🎯' });
  if (near(p, CASTLE.lever.x, CASTLE.lever.z, 2.4) && p.y < 1.5) out.push({ id: 'g_castle_bridge', icon: '🌉' });
  if (p.y > TW.h - 1 && p.y < TW.h + 4 && near(p, TW.x, TW.z, 7)) out.push({ id: 'g_castle_slide', icon: '🛝' });
  return out;
}

// ctx: { toast, SFX, carrying, persist, coins(n), crown(first), talk(title, line, opts), egg(r, v), knight() }
export function castleUse(act, hero, save, ctx) {
  if (!st) return;
  const { toast, SFX } = ctx, cs = castleSave(save);
  if (act.startsWith('cat_')) {
    const c = st.cats.find(k => k.id === act.slice(4)); if (!c || hero.climb) return;
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом в катапульту нельзя<small>сначала отнеси яйцо домой</small>'); return; }
    const a = new T.Vector3(c.x, 2.4, c.z), b = new T.Vector3(c.to.x, 1.7, c.to.z), H = 22;
    hero.climb = { t: 0, dur: 2.4, face: Math.atan2(b.x - a.x, b.z - a.z), ride: k => new T.Vector3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * H, a.z + (b.z - a.z) * k), exit: new T.Vector3(0, -2, 0) };
    c.kick = 1; SFX.boing(); puff('💨', a.clone(), { size: 1.4 });
    toast(c.id === 'in' ? '🎯 Бум! Летим в замок!' : '🎯 Бум! Летим на луг!');
    cs.flights = (cs.flights || 0) + 1; ctx.persist();
    return;
  }
  if (act === 'bridge') {
    if (st.bridge.up > 0) { st.bridge.up = 0.01; toast('🌉 Мост опускается'); }
    else { st.bridge.up = 8; toast('🌉 Мост поднят!<small>через 8 секунд опустится сам</small>'); }
    SFX.swish(); st.lever.rotation.x = st.bridge.up > 0 ? -0.5 : 0.5;
    return;
  }
  if (act === 'slide') {
    if (hero.climb) return;
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом на горку нельзя'); return; }
    hero.climb = { t: 0, dur: 4.2, sitPose: true, coast: true, ride: k => SLIDE.getPointAt(k).add(new T.Vector3(0, 0.15, 0)), exit: new T.Vector3(0, -1, -3) };
    SFX.whoosh(); toast('🛝 Ух-х-х! Прямо в ров!');
    cs.slides = (cs.slides || 0) + 1; ctx.persist();
    return;
  }
  if (act.startsWith('sec_')) return secretsUse(act.slice(4), hero, save, ctx);
  if (act.startsWith('maze_')) return mazeUse(act.slice(5), hero, save, ctx);
  if (act.startsWith('dun_')) return dungeonUse(act.slice(4), hero, save, ctx);
  if (act === 'do_drum') secretsDrum(save, ctx);
  if (act.startsWith('folk_') || act.startsWith('do_')) return folkUse(act, hero, save, { ...ctx, hint: () => { const sh = secretHint(save); return sh && Math.random() < 0.5 ? sh : hintText(save); } });
  playUse(act, hero, save, ctx);
}

// ================= раз в кадр (пока сектор активен) =================
export function updateCastle(dt, hero, save) {
  const ev = { sfx: [] };
  if (!st) return ev;
  st.t += dt;
  const p = hero.pos, cs = castleSave(save);
  for (let i = 0; i < st.flags.length; i++) st.flags[i].rotation.y = Math.sin(st.t * 2.2 + i * 1.7) * 0.35;
  for (const c of st.cats) { if (c.kick > 0) c.kick = Math.max(0, c.kick - dt * 0.6); c.arm.rotation.x = 0.35 - 1.6 * (c.kick > 0.85 ? (1 - c.kick) / 0.15 : c.kick / 0.85); }
  const br = st.bridge;
  if (br.up > 0) { br.up -= dt; if (br.up <= 0) { br.up = 0; st.lever.rotation.x = 0.5; ev.sfx.push('swish'); } }
  const want = br.up > 0 ? -1.3 : 0; br.a += (want - br.a) * Math.min(1, dt * 2.5); br.g.rotation.x = br.a; br.col.off = br.a < -0.15;
  const wet = p.y < -0.45 && Math.abs(p.x) < M.x1 && p.z > M.z0 && p.z < M.z1 && !(p.x > IN.x0 && p.x < IN.x1 && p.z > IN.z0 && p.z < IN.z1);
  if (wet && !st.wet) { ev.sfx.push('splash'); puff('💦', p.clone().setY(0.4), { size: 1.6 }); if (!cs.splash) { cs.splash = true; ev.save = true; ev.say = '💦 Плюх! В рву по колено — не страшно<small>выходи на берег — шагни на край</small>'; } }
  st.wet = wet;
  const inYard = p.x > YARD.x0 && p.x < YARD.x1 && p.z > YARD.z0 && p.z < YARD.z1;
  if (inYard && !cs.visited) { cs.visited = true; ev.save = true; ev.welcome = true; }
  if (inYard && !cs.giftCrowns) { cs.giftCrowns = true; addCrowns(save, 30); ev.save = true; (ev.says = ev.says || []).push('👑 Подарок от короля: 30 королевских корон!<small>трать на ярмарке у дороги к замку: одежда, зверюшки, яйца</small>'); }
  updatePlay(dt, hero, save, ev);
  updateFolk(dt, hero, save, ev);
  updateSecrets(dt, hero, save, ev);
  updateMaze(dt, hero, save, ev);
  updateDungeon(dt, hero, save, ev);
  if (inYard && cs.visited && !cs.newsSecrets) { cs.newsSecrets = true; ev.save = true; ev.news = true; }   // новость: тайные комнаты и лабиринт
  return ev;
}
// вне замка (сектор спит): довести до конца то, что идёт само (пирог на голове, полёт)
export function castleIdle(hero) { playIdle(hero); mazeIdle(hero); dungeonIdle(); }
