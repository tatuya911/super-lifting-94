/*
 * SUPER LIFTING '94 - game.js
 * 固定60FPSのゲーム本体：状態遷移・物理・キック判定・空中技・フィーバー・風・演出。
 */
(function () {
  'use strict';
  const SL = window.SL;
  const C = SL.C;
  const S = SL.sprites;
  const A = SL.audio;
  const I = SL.input;
  const RK = SL.ranking;
  const T = SL.TRICKS;
  const NAME_CHARS = SL.NAME_CHARS;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH', '9TH', '10TH'];
  const CONFETTI = ['#f83828', '#f8d800', '#38e838', '#38b8f8', '#f878d8', '#f8f8f8'];

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.bg = S.buildBackground();
      this.t = 0;
      this.state = 'TITLE';
      this.menu = 0;
      this.paused = false;
      this.highlight = -1;
      this.nameChars = [0, 0, 0];
      this.nameCursor = 0;
      this.resetRun();
    }

    resetRun() {
      this.player = {
        x: 150, y: 0, vy: 0, facing: 1,
        anim: null, animT: 0, hit: false,
        slideDir: 1, slideVx: 0,
        trick: null, trickT: 0, trickDir: 1,
        airKickUsed: false, airTrickUsed: false,
        runT: 0, moving: false,
      };
      this.ball = { x: 162, y: C.GROUND - C.BALL_R - 1, vx: 0, vy: 0, rot: 0, cd: 0 };
      this.score = 0;
      this.lifts = 0;
      this.chain = 0;
      this.maxChain = 0;
      this.lastTrick = null;
      this.trickCount = 0;
      this.justCount = 0;
      this.gauge = 0;
      this.fever = 0;
      this.wind = 0;
      this.popups = [];
      this.particles = [];
      this.hitstop = 0;
      this.shake = 0;
      this.overT = 0;
      this.readyT = 0;
      this.rankIn = false;
      this.paused = false;
    }

    get hi() {
      return RK.top().score;
    }

    /* ======================= UPDATE ======================= */
    update() {
      this.t++;
      if (this.state === 'PLAYING' && I.pressed.START) {
        this.paused = !this.paused;
        A.play('cursor');
      }
      switch (this.state) {
        case 'TITLE': this.updateTitle(); break;
        case 'READY': this.updateReady(); break;
        case 'PLAYING': if (!this.paused) this.updatePlaying(); break;
        case 'GAME_OVER': this.updateOver(); break;
        case 'NAME_ENTRY': this.updateName(); break;
        case 'RANKING': this.updateRanking(); break;
        default: break;
      }
      if (!this.paused) this.updateFx();
    }

    goTitle() {
      this.resetRun();
      this.state = 'TITLE';
      this.menu = 0;
      A.setFever(false);
      A.startBgm();
    }

    updateTitle() {
      // デモ：選手がリフティングし続ける
      const p = this.player;
      const b = this.ball;
      p.x = 262;
      p.facing = -1;
      const ph = (this.t % 70) / 70;
      b.x = p.x - 14;
      b.y = C.GROUND - 14 - Math.sin(ph * Math.PI) * 64;
      b.rot += 0.15;
      if (I.pressed.up || I.pressed.down) {
        this.menu = 1 - this.menu;
        A.play('cursor');
      }
      if (I.pressed.START || I.pressed.B || I.pressed.A || I.pressed.Y) {
        A.play('select');
        if (this.menu === 0) this.startReady();
        else {
          this.highlight = -1;
          this.state = 'RANKING';
        }
      }
    }

    startReady() {
      this.resetRun();
      this.state = 'READY';
      A.setFever(false);
      A.startBgm();
    }

    updateReady() {
      this.readyT++;
      this.movePlayer();
      const p = this.player;
      const b = this.ball;
      b.x = p.x + p.facing * 12;
      b.y = C.GROUND - C.BALL_R - 1;
      if (this.readyT > 20 && I.pressed.Y) {
        p.anim = 'kick';
        p.animT = 0;
        p.hit = true;
        this.state = 'PLAYING';
        this.kick(false, true);
      }
    }

    movePlayer() {
      const p = this.player;
      const dx = (I.held.left ? -1 : 0) + (I.held.right ? 1 : 0);
      p.moving = dx !== 0;
      if (dx) {
        p.x = clamp(p.x + dx * C.PLAYER_SPEED, 14, 306);
        p.facing = dx;
        p.runT++;
      } else {
        p.runT = 0;
      }
    }

    startJump() {
      const p = this.player;
      p.vy = C.JUMP_VY;
      p.y += p.vy;
      p.airKickUsed = false;
      p.airTrickUsed = false;
      this.dust(p.x, C.GROUND);
      A.play('jump');
    }

    landPlayer() {
      const p = this.player;
      p.y = 0;
      p.vy = 0;
      p.airKickUsed = false;
      p.airTrickUsed = false;
      this.dust(p.x, C.GROUND);
    }

    canSlide() {
      const p = this.player;
      const b = this.ball;
      const horiz = (I.held.left ? -1 : 0) + (I.held.right ? 1 : 0);
      const dx = b.x - p.x;
      const adx = Math.abs(dx);
      return (
        b.cd === 0 &&
        b.vy > -1.5 &&
        b.y >= C.GROUND - C.SLIDE_REACH_TOP &&
        adx > C.REACH_X &&
        adx <= C.SLIDE_REACH_X &&
        horiz !== 0 &&
        Math.sign(horiz) === Math.sign(dx)
      );
    }

    inReach(kind) {
      const p = this.player;
      const b = this.ball;
      const isAir = kind === 'airkick';
      const isSlide = kind === 'slide';
      const reachX = isSlide ? C.SLIDE_HIT_X : isAir ? C.AIR_REACH_X : C.REACH_X;
      const footY = C.GROUND + p.y;
      const inY = isAir
        ? b.y >= footY - C.REACH_TOP && b.y <= footY + 12
        : b.y >= C.GROUND - C.REACH_TOP;
      return b.cd === 0 && b.vy > -1.5 && Math.abs(b.x - p.x) <= reachX && inY;
    }

    updatePlaying() {
      if (this.hitstop > 0) {
        this.hitstop--;
        return;
      }
      const p = this.player;
      const b = this.ball;

      if (p.trick) {
        const tr = T[p.trick];
        p.trickT++;
        if (p.trick === 'spin') {
          p.x = clamp(p.x + p.trickDir * 0.9, 14, 306);
          if (p.trickT % 5 === 0) this.dust(p.x, C.GROUND);
        }
        if (p.trick === 'breakspin') {
          p.x = clamp(p.x + p.trickDir * 0.4, 14, 306);
          if (p.trickT % 5 === 0) this.dust(p.x, C.GROUND);
        }
        if (p.trick === 'airtwist') p.x = clamp(p.x + p.trickDir * 1.1, 14, 306);
        if (p.trick === 'skyhurricane') p.x = clamp(p.x + p.trickDir * 0.7, 14, 306);

        if (tr.air) {
          if (tr.big && p.trickT % 4 === 0) {
            this.particles.push({
              x: p.x + rand(-8, 8), y: C.GROUND + p.y - 24 + rand(-8, 8),
              vx: rand(-0.5, 0.5), vy: rand(-0.3, 0.4), g: 0.01,
              color: p.trick === 'skyhurricane' ? '#78e8ff' : '#f8e858', life: 14, size: 2, star: true,
            });
          }
          p.vy += C.AIR_TRICK_GRAVITY;
          p.y += p.vy;
          if (p.y >= 0) {
            this.landPlayer();
            if (p.trickT >= tr.frames) this.completeTrick();
            else this.cancelAirTrick();
          } else if (p.trickT >= tr.frames) {
            this.completeTrick();
          }
        } else if (p.trickT >= tr.frames) {
          this.completeTrick();
        }
      } else if (p.anim) {
        p.animT++;
        const isAir = p.anim === 'airkick';
        const isSlide = p.anim === 'slide';
        if (isSlide && p.animT <= C.SLIDE_ACTIVE) {
          p.x = clamp(p.x + p.slideDir * p.slideVx, 14, 306);
          p.slideVx *= C.SLIDE_DRAG;
          if (p.animT % 3 === 0) this.dust(p.x - p.slideDir * 8, C.GROUND);
        } else if (p.y < 0 || p.vy < 0) {
          this.movePlayer();
          p.vy += C.PLAYER_GRAVITY;
          p.y += p.vy;
          if (p.y >= 0) this.landPlayer();
        }
        const active = isSlide ? C.SLIDE_ACTIVE : isAir ? C.AIR_KICK_ACTIVE : C.KICK_ACTIVE;
        const len = isSlide ? C.SLIDE_ANIM : isAir ? C.AIR_KICK_ANIM : C.KICK_ANIM;
        if (!p.hit && p.animT <= active && this.inReach(p.anim)) {
          p.hit = true;
          this.kick(isAir, false, isSlide);
        }
        // 空中リフティングヒット後は空中技で硬直キャンセル連携できる
        if (isAir && p.hit && p.y < 0 && !p.airTrickUsed) {
          if (I.pressed.A) {
            p.anim = null;
            this.startTrick(false, true);
          } else if (I.pressed.X) {
            p.anim = null;
            this.startTrick(true, true);
          }
        }
        if (p.anim && p.animT >= len) p.anim = null;
      } else {
        this.movePlayer();
        if (p.y === 0 && p.vy === 0) {
          if (I.pressed.B) this.startJump();
          else if (I.pressed.Y) this.startKick(false);
          else if (I.pressed.A) this.startTrick(false, false);
          else if (I.pressed.X) this.startTrick(true, false);
        } else {
          p.vy += C.PLAYER_GRAVITY;
          p.y += p.vy;
          if (p.y >= 0) {
            this.landPlayer();
          } else {
            if (I.pressed.Y && !p.airKickUsed) this.startKick(true);
            else if (I.pressed.A && !p.airTrickUsed) this.startTrick(false, true);
            else if (I.pressed.X && !p.airTrickUsed) this.startTrick(true, true);
          }
        }
      }

      // ボール物理
      b.vy += C.GRAVITY;
      b.vx += this.wind * C.WIND_ACCEL;
      b.x += b.vx;
      b.y += b.vy;
      b.rot += b.vx * 0.3 + (b.vy < 0 ? 0.22 : 0.12);
      if (b.cd > 0) b.cd--;
      const wall = C.BALL_R + 2;
      if (b.x < wall) {
        b.x = wall;
        b.vx = Math.abs(b.vx) * 0.6;
      }
      if (b.x > C.W - wall) {
        b.x = C.W - wall;
        b.vx = -Math.abs(b.vx) * 0.6;
      }

      // フィーバー
      if (this.fever > 0) {
        this.fever--;
        if (this.fever === 0) {
          this.gauge = 0;
          A.setFever(false);
          this.popup(160, 70, 'FEVER END', '#d0d8f8', true);
        }
      } else if (this.gauge >= 100) {
        this.startFever();
      } else {
        this.gauge = Math.max(0, this.gauge - C.GAUGE_DECAY);
      }

      if (b.y + C.BALL_R >= C.GROUND) this.gameOver();
    }

    startKick(isAir) {
      const p = this.player;
      if (!isAir && this.canSlide()) {
        p.anim = 'slide';
        p.animT = 0;
        p.hit = false;
        p.slideDir = this.ball.x >= p.x ? 1 : -1;
        p.facing = p.slideDir;
        p.slideVx = C.SLIDE_SPEED;
        this.dust(p.x, C.GROUND);
        A.play('slide');
        return;
      }
      p.anim = isAir ? 'airkick' : 'kick';
      p.animT = 0;
      p.hit = false;
      if (isAir) p.airKickUsed = true;
    }

    kick(isAir, first, isSlide) {
      const p = this.player;
      const b = this.ball;
      const just = !isAir && !first && b.y >= C.GROUND - C.JUST_TOP;
      b.vy = isAir ? C.AIR_KICK_VY : isSlide ? C.SLIDE_KICK_VY : just ? C.JUST_VY : C.KICK_VY;
      const dir = (I.held.left ? -1 : 0) + (I.held.right ? 1 : 0);
      const dx = b.x - p.x;
      b.vx = clamp(dx * C.KICK_VX_FACTOR + dir * C.STEER_VX + rand(-0.2, 0.2) * (isAir ? 1.8 : 1), -C.MAX_VX, C.MAX_VX);
      if (Math.abs(dx) > 1) p.facing = dx > 0 ? 1 : -1;
      b.cd = C.BALL_COOLDOWN;
      if (isAir) p.vy = Math.min(p.vy, C.AIR_KICK_HOP_VY);
      this.lifts++;
      this.chain = 0;
      this.lastTrick = null;

      const base = just ? C.JUST_POINTS : isAir ? C.AIR_LIFT_POINTS : C.LIFT_POINTS;
      const v = this.addScore(base, 1);
      if (just) {
        this.justCount++;
        this.popup(b.x, b.y - 14, (isSlide ? 'SLIDE JUST! +' : 'JUST! +') + v, '#f8f8a0');
        this.hitstop = 3;
        this.sparkle(b.x, b.y, '#f8f8a0', 8);
        A.play('just');
        this.addGauge(4);
      } else if (isAir) {
        this.popup(b.x, Math.max(30, b.y - 14), 'AIR LIFT +' + v, '#78e0f8');
        this.shake = 5;
        this.sparkle(b.x, b.y, '#78e0f8', 7);
        A.play('high');
        this.addGauge(4);
      } else if (isSlide) {
        this.popup(b.x, b.y - 14, 'SLIDE! +' + v, '#a8f8c8');
        this.sparkle(b.x, b.y, '#a8f8c8', 5);
        A.play('kick');
        this.addGauge(2);
      } else {
        this.popup(b.x, b.y - 14, '+' + v, '#ffffff');
        A.play('kick');
        this.addGauge(2);
      }
      if (!isAir) this.dust(b.x, C.GROUND);
      this.updateWind();
      if (this.lifts % 25 === 0) {
        this.popup(160, 60, this.lifts + ' LIFTS!', '#f8d800', true);
        A.play('cheer');
      }
    }

    startTrick(big, isAir) {
      const p = this.player;
      const h = I.held;
      const horiz = (h.left ? -1 : 0) + (h.right ? 1 : 0);
      let key;
      if (isAir) {
        if (!big) key = horiz ? 'airtwist' : 'starjump';
        else key = horiz ? 'skyhurricane' : 'moonsault';
        p.airTrickUsed = true;
        p.vy = clamp(p.vy, -1.0, 0.35);
      } else {
        if (!big) key = horiz ? 'spin' : h.up ? 'wink' : 'guts';
        else key = horiz ? 'breakspin' : h.down ? 'crowd' : 'backflip';
      }
      p.trick = key;
      p.trickT = 0;
      p.trickDir = horiz || p.facing;
      if (horiz) p.facing = horiz;
      A.play(big ? 'whoosh' : 'tick');
    }

    cancelAirTrick() {
      const p = this.player;
      p.trick = null;
      p.trickT = 0;
      this.popup(p.x, C.GROUND - 48, 'TOO LOW!', '#f89868');
      A.play('miss');
    }

    completeTrick() {
      const p = this.player;
      const tr = T[p.trick];
      const chained = this.chain > 0;
      const mult = 1 + C.CHAIN_STEP * this.chain;
      const v = this.addScore(tr.points, mult);
      let bonus = 0;
      if (this.lastTrick && this.lastTrick !== p.trick) bonus = this.addScore(C.VARIETY_BONUS, 1);
      this.chain++;
      this.maxChain = Math.max(this.maxChain, this.chain);
      this.trickCount++;
      this.lastTrick = p.trick;
      this.addGauge(tr.heat);

      const px = p.x;
      const py = Math.max(32, C.GROUND + p.y - 76);
      const sy = C.GROUND + p.y - 30;
      this.popup(px, py, tr.name, tr.big ? '#f8d800' : tr.air ? '#78f0ff' : '#88f888');
      this.popup(px, py + 11, '+' + v + (chained ? ' x' + mult.toFixed(1) : ''), '#ffffff');
      if (bonus) this.popup(px, py + 22, 'VARIETY +' + bonus, '#f888d8');
      if (tr.big) {
        this.hitstop = 4;
        this.sparkle(px, sy, tr.air ? '#78f0ff' : '#f8d800', 14);
        A.play('big');
        A.play('cheer');
      } else {
        this.sparkle(px, sy - 4, tr.air ? '#98f8ff' : '#a8f8a8', 6);
        A.play('small');
      }
      if (p.trick === 'wink') this.stars(px + p.facing * 8, sy - 12);
      if (p.trick === 'starjump') this.stars(px, sy - 10);
      p.trick = null;
      p.trickT = 0;
    }

    addScore(base, mult) {
      const v = Math.round(base * mult * (this.fever > 0 ? 2 : 1));
      this.score += v;
      return v;
    }

    addGauge(n) {
      if (this.fever > 0) return;
      this.gauge = Math.min(100, this.gauge + n);
    }

    startFever() {
      this.fever = C.FEVER_FRAMES;
      this.gauge = 100;
      this.shake = 8;
      A.setFever(true);
      A.play('fever');
      A.play('cheer');
      this.popup(160, 74, 'FEVER!! SCORE x2', '#f8d800', true);
    }

    updateWind() {
      if (this.lifts < C.WIND_START) return;
      if ((this.lifts - C.WIND_START) % C.WIND_INTERVAL !== 0) return;
      const lv = Math.min(C.WIND_MAX_LEVEL, 1 + Math.floor((this.lifts - C.WIND_START) / 20));
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.wind = dir * lv;
      this.popup(160, 88, 'WIND ' + (dir > 0 ? '>>' : '<<') + ' LV' + lv, '#a8e8ff', true);
      A.play('wind');
    }

    gameOver() {
      const b = this.ball;
      this.state = 'GAME_OVER';
      this.overT = 0;
      b.y = C.GROUND - C.BALL_R;
      b.vy = -2.2;
      b.vx *= 0.5;
      this.player.trick = null;
      this.player.anim = null;
      this.fever = 0;
      this.shake = 6;
      A.setFever(false);
      A.stopBgm();
      A.play('whistle');
      A.play('over', 0.9);
      this.rankIn = RK.isRankIn(this.score);
      this.dust(b.x, C.GROUND);
    }

    updateOver() {
      this.overT++;
      const p = this.player;
      if (p.y < 0) {
        p.vy += C.PLAYER_GRAVITY;
        p.y = Math.min(0, p.y + p.vy);
        if (p.y === 0) p.vy = 0;
      }
      const b = this.ball;
      b.vy += C.GRAVITY;
      b.x += b.vx;
      b.y += b.vy;
      if (b.y + C.BALL_R >= C.GROUND) {
        b.y = C.GROUND - C.BALL_R;
        b.vy = Math.abs(b.vy) < 0.6 ? 0 : -b.vy * 0.45;
        b.vx *= 0.8;
      }
      b.rot += b.vx * 0.3;
      if (this.overT > 70 && (I.pressed.START || I.pressed.B || I.pressed.A || I.pressed.Y)) {
        A.play('select');
        if (this.rankIn) {
          const last = RK.getLastName();
          this.nameChars = last.split('').map((ch) => Math.max(0, NAME_CHARS.indexOf(ch)));
          this.nameCursor = 0;
          this.state = 'NAME_ENTRY';
        } else {
          this.highlight = -1;
          this.state = 'RANKING';
        }
      }
    }

    updateName() {
      const n = NAME_CHARS.length;
      const c = this.nameCursor;
      if (I.pressed.up) {
        this.nameChars[c] = (this.nameChars[c] + 1) % n;
        A.play('cursor');
      }
      if (I.pressed.down) {
        this.nameChars[c] = (this.nameChars[c] - 1 + n) % n;
        A.play('cursor');
      }
      if ((I.pressed.left || I.pressed.Y) && c > 0) {
        this.nameCursor--;
        A.play('cursor');
      }
      if (I.pressed.right && c < 2) {
        this.nameCursor++;
        A.play('cursor');
      }
      if (I.pressed.START || ((I.pressed.B || I.pressed.A) && c === 2)) {
        const name = this.nameChars.map((i) => NAME_CHARS[i]).join('');
        const entry = { name, score: this.score, lifts: this.lifts, cpu: false };
        this.highlight = RK.insert(entry);
        RK.setLastName(name);
        this.state = 'RANKING';
        A.play('fanfare');
      } else if ((I.pressed.B || I.pressed.A) && c < 2) {
        this.nameCursor++;
        A.play('select');
      }
    }

    updateRanking() {
      if (I.pressed.START || I.pressed.B || I.pressed.A || I.pressed.Y) {
        A.play('select');
        this.goTitle();
      }
    }

    /* ======================= FX ======================= */
    popup(x, y, text, color, big) {
      this.popups.push({ x, y, text, color, big: !!big, t: 0, life: big ? 80 : 50 });
    }
    sparkle(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const s = rand(1, 2.2);
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.04, color, life: 22, size: 2 });
      }
    }
    stars(x, y) {
      for (let i = 0; i < 5; i++) {
        this.particles.push({ x, y, vx: rand(-0.4, 1.2) * this.player.facing, vy: rand(-1.5, -0.5), g: 0, color: '#f8e858', life: 30, size: 2, star: true });
      }
    }
    dust(x, y) {
      for (let i = 0; i < 6; i++) {
        this.particles.push({ x: x + rand(-4, 4), y: y - 1, vx: rand(-0.8, 0.8), vy: rand(-0.9, -0.2), g: 0.03, color: '#c8e8a8', life: 16, size: 1 });
      }
    }

    updateFx() {
      if (this.shake > 0) this.shake--;
      if (this.fever > 0 && this.state === 'PLAYING') {
        for (let k = 0; k < 2; k++) {
          this.particles.push({ x: rand(0, C.W), y: 20, vx: rand(-0.3, 0.3), vy: rand(0.6, 1.3), g: 0, color: CONFETTI[Math.floor(rand(0, CONFETTI.length))], life: 170, size: 2, confetti: true, ph: rand(0, 6) });
        }
      }
      for (const q of this.particles) {
        if (q.confetti) q.x += Math.sin(this.t * 0.08 + q.ph) * 0.5;
        q.x += q.vx;
        q.y += q.vy;
        q.vy += q.g;
        q.life--;
      }
      this.particles = this.particles.filter((q) => q.life > 0 && q.y < C.H + 4);
      for (const q of this.popups) {
        q.t++;
        q.y -= q.big ? 0.15 : Math.max(0.1, 0.8 - q.t * 0.02);
      }
      this.popups = this.popups.filter((q) => q.t < q.life);
    }

    boardInfo() {
      let msg;
      switch (this.state) {
        case 'TITLE':
        case 'RANKING':
          msg = "WELCOME TO SUPER LIFTING '94 *** BEST: " + RK.top().name + ' ' + RK.top().score + ' ***';
          break;
        case 'READY':
          msg = 'KICK OFF! *** PRESS Y TO START ***';
          break;
        case 'PLAYING':
          msg = this.fever > 0
            ? 'THE CROWD GOES WILD!! SCORE x2 !!'
            : 'WIND ' + (this.wind ? (this.wind > 0 ? 'RIGHT LV' : 'LEFT LV') + Math.abs(this.wind) : 'CALM') + ' *** TRICKS ' + this.trickCount + ' *** MAX CHAIN ' + this.maxChain + ' ***';
          break;
        default:
          msg = 'FULL TIME *** SCORE ' + this.score + ' ***';
      }
      return { lifts: this.lifts, fever: this.fever > 0 && this.state === 'PLAYING', msg };
    }

    /* ======================= DRAW ======================= */
    draw() {
      const ctx = this.ctx;
      const t = this.t;
      const p = this.player;
      const b = this.ball;
      ctx.save();
      if (this.shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));

      S.drawSky(ctx, this.fever > 0);
      S.drawClouds(ctx, t, this.wind);
      ctx.drawImage(this.bg, 0, 0);
      S.drawScoreboard(ctx, t, this.boardInfo());
      const heat = this.state === 'TITLE' ? 0.35 : this.fever > 0 ? 1 : this.gauge / 100;
      S.drawCrowd(ctx, t, heat, this.fever > 0);
      S.drawGoal(ctx);

      const shadowW = p.anim === 'slide' && p.animT <= C.SLIDE_ACTIVE ? 38 : Math.max(10, 22 + p.y / 6);
      S.drawShadow(ctx, p.x, shadowW);
      const h = C.GROUND - (b.y + C.BALL_R);
      S.drawShadow(ctx, b.x, Math.max(4, 14 - h / 16));
      this.drawPlayer();
      S.drawBall(ctx, b.x, b.y, b.rot);

      for (const q of this.particles) {
        if (q.life < 6 && q.life % 2) continue;
        ctx.fillStyle = q.color;
        const x = Math.round(q.x);
        const y = Math.round(q.y);
        if (q.star) {
          ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillRect(x, y - 1, 1, 3);
        } else ctx.fillRect(x, y, q.size, q.size);
      }
      ctx.restore();

      ctx.font = S.font(8);
      for (const q of this.popups) {
        if (q.t > q.life - 14 && q.t % 4 < 2) continue;
        const w = ctx.measureText(q.text).width;
        const x = clamp(q.x, w / 2 + 3, C.W - w / 2 - 3);
        S.text(ctx, q.text, Math.round(x), Math.round(q.y), q.color, { align: 'center', outline: q.big ? '#101838' : null });
        ctx.font = S.font(8);
      }

      if (this.state !== 'TITLE') S.drawHUD(ctx, this);
      if (this.state === 'PLAYING' && b.y + C.BALL_R < 23) S.drawBallIndicator(ctx, b.x, t);

      switch (this.state) {
        case 'TITLE': this.drawTitle(); break;
        case 'READY': this.drawReady(); break;
        case 'GAME_OVER': this.drawOver(); break;
        case 'NAME_ENTRY': this.drawName(); break;
        case 'RANKING': this.drawRanking(); break;
        default: break;
      }
      if (this.state === 'PLAYING' && this.paused) {
        ctx.fillStyle = 'rgba(0,0,16,0.55)';
        ctx.fillRect(0, 23, C.W, C.H - 23);
        S.panel(ctx, 104, 92, 112, 40);
        S.text(ctx, 'PAUSE', 160, 100, '#f8d800', { align: 'center' });
        S.text(ctx, 'START:RESUME', 160, 116, '#ffffff', { align: 'center' });
      }
    }

    drawPlayer() {
      const p = this.player;
      let pose = 'idle';
      let rot = 0;
      let facing = p.facing;
      let ox = 0;
      let oy = 0;
      let opt = null;
      if (this.state === 'GAME_OVER') {
        pose = 'idle';
        rot = -p.facing * 0.1;
        if (this.overT < 24) ox = this.overT % 4 < 2 ? -1 : 1;
      } else if (this.state === 'TITLE') {
        pose = this.ball.y > C.GROUND - 28 ? 'kick' : 'idle';
      } else if (p.trick) {
        const k = p.trickT / T[p.trick].frames;
        switch (p.trick) {
          case 'guts':
            pose = 'guts';
            oy = -Math.round(Math.sin(k * Math.PI) * 4);
            break;
          case 'wink':
            pose = 'wink';
            break;
          case 'spin': {
            pose = 'spin';
            const ph = Math.floor(k * 4) % 4;
            facing = ph % 2 ? -p.facing : p.facing;
            oy = -Math.round(Math.sin(k * Math.PI) * 5);
            break;
          }
          case 'backflip':
            pose = 'backflip';
            rot = -p.facing * k * Math.PI * 2;
            oy = -Math.round(Math.sin(k * Math.PI) * 26);
            break;
          case 'crowd': {
            pose = 'crowd';
            const up = Math.floor(p.trickT / 6) % 2 === 0;
            oy = up ? -3 : 0;
            opt = up ? { sx: 0.98, sy: 1.04 } : { sx: 1.03, sy: 0.96 };
            break;
          }
          case 'breakspin':
            pose = 'breakspin';
            facing = Math.floor(p.trickT / 4) % 2 ? 1 : -1;
            rot = Math.sin(k * Math.PI * 4) * 0.08;
            break;
          case 'starjump':
            pose = 'starjump';
            rot = Math.sin(k * Math.PI * 2) * 0.14;
            break;
          case 'airtwist': {
            pose = 'airtwist';
            const ph = Math.floor(k * 6) % 4;
            facing = ph % 2 ? -p.facing : p.facing;
            rot = p.trickDir * Math.sin(k * Math.PI) * 0.22;
            break;
          }
          case 'moonsault':
            pose = 'moonsault';
            rot = -p.facing * k * Math.PI * 4;
            break;
          case 'skyhurricane':
            pose = 'skyhurricane';
            rot = p.trickDir * k * Math.PI * 2;
            facing = Math.floor(p.trickT / 3) % 2 ? 1 : -1;
            break;
          default:
            break;
        }
      } else if (p.anim) {
        if (p.anim === 'airkick') {
          pose = 'kick';
          rot = -p.facing * 0.24;
          oy = -2;
        } else if (p.anim === 'slide') {
          if (p.animT <= C.SLIDE_ACTIVE) {
            pose = 'slide';
          } else {
            pose = 'idle';
            opt = { sx: 1.1, sy: 0.8 };
          }
        } else {
          pose = 'kick';
        }
      } else if (p.y < 0) {
        pose = 'run';
        rot = -p.facing * 0.12;
      } else if (p.moving) {
        pose = 'run';
        const step = Math.floor(p.runT / 6) % 2;
        oy = step ? -2 : 0;
        rot = step ? p.facing * 0.04 : -p.facing * 0.03;
      }
      S.drawPlayer(this.ctx, p.x + ox, C.GROUND + p.y + oy, pose, facing, rot, opt);
    }

    drawTitle() {
      const ctx = this.ctx;
      const t = this.t;
      ctx.fillStyle = 'rgba(6,10,40,0.78)';
      ctx.fillRect(0, 26, C.W, 70);
      ctx.fillStyle = '#f8d800';
      ctx.fillRect(0, 26, C.W, 2);
      ctx.fillRect(0, 94, C.W, 2);
      const bob = Math.round(Math.sin(t * 0.06) * 2);
      S.text(ctx, 'SUPER', 160, 34 + bob, '#f8f8f8', { size: 16, align: 'center', outline: '#1c2c90' });
      S.text(ctx, 'LIFTING', 148, 56 + bob, '#f8d800', { size: 16, align: 'center', outline: '#a02810' });
      S.text(ctx, "'94", 236, 56 + bob, '#f85838', { size: 16, align: 'center', outline: '#f8f8f8', shadowColor: '#300' });
      S.text(ctx, '16-BIT SOCCER PERFORMANCE', 160, 80, '#a8d8f8', { align: 'center' });

      S.panel(ctx, 66, 148, 136, 46);
      const items = ['GAME START', 'RANKING'];
      items.forEach((s, i) => {
        const y = 158 + i * 16;
        const sel = this.menu === i;
        S.text(ctx, s, 94, y, sel ? '#f8d800' : '#c8d0f0');
        if (sel && t % 30 < 22) S.text(ctx, '>', 78, y, '#f8d800');
      });
      if (t % 60 < 40) S.text(ctx, 'PRESS START', 160, 108, '#ffffff', { align: 'center', outline: '#101838' });
      S.text(ctx, '(C)1994 ANTIGRAVITY SOFT', 160, 212, '#d0e8d0', { align: 'center', shadowColor: '#104010' });
    }

    drawReady() {
      if (this.t % 50 < 36) {
        S.text(this.ctx, 'KICK OFF!', 160, 92, '#f8d800', { size: 16, align: 'center', outline: '#101838' });
      }
      S.panel(this.ctx, 50, 116, 220, 28);
      S.text(this.ctx, 'Y:LIFT  B:JUMP', 160, 126, '#ffffff', { align: 'center' });
    }

    drawOver() {
      const ctx = this.ctx;
      if (this.overT < 20) return;
      S.panel(ctx, 56, 44, 208, 132);
      S.text(ctx, 'GAME OVER', 160, 54, '#f85838', { size: 16, align: 'center', outline: '#300808' });
      const rows = [
        ['SCORE', String(this.score)],
        ['LIFTS', String(this.lifts)],
        ['TRICKS', String(this.trickCount)],
        ['MAX CHAIN', String(this.maxChain)],
        ['JUST KICK', String(this.justCount)],
      ];
      rows.forEach(([k, v], i) => {
        const y = 80 + i * 13;
        S.text(ctx, k, 72, y, '#a8c8f8');
        S.text(ctx, v, 248, y, i === 0 ? '#f8d800' : '#ffffff', { align: 'right' });
      });
      if (this.rankIn && this.t % 30 < 20) S.text(ctx, 'NEW RECORD!', 160, 146, '#f8d800', { align: 'center' });
      if (this.overT > 70 && this.t % 40 < 28) S.text(ctx, 'PRESS B', 160, 160, '#ffffff', { align: 'center' });
    }

    drawName() {
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(0,0,16,0.5)';
      ctx.fillRect(0, 23, C.W, C.H - 23);
      S.panel(ctx, 40, 36, 240, 160);
      S.text(ctx, 'NEW RECORD!', 160, 46, '#f8d800', { size: 16, align: 'center', outline: '#5a2800' });
      S.text(ctx, 'RANK ' + ORD[RK.rankFor(this.score) - 1] + '  SCORE ' + this.score, 160, 70, '#ffffff', { align: 'center' });
      S.text(ctx, 'ENTER YOUR NAME', 160, 88, '#a8c8f8', { align: 'center' });
      for (let i = 0; i < 3; i++) {
        const x = 128 + i * 32;
        const sel = this.nameCursor === i;
        ctx.fillStyle = sel ? '#2c48b8' : '#101c58';
        ctx.fillRect(x - 12, 106, 24, 28);
        S.text(ctx, NAME_CHARS[this.nameChars[i]], x, 112, sel ? '#f8d800' : '#ffffff', { size: 16, align: 'center' });
        if (sel) {
          if (this.t % 30 < 20) {
            ctx.fillStyle = '#f8d800';
            ctx.fillRect(x - 10, 136, 20, 2);
          }
          S.text(ctx, '^', x, 96, '#f8d800', { align: 'center', shadow: false });
        }
      }
      S.text(ctx, 'UP/DOWN:LETTER  B:NEXT', 160, 150, '#d0d8f8', { align: 'center' });
      S.text(ctx, 'Y:BACK   START:OK', 160, 164, '#d0d8f8', { align: 'center' });
    }

    drawRanking() {
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(0,0,16,0.5)';
      ctx.fillRect(0, 23, C.W, C.H - 23);
      S.panel(ctx, 16, 28, 288, 190);
      S.text(ctx, 'BEST PLAYERS', 160, 36, '#f8d800', { size: 16, align: 'center', outline: '#5a2800' });
      S.text(ctx, 'RANK', 30, 58, '#78a0e8');
      S.text(ctx, 'NAME', 88, 58, '#78a0e8');
      S.text(ctx, 'SCORE', 222, 58, '#78a0e8', { align: 'right' });
      S.text(ctx, 'LIFT', 290, 58, '#78a0e8', { align: 'right' });
      const list = RK.list();
      const medal = ['#f8d800', '#d8e0f0', '#e89850'];
      list.forEach((e, i) => {
        const y = 72 + i * 12;
        if (i === this.highlight) {
          if (this.t % 24 < 14) {
            ctx.fillStyle = '#3050c8';
            ctx.fillRect(22, y - 2, 276, 11);
          }
        }
        const col = i < 3 ? medal[i] : e.cpu ? '#a8b0c8' : '#ffffff';
        S.text(ctx, ORD[i], 30, y, col);
        S.text(ctx, e.name, 88, y, col);
        if (e.cpu) S.text(ctx, 'CPU', 124, y, '#6878a8');
        S.text(ctx, String(e.score), 222, y, col, { align: 'right' });
        S.text(ctx, String(e.lifts || 0), 290, y, col, { align: 'right' });
      });
      if (this.t % 50 < 36) S.text(ctx, 'PRESS B TO TITLE', 160, 197, '#ffffff', { align: 'center' });
    }
  }

  SL.Game = Game;
})();
