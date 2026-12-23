// Королевский лабиринт 🌿 — за замком, на лугу слева от логова дракона. Каждый день новый: стены из кустов
// строятся по сегодняшней дате; кусты выше головы, внутри — вид от первого лица. В тупиках — клубнички 🍓 (+1 👑), в центре — фонтан и кубок 🏆 (+15 👑 раз в день).
// Заблудился — жми 🧚: фея покажет дорогу искорками. Время прохождения и рекорд — на табло у входа.
// Пройдёшь 3 раза (в разные дни) — Ёжик-садовник в Королевский зверинец.
import { T, group, box } from './engine.js';
import { solid, addCollider, onLevelReset } from './world.js';
import { puff, confetti, sprite, emojiTex } from './fx.js';
import { GOLD, castleSave, today, V3, near, label, seeded, addCrownsDaily } from './castlecore.js';

export const MAZE = { x0: -62, z0: -126, n: 11, c: 4 };       // юго-западный угол (z0 — южный край), 11×11 клеток по 4 м
const N = MAZE.n, C = MAZE.c, MID = 5, H = 5.5, TH = 0.8, HEDGE = 0x3f9e3a;   // кусты выше головы; выше 2,5 м внутри не прыгнешь (updateMaze) — не перепрыгнуть даже с зельем
const cx = i => MAZE.x0 + C / 2 + C * i, cz = j => MAZE.z0 - C / 2 - C * j;
export const MAZE_RECT = [MAZE.x0 - 2, MAZE.x0 + N * C + 2, MAZE.z0 - N * C - 2, MAZE.z0 + 2];   // [x0, x1, z0, z1] — тут деревья не сажать
const inMaze = p => p.x > MAZE.x0 && p.x < MAZE.x0 + N * C && p.z < MAZE.z0 && p.z > MAZE.z0 - N * C && p.y < 6 && p.y > -2;
const cellOf = p => [Math.max(0, Math.min(N - 1, Math.floor((p.x - MAZE.x0) / C))), Math.max(0, Math.min(N - 1, Math.floor((MAZE.z0 - p.z) / C)))];
const isMid = (i, j) => Math.abs(i - MID) <= 1 && Math.abs(j - MID) <= 1;
const ms = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const mv = save => { const cs = castleSave(save); return cs.maze || (cs.maze = { runs: 0, best: 0, day: '', berries: { day: '', took: [] } }); };

let mz = null;
onLevelReset(() => { mz = null; chip(false); });   // hero.fpv сбрасывает game.js при смене локации

// стены: V[i][j] — вертикальная линия x = x0 + C·i между клетками (i−1, j) и (i, j); Hz[i][j] — горизонтальная z = z0 − C·j
function generate(seed) {
  const R = seeded(seed), V = [], Hz = [], seen = [];
  for (let i = 0; i <= N; i++) { V.push([]); for (let j = 0; j < N; j++) V[i].push(true); }
  for (let i = 0; i < N; i++) { Hz.push([]); seen.push([]); for (let j = 0; j <= N; j++) Hz[i].push(true); for (let j = 0; j < N; j++) seen[i].push(false); }
  // «растущий» лабиринт (алгоритм Прима): много развилок и коротких тупиков — на каждом перекрёстке надо выбирать
  const nb4 = (i, j) => [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N);
  const front = [], add = (i, j) => { for (const [a, b] of nb4(i, j)) if (!seen[a][b] && !front.some(f => f[0] === a && f[1] === b)) front.push([a, b]); };
  seen[MID][0] = true; add(MID, 0);
  while (front.length) {
    const [i, j] = front.splice(Math.floor(R() * front.length), 1)[0];
    const done = nb4(i, j).filter(([a, b]) => seen[a][b]), [a, b] = done[Math.floor(R() * done.length)];
    if (a !== i) V[Math.max(a, i)][j] = false; else Hz[i][Math.max(b, j)] = false;
    seen[i][j] = true; add(i, j);
  }
  for (let i = MID - 1; i <= MID + 1; i++) for (let j = MID - 1; j <= MID + 1; j++) { if (i > MID - 1) V[i][j] = false; if (j > MID - 1) Hz[i][j] = false; }   // площадка 3×3 в центре
  Hz[MID][0] = false;                                                                  // вход с юга
  return { V, Hz };
}
const open = (W, i, j, a, b) => a < 0 || a >= N || b < 0 || b >= N ? false : a !== i ? !W.V[Math.max(a, i)][j] : !W.Hz[i][Math.max(b, j)];
// дорога от клетки до центра (поиск в ширину)
function path(W, from) {
  const prev = new Map(), k = (i, j) => i * 100 + j, q = [from]; prev.set(k(...from), null);
  while (q.length) {
    const [i, j] = q.shift(); if (isMid(i, j)) { const out = []; let c = [i, j]; while (c) { out.unshift(c); c = prev.get(k(...c)); } return out; }
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) if (open(W, i, j, a, b) && !prev.has(k(a, b))) { prev.set(k(a, b), [i, j]); q.push([a, b]); }
  }
  return [];
}

