// Отряд юных солдат 🪖 — живут вне секторов: ходят за героем по всей базе, бухте, замку и Долине.
// Идут строем по следам героя (по «хлебным крошкам») — поэтому не застревают в стенах и поднимаются по лестницам.
// Команды: за мной · стой тут · в шеренгу · салют · танцуй · вольно (домой на плац).
import { T, scene, group, dampAngle } from './engine.js';
import { onLevelReset } from './world.js';
import { makeLabel, puff } from './fx.js';
import { buildHero, compactHero, animateHero } from './hero.js';
import { dressHero } from './clothes.js';
import { armySave, floorAt, near, PLAZA, inArmy } from './armycore.js';

export const MEN = [
  { name: 'Булочкин', look: { skin: 0xffd9b8, hair: 0x9a6a35, hairHi: 0xc49559, style: 'crop', cheeks: true } },
  { name: 'Огурчик', look: { skin: 0xe8b48a, hair: 0x2a1a10, hairHi: 0x2a1a10, style: 'crop' } },
  { name: 'Зайкина', look: { skin: 0xffe0c8, hair: 0xc8762a, hairHi: 0xe8a050, style: 'long', cheeks: true } },
  { name: 'Пончик', look: { skin: 0xf2c29a, hair: 0xf2c24a, hairHi: 0xffe08a, style: 'crop', cheeks: true } },
  { name: 'Кнопкина', look: { skin: 0xf8d0ae, hair: 0x5a3a20, hairHi: 0x7a5232, style: 'long', cheeks: true } },
  { name: 'Лапкин', look: { skin: 0xe8b48a, hair: 0xa0522d, hairHi: 0xc8763a, style: 'crop' } },
];
export const squadSize = save => { const r = armySave(save).rank; return r >= 5 ? 6 : r >= 3 ? 4 : r >= 1 ? 2 : 0; };
const HOME = i => ({ x: -106 + i * 4.5, z: 154, face: 0 });             // места на плацу (смотрят на юг, на трибуну не обязательно)
let sq = null;
onLevelReset(() => { sq = null; });
export const squadHide = v => { if (sq) sq.away = v; };                 // играют в прятки — в строю их пока нет
export const squadMode = () => sq?.mode || 'home';
export const squadNear = (p, r = 14) => sq ? sq.men.filter(m => m.g.visible && near(p, m.g.position.x, m.g.position.z, r)) : [];
export const squadCheer = (e = '🎉') => { for (const m of sq?.men || []) if (m.g.visible) { m.joy = 2.5; puff(e, m.g.position.clone().setY(m.g.position.y + 3.6), { size: 0.8, rise: 1 }); } };

export function manModel(look, wear) {                                // солдатик в форме; одежду сначала надеваем, потом склеиваем
  const g = group(scene); g.userData.dynamic = true;
  const m = buildHero(g, { shirt: 0x6a7a3a, pants: 0x5f6f35, shoes: 0x1d1d23, sole: 0x111114, ...look });
  dressHero(m, wear || { suit: 'a_private', hat: 'a_helmet' }); compactHero(m);
  return { g, m };
}
function recruit(i, at) {
  const M = MEN[i], { g, m } = manModel(M.look); g.scale.setScalar(0.92); g.position.set(at.x, at.y ?? floorAt(at.x, at.z), at.z);
  const l = makeLabel(3, 0.75); l.position.y = 3.6; g.add(l); l.userData.set(M.name, { color: '#e8ffd0' });
  return { i, name: M.name, g, m, l, face: 0, joy: 0, spd: 0, salute: 0 };
}
export function squadCommand(cmd, hero) {
  if (!sq) return;
  sq.mode = cmd === 'salute' || cmd === 'dance' ? sq.mode : cmd; sq.t = 0;
  if (cmd === 'salute') for (const m of sq.men) m.salute = 3;
  if (cmd === 'dance') for (const m of sq.men) m.joy = 7;
  if (cmd === 'stay' || cmd === 'line') {
    const f = hero.face, n = sq.men.length;                             // шеренга — перед героем, лицом к нему; «стой» — где стоят
    sq.men.forEach((m, i) => { m.spot = cmd === 'stay' ? { x: m.g.position.x, z: m.g.position.z, face: m.face } : { x: hero.pos.x + Math.sin(f) * 5 + Math.cos(f) * (i - (n - 1) / 2) * 1.7, z: hero.pos.z + Math.cos(f) * 5 - Math.sin(f) * (i - (n - 1) / 2) * 1.7, face: f + Math.PI }; });
  }
  if (cmd === 'follow') sq.trail = [hero.pos.clone()];
}

