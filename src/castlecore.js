// Королевский замок 🏰 — общее: где что стоит, сохранение, мелкие строительные кусочки.
// Мир и дворец строит castle.js, занятия и задания короля — castleplay.js.
import { T, scene, box } from './engine.js';
import { makeLabel } from './fx.js';
import { fmt } from './pets.js';

export const CASTLE = {
  land: { x0: -66, x1: 66, z0: -175, z1: -5 },              // вся земля замка (за стеной порталов)
  gate: { x: 55, w: 7.3 },                                   // Королевские ворота в северной стене базы
  wall: { x0: -36, x1: 36, z0: -112, z1: -48, t: 3, h: 11 }, // стены: внешние грани и толщина
  moat: { x0: -44, x1: 44, z0: -120, z1: -40 },             // ров: внешняя граница (внутренняя — стены + 2 м берега)
  tower: { x: 22, z: -72, h: 32 },                           // Главная башня
  lever: { x: 6, z: -55 },
  dragon: { x: 0, z: -150 },                                 // логово Золотого дракона (сторож)
  postern: { x: 27, w: 2.4 },                                // калитка в северной стене и мостик через ров
};
// дворец: три этажа. Крылья — запад (x < −8) и восток (x > 8), между ними тронный зал в два этажа высотой.
// Этажи: 1-й — пол 0, 2-й — пол 6.5, 3-й — пол 13, крыша — 19.
export const PAL = { x0: -24, x1: 24, z0: -108, z1: -80, f2: 6.5, f3: 13, roof: 19, mid: -94 };
// лестницы в восточном крыле. 1→2 этаж: начинается у двери из тронного зала и поднимается на восток, к площадке у стены;
// 2→3 этаж: вдоль середины комнаты, тоже на восток. Между ними — проход к двери в галерею.
export const STAIRS = {
  a: { x0: 10.5, z0: -84.2, z1: -81.3, n: 11, top: 21.5 },  // ступень i: x = 11 + i, верх 6.5·(i+1)/11; площадка x 21.5…23
  b: { x0: 10.5, z0: -90.5, z1: -88, n: 13 },               // ступень i: x = 11 + i, верх 6.5 + 0.5·(i+1)
};
export const ROOMS = {
  throne: { x: 0, z: -105.2, y: 0.8 },                       // трон
  king: { x: 3.8, z: -103.2, y: 0.4 },
  oven: { x: -20.5, z: -104.5 },                             // кухня (1 этаж, запад-север)
  chest: { x: 15.5, z: -104, y: 6.5 },                       // сокровищница (2 этаж, восток-север)
  treasuryDoor: { x: 15.5, z: -94, y: 6.5 },
  bookcase: { x: -18.3, z: -103.8, y: 6.5 },                 // тайная дверь в библиотеке
  bed: { x: -15.5, z: -88, y: 6.5 },                         // спальня (2 этаж, запад-юг)
  wardrobe: { x: -21.5, z: -82.9, y: 6.5 },
  cauldron: { x: -15.5, z: -100, y: 13 },                    // волшебник (3 этаж, запад)
  wizard: { x: -20, z: -100.5, y: 13 },
  balcony: { x0: 24, x1: 28.5, z0: -100, z1: -90, y: 13 },  // балкон обсерватории
};
export const W = CASTLE.wall, M = CASTLE.moat, TW = CASTLE.tower, L = CASTLE.land;
export const IN = { x0: W.x0 - 2, x1: W.x1 + 2, z0: W.z0 - 2, z1: W.z1 + 2 };   // остров замка (до воды)
export const YARD = { x0: W.x0 + W.t, x1: W.x1 - W.t, z0: W.z0 + W.t, z1: W.z1 - W.t };   // двор внутри стен

export const STONE = 0xc9c3b4, STONE2 = 0xb3ac9c, DARK = 0x8f897c, ROOF_R = 0xd8392b, ROOF_B = 0x3a6fd8, GOLD = 0xffd23f, RED = 0xc8262b, GRASS = 0x5fd84a;

export const castleSave = save => save.castle || (save.castle = {});
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export const V3 = (x, y, z) => new T.Vector3(x, y, z);
export const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
export function label(x, y, z, text, color = '#ffe14d', w = 6, h = 1.4) { const l = makeLabel(w, h); l.position.set(x, y, z); scene.add(l); l.userData.set(text, { color }); return l; }
export function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
export function sign(g, x, z, text, color = '#ffe14d', y = 0) { box(g, 0.25, 2.8, 0.25, 0x6a3f1e, x, y + 1.4, z); box(g, 2.6, 0.7, 0.12, 0xc8a87a, x, y + 2.6, z); label(x, y + 3.6, z, text, color, 5.6, 1.3); }
// ярмарка у дороги к замку: лавки с продавцами (что продают — castleplay.js)
export const FAIR_Z = -33;
export const SHOPS = [
  { id: 'atelier', x: 12, color: 0xff5a5a, name: '👑 Королевское ателье' },
  { id: 'eggs', x: 20, color: 0x3fa7ff, name: '🥚 Королевские яйца' },
  { id: 'bakery', x: 28, color: 0xffb020, name: '🥧 Пекарня' },
  { id: 'potions', x: 36, color: 0x9b6bff, name: '🧪 Лавка зелий' },
  { id: 'stable', x: 44, color: 0x3fae4a, name: '🐴 Конюшня и зверюшки' },
];
// 👑 Королевские короны — своя валюта замка. Даются только за дела в замке и тратятся только на ярмарке.
// Доход питомцев на них не влияет: у кого загон приносит миллионы, корона всё равно корона.
export const crowns = save => castleSave(save).crowns || 0;
export function addCrowns(save, n) { const cs = castleSave(save); cs.crowns = Math.max(0, (cs.crowns || 0) + n); crownChip(save); }
// плашка «👑 N» в углу экрана — пока герой у замка
export function crownChip(save, on = true) {
  let el = document.getElementById('crownChip');
  if (!el) { el = document.createElement('div'); el.id = 'crownChip'; el.style.cssText = 'position:fixed;top:96px;right:10px;z-index:50;background:rgba(43,35,64,.82);color:#ffe14d;font:800 17px "Arial Rounded MT Bold","Trebuchet MS",sans-serif;padding:5px 12px;border-radius:14px;pointer-events:none;display:none'; document.body.appendChild(el); }
  el.style.display = on ? 'block' : 'none';
  if (on) el.textContent = '👑 ' + crowns(save);
}
// то, что можно делать без конца (тир, турнир, блинчики, чучело), приносит короны не больше cap в день — чтобы не «фармить»
export function addCrownsDaily(save, key, n, cap) {
  const cs = castleSave(save), d = cs.daily && cs.daily.day === today() ? cs.daily : (cs.daily = { day: today() });
  const got = Math.max(0, Math.min(n, cap - (d[key] || 0)));
  if (got) { d[key] = (d[key] || 0) + got; addCrowns(save, got); }
  return got;
}
export { fmt };
