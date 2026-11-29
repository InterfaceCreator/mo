// Королевские покупки с ярмарки у замка 🏰 — новые штуки, которых раньше в игре не было (покупаются один раз, за короны 👑):
//   🐴 ездовые звери — пони и единорог: кнопка 🐴/🦄 — сесть и скакать по миру быстрее (с яйцом в руках — пешком: зверь боится сторожей);
//   🧚 спутники — фея, совёнок, мини-дракончик, пчёлка: летают рядом с героем везде, у каждого свои искорки;
//   ✨ волшебные следы — за бегущим героем остаются звёзды, сердечки, огоньки, снежинки или радуга;
//   🎆 салют-хлопушки — предмет в рюкзаке: жми где угодно — салют над головой.
// Что куплено и что надето — save.castle.gear: { own: {…}, mount, buddy, trail }.
import { T, scene, group, box } from './engine.js';
import { onLevelReset } from './world.js';
import { puff } from './fx.js';
import { buildBeast, buildBird, buildDino } from './animals.js';
import { castleSave } from './castlecore.js';

export const MOUNTS = {
  pony: { icon: '🐴', name: 'Пони Ветерок', price: 50, speed: 1.45, jump: 1, what: 'скачешь в полтора раза быстрее' },
  unicorn: { icon: '🦄', name: 'Единорог Радуга', price: 150, speed: 1.7, jump: 1.3, what: 'скачешь ещё быстрее и прыгаешь выше' },
};
export const BUDDIES = {
  fairy: { icon: '🧚', name: 'Фея Искорка', price: 40, fx: '✨' },
  owl: { icon: '🦉', name: 'Совёнок Ух', price: 35, fx: '💤' },
  drake: { icon: '🐲', name: 'Мини-дракончик Чих', price: 90, fx: '🔥' },
  bee: { icon: '🐝', name: 'Пчёлка Жужа', price: 20, fx: '🌼' },
  bat: { icon: '🦇', name: 'Летучая мышка Пискля', secret: true, fx: '🎵' },        // secret — не продаются: подарки из тайных комнат замка (castlesecrets.js)
  cloud: { icon: '🌧️', name: 'Тучка Капелька', secret: true, fx: '💧' },
};
export const TRAILS = {
  stars: { icon: '⭐', name: 'Звёздная пыльца', price: 10, fx: ['⭐', '✨'] },
  hearts: { icon: '💖', name: 'Пыльца-сердечки', price: 10, fx: ['💖', '💕'] },
  fire: { icon: '🔥', name: 'Огненные следы', price: 15, fx: ['🔥'] },
  snow: { icon: '❄️', name: 'Снежная пыльца', price: 10, fx: ['❄️'] },
  rainbow: { icon: '🌈', name: 'Радужная пыльца', price: 25, fx: ['❤️', '🧡', '💛', '💚', '💙', '💜'] },
  candy: { icon: '🍭', name: 'Конфетный след', secret: true, fx: ['🍬', '🍭', '🍫'] },
  gold: { icon: '🪙', name: 'Золотая пыль', secret: true, fx: ['🪙', '✨'] },                // из сокровищницы подземелья (castledungeon.js)
};
const MOUNT_OK = ['base', 'forest', 'autumn', 'winter', 'desert', 'ice'];   // на улице; в доме, школе, бункере и на Дорожке — пешком

export const gear = save => { const cs = castleSave(save); return cs.gear || (cs.gear = { own: {}, mount: null, buddy: null, trail: null }); };

const st = { horse: null, horseKind: null, buddy: null, buddyKind: null, t: 0, trailT: 0, fxT: 0, k: 0 };
onLevelReset(() => { if (st.buddy) { st.buddy.parent?.remove(st.buddy); st.buddy = null; st.buddyKind = null; } });

