// Камера от третьего лица: позади и чуть выше героя, крутится пальцем/мышью,
// не проходит сквозь стены, а если её не трогать — сама плавно уходит за спину.
import { T, camera, clamp, damp, dampAngle } from './engine.js';
import { blocksCamera } from './world.js';

const PITCH_MIN = 0.02, PITCH_MAX = 1.25, PITCH_DEF = 0.32;
const DIST_MIN = 4, DIST_MAX = 18;
const RETURN_AFTER = 2000;     // мс без касания камеры — и она возвращается за спину
const HEAD = 2.3;              // куда смотрит камера: чуть выше плеч
const EYE = 2.05, FPV_PITCH = 0.06;   // от первого лица: высота глаз и взгляд чуть вниз

const dir = new T.Vector3(), target = new T.Vector3();

export function makeCam(face) {
  return { yaw: face + Math.PI, pitch: PITCH_DEF, dist: innerWidth < innerHeight ? 12 : 10, cur: 10, ty: 0, init: false };
}

export function updateCam(c, dt, hero, { look, zoom, lastLook }) {
  // поворот пальцем: вправо — смотрим вправо, вниз — камера поднимается
  c.yaw -= look.dx;
  c.pitch = clamp(c.pitch + look.dy, Math.max(PITCH_MIN, hero.camPitchMin || 0), PITCH_MAX);   // camPitchMin — в бункере смотрим сверху, иначе стены закрывают героя
  if (zoom) c.dist = clamp(c.dist + zoom * 1.5, DIST_MIN, DIST_MAX);

  // сама за спину — только когда герой бежит, иначе камера крутилась бы на месте
  // и только когда бежит «от камеры»: бег вбок или к камере её не разворачивает
  const away = -Math.cos(c.yaw - hero.face);
  if (performance.now() - lastLook > RETURN_AFTER && hero.speed > 1.5 && away > 0) {
    const k = Math.min(hero.speed / 9, 1) * away;
    c.yaw = dampAngle(c.yaw, hero.face + Math.PI, 1.8 * k, dt);
    c.pitch = damp(c.pitch, hero.fpv ? FPV_PITCH : PITCH_DEF, 1.2 * k, dt);
  }
  // fpv — вид от первого лица (лабиринт замка): при входе смотрим вперёд, при выходе — как было
  if (!!hero.fpv !== !!c.fpvOn) { c.fpvOn = !!hero.fpv; c.pitch = c.fpvOn ? FPV_PITCH : PITCH_DEF; if (c.fpvOn) c.yaw = hero.face + Math.PI; }

  if (hero.camPitchMin && c.pitch < hero.camPitchMin) c.pitch = hero.camPitchMin;
  // точка, на которую смотрим: по высоте сглажена, чтобы прыжки не дёргали картинку
  const p = hero.camAt || hero.pos;                                       // camAt — смотрим не на героя (полёт попугая в бухте)
  if (!c.init || hero.camSnap) { c.ty = p.y + HEAD; c.cur = Math.min(c.dist, hero.camMax || c.dist); c.init = true; if (hero.camSnap) c.yaw = hero.face + Math.PI; hero.camSnap = false; }   // camSnap — героя перенесли (тайный ход): камера сразу за ним
  c.ty = damp(c.ty, p.y + HEAD, hero.grounded || hero.camAt ? 10 : 3, dt);
  target.set(p.x, c.ty, p.z);

  dir.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
  if (c.fpvOn) {                                                          // глаза героя: камера в голове, героя не рисуем
    camera.position.set(p.x, p.y + EYE, p.z);
    camera.lookAt(p.x - dir.x, p.y + EYE - dir.y, p.z - dir.z);
    if (!hero.ghost) hero.model.root.visible = false;
    c.cur = 1; return;
  }

  // стены: камера придвигается к герою сразу, а отъезжает обратно плавно
  // идём от героя к камере мелкими шагами, пока не упрёмся в блок
  const want = hero.camMax ? Math.min(c.dist, hero.camMax) : c.dist;   // camMax — в комнатах (дворец замка) камера ближе, иначе упирается в стены
  let allowed = want;
  for (let d = 0.6; d < want; d += 0.3) {
    if (blocksCamera(target.x + dir.x * d, target.y + dir.y * d, target.z + dir.z * d)) { allowed = Math.max(d - 0.5, 1.2); break; }
  }
  c.cur = allowed < c.cur ? allowed : damp(c.cur, allowed, 3, dt);

  camera.position.copy(target).addScaledVector(dir, c.cur);
  const floor = hero.camFloor ?? 0.4;                                       // в яме бункера камера может опуститься под землю
  if (camera.position.y < floor) camera.position.y = floor;
  camera.lookAt(target);

  // камера почти в голове — прячем героя, чтобы не смотреть изнутри
  if (!hero.ghost) hero.model.root.visible = c.cur > 1.6;                 // ghost — наблюдатель: своего героя нет
}
