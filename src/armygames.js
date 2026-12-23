// Лагерь юных солдат 🙈💦 — прятки в роще и водная битва. Проиграть нельзя, времени нет, никто не пугает.
//   🔎 Я ищу: солдаты прячутся в кустах и хихикают — подошёл поближе, выскакивают «Нашёл!».
//   🌿 Я прячусь: герой становится кустиком, Болтик и Гаечка смешно ищут не там, поливают кустик — и сдаются.
//   💦 Водная битва с Утятами: шарики с водой, все хохочут; где капнуло — вырос цветок; все мокрые — арка-триколор, победили ВСЕ.
//      Вдвоём по сети можно обливать друг друга с мамой. 🛏️ Из подушек строится крепость, на больших подушках — прыгают.
import { T, group, scene, box, mat, dampAngle, angleDiff } from './engine.js';
import { tree, addCollider, solid, onLevelReset } from './world.js';
import { makeLabel, puff, confetti, arc } from './fx.js';
import { animateHero } from './hero.js';
import { GROVE, WATER, RAINBOW, RUS, tricolor, WOOD, armySave, star, label, sign, near, floorAt, V3 } from './armycore.js';
import { MEN, manModel, squadHide, squadNear, squadCheer } from './armysquad.js';
import { robot, bits, NAMES, _pl } from './armyplay.js';

let w = null, gm = null, bs = null, balls = [];                      // мир (сектор), игра в прятки, кустик на герое, шарики с водой
onLevelReset(() => { w = gm = bs = null; balls = []; });
const inBox = (p, b, m = 0) => p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m;
export const inGrove = p => inBox(p, GROVE), inWater = p => inBox(p, WATER);
const rnd = a => a[Math.floor(Math.random() * a.length)];

