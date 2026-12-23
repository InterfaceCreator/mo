// Запуск и главный цикл.
import { renderer, scene, camera, resize, followSun, followSky, ECO } from './engine.js';
import { updateWater } from './terrain.js';
import { updateWorld, cullChunks, level } from './world.js';
import { LOCS } from './locations.js';
import { buildHero, animateHero, LOOK_OF } from './hero.js';
import { makePlayer, updatePlayer, WALK } from './player.js';
import { makeCam, updateCam } from './camera.js';
import { input, pollInput, takeLook, takeZoom, takeJump } from './input.js';
import { initAudio, SFX } from './sfx.js';
import { initGame, updateGame, updateSpyGame, SPY } from './game.js';
import { duoAfterAnimate } from './duo.js';
import { updateFx, puff, dust } from './fx.js';
import { loadProfile, save, persist, PROFILES } from './save.js';
import { modelThumb } from './pets.js';
import { chooseProfile, showLock, noteOpen, toast } from './ui.js';
import { FS } from './fs.js';
import './update.js';                  // плашка «загружается новая версия» на стартовом экране
import { startRest, checkRest, unlockRest } from './rest.js';
import { updateDayNight, skipToPhase, getDayPhase } from './daynight.js';
import { moveIn } from './move.js';

const Q = new URLSearchParams(location.search);

addEventListener('resize', resize); resize();

// выбор игрока: Мотя или Мама (по паролю)
const heroThumb = id => modelThumb('hero:' + id, s => buildHero(s, LOOK_OF[id]), { yaw: 0.35, size: 360, dist: 1.4 });
// превью героев: если 3D-картинка не получилась (старый планшет), меню всё равно работает
const thumbs = {};
for (const id of ['motya', 'mama']) { try { thumbs[id] = heroThumb(id); } catch (e) { thumbs[id] = ''; window.__bootErr?.('превью героя: ' + e.message); } }
window.__menuReady = true;
document.querySelectorAll('.pcard img').forEach(i => { i.src = thumbs[i.closest('.pcard').dataset.p] || ''; });   // картинки героев — сразу, даже пока идёт перенос
if (!SPY) await moveIn().catch(e => window.__bootErr?.('перенос прогресса: ' + e.message));   // переезд на новый адрес — до выбора игрока
(SPY ? Promise.resolve('spy').then(w => { document.getElementById('profiles').classList.remove('on'); return w; }) : chooseProfile(thumbs, SFX)).then(start).catch(e => window.__bootErr?.('запуск: ' + (e.stack || e.message)));

