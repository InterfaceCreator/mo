// Лагерь юных солдат 🪖 — общее: где что стоит, звёзды и звания, сохранение (save.army), мелкие кусочки.
// Главное правило лагеря: НИКАКИХ НЕРВОВ. Нет врагов, проигрыша, погонь, тревог и таймеров — только игра:
// роботы дружелюбные, краска смешная, любое занятие заканчивается хорошо. Мотя очень впечатлительный.
// Мир — army.js, отряд — armysquad.js, краска, роботы и танк — armyplay.js, вертолёт и парашют — armyfly.js,
// прятки и водная битва — armygames.js, взвод на плацу и парад — armyplatoon.js, форма — clothes.js (army: true).
import { T, scene, box, group } from './engine.js';
import { nearColliders } from './world.js';
import { makeLabel } from './fx.js';

export const ARMY = { x0: -190, x1: -66, z0: 130, z1: 246 };         // на запад от дачи, на юг от луга
export const GATE_N = { x: -98, z: 129.3, w: 7 };                     // проход в изгороди луга
export const GATE_E = { x: -65.3, z: 181, w: 7 };                     // проход в изгороди дачи
export const PLAZA = { x0: -114, x1: -82, z0: 150, z1: 176 };         // плац
export const FLAG = { x: -117, z: 166 }, CHIEF = { x: -114, z: 161 };
export const STORE = { x: -109, z: 139, pad: { x: -109, z: 144.6 } };  // склад формы
export const HANGAR = { x0: -132, x1: -119, z0: 136, z1: 149 };       // ангар: ворота на юг
export const TANK_HOME = { x: -125.5, z: 143, face: 0 };
export const KITCHEN = { x: -74, z: 166 };
export const BARRACKS = { x0: -80, x1: -69, z0: 138, z1: 157 };       // казарма: вход с плаца (запад)
export const HELI = { x: -116, z: 191 };
export const TUNNEL = { x: -70.5, z: 174 };                            // домик тайного тоннеля в гараж бункера
export const TUNNEL_SPAWN = { x: -74, z: 174, face: -Math.PI / 2 }, GARAGE_SPAWN = { x: 15.4, z: 12.9, face: -Math.PI / 2 };
export const FIELD = { x0: -184, x1: -134, z0: 150, z1: 202 };        // поле красок
export const COURSE = { x0: -148, x1: -78, z: 212 };                  // полоса препятствий — бежим на запад

export const TARGET = { x: -105, z: 192, r: 3.5 };                     // «яблочко» для парашютистов
export const GROVE = { x0: -188, x1: -157, z0: 206, z1: 243 };       // роща для пряток
export const WATER = { x0: -146, x1: -98, z0: 222, z1: 243 };        // поляна водной битвы, на юг от полосы препятствий

// ---------- звания: растут от звёзд ⭐, звёзды — за участие ----------
export const RANKS = [
  { id: 'none', name: 'Гость', need: 0, icon: '👋' },
  { id: 'private', name: 'Рядовой', need: 0, icon: '🪖', gift: 'камуфляж и каска · 2 солдата в отряд' },
  { id: 'sergeant', name: 'Сержант', need: 3, icon: '🎖️', gift: 'разгрузка с рацией · танк-раскраска 🚜' },
  { id: 'lieutenant', name: 'Лейтенант', need: 8, icon: '⭐', gift: 'форма танкиста · отряд из 4 солдат · любой цвет танка' },
  { id: 'captain', name: 'Капитан', need: 15, icon: '🚁', gift: 'вертолёт 🚁 с парашютом 🪂 · китель и фуражка · костюм-кустик 🌿' },
  { id: 'major', name: 'Майор', need: 25, icon: '🏵️', gift: 'мундир майора · отряд из 6 солдат · любой цвет вертолёта' },
  { id: 'general', name: 'Генерал', need: 40, icon: '👑', gift: 'белый парадный мундир · парад 🎺 и салют 🎆 по твоей команде' },
];
export const TASKS = [                                               // звёзды: сколько раз в день можно
  { id: 'flag', icon: '🚩', name: 'Поднять флаг', cap: 1 },
  { id: 'march', icon: '🥁', name: 'Пройти маршем по плацу', cap: 1 },
  { id: 'robots', icon: '🎨', name: 'Раскрасить всех роботов', cap: 3 },
  { id: 'wall', icon: '🖼️', name: 'Проявить картину', cap: 3 },
  { id: 'course', icon: '🏃', name: 'Полоса препятствий', cap: 2 },
  { id: 'hide', icon: '🙈', name: 'Прятки в роще', cap: 3 },
  { id: 'water', icon: '💦', name: 'Водная битва', cap: 2 },
  { id: 'fort', icon: '🛏️', name: 'Подушечная крепость', cap: 1 },
  { id: 'parcel', icon: '📦', name: 'Посылка на вертолёте', cap: 3, rank: 4 },
  { id: 'chute', icon: '🪂', name: 'Прыжок с парашютом', cap: 2, rank: 4 },
  { id: 'compote', icon: '🥤', name: 'Компот с отрядом', cap: 1 },
];

