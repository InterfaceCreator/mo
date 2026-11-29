// Подземелье старого короля ⛏️ — большое, под всем замком (пол на y = −10, 12×12 залов-клеток по 7 м).
// Вход — люк-погреб на кухне дворца. Внизу темно: светло только вокруг героя (фонарь) и у факелов на стенах.
// Карта (вместо кнопки 🗺️, нажми — крупно) рисуется сама, где прошёл; рычаги 🔧 и сокровищница 👑 на ней видны сразу (гном дал карту).
//   🔧 3 рычага: в Грибной пещере (на уступе — допрыгни с гриба-батута), на острове Подземного озера (по камням),
//      в Зале падающих подушек (подушки падают с потолка — красный круг: сейчас упадёт!);
//   все 3 — поднимается решётка Сокровищницы старого короля: там спит дракончик Соня 🐉💤 (первый раз — Соня твой);
//   💰 сундучки в тупиках (каждый день снова), 💦 брызгалки в коридорах (мокро, но не больно), 🦇 летучие мыши,
//   ⛏️ гном Бородач у входа: расскажет, что к чему.
import { T, group, box, mat } from './engine.js';
import { solid, addCollider, onLevelReset } from './world.js';
import { makeLabel, puff, confetti, sprite, emojiTex } from './fx.js';
import { buildHero, animateHero } from './hero.js';
import { buildDino } from './animals.js';
import { UNDER } from './daynight.js';
import { gear } from './royalgear.js';
import { castleSave, today, V3, near, seeded, addCrowns, addCrownsDaily } from './castlecore.js';

export const DN = { x0: -42, z0: -64, n: 12, c: 7, y: -10, h: 6 };
const N = DN.n, C = DN.c, DY = DN.y, H = DN.h;
const cx = i => DN.x0 + C / 2 + C * i, cz = j => DN.z0 - C / 2 - C * j;
const X1 = DN.x0 + N * C, Z1 = DN.z0 - N * C;                       // восточный и северный края
export const inDungeon = p => p.x > DN.x0 && p.x < X1 && p.z < DN.z0 && p.z > Z1 && p.y > DY - 4 && p.y < DY + H + 1;
const cellOf = p => [Math.max(0, Math.min(N - 1, Math.floor((p.x - DN.x0) / C))), Math.max(0, Math.min(N - 1, Math.floor((DN.z0 - p.z) / C)))];
const HATCH = { x: -18.5, z: -97.5 };                               // люк в кухне дворца
const STONE_D = 0x6a6470, FLOOR_D = 0x4e4a56, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// залы (клетки включительно)
const RM = {
  hall: { i0: 5, i1: 6, j0: 0, j1: 1, name: '🪜 Вход в подземелье' },
  vault: { i0: 5, i1: 6, j0: 10, j1: 11, name: '👑 Сокровищница старого короля' },
  mush: { i0: 0, i1: 1, j0: 5, j1: 6, name: '🍄 Грибная пещера', lever: true },
  lake: { i0: 10, i1: 11, j0: 5, j1: 6, name: '🌊 Подземное озеро', lever: true },
  pillow: { i0: 0, i1: 1, j0: 10, j1: 11, name: '🪶 Зал падающих подушек', lever: true },
  forge: { i0: 10, i1: 11, j0: 10, j1: 11, name: '⚒️ Мастерская гномов' },
};
const LEVERS = ['mush', 'lake', 'pillow'];
const inRm = (R, i, j) => i >= R.i0 && i <= R.i1 && j >= R.j0 && j <= R.j1;
const roomOfCell = (i, j) => Object.keys(RM).find(k => inRm(RM[k], i, j));
const mid = R => [(cx(R.i0) + cx(R.i1)) / 2, (cz(R.j0) + cz(R.j1)) / 2];
const dv = save => { const cs = castleSave(save); return cs.dun || (cs.dun = { seen: '', levers: {}, prize: false, day: '', took: [], vday: '' }); };
const GNOME_SAY = ['Тут раньше жил старый король. Он так любил золото, что спрятал его под землёй!', 'Брызгалки брызгаются по очереди: подожди, пока перестанут — и беги!',
  'Летучие мыши не кусаются, они просто пищат «пи-пи». Как мышки, только с крылышками!', 'Я подметаю тут коридоры уже двести лет. Пыльно!', 'Дракончик Соня спит в сокровищнице. Храпит так, что у меня борода шевелится!'];

let dg = null;
onLevelReset(() => { dg = null; UNDER.k = 0; mapEl(false); });

// ---------- план: лабиринт с петлями, залы — без стен внутри, сокровищница — только через решётку ----------
function plan() {
  const R = seeded(4242), V = [], Hz = [], seen = [];
  for (let i = 0; i <= N; i++) { V.push([]); for (let j = 0; j < N; j++) V[i].push(true); }
  for (let i = 0; i < N; i++) { Hz.push([]); seen.push([]); for (let j = 0; j <= N; j++) Hz[i].push(true); for (let j = 0; j < N; j++) seen[i].push(inRm(RM.vault, i, j)); }
  const st = [[5, 0]]; seen[5][0] = true;
  while (st.length) {
    const [i, j] = st[st.length - 1];
    const nb = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N && !seen[a][b]);
    if (!nb.length) { st.pop(); continue; }
    const [a, b] = nb[Math.floor(R() * nb.length)];
    if (a !== i) V[Math.max(a, i)][j] = false; else Hz[i][Math.max(b, j)] = false;
    seen[a][b] = true; st.push([a, b]);
  }
  const vaultEdge = (i, j, a, b) => inRm(RM.vault, i, j) !== inRm(RM.vault, a, b);
  for (let i = 1; i < N; i++) for (let j = 0; j < N; j++) if (V[i][j] && !vaultEdge(i - 1, j, i, j) && R() < 0.14) V[i][j] = false;   // петли — так легче, чем в чистом лабиринте
  for (let i = 0; i < N; i++) for (let j = 1; j < N; j++) if (Hz[i][j] && !vaultEdge(i, j - 1, i, j) && R() < 0.14) Hz[i][j] = false;
  for (const R0 of Object.values(RM)) { for (let i = R0.i0 + 1; i <= R0.i1; i++) for (let j = R0.j0; j <= R0.j1; j++) V[i][j] = false; for (let i = R0.i0; i <= R0.i1; i++) for (let j = R0.j0 + 1; j <= R0.j1; j++) Hz[i][j] = false; }
  Hz[5][RM.vault.j0] = false;                                                        // проём под решётку сокровищницы
  return { V, Hz, R };
}
const open = (W, i, j, a, b) => a < 0 || a >= N || b < 0 || b >= N ? false : a !== i ? !W.V[Math.max(a, i)][j] : !W.Hz[i][Math.max(b, j)];

