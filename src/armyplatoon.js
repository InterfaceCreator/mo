// Взвод лагеря 🪖 — 8 солдат маршируют по плацу, часовые у ворот отдают честь, повар мешает компот. И парад для генерала 🎺.
// Рисуем очень экономно (телефон!): все солдаты — одни и те же 7 склеенных кусочков (InstancedMesh): туловище, две головы, руки, ноги.
// Сколько бы их ни было, это 7 вызовов отрисовки; ни имён над головами, ни отдельных моделей. Далеко от плаца — не рисуются и не считаются.
import { T, group, box, damp, dampAngle } from './engine.js';
import { onLevelReset, addCollider } from './world.js';
import { puff, confetti } from './fx.js';
import { buildHero } from './hero.js';
import { dressHero } from './clothes.js';
import { PLAZA, KITCHEN, RAINBOW, V3, near } from './armycore.js';
import { bits, makeTank, poseTank, TANK_COLORS } from './armyplay.js';
import { makeHeli, poseHeli } from './armyfly.js';

const N = 8, STEP = 2.3, CX = (PLAZA.x0 + PLAZA.x1) / 2, CZ = 165.5;
let pl = null, saidHi = false;
onLevelReset(() => { pl = null; });

// ---------- склейка: один кусок тела — одна геометрия, цвета в вершинах ----------
function part(pivot, stop) {
  const list = [], pos = [], nor = [], col = [], idx = [];
  (function walk(n) { for (const c of n.children) { if (stop.has(c) || !c.visible) continue; if (c.isMesh && c.geometry.index && c.material.color && !c.material.transparent) list.push(c); walk(c); } })(pivot);
  const inv = pivot.matrixWorld.clone().invert(), mm = new T.Matrix4(), nm = new T.Matrix3(), v = V3(0, 0, 0);
  for (const m of list) {
    const g = m.geometry, P = g.attributes.position, Q = g.attributes.normal, c = m.material.color, o = pos.length / 3;
    mm.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mm);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mm); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i));
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.setIndex(idx);
  G.boundingSphere = new T.Sphere(V3(-92, 2, 157), 46);                  // весь плац с воротами: за спиной у камеры не рисуется
  return G;
}
function model(look) {
  const t = new T.Group(), m = buildHero(t, { shirt: 0x6a7a3a, pants: 0x5f6f35, shoes: 0x1d1d23, sole: 0x111114, ...look }); dressHero(m, { suit: 'a_private', hat: 'a_helmet' }); t.updateMatrixWorld(true);
  const stop = new Set([m.root, m.body, m.legL, m.legR, m.armL, m.armR, m.head, m.umbrella, ...Object.values(m.tools)]);
  return { m, cut: k => part(m[k], stop) };
}

// ---------- маршрут: прямоугольник со скруглёнными углами вокруг середины плаца ----------
const A = 11.5, B = 6, R = 3.4, L1 = 2 * (A - R), L2 = 2 * (B - R), ARC = Math.PI * R / 2, LOOP = 2 * (L1 + L2) + 4 * ARC;
function at(s, side, out) {
  s = ((s % LOOP) + LOOP) % LOOP; let a = 0, x = 0, z = 0;                // a — куда смотрит
  const legs = [[-(A - R), -B, Math.PI / 2, L1], [A, -(B - R), 0, L2], [A - R, B, -Math.PI / 2, L1], [-A, B - R, Math.PI, L2]];
  for (const [x0, z0, f, len] of legs) {
    if (s < len) { a = f; x = x0 + Math.sin(f) * s; z = z0 + Math.cos(f) * s; break; }
    s -= len;
    if (s < ARC) { const q = s / R, ex = x0 + Math.sin(f) * len, ez = z0 + Math.cos(f) * len, cx = ex - Math.cos(f) * R, cz = ez + Math.sin(f) * R; a = f - q; x = cx + Math.cos(a) * R; z = cz - Math.sin(a) * R; break; }
    s -= ARC;
  }
  out.x = CX + x + Math.cos(a) * side; out.z = CZ + z - Math.sin(a) * side; out.f = a; return out;
}