export function buildMaze(g, save) {
  const day = today(), seed = [...day].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 2147483000, 7) + 1;
  const W = generate(seed), R = seeded(seed + 99), M = mv(save);
  mz = { g, W, t: 0, run: null, trail: [], trailT: 0, berries: [], pitch: false, won: false, chipT: 0 };
  // кусты: подряд идущие куски одной линии — одним блоком
  const run = (cells, mk) => { let a = -1; for (let k = 0; k <= cells.length; k++) { if (k < cells.length && cells[k]) { if (a < 0) a = k; } else if (a >= 0) { mk(a, k); a = -1; } } };
  const hedge = (w, d, x, z) => { box(g, w, H, d, HEDGE, x, H / 2, z, { studs: true }); box(g, w + 0.1, 0.3, d + 0.1, 0x5fbf4a, x, H, z, { studs: true }); addCollider({ x0: x - w / 2, x1: x + w / 2, y0: 0, y1: H, z0: z - d / 2, z1: z + d / 2 }); };
  for (let i = 0; i <= N; i++) run(W.V[i], (a, b) => { const z1 = MAZE.z0 - C * a, z0 = MAZE.z0 - C * b; hedge(TH, z1 - z0 + TH, MAZE.x0 + C * i, (z0 + z1) / 2); });
  for (let j = 0; j <= N; j++) run(W.Hz.map(col => col[j]), (a, b) => { const x0 = MAZE.x0 + C * a, x1 = MAZE.x0 + C * b; hedge(x1 - x0 + TH, TH, (x0 + x1) / 2, MAZE.z0 - C * j); });
  for (let k = 0; k < 70; k++) { const i = Math.floor(R() * (N + 1)), j = Math.floor(R() * N); if (W.V[i]?.[j]) box(g, 0.3, 0.3, 0.3, [0xff5a8a, 0xffd23f, 0xffffff, 0x9b6bff][k % 4], MAZE.x0 + C * i + (R() < 0.5 ? -0.42 : 0.42), 1 + R() * 3.5, cz(j) + (R() - 0.5) * 3, { shadow: false }); }
  box(g, N * C, 0.06, N * C, 0xd9c48a, MAZE.x0 + N * C / 2, 0.03, MAZE.z0 - N * C / 2, { shadow: false, studs: true });   // песчаные дорожки — видно, где пол, а где куст
  // вход: арка с вывеской и табло
  const ex = cx(MID), ez = MAZE.z0;
  for (const sx of [-1, 1]) solid(g, 1, 6.6, 1, 0x2e8b3a, ex + sx * 2.4, 0, ez + 0.2, { cam: true });
  box(g, 5.8, 0.8, 1, 0x2e8b3a, ex, 6.6, ez + 0.2); for (let k = 0; k < 6; k++) box(g, 0.35, 0.35, 0.35, [0xff5a8a, 0xffd23f, 0xffffff][k % 3], ex - 2.4 + k * 0.96, 7.1, ez + 0.7, { shadow: false });
  mz.labels = [label(ex, 8.6, ez + 0.4, '🌿 Королевский лабиринт', '#ffe14d', 7, 1.6)];
  mz.board = label(ex + 4.5, 3.4, ez + 1.6, '', '#ffffff', 5.6, 1.4); box(g, 0.25, 2.6, 0.25, 0x6a3f1e, ex + 4.5, 1.3, ez + 1.6); box(g, 3.2, 1.2, 0.12, 0xc8a87a, ex + 4.5, 2.4, ez + 1.6);
  board(M); mz.labels.push(mz.board);
  // центр: фонтан и кубок
  const mx = cx(MID), mzz = cz(MID);
  for (const [dx, dz, w, d] of [[0, -2.2, 5, 0.5], [0, 2.2, 5, 0.5], [-2.2, 0, 0.5, 3.9], [2.2, 0, 0.5, 3.9]]) solid(g, w, 0.6, d, 0xc9c3b4, mx + dx, 0, mzz + dz);
  const fw = box(g, 3.9, 0.08, 3.9, 0x5fc8ff, mx, 0.45, mzz, { shadow: false }); fw.material = new T.MeshLambertMaterial({ color: 0x7fd4ff, emissive: 0x2a6a9a, emissiveIntensity: 0.4 });
  solid(g, 0.8, 1.6, 0.8, 0xc9c3b4, mx, 0, mzz); const cup = group(g, mx, 1.6, mzz); cup.userData.dynamic = true; mz.cup = cup;
  box(cup, 0.9, 0.2, 0.9, GOLD, 0, 0.1, 0); box(cup, 0.3, 0.6, 0.3, GOLD, 0, 0.5, 0); box(cup, 1.1, 0.9, 1.1, GOLD, 0, 1.2, 0); for (const sx of [-1, 1]) box(cup, 0.2, 0.6, 0.2, GOLD, sx * 0.7, 1.3, 0);
  mz.labels.push(label(mx, 7, mzz, '🏆 Центр лабиринта', '#ffe14d', 5.4, 1.3));
  // клубнички в тупиках
  const B = M.berries.day === day ? M.berries : (M.berries = { day, took: [] });
  const dead = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (isMid(i, j) || (i === MID && j === 0)) continue; const deg = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => open(W, i, j, a, b)).length; if (deg === 1) dead.push([i, j]); }
  dead.sort(() => R() - 0.5).slice(0, 6).forEach(([i, j], k) => { if (B.took.includes(k)) return; const s = sprite(emojiTex('🍓'), 1.2); s.position.set(cx(i), 1.2, cz(j)); g.add(s); mz.berries.push({ k, i, j, s }); });
}
function board(M) { mz?.board.userData.set(`🌿 Каждый день новый! · ${M.day === today() ? '✅ сегодня пройден' : '🏆 в центре — кубок'}${M.best ? ` · ⏱ рекорд ${ms(M.best)}` : ''}`, { color: '#ffffff' }); }
// табло-секундомер в углу экрана, пока идёшь по лабиринту
function chip(on, text) {
  let el = document.getElementById('mazeChip');
  if (!el && !on) return;
  if (!el) { el = document.createElement('div'); el.id = 'mazeChip'; el.style.cssText = 'position:fixed;top:132px;right:10px;z-index:50;background:rgba(30,90,40,.85);color:#fff;font:800 17px "Arial Rounded MT Bold","Trebuchet MS",sans-serif;padding:5px 12px;border-radius:14px;pointer-events:none;display:none'; document.body.appendChild(el); }
  el.style.display = on ? 'block' : 'none'; if (on) el.textContent = text;
}