const glow = c => new T.MeshBasicMaterial({ color: c, fog: false });
function plaque(g, x, y, z, face, text, w = 4, color = '#ffe14d') { const p = makeLabel(w, w / 4, { face }); p.position.set(x, y, z); g.add(p); p.userData.set(text, { color }); return p; }
function chestM(g, x, z, big = 1) {
  const c = group(g, x, DY, z); c.userData.dynamic = true; c.scale.setScalar(big);
  box(c, 1.6, 0.9, 1.1, 0x8a5222, 0, 0.45, 0); box(c, 1.7, 0.12, 1.2, 0xffd23f, 0, 0.75, 0);
  const lid = group(c, 0, 0.9, -0.55); box(lid, 1.6, 0.35, 1.1, 0xa0622a, 0, 0.18, 0.55); box(lid, 0.3, 0.3, 0.1, 0xffd23f, 0, 0.05, 1.12);
  addCollider({ x0: x - 0.8 * big, x1: x + 0.8 * big, y0: DY, y1: DY + 1 * big, z0: z - 0.55 * big, z1: z + 0.55 * big });
  return { g: c, lid };
}
function lever(g, x, y, z) {
  box(g, 0.9, 0.7, 0.9, 0x555a6a, x, y + 0.35, z); const h = group(g, x, y + 0.7, z); h.userData.dynamic = true;
  box(h, 0.15, 1.3, 0.15, 0x8a8f9a, 0, 0.65, 0); box(h, 0.4, 0.4, 0.4, 0xd8261a, 0, 1.35, 0); h.rotation.x = 0.6;
  addCollider({ x0: x - 0.45, x1: x + 0.45, y0: y, y1: y + 0.7, z0: z - 0.45, z1: z + 0.45 });
  const l = box(g, 0.5, 0.5, 0.5, 0xffe14d, x, y + 2.6, z, { shadow: false }); l.material = glow(0xffe14d); l.userData.dynamic = true;   // огонёк над рычагом — видно издалека
  return { h, l, x, y, z };
}

