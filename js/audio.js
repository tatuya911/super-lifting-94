/*
 * SUPER LIFTING '94 - audio.js
 * Web Audio API だけで鳴らす 16-bit 風 BGM と効果音。外部音声ファイル不要。
 */
(function () {
  'use strict';
  const SL = window.SL;
  const A = (SL.audio = {});

  let ctx = null;
  let master = null;
  let sfxGain = null;
  let bgmGain = null;
  let noiseBuf = null;

  A.enabled = true;
  const MASTER_VOL = 0.5;

  A.unlock = function () {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = A.enabled ? MASTER_VOL : 0;
      master.connect(ctx.destination);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.6;
      sfxGain.connect(master);
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.3;
      bgmGain.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  };

  A.setEnabled = function (on) {
    A.enabled = on;
    if (master) master.gain.setTargetAtTime(on ? MASTER_VOL : 0, ctx.currentTime, 0.02);
  };

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function tone(freq, start, dur, opt) {
    const o = opt || {};
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const vol = o.vol || 0.2;
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, start);
    if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(o.endFreq, start + dur);
    if (o.vib) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = o.vib;
      lg.gain.value = freq * 0.03;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(start);
      lfo.stop(start + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(o.dest || sfxGain);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(start, dur, opt) {
    const o = opt || {};
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = o.freq || 1000;
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    const vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(o.dest || sfxGain);
    src.start(start);
    src.stop(start + dur + 0.05);
  }

  /* ---------------- 効果音 ---------------- */
  A.play = function (name, delay) {
    if (!ctx || !A.enabled) return;
    const t = ctx.currentTime + (delay || 0);
    switch (name) {
      case 'kick':
        tone(220, t, 0.08, { vol: 0.22, endFreq: 110 });
        tone(660, t, 0.05, { vol: 0.1 });
        noise(t, 0.05, { vol: 0.3, freq: 400, filter: 'lowpass' });
        break;
      case 'just':
        noise(t, 0.05, { vol: 0.3, freq: 500, filter: 'lowpass' });
        tone(988, t, 0.06, { vol: 0.18 });
        tone(1319, t + 0.06, 0.14, { vol: 0.18 });
        break;
      case 'high':
        tone(300, t, 0.22, { vol: 0.18, endFreq: 1400 });
        noise(t, 0.08, { vol: 0.3, freq: 600, filter: 'lowpass' });
        break;
      case 'jump':
        tone(240, t, 0.13, { vol: 0.15, endFreq: 660 });
        tone(360, t + 0.02, 0.09, { vol: 0.09, endFreq: 780, type: 'triangle' });
        break;
      case 'slide':
        noise(t, 0.18, { vol: 0.24, freq: 1400, q: 0.7, attack: 0.01 });
        tone(180, t, 0.12, { vol: 0.14, endFreq: 90, type: 'triangle' });
        break;
      case 'miss':
        tone(200, t, 0.1, { vol: 0.14, endFreq: 95, type: 'triangle' });
        break;
      case 'tick':
        tone(1200, t, 0.04, { vol: 0.1, type: 'triangle' });
        break;
      case 'whoosh':
        noise(t, 0.28, { vol: 0.18, freq: 2000, q: 0.8, attack: 0.08 });
        break;
      case 'small':
        [84, 88, 91].forEach((m, i) => tone(mtof(m), t + i * 0.045, 0.08, { vol: 0.13 }));
        break;
      case 'big':
        [72, 76, 79, 84].forEach((m, i) =>
          tone(mtof(m), t + i * 0.07, i === 3 ? 0.38 : 0.1, { vol: 0.16 })
        );
        [60, 64, 67, 72].forEach((m, i) =>
          tone(mtof(m), t + i * 0.07, i === 3 ? 0.38 : 0.1, { vol: 0.12, type: 'triangle' })
        );
        break;
      case 'fever':
        for (let i = 0; i < 12; i++) {
          const m = 60 + [0, 4, 7, 12][i % 4] + Math.floor(i / 4) * 12;
          tone(mtof(m), t + i * 0.05, 0.09, { vol: 0.14 });
        }
        break;
      case 'cheer':
        noise(t, 1.5, { vol: 0.2, freq: 1100, q: 0.5, attack: 0.25 });
        noise(t + 0.05, 1.2, { vol: 0.1, freq: 2600, q: 1.2, attack: 0.2 });
        break;
      case 'whistle':
        tone(2600, t, 0.16, { type: 'sine', vol: 0.16, vib: 30 });
        tone(2600, t + 0.22, 0.55, { type: 'sine', vol: 0.16, vib: 30 });
        break;
      case 'over':
        [67, 64, 60, 55, 48].forEach((m, i) =>
          tone(mtof(m), t + i * 0.16, i === 4 ? 0.6 : 0.15, { vol: 0.16 })
        );
        break;
      case 'cursor':
        tone(880, t, 0.04, { vol: 0.1 });
        break;
      case 'select':
        tone(660, t, 0.05, { vol: 0.13 });
        tone(1320, t + 0.05, 0.08, { vol: 0.13 });
        break;
      case 'fanfare': {
        const seq = [72, 72, 72, 77, 0, 76, 77, 84];
        const len = [0.1, 0.1, 0.1, 0.3, 0.06, 0.1, 0.1, 0.6];
        let tt = t;
        seq.forEach((m, i) => {
          if (m) {
            tone(mtof(m), tt, len[i], { vol: 0.15 });
            tone(mtof(m - 12), tt, len[i], { vol: 0.1, type: 'triangle' });
          }
          tt += len[i] + 0.02;
        });
        break;
      }
      case 'wind':
        noise(t, 0.9, { vol: 0.12, freq: 500, q: 0.7, attack: 0.3 });
        break;
      default:
        break;
    }
  };

  /* ---------------- BGM シーケンサ ---------------- */
  // 8小節 x 8ステップ（8分音符）。0 は休符。
  const MELODY = [
    [72, 0, 76, 79, 76, 72, 74, 76],
    [77, 76, 74, 72, 69, 0, 72, 0],
    [69, 72, 77, 76, 74, 72, 74, 77],
    [79, 0, 77, 76, 74, 71, 74, 0],
    [72, 0, 76, 79, 84, 83, 81, 79],
    [81, 0, 79, 76, 72, 0, 76, 0],
    [77, 76, 74, 72, 74, 76, 77, 79],
    [76, 0, 74, 0, 72, 0, 0, 0],
  ];
  const ROOTS = [48, 45, 41, 43, 48, 45, 41, 43];

  let bgmOn = false;
  let bgmTimer = null;
  let step = 0;
  let nextTime = 0;
  let tempo = 140;
  let fever = false;

  function playStep(s, time) {
    const bar = Math.floor(s / 8) % 8;
    const i = s % 8;
    const sd = 60 / tempo / 2;
    const m = MELODY[bar][i];
    if (m) {
      tone(mtof(m), time, sd * 0.9, { vol: 0.08, dest: bgmGain });
      if (fever) tone(mtof(m + 12), time, sd * 0.6, { vol: 0.035, type: 'triangle', dest: bgmGain });
    }
    const root = ROOTS[bar];
    tone(mtof(i % 2 ? root + 12 : root), time, sd * 0.8, { vol: 0.2, type: 'triangle', dest: bgmGain });
    if (i % 4 === 0) tone(130, time, 0.12, { type: 'sine', vol: 0.35, endFreq: 40, dest: bgmGain });
    if (i % 4 === 2) noise(time, 0.1, { vol: 0.14, freq: 1800, dest: bgmGain });
    noise(time, 0.03, { vol: 0.04, freq: 8000, filter: 'highpass', dest: bgmGain });
    if (fever) noise(time + sd / 2, 0.03, { vol: 0.04, freq: 9000, filter: 'highpass', dest: bgmGain });
  }

  function schedule() {
    if (!ctx) return;
    if (nextTime < ctx.currentTime - 0.2) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.12) {
      playStep(step, nextTime);
      nextTime += 60 / tempo / 2;
      step = (step + 1) % 64;
    }
  }

  A.startBgm = function () {
    if (!ctx || bgmOn) return;
    bgmOn = true;
    step = 0;
    nextTime = ctx.currentTime + 0.08;
    bgmTimer = setInterval(schedule, 25);
  };

  A.stopBgm = function () {
    bgmOn = false;
    if (bgmTimer) clearInterval(bgmTimer);
    bgmTimer = null;
  };

  A.setFever = function (on) {
    fever = on;
    tempo = on ? 172 : 140;
  };
})();