// ================= постройка =================
function bushMesh(p, s = 1, berries = 0xff5a7a) {
  const g = group(p); g.userData.dynamic = true;
  for (const [x, y, z, a, h, c] of [[0, 0.75, 0, 2.3, 1.2, 0x3f9a3a], [0, 1.5, 0, 1.75, 0.7, 0x4fb046], [0.7, 0.6, 0.5, 1.2, 1, 0x4fb046], [-0.7, 0.65, -0.4, 1.3, 1.1, 0x378a34], [-0.5, 1.2, 0.6, 0.9, 0.8, 0x5cc050]]) box(g, a * s, h * s, a * s, c, x * s, y * s, z * s);
  for (const [x, y, z] of [[0.6, 1.2, 1.16], [-0.3, 0.8, 1.17], [0.2, 1.7, 0.9], [1.17, 0.9, 0.1], [-1.2, 1, -0.2], [0.3, 0.5, 1.17]]) box(g, 0.17, 0.17, 0.17, berries, x * s, y * s, z * s, { shadow: false });
  return g;
}
// кустик, который ходит: внутри герой, видны глазки и ботинки
export function makeBush(parent) {
  const g = group(parent); g.userData.dynamic = true;
  for (const [x, y, z, a, h, c] of [[0, 1.35, 0, 1.75, 1.7, 0x3f9a3a], [0, 2.45, 0, 1.45, 0.9, 0x4fb046], [0.55, 1.2, 0.35, 1.1, 1.2, 0x5cc050], [-0.6, 1.3, -0.2, 1.15, 1.3, 0x378a34], [0, 3.05, 0, 1.2, 0.5, 0x5cc050]]) box(g, a, h, a, c, x, y, z);
  for (const s of [-1, 1]) { box(g, 0.34, 0.38, 0.08, 0xffffff, s * 0.27, 2.4, 0.74, { shadow: false }); box(g, 0.17, 0.2, 0.06, 0x2b2b33, s * 0.25, 2.38, 0.79, { shadow: false }); }
  for (const [x, y, z] of [[0.5, 1.7, 0.93], [-0.4, 1.2, 0.9], [0.1, 0.8, 0.9], [-0.55, 1.9, 0.89]]) box(g, 0.17, 0.17, 0.17, 0xff5a7a, x, y, z, { shadow: false });
  const f = group(g, 0.35, 3.4, 0.1); for (const [a, b] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) box(f, 0.18, 0.12, 0.18, 0xffffff, a, 0, b, { shadow: false }); box(f, 0.16, 0.16, 0.16, 0xffd23f, 0, 0.03, 0, { shadow: false });
  return g;
}
const SPOTS = [[-184, 211], [-175, 215], [-167, 210], [-161, 217], [-183, 223], [-172, 225], [-162, 229], [-185, 234], [-175, 238], [-161, 239]];
function buildGrove(g) {
  const G = GROVE; box(g, G.x1 - G.x0, 0.05, G.z1 - G.z0, 0x86cf62, (G.x0 + G.x1) / 2, 0.03, (G.z0 + G.z1) / 2, { shadow: false });
  w.spots = SPOTS.map(([x, z], i) => { const b = bushMesh(g, 1.05 + (i % 3) * 0.1, [0xff5a7a, 0x9b6bff, 0xffd23f][i % 3]); b.position.set(x, 0, z); b.rotation.y = i * 1.1; return { x, z, b, sh: 0 }; });   // кусты мягкие: в них можно зайти
  [[-180, 217, 1], [-169, 219, 1.2], [-179, 229, 1.1], [-167, 233, 1], [-187, 217, 0.9], [-168, 241, 1], [-181, 241, 1.1], [-159, 222, 0.9]].forEach(([x, z, s], i) => tree(g, x, z, s, 0, i % 3 ? 'oak' : 'birch'));
  for (const [x, z] of [[-177.5, 221], [-164.5, 224.5], [-171, 232]]) { solid(g, 1.3, 1.2, 1.3, 0xb5763a, x, 0, z, { studs: false }); box(g, 1.36, 0.16, 1.36, WOOD, x, 1.2, z); }   // ящики
  const m = [0xff5a4a, 0xffffff]; for (const [x, z] of [[-173, 210], [-186, 228], [-164, 236]]) { box(g, 0.3, 0.5, 0.3, 0xfff3dc, x, 0.25, z); box(g, 0.8, 0.35, 0.8, m[0], x, 0.62, z); box(g, 0.2, 0.05, 0.2, m[1], x + 0.18, 0.82, z - 0.1, { shadow: false }); }   // мухоморчики
  sign(g, -156, 219, '🙈 Роща для пряток', '#c8ffb0');
}
const DUCKS = [['Утя', 0xffd93b], ['Капелька', 0xff9ac8], ['Лейкин', 0x7fd84a], ['Бульк', 0xff9a3a]];
const MZ = (WATER.z0 + WATER.z1) / 2, OUR = -108, THEIR = -135;
function pillow(g, x, y, z, c, wx = 1.2, wz = 2.1) { const m = group(g, x, y, z); box(m, wx, 0.72, wz, c, 0, 0, 0); box(m, wx * 0.8, 0.9, wz * 0.84, c, 0, 0, 0); box(m, wx * 0.5, 0.94, wz * 0.3, 0xffffff, 0, 0, 0, { shadow: false }); return m; }
const SOFT = [0xf4f6fa, 0x5f8fe8, 0xe8605a, 0xb8dcff, 0xffe08a];
const colOf = (x, y, z, wx = 1.2, wz = 2.1) => addCollider({ x0: x - wx / 2, x1: x + wx / 2, y0: y - 0.45, y1: y + 0.45, z0: z - wz / 2, z1: z + wz / 2 });
function buildWater(g, save) {
  const W = WATER; box(g, W.x1 - W.x0, 0.05, W.z1 - W.z0, 0x9fe27a, (W.x0 + W.x1) / 2, 0.03, MZ, { shadow: false });
  box(g, 3, 0.06, 14, 0xe0c48a, -92, 0.04, 223, { shadow: false }); box(g, 9, 0.06, 3, 0xe0c48a, -94, 0.04, 229.5, { shadow: false });
  const pud = new T.Mesh(new T.CylinderGeometry(5, 5, 0.06, 26), mat(0x6fc8ff)); pud.position.set(-121.5, 0.06, MZ); g.add(pud); const pud2 = new T.Mesh(new T.CylinderGeometry(3.6, 3.6, 0.06, 24), mat(0x9fe0ff)); pud2.position.set(-121.5, 0.075, MZ); g.add(pud2);
  // крепость Утят стоит сразу, свою строим сами
  for (let i = 0; i < 5; i++) { pillow(g, THEIR, 0.45, MZ + (i - 2) * 2.2, SOFT[i]); colOf(THEIR, 0.45, MZ + (i - 2) * 2.2); }
  const slots = []; for (let i = 0; i < 5; i++) slots.push([OUR, 0.45, MZ + (i - 2) * 2.2, 0]); for (const s of [-1, 1]) slots.push([OUR + 1.6, 0.45, MZ + s * 6, 1]); for (let i = 0; i < 5; i++) slots.push([OUR, 1.35, MZ + (i - 2) * 2.2, 0]);
  w.pil = slots.map(([x, y, z, side], i) => { const a = side ? [2.1, 1.2] : [1.2, 2.1], m = pillow(g, x, y, z, SOFT[(i * 2) % 5], ...a), c = colOf(x, y, z, ...a); m.userData.dynamic = true; m.visible = false; c.off = true; return { m, c, at: V3(x, y, z) }; });
  w.n = armySave(save).got.fort ? slots.length : 4; for (let i = 0; i < w.n; i++) { w.pil[i].m.visible = true; w.pil[i].c.off = false; }
  w.flag = group(g, OUR + 1.2, 0, MZ); w.flag.userData.dynamic = true; box(w.flag, 0.12, 4.4, 0.12, 0xe8ecf0, 0, 2.2, 0); tricolor(w.flag, 0, 3.75, 0.92, 1.8, 1.2, true); w.flag.visible = w.n >= slots.length;
  for (let i = 0; i < 5; i++) pillow(g, -100 + (i % 2) * 1.5, 0.45 + (i > 3 ? 0.9 : 0), 240 + (i % 3 === 2 ? 1.6 : 0) - (i > 3 ? 0.5 : 0), SOFT[i], 1.4, 1.6);        // запас подушек
  w.jump = [226.5, MZ, 238].map((z, i) => { const m = group(g, -101.5, 0.25, z); m.userData.dynamic = true; box(m, 2.7, 0.45, 2.7, SOFT[i], 0, 0, 0); box(m, 2.2, 0.55, 2.2, 0xffffff, 0, 0, 0); box(m, 1.6, 0.58, 1.6, SOFT[i], 0, 0, 0); addCollider({ x0: -102.8, x1: -100.2, y0: 0, y1: 0.5, z0: z - 1.3, z1: z + 1.3 }); return { m, x: -101.5, z, k: 0 }; });
  for (const [x, z] of [[-111, 225], [-111, 240], [-138, 225], [-138, 240]]) { solid(g, 1.7, 0.7, 1.7, 0x3fa7ff, x, 0, z, { studs: false }); for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.SphereGeometry(0.36, 10, 8), mat(RAINBOW[i])); b.position.set(x + [-0.4, 0.4, 0, -0.35, 0.35][i], 0.9 + (i === 2 ? 0.3 : 0), z + [-0.35, -0.3, 0, 0.4, 0.4][i]); g.add(b); } }   // тазы с шариками
  w.ducks = DUCKS.map(([name, c], i) => {
    const { g: q, m } = manModel({ ...MEN[(i + 2) % MEN.length].look, shirt: c, pants: 0x3fa7ff, shoes: 0xffffff, sole: 0xd8d8d8 }, { hat: 'beanie' }); g.add(q); q.scale.setScalar(0.86);
    const z = MZ + (i - 1.5) * 2.5, l = makeLabel(2.8, 0.7); l.position.y = 3.6; q.add(l); l.userData.set('🐤 ' + name, { color: '#fff6c0' }); q.position.set(THEIR - 2.4, 0, z);
    return { i, g: q, m, l, z, z0: z, face: Math.PI / 2, wet: 0, joy: 0, t: i * 1.3 };
  });
  const rb = group(g, -121.5, -1, MZ); rb.rotation.y = Math.PI / 2; rb.userData.dynamic = true; RUS.forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(15 - i * 1.5, 0.76, 6, 36, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 })); rb.add(m); }); rb.visible = false; w.rb = rb;
  label(-122, 8, MZ, '💦 Водная битва', '#bfe8ff', 6, 1.5); sign(g, -96.5, 226, '💦 Водная битва', '#bfe8ff');
}
export function buildGames(g, save) { w = { g, save, flowers: [], party: 0, on: 0, duckT: 0, manT: 0, cool: 0, said: {}, c: 0 }; buildGrove(g); buildWater(g, save); }

