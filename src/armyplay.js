// Лагерь юных солдат 🎨 — краски, роботы и танк. Всё понарошку: никто не нападает, проиграть нельзя, спешить некуда.
//   🤖 Болтик и друзья — круглые белые роботы: гуляют по полю, машут герою. Попал краской — хихикает, меняет цвет и кружится.
//      Раскрасил всех — танцы, «дай пять» и звезда; потом тучка их умоет, и можно снова.
//   🖼️ Холсты: краска проявляет спрятанную картину (каждый день — другие три, armypics.js).
//   🧊 Мягкие кубики: разлетаются и сами собираются обратно.
//   🚜 Танк-раскраска (с сержанта): ездит по всему миру, в воде надевает надувной круг. Башня смотрит туда, куда камера.
//      Снаряды — краска 🎨 или арбузы 🍉. Прицеливаться не нужно: шарик сам летит к ближайшей цели.
import { T, group, scene, box, BOX, mat, dampAngle, angleDiff } from './engine.js';
import { solid, addCollider, removeColliders, onLevelReset } from './world.js';
import { makeLabel, puff, confetti } from './fx.js';
import { FIELD, TANK_HOME, RAINBOW, armySave, star, label, sign, near, floorAt, stepOut, pushWide, V3, today } from './armycore.js';
import { PICS, PAL } from './armypics.js';
import { squadCheer } from './armysquad.js';

export const NAMES = ['Болтик', 'Гаечка', 'Винтик', 'Пружинка', 'Шурупчик', 'Кнопочка'];
const CLEAN = 0xf4f7fb;
let pl = null;                                                        // то, что стоит в лагере (сектор)
let fx = null;                                                        // шарики и кляксы (в сцене)
let tk = null;                                                        // танк — живёт вне сектора: на нём уезжают куда угодно
onLevelReset(() => { pl = fx = tk = null; });
const FX = () => fx || (fx = { balls: [], blots: [], n: 0, cool: 0, bits: [] });