// раз в кадр (на базе). ctx: { tank } — герой в танке: строй держится дальше
export function updateSquad(dt, hero, save, { tank = false } = {}) {
  const n = squadSize(save), p = hero.pos;
  if (!n) return;
  if (!sq) sq = { men: [], mode: 'home', trail: [p.clone()], t: 0 };
  while (sq.men.length < n) { const i = sq.men.length, at = sq.mode === 'home' ? HOME(i) : { x: p.x - 1.5 - i, z: p.z, y: p.y }; sq.men.push(recruit(i, at)); }
  // следы героя: точка каждые полметра, только когда стоит на земле
  const tr = sq.trail, last = tr[tr.length - 1];
  if (hero.grounded && !hero.inSea) {
    const d = last.distanceTo(p);
    if (d > 12) { sq.trail = [p.clone()]; sq.warp = true; }              // телепорт (портал, пенёк, дракон) — отряд появится рядом
    else if (d > 0.5) { tr.push(p.clone()); if (tr.length > 60) tr.shift(); }
  }
  const T0 = sq.trail, seeHome = inArmy(p) || near(p, -98, 163, 95);
  for (const m of sq.men) {
    const q = m.g.position; let to = null, face = m.face, vis = true;
    if (sq.mode === 'follow') {
      const back = Math.round((0.9 + Math.floor(m.i / 2) * 2 + (tank ? 0.8 : 0)) / 0.5), k = T0.length - 1 - back;
      const a = T0[Math.max(0, k)], b = T0[Math.min(T0.length - 1, Math.max(0, k) + 1)] || a;
      const fx = b.x - a.x, fz = b.z - a.z, L = Math.hypot(fx, fz), sd = (m.i % 2 ? 1 : -1) * (tank ? 2.9 : 1.95);              // по бокам: не закрывают героя от камеры
      const ux = L > 0.01 ? fx / L : Math.sin(hero.face), uz = L > 0.01 ? fz / L : Math.cos(hero.face);
      if (k < 0 && !sq.warp && q.distanceTo(p) < 5) to = null;             // следов мало — постоят на месте
      else to = { x: a.x + uz * sd, z: a.z - ux * sd, y: a.y };
      vis = p.y > -4;
      if (sq.warp || q.distanceTo(p) > 26) { if (hero.grounded && !hero.inSea) { const bk = 1 + Math.floor(m.i / 2) * 2, sw = (m.i % 2 ? 1 : -1) * (tank ? 2.9 : 1.95); q.set(p.x - Math.sin(hero.face) * bk + Math.cos(hero.face) * sw, p.y, p.z - Math.cos(hero.face) * bk - Math.sin(hero.face) * sw); to = null; if (vis) puff('✨', q.clone().setY(q.y + 2), { size: 0.8 }); } }
    } else if (sq.mode === 'home') { to = HOME(m.i); vis = seeHome; if (!vis || Math.hypot(to.x - q.x, to.z - q.z) > 45) { q.set(to.x, 0, to.z); } }
    else to = m.spot;
    if (sq.away) vis = false;
    m.g.visible = vis; if (!vis) continue;
    m.l.visible = sq.mode !== 'follow' && near(p, q.x, q.z, 13);     // в строю имена не мешают
    let sp = 0;
    if (to && m.joy <= 0) {
      const dx = to.x - q.x, dz = to.z - q.z, d = Math.hypot(dx, dz);
      if (d > 0.25) { sp = Math.min(d * 4, Math.max(6, hero.speed * 1.25)); const s = Math.min(d, sp * dt); q.x += dx / d * s; q.z += dz / d * s; face = Math.atan2(dx, dz); }
      else face = to.face ?? (hero.speed < 1 ? hero.face : m.face);
      const y = to.y !== undefined ? to.y : floorAt(q.x, q.z, q.y + 0.6);
      q.y += (y - q.y) * Math.min(1, dt * 10);
    }
    if (m.joy > 0) { m.joy -= dt; face = m.face + dt * 5; }                // танцует: кружится и подпрыгивает
    else if (sp < 0.3 && near(p, q.x, q.z, 6) && sq.mode !== 'follow') face = Math.atan2(p.x - q.x, p.z - q.z);
    m.face = m.joy > 0 ? face : dampAngle(m.face, face, 10, dt);
    m.spd = sp; m.g.rotation.y = m.face;
    animateHero(m.m, dt, { speed: sp, maxSpeed: 9 });
    if (m.joy > 0) { const t = performance.now() / 1000 + m.i; m.m.body.position.y = Math.abs(Math.sin(t * 7)) * 0.45; m.m.armL.rotation.x = -2.6 + Math.sin(t * 9) * 0.5; m.m.armR.rotation.x = -2.6 - Math.sin(t * 9) * 0.5; }
    else if (m.salute > 0) { m.salute -= dt; m.m.armR.rotation.x = -2.35; m.m.armR.rotation.z = -0.55; }
  }
  sq.warp = false;
}
export const _sq = () => sq;                                          // для проверок