// ================= постройка =================
export function buildDungeon(g, save) {
  const W = plan(), d = dv(save), R = W.R;
  dg = { g, W, t: 0, sprays: [], bats: [], chests: [], pillows: [], pillowT: 1, levers: {}, seen: d.seen.length === N * N ? d.seen.split('') : Array(N * N).fill('0'), mapT: 0, wetT: 0, inside: false, door: null };
  // --- люк в кухне ---
  box(g, 2.1, 0.06, 2.1, 0x5a3a1e, HATCH.x, 0.03, HATCH.z, { shadow: false }); box(g, 1.8, 0.07, 1.8, 0x8a5a2b, HATCH.x, 0.04, HATCH.z, { shadow: false });
  for (const dz of [-0.45, 0.45]) box(g, 1.8, 0.08, 0.12, 0x5a3a1e, HATCH.x, 0.05, HATCH.z + dz, { shadow: false });
  box(g, 0.4, 0.1, 0.12, 0xb8bcc8, HATCH.x, 0.09, HATCH.z + 0.75, { shadow: false });
  plaque(g, -22.93, 2.9, HATCH.z, Math.PI / 2, '🕳️ Погреб — в подземелье', 3.6);
  // --- пол (с ямой под озеро), потолок ---
  const [lx, lz] = mid(RM.lake), pit = [lx - 5, lx + 5, lz - 5, lz + 5];
  const fl = (x0, x1, z0, z1) => { if (x1 - x0 > 0.1 && z1 - z0 > 0.1) solid(g, x1 - x0, 1, z1 - z0, FLOOR_D, (x0 + x1) / 2, DY - 1, (z0 + z1) / 2, { cam: true }); };
  fl(DN.x0 - 1, X1 + 1, Z1 - 1, pit[2]); fl(DN.x0 - 1, X1 + 1, pit[3], DN.z0 + 1); fl(DN.x0 - 1, pit[0], pit[2], pit[3]); fl(pit[1], X1 + 1, pit[2], pit[3]);
  solid(g, X1 - DN.x0 + 2, 1, DN.z0 - Z1 + 2, 0x3a3640, (DN.x0 + X1) / 2, DY + H, (DN.z0 + Z1) / 2, { cam: true, studs: false });
  // --- стены ---
  const run = (cells, mk) => { let a = -1; for (let k = 0; k <= cells.length; k++) { if (k < cells.length && cells[k]) { if (a < 0) a = k; } else if (a >= 0) { mk(a, k); a = -1; } } };
  for (let i = 0; i <= N; i++) run(W.V[i], (a, b) => { const za = DN.z0 - C * a, zb = DN.z0 - C * b; solid(g, 1, H, za - zb + 1, STONE_D, DN.x0 + C * i, DY, (za + zb) / 2, { cam: true }); });
  for (let j = 0; j <= N; j++) run(W.Hz.map(c => c[j]), (a, b) => { const xa = DN.x0 + C * a, xb = DN.x0 + C * b; solid(g, xb - xa + 1, H, 1, STONE_D, (xa + xb) / 2, DY, DN.z0 - C * j, { cam: true }); });
  // --- факелы на стенах (видны издалека в темноте) ---
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if ((i * 7 + j * 3) % 4) continue;
    const side = [['s', W.Hz[i][j]], ['n', W.Hz[i][j + 1]], ['w', W.V[i][j]], ['e', W.V[i + 1][j]]].find(s => s[1]); if (!side) continue;
    const o = { s: [0, C / 2 - 0.6], n: [0, -C / 2 + 0.6], w: [-C / 2 + 0.6, 0], e: [C / 2 - 0.6, 0] }[side[0]], x = cx(i) + o[0], z = cz(j) + o[1];
    box(g, 0.2, 0.8, 0.2, 0x5a3a1e, x, DY + 2.8, z); const f = box(g, 0.35, 0.45, 0.35, 0xffa030, x, DY + 3.4, z, { shadow: false }); f.material = glow(0xffa030);
  }
  // --- залы ---
  buildHall(g, d); buildVault(g, d, W); buildMush(g, d); buildLake(g, d); buildPillowHall(g, d); buildForge(g);
  for (const [k, R0] of Object.entries(RM)) { const [x, z] = mid(R0); plaque(g, x, DY + 4.8, cz(R0.j1) - C / 2 + 0.57, 0, R0.name, 5.6); }
  // --- тупики: сундучки; коридоры: брызгалки и летучие мыши ---
  const cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!roomOfCell(i, j)) cells.push([i, j, [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => open(W, i, j, a, b)).length]);
  const dead = cells.filter(c => c[2] === 1), mids = cells.filter(c => c[2] === 2 && Math.abs(c[0] - 5.5) + c[1] > 3);
  const shuffle = a => a.map(v => [R(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
  const B = d.day === today() ? d.took : (d.took = []);
  shuffle(dead).slice(0, 8).forEach(([i, j], k) => { const c = chestM(g, cx(i), cz(j)); const got = B.includes(k); if (got) c.lid.rotation.x = -1.2; dg.chests.push({ k, i, j, ...c, got }); });
  shuffle(mids).slice(0, 7).forEach(([i, j], k) => {
    const open4 = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].map(([a, b]) => open(W, i, j, a, b)), along = open4[0] || open4[1] ? 'x' : 'z';   // трубы — на стенах вдоль прохода
    const sx = along === 'x' ? 0 : C / 2 - 0.55, sz = along === 'x' ? C / 2 - 0.55 : 0;
    for (const s of [-1, 1]) { const px = cx(i) + s * sx, pz = cz(j) + s * sz; if (along === 'x' ? !W.Hz[i][s < 0 ? j + 1 : j] : !W.V[s < 0 ? i : i + 1][j]) continue; box(g, 0.5, 0.5, 0.5, 0x6a8a9a, px, DY + 1.6, pz); box(g, 0.3, 0.3, 0.3, 0x3fa7ff, px - s * (along === 'z' ? 0.35 : 0), DY + 1.6, pz - s * (along === 'x' ? 0.35 : 0)); }
    dg.sprays.push({ i, j, x: cx(i), z: cz(j), ph: k * 1.1, along, on: false });
  });
  shuffle(cells).slice(0, 7).forEach(([i, j], k) => { const s = sprite(emojiTex('🦇'), 0.9); s.material.fog = false; g.add(s); dg.bats.push({ s, x: cx(i), z: cz(j), a: k, sp: 1.5 + k * 0.2 }); });
}
function buildHall(g, d) {
  const [x, z] = mid(RM.hall);
  for (let k = 0; k < 8; k++) box(g, 0.3, 0.18, 1.6, 0x8a5a2b, x - 4.5, DY + 0.5 + k * 0.6, z + 3.5 - k * 0.05);   // лестница наверх (перекладины)
  for (const s of [-1, 1]) box(g, 0.15, 5.4, 0.15, 0x6a3f1e, x - 4.5, DY + 2.7, z + 3.5 + s * 0.8);
  plaque(g, x - 4.5, DY + 5.4, z + 3.5, Math.PI / 2, '🪜 Наверх, на кухню', 3.2, '#ffffff');
  const gn = group(g, x + 3, DY, z - 1); gn.userData.dynamic = true; gn.rotation.y = -Math.PI / 2 - 0.4;
  const m = buildHero(gn, { skin: 0xf6c9a6, shirt: 0x2e8b3a, pants: 0x6a4a2a, shoes: 0x3a2a1a, sole: 0x1a1a1a, hair: 0xd8d8d8, hairHi: 0xf0f0f0, style: 'crop', beard: 0xf4f4f4, apron: 0x8a5a2b, cheeks: true });
  m.root.scale.setScalar(0.72); if (m.head) for (let k = 0; k < 4; k++) box(m.head, 0.8 - k * 0.18, 0.3, 0.8 - k * 0.18, 0xd8261a, 0, 0.5 + k * 0.28, 0);
  const lb = makeLabel(3, 0.75); lb.position.y = 2.9; gn.add(lb); lb.userData.set('⛏️ Гном Бородач', { color: '#ffe0c0' });
  addCollider({ x0: x + 2.6, x1: x + 3.4, y0: DY, y1: DY + 2, z0: z - 1.4, z1: z - 0.6 });
  dg.gnome = { g: gn, m, x: x + 3, z: z - 1 };
  const lt = box(g, 0.5, 1.2, 0.5, 0xffe680, x + 4.2, DY + 0.6, z - 1.8); lt.material = glow(0xffe680);   // фонарь гнома
}
function buildVault(g, d) {
  const [x, z] = mid(RM.vault), gz = DN.z0 - C * RM.vault.j0, gx = cx(5);
  // решётка: поднимается, когда все 3 рычага опущены
  const gate = group(g, gx, DY, gz); gate.userData.dynamic = true;
  for (let k = 0; k < 9; k++) box(gate, 0.18, H, 0.18, 0x555a6a, -3 + k * 0.75, H / 2, 0); for (const y of [1.5, 3.5, 5.3]) box(gate, 6.4, 0.18, 0.18, 0x555a6a, 0, y, 0);
  const col = addCollider({ x0: gx - 3.5, x1: gx + 3.5, y0: DY, y1: DY + H, z0: gz - 0.3, z1: gz + 0.3, cam: false });
  dg.door = { g: gate, col, k: LEVERS.every(k => d.levers[k]) ? 1 : 0 }; if (dg.door.k) { gate.position.y = DY + H - 0.4; col.off = true; }
  dg.gateLbl = plaque(g, gx, DY + 4.6, gz + 0.65, Math.PI, '', 4.6, '#ffffff');
  // золото, корона старого короля, дракончик Соня
  for (const [dx, dz, s] of [[-5, -4, 1.6], [5, -4.5, 1.4], [-5.5, 3, 1.1], [5, 3, 1.2], [-2.5, -5.5, 0.9], [2.5, -5.5, 1]]) { box(g, s * 1.8, s * 0.6, s * 1.8, 0xffd23f, x + dx, DY + s * 0.3, z + dz); box(g, s * 1.1, s * 0.5, s * 1.1, 0xffe680, x + dx, DY + s * 0.85, z + dz); }
  for (const [dx, dz, c] of [[-3, 0, 0xff3a6a], [3, 0, 0x3fa7ff], [0, 3.5, 0x5fd84a]]) { box(g, 0.5, 0.5, 0.5, c, x + dx, DY + 0.25, z + dz, { shadow: false }).material = glow(c); }
  box(g, 1.2, 1.4, 1.2, 0xe0d8c4, x - 3.5, DY + 0.7, z - 1.2); const cr = group(g, x - 3.5, DY + 1.5, z - 1.2); cr.userData.dynamic = true; dg.crown = cr;
  box(cr, 0.9, 0.3, 0.9, 0xffd23f); for (const [ax, az] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) box(cr, 0.16, 0.35, 0.16, 0xffd23f, ax, 0.3, az); box(cr, 0.2, 0.2, 0.06, 0xff3a6a, 0, 0.05, 0.46, { shadow: false });
  const dr = group(g, x + 2.5, DY, z - 1.5); dr.userData.dynamic = true; dr.rotation.y = -0.6;
  const dm = buildDino(dr, { body: 0x9b6bff, belly: 0xf0e0ff, spikes: 0xffd23f, wings: 0x7a4ad8 }); dm.root.scale.setScalar(1.6); dg.dragon = { g: dr, m: dm, x: x + 2.5, z: z - 1.5 };
  addCollider({ x0: x + 1, x1: x + 4, y0: DY, y1: DY + 2.4, z0: z - 3, z1: z });
  dg.vaultChest = chestM(g, x, z - 4.6, 1.4); if (d.prize && d.vday === today()) dg.vaultChest.lid.rotation.x = -1.2;
  for (let k = 0; k < 6; k++) { const c = box(g, 0.6, 0.6, 0.6, 0xffe14d, x - 6 + k * 2.4, DY + H - 0.4, z + (k % 2 ? 2 : -2), { shadow: false }); c.material = glow(0xfff0b0); }   // люстры
}
function buildMush(g, d) {
  const [x, z] = mid(RM.mush);
  solid(g, 4, 3, 4, 0x5a5560, x - 4.5, DY, z - 4.5, { cam: true });                  // уступ с рычагом
  dg.levers.mush = lever(g, x - 4.8, DY + 3, z - 4.8);
  const cap = (px, pz, r, c, bounce) => {                                            // гриб: ножка и шляпка (большой — батут)
    box(g, r * 0.5, bounce ? 1 : r * 0.8, r * 0.5, 0xf4ecd8, px, DY + (bounce ? 0.5 : r * 0.4), pz);
    const top = bounce ? DY + 1.2 : DY + r * 0.8 + r * 0.2, m = box(g, r * 2, r * 0.45, r * 2, c, px, top - r * 0.22, pz, { shadow: false });
    m.material = new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.55 });
    for (let k = 0; k < 4; k++) box(g, r * 0.3, 0.06, r * 0.3, 0xffffff, px + (k % 2 ? 0.5 : -0.5) * r, top + 0.01, pz + (k > 1 ? 0.5 : -0.5) * r, { shadow: false }).material = glow(0xffffff);
    if (bounce) addCollider({ x0: px - r, x1: px + r, y0: DY, y1: DY + 1.2, z0: pz - r, z1: pz + r });
  };
  cap(x - 1.6, z - 2, 1.4, 0xff4a8a, true); dg.bouncer = { x: x - 1.6, z: z - 2, r: 1.4 };
  plaque(g, x - 1.6, DY + 3.8, z - 2, 0, '🍄 Прыгай на гриб!', 3, '#ffffff');
  for (const [dx, dz, r, c] of [[4, 4, 0.7, 0x3fa7ff], [-5, 3, 0.6, 0x9b6bff], [5, -3, 0.8, 0x5fd84a], [2, 5, 0.5, 0xffd23f], [-2.5, 5, 0.6, 0xff8a1a], [5.5, 1, 0.5, 0xff4a8a]]) cap(x + dx, z + dz, r, c, false);
}
function buildLake(g, d) {
  const [x, z] = mid(RM.lake);
  solid(g, 10, 1, 10, 0x2a3a4a, x, DY - 3.5, z, { cam: true });                    // дно
  const w = box(g, 10, 0.1, 10, 0x2a7fc8, x, DY - 0.6, z, { shadow: false }); w.material = new T.MeshLambertMaterial({ color: 0x3f9fe8, emissive: 0x1a4a8a, emissiveIntensity: 0.6 });
  solid(g, 3, 3, 3, 0x7a7680, x, DY - 2.5, z); box(g, 3.1, 0.06, 3.1, 0x6fd06a, x, DY + 0.53, z, { shadow: false });   // остров
  for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const r of [3.3]) solid(g, 1.5, 3, 1.5, 0x8a8690, x + ax * r, DY - 2.5, z + az * r);
  dg.levers.lake = lever(g, x, DY + 0.5, z);
  dg.lake = { x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5, x, z };
  plaque(g, x, DY + 4.2, z + 6.43, Math.PI, '🌊 По камушкам — на остров!', 4.4, '#ffffff');
}
function buildPillowHall(g, d) {
  const [x, z] = mid(RM.pillow);
  dg.levers.pillow = lever(g, x - 5, DY, z - 5);
  for (let k = 0; k < 14; k++) { const p = box(g, 1.2, 0.4, 0.9, [0xff8ac0, 0x8ad0ff, 0xffe680, 0xb8f08a][k % 4], x - 6 + (k * 37 % 12), DY + 0.2, z - 6 + (k * 53 % 12), { shadow: false }); p.rotation.y = k; }
  dg.pz = { x0: x - 6.3, x1: x + 6.3, z0: z - 6.3, z1: z + 6.3 };
}
function buildForge(g) {
  const [x, z] = mid(RM.forge);
  solid(g, 2, 1, 1.2, 0x3a3a44, x, DY, z - 3); box(g, 2.6, 0.4, 1, 0x555a6a, x, DY + 1.2, z - 3);   // наковальня
  solid(g, 3, 2.4, 2, 0x8a4a3a, x + 4.5, DY, z - 5); const f = box(g, 1.6, 0.8, 0.1, 0xff8a1a, x + 4.5, DY + 1, z - 3.98, { shadow: false }); f.material = glow(0xff8a2a);   // горн
  for (let k = 0; k < 5; k++) { const t = box(g, 0.15, 1.6, 0.15, 0x8a5a2b, x - 5.5 + k * 0.6, DY + 2.2, z - 6.85); t.rotation.z = (k - 2) * 0.1; box(g, 0.5, 0.3, 0.12, 0xb8bcc8, x - 5.5 + k * 0.6, DY + 3, z - 6.85); }
  for (const [dx, dz] of [[-5, 4], [-3.8, 4.4], [5, 4.5]]) { const b = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 1.4, 12), mat(0x8a5a2b)); b.position.set(x + dx, DY + 0.7, z + dz); b.castShadow = true; g.add(b); addCollider({ x0: x + dx - 0.7, x1: x + dx + 0.7, y0: DY, y1: DY + 1.4, z0: z + dz - 0.7, z1: z + dz + 0.7 }); }
  dg.forgeChest = chestM(g, x - 4, z - 1.5, 1.2);
}

