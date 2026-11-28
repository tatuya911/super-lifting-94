/*
 * SUPER LIFTING '94 - constants.js
 * 解像度・物理定数・技データ・初期CPUランキングを定義する。
 * file:// 直開きでも動くよう ES Modules は使わず window.SL 名前空間を利用する。
 */
(function () {
  'use strict';
  const SL = (window.SL = window.SL || {});

  SL.C = {
    // 画面（SFC相当の内部解像度）
    W: 320,
    H: 224,
    GROUND: 204, // ボール下端・選手の足元が接する地面のY座標
    BALL_R: 4,

    // 物理（1フレーム = 1/60秒 単位）
    GRAVITY: 0.16,
    KICK_VY: -5.2, // 通常リフティング
    JUST_VY: -5.6, // ジャストタイミング
    AIR_KICK_VY: -6.1, // 空中リフティング（高く蹴り上げる）
    SLIDE_KICK_VY: -5.6, // スライディングリフティング（高めに蹴り上げる）
    KICK_VX_FACTOR: 0.04, // 足とボールのズレが横速度になる係数
    STEER_VX: 0.55, // キック時の方向キー入力による横速度
    MAX_VX: 1.8,
    PLAYER_SPEED: 1.9,
    JUMP_VY: -5.4, // ジャンプ初速（一定高度）
    PLAYER_GRAVITY: 0.24,
    AIR_TRICK_GRAVITY: 0.08, // 空中技中のゆるやかな落下
    AIR_KICK_HOP_VY: -1.6, // 空中リフティングヒット時の軽い滞空

    // キック判定
    REACH_X: 21, // 選手中心からの横方向の届く距離
    AIR_REACH_X: 24, // 空中リフティングの横リーチ
    REACH_TOP: 46, // 足元からどの高さまで蹴れるか
    JUST_TOP: 18, // 地面からこの高さ以下で蹴ると JUST!
    KICK_ANIM: 12,
    KICK_ACTIVE: 8,
    AIR_KICK_ANIM: 14,
    AIR_KICK_ACTIVE: 9,
    SLIDE_REACH_X: 56, // スライディングが発動する最大横距離
    SLIDE_REACH_TOP: 58, // スライディング発動時のボール高さ許容
    SLIDE_HIT_X: 28, // スライディング中の横ヒットリーチ
    SLIDE_SPEED: 3.9, // スライディング初速
    SLIDE_DRAG: 0.9, // スライディング減速係数
    SLIDE_ANIM: 26, // スライディング全体フレーム（滑走＋立ち上がり）
    SLIDE_ACTIVE: 12, // 滑走・ヒット判定フレーム（残りは立ち上がり硬直）
    BALL_COOLDOWN: 10,

    // 得点
    LIFT_POINTS: 20,
    JUST_POINTS: 50,
    AIR_LIFT_POINTS: 40,
    VARIETY_BONUS: 100,
    CHAIN_STEP: 0.5, // 同一滞空中の技連続成功ごとの倍率上昇

    // 観客ヒート / フィーバー
    FEVER_FRAMES: 600, // 10秒
    GAUGE_DECAY: 0.03,

    // 風
    WIND_START: 10,
    WIND_INTERVAL: 8,
    WIND_ACCEL: 0.0045,
    WIND_MAX_LEVEL: 3,

    // 保存キー
    STORAGE_KEY: 'super_lifting_sfc_ranking_v1',
    NAME_KEY: 'super_lifting_sfc_lastname_v1',
    SETTINGS_KEY: 'super_lifting_sfc_settings_v1',
  };

  /*
   * パフォーマンス技テーブル。
   * frames: 硬直フレーム数（この間は移動・キック不可）
   * points: 基本点 / heat: 観客ゲージ上昇量 / big: 大技フラグ / air: 空中技フラグ
   */
  SL.TRICKS = {
    // 地上技
    guts: { name: 'GUTS POSE', frames: 17, points: 100, heat: 8, big: false, air: false },
    wink: { name: 'WINK APPEAL', frames: 19, points: 150, heat: 10, big: false, air: false },
    spin: { name: '360 SPIN', frames: 23, points: 180, heat: 12, big: false, air: false },
    backflip: { name: 'BACKFLIP', frames: 37, points: 450, heat: 24, big: true, air: false },
    crowd: { name: 'CROWD CALL', frames: 33, points: 350, heat: 35, big: true, air: false },
    breakspin: { name: 'BREAKSPIN', frames: 43, points: 600, heat: 30, big: true, air: false },
    // 空中技（アクロバット）
    starjump: { name: 'STAR JUMP', frames: 20, points: 220, heat: 14, big: false, air: true },
    airtwist: { name: 'AIR TWIST', frames: 22, points: 260, heat: 16, big: false, air: true },
    moonsault: { name: 'MOONSAULT', frames: 32, points: 550, heat: 28, big: true, air: true },
    skyhurricane: { name: 'SKY HURRICANE', frames: 36, points: 700, heat: 34, big: true, air: true },
  };

  // 初回起動時に登録されるライバルCPU
  SL.CPU_RANKING = [
    { name: 'KAZ', score: 30000, lifts: 96 },
    { name: 'TUB', score: 25000, lifts: 84 },
    { name: 'HYU', score: 20000, lifts: 72 },
    { name: 'MIS', score: 16000, lifts: 60 },
    { name: 'WAK', score: 12000, lifts: 50 },
    { name: 'SFC', score: 9000, lifts: 40 },
    { name: 'MAT', score: 6000, lifts: 32 },
    { name: 'ISH', score: 4000, lifts: 24 },
    { name: 'GEN', score: 2500, lifts: 16 },
    { name: 'ROK', score: 1000, lifts: 8 },
  ];

  SL.NAME_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-! ';
})();
