// Лагерь юных солдат 🚁 — вертолёт и парашют (со звания капитана). Спокойно: ничего не ломается, упасть нельзя.
//   🚁 Вертолёт: держишь прыжок — вверх, отпустил — висит на месте, джойстик — куда лететь, 🛬 — сам мягко садится.
//   📦 Почта друзьям: над площадкой посылка сама прицепляется снизу; стрелка ведёт к другу; над кругом — кнопка 📦,
//      и посылка спускается на маленьком парашюте прямо в круг. Спешить некуда, промахнуться нельзя.
//   🪂 Парашют: с высоты — прыжок под бело-сине-красным куполом. Он раскрывается сразу; по дороге можно собрать звёздочки.
//      Вертолёт тем временем сам улетает домой на площадку.
import { T, group, scene, box, mat, damp, dampAngle, angleDiff } from './engine.js';
import { addCollider, removeColliders, onLevelReset } from './world.js';
import { makeLabel, puff, confetti } from './fx.js';
import { HELI, TARGET, RAINBOW, RUS, tricolor, armySave, star, near, floorAt, stepOut, pushWide, V3 } from './armycore.js';
import { squadCheer } from './armysquad.js';
import { TANK_COLORS } from './armyplay.js';

let hl = null, ch = null, job = null;                                 // вертолёт, парашют, посылка — живут вне секторов
onLevelReset(() => { hl = job = null; dropChute(); });