// ================= кнопки =================
const atP = (p, x, z, r, y = DY, dy = 1.6) => near(p, x, z, r) && Math.abs(p.y - y) < dy;
export function dungeonItems(hero, save) {
  if (!dg || hero.climb) return [];
  const p = hero.pos, d = dv(save), out = [];
  if (atP(p, HATCH.x, HATCH.z, 1.8, 0)) out.push({ id: 'g_castle_dun_in', icon: '🕳️' });
  if (!inDungeon(p)) return out;
  const [hx, hz] = mid(RM.hall);
  if (atP(p, hx - 4.5, hz + 3.5, 2.2)) out.push({ id: 'g_castle_dun_out', icon: '🪜' });
  if (atP(p, dg.gnome.x, dg.gnome.z, 2.6)) out.push({ id: 'g_castle_dun_gnome', icon: '💬' });
  for (const k of LEVERS) { const L = dg.levers[k]; if (!d.levers[k] && atP(p, L.x, L.z, 1.9, L.y)) out.push({ id: 'g_castle_dun_lever_' + k, icon: '🔧' }); }
  for (const c of dg.chests) if (!c.got && atP(p, cx(c.i), cz(c.j), 2)) out.push({ id: 'g_castle_dun_chest_' + c.k, icon: '💰' });
  const [vx, vz] = mid(RM.vault); if (dg.door.k >= 1 && d.vday !== today() && atP(p, vx, vz - 3.2, 2.4)) out.push({ id: 'g_castle_dun_vault', icon: '🎁' });
  const [fx, fz] = mid(RM.forge); if ((save.castle.dun.fday || '') !== today() && atP(p, fx - 4, fz - 0.4, 2.2)) out.push({ id: 'g_castle_dun_forge', icon: '💰' });
  if (atP(p, dg.dragon.x, dg.dragon.z + 2.2, 2.6)) out.push({ id: 'g_castle_dun_sonya', icon: '💤' });
  return out;
}
function warp(hero, x, y, z, face) { hero.climb = null; hero.pos.set(x, y, z); hero.vel.set(0, 0, 0); hero.face = face; hero.model.root.rotation.y = face; hero.camSnap = true; }
export function dungeonUse(act, hero, save, ctx) {
  if (!dg) return;
  const { toast, SFX } = ctx, d = dv(save), p = hero.pos;
  if (act === 'in') {
    if (ctx.carrying) { SFX.nope(); toast('🥚 С яйцом в подземелье нельзя<small>сначала отнеси яйцо домой</small>'); return; }
    const [hx, hz] = mid(RM.hall); warp(hero, hx, DY + 0.1, hz + 1, Math.PI);   // лицом на север: камера сзади, лестница не загораживает SFX.whoosh(); puff('💨', V3(HATCH.x, 1, HATCH.z), { size: 1.4 });
    const first = !d.been; d.been = true; ctx.persist();
    toast(first ? '🕳️ Скри-и-ип… Ты спустился в подземелье старого короля!<small>поговори с гномом 💬 — он всё расскажет · карта — на кнопке 🗺️, нажми — будет крупно</small>' : '🕳️ Подземелье старого короля<small>рычагов опущено: ' + LEVERS.filter(k => d.levers[k]).length + ' из 3</small>');
    return;
  }
  if (act === 'out') { warp(hero, HATCH.x + 1.6, 0.1, HATCH.z, Math.PI / 2); SFX.whoosh(); toast('🪜 Наверх — снова на кухне!'); return; }
  if (act === 'gnome') {
    const n = LEVERS.filter(k => d.levers[k]).length;
    const what = n < 3 ? `Хочешь в сокровищницу старого короля? Её закрывает решётка. Найди и опусти <b>3 рычага</b> 🔧 — они отмечены на карте (кнопка 🗺️ — нажми, и карта станет большой):<br>🍄 в Грибной пещере — на уступе (прыгни на большой гриб!)<br>🌊 на острове Подземного озера — по камушкам<br>🪶 в Зале падающих подушек — красный круг на полу: туда сейчас упадёт подушка!<br><br>Опущено рычагов: <b>${n} из 3</b>`
      : 'Решётка поднята! Беги в сокровищницу — там спит дракончик Соня. Тсс!';
    ctx.talk('⛏️ Гном Бородач', `${pick(GNOME_SAY)}<br><br>${what}<br><br><small>💰 сундучки в тупиках каждый день снова полные · 💦 брызгалки — мокро, но не больно</small>`, [['👍 Понятно!', null]]);
    return;
  }
  if (act.startsWith('lever_')) {
    const k = act.slice(6); if (d.levers[k]) return; d.levers[k] = true; ctx.persist();
    const n = LEVERS.filter(q => d.levers[q]).length; SFX.chest(); dg.levers[k].h.rotation.x = -0.6; dg.levers[k].l.material = glow(0x5fd84a);
    if (n >= 3) { SFX.fanfare(); confetti(p.clone().setY(p.y + 2), 50); toast('🔧 Щёлк! БУМ! Где-то далеко поднялась решётка!<small>сокровищница старого короля открыта — она на карте 👑</small>'); ctx.kid?.(); }
    else toast(`🔧 Щёлк! Где-то загремела цепь… Рычагов: ${n} из 3<small>остальные — на карте 🔧</small>`);
    return;
  }
  if (act.startsWith('chest_')) {
    const c = dg.chests.find(q => q.k === +act.slice(6)); if (!c || c.got) return;
    if (d.day !== today()) { d.day = today(); d.took = []; }
    c.got = true; d.took.push(c.k); c.lid.rotation.x = -1.2; const won = addCrownsDaily(save, 'dunChest', 2, 16); ctx.persist();
    SFX.chest(); puff('👑', V3(cx(c.i), DY + 2, cz(c.j)), { size: 1.2 }); toast(`💰 Сундучок! ${won ? `+${won} 👑` : pick(['Тут только паутина 🕸️', 'Тут старый носок 🧦', 'Тут записка: «Здесь был гном»'])}<small>сундучков в тупиках: ${dg.chests.filter(q => !q.got).length} · завтра снова полные</small>`);
    return;
  }
  if (act === 'forge') {
    d.fday = today(); ctx.persist(); dg.forgeChest.lid.rotation.x = -1.2; const won = addCrownsDaily(save, 'dunForge', 5, 5);
    SFX.chest(); toast(`⚒️ Сундук гномов-кузнецов! ${won ? `+${won} 👑` : ''}<small>гномы кладут сюда короны каждый день</small>`); return;
  }
  if (act === 'vault') {
    const [vx, vz] = mid(RM.vault); d.vday = today(); dg.vaultChest.lid.rotation.x = -1.2; SFX.fanfare(); confetti(V3(vx, DY + 2, vz - 4.6), 90);
    if (!d.prize) {
      d.prize = true; addCrowns(save, 50); const G = gear(save); G.own['trail:gold'] = true; G.trail = 'gold';
      dg.petQ = { s: 'r_sonya', why: 'открыть сокровищницу старого короля в подземелье', note: 'Дракончик Соня проснулся, потянулся… и решил жить с тобой! Он спал в сокровищнице старого короля сто лет. А ещё тебе досталась Золотая пыль — след из монеток 🪙 — и 50 королевских корон 👑. Сундук в сокровищнице наполняется каждый день.' };
      toast('👑 Сокровища старого короля! +50 👑<small>и Золотая пыль — за тобой сыплются монетки 🪙 · а дракончик Соня проснулся…</small>');
    } else { const won = addCrownsDaily(save, 'dunVault', 10, 10); toast(`👑 Сундук старого короля! ${won ? `+${won} 👑` : ''}<small>завтра снова наполнится</small>`); }
    ctx.persist(); return;
  }
  if (act === 'sonya') { SFX.yawn?.(); puff('💤', V3(dg.dragon.x, DY + 3.5, dg.dragon.z), { size: 1.4, rise: 1.2 }); toast(`🐉 ${pick(['Хр-р-р… пш-ш-ш…', 'Соня: «Ещё пять минуточек…»', 'Соня чмокает во сне — ей снятся пироги 🥧', 'Хр-р… Соня перевернулась на другой бок'])}`); }
}

