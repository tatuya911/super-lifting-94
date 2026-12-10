/*
 * SUPER LIFTING '94 - main.js
 * 起動処理：フォント読込待ち → ゲーム生成 → 固定ステップループ、UIトグルの接続。
 */
(function () {
  'use strict';
  const SL = window.SL;
  const C = SL.C;

  function loadSettings() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const def = { sound: true, crt: true, pad: coarse };
    try {
      return Object.assign(def, JSON.parse(window.localStorage.getItem(C.SETTINGS_KEY)) || {});
    } catch (e) {
      return def;
    }
  }
  function saveSettings(s) {
    try {
      window.localStorage.setItem(C.SETTINGS_KEY, JSON.stringify(s));
    } catch (e) {
      /* noop */
    }
  }

  function boot() {
    const canvas = document.getElementById('game-canvas');
    const settings = loadSettings();
    const game = new SL.Game(canvas);
    SL.game = game; // デバッグ用

    const btnSound = document.getElementById('toggle-sound');
    const btnCrt = document.getElementById('toggle-crt');
    const btnPad = document.getElementById('toggle-pad');
    const btnReset = document.getElementById('reset-ranking');
    const crt = document.getElementById('crt-overlay');
    const pad = document.getElementById('virtual-pad');

    function apply() {
      SL.audio.setEnabled(settings.sound);
      btnSound.setAttribute('aria-pressed', String(settings.sound));
      btnSound.querySelector('.state').textContent = settings.sound ? 'ON' : 'OFF';
      crt.classList.toggle('is-off', !settings.crt);
      btnCrt.setAttribute('aria-pressed', String(settings.crt));
      btnCrt.querySelector('.state').textContent = settings.crt ? 'ON' : 'OFF';
      pad.classList.toggle('is-hidden', !settings.pad);
      btnPad.setAttribute('aria-pressed', String(settings.pad));
      btnPad.querySelector('.state').textContent = settings.pad ? 'ON' : 'OFF';
      saveSettings(settings);
    }
    const bindToggle = (btn, key) =>
      btn.addEventListener('click', () => {
        settings[key] = !settings[key];
        apply();
        btn.blur();
      });
    bindToggle(btnSound, 'sound');
    bindToggle(btnCrt, 'crt');
    bindToggle(btnPad, 'pad');
    btnReset.addEventListener('click', () => {
      btnReset.blur();
      if (window.confirm('ランキングを初期状態（CPUのみ）に戻しますか？')) {
        SL.ranking.reset();
        game.highlight = -1;
      }
    });
    apply();

    SL.input.init({
      onAny: () => {
        SL.audio.unlock();
        if (game.state === 'TITLE') SL.audio.startBgm();
      },
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && game.state === 'PLAYING') game.paused = true;
    });

    const STEP = 1000 / 60;
    let last = performance.now();
    let acc = 0;
    function frame(now) {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP) {
        game.update();
        SL.input.endFrame();
        acc -= STEP;
      }
      game.draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const timeout = new Promise((r) => setTimeout(r, 2000));
    const load = Promise.all([
      document.fonts.load('8px "Press Start 2P"'),
      document.fonts.load('16px "Press Start 2P"'),
    ]).catch(() => null);
    return Promise.race([load, timeout]);
  }

  window.addEventListener('DOMContentLoaded', () => {
    Promise.all([fontsReady(), SL.sprites.loadAssets()]).then(boot);
  });
})();