// ================= 🌿 кустик =================
export function toggleBush(hero) { hero.bush = !hero.bush; puff('🍃', hero.pos.clone().setY(hero.pos.y + 2), { size: 1.2 }); return hero.bush; }
function updateBush(dt, hero) {
  if (hero.bush && (hero.tank || hero.heli || hero.chute || hero.fly || hero.passenger || hero.climb || hero.inSea || hero.carrying || hero.mounted)) hero.bush = false;
  if (!hero.bush) { if (bs) { scene.remove(bs); bs = null; } return; }
  if (!bs) bs = makeBush(scene);
  const t = performance.now() / 1000; bs.position.copy(hero.pos); bs.rotation.y = hero.face; bs.rotation.z = hero.speed > 1 ? Math.sin(t * 13) * 0.09 : Math.sin(t * 1.5) * 0.015; if (hero.speed > 1) bs.position.y += Math.abs(Math.sin(t * 13)) * 0.12;
  if (hero.speed > 3 && Math.random() < dt * 4) puff('🍃', hero.pos.clone().setY(hero.pos.y + 1.5), { size: 0.6, rise: 0.3 });
}

// ================= 🙈 прятки =================
export const hiding = () => gm?.mode || null;
export function startSeek(hero) {                                     // ищет герой
  stopHide(hero); squadHide(true);
  const sp = [...w.spots].sort(() => Math.random() - 0.5).filter(s => !near(hero.pos, s.x, s.z, 7)).slice(0, 4);
  gm = { mode: 'seek', t: 0, gig: 2.5, end: 0, men: sp.map((s, i) => { const M = MEN[i], { g, m } = manModel(M.look); g.scale.setScalar(0.92); g.position.set(s.x, -0.1, s.z); const l = makeLabel(3, 0.75); l.position.y = 3.6; l.visible = false; g.add(l); l.userData.set(M.name, { color: '#e8ffd0' }); return { g, m, l, s, name: M.name, found: false, joy: 0, face: Math.random() * 6 }; }) };
}
const COUNT = ['🙈 Раз… два… три…', '🙈 …четыре… пять…', '🙈 …шесть… семь…', '🙈 …семь с половинкой…', '🙈 …восемь… не спеши!', '🙈 …девять… ещё не десять…'];
const HMM = ['🤔 Тут? Не-а…', '👀 Может, под грибочком?', '🤖 Ау-у! Где же ты?', '🐞 Ой, божья коровка!', '🤔 Это не ты… это ящик', '🎵 Ля-ля-ля, ищем-ищем'];
export function startHide(hero) {                                     // прячется герой
  stopHide(hero); hero.bush = true;
  const P = _pl().pl; for (const i of [0, 1]) if (P?.robots[i]) P.robots[i].r.visible = false;
  gm = { mode: 'hide', phase: 'count', t: 0, still: 0, wob: 0, bots: [0, 1].map(i => { const r = robot(scene, -157.5, 214 + i * 2.6, i); r.face = Math.PI / 2; r.say = ''; r.wait = 0; r.n = 0; r.l.scale.set(5.2, 1.3, 1); r.l.position.y = 3.7; return r; }) };
}
export function stopHide(hero) {
  if (!gm) return; for (const m of gm.men || []) scene.remove(m.g); for (const r of gm.bots || []) scene.remove(r.r);
  if (gm.mode === 'hide') hero.bush = false; squadHide(false); const P = _pl().pl; for (const i of [0, 1]) if (P?.robots[i]) P.robots[i].r.visible = true; gm = null;
}
// 🌿 во время игры: выпрыгнуть из кустика
export function popOut(hero, save, ev) {
  if (gm?.mode !== 'hide' || gm.phase === 'fun') return; hero.bush = false; puff('🍃', hero.pos.clone().setY(hero.pos.y + 2), { size: 1.6 });
  if (gm.phase === 'count') { stopHide(hero); ev.say = '🌿 Хорошо, поиграем потом'; return; }
  gm.phase = 'fun'; gm.t = 0; const s = star(save, 'hide'); ev.save = true; ev.big = !!s; ev.sfx.push('fanfare', 'boing'); confetti(hero.pos.clone().setY(hero.pos.y + 3), 70); squadCheer('🎉');
  for (const r of gm.bots) { r.joy = 6; r.l.userData.set('😂 Так ты был кустиком?!'.replace('был', ev.mama ? 'была' : 'был'), { color: '#ffe14d' }); }
  ev.say = `🌿 Ку-ку! А вот и я!<small>Болтик: «Мы тебя даже поливали!»${s ? ' · ' + s : ''}</small>`;
}
function walkBot(r, dt, tx, tz, sp) {
  const q = r.r.position, dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); r.t += dt; let go = 0;
  if (d > 0.3 && sp) { go = 1; const s = Math.min(d, sp * dt); q.x += dx / d * s; q.z += dz / d * s; r.face = Math.atan2(dx, dz); }
  if (r.joy > 0) r.joy -= dt; const j = r.joy > 0 ? Math.abs(Math.sin(r.t * 9)) : 0;
  r.r.rotation.y = r.joy > 0 ? r.r.rotation.y + dt * 5 : dampAngle(r.r.rotation.y, r.face, 7, dt); r.b.position.y = 1.15 + j * 0.5; r.b.rotation.z = Math.sin(r.t * (go ? 9 : 2)) * (go ? 0.1 : 0.03);
  r.arms[0].rotation.z = r.joy > 0 ? -2.4 + Math.sin(r.t * 14) * 0.5 : -0.15; r.arms[1].rotation.z = r.joy > 0 ? 2.4 + Math.sin(r.t * 14) * 0.5 : 0.15; r.feet.forEach((f, i) => { f.position.z = 0.1 + (go ? Math.sin(r.t * 9 + i * Math.PI) * 0.3 : 0); });
  return d;
}
function updateHide(dt, hero, save, ev) {
  for (const s of w.spots) { s.sh = Math.max(0, s.sh - dt); s.b.rotation.z = Math.sin(s.sh * 22) * Math.min(0.12, s.sh * 0.14); }
  if (!gm) return; const p = hero.pos; gm.t += dt;
  if (!inBox(p, GROVE, 34) || hero.heli || hero.fly || hero.tank) { stopHide(hero); return; }          // ушёл — ну и ладно, поиграем потом
  if (gm.mode === 'seek') {
    const left = gm.men.filter(m => !m.found);
    for (const m of gm.men) {
      const q = m.g.position;
      if (!m.found && near(p, q.x, q.z, 2.9)) {
        m.found = true; m.joy = 2.2; m.l.visible = true; m.s.sh = 1; ev.sfx.push('boing', 'collect'); puff('🎉', q.clone().setY(3.5), { size: 1.2 }); confetti(q.clone().setY(2), 24); const n = left.length - 1;
        ev.say = n ? `👋 Вот где ${m.name}!<small>осталось найти: ${n} · прислушайся, кто хихикает</small>` : ''; m.to = { x: q.x + (p.x - q.x) * 0.6 + 1.6, z: q.z + (p.z - q.z) * 0.6 + 1.2 };
        if (!n) { gm.end = 6; const s = star(save, 'hide'); ev.save = true; ev.big = !!s; ev.sfx.push('fanfare'); for (const x of gm.men) x.joy = 6; ev.say = `🙈 Все нашлись! Отлично поиграли!<small>${s || 'сыграем ещё?'}</small>`; }
      }
      if (m.found) q.y += (0 - q.y) * Math.min(1, dt * 8);
      let sp = 0; if (m.found && m.joy <= 0 && m.to) { const dx = m.to.x - q.x, dz = m.to.z - q.z, d = Math.hypot(dx, dz); if (d > 0.3) { sp = 4; q.x += dx / d * 4 * dt; q.z += dz / d * 4 * dt; } }
      if (m.joy > 0) { m.joy -= dt; m.face += dt * 6; } else m.face = dampAngle(m.face, Math.atan2(p.x - q.x, p.z - q.z), 6, dt);
      m.g.rotation.y = m.face; animateHero(m.m, dt, { speed: sp, maxSpeed: 9 }); if (m.joy > 0) m.m.body.position.y = Math.abs(Math.sin(gm.t * 7)) * 0.45;
    }
    if (left.length && (gm.gig -= dt) <= 0) {                           // хихикает тот, кто ближе; чем дольше ищем — тем чаще
      gm.gig = Math.max(1.6, 3.6 - gm.t / 40); const m = left.sort((a, b) => a.g.position.distanceTo(p) - b.g.position.distanceTo(p))[0], d = m.g.position.distanceTo(p); m.s.sh = 0.9; ev.sfx.push('pop');
      puff(rnd(['🤭', '😆', '🤫']), m.g.position.clone().setY(3.4), { size: 1 + Math.min(2, d / 14), rise: 1, life: 1.8 });
    }
    if (gm.end && (gm.end -= dt) <= 0) stopHide(hero);
    return;
  }
  // прячется герой: роботы никогда не находят
  const say = (r, t) => { if (r.say !== t) { r.say = t; r.l.userData.set(t, { color: '#ffffff' }); } };
  for (const r of gm.bots) r.l.visible = true;
  if (gm.phase === 'count') {                                            // считают до десяти; замер раньше — раньше и пойдут. Идут всегда, даже если кустик стоит прямо у них под носом: всё равно не узнают
    const home = inBox(p, GROVE, 5); if (!home) gm.t = Math.min(gm.t, 9);   // ушёл из рощи — подождут, пока вернётся
    gm.bots.forEach((r, i) => { r.face = Math.PI / 2; walkBot(r, dt, r.r.position.x, r.r.position.z, 0); r.arms[0].rotation.z = -2.7; r.arms[1].rotation.z = 2.7; say(r, !home ? '🙈 Прячься в роще — мы подождём' : i ? '🙈 Чур, не подглядываю!' : COUNT[Math.min(COUNT.length - 1, Math.floor(gm.t / 2.2))]); });
    gm.still = home && hero.speed < 0.5 ? gm.still + dt : 0;
    if (home && (gm.still > (near(p, -157.5, 215, 4) ? 6 : 2.2) || gm.t > 14)) { gm.phase = 'look'; gm.t = 0; ev.sfx.push('bell'); for (const r of gm.bots) { say(r, '🔎 Иду искать!'); r.route = [...w.spots].filter(s => !near(p, s.x, s.z, 6)).sort(() => Math.random() - 0.5).slice(0, 2); r.wait = 0.8; } ev.say = '🤫 Тс-с! Ищут!<small>стой тихо — ты теперь кустик · надоело прятаться — жми 🌿</small>'; }
    return;
  }
  if (gm.phase === 'look') {
    if (hero.speed > 2 && (gm.wob -= dt) <= 0) { gm.wob = 5; const r = gm.bots.sort((a, b) => a.r.position.distanceTo(p) - b.r.position.distanceTo(p))[0]; say(r, '😄 Ой, кустик гуляет? Показалось!'); r.wait = 1.6; ev.sfx.push('boing'); }
    let done = 0;
    for (const [i, r] of gm.bots.entries()) {
      if (r.wait > 0) { r.wait -= dt; walkBot(r, dt, r.r.position.x, r.r.position.z, 0); if (r.fin) { r.face = Math.atan2(p.x - r.r.position.x, p.z - r.r.position.z); if (Math.random() < dt * 6) puff(rnd(['💧', '💦', '🌸']), p.clone().add(V3((Math.random() - 0.5) * 1.6, 3.6, (Math.random() - 0.5) * 1.6)), { size: 0.6, rise: -1.6, life: 1 }); if (r.wait <= 0) r.done = true; } if (r.done) done++; continue; }
      if (r.done) { done++; walkBot(r, dt, r.r.position.x, r.r.position.z, 0); continue; }
      const T0 = r.route[0], tx = T0 ? T0.x + 2 : p.x + (i ? 2.4 : -2.4), tz = T0 ? T0.z : p.z + 1.6, d = walkBot(r, dt, tx, tz, 4.2);
      if (d < 0.6) { if (T0) { r.route.shift(); T0.sh = 0.8; r.wait = 1.8; say(r, rnd(HMM)); ev.sfx.push('pop'); } else { r.fin = true; r.wait = 3.2; say(r, i ? '💧 Полью его водичкой' : '😍 Какой красивый кустик!'); ev.sfx.push('bubbles'); } }
    }
    if (done === 2 || gm.t > 45) { gm.phase = 'give'; gm.t = 0; for (const r of gm.bots) say(r, '🏳️ Сдаёмся! Где же ты?'); ev.say = '🏳️ Роботы сдаются! Не нашли!<small>жми 🌿 — выпрыгни из кустика</small>'; ev.sfx.push('star'); }
    return;
  }
  for (const r of gm.bots) { r.face = Math.atan2(p.x - r.r.position.x, p.z - r.r.position.z); walkBot(r, dt, r.r.position.x, r.r.position.z, 0); }
  if (gm.phase === 'give' && gm.t > 9) popOut(hero, save, ev);
  else if (gm.phase === 'fun' && gm.t > 6.5) stopHide(hero);
}

