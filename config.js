// ============================================================
// DUAL MIND — 雙魂覺醒
// config.js : 遊戲常數、素材路徑、精靈規格、格鬥幀數資料、模式與關卡設定
// ============================================================

const GAME_CONFIG = {
  TITLE: "DUAL MIND",
  SUBTITLE: "雙魂覺醒",

  // 邏輯畫布尺寸（16:9）
  VIEW_W: 1280,
  VIEW_H: 720,
  STAGE_WIDTH: 1600,

  // 物理與地面基準線（對齊 arena_foreground.png 符文石板橋面中央）
  FLOOR_Y: 572,
  GRAVITY: 1920,
  WALL_PAD: 74,
  PUSHBOX_GAP: 66,
  ROUND_TIME: 99,
  QUIZ_INTERVAL: 18,

  // 統一重排後的精靈表規格（4欄 × 5列，每格 272×224，腳底對齊距底邊 10px）
  SHEET: {
    COLS: 4,
    ROWS: 5,
    CELL_W: 272,
    CELL_H: 224,
    BOTTOM_PAD: 10
  },

  // 即時從現有像素精靈表裁切的 HUD 頭像與立繪座標
  PORTRAITS: {
    blue:               { key: "blueSheet1",        sx: 96, sy: 30, sw: 70,  sh: 70 },
    red:                { key: "redSheet1",         sx: 96, sy: 30, sw: 70,  sh: 70 },
    logic_beast:        { key: "logicBeast",        sx: 22, sy: 58, sw: 106, sh: 106 },
    knowledge_guardian: { key: "knowledgeGuardian", sx: 88, sy: 24, sw: 96,  sh: 96 }
  },

  // 動畫列索引
  PLAYER_ANIMS: {
    idle:      { sheet: 1, row: 0, frames: 4, fps: 6,  loop: true  },
    walk:      { sheet: 1, row: 1, frames: 4, fps: 9,  loop: true  },
    walkBack:  { sheet: 1, row: 1, frames: 4, fps: 7,  loop: true  },
    run:       { sheet: 1, row: 2, frames: 4, fps: 12, loop: true  },
    jump:      { sheet: 1, row: 3, frames: 4, fps: 9,  loop: false },
    block:     { sheet: 1, row: 4, frames: 4, fps: 8,  loop: true  },
    light:     { sheet: 2, row: 0, frames: 4, fps: 16, loop: false },
    light1:    { sheet: 2, row: 0, frames: 4, fps: 18, loop: false },
    light2:    { sheet: 2, row: 0, frames: 4, fps: 16, loop: false },
    light3:    { sheet: 2, row: 1, frames: 4, fps: 15, loop: false },
    heavy:     { sheet: 2, row: 1, frames: 4, fps: 10, loop: false },
    airLight:  { sheet: 2, row: 0, frames: 4, fps: 16, loop: false },
    airHeavy:  { sheet: 2, row: 1, frames: 4, fps: 12, loop: false },
    hit:       { sheet: 2, row: 2, frames: 4, fps: 10, loop: false },
    knockdown: { sheet: 2, row: 2, frames: 4, fps: 8,  loop: false },
    skill:     { sheet: 2, row: 3, frames: 4, fps: 11, loop: false },
    ultimate:  { sheet: 2, row: 4, frames: 4, fps: 10, loop: false },
    transform: { sheet: 2, row: 4, frames: 4, fps: 12, loop: false }
  },

  ENEMY_ANIMS: {
    idle:   { row: 0, frames: 4, fps: 6,  loop: true  },
    walk:   { row: 1, frames: 4, fps: 8,  loop: true  },
    attack: { row: 2, frames: 4, fps: 9,  loop: false },
    hit:    { row: 3, frames: 4, fps: 11, loop: false },
    death:  { row: 4, frames: 4, fps: 7,  loop: false }
  },

  ASSETS: {
    images: {
      blueSheet1:        "assets/characters/protagonist_blue/sheet_1.png",
      blueSheet2:        "assets/characters/protagonist_blue/sheet_2.png",
      redSheet1:         "assets/characters/protagonist_red/sheet_1.png",
      redSheet2:         "assets/characters/protagonist_red/sheet_2.png",
      knowledgeGuardian: "assets/characters/enemies/knowledge_guardian.png",
      logicBeast:        "assets/characters/enemies/logic_beast.png",
      arenaBg:           "assets/backgrounds/arena_background.png",
      arenaMid:          "assets/backgrounds/arena_midground.png",
      arenaFg:           "assets/backgrounds/arena_foreground.png",
      blueSkillVfx:      "assets/effects/blue_skill.png",
      redSkillVfx:       "assets/effects/red_skill.png",
      transformVfx:      "assets/effects/transformation.png",
      hpBarFrame:        "assets/ui/health_bar_frame.png",
      hpBarFill:         "assets/ui/health_bar_fill.png",
      epBarFrame:        "assets/ui/energy_bar_frame.png",
      epBarFill:         "assets/ui/energy_bar_fill.png",
      iconLight:         "assets/ui/icons/icon_light.png",
      iconHeavy:         "assets/ui/icons/icon_heavy.png",
      iconSkill:         "assets/ui/icons/icon_skill.png",
      iconBlock:         "assets/ui/icons/icon_block.png",
      iconTransform:     "assets/ui/icons/icon_transform.png",
      iconDodge:         "assets/ui/icons/icon_dodge.png"
    },
    audio: {
      bgmArena:       "assets/audio/bgm_arena.wav",
      sfxAttackLight: "assets/audio/sfx_attack_light.wav",
      sfxAttackHeavy: "assets/audio/sfx_attack_heavy.wav",
      sfxSkillBlue:   "assets/audio/sfx_skill_blue.wav",
      sfxSkillRed:    "assets/audio/sfx_skill_red.wav",
      sfxTransform:   "assets/audio/sfx_transform.wav",
      sfxHit:         "assets/audio/sfx_hit.wav",
      sfxBlock:       "assets/audio/sfx_block.wav",
      sfxDodge:       "assets/audio/sfx_dodge.wav",
      sfxJump:        "assets/audio/sfx_jump.wav",
      sfxQuizCorrect: "assets/audio/sfx_quiz_correct.wav",
      sfxQuizWrong:   "assets/audio/sfx_quiz_wrong.wav",
      sfxVictory:     "assets/audio/sfx_victory.wav",
      sfxDefeat:      "assets/audio/sfx_defeat.wav"
    }
  },

  PLAYER: {
    startX: 430,
    maxHp: 180,
    maxEp: 100,
    epRegen: 6.5,
    walkSpeed: 295,
    backWalkSpeed: 230,
    runSpeed: 445,
    jumpVel: -760,
    airControl: 270,
    dodgeSpeed: 680,
    dodgeDur: 0.22,
    dodgeCd: 0.68,
    transformCd: 2.2,
    skillCost: 30,
    ultCost: 70,
    parryWindow: 0.19,
    drawScale: 0.92,
    hurtW: 66,
    hurtH: 148,
    comboResetTime: 1.55,
    comboScaleStep: 0.10,
    comboScaleMin: 0.45,

    attacks: {
      light1: {
        anim: "light1", duration: 0.24, activeStart: 0.05, activeEnd: 0.14, cancelStart: 0.11,
        reachX: 118, reachY: 112, backReach: 14, offsetY: -22,
        dmgKey: "lightDmg", dmgMult: 0.85,
        lungeVx: 130, knockVx: 150, knockVy: 0,
        hitstun: 0.36, hitstop: 0.036, shakeMag: 3.5, shakeDur: 0.09,
        epGain: 6, guardBreak: false, wallBounce: false, heavy: false, arcColor: "auto", label: "輕斬"
      },
      light2: {
        anim: "light2", duration: 0.27, activeStart: 0.06, activeEnd: 0.16, cancelStart: 0.13,
        reachX: 128, reachY: 120, backReach: 16, offsetY: -28,
        dmgKey: "lightDmg", dmgMult: 1.02,
        lungeVx: 195, knockVx: 185, knockVy: 0,
        hitstun: 0.40, hitstop: 0.044, shakeMag: 4.5, shakeDur: 0.11,
        epGain: 7, guardBreak: false, wallBounce: false, heavy: false, arcColor: "auto", label: "連環斬"
      },
      light3: {
        anim: "light3", duration: 0.36, activeStart: 0.09, activeEnd: 0.21, cancelStart: 0.19,
        reachX: 142, reachY: 134, backReach: 18, offsetY: -30,
        dmgKey: "lightDmg", dmgMult: 1.32,
        lungeVx: 260, knockVx: 320, knockVy: -220,
        hitstun: 0.50, hitstop: 0.062, shakeMag: 7.0, shakeDur: 0.16,
        epGain: 10, guardBreak: true, wallBounce: false, heavy: true, arcColor: "auto", label: "終結斬"
      },
      heavy: {
        anim: "heavy", duration: 0.48, activeStart: 0.15, activeEnd: 0.29, cancelStart: 0.28,
        reachX: 158, reachY: 146, backReach: 22, offsetY: -30,
        dmgKey: "heavyDmg", dmgMult: 0.92,
        lungeVx: 225, knockVx: 470, knockVy: -310,
        hitstun: 0.56, hitstop: 0.082, shakeMag: 9.5, shakeDur: 0.22,
        epGain: 13, guardBreak: true, wallBounce: true, heavy: true, arcColor: "auto", label: "破防重斬"
      },
      airLight: {
        anim: "airLight", duration: 0.26, activeStart: 0.04, activeEnd: 0.18, cancelStart: 0.14,
        reachX: 124, reachY: 120, backReach: 24, offsetY: -10,
        dmgKey: "lightDmg", dmgMult: 0.92,
        lungeVx: 80, knockVx: 145, knockVy: -110,
        hitstun: 0.36, hitstop: 0.038, shakeMag: 4.0, shakeDur: 0.10,
        epGain: 7, guardBreak: false, wallBounce: false, heavy: false, arcColor: "auto", label: "空連斬"
      },
      airHeavy: {
        anim: "airHeavy", duration: 0.42, activeStart: 0.08, activeEnd: 0.30, cancelStart: 0.28,
        reachX: 148, reachY: 148, backReach: 28, offsetY: 10,
        dmgKey: "heavyDmg", dmgMult: 0.88,
        lungeVx: 150, knockVx: 360, knockVy: 220,
        hitstun: 0.52, hitstop: 0.072, shakeMag: 9.0, shakeDur: 0.20,
        epGain: 12, guardBreak: true, wallBounce: true, heavy: true, arcColor: "auto", label: "墜空裂斬"
      }
    },

    personas: {
      blue: {
        name: "理性人格", title: "藍魂 · 精密劍士", shortName: "BLUE · 理性",
        color: "#43d7ff", accent: "#9bf2ff",
        lightDmg: 11, heavyDmg: 21, skillDmg: 28, ultDmg: 46,
        moveMult: 1.0, reachBonus: 14, blockMult: 0.14,
        skillName: "邏輯裂隙波", ultName: "解析・雙界貫穿",
        trait: "長距精準・貫穿波動・高防減傷",
        stats: { power: 72, speed: 80, reach: 92, guard: 94 }
      },
      red: {
        name: "感性人格", title: "紅魂 · 熾炎狂戰", shortName: "RED · 感性",
        color: "#ff5c6c", accent: "#ffbcc4",
        lightDmg: 14, heavyDmg: 26, skillDmg: 32, ultDmg: 54,
        moveMult: 1.12, reachBonus: 0, blockMult: 0.22,
        skillName: "熾魂爆裂斬", ultName: "覺醒・烈焰終焉",
        trait: "超高爆發・範圍爆炸・極速突進",
        stats: { power: 96, speed: 92, reach: 74, guard: 66 }
      }
    }
  },

  BARS: {
    hp: { w: 463, h: 80, slotX: 66, slotY: 32, slotW: 372, slotH: 18 },
    ep: { w: 462, h: 80, slotX: 24, slotY: 32, slotW: 368, slotH: 18 }
  },

  VFX: {
    blueSkill: { w: 288, h: 256, frames: 4 },
    redSkill:  { w: 288, h: 256, frames: 4 },
    transform: { w: 256, h: 256, frames: 4 }
  },

  MODES: {
    arcade: {
      id: "arcade", name: "街機對戰", badge: "ARCADE",
      desc: "五波強敵挑戰，最終迎戰星蝕魔王。每 18 秒自動出題。",
      quizOnWaveClear: false,
      maxQuestions: 25
    },
    quiz_duel: {
      id: "quiz_duel", name: "雙魂問答戰", badge: "QUIZ DUEL",
      desc: "五波問答格鬥，每 18 秒自動出題，答對降下靈魂審判斬。",
      quizOnWaveClear: false,
      maxQuestions: 25
    },
    training: {
      id: "training", name: "自由練習", badge: "TRAINING",
      desc: "無限生命與能量沙盒！自由演練連段、空中攻擊、彈反與人格取消，按 E 練習問答。",
      quizOnWaveClear: false,
      maxQuestions: 10
    }
  },

  AI_DIFFICULTY: {
    easy:   { label: "簡單", hpMult: 0.90, dmgMult: 0.72, spdMult: 0.88, cdMult: 1.32, aggro: 0.45 },
    normal: { label: "普通", hpMult: 1.00, dmgMult: 1.00, spdMult: 1.00, cdMult: 1.00, aggro: 0.68 },
    hard:   { label: "困難", hpMult: 1.18, dmgMult: 1.25, spdMult: 1.15, cdMult: 0.76, aggro: 0.88 }
  },

  ENEMIES: {
    logic_beast: {
      key: "logicBeast", name: "邏輯晶狼", title: "STAGE 1 · 結晶獵手",
      maxHp: 900, speed: 205, atkRange: 146, atkDmg: 15, atkCd: 1.55,
      windupDur: 0.34, lungeSpeed: 310, drawScale: 0.98, hurtW: 122, hurtH: 112,
      maxStagger: 100, armorHits: 0, scoreValue: 500, spawnX: 900,
      desc: "高速機動的邏輯晶體巨狼，擅長中距離突襲撲擊，受重擊或空攻容易失衡。"
    },
    knowledge_guardian: {
      key: "knowledgeGuardian", name: "知識守護者", title: "FINAL BOSS · 符文重騎",
      maxHp: 1350, speed: 142, atkRange: 174, atkDmg: 22, atkCd: 1.85,
      windupDur: 0.42, lungeSpeed: 190, drawScale: 1.12, hurtW: 116, hurtH: 166,
      maxStagger: 130, armorHits: 1, scoreValue: 900, spawnX: 920,
      desc: "守護知識試煉的符文黑騎士，持有霸體與紫焰大劍，半血後進入狂化階段。"
    }
  },

  WAVES: ["logic_beast", "knowledge_guardian", "kitsune", "reaper", "eclipse"],

  QUIZ: {
    triggerCooldown: 12,
    rewardEp: 35,
    rewardHp: 16,
    bonusDmgByDiff: { EASY: 28, NORMAL: 38, HARD: 52 },
    scoreByDiff: { EASY: 200, NORMAL: 320, HARD: 480 },
    comboMultStep: 0.15,
    maxComboMult: 2.0
  },

  QUIZ_BANK: (typeof window !== "undefined" && Array.isArray(window.QUESTION_BANK))
    ? window.QUESTION_BANK
    : []
};