// ================= постройка =================
export function robot(g, x, z, i) {
  const r = group(g, x, 0, z), b = group(r, 0, 1.15, 0); r.userData.dynamic = true;
  const M = new T.MeshLambertMaterial({ color: CLEAN });
  const body = new T.Mesh(new T.SphereGeometry(0.95, 16, 12), M); body.castShadow = true; b.add(body);
  box(b, 1.24, 0.84, 0.5, 0xd8dee6, 0, 0.16, 0.72); box(b, 1.08, 0.68, 0.06, 0x2b3a4a, 0, 0.16, 0.97, { shadow: false });    // экран-личико: выступает из шара
  const eyes = [-1, 1].map(s => box(b, 0.17, 0.24, 0.04, 0x9ff0ff, s * 0.25, 0.25, 1.01, { shadow: false }));
  box(b, 0.3, 0.07, 0.04, 0x9ff0ff, 0, -0.03, 1.01, { shadow: false }); for (const s of [-1, 1]) { box(b, 0.07, 0.1, 0.04, 0x9ff0ff, s * 0.18, 0.02, 1.01, { shadow: false }); box(b, 0.13, 0.08, 0.04, 0xff9ac8, s * 0.42, 0.05, 1.01, { shadow: false }); }
  box(b, 0.07, 0.5, 0.07, 0x8a929c, 0, 1.12, 0); const bulb = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), new T.MeshBasicMaterial({ color: RAINBOW[i] })); bulb.position.set(0, 1.45, 0); b.add(bulb);
  const arms = [-1, 1].map(s => { const a = group(b, s * 0.95, 0.15, 0); box(a, 0.2, 0.75, 0.2, 0x9aa4ad, s * 0.08, -0.3, 0); box(a, 0.3, 0.26, 0.3, 0xffd23f, s * 0.08, -0.72, 0); return a; });
  const feet = [-1, 1].map(s => box(r, 0.5, 0.28, 0.75, 0x6a7480, s * 0.4, 0.14, 0.1));
  const l = makeLabel(3, 0.75); l.position.y = 3.35; r.add(l); l.userData.set((i ? '🤖 ' : '⭐ ') + NAMES[i], { color: '#dff6ff' });
  return { i, r, b, M, arms, feet, eyes, l, x, z, to: null, wait: i * 0.7, face: Math.PI / 2, color: null, joy: 0, big: 0, hi: 0, t: i };
}
const CW = 14, CH = 10, CS = 0.62;
function easel(g, i, save) {                                          // холст: смотрит на восток, на поле
  const x = FIELD.x0 + 3, z = FIELD.z0 + 9 + i * 16, a = armySave(save);
  const day = Math.floor(new Date(today()).getTime() / 864e5), pic = PICS[(((day + i * 2) % PICS.length) + PICS.length) % PICS.length];
  const w = CW * CS, h = CH * CS, y0 = 1.1;
  solid(g, 0.5, h + 0.7, w + 0.7, 0x8a5a2b, x - 0.3, y0 - 0.35, z, { cam: true, studs: false });
  for (const s of [-1, 1]) { const leg = box(g, 0.35, y0 + h * 0.8, 0.35, 0x6a3f1e, x - 0.7, (y0 + h * 0.8) / 2, z + s * w * 0.42); leg.rotation.z = -0.12; }
  const im = new T.InstancedMesh(BOX, new T.MeshLambertMaterial({ color: 0xffffff }), CW * CH), m4 = new T.Matrix4(), cells = [];
  im.userData.dynamic = true; g.add(im);
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) {
    const k = r * CW + c, cz = z + (CW / 2 - c - 0.5) * CS, cy = y0 + (CH - r - 0.5) * CS;   // смотрим с востока: слева — юг
    m4.makeScale(0.12, CS, CS).setPosition(x + 0.02, cy, cz); im.setMatrixAt(k, m4);
    const ch = pic.rows[r][c]; cells.push({ y: cy, z: cz, col: ch === '.' ? pic.bg : PAL[ch], on: !!a.walls[i] });
  }
  const W = { i, x, z, y: y0 + h / 2, im, cells, pic, done: !!a.walls[i] };
  W.lab = label(x, y0 + h + 1.5, z, '', '#ffffff', 6, 1.4); wallDraw(W); wallText(W);
  return W;
}
const cTmp = new T.Color();
function wallDraw(W) { W.cells.forEach((c, k) => W.im.setColorAt(k, cTmp.setHex(c.on ? c.col : 0xfbfbf4))); W.im.instanceColor.needsUpdate = true; }
function wallText(W) { const n = W.cells.filter(c => c.on).length; W.lab.userData.set(W.done ? `🖼️ ${W.pic.name}!` : n ? `🎨 ${Math.floor(n / W.cells.length * 100)}% · что же тут?` : '🎨 Что тут спрятано?', { color: W.done ? '#ffe14d' : '#ffffff' }); }
function tower(g, x, z, n) {                                          // башня из мягких кубиков (без коллизий — они мягкие)
  const cubes = [];
  const lay = n === 0 ? [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]] : n === 1 ? [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [2, 0]] : [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
  lay.forEach(([a, b], k) => { for (const d of [0, 1]) { const m = box(g, 1.15, 1.15, 1.15, RAINBOW[(k + d * 3 + n) % 7], x + (a - 1) * 1.2, 0.58 + b * 1.17, z + (d - 0.5) * 1.2, { studs: true }); m.userData.dynamic = true; cubes.push({ m, home: m.position.clone(), v: V3(0, 0, 0), sp: V3(0, 0, 0) }); } });
  return { x, z, cubes, t: 0 };
}
export function buildPlay(g, save) {
  pl = { g, save, robots: [], walls: [], towers: [], party: 0, cloud: null, rainT: 0, said: {} };
  const mx = (FIELD.x0 + FIELD.x1) / 2, mz = (FIELD.z0 + FIELD.z1) / 2;
  box(g, FIELD.x1 - FIELD.x0, 0.05, FIELD.z1 - FIELD.z0, 0x8fdc6a, mx, 0.03, mz, { shadow: false });
  NAMES.forEach((_, i) => pl.robots.push(robot(g, FIELD.x0 + 18 + (i % 3) * 9, FIELD.z0 + 14 + Math.floor(i / 3) * 18, i)));
  for (let i = 0; i < 3; i++) pl.walls.push(easel(g, i, save));
  [[FIELD.x0 + 22, FIELD.z1 - 5], [FIELD.x0 + 34, FIELD.z1 - 6], [FIELD.x0 + 40, FIELD.z0 + 6]].forEach(([x, z], n) => pl.towers.push(tower(g, x, z, n)));
  for (const [x, z, c] of [[FIELD.x1 - 3, 170, 0], [FIELD.x1 - 3, 171.6, 2], [FIELD.x1 - 1.4, 170.8, 4]]) { solid(g, 1.1, 1.2, 1.1, 0xd8dde4, x, 0, z, { studs: false }); box(g, 1.15, 0.3, 1.15, RAINBOW[c], x, 1.2, z, { shadow: false }); }   // бочки с краской
  sign(g, FIELD.x1 - 1, 163, '🎨 Поле красок', '#ffd0e8');
}