// ---------- карта: в подземелье она вместо кнопки 🗺️ (участок вокруг героя); нажал — вся карта крупно ----------
const MAPPX = 2 * (N * 15 + 8);                                         // размер холста (рисуем в нём всё подземелье)
let mapBig = false;
function mapEl(on) {
  let el = document.getElementById('dunMap');
  const btn = document.getElementById('mapBtn');
  if (!on) { if (el) el.style.display = 'none'; mapBig = false; if (btn && btn.dataset.dun) { btn.textContent = btn.dataset.dun; delete btn.dataset.dun; } return null; }
  if (!el) { el = document.createElement('canvas'); el.id = 'dunMap'; el.width = el.height = MAPPX; el.style.cssText = 'position:fixed;z-index:60;display:none;box-sizing:border-box'; el.onclick = () => { mapBig = false; }; document.body.appendChild(el); }
  if (btn && !btn.dataset.dun) { btn.dataset.dun = btn.textContent; btn.textContent = ''; }   // эмодзи на кнопке прячем — там теперь живая карта
  el.style.display = 'block';
  if (mapBig) Object.assign(el.style, { left: '50%', top: '50%', width: 'min(88vw,80vh,440px)', height: 'min(88vw,80vh,440px)', transform: 'translate(-50%,-50%)', borderRadius: '18px', border: '4px solid #fff', pointerEvents: 'auto', boxShadow: '0 4px 20px #000a' });
  else if (btn) { const r = btn.getBoundingClientRect(); Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: 'none', borderRadius: getComputedStyle(btn).borderRadius, border: '4px solid #fff', pointerEvents: 'none', boxShadow: 'none' }); }
  return el;
}
// кнопка 🗺️ в подземелье (game.js): раскрыть / свернуть карту подземелья вместо карты мира
export function dungeonMapTap() { if (!dg?.inside) return false; mapBig = !mapBig; return true; }
function drawMap(hero, d) {
  const el = mapEl(true), c = el.getContext('2d'), s = 30, o = 8, W = dg.W, seen = (i, j) => dg.seen[i * N + j] === '1';
  const hx = o + (hero.pos.x - DN.x0) / C * s, hy = o + (N - (DN.z0 - hero.pos.z) / C) * s;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgb(20,16,30)'; c.fillRect(0, 0, MAPPX, MAPPX);
  const k = mapBig ? 1 : MAPPX / (5 * s);                                 // маленькая — 5×5 клеток вокруг героя
  if (!mapBig) c.setTransform(k, 0, 0, k, MAPPX / 2 - hx * k, MAPPX / 2 - hy * k);
  const X = i => o + i * s, Y = j => o + (N - 1 - j) * s;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (seen(i, j)) { const r = roomOfCell(i, j); c.fillStyle = r === 'vault' ? '#7a6a2a' : r ? '#5a5a7a' : '#8a8494'; c.fillRect(X(i), Y(j), s, s); }
  for (const q of [...LEVERS, 'vault']) { const R0 = RM[q]; c.strokeStyle = q === 'vault' ? '#ffd23f' : d.levers[q] ? '#5fd84a' : '#ff9a3a'; c.lineWidth = 3; c.setLineDash([6, 5]); c.strokeRect(X(R0.i0) + 3, Y(R0.j1) + 3, 2 * s - 6, 2 * s - 6); }   // цели видно сразу
  c.setLineDash([]);
  c.strokeStyle = '#f4ecd8'; c.lineWidth = mapBig ? 3 : 2; c.beginPath();
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) if (W.V[i][j] && (seen(Math.min(i, N - 1), j) || (i > 0 && seen(i - 1, j)))) { c.moveTo(X(i), Y(j)); c.lineTo(X(i), Y(j) + s); }
  for (let i = 0; i < N; i++) for (let j = 0; j <= N; j++) if (W.Hz[i][j] && (seen(i, Math.min(j, N - 1)) || (j > 0 && seen(i, j - 1)))) { c.moveTo(X(i), Y(j) + s); c.lineTo(X(i) + s, Y(j) + s); }
  c.stroke();
  c.font = (mapBig ? 40 : 30) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const icon = (R, e) => { c.fillText(e, X(R.i0) + s, Y(R.j1) + s); };
  for (const q of LEVERS) icon(RM[q], d.levers[q] ? '✅' : '🔧');
  icon(RM.vault, '👑'); icon(RM.hall, '🪜');
  c.font = (mapBig ? 24 : 16) + 'px sans-serif'; for (const ch of dg.chests) if (!ch.got && seen(ch.i, ch.j)) c.fillText('💰', X(ch.i) + s / 2, Y(ch.j) + s / 2);
  const R = mapBig ? 8 : 6;
  c.fillStyle = '#ff3b3b'; c.strokeStyle = '#fff'; c.lineWidth = mapBig ? 3 : 2; c.beginPath(); c.arc(hx, hy, R, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(hx + Math.sin(hero.face) * R * 1.8, hy - Math.cos(hero.face) * R * 1.8); c.lineTo(hx + Math.sin(hero.face + 2.5) * R, hy - Math.cos(hero.face + 2.5) * R); c.lineTo(hx + Math.sin(hero.face - 2.5) * R, hy - Math.cos(hero.face - 2.5) * R); c.fill();
  if (mapBig) { c.setTransform(1, 0, 0, 1, 0, 0); c.font = '22px sans-serif'; c.fillStyle = '#ffffffaa'; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('нажми — закрыть', MAPPX - 10, MAPPX - 4); }
}