// ---------- ездовой зверь: модель под героем (дочерняя к модели героя — едет и поворачивается вместе с ним) ----------
function horseModel(kind) {
  const h = group(null), uni = kind === 'unicorn';
  const body = uni ? 0xfdfcff : 0xc8864a, mane = uni ? [0xff5a8a, 0xffd23f, 0x3fa7ff, 0x9b6bff] : [0x5a3a1e];
  box(h, 1, 1, 2.3, body, 0, 1.25, 0); for (const [dx, dz] of [[-0.35, -0.85], [0.35, -0.85], [-0.35, 0.85], [0.35, 0.85]]) { const l = box(h, 0.3, 0.8, 0.3, body, dx, 0.4, dz); l.userData.leg = dz; }
  const nk = box(h, 0.5, 1.2, 0.6, body, 0, 1.95, 1.05); nk.rotation.x = 0.5; box(h, 0.5, 0.5, 1, body, 0, 2.55, 1.55);
  box(h, 0.12, 0.12, 0.06, 0x1d1d23, -0.2, 2.65, 1.9, { shadow: false }); box(h, 0.12, 0.12, 0.06, 0x1d1d23, 0.2, 2.65, 1.9, { shadow: false });
  mane.forEach((c, i) => box(h, 0.16, 0.9 / mane.length + 0.08, 0.8, c, 0, 2.6 - i * (0.9 / mane.length), 0.85 - i * 0.12));
  for (let i = 0; i < mane.length; i++) box(h, 0.22, 0.25, 0.25, mane[i % mane.length], 0, 1.2 - i * 0.22, -1.25 - i * 0.05);
  box(h, 1.04, 0.16, 0.9, 0xc8262b, 0, 1.78, -0.05); box(h, 1.06, 0.4, 0.8, 0xffd23f, 0, 1.4, -0.05);      // седло и попона
  if (uni) { const hr = box(h, 0.1, 0.55, 0.1, 0xffd23f, 0, 3.0, 1.75); hr.rotation.x = 0.4; }
  h.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return h;
}
// ---------- спутник: маленький, летает у плеча ----------
function buddyModel(kind) {
  const g = group(scene); g.userData.keep = true;                       // переживает смену локации — летит за героем всюду
  if (kind === 'fairy') {
    box(g, 0.25, 0.35, 0.2, 0xff8ad0, 0, 0, 0); box(g, 0.2, 0.2, 0.2, 0xffdcc0, 0, 0.28, 0); box(g, 0.22, 0.08, 0.22, 0xffd23f, 0, 0.42, 0);
    for (const sx of [-1, 1]) { const w = box(g, 0.4, 0.3, 0.03, 0xbfe9ff, sx * 0.25, 0.1, -0.1, { shadow: false }); w.material = new T.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.75 }); w.userData.wing = sx; }
  } else if (kind === 'owl') { const m = buildBird(g, { body: 0x9c7a54, head: 0xb08a60, belly: 0xe8d4b0, eye: 1.5, tufts: true, beak: 0xffc21a, legC: 0xffc21a }); m.root.scale.setScalar(0.45); }
  else if (kind === 'bat') {
    box(g, 0.3, 0.3, 0.3, 0x4a3a5a, 0, 0, 0); for (const sx of [-1, 1]) { box(g, 0.08, 0.14, 0.06, 0x4a3a5a, sx * 0.1, 0.2, 0, { shadow: false }); box(g, 0.06, 0.06, 0.03, 0xffe14d, sx * 0.07, 0.04, 0.16, { shadow: false }); }
    for (const sx of [-1, 1]) { const w = box(g, 0.45, 0.04, 0.3, 0x2b2236, sx * 0.35, 0.05, 0, { shadow: false }); w.userData.wing = sx; }
  } else if (kind === 'cloud') {
    for (const [dx, dy, s] of [[0, 0, 0.45], [0.35, -0.05, 0.32], [-0.35, -0.05, 0.34], [0.1, 0.18, 0.3]]) { const c = new T.Mesh(new T.SphereGeometry(s, 10, 8), new T.MeshLambertMaterial({ color: 0xe8eef8 })); c.position.set(dx, dy, 0); g.add(c); }
    for (const sx of [-1, 1]) box(g, 0.06, 0.08, 0.03, 0x1d1d23, sx * 0.12, 0.05, 0.44, { shadow: false });
  } else if (kind === 'drake') { const m = buildDino(g, { body: 0x3fd35f, belly: 0xe8ffb0, spikes: 0xffd23f, wings: 0x2fa84a }); m.root.scale.setScalar(0.4); }
  else {
    box(g, 0.3, 0.25, 0.35, 0xffd23f, 0, 0, 0); for (let i = 0; i < 2; i++) box(g, 0.31, 0.06, 0.08, 0x1d1d23, 0, 0, -0.06 + i * 0.12, { shadow: false });
    for (const sx of [-1, 1]) { const w = box(g, 0.25, 0.04, 0.2, 0xffffff, sx * 0.2, 0.15, 0, { shadow: false }); w.userData.wing = sx; }
  }
  return g;
}

export const mountOn = hero => !!hero.mounted;
function setMount(hero, kind) {
  if (st.horse) { st.horse.parent?.remove(st.horse); st.horse = null; }
  hero.mounted = kind || null;
  if (kind) { st.horse = horseModel(kind); hero.model.root.add(st.horse); }
}