// ================= модель вертолёта =================
export function makeHeli(parent, color) {
  const g = group(parent), M = new T.MeshLambertMaterial({ color }), D = new T.MeshLambertMaterial({ color }); g.userData.dynamic = true;
  const own = (m, k = M) => { m.material = k; return m; };
  for (const s of [-1, 1]) { box(g, 0.2, 0.2, 4.4, 0x33363c, s * 1.15, 0.14, 0.2); for (const k of [-1, 1]) box(g, 0.14, 0.6, 0.14, 0x33363c, s * 1.05, 0.45, k); }
  own(box(g, 2.3, 1.1, 3.4, color, 0, 1.25, 0)); own(box(g, 1.9, 0.9, 1, color, 0, 1.15, 2.05)); own(box(g, 2.4, 0.2, 3.5, color, 0, 0.8, 0), D);
  for (const s of [-1, 1]) { own(box(g, 0.2, 0.5, 2.6, color, s * 1.08, 1.95, -0.1), D); box(g, 0.05, 0.5, 0.5, 0xffffff, s * 1.17, 1.35, -0.2, { shadow: false }).rotation.x = 0.785; }
  const glass = box(g, 1.9, 0.75, 0.1, 0x9fe8ff, 0, 2.05, 1.45); glass.rotation.x = -0.35;
  for (const s of [-1, 1]) { box(g, 0.42, 0.42, 0.08, 0xffffff, s * 0.48, 1.32, 2.56, { shadow: false }); box(g, 0.22, 0.24, 0.06, 0x2b2b33, s * 0.46, 1.3, 2.61, { shadow: false }); box(g, 0.1, 0.12, 0.06, 0xd8261a, s * 0.3, 0.98, 2.56, { shadow: false }); }   // глазки
  box(g, 0.56, 0.1, 0.06, 0xd8261a, 0, 0.92, 2.56, { shadow: false });                                                                                             // улыбка
  own(box(g, 0.62, 0.62, 3.4, color, 0, 1.55, -3.2)); own(box(g, 0.2, 1.5, 0.9, color, 0, 2.3, -4.7), D); box(g, 1.7, 0.12, 0.6, 0xffd23f, 0, 1.6, -4.4);
  for (const s of [-1, 1]) { const p = box(g, 0.14, 3.3, 0.14, 0x4a4f58, s * 1.08, 3.55, -0.5); p.rotation.z = s * 0.03; } box(g, 2.3, 0.18, 0.5, 0x4a4f58, 0, 5.2, -0.5); box(g, 0.3, 0.5, 0.3, 0x33363c, 0, 5.45, -0.3);
  const rot = group(g, 0, 5.72, -0.3); for (let i = 0; i < 2; i++) { const b = group(rot); b.rotation.y = i * Math.PI / 2; box(b, 8, 0.07, 0.4, 0x4a4f58); for (const s of [-1, 1]) box(b, 0.8, 0.08, 0.42, 0xffd23f, s * 3.7, 0, 0, { shadow: false }); }
  const disc = new T.Mesh(new T.CircleGeometry(4.1, 28), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; rot.add(disc);
  for (const s of [-1, 1]) tricolor(g, s * 0.115, 2.55, -4.7, 0.86, 0.72, true, 0.04);                        // флаг на хвосте
  const tail = group(g, 0.24, 2.7, -4.8); for (let i = 0; i < 2; i++) box(tail, 0.06, i ? 0.2 : 1.5, i ? 1.5 : 0.2, 0xe8ecf0, 0, 0, 0, { shadow: false });
  const set = c => { M.color.setHex(c); D.color.setHex(c).multiplyScalar(0.78); }; set(color);
  return { g, rot, disc, tail, spin: 0, setColor: set };
}
// k: 0 — стоит, 1 — летит
export function poseHeli(M, dt, k, speed = 0) {
  M.spin = damp(M.spin, k, 1.6, dt); M.rot.rotation.y += dt * M.spin * 22; M.tail.rotation.x += dt * M.spin * 26; M.disc.material.opacity = M.spin * 0.16;
  M.g.rotation.x = damp(M.g.rotation.x, k ? Math.min(0.16, speed * 0.009) : 0, 4, dt);
}
export const heliColor = save => TANK_COLORS[armySave(save).heli || 0][1];
export const recolorHeli = (save, i) => { armySave(save).heli = i; ensure(save).M.setColor(heliColor(save)); };
function ensure(save) {
  if (hl) return hl;
  hl = { M: makeHeli(scene, heliColor(save)), on: false, auto: null, down: false, cols: [], t: 0 }; hl.M.g.rotation.order = 'YXZ';
  park(HELI.x, 0.1, HELI.z, 0.5); return hl;
}
function park(x, y, z, face) {
  const G = hl.M.g; hl.on = false; hl.auto = null; hl.down = false; G.position.set(x, y, z); G.rotation.set(0, face, 0); hl.cols = [addCollider({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.9, z1: z + 1.9, y0: y, y1: y + 2.4 })];
}
export const heliNear = p => !!hl && !hl.on && !hl.auto && near(p, hl.M.g.position.x, hl.M.g.position.z, 6.6) && Math.abs(p.y - hl.M.g.position.y) < 3;
export const heliAway = () => !!hl && !hl.on && !hl.auto && !near(hl.M.g.position, HELI.x, HELI.z, 5);
export function heliHome(save) { ensure(save); if (hl.on) return; removeColliders(hl.cols); park(HELI.x, 0.1, HELI.z, 0.5); }
export function heliIn(hero, save, cam) {
  ensure(save); removeColliders(hl.cols); hl.cols = []; hl.on = true; hl.down = false; hero.heli = true; hero.heliDown = false; hero.vel.set(0, 0, 0);
  hero.pos.copy(hl.M.g.position); hero.face = hl.M.g.rotation.y; hero.model.root.rotation.y = hero.face; cam.dist = Math.max(cam.dist, 15);
}
const high = hero => hero.pos.y - floorAt(hero.pos.x, hero.pos.z, hero.pos.y);
function getOut(hero) { hero.heli = false; hero.heliDown = false; const p = hero.pos; park(p.x, p.y, p.z, hero.face); stepOut(hero, 3.2); hero.vel.set(0, 0, 0); }
// 🛬 на земле — выйти, в воздухе — мягко сесть (выйдет сам)
export function heliLand(hero) { if (hero.grounded) { getOut(hero); return 'out'; } hl.down = hero.heliDown = !hl.down; return hl.down ? 'down' : 'stay'; }
export const heliLook = hero => hero.heli && hl ? { c: +hl.M.g.userData.c || 0, k: 1 } : 0;

// ================= 🪂 парашют =================
export function makeChute(root) {
  const g = group(root), N = 9; g.userData.dynamic = true;
  for (let i = 0; i < N; i++) {                                         // купол-арка: белый, синий, красный
    const a = (i - (N - 1) / 2) * 0.26, b = box(g, 1.02, 0.24, 2.7, RUS[2 - Math.floor(i / 3)], Math.sin(a) * 3.6, 3.2 + Math.cos(a) * 3.6, 0); b.rotation.z = -a;
    if (i % 2 === 0) for (const z of [-1, 1]) { const x1 = Math.sin(a) * 3.5, y1 = 3.1 + Math.cos(a) * 3.5, x0 = Math.sign(a) * 0.35, y0 = 2.6, L = Math.hypot(x1 - x0, y1 - y0, z), c = box(g, 0.04, L, 0.04, 0xffffff, (x0 + x1) / 2, (y0 + y1) / 2, z / 2, { shadow: false }); c.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x1 - x0, y1 - y0, z).normalize()); }
  }
  return g;
}
function dropChute() { if (!ch) return; ch.g.parent?.remove(ch.g); for (const s of ch.stars) scene.remove(s.m); ch.hero.chute = false; ch = null; }
export const canJump = hero => !!hero.heli && high(hero) > 9 && hero.sea === undefined;
export function chuteJump(hero) {
  if (!canJump(hero)) return false;
  const p = hero.pos, alt = high(hero); hero.heli = false; hero.heliDown = false; hero.chute = true; hero.vel.set(0, 2, 0); hero.grounded = false;
  hl.on = false; hl.down = false; hl.auto = { up: Math.max(p.y + 6, 24) }; hl.M.g.position.y += 3;    // вертолёт сам летит домой
  ch = { hero, g: makeChute(hero.model.root), k: 0, stars: [], n: 0, t: 0 };
  const toT = Math.hypot(TARGET.x - p.x, TARGET.z - p.z), f = toT < 70 ? Math.atan2(TARGET.x - p.x, TARGET.z - p.z) : hero.face, N = Math.min(7, Math.floor(alt / 3.2)), step = Math.min(5, toT < 70 ? toT / (N + 1) : 4);
  for (let i = 1; i <= N; i++) {                                        // звёздочки — лесенкой вниз, к «яблочку»
    const y = p.y - i * (alt - 3) / (N + 1) + 1.6, w = Math.sin(i * 1.3) * 1.4, m = group(scene, p.x + Math.sin(f) * i * step + Math.cos(f) * w, y, p.z + Math.cos(f) * i * step - Math.sin(f) * w); m.userData.dynamic = true;
    for (let k = 0; k < 2; k++) { const b = box(m, 0.85, 0.85, 0.24, 0xffd93b, 0, 0, 0, { shadow: false }); b.rotation.z = k * 0.785; b.material = new T.MeshLambertMaterial({ color: 0xffd93b, emissive: 0x886600 }); }
    ch.stars.push({ m, t: i });
  }
  confetti(p.clone(), 40); return true;
}
function updateChute(dt, hero, save, ev) {
  if (!ch) { hero.chute = false; return; }
  ch.t += dt; ch.k = Math.min(1, ch.k + dt * 2.5); ch.g.scale.set(ch.k, 0.4 + 0.6 * ch.k, ch.k); ch.g.rotation.z = Math.sin(ch.t * 1.4) * 0.06;
  const p = hero.pos;
  for (let i = ch.stars.length - 1; i >= 0; i--) { const s = ch.stars[i]; s.t += dt; s.m.rotation.y += dt * 2.5; if (Math.hypot(s.m.position.x - p.x, s.m.position.y - p.y - 1.6, s.m.position.z - p.z) < 3) { scene.remove(s.m); ch.stars.splice(i, 1); ch.n++; ev.sfx.push('collect'); puff('⭐', s.m.position.clone(), { size: 1, rise: 1 }); } }
  if (hero.climb || hero.fly || hero.passenger) { dropChute(); return; }
  if (!hero.grounded && !hero.inSea && !(hero.sea !== undefined && p.y < hero.sea)) return;
  const n = ch.n, wet = !hero.grounded, bull = near(p, TARGET.x, TARGET.z, TARGET.r); dropChute();
  if (wet) { ev.sfx.push('splash'); ev.say = '🪂 Плюх! Прямо в море<small>вода тёплая — плыви к берегу</small>'; return; }
  const a = armySave(save), first = !a.jumps, s = star(save, 'chute'); a.jumps = (a.jumps || 0) + 1; ev.save = true; ev.big = !!s || bull; ev.sfx.push('fanfare'); if (first) ev.wings = true;
  confetti(p.clone().setY(p.y + 2), bull ? 90 : 40); squadCheer('👏');
  ev.say = `${bull ? '🎯 Прямо в яблочко!' : '🪂 Мягкая посадка!'}<small>${[n ? `звёздочек поймано: ${n}` : '', s].filter(Boolean).join(' · ') || 'вертолёт уже ждёт на площадке'}</small>`;
}