// ================= краска =================
const targets = () => {
  if (!pl) return [];
  const out = pl.robots.map(r => ({ kind: 'robot', o: r, p: r.r.position.clone().setY(1.2) }));
  for (const W of pl.walls) if (!W.done) { const free = W.cells.filter(c => !c.on), c = free[Math.floor(Math.random() * free.length)]; if (c) out.push({ kind: 'wall', o: W, c, p: V3(W.x, c.y, c.z) }); }
  for (const t of pl.towers) if (t.t <= 0) out.push({ kind: 'cubes', o: t, p: V3(t.x, 1.8, t.z) });
  return out;
};
export function fire(hero, cam) {
  const F = FX(); if (F.cool > 0) return false; F.cool = 0.32;
  const tank = !!hero.tank, A = cam.yaw + Math.PI, reach = tank ? 48 : 26;
  const from = tank ? V3(hero.pos.x + Math.sin(tk.aim) * 3.1, hero.pos.y + 2.25, hero.pos.z + Math.cos(tk.aim) * 3.1) : hero.pos.clone().add(V3(Math.sin(A) * 0.8, 1.9, Math.cos(A) * 0.8));
  let best = null, bs = 1e9;                                             // шарик сам находит цель примерно в ту сторону
  for (const t of targets()) {
    const dx = t.p.x - hero.pos.x, dz = t.p.z - hero.pos.z, d = Math.hypot(dx, dz), da = Math.abs(angleDiff(Math.atan2(dx, dz), A));
    if (d > reach || da > (d < 8 ? 0.9 : 0.5)) continue;
    const s = da * 30 + d * 0.4 + (t.kind === 'robot' && t.o.color !== null ? 14 : 0); if (s < bs) { bs = s; best = t; }
  }
  const D = tank ? 24 : 13, to = best ? best.p : V3(hero.pos.x + Math.sin(A) * D, 0, hero.pos.z + Math.cos(A) * D);
  if (!best) to.y = floorAt(to.x, to.z, hero.pos.y + 4) + 0.1;
  const a = best ? Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z) : A;
  if (tank) tk.want = a; else { hero.face = a; hero.model.root.rotation.y = a; }
  const melon = tank && tk.melon, color = RAINBOW[F.n++ % 7], tt = Math.max(0.28, Math.min(1.3, from.distanceTo(to) / 26));
  const m = new T.Mesh(new T.SphereGeometry(melon ? 0.55 : tank ? 0.42 : 0.28, 12, 9), new T.MeshLambertMaterial({ color: melon ? 0x2f9a3a : color, emissive: melon ? 0 : color, emissiveIntensity: 0.25 })); m.position.copy(from); scene.add(m);
  if (melon) for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.TorusGeometry(0.53, 0.05, 5, 14), mat(0x1f6a2a)); s.rotation.y = i * 0.785; m.add(s); }
  F.balls.push({ m, from, v: to.clone().sub(from).divideScalar(tt).add(V3(0, 7 * tt, 0)), t: 0, tt, to, hit: best, color, melon });
  if (tank) tk.kick = 1;
  puff(melon ? '🍉' : '💨', from, { size: 0.7, rise: 0.4, life: 0.5 });
  return true;
}
function blot(p, color, s) {                                          // клякса на земле: потихоньку тает
  const F = FX(), m = new T.Mesh(new T.CircleGeometry(s, 9), new T.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6; m.position.set(p.x, floorAt(p.x, p.z, p.y + 1) + 0.08 + (F.n % 20) * 0.002, p.z); m.receiveShadow = true; scene.add(m);
  F.blots.push({ m, t: 0 }); if (F.blots.length > 30) drop(F.blots.shift());
}
const drop = b => { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); };
export function bits(p, cols, n = 9) {                                       // брызги
  const F = FX(); for (let i = 0; i < n; i++) { const m = new T.Mesh(BOX, mat(cols[i % cols.length])); const s = 0.12 + Math.random() * 0.16; m.scale.set(s, s, s); m.position.copy(p); scene.add(m); F.bits.push({ m, v: V3((Math.random() - 0.5) * 7, 3 + Math.random() * 4, (Math.random() - 0.5) * 7), t: 0.9 }); }
}
function land(b, ev) {
  const p = b.m.position, cols = b.melon ? [0xff4a5a, 0xff6a7a, 0x2f9a3a, 0x2b2b33] : [b.color, 0xffffff];
  bits(p, cols, b.melon ? 14 : 8); ev.sfx.push(b.melon ? 'splash' : 'pop');
  const h = b.hit;
  if (h?.kind === 'robot' && near(p, h.o.r.position.x, h.o.r.position.z, 3)) paintRobot(h.o, b, ev);
  else if (h?.kind === 'wall') paintWall(h.o, h.c, b, ev);
  else if (h?.kind === 'cubes') boomCubes(h.o, p, ev);
  else blot(p, b.melon ? 0xff5a6a : b.color, b.melon ? 1.5 : 1.1);
}
function paintRobot(r, b, ev) {
  r.color = b.color; r.M.color.setHex(b.melon ? 0xff5a6a : b.color); r.joy = 2.2; r.to = null; if (b.melon) r.big = 6;
  puff(b.melon ? '😋' : ['😄', '😆', '🎵', '💛'][Math.floor(Math.random() * 4)], r.r.position.clone().setY(3.4), { size: 1.1, rise: 1 }); ev.sfx.push('boing');
  const left = pl.robots.filter(x => x.color === null).length;
  if (!left && !pl.party && !pl.rainT) {
    pl.party = 9; const s = star(pl.save, 'robots'); ev.save = true; ev.big = true; ev.sfx.push('fanfare'); squadCheer('🎉');
    ev.say = `🌈 Все роботы разноцветные! Танцуем!<small>Болтик: «Мы теперь как радуга! Спасибо!»${s ? ' · ' + s : ''}</small>`;
    for (const x of pl.robots) { x.joy = 9; confetti(x.r.position.clone().setY(3), 14); }
  } else if (!pl.said.hit) { pl.said.hit = 1; ev.say = `🤖 ${NAMES[r.i]}: «Хи-хи, щекотно! Ещё!»<small>раскрась всех шестерых — будет праздник</small>`; }
}
function paintWall(W, c, b, ev) {
  if (W.done) return;
  const R = b.melon ? 2.6 : 2.1; for (const q of W.cells) if (Math.hypot(q.y - c.y, q.z - c.z) < R) q.on = true;
  const left = W.cells.filter(q => !q.on).length;
  if (left < W.cells.length * 0.06) {
    for (const q of W.cells) q.on = true; W.done = true; const a = armySave(pl.save); a.walls[W.i] = 1; ev.save = true; ev.big = true; ev.sfx.push('star'); squadCheer('🖼️');
    const s = star(pl.save, 'wall'); if ([0, 1, 2].every(i => a.walls[i]) && !a.medal) { a.medal = 1; ev.medal = true; }
    ev.say = `🖼️ Это же… ${W.pic.name}!<small>картина проявилась${s ? ' · ' + s : ''}</small>`; confetti(V3(W.x + 1, W.y + 2, W.z), 50);
  }
  wallDraw(W); wallText(W);
}
function boomCubes(t, p, ev) {
  if (t.t > 0) return; t.t = 5.5; ev.sfx.push('boing');
  for (const c of t.cubes) { c.v.set((c.home.x - p.x) * 2 + (Math.random() - 0.5) * 6, 5 + Math.random() * 6, (c.home.z - p.z) * 2 + (Math.random() - 0.5) * 6); c.sp.set((Math.random() - 0.5) * 9, 0, (Math.random() - 0.5) * 9); }
  if (!pl.said.cube) { pl.said.cube = 1; ev.say = '🧊 Бумс! Кубики мягкие<small>сейчас сами соберутся обратно — можно снова</small>'; }
}