// кнопка 🐴/🦄 — где можно ездить, если зверь куплен и взят с собой
export function gearItems(hero, save, levelId) {
  const G = gear(save);
  if (!G.mount || !MOUNT_OK.includes(levelId)) return [];
  if (hero.climb && !hero.mounted) return [];
  return [hero.mounted ? { id: 'g_gear_dismount', icon: '🛬' } : { id: 'g_gear_mount', icon: MOUNTS[G.mount].icon }];   // разные id — иначе кнопка не сменит значок (ui.js сравнивает по id)
}
export function gearUse(id, hero, save, ctx) {
  const G = gear(save);
  if (id === 'dismount' || hero.mounted) { setMount(hero, null); ctx.SFX.tap(); return; }
  if (id !== 'mount' || !G.mount) return;
  if (ctx.carrying) { ctx.SFX.nope(); ctx.toast(`${MOUNTS[G.mount].icon} Сначала отнеси яйцо<small>${MOUNTS[G.mount].name} боится сторожей — с яйцом только пешком</small>`); return; }
  if (ctx.riding) { ctx.SFX.nope(); return; }
  setMount(hero, G.mount); ctx.SFX.boing(); puff(MOUNTS[G.mount].icon, hero.pos.clone().setY(hero.pos.y + 4), { size: 1.4 });
}
// множители для героя (game.js: скорость и прыжок)
export const gearSpeed = hero => hero.mounted ? MOUNTS[hero.mounted].speed : 1;
export const gearJump = hero => hero.mounted ? MOUNTS[hero.mounted].jump : 1;

// раз в кадр — в любой локации
export function updateGear(dt, hero, save, levelId, { carrying, riding, say }) {
  const G = gear(save), p = hero.pos;
  st.t += dt;
  // ездовой зверь: слезаем сами, если взял яйцо, сел куда-то, ушёл в дом или зверя убрали
  if (hero.mounted) {
    const why = carrying ? 'egg' : (!G.mount || G.mount !== hero.mounted || !MOUNT_OK.includes(levelId) || riding || hero.climb) ? 'off' : null;
    if (why) { setMount(hero, null); if (why === 'egg') say?.('🐴 Слез с коня — с яйцом пешком!<small>сторожа пугают лошадок</small>'); }
    else if (st.horse) {                                                     // копыта топают, спина качается
      const sp = Math.min(1, hero.speed / 9);
      st.horse.position.y = -Math.abs(Math.sin(st.t * 9)) * 0.12 * sp;
      st.horse.traverse(o => { if (o.userData.leg !== undefined) o.rotation.x = Math.sin(st.t * 12 + o.userData.leg * 3) * 0.6 * sp; });
    }
  }
  // спутник летает у плеча
  if (G.buddy !== st.buddyKind) { if (st.buddy) st.buddy.parent?.remove(st.buddy); st.buddy = G.buddy ? buddyModel(G.buddy) : null; st.buddyKind = G.buddy; if (st.buddy) st.buddy.position.set(p.x, p.y + 3, p.z); }
  if (st.buddy) {
    const f = hero.face, tx = p.x - Math.sin(f) * 0.9 + Math.cos(f) * 1.1, tz = p.z - Math.cos(f) * 0.9 - Math.sin(f) * 1.1, ty = p.y + (hero.mounted ? 4.6 : 3.1) + Math.sin(st.t * 3) * 0.25;
    const k = Math.min(1, dt * 4); st.buddy.position.x += (tx - st.buddy.position.x) * k; st.buddy.position.y += (ty - st.buddy.position.y) * k; st.buddy.position.z += (tz - st.buddy.position.z) * k;
    st.buddy.rotation.y = f;
    st.buddy.traverse(o => { if (o.userData.wing) o.rotation.z = Math.sin(st.t * 30) * 0.6 * o.userData.wing; });
    if ((st.fxT -= dt) <= 0) { st.fxT = G.buddy === 'drake' ? 2.5 : 1.2; puff(BUDDIES[G.buddy].fx, st.buddy.position.clone().setY(st.buddy.position.y + 0.3), { size: 0.6, rise: 0.5, life: 1 }); }
  }
  // волшебный след за бегущим героем
  if (G.trail && hero.speed > 3 && !hero.climb && (st.trailT -= dt) <= 0) {
    st.trailT = 0.09; const fx = TRAILS[G.trail].fx;
    puff(fx[st.k++ % fx.length], p.clone().setY(p.y + 0.35), { size: 0.55, rise: 0.35, life: 0.9 });
  }
}