// ================= 💦 вода =================
function toss(from, to, who, hit = null, color = rnd(RAINBOW)) {
  const tt = Math.max(0.45, Math.min(1.4, from.distanceTo(to) / 17)), m = new T.Mesh(new T.SphereGeometry(0.34, 12, 9), new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.2 })); m.position.copy(from); m.castShadow = true; scene.add(m);
  box(m, 0.14, 0.14, 0.14, 0xffffff, 0, 0.36, 0, { shadow: false });
  balls.push({ m, from: from.clone(), v: to.clone().sub(from).divideScalar(tt).add(V3(0, 8 * tt, 0)), t: 0, tt, who, hit });
}
export function throwWater(hero, cam, mate, send) {
  if (!w || w.cool > 0) return false; w.cool = 0.35; w.on = 14;
  const A = cam.yaw + Math.PI, p = hero.pos, from = p.clone().add(V3(0, 2.4, 0)); let best = null, bs1 = 1e9;
  const list = w.ducks.map(d => ({ d, p: d.g.position.clone().setY(1.3), k: d.wet >= 3 ? 14 : 0 })); if (mate) list.push({ mate: true, p: mate.clone().setY(mate.y + 1.4), k: -4 });
  for (const t of list) { const dx = t.p.x - p.x, dz = t.p.z - p.z, d = Math.hypot(dx, dz), da = Math.abs(angleDiff(Math.atan2(dx, dz), A)); if (d > 42 || da > 0.65) continue; const s = da * 28 + d * 0.4 + t.k; if (s < bs1) { bs1 = s; best = t; } }
  const to = best ? best.p : V3(p.x + Math.sin(A) * 13, 0.1, p.z + Math.cos(A) * 13); hero.face = Math.atan2(to.x - p.x, to.z - p.z); hero.model.root.rotation.y = hero.face;
  toss(from, to, 'me', best); send?.({ t: 'aw', f: from.toArray().map(v => +v.toFixed(1)), o: to.toArray().map(v => +v.toFixed(1)) }); return true;
}
export function mateWater(m) { if (m?.t !== 'aw' || !Array.isArray(m.f) || !Array.isArray(m.o)) return false; toss(V3(...m.f), V3(...m.o), 'mate'); return true; }   // шарик второго игрока
function flower(x, z) {
  if (!w || !inBox({ x, z }, WATER) || near({ x, z }, -121.5, MZ, 5.5) || floorAt(x, z, 1) > 0.2) return;
  const g = group(w.g, x, 0, z), h = 0.5 + Math.random() * 0.5, c = RAINBOW[w.c++ % 7]; g.userData.dynamic = true; box(g, 0.1, h, 0.1, 0x3f9a3a, 0, h / 2, 0, { shadow: false }); for (const [a, b] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) box(g, 0.24, 0.14, 0.24, c, a, h, b, { shadow: false }); box(g, 0.2, 0.2, 0.2, 0xffe14d, 0, h + 0.04, 0, { shadow: false });
  g.scale.setScalar(0.01); w.flowers.push({ g, t: 0 }); if (w.flowers.length > 28) w.g.remove(w.flowers.shift().g);
}
function land(b, hero, save, ev) {
  const p = b.m.position; bits(p, [0x6fc8ff, 0xbfe8ff, 0xffffff], 9); for (let i = 0; i < 2; i++) puff('💦', p.clone().add(V3(Math.random() - 0.5, 0.4, Math.random() - 0.5)), { size: 1, rise: 0.8, life: 0.7 });
  if (near(p, hero.pos.x, hero.pos.z, 45)) ev.sfx.push('splash');
  if (b.who !== 'me' && near(p, hero.pos.x, hero.pos.z, 1.9) && Math.abs(p.y - hero.pos.y) < 4) { hero.wetT = 5; puff('😂', hero.pos.clone().setY(hero.pos.y + 3.6), { size: 1.2 }); if (w && !w.said.wet) { w.said.wet = 1; ev.say = '😂 Ха-ха, мокро!<small>кидай шарик в ответ — все хохочут</small>'; } }
  const d = b.hit?.d;
  if (d) {
    d.joy = 1.3; puff(rnd(['😂', '🤣', '😆', '💙']), d.g.position.clone().setY(3.6), { size: 1.1 }); ev.sfx.push('boing');
    if (d.wet < 3 && ++d.wet === 3) { d.l.userData.set('💧 ' + DUCKS[d.i][0] + ' — как рыбка!', { color: '#bfe8ff' }); ev.sfx.push('bubbles'); }
    if (!w.party && w.ducks.every(q => q.wet >= 3)) {
      w.party = 12; w.on = 0; const s = star(save, 'water'); ev.save = true; ev.big = !!s; ev.sfx.push('fanfare'); squadCheer('💦'); for (const q of w.ducks) q.joy = 9; confetti(V3(-121.5, 4, MZ), 90); for (let i = 0; i < 12; i++) flower(WATER.x0 + 6 + Math.random() * 38, WATER.z0 + 2 + Math.random() * 17);
      ev.say = `🎉 Все мокрые — значит, все победили!<small>Утята: «Ура! Ещё разок?»${s ? ' · ' + s : ''}</small>`;
    }
  } else if (p.y < 1) flower(p.x, p.z);
}
export const canPillow = p => !!w && w.n < w.pil.length && near(p, OUR + 2, MZ, 10);
export function addPillow(hero, save, ev) {
  if (!canPillow(hero.pos) || w.cool > 0) return; w.cool = 0.5; const q = w.pil[w.n++], from = hero.pos.clone().setY(hero.pos.y + 3); q.m.visible = true; q.m.position.copy(from); ev.sfx.push('jump');
  arc(q.m, from, q.at, 0.6, 2, () => { q.c.off = false; puff('☁️', q.at.clone().setY(q.at.y + 0.8), { size: 1 }); });
  if (w.n === w.pil.length) { w.flag.visible = true; const s = star(save, 'fort'); ev.save = true; ev.big = !!s; ev.sfx.push('fanfare'); squadCheer('🏰'); confetti(V3(OUR, 4, MZ), 60); ev.say = `🏰 Подушечная крепость готова!<small>${s || 'мягче не бывает'} · прыгай на больших подушках!</small>`; }
  else if (!w.said.pil) { w.said.pil = 1; ev.say = `🛏️ Плюх! Мягкая!<small>ещё ${w.pil.length - w.n} — и крепость готова</small>`; }
}
function updateWater(dt, hero, save, ev) {
  const p = hero.pos; w.cool = Math.max(0, w.cool - dt); w.on = Math.max(0, w.on - dt); const here = inBox(p, WATER, 6);
  if (here && !w.said.hi) { w.said.hi = 1; ev.say = '💦 Утята зовут на водную битву!<small>жми 💦 — шарик сам долетит · 🛏️ — строй крепость из подушек</small>'; }
  if (w.party > 0) { w.party -= dt; w.rb.visible = true; const k = Math.min(1, (12 - w.party) * 0.8, Math.max(0.01, w.party)); w.rb.scale.set(1, k, 1); if (w.party <= 0) { w.party = 0; w.rb.visible = false; for (const d of w.ducks) { d.wet = 0; d.l.userData.set('🐤 ' + DUCKS[d.i][0], { color: '#fff6c0' }); } } }
  for (const f of w.flowers) if (f.t < 1) { f.t = Math.min(1, f.t + dt * 1.6); f.g.scale.setScalar(Math.max(0.01, f.t)); }
  w.flag.rotation.y = Math.sin(performance.now() / 500) * 0.2;
  for (const j of w.jump) {                                              // большие подушки: прыг!
    if (hero.grounded && !hero.tank && !hero.heli && !hero.climb && p.y < 0.9 && Math.abs(p.x - j.x) < 1.4 && Math.abs(p.z - j.z) < 1.4) { hero.vel.y = 17; hero.grounded = false; j.k = 1; ev.sfx.push('boing'); puff('☁️', V3(j.x, 1, j.z), { size: 0.9 }); }
    j.k = Math.max(0, j.k - dt * 3); j.m.scale.y = 1 - Math.sin(j.k * 9) * j.k * 0.5;
  }
  for (const d of w.ducks) {
    d.t += dt; const q = d.g.position, play = w.on > 0 || w.party > 0; let sp = 0;
    if (play && d.joy <= 0) { const z = d.z0 + Math.sin(d.t * 1.1) * 1.8, dz = z - q.z; sp = Math.abs(dz) > 0.05 ? 3 : 0; q.z += Math.max(-3 * dt, Math.min(3 * dt, dz)); }
    if (d.joy > 0) { d.joy -= dt; d.face += dt * 6; } else d.face = dampAngle(d.face, near(p, q.x, q.z, 40) ? Math.atan2(p.x - q.x, p.z - q.z) : Math.PI / 2, 6, dt);
    d.g.rotation.y = d.face; animateHero(d.m, dt, { speed: sp, maxSpeed: 9 });
    if (d.joy > 0) { d.m.body.position.y = Math.abs(Math.sin(d.t * 7)) * 0.45; d.m.armL.rotation.x = d.m.armR.rotation.x = -2.6; } else if (here && !play && d.t % 6 < 1.6) { d.m.armR.rotation.x = -2.7; d.m.armR.rotation.z = Math.sin(d.t * 12) * 0.35; }
    if (d.wet && Math.random() < dt * d.wet) puff('💧', q.clone().add(V3(Math.random() - 0.5, 2.2, Math.random() - 0.5)), { size: 0.45, rise: -1.6, life: 0.8 });
    d.l.visible = near(p, q.x, q.z, 30);
  }
  if (w.on > 0 && here) {                                                // утята кидают в ответ — медленно и не очень метко; солдаты помогают
    if ((w.duckT -= dt) <= 0) { w.duckT = 1.5 + Math.random(); const d = rnd(w.ducks), a = Math.random() * 6.28, r = Math.random() * 3; if (d.joy <= 0) toss(d.g.position.clone().setY(2.5), V3(p.x + Math.cos(a) * r, p.y + 0.4, p.z + Math.sin(a) * r), 'duck'); }
    if ((w.manT -= dt) <= 0) { w.manT = 2.4; const M = squadNear(p, 16), dry = w.ducks.filter(d => d.wet < 3); if (M.length && dry.length) { const d = rnd(dry), m = rnd(M); toss(m.g.position.clone().setY(m.g.position.y + 2.5), d.g.position.clone().setY(1.3), 'man', { d }); } }
  }
}

// ================= раз в кадр =================
export function updateGames(dt, hero, save, active, ev) {
  updateBush(dt, hero);
  for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.t += dt; const t = Math.min(b.t, b.tt); b.m.position.copy(b.from).addScaledVector(b.v, t); b.m.position.y -= 8 * t * t; b.m.rotation.x += dt * 5; if (b.t >= b.tt) { if (w || !b.hit) land(b, hero, save, ev); scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); balls.splice(i, 1); } }
  if (hero.wetT > 0) { hero.wetT -= dt; if (Math.random() < dt * 5) puff('💧', hero.pos.clone().add(V3(Math.random() - 0.5, 2.3, Math.random() - 0.5)), { size: 0.5, rise: -1.8, life: 0.8 }); }
  if (!active || !w) { if (gm) stopHide(hero); return; }
  updateHide(dt, hero, save, ev); updateWater(dt, hero, save, ev);
}
export const _gm = () => ({ w, gm, balls });                          // для проверок