export function mazeItems(hero) {
  if (!mz || hero.climb || !inMaze(hero.pos)) return [];
  const [i, j] = cellOf(hero.pos);
  return isMid(i, j) ? [{ id: 'g_castle_maze_out', icon: '🏠' }] : [{ id: 'g_castle_maze_help', icon: '🧚' }];
}
export function mazeUse(act, hero, save, ctx) {
  if (!mz) return;
  if (act === 'help') {
    const P = path(mz.W, cellOf(hero.pos)).slice(1, 14);
    mz.trail = P; mz.trailT = 0; ctx.SFX.star();
    ctx.toast('🧚 Фея: «Иди за искорками — покажу дорогу!»<small>кнопка 🧚 — ещё подсказка</small>');
    return;
  }
  if (act === 'out') {
    hero.climb = null; hero.pos.set(cx(MID), 0.1, MAZE.z0 + 3); hero.vel.set(0, 0, 0); hero.face = 0; hero.model.root.rotation.y = 0; hero.camSnap = true;
    puff('🧚', hero.pos.clone().setY(2.5), { size: 1.4 }); ctx.SFX.whoosh(); ctx.toast('🧚 Фея вывела тебя из лабиринта!<small>завтра лабиринт будет совсем другой</small>');
  }
}

export function updateMaze(dt, hero, save, ev) {
  if (!mz) return;
  mz.t += dt;
  const p = hero.pos, M = mv(save), inside = inMaze(p);
  mz.cup.rotation.y += dt * 1.2;
  // в лабиринте — вид от первого лица (camera.js): сверху дорогу не подсмотришь
  if (inside && !hero.fly && !hero.heli && !hero.chute && p.y > 2.5) { p.y = 2.5; if (hero.vel.y > 0) hero.vel.y = 0; }      // потолок для прыжков: через кусты не перескочить
  if (inside && !mz.pitch) { mz.pitch = true; hero.fpv = true; for (const l of mz.labels) l.visible = false; }      // таблички видно сквозь кусты — внутри прячем
  else if (!inside && mz.pitch) { mz.pitch = false; hero.fpv = false; for (const l of mz.labels) l.visible = true; }
  // секундомер: пошёл — как только зашёл; вышел — сброс
  if (inside && !mz.run && !mz.won) mz.run = { t: 0 };
  if (!inside) { if (mz.run) chip(false); mz.run = null; mz.won = false; }
  if (mz.run) { mz.run.t += dt; if ((mz.chipT -= dt) <= 0) { mz.chipT = 0.25; chip(true, `🌿 ⏱ ${ms(mz.run.t)}${M.best ? ` · рекорд ${ms(M.best)}` : ''}`); } }
  // центр!
  const [i, j] = cellOf(p);
  if (inside && mz.run && isMid(i, j)) {
    const t = mz.run.t, first = M.day !== today(), rec = !M.best || t < M.best; mz.run = null; mz.won = true; chip(false);
    if (rec) M.best = Math.round(t);
    let won = 0; if (first) { M.day = today(); M.runs = (M.runs || 0) + 1; won = addCrownsDaily(save, 'mazeWin', 15, 15); }
    ev.save = true; ev.sfx.push('fanfare'); confetti(V3(cx(MID), 3, cz(MID)), 80); board(M); ev.says = ev.says || [];
    ev.says.push(`🏆 Центр лабиринта! ⏱ ${ms(t)}${rec ? ' — новый рекорд!' : ''}${won ? ` · +${won} 👑` : ''}<small>${first ? 'завтра лабиринт будет новый' : 'сегодня кубок уже взят — завтра снова!'} · выйти — кнопка 🏠</small>`);
    if (first && M.runs === 1) ev.big = true;
  }
  // клубнички
  for (let k = mz.berries.length - 1; k >= 0; k--) {
    const b = mz.berries[k]; b.s.position.y = 1.2 + Math.sin(mz.t * 3 + k) * 0.2;
    if (near(p, b.s.position.x, b.s.position.z, 1.3) && p.y < 3) {
      b.s.parent?.remove(b.s); mz.berries.splice(k, 1); M.berries.took.push(b.k); const won = addCrownsDaily(save, 'mazeBerry', 1, 6);
      ev.save = true; ev.sfx.push('collect'); puff('🍓', p.clone().setY(p.y + 3), { size: 1.1 }); ev.says = ev.says || []; ev.says.push(`🍓 Клубничка!${won ? ' +1 👑' : ''}<small>в тупиках лабиринта — ещё ${mz.berries.length}</small>`);
    }
  }
  // искорки феи — по одной клетке
  if (mz.trail.length && (mz.trailT -= dt) <= 0) { mz.trailT = 0.18; const [a, b] = mz.trail.shift(); puff('✨', V3(cx(a), 1.4, cz(b)), { size: 1.2, rise: 0.3, life: 2.2 }); }
  // ёжик-садовник за 3 прохождения
  if ((M.runs || 0) >= 3 && !M.pet && !ev.pet) { M.pet = true; ev.save = true; ev.pet = { s: 'r_hedgehog', why: 'пройти Королевский лабиринт 3 раза', note: 'Ёжик-садовник подстригает кусты Королевского лабиринта. Он твой — за то, что ты прошёл лабиринт три раза! А лабиринт каждый день новый.' }; }
}
export function mazeIdle(hero) { if (mz?.pitch) { mz.pitch = false; hero.fpv = false; } chip(false); }