// ================= 📦 посылки =================
const PARCELS = [
  { id: 'cap', who: 'Капитан Ёрш', x: -160, z: 46, what: 'новая тельняшка', kind: 'gift', say: '«Тысяча медуз, вот это подарок! Спасибо, лётчик!»' },
  { id: 'king', who: 'Король Добрыня', x: 0, z: -33, what: 'торт с короной', kind: 'cake', say: '«Королевское спасибо! Торт — на весь замок!»' },
  { id: 'dino', who: 'Динозаврики', x: 316, z: 43, what: 'сочные арбузы', kind: 'melon', say: '«Р-р-ням-ням!» — динозаврики хлопают хвостами' },
  { id: 'light', who: 'Маяк', x: -245, z: 11, what: 'букет цветов', kind: 'flowers', say: 'теперь маяк — самый красивый в море' },
  { id: 'nina', who: 'Бабушка Нина', x: -30, z: 186, what: 'тёплый плед', kind: 'gift', say: '«Ой, внучок, спасибо! Заходи на пирожки!»' },
  { id: 'park', who: 'Ребята в аквапарке', x: 0, z: 70, what: 'надувные мячи', kind: 'balls', say: '«Ура-а-а! Мячи! Спасибо!»' },
];
function gift(kind, x, y, z) {                                        // что внутри: стоит на месте, потом тихонько исчезает
  const g = group(scene, x, y, z); g.userData.dynamic = true;
  if (kind === 'cake') { box(g, 1.8, 0.6, 1.8, 0xffe0c8, 0, 0.3, 0); box(g, 1.84, 0.2, 1.84, 0xff8ab8, 0, 0.65, 0); box(g, 1.1, 0.5, 1.1, 0xffe0c8, 0, 0.95, 0); box(g, 1.14, 0.16, 1.14, 0xffffff, 0, 1.22, 0); box(g, 0.6, 0.2, 0.6, 0xffd23f, 0, 1.4, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.14, 0.26, 0.14, 0xffd23f, a * 0.23, 1.6, b * 0.23); }
  else if (kind === 'melon' || kind === 'balls') for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.SphereGeometry(0.62, 14, 10), mat(kind === 'melon' ? 0x2f9a3a : RAINBOW[i * 2 % 7])); m.position.set([-0.7, 0.7, 0, 0][i], i === 3 ? 1.5 : 0.62, [0.3, 0.3, -0.8, 0][i]); m.castShadow = true; g.add(m); for (let k = 0; k < 3; k++) { const s = new T.Mesh(new T.TorusGeometry(0.6, 0.05, 5, 16), mat(kind === 'melon' ? 0x1f6a2a : 0xffffff)); s.rotation.y = k * 1.05; m.add(s); } }
  else if (kind === 'flowers') { box(g, 1, 0.8, 1, 0xc8763a, 0, 0.4, 0); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.45 : 0, h = 1.5 + (i % 3) * 0.25; box(g, 0.08, h - 0.7, 0.08, 0x3f9a3a, Math.cos(a) * r, 0.7 + (h - 0.7) / 2, Math.sin(a) * r); const f = box(g, 0.44, 0.44, 0.44, RAINBOW[i], Math.cos(a) * r, h, Math.sin(a) * r); f.rotation.set(0.6, i, 0.6); } }
  else { box(g, 1.5, 1.2, 1.5, 0x9b6bff, 0, 0.6, 0); box(g, 1.54, 1.24, 0.3, 0xffd23f, 0, 0.6, 0); box(g, 0.3, 1.24, 1.54, 0xffd23f, 0, 0.6, 0); for (const s of [-1, 1]) box(g, 0.6, 0.36, 0.2, 0xffd23f, s * 0.32, 1.4, 0).rotation.z = s * 0.4; }
  return g;
}
function crate(parent) { const g = group(parent); box(g, 1.2, 1, 1.2, 0xc89058, 0, 0, 0); box(g, 1.24, 1.04, 0.22, 0xe2442a, 0, 0, 0, { shadow: false }); box(g, 0.22, 1.04, 1.24, 0xe2442a, 0, 0, 0, { shadow: false }); return g; }
function arrowMesh() {                                                // стрелка над вертолётом: куда лететь
  const g = group(scene); g.userData.dynamic = true; const M = new T.MeshBasicMaterial({ color: 0xffe14d, fog: false }), b = (w, h, d, x, z, r = 0) => { const m = box(g, w, h, d, 0xffe14d, x, 0, z, { shadow: false }); m.material = M; m.rotation.y = r; };
  b(0.45, 0.3, 1.8, 0, -0.3); b(0.4, 0.3, 1.3, 0.38, 0.72, -0.785); b(0.4, 0.3, 1.3, -0.38, 0.72, 0.785); return g;
}
function newJob(save) {
  const a = armySave(save), k = a.mail || 0, P = PARCELS[k % PARCELS.length]; a.mail = k + 1;
  job = { P, phase: 'carry', t: 0, box: crate(scene), arrow: arrowMesh(), lab: makeLabel(7, 1.75), ring: null }; job.box.userData.dynamic = true; scene.add(job.lab); return P;
}
function endJob() { if (!job) return; for (const m of [job.box, job.arrow, job.lab, job.ring, job.par]) if (m) scene.remove(m); job = null; }
export const canDrop = hero => !!hero.heli && job?.phase === 'carry' && near(hero.pos, job.P.x, job.P.z, 11);
export function dropParcel(hero) {
  if (!canDrop(hero)) return false;
  const y = floorAt(job.P.x, job.P.z, hero.pos.y); job.phase = 'drop'; job.t = 0; job.from = job.box.position.clone(); job.to = V3(job.P.x, y + 0.5, job.P.z); job.dur = Math.max(1.6, (job.from.y - y) / 5);
  job.par = makeChute(job.box); job.par.scale.setScalar(0.45); job.arrow.visible = job.lab.visible = false; return true;
}
function ring(x, y, z) { const g = group(scene, x, y + 0.12, z); g.userData.dynamic = true; for (const [r, c] of [[4.4, 0xffd93b], [2.6, 0xffffff], [1.1, 0xff5a4a]]) { const m = new T.Mesh(new T.TorusGeometry(r, 0.22, 6, 28), new T.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI / 2; g.add(m); } return g; }
function updateJob(dt, hero, save, ev) {
  if (hero.heli && !job && near(hero.pos, HELI.x, HELI.z, 13) && !hl.rest) {   // над площадкой — новая посылка сама прицепилась
    const P = newJob(save); ev.sfx.push('pick'); ev.say = `📦 На борту посылка! Кому: ${P.who}<small>там ${P.what} · лети за жёлтой стрелкой, спешить некуда</small>`;
  }
  if (hl.rest && !near(hero.pos, HELI.x, HELI.z, 16)) hl.rest = false;
  if (!job) return; const J = job, P = J.P, p = hero.pos; J.t += dt;
  if (J.phase === 'carry') {
    if (!hero.heli) { J.box.visible = J.arrow.visible = J.lab.visible = false; if (J.ring) J.ring.visible = false; return; }
    const d = Math.hypot(P.x - p.x, P.z - p.z), up = high(hero) > 1.6, B = J.box; B.visible = true; B.position.set(p.x - Math.sin(hero.face) * (up ? 0 : 2.6), p.y + (up ? -0.75 : 2), p.z - Math.cos(hero.face) * (up ? 0 : 2.6)); B.rotation.y = hero.face; B.rotation.z = Math.sin(J.t * 2) * 0.05;
    J.arrow.visible = d > 12; J.arrow.position.set(p.x, p.y + 7.6 + Math.sin(J.t * 4) * 0.15, p.z); J.arrow.rotation.y = Math.atan2(P.x - p.x, P.z - p.z);
    J.lab.visible = true; J.lab.position.set(p.x, p.y + 9, p.z); J.lab.userData.set(d > 12 ? `📦 ${P.who} · ${Math.round(d / 5) * 5} м` : '📦 Тут! Жми кнопку 📦', { color: '#ffe14d' });
    if (d < 90) { const y = floorAt(P.x, P.z, 40); if (!J.ring) J.ring = ring(P.x, y, P.z); J.ring.visible = true; J.ring.position.y = y + 0.15; const s = 1 + Math.sin(J.t * 4) * 0.08; J.ring.scale.set(s, 1, s); } else if (J.ring) J.ring.visible = false;
  } else if (J.phase === 'drop') {
    const k = Math.min(1, J.t / J.dur), e = 1 - (1 - k) * (1 - k); J.box.position.set(J.from.x + (J.to.x - J.from.x) * e, J.from.y + (J.to.y - J.from.y) * k, J.from.z + (J.to.z - J.from.z) * e); J.box.rotation.z = Math.sin(J.t * 2.4) * 0.12 * (1 - k);
    if (k >= 1) {
      scene.remove(J.box); J.box = gift(P.kind, P.x, J.to.y - 0.5, P.z); J.par = null; J.phase = 'done'; J.t = 0;
      const s = star(save, 'parcel'); ev.save = true; ev.big = !!s; ev.sfx.push('chest'); confetti(J.to.clone().setY(J.to.y + 2), 70); for (let i = 0; i < 5; i++) puff('❤️', J.to.clone().add(V3((Math.random() - 0.5) * 4, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 4)), { size: 1, rise: 1.2, life: 2 });
      ev.say = `📦 ${P.who}: ${P.say}<small>${s ? s + ' · ' : ''}за новой посылкой — к площадке 🚁 в лагере</small>`; hl.rest = near(p, HELI.x, HELI.z, 16);
    }
  } else { const near2 = J.t > 9; if (J.ring) J.ring.visible = J.t < 2; J.box.scale.setScalar(near2 ? Math.max(0.01, 1 - (J.t - 9)) : Math.min(1, J.t * 4)); if (J.t > 10) endJob(); }
}

// ================= раз в кадр =================
export function updateFly(dt, hero, save, active, ev) {
  if (active) ensure(save);
  if (hl) {
    hl.t += dt; const G = hl.M.g, p = hero.pos; G.userData.c = heliColor(save);
    if (hl.on) {
      if (hero.climb || hero.fly || hero.passenger || hero.carrying) { hero.heli = hero.heliDown = false; park(HELI.x, 0.1, HELI.z, 0.5); }
      else {
        pushWide(p, 1.5, 3); hero.swim = hero.dive = false;
        if (hl.down && hero.holdJump) { hl.down = false; hero.heliDown = false; }
        if (hl.down && hero.sea !== undefined && p.y < hero.sea + 0.7) { hl.down = hero.heliDown = false; ev.say = '🌊 Тут вода<small>садиться лучше на берегу или на острове</small>'; }
        G.position.copy(p); if (!hero.grounded) G.position.y += Math.sin(hl.t * 2) * 0.08; G.rotation.y = hero.face; poseHeli(hl.M, dt, 1, hero.grounded ? 0 : hero.speed);
        if (!hero.grounded && high(hero) < 5 && Math.random() < dt * 5) { const a = Math.random() * 6.28; puff('💨', V3(p.x + Math.cos(a) * 4, p.y - high(hero) + 0.4, p.z + Math.sin(a) * 4), { size: 0.8, rise: 0.4, life: 0.7 }); }
        if (hl.down && hero.grounded) { getOut(hero); ev.sfx.push('land'); ev.say = '🚁 Мягкая посадка!'; }
      }
    } else if (hl.auto) {                                               // сам летит домой: вверх, к площадке, вниз
      const A = hl.auto, q = G.position, dx = HELI.x - q.x, dz = HELI.z - q.z, d = Math.hypot(dx, dz);
      if (d > 0.4) { q.y += (A.up - q.y) * Math.min(1, dt * 1.5); const s = Math.min(d, Math.min(26, 4 + d) * dt); q.x += dx / d * s; q.z += dz / d * s; if (d > 2) G.rotation.y = dampAngle(G.rotation.y, Math.atan2(dx, dz), 3, dt); poseHeli(hl.M, dt, 1, 12); }
      else { q.y = Math.max(0.1, q.y - 6 * dt); G.rotation.y += angleDiff(G.rotation.y, 0.5) * Math.min(1, dt * 3); poseHeli(hl.M, dt, 1, 0); if (q.y <= 0.1) { if (near(p, HELI.x, HELI.z, 3)) p.x = HELI.x + 3.4; park(HELI.x, 0.1, HELI.z, 0.5); } }
    } else poseHeli(hl.M, dt, 0, 0);
    updateJob(dt, hero, save, ev);
  }
  if (hero.chute || ch) updateChute(dt, hero, save, ev);
}
export const _fl = () => ({ hl, ch, job, PARCELS });                  // для проверок
