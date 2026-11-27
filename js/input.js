/*
 * SUPER LIFTING '94 - input.js
 * キーボードと仮想SFCパッドを統合し、held（押下中）/ pressed（このフレームで押された）を管理する。
 */
(function () {
  'use strict';
  const SL = window.SL;

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    KeyZ: 'B',
    Space: 'B',
    KeyX: 'A',
    ShiftLeft: 'A',
    ShiftRight: 'A',
    KeyC: 'Y',
    KeyJ: 'Y',
    KeyV: 'X',
    KeyK: 'X',
    Enter: 'START',
    KeyP: 'START',
  };

  const I = (SL.input = { held: {}, pressed: {}, onAny: null });

  function down(b) {
    if (!I.held[b]) I.pressed[b] = true;
    I.held[b] = true;
  }
  function up(b) {
    I.held[b] = false;
  }

  I.init = function (opts) {
    I.onAny = (opts && opts.onAny) || null;

    window.addEventListener('keydown', (e) => {
      if (I.onAny) I.onAny();
      const b = KEYMAP[e.code];
      if (!b) return;
      e.preventDefault();
      if (e.repeat) return;
      down(b);
    });
    window.addEventListener('keyup', (e) => {
      const b = KEYMAP[e.code];
      if (!b) return;
      e.preventDefault();
      up(b);
    });
    window.addEventListener('blur', () => {
      I.held = {};
    });

    // 仮想パッド（マルチタッチ対応。十字キーは指を滑らせて方向切替可能）
    const ptr = new Map();
    const press = (el, id) => {
      const b = el.dataset.btn;
      ptr.set(id, { b, el });
      el.classList.add('is-down');
      down(b);
    };
    const release = (e) => {
      const r = ptr.get(e.pointerId);
      if (!r) return;
      up(r.b);
      r.el.classList.remove('is-down');
      ptr.delete(e.pointerId);
    };
    document.querySelectorAll('[data-btn]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (I.onAny) I.onAny();
        try {
          el.releasePointerCapture(e.pointerId);
        } catch (_) {
          /* noop */
        }
        press(el, e.pointerId);
      });
    });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('pointermove', (e) => {
      const r = ptr.get(e.pointerId);
      if (!r || !r.el.closest('.dpad')) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const t = hit && hit.closest ? hit.closest('.dpad [data-btn]') : null;
      if (t && t !== r.el) {
        up(r.b);
        r.el.classList.remove('is-down');
        ptr.delete(e.pointerId);
        press(t, e.pointerId);
      }
    });
    document.querySelectorAll('.pad').forEach((p) =>
      p.addEventListener('contextmenu', (e) => e.preventDefault())
    );
  };

  I.endFrame = function () {
    I.pressed = {};
  };
})();