export function buildPlatoon(g) {
  const b = model({ skin: 0xf2c8a0, hair: 0x7a5232, hairHi: 0x9a6a35, style: 'crop', cheeks: true }), d = model({ skin: 0xffe0c8, hair: 0x5a3a20, hairHi: 0x7a5232, style: 'long', cheeks: true });
  const M = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), men = [];
  for (let i = 0; i < N; i++) men.push({ k: 'march', back: Math.floor(i / 2) * 1.9, side: i % 2 ? 0.95 : -0.95, x: 0, z: 0, f: 0 });
  men.push({ k: 'post', x: -93.4, z: 137.4, f: 0, f0: Math.PI }, { k: 'post', x: -75.4, z: 185.6, f: 0, f0: Math.PI / 2 }, { k: 'cook', x: KITCHEN.x + 2.6, z: KITCHEN.z - 0.1, f: Math.PI, f0: Math.PI });
  men.forEach((q, i) => { q.head = i % 3 === 2 ? 1 : 0; q.sal = 0; });
  for (const q of men) if (q.k !== 'march') addCollider({ x0: q.x - 0.4, x1: q.x + 0.4, z0: q.z - 0.35, z1: q.z + 0.35, y0: 0, y1: 2.6 });
  const root = group(g); root.userData.dynamic = true;
  const inst = (geo, n) => { const im = new T.InstancedMesh(geo, M, n); im.castShadow = im.receiveShadow = true; im.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(im); return im; };
  const P = {}; for (const k of ['body', 'armL', 'armR', 'legL', 'legR']) P[k] = inst(b.cut(k), men.length);
  const n1 = men.filter(q => q.head).length; P.head0 = inst(b.cut('head'), men.length - n1); P.head1 = inst(d.cut('head'), n1);
  const hat = group(root, KITCHEN.x + 2.6, 2.72, KITCHEN.z - 0.1); box(hat, 0.86, 0.3, 0.86, 0xffffff, 0, 0, 0, { shadow: false }); box(hat, 1, 0.36, 1, 0xf6f8fa, 0, 0.3, 0, { shadow: false });   // колпак повара
  const spoon = box(root, 0.1, 1.4, 0.1, 0xb07a3a, KITCHEN.x + 2.6, 2.3, KITCHEN.z - 1.5, { shadow: false }); spoon.userData.dynamic = true;
  pl = { root, P, men, piv: Object.fromEntries(['armL', 'armR', 'legL', 'legR', 'head'].map(k => [k, b.m[k].position.clone()])), s: 0, go: 1, ph: 0, t: 0, hold: 0, spoon, parade: null, beat: 0, hiT: 0 };
}

// ---------- 🎺 парад: взвод, танк и вертолёт с разноцветным конфетти, один круг по плацу ----------
export const paradeOn = () => !!pl?.parade;
export function startParade() {
  if (!pl || pl.parade) return false;
  const tank = makeTank(pl.root, TANK_COLORS[5][1]), heli = makeHeli(pl.root, 0x3fa7ff);
  pl.parade = { d: 0, t: 0, tank, heli, c: 0 }; tank.g.scale.setScalar(0.01); return true;
}