// ================= 🚜 танк =================
export const TANK_COLORS = [['🟢 Зелёный', 0x6a8a3f], ['🔵 Синий', 0x3f7fe0], ['🔴 Красный', 0xe2442a], ['🟣 Фиолетовый', 0x9b6bff], ['🌸 Розовый', 0xff7ac8], ['🟡 Золотой', 0xffc21a]];
export function makeTank(parent, color = TANK_COLORS[0][1]) {
  const g = group(parent), M = new T.MeshLambertMaterial({ color }), D = new T.MeshLambertMaterial({ color }); D.color.multiplyScalar(0.78); g.userData.dynamic = true;
  const own = (m, k = M) => { m.material = k; return m; };
  for (const s of [-1, 1]) {                                            // гусеницы и катки
    box(g, 0.75, 0.95, 4.3, 0x33363c, s * 1.25, 0.52, 0); box(g, 0.77, 0.6, 4.7, 0x33363c, s * 1.25, 0.58, 0);
    for (let i = 0; i < 9; i++) box(g, 0.8, 0.08, 0.2, 0x555a62, s * 1.25, 1.0, -2 + i * 0.5, { shadow: false });
  }
  const wheels = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.12, 8), mat(0x9aa4ad)); w.rotation.z = Math.PI / 2; w.position.set(s * 1.66, 0.5, -1.5 + i); g.add(w); const d = box(w, 0.1, 0.14, 0.5, 0x6a7480); wheels.push(w); }
  own(box(g, 2.2, 0.8, 3.9, color, 0, 1.1, 0)); own(box(g, 2, 0.5, 0.8, color, 0, 1.0, 2.1)); own(box(g, 3.3, 0.14, 4.4, color, 0, 1.16, 0), D);
  for (const s of [-1, 1]) { box(g, 0.34, 0.34, 0.1, 0xffffff, s * 0.62, 1.32, 2.42, { shadow: false }); box(g, 0.18, 0.2, 0.06, 0x2b2b33, s * 0.62, 1.3, 2.48, { shadow: false }); }   // фары-глазки
  box(g, 0.7, 0.1, 0.06, 0xff8ab8, 0, 0.98, 2.52, { shadow: false }); for (const s of [-1, 1]) box(g, 0.1, 0.16, 0.06, 0xff8ab8, s * 0.36, 1.04, 2.52, { shadow: false });                        // улыбка
  const tur = group(g, 0, 1.5, -0.1); own(box(tur, 2, 0.95, 2.1, color, 0, 0.42, 0)); own(box(tur, 1.6, 0.2, 1.7, color, 0, 0.95, 0), D); box(tur, 1.05, 0.14, 1.05, 0x33363c, 0, 1.0, 0, { shadow: false });
  const gun = group(tur, 0, 0.45, 1.0); own(box(gun, 0.42, 0.42, 1.7, color, 0, 0, 0.8), D); box(gun, 0.62, 0.62, 0.5, 0xffffff, 0, 0, 1.8); RAINBOW.slice(0, 5).forEach((c, i) => box(gun, 0.64, 0.64, 0.06, c, 0, 0, 1.62 + i * 0.1, { shadow: false }));
  box(tur, 0.05, 1.5, 0.05, 0x33363c, -0.8, 1.6, -0.8); const fl = box(tur, 0.04, 0.4, 0.62, 0xffd23f, -0.8, 2.15, -1.12, { shadow: false }); const st1 = box(tur, 0.05, 0.6, 0.6, 0xffffff, 1.01, 0.45, 0, { shadow: false }); st1.rotation.x = 0.785;
  const ring = new T.Mesh(new T.TorusGeometry(2.3, 0.42, 8, 20), mat(0xff7a3a)); ring.rotation.x = Math.PI / 2; ring.scale.y = 1.25; ring.position.y = 1.0; ring.visible = false; g.add(ring);
  return { g, M, D, tur, gun, wheels, ring, fl, setColor: c => { M.color.setHex(c); D.color.setHex(c).multiplyScalar(0.78); } };
}
export const tankColor = save => TANK_COLORS[armySave(save).tank || 0][1];
function ensureTank(save) {
  if (tk) return tk;
  const M = makeTank(scene, tankColor(save));
  tk = { M, drive: false, aim: 0, want: null, kick: 0, melon: false, cols: [], face: TANK_HOME.face, t: 0 };
  park(TANK_HOME.x, 0, TANK_HOME.z, TANK_HOME.face); return tk;
}
function park(x, y, z, face) {
  tk.drive = false; tk.face = tk.aim = face; tk.M.g.position.set(x, y, z); tk.M.g.rotation.y = face; tk.M.tur.rotation.y = 0; tk.M.ring.visible = false;
  tk.cols = [addCollider({ x0: x - 1.7, x1: x + 1.7, z0: z - 1.9, z1: z + 1.9, y0: y, y1: y + 2.4 })];
}
export const recolor = (save, i) => { armySave(save).tank = i; ensureTank(save).M.setColor(tankColor(save)); };
export const tankNear = p => !!tk && !tk.drive && near(p, tk.M.g.position.x, tk.M.g.position.z, 5) && Math.abs(p.y - tk.M.g.position.y) < 3;
export const tankAway = () => !!tk && !tk.drive && !near(tk.M.g.position, TANK_HOME.x, TANK_HOME.z, 6);
export function tankHome(save) { ensureTank(save); if (tk.drive) return; removeColliders(tk.cols); park(TANK_HOME.x, 0, TANK_HOME.z, TANK_HOME.face); }
export function tankIn(hero, save, cam) {
  ensureTank(save); removeColliders(tk.cols); tk.cols = []; tk.drive = true; hero.tank = true; hero.vel.set(0, 0, 0);
  hero.pos.copy(tk.M.g.position); hero.face = tk.face; hero.model.root.rotation.y = tk.face; cam.dist = Math.max(cam.dist, 13);
}
export function tankOut(hero, save) {
  if (!hero.tank) return ''; hero.tank = false; if (!tk) return '';
  const p = hero.pos, f = hero.face;
  if (hero.inSea || p.y < -1.4 || !hero.grounded) { park(TANK_HOME.x, 0, TANK_HOME.z, TANK_HOME.face); return 'home'; }
  park(p.x, p.y, p.z, f);
  stepOut(hero); return 'ok';
}
export const swapAmmo = () => { tk.melon = !tk.melon; return tk.melon; };
export const isMelon = () => !!tk?.melon;
export const tankLook = hero => hero.tank && tk ? { a: +angleDiff(hero.face, tk.aim).toFixed(2), c: tk.M.M.color.getHex() } : 0;   // второму игроку (duo.js)
export function poseTank(M, dt, { a = 0, speed = 0, t = 0, sea = false, kick = 0 }) {
  M.tur.rotation.y = a; for (const w of M.wheels) w.rotation.x += speed * dt * 1.6; M.ring.visible = sea; M.gun.position.z = 1 - kick * 0.35; M.fl.rotation.y = Math.sin(t * 5) * 0.25; M.g.position.y += speed > 1 ? Math.abs(Math.sin(t * 11)) * 0.04 : 0;
}