export const today = () => new Date().toDateString();
export function armySave(save) {
  const a = save.army || (save.army = {});
  a.rank ||= 0; a.stars ||= 0;
  if (a.day !== today()) { a.day = today(); a.got = {}; a.walls = {}; }
  a.got ||= {}; a.walls ||= {};
  return a;
}
export const canPromote = save => { const a = armySave(save), N = RANKS[a.rank + 1]; return a.rank >= 1 && !!N && a.stars >= N.need; };
// звезда за занятие; вернёт текст-добавку к сообщению ('' — сегодня за это уже хватит, но играть можно сколько хочешь)
export function star(save, id) {
  const a = armySave(save), t = TASKS.find(q => q.id === id), n = a.got[id] || 0;
  if (a.rank < 1 || n >= t.cap) return '';
  a.got[id] = n + 1; a.stars++;
  const N = RANKS[a.rank + 1];
  return !N ? `+1 ⭐ · всего ${a.stars}` : a.stars >= N.need ? `+1 ⭐ · хватает на звание «${N.name}»! Подойди к командиру` : `+1 ⭐ · до звания «${N.name}» ещё ${N.need - a.stars}`;
}
// плашка в углу, пока герой в лагере
export function starChip(save, on = true) {
  let el = document.getElementById('armyChip');
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'armyChip'; el.style.cssText = 'position:fixed;top:114px;right:10px;z-index:3;background:rgba(43,64,35,.85);color:#fff3b0;font:800 16px "Arial Rounded MT Bold","Trebuchet MS",sans-serif;padding:5px 12px;border-radius:14px;pointer-events:none;display:none'; document.body.appendChild(el); }
  el.style.display = on ? 'block' : 'none'; if (!on) return;
  const a = armySave(save), N = RANKS[a.rank + 1], t = `${RANKS[a.rank].icon} ${RANKS[a.rank].name}${a.rank ? ` · ⭐ ${N ? `${Math.min(a.stars, N.need)}/${N.need}` : a.stars}` : ''}`;
  if (el.textContent !== t) el.textContent = t;
}

// ---------- кусочки ----------
export const GREEN = 0x5f7a3a, GREEN2 = 0x4a6330, OLIVE = 0x7a8a4a, SAND = 0xd8c48a, WOOD = 0x9a6a3a, STEEL = 0x8a929c;
export const V3 = (x, y, z) => new T.Vector3(x, y, z);
export const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
export const inArmy = p => p.x > ARMY.x0 && p.x < ARMY.x1 && p.z > ARMY.z0 && p.z < ARMY.z1;
export function label(x, y, z, text, color = '#ffffff', w = 5, h = 1.2) { const l = makeLabel(w, h); l.position.set(x, y, z); scene.add(l); l.userData.set(text, { color }); return l; }
export function sign(g, x, z, text, color = '#ffe14d') { box(g, 0.25, 2.8, 0.25, 0x6a3f1e, x, 1.4, z); box(g, 2.6, 0.7, 0.12, 0xc8a87a, x, 2.6, z); label(x, 3.7, z, text, color, 5.8, 1.3); }
export function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
export const RAINBOW = [0xff4a4a, 0xff9a1a, 0xffd93b, 0x4fd35f, 0x3fa7ff, 0x9b6bff, 0xff7ac8];
// 🇷🇺 триколор: белый, синий, красный — на флагах, парашюте, технике и форме
export const RUS = [0xffffff, 0x1c4fc4, 0xd8261a];
export function tricolor(g, x, y, z, len, h, side = false, t = 0.06) { const f = group(g, x, y, z); RUS.forEach((c, i) => box(f, side ? t : len, h / 3, side ? len : t, c, 0, h / 3 * (1 - i), 0, { shadow: false })); return f; }
// высота опоры под точкой (x, z) не выше y + 1 — для солдат, роботов и краски
export function floorAt(x, z, y = 50) {
  let g = -Infinity;
  for (const c of nearColliders(x - 0.2, x + 0.2, z - 0.2, z + 0.2)) if (!c.off && !c.ghost && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && c.y1 <= y + 1 && c.y1 > g) g = c.y1;
  return g === -Infinity ? 0 : g;
}
// выйти из танка или вертолёта: сзади, а если там стена — сбоку
export function stepOut(hero, r = 3.1) {
  const p = hero.pos, f = hero.face, x0 = p.x, z0 = p.z, y0 = p.y;
  for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
    const x = x0 + Math.sin(f + a) * r, z = z0 + Math.cos(f + a) * r, y = floorAt(x, z, y0); if (Math.abs(y - y0) >= 1.3) continue;
    if ([...nearColliders(x - 0.5, x + 0.5, z - 0.5, z + 0.5)].some(c => !c.off && !c.ghost && c.y1 > y + 1.05 && c.y0 < y + 2.5 && x > c.x0 - 0.5 && x < c.x1 + 0.5 && z > c.z0 - 0.5 && z < c.z1 + 0.5)) continue;
    p.set(x, y, z); return;
  }
  p.y += 2.4;
}
// танк и вертолёт широкие: не даём бортам заезжать в стены и деревья
export function pushWide(p, r = 1.45, h = 2.4) {
  for (const c of nearColliders(p.x - r, p.x + r, p.z - r, p.z + r)) {
    if (c.off || c.ghost || c.y1 <= p.y + 1.05 || c.y0 >= p.y + h) continue;
    const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
    if (d > 0.001 && d < r) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); }
  }
}