const m4 = new T.Matrix4(), mR = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v1 = V3(0, 0, 0), S1 = V3(1, 1, 1), S9 = V3(0.92, 0.92, 0.92), o = { x: 0, z: 0, f: 0 };
export function updatePlatoon(dt, hero, active, ev) {
  if (!pl) return;
  const p = hero.pos, vis = active && near(p, CX, CZ, 85); pl.root.visible = vis; if (!vis) return;
  pl.t += dt; const t = pl.t, D = pl.parade, big = hero.tank ? 3.4 : 1.5, low = p.y < 3;
  // герой на дороге — взвод вежливо ждёт и отдаёт честь
  let stop = false; if (low) for (const q of pl.men) if (q.k === 'march' && near(p, q.x + Math.sin(q.f) * (big + 0.4), q.z + Math.cos(q.f) * (big + 0.4), big)) stop = true;
  if (D && low) { at(pl.s - 13, 0, o); if (near(p, o.x + Math.sin(o.f) * 3.4, o.z + Math.cos(o.f) * 3.4, big + 1.4)) stop = true; }
  pl.hold = stop ? 0.7 : pl.hold - dt; pl.go = damp(pl.go, pl.hold > 0 ? 0 : 1, 7, dt);
  const ds = STEP * pl.go * dt; pl.s += ds; pl.ph += dt * 6.4 * pl.go;
  const lead = pl.men[0], hi = low && near(p, lead.x, lead.z, 8);
  if (hi && (pl.hiT -= dt) <= 0) { pl.hiT = 14; puff('🫡', V3(lead.x, 4, lead.z), { size: 1.1, rise: 0.8 }); if (!saidHi && !ev.say) { saidHi = true; ev.say = '🪖 Взвод: «Здравия желаем!»<small>можно пойти с ними рядом — шаг в шаг</small>'; } }
  const sw = Math.sin(pl.ph), H = [0, 0];
  pl.men.forEach((q, i) => {
    const mar = q.k === 'march'; let k = 0;
    if (mar) { at(pl.s - q.back, q.side, q); k = pl.go; }
    else { const see = q.k === 'post' && low && near(p, q.x, q.z, 9); q.f = dampAngle(q.f, see ? Math.atan2(p.x - q.x, p.z - q.z) : q.f0, 5, dt); }
    q.sal = damp(q.sal, low && (mar ? near(p, q.x, q.z, pl.hold > 0 || D ? 13 : 6.5) : q.k === 'post' && near(p, q.x, q.z, 9)) ? 1 : 0, 8, dt);
    const by = mar ? Math.abs(Math.cos(pl.ph)) * 0.07 * k : Math.sin(t * 1.8 + i) * 0.015;
    mR.compose(v1.set(q.x, 0.06 + by, q.z), q4.setFromEuler(e4.set(0, q.f, 0)), S9);
    pl.P.body.setMatrixAt(i, mR);
    const limb = (n, rx, rz) => { const c = pl.piv[n]; m4.compose(v1.copy(c), q4.setFromEuler(e4.set(rx, 0, rz)), S1).premultiply(mR); pl.P[n].setMatrixAt(i, m4); };
    limb('legL', sw * 0.62 * k, 0); limb('legR', -sw * 0.62 * k, 0);
    const cook = q.k === 'cook'; limb('armL', cook ? -0.9 : -sw * 0.75 * k, 0);
    limb('armR', cook ? -1.5 + Math.sin(t * 2.2) * 0.15 : sw * 0.75 * k * (1 - q.sal) - 2.35 * q.sal, cook ? Math.cos(t * 2.2) * 0.2 : -0.55 * q.sal);
    m4.makeTranslation(pl.piv.head.x, pl.piv.head.y, pl.piv.head.z).premultiply(mR); pl.P['head' + q.head].setMatrixAt(H[q.head]++, m4);
  });
  for (const k in pl.P) pl.P[k].instanceMatrix.needsUpdate = true;
  pl.spoon.position.x = KITCHEN.x + 2.6 + Math.sin(t * 2.2) * 0.25; pl.spoon.position.z = KITCHEN.z - 1.5 + Math.cos(t * 2.2) * 0.2;
  if (!D) return;
  // танк едет за взводом, вертолёт кружит сверху
  D.t += dt; D.d += ds; const end = D.d > LOOP, sc = Math.min(1, D.t * 1.5);
  at(pl.s - 13, 0, o); D.tank.g.position.set(o.x, 0.06, o.z); D.tank.g.rotation.y = o.f; D.tank.g.scale.setScalar(sc); poseTank(D.tank, dt, { a: Math.sin(D.t * 0.8) * 0.5, speed: STEP * pl.go, t });
  const ha = D.t * 0.42, h = D.heli.g.position; h.set(CX + Math.sin(ha) * 19, 13 + Math.sin(D.t) * 0.6 + Math.max(0, 1 - D.t / 3) * 25, CZ + Math.cos(ha) * 15); D.heli.g.rotation.y = Math.atan2(Math.cos(ha) * 19, -Math.sin(ha) * 15); poseHeli(D.heli, dt, 1, 7);
  if ((D.c -= dt) <= 0) { D.c = 0.35; bits(h.clone().setY(h.y - 0.6), [RAINBOW[Math.floor(D.t * 1.2) % 7], 0xffffff], 4); }
  if (pl.go > 0.5 && near(p, CX, CZ, 45) && (pl.beat -= dt) <= 0) { pl.beat = 0.49; pl.n = (pl.n || 0) + 1; ev.sfx.push(pl.n % 4 ? 'step' : 'kick'); }
  if (end) { puff('✨', h.clone(), { size: 2 }); puff('✨', V3(o.x, 2, o.z), { size: 2 }); for (const m of [D.tank, D.heli]) { pl.root.remove(m.g); m.g.traverse(c => { if (c.isMesh && !c.material.userData.cached) c.material.dispose(); }); } pl.parade = null; confetti(V3(CX, 6, CZ), 80); ev.sfx.push('fanfare'); ev.say = '🎺 Парад закончился! Молодцы!<small>захочешь ещё — кнопка 🫡 → «Парад»</small>'; }
}
export const _pt = () => pl;                                          // для проверок