// ================= раз в кадр =================
export function updatePlay(dt, hero, save, cam, active) {
  const ev = { sfx: [] }, F = FX(), p = hero.pos;
  F.cool = Math.max(0, F.cool - dt);
  for (let i = F.balls.length - 1; i >= 0; i--) {
    const b = F.balls[i]; b.t += dt; const t = Math.min(b.t, b.tt); b.m.position.copy(b.from).addScaledVector(b.v, t); b.m.position.y -= 7 * t * t; b.m.rotation.x += dt * 8;
    if (b.t >= b.tt) { if (pl || !b.hit) land(b, ev); drop(b); F.balls.splice(i, 1); }
  }
  for (let i = F.bits.length - 1; i >= 0; i--) { const b = F.bits[i]; b.t -= dt; b.v.y -= 16 * dt; b.m.position.addScaledVector(b.v, dt); if (b.t <= 0) { scene.remove(b.m); F.bits.splice(i, 1); } }
  for (let i = F.blots.length - 1; i >= 0; i--) { const b = F.blots[i]; b.t += dt; if (b.t > 18) { const k = 1 - (b.t - 18) / 4; if (k <= 0) { drop(b); F.blots.splice(i, 1); } else b.m.scale.setScalar(k); } else b.m.scale.setScalar(Math.min(1, b.t * 6)); }
  // танк
  if (active) ensureTank(save);
  if (tk) {
    tk.t += dt; tk.kick = Math.max(0, tk.kick - dt * 4);
    if (tk.drive) {
      if (hero.climb || hero.fly || hero.passenger || hero.carrying || p.y < -6) { const c = !!hero.carrying; tankOut(hero, save); if (c) ev.say = '🚜 С яйцом — пешком!<small>танк подождёт тут</small>'; }
      else {
        pushWide(p);
        hero.swim = false; hero.dive = false;
        if (tk.want !== null) { tk.aim = dampAngle(tk.aim, tk.want, 14, dt); if (Math.abs(angleDiff(tk.aim, tk.want)) < 0.05 && tk.kick <= 0) tk.want = null; } else tk.aim = dampAngle(tk.aim, cam.yaw + Math.PI, 6, dt);
        tk.M.g.position.copy(p); tk.M.g.rotation.y = tk.face = hero.face;
        poseTank(tk.M, dt, { a: angleDiff(hero.face, tk.aim), speed: hero.speed, t: tk.t, sea: !!hero.inSea, kick: tk.kick });
        if (hero.speed > 3 && Math.random() < dt * 5) puff(hero.inSea ? '💦' : '💨', V3(p.x - Math.sin(hero.face) * 2.4, p.y + 0.4, p.z - Math.cos(hero.face) * 2.4), { size: 0.7, rise: 0.5, life: 0.6 });
        if (pl && active) for (const t of pl.towers) if (t.t <= 0 && near(p, t.x, t.z, 3)) boomCubes(t, p, ev);
      }
    }
  }
  if (!active || !pl) return ev;
  updateRobots(dt, p, ev);
  for (const t of pl.towers) if (t.t > 0) {
    t.t -= dt; const back = t.t < 1.6;
    for (const c of t.cubes) {
      if (back) { const k = Math.min(1, dt * 6); c.m.position.lerp(c.home, k); c.m.rotation.x *= 1 - k; c.m.rotation.z *= 1 - k; if (t.t <= 0) { c.m.position.copy(c.home); c.m.rotation.set(0, 0, 0); } }
      else { c.v.y -= 20 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.sp.x * dt; c.m.rotation.z += c.sp.z * dt; if (c.m.position.y < 0.58) { c.m.position.y = 0.58; c.v.y = Math.abs(c.v.y) * 0.45; c.v.x *= 0.7; c.v.z *= 0.7; c.sp.multiplyScalar(0.6); } }
    }
  }
  return ev;
}
function updateRobots(dt, p, ev) {
  const mx = (FIELD.x0 + FIELD.x1) / 2 + 3, mz = (FIELD.z0 + FIELD.z1) / 2;
  if (pl.party > 0 && (pl.party -= dt) <= 0) { pl.party = 0; pl.rainT = 5; }                     // после танцев — тучка-душ
  if (pl.rainT > 0) {
    if (!pl.cloud) { const c = group(pl.g, mx, 9, mz); c.userData.dynamic = true; for (const [x, z, s] of [[0, 0, 5], [4, 1, 3.6], [-4, -1, 3.8], [1, 3, 3.2]]) box(c, s, 1.8, s * 0.8, 0xeaf2ff, x, 0, z, { shadow: false }); pl.cloud = c; ev.sfx.push('bubbles'); }
    pl.rainT -= dt; const T5 = 5 - pl.rainT; pl.cloud.position.y = 9 - Math.sin(Math.min(1, T5) * 1.57) * 1.5;
    for (const r of pl.robots) if (Math.random() < dt * 5) puff(Math.random() < 0.5 ? '🫧' : '💧', r.r.position.clone().setY(4), { size: 0.6, rise: -2.4, life: 1 });
    if (pl.rainT <= 0) { pl.rainT = 0; pl.g.remove(pl.cloud); pl.cloud = null; for (const r of pl.robots) { r.color = null; r.M.color.setHex(CLEAN); r.joy = 1; } ev.say = '🫧 Роботы умылись и снова белые<small>можно раскрасить по-новому</small>'; }
  }
  for (const r of pl.robots) {
    r.t += dt; const q = r.r.position, d = Math.hypot(p.x - q.x, p.z - q.z); let sp = 0;
    if (pl.party > 0) { const a = r.i / 6 * Math.PI * 2 + (9 - pl.party) * 0.6; r.to = { x: mx + Math.cos(a) * 5, z: mz + Math.sin(a) * 5 }; }   // хоровод
    if (r.joy > 0) r.joy -= dt;
    if (r.joy <= 0 || pl.party > 0) {
      if (r.to) { const dx = r.to.x - q.x, dz = r.to.z - q.z, L = Math.hypot(dx, dz); if (L < 0.3) { if (!pl.party) { r.to = null; r.wait = 1.5 + Math.random() * 3; } } else { sp = pl.party ? Math.min(7, L * 3) : 2; const s = Math.min(L, sp * dt); q.x += dx / L * s; q.z += dz / L * s; r.face = Math.atan2(dx, dz); } }
      else if (d < 9) { r.face = Math.atan2(p.x - q.x, p.z - q.z); if ((r.hi -= dt) <= 0) { r.hi = 6 + Math.random() * 5; r.wave = 1.6; } }   // герой рядом — стоит и машет
      else if ((r.wait -= dt) <= 0) { let x, z; do { x = FIELD.x0 + 9 + Math.random() * (FIELD.x1 - FIELD.x0 - 14); z = FIELD.z0 + 5 + Math.random() * (FIELD.z1 - FIELD.z0 - 10); } while (pl.towers.some(t => near({ x, z }, t.x, t.z, 4))); r.to = { x, z }; }
    }
    if (d < 1.6 && d > 0.01 && !pl.party) { q.x -= (p.x - q.x) / d * (1.6 - d); q.z -= (p.z - q.z) / d * (1.6 - d); }      // вежливо отходит, не мешает
    r.r.rotation.y = r.joy > 0 ? r.r.rotation.y + dt * 6 : dampAngle(r.r.rotation.y, r.face, 7, dt);
    const j = r.joy > 0 ? Math.abs(Math.sin(r.t * 9)) : 0; r.b.position.y = 1.15 + j * 0.5 + Math.sin(r.t * 2.4) * 0.04; r.b.rotation.z = Math.sin(r.t * (sp ? 9 : 2)) * (sp ? 0.09 : 0.03);
    r.wave = Math.max(0, (r.wave || 0) - dt);
    r.arms[0].rotation.z = r.joy > 0 ? -2.4 + Math.sin(r.t * 14) * 0.5 : -0.15; r.arms[1].rotation.z = r.joy > 0 || r.wave > 0 ? 2.4 + Math.sin(r.t * 14) * 0.5 : 0.15;
    r.feet.forEach((f, i) => { f.position.z = 0.1 + (sp ? Math.sin(r.t * 9 + i * Math.PI) * 0.3 : 0); });
    const bl = r.t % 4 < 0.12 ? 0.1 : 1; for (const e of r.eyes) e.scale.y = 0.24 * bl;
    r.big = Math.max(0, r.big - dt); const s = 1 + Math.min(1, r.big) * 0.45; r.r.scale.setScalar(r.r.scale.x + (s - r.r.scale.x) * Math.min(1, dt * 6));
    r.l.visible = d < 22;
  }
  if (!pl.said.hello && p.x < FIELD.x1 + 4 && p.x > FIELD.x0 && p.z > FIELD.z0 - 4 && p.z < FIELD.z1 + 4) { pl.said.hello = 1; ev.say = armySave(pl.save).rank ? '🤖 Болтик: «Привет! Мы такие белые и скучные…»<small>раскрась нас! жми 🎨 — шарик сам долетит</small>' : '🤖 Болтик: «Привет! Поиграем в краски?»<small>сначала запишись у командира Пряника на плацу 🪖</small>'; }
}
export const _pl = () => ({ pl, fx, tk });                            // для проверок