// ================= раз в кадр =================
export function updateDungeon(dt, hero, save, ev) {
  if (!dg) return;
  dg.t += dt;
  const p = hero.pos, d = dv(save), inside = inDungeon(p);
  // свет: внизу темно, фонарь — у героя (daynight.js), камера не ниже пола
  UNDER.k = inside ? 1 : 0; if (inside) UNDER.pos.set(p.x, p.y + 3.2, p.z);
  if (inside) { hero.camFloor = DY + 0.4; hero.camMax = 6; dg.inside = true; }
  else if (dg.inside) { dg.inside = false; hero.camFloor = undefined; mapEl(false); }
  // гном и Соня
  animateHero(dg.gnome.m, dt, { speed: 0, maxSpeed: 4 });
  const D = dg.dragon; D.m.body.scale.y = 1 + Math.sin(dg.t * 1.2) * 0.05; if ((dg.zT = (dg.zT || 0) - dt) <= 0 && near(p, D.x, D.z, 18) && inside) { dg.zT = 2.2; puff('💤', V3(D.x, DY + 3.6, D.z), { size: 1, rise: 1 }); }
  dg.crown.rotation.y += dt;
  // решётка поднимается
  const want = LEVERS.every(k => d.levers[k]) ? 1 : 0;
  if (dg.door.k < want) { dg.door.k = Math.min(1, dg.door.k + dt * 0.35); dg.door.g.position.y = DY + (H - 0.4) * dg.door.k; if (dg.door.k >= 1) dg.door.col.off = true; }
  if ((dg.lblT = (dg.lblT || 0) - dt) <= 0) { dg.lblT = 1; dg.gateLbl.userData.set(want ? '' : `🔒 Рычагов: ${LEVERS.filter(k => d.levers[k]).length} из 3`, { color: '#ffffff' }); }
  for (const k of LEVERS) { const L = dg.levers[k]; if (!d.levers[k]) L.l.position.y = L.y + 2.6 + Math.sin(dg.t * 3) * 0.2; }
  if (dg.petQ && !ev.pet) { ev.pet = dg.petQ; dg.petQ = null; ev.save = true; }
  if (!inside) return;
  // карта: открываем клетку под героем и соседние (куда видно)
  const [ci, cj] = cellOf(p);
  let changed = false;
  for (const [a, b] of [[ci, cj], [ci - 1, cj], [ci + 1, cj], [ci, cj - 1], [ci, cj + 1]]) if (a >= 0 && a < N && b >= 0 && b < N && dg.seen[a * N + b] !== '1' && (a === ci && b === cj || open(dg.W, ci, cj, a, b))) { dg.seen[a * N + b] = '1'; changed = true; }
  const R = roomOfCell(ci, cj); if (R) for (let a = RM[R].i0; a <= RM[R].i1; a++) for (let b = RM[R].j0; b <= RM[R].j1; b++) if (dg.seen[a * N + b] !== '1') { dg.seen[a * N + b] = '1'; changed = true; }
  if (changed) { d.seen = dg.seen.join(''); if ((dg.saveT = (dg.saveT || 0) - dt) <= 0) { dg.saveT = 3; ev.save = true; } }
  if ((dg.mapT -= dt) <= 0) { dg.mapT = 0.1; drawMap(hero, d); }
  // летучие мыши
  for (const b of dg.bats) { b.a += dt * b.sp; b.s.position.set(b.x + Math.cos(b.a) * 2, DY + 4 + Math.sin(b.a * 3) * 0.4, b.z + Math.sin(b.a) * 2); }
  // 💦 брызгалки: 1,4 с брызгают, 2 с отдыхают; капают — сейчас начнут
  dg.wetT = Math.max(0, dg.wetT - dt);
  for (const S of dg.sprays) {
    const ph = (dg.t + S.ph) % 3.4, on = ph < 1.4, close = near(p, S.x, S.z, 14);
    if (on && close && Math.random() < dt * 14) puff('💦', V3(S.x + (S.along === 'x' ? rnd(-3, 3) : rnd(-2.6, 2.6)), DY + rnd(0.6, 2.2), S.z + (S.along === 'z' ? rnd(-3, 3) : rnd(-2.6, 2.6))), { size: 0.9, rise: -0.4, life: 0.6 });
    else if (!on && ph > 2.8 && close && Math.random() < dt * 4) puff('💧', V3(S.x, DY + 1.8, S.z), { size: 0.6, rise: -0.6, life: 0.5 });
    if (on && dg.wetT <= 0 && near(p, S.x, S.z, 2.9) && Math.abs(p.y - DY) < 2) {
      dg.wetT = 2; hero.vel.set(-Math.sin(hero.face) * 9, 6, -Math.cos(hero.face) * 9); hero.grounded = false;
      ev.sfx.push('splash'); puff('💦', p.clone().setY(p.y + 2), { size: 1.8 }); ev.says = ev.says || []; ev.says.push(pick(['💦 Брызь! Мокро-мокро!<small>подожди, пока брызгалка перестанет, — и беги</small>', '💦 Пш-ш-ш! Ты мокрый, как утёнок 🦆', '💦 Ой! Душ в подземелье!']));
    }
  }
  // 🍄 гриб-батут
  const Bc = dg.bouncer;
  if (hero.grounded && Math.abs(p.x - Bc.x) < Bc.r && Math.abs(p.z - Bc.z) < Bc.r && Math.abs(p.y - (DY + 1.2)) < 0.2) { hero.vel.y = 17.5; hero.grounded = false; ev.sfx.push('boing'); puff('✨', p.clone().setY(p.y + 0.5), { size: 0.9 }); }
  // 🌊 упал в озеро — на берег
  const L = dg.lake;
  if (p.x > L.x0 && p.x < L.x1 && p.z > L.z0 && p.z < L.z1 && p.y < DY - 0.8 && !hero.climb) {
    ev.sfx.push('splash'); puff('💦', V3(p.x, DY, p.z), { size: 1.8 }); warp(hero, L.x - 6, DY + 0.1, L.z, Math.PI / 2); ev.says = ev.says || []; ev.says.push('💦 Плюх! Вода холодная!<small>прыгай по камушкам — до острова</small>');
  }
  // 🪶 подушки падают с потолка: красный круг — сюда упадёт
  const PZ = dg.pz, inPz = p.x > PZ.x0 && p.x < PZ.x1 && p.z > PZ.z0 && p.z < PZ.z1;
  if (inPz && (dg.pillowT -= dt) <= 0) {
    dg.pillowT = 0.9;
    const aim = Math.random() < 0.4 ? 0.3 : 3;                                        // часть подушек — прямо в героя: стой — получишь, беги — увернёшься
    const tx = Math.max(PZ.x0 + 1, Math.min(PZ.x1 - 1, p.x + rnd(-aim, aim))), tz = Math.max(PZ.z0 + 1, Math.min(PZ.z1 - 1, p.z + rnd(-aim, aim)));
    const ring = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.05, 18), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.7, fog: false })); ring.position.set(tx, DY + 0.08, tz); dg.g.add(ring);
    const pm = box(dg.g, 1.4, 0.5, 1.1, pick([0xff8ac0, 0x8ad0ff, 0xffe680, 0xb8f08a]), tx, DY + H - 0.5, tz); pm.rotation.y = Math.random() * 3;
    dg.pillows.push({ ring, pm, x: tx, z: tz, t: 0 });
  }
  for (let k = dg.pillows.length - 1; k >= 0; k--) {
    const P = dg.pillows[k]; P.t += dt;
    if (P.t > 1.1) { const f = Math.min(1, (P.t - 1.1) / 0.35); P.pm.position.y = DY + H - 0.5 - (H - 0.8) * f * f;
      if (f >= 1 && !P.hit) { P.hit = true; ev.sfx.push('kick'); puff('🪶', V3(P.x, DY + 1, P.z), { size: 1.1 }); if (near(p, P.x, P.z, 1.3) && p.y < DY + 2.5) { hero.stun = 0.9; puff('💫', p.clone().setY(p.y + 2.6), { size: 1.3 }); ev.says = ev.says || []; ev.says.push(pick(['🪶 Бамс! Подушкой по макушке! 😄', '🪶 Пуф! Мягко, но щекотно!'])); } } }
    if (P.t > 3) { P.ring.parent?.remove(P.ring); P.pm.parent?.remove(P.pm); dg.pillows.splice(k, 1); }
  }
}
export function dungeonIdle() { UNDER.k = 0; mapEl(false); }