// выбрали игрока — запускаем игру
function start(who) {
  initAudio();
  if (!SPY) loadProfile(who);                     // наблюдатель ничего не сохраняет
  const kid = !SPY && PROFILES[who].kid;
  if (kid) startRest(save);

  const SPAWN = LOCS.base.spawn;
  const hero = makePlayer(buildHero(scene, LOOK_OF[who]), SPAWN);
  hero.model.root.userData.keep = true;            // герой (и яйцо в руках) переживает смену локации
  const cam = makeCam(SPAWN.face);
  initGame(hero, cam);

  // таймер отдыха (только у Моти): пока замок — игра стоит
  let locked = false;
  function restCheck() {
    if (!kid || locked) return;
    const r = checkRest(save);
    if (r === 'yawn') { SFX.yawn(); puff('🥱', hero.pos.clone().setY(3.6), { size: 1.6, rise: 0.3, life: 2.2 }); persist(); }
    if (r === 'lock') { locked = true; persist(); SFX.yawn(); showLock(() => { unlockRest(save); persist(); locked = false; SFX.fanfare(); }); }
  }
  restCheck();

  // подсказка на первые секунды
  const hint = document.getElementById('hint');
  const touch = matchMedia('(pointer: coarse)').matches;
  hint.textContent = touch ? 'Слева — бежать · справа — крутить камеру' : 'WASD — бежать · мышь — камера · пробел — прыжок';
  setTimeout(() => hint.style.opacity = 0, 6000);

  // ---------- во весь экран: кнопка рядом с таймером ----------
  // Android, Chrome, iPad — разворачиваем и сворачиваем; iPhone так не умеет — подсказываем про экран «Домой»;
  // запущено с домашнего экрана — и так во весь экран, кнопка не нужна
  {
    const btn = document.getElementById('fsBtn');
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const ICON = {
      // четыре стрелки из центра в углы — «больше»; из углов к центру — «меньше»
      open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10L3.5 3.5M3.5 9V3.5H9M14 10l6.5-6.5M15 3.5h5.5V9M10 14l-6.5 6.5M3.5 15v5.5H9M14 14l6.5 6.5M20.5 15v5.5H15"/></svg>',
      close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 3.5L10 10M10 4.5V10H4.5M20.5 3.5L14 10M14 4.5V10h5.5M3.5 20.5L10 14M4.5 14H10v5.5M20.5 20.5L14 14M19.5 14H14v5.5"/></svg>',
    };
    const paint = () => { const o = FS.on(); btn.innerHTML = o ? ICON.close : ICON.open; btn.setAttribute('aria-label', o ? 'Свернуть' : 'Во весь экран'); };
    if (!standalone) { btn.style.display = 'flex'; paint(); }
    document.addEventListener('fullscreenchange', paint); document.addEventListener('webkitfullscreenchange', paint);
    btn.addEventListener('click', e => {
      e.stopPropagation(); SFX.tap();
      if (!FS.can) { toast('📱 На iPhone: нажми «Поделиться» ⬆️ → «На экран „Домой“»<small>и открывай игру с иконки — будет во весь экран</small>'); return; }
      if (FS.on()) FS.exit(); else FS.enter();
    });
  }

  // Кнопка быстрого переключения времени суток (День / Закат / Ночь / Рассвет)
  const timeBtn = document.getElementById('timeBtn');
  if (timeBtn) {
    timeBtn.addEventListener('click', e => {
      e.stopPropagation();
      skipToPhase();
      const ph = getDayPhase();
      const txt = ph === 'night' ? '🌙 Звёздная ночь' : ph === 'sunset' ? '🌇 Тёплый закат' : ph === 'sunrise' ? '🌅 Нежный рассвет' : '☀️ Ясный день';
      toast(txt);
      SFX.tap();
    });
  }
  input.onFirstTouch = () => {
    initAudio();
    if (touch && FS.can && !FS.on()) FS.enter();     // на Android — сразу во весь экран; свернуть — кнопкой
  };

  // счётчик кадров: ?fps
  const fpsEl = document.getElementById('fps'); let fpsN = 0, fpsT = 0;
  if (Q.has('fps')) fpsEl.style.display = 'block';

  let last = performance.now(), stepT = 0, wasGrounded = true, lastVy = 0, pausedDrawn = false;
  // экономный режим: не чаще 30 кадров в секунду; никто не трогает экран 30 с и герой стоит — 15 кадров («дремлет», меньше греется)
  const MIN_FRAME = ECO ? 1000 / 30 - 2 : 0, IDLE_FRAME = 1000 / 15 - 2;
  let lastAct = performance.now(), shN = 0;
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'touchstart']) addEventListener(ev, () => { lastAct = performance.now(); }, { capture: true, passive: true });
  const draw = () => { if (ECO && (++shN & 1)) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); };
  function frame(now) {
    requestAnimationFrame(frame);
    window.__running = true;
    const idle = ECO && now - lastAct > 30000 && hero.speed < 0.1 && !hero.climb && !hero.fly;
    if (now - last < (idle ? IDLE_FRAME : MIN_FRAME)) return;
    const dt = Math.min((now - last) / 1000, idle ? 0.07 : 0.05); last = now;
    if (!window.game?.frozen) update(dt);   // game.frozen — остановить время (для проверок)
  }
  function update(dt) {
    // отдых или записка — игра стоит; картинка не меняется, поэтому рисуем её один раз (под окном видно игру)
    if (locked || noteOpen()) { if (!pausedDrawn) { if (ECO) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); pausedDrawn = true; } return; }
    pausedDrawn = false;
    if (SPY) {                                     // наблюдатель: камера за выбранным игроком, больше ничего
      pollInput();
      updateCam(cam, dt, hero, { look: takeLook(), zoom: takeZoom(), lastLook: input.lastLook });
      updateSpyGame(dt); duoAfterAnimate(dt);
      updateWorld(dt); updateDayNight(dt, hero, level?.id, save); updateFx(dt); followSun(hero.pos); followSky(); updateWater(dt); cullChunks(camera.position);
      draw();
      return;
    }
    restCheck();
    pollInput();
    hero.holdJump = input.jumpHeld;
    updatePlayer(hero, dt, input.move, cam.yaw, takeJump());
    updateCam(cam, dt, hero, { look: takeLook(), zoom: takeZoom(), lastLook: input.lastLook });
    updateGame(dt);
    const isSit = !!hero.sit || !!hero.slide || !!hero.eat || !!hero.relax || !!hero.climb?.seat || !!hero.climb?.sitPose;   // sitPose — верхом на трицератопсе
    const isSleep = !!hero.sleeping || !!hero.sleep || !!hero.climb?.sleep || !!hero.climb?.lie;   // lie — гамак в бухте (только поза)
    animateHero(hero.model, dt, { speed: hero.animSpeed ?? hero.speed, maxSpeed: WALK, air: !hero.grounded && !hero.climb?.stand, vy: hero.vel.y, carry: !!hero.carrying || (!!hero.climb && !hero.climb.seat && !hero.climb.sitPose && !hero.climb.stand), stun: hero.stun > 0,
      tool: (isSit || isSleep) ? null : (hero.gardenTool || hero.digTool || hero.toolOut), swing: hero.swing ? hero.swing.t : hero.dig ? hero.dig.t : -1, glide: hero.gliding, chute: !!hero.chute, sit: isSit, swim: !!hero.swim, spa: hero.spa, spaK: hero.spaK, ride: hero.fly ? 1 : hero.passenger ? 2 : hero.mounted || hero.tank || hero.heli ? 1 : 0,
      dacha: hero.dachaAnim, dachaK: hero.dachaK || 0, sleep: isSleep });
    duoAfterAnimate(dt);                // вдвоём: рядом — сердечки
    updateWorld(dt);
    updateDayNight(dt, hero, level?.id, save);
    updateFx(dt);
    followSun(hero.pos); followSky(); updateWater(dt); cullChunks(camera.position);

    // звуки шагов, прыжка и приземления
    if (hero.jumped) SFX.jump();
    if (hero.grounded && !wasGrounded) { SFX.land(); if (lastVy < -9) dust(hero.pos); }
    lastVy = Math.min(hero.vel.y, 0);      // скорость падения в прошлом кадре — для пыли при приземлении
    wasGrounded = hero.grounded;
    if (hero.grounded && hero.speed > 2) { stepT -= dt * hero.speed / WALK; if (stepT <= 0) { stepT = 0.28; SFX.step(); } }

    draw();

    if (Q.has('fps')) { fpsN++; fpsT += dt; if (fpsT >= 1) { fpsEl.textContent = fpsN + ' fps'; fpsN = 0; fpsT = 0; } }
  }
  requestAnimationFrame(frame);

  // для отладки в консоли
  // game.tick(сек) — прогнать игру вперёд без экрана (для проверок)
  window.game = { hero, cam, input, get save() { return save; }, tick(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); } };
}
