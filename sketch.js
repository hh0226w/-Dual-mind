// ============================================================
// DUAL MIND — 雙魂覺醒 (v2)
// sketch.js : 完整格鬥引擎、選單系統、雙魂問答戰、連段判定、AI 與結算分析
// ============================================================

"use strict";

// ======================== 全域素材與音訊狀態 ========================

const IMG = {};
const SFX = {};
let assetsReady = false;
let audioUnlocked = false;
let bgmEl = null;

// 本機儲存鍵與預設設定
const STORAGE_KEY = "dual_mind_v2_save";
const DEFAULT_SETTINGS = {
  bgmVol: 30,
  sfxVol: 68,
  muted: false,
  difficulty: "normal",
  autoQuiz: true,
  shakeEnabled: true,
  showHitbox: false
};

let settings = { ...DEFAULT_SETTINGS };
let lifetimeStats = {
  bestScore: 0,
  bestStreak: 0,
  plays: 0,
  wins: 0
};

// ======================== 遊戲流程與狀態機 ========================

// loading | main_menu | mode_select | story | chars | controls | settings | exit | ready | playing | paused | quiz | victory | defeat
let gameState = "loading";
let returnState = "main_menu"; // 從暫停開啟設定／操作時返回 paused
let selectedMode = "learn_solo";
let previewMode = "dual";      // main_menu 右側展示：blue | dual | red
let activeCharTab = "blue";
let mainMenuIndex = 0;

let waveIndex = 0;
let roundTimer = GAME_CONFIG.ROUND_TIME;
let battleElapsed = 0;
let score = 0;
let maxCombo = 0;
let parryCount = 0;
let counterCount = 0;
let perfectClear = true;
let trainingAiActive = false;

// 問答狀態
const MELEE_PACE_MULT = 0.68;

let quizSession = null;
let currentQuiz = null;
let quizReason = null;
let quizLocked = false;
let quizCooldown = 0;
let quizAnsweredCount = 0;
let nextAutoQuizAt = GAME_CONFIG.QUIZ_INTERVAL;
let pendingNextWave = false;
let quizPendingJudgment = null; // { dmg, diffLabel, streak, scoreGain }
let quizTimerId = null;

// VS 準備倒數
let readyTimer = 0;
let readyCountdownLast = 4;

// 戰鬥視覺回饋
let camX = 0;
let shakeTime = 0;
let shakeMag = 0;
let hitstop = 0;
let ultFlashTimer = 0;
let bannerText = "";
let bannerTimer = 0;
let bannerColor = "#8ee7ff";
let showcaseTime = 0;
let charPreviewTime = 0;

// 實體與特效容器
const keys = new Set();
let player = null;
let enemies = [];
let projectiles = [];
let vfxList = [];
let particles = [];
let popups = [];
let afterimages = [];
let slashArcs = [];
let ambientDust = [];

// 角色介紹資料（搭配 config.js）
const CHAR_DOSSIER = {
  blue: {
    badge: "BLUE · 理性人格",
    badgeColor: "#43d7ff",
    name: "理性人格（藍魂）",
    caption: "藍魂待機／揮劍動態",
    desc: "冷靜精準的藍髮劍士。以數據與幾何軌跡構築防禦與長距斬擊，攻擊距離更長、格擋減傷更高，能發射穿透全場的「邏輯裂隙波」。",
    stats: [
      { label: "爆發威力", value: 72, color: "#43d7ff" },
      { label: "機動速度", value: 80, color: "#43d7ff" },
      { label: "攻擊距離", value: 92, color: "#76f7ff" },
      { label: "防禦減傷", value: 94, color: "#69f0a4" }
    ],
    moves: [
      { key: "U", name: "邏輯裂隙波", desc: "穿透型藍光劍波，遠距牽制" },
      { key: "I", name: "解析・雙界貫穿", desc: "70 EP 雙魂光柱，高段數重創" },
      { key: "L", name: "精密格擋", desc: "減傷 86%，彈反額外 +18 EP" },
      { key: "Q", name: "Soul Cancel", desc: "連段取消後搖，爆發衝擊" }
    ],
    sheetKey: "blueSheet1",
    row: 0,
    fps: 6,
    facing: 1,
    scale: 1.0
  },
  red: {
    badge: "RED · 感性人格",
    badgeColor: "#ff5c6c",
    name: "感性人格（紅魂）",
    caption: "紅魂待機／烈焰姿態",
    desc: "熾烈奔放的紅甲狂戰士。捨棄部分防禦換取壓倒性的移動速度與爆發火力，重斬與「熾魂爆裂斬」命中時引發範圍爆炎與強烈擊退。",
    stats: [
      { label: "爆發威力", value: 96, color: "#ff5c6c" },
      { label: "機動速度", value: 92, color: "#ff8c66" },
      { label: "攻擊距離", value: 74, color: "#ffd166" },
      { label: "防禦減傷", value: 66, color: "#b278ff" }
    ],
    moves: [
      { key: "U", name: "熾魂爆裂斬", desc: "命中後爆炸擴散，重創破防" },
      { key: "I", name: "覺醒・烈焰終焉", desc: "70 EP 雙魂炎爆，極致爆發" },
      { key: "K", name: "破防重斬", desc: "強擊飛並觸發牆壁反彈" },
      { key: "空中 K", name: "墜空裂斬", desc: "高速下墜，落地震波擊飛" }
    ],
    sheetKey: "redSheet1",
    row: 0,
    fps: 6,
    facing: 1,
    scale: 1.0
  },
  logic_beast: {
    badge: "STAGE 1 · 結晶獵手",
    badgeColor: "#6be5ff",
    name: "邏輯晶狼",
    caption: "結晶巨狼待機動態",
    desc: "由純粹推論與寒霜結晶構成的守門巨狼。行動敏捷、撲擊距離長，前爪發光時為攻擊前搖警示，抓準時機防禦可觸發完美彈反。",
    stats: [
      { label: "生命耐久", value: 68, color: "#6be5ff" },
      { label: "撲擊速度", value: 88, color: "#76f7ff" },
      { label: "單次傷害", value: 62, color: "#ffd166" },
      { label: "霸體抗性", value: 24, color: "#b278ff" }
    ],
    moves: [
      { key: "撲擊", name: "晶爪突襲", desc: "前搖藍光閃爍，高速度前衝" },
      { key: "弱點", name: "易受擊失衡", desc: "重斬與空中斬易打斷其節奏" },
      { key: "防反", name: "彈反時機", desc: "警示環收縮瞬間按 L 完美防禦" },
  { key: "定時", name: "知識問答", desc: "戰鬥中每 18 秒觸發問答審判" }
    ],
    sheetKey: "logicBeast",
    row: 0,
    fps: 6,
    facing: -1,
    scale: 0.94
  },
  knowledge_guardian: {
    badge: "FINAL BOSS · 符文重騎",
    badgeColor: "#c586ff",
    name: "知識守護者",
    caption: "符文重騎士待機動態",
    desc: "鎮守試煉終點的暗紫符文騎士，持有霸體護甲與巨型雷炎大劍。生命低於 50% 後進入「狂化階段」，攻速與移動速度大幅提升。",
    stats: [
      { label: "生命耐久", value: 98, color: "#b278ff" },
      { label: "攻擊範圍", value: 92, color: "#ff5c6c" },
      { label: "單次傷害", value: 88, color: "#ff7e8d" },
      { label: "霸體抗性", value: 82, color: "#ffd166" }
    ],
    moves: [
      { key: "霸體", name: "符文重鎧", desc: "輕攻不易打斷，重斬可破甲" },
      { key: "狂化", name: "紫焰覺醒", desc: "半血後進入狂暴階段，節奏加快" },
      { key: "重劈", name: "雷炎大劍斬", desc: "超大揮擊範圍，建議閃避或彈反" },
      { key: "終局", name: "試煉通關", desc: "擊破並完成問答即可達成勝利" }
    ],
    sheetKey: "knowledgeGuardian",
    row: 0,
    fps: 6,
    facing: -1,
    scale: 0.96
  }
};

// ======================== 本機存檔讀寫 ========================

function loadStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.settings && typeof parsed.settings === "object") {
      settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      if (!GAME_CONFIG.AI_DIFFICULTY[settings.difficulty]) {
        settings.difficulty = "normal";
      }
    }
    if (parsed.stats && typeof parsed.stats === "object") {
      lifetimeStats = { ...lifetimeStats, ...parsed.stats };
    }
  } catch (e) {}
}

function saveStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, stats: lifetimeStats }));
  } catch (e) {}
}

// ======================== 輔助函式 ========================

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function getDiffConfig() {
  return GAME_CONFIG.AI_DIFFICULTY[settings.difficulty] || GAME_CONFIG.AI_DIFFICULTY.normal;
}

function getModeConfig() {
  return GAME_CONFIG.MODES[selectedMode] || GAME_CONFIG.MODES.arcade;
}

function getActiveEnemy() {
  return enemies.find(e => !e.dead) || enemies[0] || null;
}

function getComboMult() {
  if (!quizSession) return 1.0;
  const st = quizSession.getStreak();
  return Math.min(GAME_CONFIG.QUIZ.maxComboMult, 1 + st * GAME_CONFIG.QUIZ.comboMultStep);
}

// ======================== 素材預載 ========================

function startAssetLoading() {
  const entries = Object.entries(GAME_CONFIG.ASSETS.images).filter(([key]) => !isDeferredImage(key));
  const audioEntries = Object.entries(GAME_CONFIG.ASSETS.audio);
  const total = entries.length + audioEntries.length;
  let loaded = 0;
  const failed = [];

  const barEl = document.getElementById("loading-bar");
  const textEl = document.getElementById("loading-text");
  const errEl = document.getElementById("load-error");

  function updateProgress(label) {
    const pct = Math.round((loaded / total) * 100);
    if (barEl) barEl.style.width = pct + "%";
    if (textEl) textEl.textContent = `載入素材中… ${loaded} / ${total} (${pct}%)  ${label}`;
  }

  function finishIfDone() {
    if (loaded < total) return;
    if (failed.length > 0) {
      if (errEl) {
        errEl.style.display = "block";
        errEl.innerHTML =
          "以下素材載入失敗，請確認 DUAL_MIND/assets 資料夾完整：<br>" +
          failed.map(s => `<code>${escapeHtml(s)}</code>`).join("、");
      }
      const imgFailed = failed.filter(f => f.endsWith(".png"));
      if (imgFailed.length === 0) {
        assetsReady = true;
        setTimeout(() => showMainMenu(), 500);
      } else if (textEl) {
        textEl.textContent = "部分圖片素材缺失（請確認 25 張 PNG 檔案位置）";
      }
      return;
    }
    assetsReady = true;
    setTimeout(() => showMainMenu(), 120);
  }

  entries.forEach(([key, path]) => {
    const img = new Image();
    img.onload = () => {
      IMG[key] = img;
      loaded++;
      updateProgress(path.split("/").pop());
      finishIfDone();
    };
    img.onerror = () => {
      failed.push(path);
      loaded++;
      updateProgress("遺失：" + path.split("/").pop());
      finishIfDone();
    };
    img.src = path;
  });

  audioEntries.forEach(([key, path]) => {
    const audio = new Audio();
    if (isMobileRender()) {
      audio.preload = "none";
      audio.src = path;
      audio.loop = key === "bgmArena";
      audio.volume = (key === "bgmArena" ? settings.bgmVol : settings.sfxVol) / 100;
      SFX[key] = audio;
      if (key === "bgmArena") bgmEl = audio;
      loaded++;
      updateProgress(path.split("/").pop());
      finishIfDone();
      return;
    }
    audio.preload = "auto";
    let settled = false;
    const settle = (ok) => {
      if (settled) return;
      settled = true;
      SFX[key] = audio;
      if (!ok) failed.push(path);
      loaded++;
      updateProgress(path.split("/").pop());
      finishIfDone();
    };
    if (key === "bgmArena") {
      audio.loop = true;
      audio.volume = settings.bgmVol / 100;
      bgmEl = audio;
    } else {
      audio.volume = settings.sfxVol / 100;
    }
    audio.addEventListener("canplaythrough", () => settle(true), { once: true });
    audio.addEventListener("loadeddata", () => settle(true), { once: true });
    audio.addEventListener("error", () => settle(false), { once: true });
    setTimeout(() => settle(true), 2400);
    audio.src = path;
    audio.load();
  });
}

// ======================== 音效系統 ========================

function unlockAudio() {
  audioUnlocked = true;
  if (!settings.muted && bgmEl && (gameState === "playing" || gameState === "quiz" || gameState === "ready")) {
    bgmEl.volume = settings.bgmVol / 100;
    bgmEl.play().catch(() => {});
  }
}

function playSfx(key, mult = 1.0) {
  if (settings.muted || !SFX[key]) return;
  try {
    const base = settings.sfxVol / 100;
    if (base <= 0.005) return;
    const inst = SFX[key].cloneNode();
    inst.volume = Math.max(0, Math.min(1, base * mult));
    inst.play().catch(() => {});
  } catch (e) {}
}

function startBgm(resetTime = true) {
  if (!bgmEl) return;
  if (resetTime) {
    try { bgmEl.currentTime = 0; } catch (e) {}
  }
  bgmEl.volume = settings.bgmVol / 100;
  if (!settings.muted && settings.bgmVol > 0) {
    bgmEl.play().catch(() => {});
  }
}

function pauseBgm() {
  if (!bgmEl) return;
  try { bgmEl.pause(); } catch (e) {}
}

function applyAudioSettingsUI() {
  const audioBtn = document.getElementById("audio-toggle");
  if (audioBtn) {
    audioBtn.textContent = settings.muted ? "🔇 音效：關" : "🔊 音效：開";
  }
  if (bgmEl) {
    bgmEl.volume = settings.bgmVol / 100;
    if (settings.muted || settings.bgmVol <= 0) {
      pauseBgm();
    } else if (audioUnlocked && (gameState === "playing" || gameState === "quiz" || gameState === "ready")) {
      bgmEl.play().catch(() => {});
    }
  }
}

// ======================== p5.js 生命週期 ========================

function setup() {
  loadStorage();
  const cnv = createCanvas(GAME_CONFIG.VIEW_W, GAME_CONFIG.VIEW_H);
  cnv.parent("canvas-host");
  pixelDensity(1);
  frameRate(60);
  noSmooth();
  drawingContext.imageSmoothingEnabled = false;

  initAmbientDust();
  resetWorldEntities();
  syncSettingsControls();
  updateBankStatPill();
  updateMenuModeBadge();
  bindUIEvents();
  bindInputEvents();
  applyAudioSettingsUI();
  startAssetLoading();
}

function initAmbientDust() {
  ambientDust = [];
  for (let i = 0; i < (isMobileRender() ? 12 : 36); i++) {
    ambientDust.push({
      x: Math.random() * GAME_CONFIG.STAGE_WIDTH,
      y: 80 + Math.random() * (GAME_CONFIG.FLOOR_Y - 70),
      vy: -8 - Math.random() * 18,
      vx: (Math.random() - 0.5) * 16,
      size: Math.random() < 0.5 ? 2 : 3,
      color: Math.random() < 0.5 ? "rgba(94, 231, 255, 0.5)" : "rgba(255, 110, 130, 0.45)",
      phase: Math.random() * Math.PI * 2
    });
  }
}

function registerFighterDossiers() {
  const tabs = document.querySelector(".char-tabs");
  if (!tabs) return;
  for (const [id, fighter] of Object.entries(FIGHTER_ROSTER)) {
    if (id === "original") continue;
    for (const persona of ["blue", "red"]) {
      const variant = fighter[persona];
      const base = CHAR_DOSSIER[persona];
      const key = id + "_" + persona;
      CHAR_DOSSIER[key] = {
        ...base,
        badge: fighter.name + " · " + (persona === "blue" ? "理性魂" : "感性魂"),
        badgeColor: variant.color,
        name: variant.name,
        caption: variant.title,
        desc: fighter.caption + "。可在戰鬥中切換另一魂形態。技能為「" + variant.skillName + "」，奧義為「" + variant.ultName + "」。",
        sheetKey: fighterSheetKey(persona, 1, id),
        stats: [
          { label: "重攻傷害", value: Math.round(variant.heavyDmg / 30 * 100), color: variant.color },
          { label: "移動速度", value: Math.round(variant.moveMult / 1.2 * 100), color: variant.color },
          { label: "攻擊距離", value: Math.round((variant.reachBonus + 50) / 70 * 100), color: variant.color },
          { label: "格擋減傷", value: Math.round((1 - variant.blockMult) * 100), color: variant.color }
        ],
        moves: [
          { key: "U", name: variant.skillName, desc: "消耗 30 EP 施放人格技能" },
          { key: "I", name: variant.ultName, desc: "消耗 70 EP 施放靈魂奧義" },
          { key: "L", name: "格擋", desc: "抓準時機可觸發完美彈反" },
          { key: "Q", name: "雙魂切換", desc: "攻擊中切換可取消後搖" }
        ]
      };
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tab-btn";
      button.dataset.charTab = key;
      button.textContent = variant.name;
      tabs.appendChild(button);
    }
  }
}

// ======================== UI 事件綁定 ========================

function bindUIEvents() {
  bindFighterPicker();
  bindRivalPicker();
  bindLearningUI();
  registerFighterDossiers();
  const audioBtn = document.getElementById("audio-toggle");
  const pauseBtn = document.getElementById("pause-toggle");

  if (audioBtn) {
    audioBtn.addEventListener("click", (ev) => {
      ev.currentTarget.blur();
      settings.muted = !settings.muted;
      saveStorage();
      applyAudioSettingsUI();
      syncSettingsControls();
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener("click", (ev) => {
      ev.currentTarget.blur();
      togglePause();
    });
  }

  const menuBtns = Array.from(document.querySelectorAll("#main-menu-nav .menu-btn"));
  menuBtns.forEach((btn, idx) => {
    btn.addEventListener("mouseenter", () => setMainMenuIndex(idx));
    btn.addEventListener("click", () => {
      unlockAudio();
      playSfx("sfxDodge", 0.35);
      setMainMenuIndex(idx);
      triggerMenuAction(btn.dataset.action);
    });
  });

  document.querySelectorAll(".showcase-switcher .chip-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      previewMode = btn.dataset.preview || "dual";
      document.querySelectorAll(".showcase-switcher .chip-btn").forEach(b => {
        b.classList.toggle("active", b === btn);
      });
      const labelEl = document.getElementById("showcase-persona-label");
      if (labelEl) {
        updateFighterShowcase(previewMode);
      }
      playSfx("sfxDodge", 0.32);
    });
  });

  document.querySelectorAll("[data-nav]").forEach(btn => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.nav;
      playSfx("sfxDodge", 0.3);
      if (target === "main_menu") showMainMenu();
      else if (target === "mode_select") showModeSelect();
    });
  });

  document.querySelectorAll("#mode-cards .mode-card").forEach(card => {
    card.addEventListener("click", () => {
      selectedMode = card.dataset.mode || "arcade";
      syncRivalPicker();
      document.querySelectorAll("#mode-cards .mode-card").forEach(c => {
        c.classList.toggle("active", c === card);
      });
      updateMenuModeBadge();
      playSfx("sfxDodge", 0.35);
    });
  });

  document.querySelectorAll("#diff-buttons .chip-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      settings.difficulty = btn.dataset.diff || "normal";
      saveStorage();
      syncDiffUI();
      updateMenuModeBadge();
      playSfx("sfxDodge", 0.35);
    });
  });

  const enterBattleBtn = document.getElementById("enter-battle-btn");
  if (enterBattleBtn) {
    enterBattleBtn.addEventListener("click", () => {
      unlockAudio();
      startNewGame();
    });
  }

  document.querySelectorAll(".char-tabs .tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      activeCharTab = btn.dataset.charTab || "blue";
      document.querySelectorAll(".char-tabs .tab-btn").forEach(b => {
        b.classList.toggle("active", b === btn);
      });
      renderCharDossier(activeCharTab);
      playSfx("sfxDodge", 0.3);
    });
  });

  const bgmVol = document.getElementById("opt-bgm-vol");
  const sfxVol = document.getElementById("opt-sfx-vol");
  const muteChk = document.getElementById("opt-mute");
  const diffSel = document.getElementById("opt-diff");
  const autoQuizChk = document.getElementById("opt-auto-quiz");
  const shakeChk = document.getElementById("opt-shake");
  const hitboxChk = document.getElementById("opt-hitbox");
  const resetBtn = document.getElementById("settings-reset-btn");
  const backBtn = document.getElementById("settings-back-btn");

  if (bgmVol) {
    bgmVol.addEventListener("input", () => {
      settings.bgmVol = Number(bgmVol.value);
      const valEl = document.getElementById("opt-bgm-val");
      if (valEl) valEl.textContent = `${settings.bgmVol}%`;
      applyAudioSettingsUI();
      saveStorage();
    });
  }
  if (sfxVol) {
    sfxVol.addEventListener("input", () => {
      settings.sfxVol = Number(sfxVol.value);
      const valEl = document.getElementById("opt-sfx-val");
      if (valEl) valEl.textContent = `${settings.sfxVol}%`;
      saveStorage();
    });
    sfxVol.addEventListener("change", () => playSfx("sfxAttackLight", 0.6));
  }
  if (muteChk) {
    muteChk.addEventListener("change", () => {
      settings.muted = muteChk.checked;
      applyAudioSettingsUI();
      saveStorage();
    });
  }
  if (diffSel) {
    diffSel.addEventListener("change", () => {
      settings.difficulty = diffSel.value;
      syncDiffUI();
      updateMenuModeBadge();
      saveStorage();
    });
  }
  if (autoQuizChk) {
    autoQuizChk.addEventListener("change", () => {
      settings.autoQuiz = autoQuizChk.checked;
      saveStorage();
    });
  }
  if (shakeChk) {
    shakeChk.addEventListener("change", () => {
      settings.shakeEnabled = shakeChk.checked;
      saveStorage();
    });
  }
  if (hitboxChk) {
    hitboxChk.addEventListener("change", () => {
      settings.showHitbox = hitboxChk.checked;
      saveStorage();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      settings = { ...DEFAULT_SETTINGS };
      syncSettingsControls();
      applyAudioSettingsUI();
      updateMenuModeBadge();
      saveStorage();
      playSfx("sfxTransform", 0.45);
    });
  }
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      saveStorage();
      playSfx("sfxDodge", 0.35);
      if (returnState === "paused") showPauseMenu();
      else showMainMenu();
    });
  }

  const readySkipBtn = document.getElementById("ready-skip-btn");
  if (readySkipBtn) {
    readySkipBtn.addEventListener("click", () => {
      unlockAudio();
      beginCombatNow();
    });
  }

  const resumeBtn = document.getElementById("resume-btn");
  const pauseControlsBtn = document.getElementById("pause-controls-btn");
  const pauseSettingsBtn = document.getElementById("pause-settings-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");

  if (resumeBtn) resumeBtn.addEventListener("click", () => resumeFromPause());
  if (pauseControlsBtn) pauseControlsBtn.addEventListener("click", () => showControls("paused"));
  if (pauseSettingsBtn) pauseSettingsBtn.addEventListener("click", () => showSettings("paused"));
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", () => { unlockAudio(); startNewGame(); });
  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", () => showMainMenu());

  const quizContBtn = document.getElementById("quiz-continue-btn");
  if (quizContBtn) quizContBtn.addEventListener("click", () => continueAfterQuiz());

  const resultMenuBtn = document.getElementById("result-menu-btn");
  const resultModeBtn = document.getElementById("result-mode-btn");
  const restartBtn = document.getElementById("restart-btn");
  if (resultMenuBtn) resultMenuBtn.addEventListener("click", () => showMainMenu());
  if (resultModeBtn) resultModeBtn.addEventListener("click", () => showModeSelect());
  if (restartBtn) restartBtn.addEventListener("click", () => { unlockAudio(); startNewGame(); });
}

function bindInputEvents() {
  const preventCodes = new Set(["Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

  window.addEventListener("keydown", (e) => {
    if (gameState === "learning_quiz") { learningQuizKey(e); return; }
    if (gameState === "playing" && isLearningMode()) { learningKeyDown(e); return; }
    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    if (["playing", "main_menu", "ready", "quiz"].includes(gameState) &&
        preventCodes.has(e.code) && activeTag !== "SELECT" && activeTag !== "INPUT") {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (gameState === "quiz") {
      if (!quizLocked) {
        const keyMap = {
          Digit1: 0, Numpad1: 0, KeyA: 0,
          Digit2: 1, Numpad2: 1, KeyB: 1,
          Digit3: 2, Numpad3: 2, KeyC: 2,
          Digit4: 3, Numpad4: 3, KeyD: 3
        };
        if (keyMap[e.code] !== undefined) {
          const btns = document.querySelectorAll("#quiz-options .quiz-opt");
          if (btns[keyMap[e.code]]) btns[keyMap[e.code]].click();
        }
      } else if (e.code === "Enter" || e.code === "Space") {
        continueAfterQuiz();
      }
      return;
    }

    if (gameState === "main_menu") {
      const btns = document.querySelectorAll("#main-menu-nav .menu-btn");
      const count = btns.length;
      if (count > 0) {
        if (e.code === "ArrowUp" || e.code === "KeyW") {
          setMainMenuIndex((mainMenuIndex + count - 1) % count);
          playSfx("sfxDodge", 0.25);
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          setMainMenuIndex((mainMenuIndex + 1) % count);
          playSfx("sfxDodge", 0.25);
        } else if (e.code === "Enter" || e.code === "Space") {
          unlockAudio();
          if (btns[mainMenuIndex]) triggerMenuAction(btns[mainMenuIndex].dataset.action);
        }
      }
      return;
    }

    if (gameState === "ready") {
      if (e.code === "Enter" || e.code === "Space") {
        unlockAudio();
        beginCombatNow();
      } else if (e.code === "Escape") {
        showMainMenu();
      }
      return;
    }

    if (["mode_select", "story", "chars", "controls", "settings", "exit"].includes(gameState)) {
      if (e.code === "Escape") {
        if (returnState === "paused" && (gameState === "controls" || gameState === "settings")) showPauseMenu();
        else showMainMenu();
      }
      return;
    }

    if (e.code === "Escape" || e.code === "KeyP") {
      if (gameState === "playing" || gameState === "paused") togglePause();
      return;
    }

    if (gameState === "playing") {
      keys.add(e.code);
      if (player) handleActionKey(e.code);
    }
  });

  window.addEventListener("keyup", (e) => { keys.delete(e.code); learningInput(e.code, false); });
  window.addEventListener("blur", () => { keys.clear(); clearLearningInput(); });
}

// ======================== 畫面切換控制器 ========================

function hideAllOverlays() {
  [
    "loading-overlay", "title-overlay", "mode-overlay", "story-overlay", "char-overlay",
    "controls-overlay", "settings-overlay", "exit-overlay",
    "ready-overlay", "pause-overlay", "quiz-overlay", "learning-overlay", "result-overlay"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
}

function updateUtilityBar(inBattle) {
  const bar = document.getElementById("utility-bar");
  const pauseBtn = document.getElementById("pause-toggle");
  if (bar) {
    bar.classList.toggle("util-battle", inBattle);
    bar.classList.toggle("util-menu", !inBattle);
  }
  if (pauseBtn) pauseBtn.classList.toggle("hidden", !inBattle);
}

function setMainMenuIndex(idx) {
  mainMenuIndex = idx;
  document.querySelectorAll("#main-menu-nav .menu-btn").forEach((btn, i) => {
    btn.classList.toggle("active", i === idx);
  });
}

function triggerMenuAction(action) {
  switch (action) {
    case "start": showModeSelect(); break;
    case "modes": showModeSelect(); break;
    case "story": showStoryScreen(); break;
    case "chars": showCharsScreen(); break;
    case "controls": showControls("main_menu"); break;
    case "settings": showSettings("main_menu"); break;
    case "exit": showExitScreen(); break;
    default: break;
  }
}

function updateMenuModeBadge() {
  const el = document.getElementById("menu-mode-badge");
  if (el) el.textContent = `模式：${getModeConfig().name} / ${getDiffConfig().label}`;
}

function updateBankStatPill() {
  const pill = document.getElementById("bank-stat-pill");
  if (!pill || !window.QuizManager) return;
  const st = window.QuizManager.getBankStats();
  pill.textContent = `題庫：${st.total} 題（5 科均衡 · 基礎${st.byDiff.EASY}/進階${st.byDiff.NORMAL}/挑戰${st.byDiff.HARD}）`;
}

function syncDiffUI() {
  document.querySelectorAll("#diff-buttons .chip-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.diff === settings.difficulty);
  });
  const sel = document.getElementById("opt-diff");
  if (sel) sel.value = settings.difficulty;
}

function syncSettingsControls() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };

  setVal("opt-bgm-vol", settings.bgmVol);
  setTxt("opt-bgm-val", `${settings.bgmVol}%`);
  setVal("opt-sfx-vol", settings.sfxVol);
  setTxt("opt-sfx-val", `${settings.sfxVol}%`);
  setChk("opt-mute", settings.muted);
  setChk("opt-auto-quiz", settings.autoQuiz);
  setChk("opt-shake", settings.shakeEnabled);
  setChk("opt-hitbox", settings.showHitbox);
  syncDiffUI();
}

function showMainMenu() {
  Promise.all(["blue", "red"].map(p => loadGameImage(fighterSheetKey(p, 1)))).catch(() => {});
  document.body.classList.remove("fighting-mode");
  document.body.classList.remove("local-learning-duo");
  syncLearningTouch(false);
  learningMatch = null;
  if (quizTimerId) { clearTimeout(quizTimerId); quizTimerId = null; }
  keys.clear();
  pauseBgm();
  gameState = "main_menu";
  returnState = "main_menu";
  resetWorldEntities();
  hideAllOverlays();
  updateUtilityBar(false);
  updateMenuModeBadge();
  const menuBtns = document.querySelectorAll("#main-menu-nav .menu-btn");
  if (menuBtns.length > 0) setMainMenuIndex(Math.max(0, Math.min(mainMenuIndex, menuBtns.length - 1)));
  document.getElementById("title-overlay").classList.remove("hidden");
}

function showModeSelect() {
  keys.clear();
  gameState = "mode_select";
  returnState = "main_menu";
  hideAllOverlays();
  updateUtilityBar(false);
  document.querySelectorAll("#mode-cards .mode-card").forEach(c => {
    c.classList.toggle("active", c.dataset.mode === selectedMode);
  });
  syncDiffUI();
  syncRivalPicker();
  updateBankStatPill();
  document.getElementById("mode-overlay").classList.remove("hidden");
}

function showStoryScreen() {
  const overlay = document.getElementById("story-overlay");
  if (!overlay) return;
  keys.clear();
  gameState = "story";
  returnState = "main_menu";
  hideAllOverlays();
  updateUtilityBar(false);
  overlay.classList.remove("hidden");
}

function showCharsScreen() {
  keys.clear();
  gameState = "chars";
  returnState = "main_menu";
  hideAllOverlays();
  updateUtilityBar(false);
  renderCharDossier(activeCharTab);
  document.getElementById("char-overlay").classList.remove("hidden");
}

function renderCharDossier(tabId) {
  const info = CHAR_DOSSIER[tabId] || CHAR_DOSSIER.blue;
  if (!IMG[info.sheetKey]) loadGameImage(info.sheetKey).catch(() => {});
  const badge = document.getElementById("char-badge");
  const name = document.getElementById("char-name");
  const desc = document.getElementById("char-desc");
  const stats = document.getElementById("char-stats");
  const moves = document.getElementById("char-moves");
  const caption = document.getElementById("char-stage-caption");

  if (badge) {
    badge.textContent = info.badge;
    badge.style.color = info.badgeColor;
    badge.style.borderColor = info.badgeColor;
  }
  if (name) name.textContent = info.name;
  if (desc) desc.textContent = info.desc;
  if (caption) caption.textContent = info.caption;

  if (stats) {
    stats.innerHTML = info.stats.map(st => `
      <div class="stat-row">
        <div class="stat-meta"><span>${escapeHtml(st.label)}</span><span>${st.value}</span></div>
        <div class="stat-track"><div class="stat-fill" style="width:${st.value}%;background:${st.color};"></div></div>
      </div>
    `).join("");
  }
  if (moves) {
    moves.innerHTML = info.moves.map(mv => `
      <div class="move-chip"><strong>[${escapeHtml(mv.key)}] ${escapeHtml(mv.name)}</strong><br>${escapeHtml(mv.desc)}</div>
    `).join("");
  }
  charPreviewTime = 0;
  drawCharPreviewCanvas();
}

function showControls(fromState = "main_menu") {
  keys.clear();
  returnState = fromState;
  gameState = "controls";
  hideAllOverlays();
  updateUtilityBar(false);
  document.getElementById("controls-overlay").classList.remove("hidden");
}

function showSettings(fromState = "main_menu") {
  keys.clear();
  returnState = fromState;
  gameState = "settings";
  hideAllOverlays();
  updateUtilityBar(false);
  syncSettingsControls();
  document.getElementById("settings-overlay").classList.remove("hidden");
}

function showExitScreen() {
  keys.clear();
  gameState = "exit";
  returnState = "main_menu";
  hideAllOverlays();
  updateUtilityBar(false);
  const el = document.getElementById("exit-stats");
  if (el) {
    el.innerHTML =
      `歷史最高分數：<strong>${lifetimeStats.bestScore}</strong><br>` +
      `累計遊玩場次：<strong>${lifetimeStats.plays}</strong>（通關 <strong>${lifetimeStats.wins}</strong> 次）<br>` +
      `最高問答連對：<strong>${lifetimeStats.bestStreak}</strong> 題`;
  }
  document.getElementById("exit-overlay").classList.remove("hidden");
}

function togglePause() {
  if (gameState === "playing") showPauseMenu();
  else if (gameState === "paused") resumeFromPause();
}

function showPauseMenu() {
  keys.clear();
  clearLearningInput();
  syncLearningTouch(false);
  pauseBgm();
  gameState = "paused";
  hideAllOverlays();
  updateUtilityBar(false);
  document.getElementById("pause-overlay").classList.remove("hidden");
}

function resumeFromPause() {
  keys.clear();
  hideAllOverlays();
  updateUtilityBar(true);
  gameState = "playing";
  if (isLearningMode()) syncLearningTouch(true);
  startBgm(false);
}

// ======================== 新局與波次管理 ========================

async function startNewGame() {
  if (!assetsReady) return;
  if (preparingGameImages) return;
  const mode = selectedMode, fighter = selectedFighter, second = secondFighter, rival = selectedRival;
  const enter = document.getElementById("enter-battle-btn");
  const label = enter ? enter.textContent : "";
  preparingGameImages = true;
  if (enter) { enter.disabled = true; enter.textContent = "載入角色中…"; }
  try { await prepareGameImages(); }
  catch (err) { window.alert(err.message || "角色素材載入失敗，請確認遊戲已完整解壓。"); return; }
  finally {
    preparingGameImages = false;
    if (enter) { enter.disabled = false; enter.textContent = label; }
  }
  if (mode !== selectedMode || fighter !== selectedFighter || second !== secondFighter || rival !== selectedRival) return;
  if (quizTimerId) { clearTimeout(quizTimerId); quizTimerId = null; }
  if (isLearningMode()) { startLearningGame(); return; }
  learningMatch = null;
  document.body.classList.remove("local-learning-duo");
  syncLearningTouch(false);
  keys.clear();

  const modeCfg = getModeConfig();
  score = 0;
  waveIndex = 0;
  versusWins = 0;
  rivalWins = 0;
  versusRound = 1;
  roundTimer = selectedMode === "training" ? 99 : GAME_CONFIG.ROUND_TIME;
  battleElapsed = 0;
  maxCombo = 0;
  parryCount = 0;
  counterCount = 0;
  perfectClear = true;
  trainingAiActive = false;
  quizCooldown = 0;
  quizAnsweredCount = 0;
  quizReason = null;
  quizLocked = false;
  nextAutoQuizAt = GAME_CONFIG.QUIZ_INTERVAL;
  pendingNextWave = false;
  quizPendingJudgment = null;
  hitstop = 0;
  shakeTime = 0;
  shakeMag = 0;
  ultFlashTimer = 0;

  if (!isFightingMode() && window.QuizManager && typeof window.QuizManager.createSession === "function") {
    quizSession = window.QuizManager.createSession(modeCfg.maxQuestions);
  } else {
    quizSession = null;
  }

  lifetimeStats.plays++;
  saveStorage();

  resetWorldEntities();
  spawnWave(waveIndex);
  startReadyIntro(waveIndex);
}

function resetWorldEntities() {
  const pc = GAME_CONFIG.PLAYER;
  player = {
    x: pc.startX,
    y: GAME_CONFIG.FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: 1,
    persona: "blue",
    hp: pc.maxHp,
    displayHp: pc.maxHp,
    maxHp: pc.maxHp,
    ep: pc.maxEp * 0.6,
    maxEp: pc.maxEp,
    onGround: true,
    state: "idle",
    animTime: 0,
    stateTimer: 0,
    invuln: 0,
    dodgeTimer: 0,
    dodgeCd: 0,
    transformCd: 0,
    blockTime: 0,
    attackKey: null,
    attackTime: 0,
    comboStep: 0,
    comboChainTimer: 0,
    bufferedAction: null,
    bufferTimer: 0,
    comboHits: 0,
    comboDamage: 0,
    comboResetTimer: 0,
    skillSpawned: false,
    skillType: "skill",
    hitEnemyIds: new Set(),
    flashTimer: 0
  };
  enemies = [];
  projectiles = [];
  vfxList = [];
  particles = [];
  popups = [];
  afterimages = [];
  slashArcs = [];
  camX = 0;
}

function spawnWave(idx) {
  const typeId = getWaveIds()[idx];
  const def = GAME_CONFIG.ENEMIES[typeId];
  if (!def) return;

  const diff = getDiffConfig();
  const isTraining = selectedMode === "training";
  const maxHp = Math.round(def.maxHp * (isTraining ? 1.0 : diff.hpMult));

  projectiles = [];
  vfxList = [];
  particles = [];
  popups = [];
  afterimages = [];
  slashArcs = [];
  pendingNextWave = false;
  quizPendingJudgment = null;
  hitstop = 0;
  shakeTime = 0;
  shakeMag = 0;
  roundTimer = isTraining ? 99 : GAME_CONFIG.ROUND_TIME;

  if (player) {
    player.hitEnemyIds.clear();
    player.skillSpawned = false;
    player.attackKey = null;
    player.attackTime = 0;
    player.bufferedAction = null;
    player.bufferTimer = 0;
    player.vx = 0;
    player.vy = 0;
    player.y = GAME_CONFIG.FLOOR_Y;
    player.onGround = true;
    player.x = Math.min(GAME_CONFIG.PLAYER.startX, def.spawnX - 380);
    player.facing = 1;
    player.state = "idle";
    player.stateTimer = 0;
    player.animTime = 0;
    player.dodgeTimer = 0;
  }

  enemies = [{
    id: `${typeId}_${idx}_${Date.now()}`,
    typeId,
    def,
    x: def.spawnX,
    y: GAME_CONFIG.FLOOR_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    facing: -1,
    hp: maxHp,
    displayHp: maxHp,
    maxHp,
    state: "idle",
    animTime: 0,
    windupTimer: 0,
    atkCd: 1.05 * diff.cdMult,
    atkHitDone: false,
    stagger: 0,
    maxStagger: def.maxStagger,
    staggerTimer: 0,
    armorLeft: def.armorHits,
    enraged: false,
    wallBounceEligible: false,
    dead: false,
    deathFinished: false,
    deathDelay: 0,
    aiDecisionCd: 0,
    specialCd: 0,
    defenseTimer: 0,
    chainLeft: 0,
    special: false,
    flashTimer: 0
  }];

  camX = Math.max(0, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.VIEW_W, (def.spawnX + (player ? player.x : 430)) * 0.5 - GAME_CONFIG.VIEW_W * 0.5));
}

function startReadyIntro(idx) {
  const def = GAME_CONFIG.ENEMIES[getWaveIds()[idx]];
  if (!def) return;
  keys.clear();
  gameState = "ready";
  readyTimer = 2.6;
  readyCountdownLast = 4;

  hideAllOverlays();
  updateUtilityBar(false);

  const modeTag = document.getElementById("ready-mode-tag");
  const stageLabel = document.getElementById("ready-stage-label");
  const eName = document.getElementById("ready-enemy-name");
  const eTitle = document.getElementById("ready-enemy-title");
  const cdEl = document.getElementById("ready-countdown");
  const playerName = document.getElementById("ready-player-name");
  if (playerName) playerName.textContent = FIGHTER_ROSTER[selectedFighter].name;

  if (modeTag) modeTag.textContent = `${getModeConfig().name} · ${getDiffConfig().label}`;
  if (stageLabel) stageLabel.textContent = selectedMode === "versus"
    ? `ROUND ${versusRound} · ${versusWins} : ${rivalWins}`
    : `STAGE ${idx + 1} / ${getWaveIds().length}`;
  if (eName) eName.textContent = def.name;
  if (eTitle) eTitle.textContent = def.title;
  if (cdEl) cdEl.textContent = "3";

  drawReadyPortraits(player ? player.persona : "blue", getWaveIds()[idx]);
  document.getElementById("ready-overlay").classList.remove("hidden");
  startBgm(idx === 0);
}

function beginCombatNow() {
  if (gameState !== "ready") return;
  document.body.classList.toggle("fighting-mode", isFightingMode());
  hideAllOverlays();
  updateUtilityBar(true);
  gameState = "playing";
  keys.clear();
  const def = GAME_CONFIG.ENEMIES[getWaveIds()[waveIndex]];
  showBanner(`FIGHT! · ${def ? def.name : ""}`, "#ffd166", 1.5);
  playSfx("sfxTransform", 0.52);
}

function showBanner(text, color = "#8ee7ff", dur = 1.6) {
  bannerText = text;
  bannerColor = color;
  bannerTimer = dur;
}

function triggerShake(mag, dur) {
  if (!settings.shakeEnabled) return;
  shakeMag = Math.max(shakeMag, mag);
  shakeTime = Math.max(shakeTime, dur);
}

function addPopup(x, y, text, color, life = 0.78, big = false, vy = -70) {
  popups.push({ x, y, vy, text, color, life, maxLife: life, big });
}

// ======================== 玩家輸入與動作系統 ========================

function handleActionKey(code) {
  if (!player || player.hp <= 0) return;

  if (code === "KeyT" && selectedMode === "training") {
    trainingAiActive = !trainingAiActive;
    showBanner(trainingAiActive ? "練習 AI：進攻模式" : "練習 AI：木樁待機", trainingAiActive ? "#ff5c6c" : "#69f0a4", 1.3);
    playSfx("sfxDodge", 0.45);
    return;
  }

  if (code === "KeyE") {
    if (isFightingMode()) {
      addPopup(player.x, player.y - 165, "格鬥模式無問答", "#b9cae8", 0.8, false);
      return;
    }
    if (quizCooldown > 0 && selectedMode !== "training") {
      addPopup(player.x, player.y - 165, `問答冷卻 ${quizCooldown.toFixed(1)}s`, "#ffd166", 0.85, false);
      return;
    }
    const activeEnemy = getActiveEnemy();
    if (!activeEnemy || activeEnemy.dead) return;
    if (!quizSession || !quizSession.hasNext()) {
      if (selectedMode === "training" && window.QuizManager) {
        quizSession = window.QuizManager.createSession(10);
      } else {
        addPopup(player.x, player.y - 165, "本場題庫已全數作答", "#b9cae8", 0.9, false);
        return;
      }
    }
    quizCooldown = GAME_CONFIG.QUIZ.triggerCooldown;
    openQuizModal("manual");
    return;
  }

  if (code === "KeyW" || code === "ArrowUp" || code === "Space") {
    const canJump = player.onGround && !["hit", "knockdown", "transform", "heavy", "skill", "ultimate"].includes(player.state);
    if (canJump) {
      player.vy = GAME_CONFIG.PLAYER.jumpVel;
      player.onGround = false;
      player.state = "jump";
      player.attackKey = null;
      player.animTime = 0;
      playSfx("sfxJump", 0.55);
      spawnDustBurst(player.x, GAME_CONFIG.FLOOR_Y, 8, "#cfe8ff");
    }
    return;
  }

  if (code === "ShiftLeft" || code === "ShiftRight") {
    if (player.dodgeCd <= 0 && !["hit", "knockdown", "transform"].includes(player.state)) {
      let dir = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) dir -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) dir += 1;
      if (dir === 0) dir = player.facing;

      player.dodgeCd = GAME_CONFIG.PLAYER.dodgeCd;
      player.dodgeTimer = GAME_CONFIG.PLAYER.dodgeDur;
      player.invuln = Math.max(player.invuln, GAME_CONFIG.PLAYER.dodgeDur + 0.08);
      player.vx = dir * GAME_CONFIG.PLAYER.dodgeSpeed;
      player.attackKey = null;
      player.skillSpawned = false;
      player.state = "run";
      player.animTime = 0;
      playSfx("sfxDodge", 0.58);
      spawnDustBurst(player.x, player.y, 10, fighterPersona(player.persona).color);
    }
    return;
  }

  if (code === "KeyQ" || code === "Tab") {
    if (player.transformCd <= 0 && player.state !== "transform") {
      const wasAttacking = ["light1", "light2", "light3", "heavy", "airLight", "airHeavy", "skill", "ultimate"].includes(player.state);
      const nextPersona = player.persona === "blue" ? "red" : "blue";
      player.persona = nextPersona;
      player.state = "transform";
      player.attackKey = null;
      player.stateTimer = 0.30;
      player.animTime = 0;
      player.invuln = Math.max(player.invuln, 0.34);
      player.transformCd = GAME_CONFIG.PLAYER.transformCd;
      player.vx *= 0.22;
      player.skillSpawned = false;
      playSfx("sfxTransform", 0.72);
      triggerShake(wasAttacking ? 7.5 : 5.5, 0.2);

      vfxList.push({
        type: "transform",
        x: player.x,
        y: player.y + 8,
        dir: 1,
        time: 0,
        dur: 0.44,
        scale: 1.08
      });

      const pInfo = fighterPersona(nextPersona);
      if (wasAttacking) {
        addPopup(player.x, player.y - 186, "SOUL CANCEL!", "#ffd166", 0.95, true);
        for (const e of enemies) {
          if (!e.dead && Math.abs(e.x - player.x) < 165) {
            damageEnemy(e, 10, (e.x >= player.x ? 1 : -1) * 200, false, { label: "取消震波", staggerAdd: 18 });
          }
        }
      } else {
        addPopup(player.x, player.y - 165, nextPersona === "blue" ? "理性覺醒！" : "感性解放！", pInfo.color, 0.9, true);
      }
      showBanner(`切換 → ${pInfo.name}`, pInfo.color, 1.2);
    }
    return;
  }

  if (code === "KeyL") {
    player.blockTime = 0;
    return;
  }

  if (code === "KeyJ") tryAttackAction("light");
  else if (code === "KeyK") tryAttackAction("heavy");
  else if (code === "KeyU") tryAttackAction("skill");
  else if (code === "KeyI") tryAttackAction("ultimate");
}

function tryAttackAction(action) {
  if (!player || ["hit", "knockdown", "transform"].includes(player.state)) return;

  if (player.attackKey) {
    const atkDef = GAME_CONFIG.PLAYER.attacks[player.attackKey];
    if (atkDef && player.attackTime >= atkDef.cancelStart) {
      if (action === "light" && player.attackKey === "light1") { startAttackMove("light2"); return; }
      if (action === "light" && player.attackKey === "light2") { startAttackMove("light3"); return; }
      if (action === "heavy" && ["light1", "light2", "light3"].includes(player.attackKey)) { startAttackMove("heavy"); return; }
      if ((action === "skill" || action === "ultimate") && tryCastSkill(action)) return;
    }
    player.bufferedAction = action;
    player.bufferTimer = 0.16;
    return;
  }

  if (["skill", "ultimate"].includes(player.state)) {
    player.bufferedAction = action;
    player.bufferTimer = 0.16;
    return;
  }

  if (action === "light") {
    if (!player.onGround) startAttackMove("airLight");
    else if (player.comboChainTimer > 0 && player.comboStep === 1) startAttackMove("light2");
    else if (player.comboChainTimer > 0 && player.comboStep === 2) startAttackMove("light3");
    else startAttackMove("light1");
  } else if (action === "heavy") {
    startAttackMove(player.onGround ? "heavy" : "airHeavy");
  } else if (action === "skill" || action === "ultimate") {
    tryCastSkill(action);
  }
}

function startAttackMove(moveKey) {
  const atk = GAME_CONFIG.PLAYER.attacks[moveKey];
  if (!atk) return;

  player.attackKey = moveKey;
  player.attackTime = 0;
  player.state = atk.anim;
  player.stateTimer = atk.duration;
  player.animTime = 0;
  player.hitEnemyIds.clear();
  player.bufferedAction = null;
  player.bufferTimer = 0;

  if (moveKey === "light1") { player.comboStep = 1; player.comboChainTimer = 0.45; }
  else if (moveKey === "light2") { player.comboStep = 2; player.comboChainTimer = 0.45; }
  else { player.comboStep = 0; player.comboChainTimer = 0; }

  const bow = isBowNormal(selectedFighter,player.persona);
  if (bow) {
    player.vx = 0;
  } else if (moveKey === "airHeavy") {
    player.vy = Math.max(player.vy, 540);
    player.vx = player.facing * atk.lungeVx;
  } else {
    player.vx = player.facing * atk.lungeVx;
  }

  const pColor = fighterPersona(player.persona).color;
  if (!bow) slashArcs.push({
    x: player.x + player.facing * (moveKey === "heavy" ? 60 : 48),
    y: player.y + atk.offsetY - 58,
    dir: player.facing,
    radius: moveKey === "heavy" || moveKey === "light3" ? 76 : 56,
    color: pColor,
    sakuraRift: selectedFighter === "sakuraRift",
    starFlame: selectedFighter === "starFlame",
    persona: player.persona,
    heavy: atk.heavy,
    time: 0,
    dur: 0.16
  });

  playSfx(atk.heavy ? "sfxAttackHeavy" : "sfxAttackLight", atk.heavy ? 0.68 : 0.6);
}

function tryCastSkill(kind) {
  const pc = GAME_CONFIG.PLAYER;
  const cost = kind === "ultimate" ? pc.ultCost : pc.skillCost;
  if (player.ep < cost && selectedMode !== "training") {
    addPopup(player.x, player.y - 155, `能量不足 (需 ${cost} EP)`, "#ffd166", 0.8, false);
    return false;
  }
  if (selectedMode !== "training") player.ep = Math.max(0, player.ep - cost);
  player.attackKey = null;
  player.skillType = kind;
  player.state = kind;
  player.stateTimer = kind === "ultimate" ? 0.62 : 0.40;
  player.animTime = 0;
  player.skillSpawned = false;
  player.vx = 0;
  player.bufferedAction = null;
  player.bufferTimer = 0;

  if (kind === "ultimate") {
    player.invuln = Math.max(player.invuln, 0.7);
    ultFlashTimer = 0.45;
    hitstop = 0.14;
    triggerShake(10, 0.36);
    const pDef = fighterPersona(player.persona);
    playSfx("sfxTransform", 0.85);
    vfxList.push({ type: "transform", x: player.x, y: player.y + 8, dir: 1, time: 0, dur: 0.56, scale: 1.35 });
  } else {
    playSfx(player.persona === "blue" ? "sfxSkillBlue" : "sfxSkillRed", 0.72);
  }
  return true;
}

// ======================== p5.js 主迴圈 ========================

function draw() {
  const dt = Math.min(0.05, Math.max(0.001, (deltaTime || 16.67) / 1000));
  showcaseTime += dt;
  updateAmbientDust(dt);

  if (gameState === "ready") {
    readyTimer -= dt;
    const cd = Math.ceil(readyTimer);
    if (cd !== readyCountdownLast && cd >= 1 && cd <= 3) {
      readyCountdownLast = cd;
      const cdEl = document.getElementById("ready-countdown");
      if (cdEl) cdEl.textContent = String(cd);
      playSfx("sfxDodge", 0.42);
    }
    if (readyTimer <= 0) beginCombatNow();
  } else if (gameState === "playing") {
    if (ultFlashTimer > 0) ultFlashTimer = Math.max(0, ultFlashTimer - dt);
    if (hitstop > 0) hitstop = Math.max(0, hitstop - dt);
    else updateGame(dt);
  } else if (gameState === "learning_quiz") {
    updateLearningQuiz(dt);
  } else if (gameState === "chars") {
    charPreviewTime += dt;
    drawCharPreviewCanvas();
  } else if (gameState === "main_menu") {
    if (player) player.animTime += dt;
  }

  if (shakeTime > 0) {
    shakeTime = Math.max(0, shakeTime - dt);
    if (shakeTime === 0) shakeMag = 0;
  }
  if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);


  if (lastNotifiedState !== gameState) {
    lastNotifiedState = gameState;
    window.dispatchEvent(new Event("dualmind-statechange"));
  }
  renderScene();
}

function updateAmbientDust(dt) {
  for (const d of ambientDust) {
    d.y += d.vy * dt;
    d.x += (d.vx + Math.sin(showcaseTime * 1.4 + d.phase) * 10) * dt;
    if (d.y < 30) {
      d.y = GAME_CONFIG.FLOOR_Y - 12;
      d.x = Math.random() * GAME_CONFIG.STAGE_WIDTH;
    }
  }
}

function updateGame(dt) {
  if (isLearningMode()) { updateLearningMatch(dt); return; }
  battleElapsed += dt;
  if (quizCooldown > 0) quizCooldown = Math.max(0, quizCooldown - dt);

  if (selectedMode !== "training") {
    roundTimer = Math.max(0, roundTimer - dt);
    if (roundTimer <= 0) {
      handleTimeOver();
      return;
    }
  }

  updatePlayer(dt);
  updateEnemies(dt);
  if (gameState !== "playing") return;
  resolveGroundPushbox();
  updateProjectiles(dt);
  updateVfx(dt);
  updateAfterimages(dt);
  updateSlashArcs(dt);
  updateParticles(dt);
  updatePopups(dt);

  const ae = getActiveEnemy();
  const focusX = ae && !ae.dead ? (player.x * 0.62 + ae.x * 0.38) : player.x;
  const targetCam = focusX - GAME_CONFIG.VIEW_W * 0.48;
  const maxCam = GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.VIEW_W;
  const clamped = Math.max(0, Math.min(maxCam, targetCam));
  camX += (clamped - camX) * Math.min(1, dt * 6.0);

  // Only active combat time advances the automatic quiz schedule.
  if (selectedMode !== "training" && !isFightingMode() && settings.autoQuiz &&
      battleElapsed >= nextAutoQuizAt) {
    while (nextAutoQuizAt <= battleElapsed) nextAutoQuizAt += GAME_CONFIG.QUIZ_INTERVAL;
    const enemy = getActiveEnemy();
    if (enemy && !enemy.dead && player.hp > 0 && quizSession?.hasNext()) {
      openQuizModal("timed");
      return;
    }
  }

  if (pendingNextWave && gameState === "playing" && player.hp > 0) {
    pendingNextWave = false;
    if (selectedMode === "training") {
      spawnWave(waveIndex);
      showBanner("木樁已重生", "#69f0a4", 1.1);
      return;
    }
    const modeCfg = getModeConfig();
    if (modeCfg.quizOnWaveClear && quizSession && quizSession.hasNext()) {
      openQuizModal("wave_clear");
    } else {
      advanceWaveOrVictory();
    }
  }
}

function handleTimeOver() {
  const e = getActiveEnemy();
  const pPct = player.hp / player.maxHp;
  const ePct = e ? e.hp / e.maxHp : 0;
  if (selectedMode === "versus") {
    finishVersusRound(pPct === ePct ? null : pPct > ePct);
    return;
  }
  if (pPct >= ePct) {
    showBanner("TIME OVER · 判定勝", "#69f0a4", 1.8);
    if (e && !e.dead) {
      e.hp = 0;
      e.dead = true;
      e.state = "death";
      e.animTime = 0;
    }
    advanceWaveOrVictory();
  } else {
    pauseBgm();
    playSfx("sfxDefeat", 0.72);
    openResultScreen(false, "時間終了 · 對手血量比例領先");
  }
}

// ======================== 玩家更新邏輯 ========================

function updatePlayer(dt) {
  const pc = GAME_CONFIG.PLAYER;
  const pDef = fighterPersona(player.persona);

  player.displayHp += (player.hp - player.displayHp) * Math.min(1, dt * 6.5);

  if (selectedMode === "training") {
    player.ep = Math.min(player.maxEp, player.ep + 35 * dt);
    if (!["hit", "knockdown"].includes(player.state)) {
      player.hp = Math.min(player.maxHp, player.hp + 26 * dt);
    }
  } else {
    player.ep = Math.min(player.maxEp, player.ep + pc.epRegen * dt);
  }

  if (player.invuln > 0) player.invuln -= dt;
  if (player.dodgeCd > 0) player.dodgeCd -= dt;
  if (player.transformCd > 0) player.transformCd -= dt;
  if (player.flashTimer > 0) player.flashTimer -= dt;
  if (player.comboChainTimer > 0) player.comboChainTimer -= dt;
  if (player.bufferTimer > 0) {
    player.bufferTimer -= dt;
    if (player.bufferTimer <= 0) player.bufferedAction = null;
  }
  if (player.comboResetTimer > 0) {
    player.comboResetTimer -= dt;
    if (player.comboResetTimer <= 0) {
      player.comboHits = 0;
      player.comboDamage = 0;
    }
  }

  player.animTime += dt;

  let moveDir = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) moveDir -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) moveDir += 1;
  const holdingBlock = keys.has("KeyL") && player.onGround;

  const activeEnemy = getActiveEnemy();
  if (
    activeEnemy && !activeEnemy.dead && player.onGround &&
    player.dodgeTimer <= 0 && !player.attackKey &&
    !["skill", "ultimate", "transform", "hit", "knockdown"].includes(player.state)
  ) {
    player.facing = activeEnemy.x >= player.x ? 1 : -1;
  }

  if (player.dodgeTimer > 0) {
    player.dodgeTimer -= dt;
    player.x += player.vx * dt;
    if (Math.random() < 0.72) {
      afterimages.push({
        sheetKey: fighterSheetKey(player.persona, 1),
        row: 2,
        frame: Math.min(3, Math.floor(player.animTime * 12) % 4),
        x: player.x,
        y: player.y,
        facing: player.facing,
        ...fighterVisualMetrics(selectedFighter, player.persona),
        alpha: 0.45,
        color: pDef.color
      });
    }
  } else if (player.attackKey) {
    const atk = pc.attacks[player.attackKey];
    player.attackTime += dt;
    player.stateTimer -= dt;
    player.vx *= Math.pow(0.08, dt);
    player.x += player.vx * dt;

    if (player.bufferedAction && player.attackTime >= atk.cancelStart) {
      const next = player.bufferedAction;
      player.bufferedAction = null;
      player.bufferTimer = 0;
      if (
        (next === "light" && (player.attackKey === "light1" || player.attackKey === "light2")) ||
        (next === "heavy" && ["light1", "light2", "light3"].includes(player.attackKey)) ||
        next === "skill" || next === "ultimate"
      ) {
        tryAttackAction(next);
        return;
      }
    }

    if (isBowNormal(selectedFighter,player.persona)) {
      if (player.attackTime >= atk.activeStart && !player.hitEnemyIds.has("__bowFired")) {
        player.hitEnemyIds.add("__bowFired");
        projectiles.push(makeBowArrow(player.x,player.y,player.facing,atk,pDef));
        vfxList.push({ type:"arrowMuzzle", x:player.x+player.facing*42, y:player.y-80,
          dir:player.facing, time:0, dur:.18, scale:1 });
      }
    } else if (player.attackTime >= atk.activeStart && player.attackTime <= atk.activeEnd) {
      checkPlayerMeleeHit(atk, pDef);
    }

    if (player.stateTimer <= 0) {
      player.attackKey = null;
      player.state = player.onGround ? "idle" : "jump";
      player.animTime = 0;
      if (player.bufferedAction) {
        const next = player.bufferedAction;
        player.bufferedAction = null;
        tryAttackAction(next);
      }
    }
  } else if (["skill", "ultimate", "hit", "knockdown", "transform"].includes(player.state)) {
    player.stateTimer -= dt;
    player.vx *= Math.pow(0.06, dt);
    player.x += player.vx * dt;

    if (player.state === "skill" && !player.skillSpawned && player.stateTimer <= 0.24) {
      player.skillSpawned = true;
      spawnPersonaSkillProjectile(false);
    } else if (player.state === "ultimate" && !player.skillSpawned && player.stateTimer <= 0.36) {
      player.skillSpawned = true;
      spawnPersonaSkillProjectile(true);
    }

    if (player.stateTimer <= 0) {
      player.state = player.onGround ? "idle" : "jump";
      player.animTime = 0;
      if (player.bufferedAction) {
        const next = player.bufferedAction;
        player.bufferedAction = null;
        tryAttackAction(next);
      }
    }
  } else if (holdingBlock) {
    player.state = "block";
    player.blockTime += dt;
    player.vx = 0;
  } else {
    player.blockTime = 0;
    const isBack = moveDir !== 0 && activeEnemy && !activeEnemy.dead && Math.sign(moveDir) !== player.facing;
    const baseSpd = keys.has("KeyZ") ? pc.runSpeed : (isBack ? pc.backWalkSpeed : pc.walkSpeed);
    const spd = (player.onGround ? baseSpd : pc.airControl) * pDef.moveMult;

    if (moveDir !== 0) {
      if (!player.onGround || keys.has("KeyZ")) player.facing = moveDir;
      player.vx = moveDir * spd;
      if (player.onGround) {
        if (keys.has("KeyZ")) player.state = "run";
        else player.state = isBack ? "walkBack" : "walk";
      }
    } else {
      player.vx = 0;
      if (player.onGround) player.state = "idle";
    }
    player.x += player.vx * dt;
  }

  if (!player.onGround || player.vy !== 0) {
    player.vy += GAME_CONFIG.GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= GAME_CONFIG.FLOOR_Y) {
      const wasDive = player.attackKey === "airHeavy" && !isBowNormal(selectedFighter,player.persona);
      player.y = GAME_CONFIG.FLOOR_Y;
      player.vy = 0;
      player.onGround = true;
      spawnDustBurst(player.x, GAME_CONFIG.FLOOR_Y, wasDive ? 16 : 6, wasDive ? pDef.color : "#d7c9a8");

      if (wasDive) {
        triggerShake(8.5, 0.2);
        playSfx("sfxAttackHeavy", 0.72);
        for (const e of enemies) {
          if (!e.dead && Math.abs(e.x - player.x) < 168) {
            damageEnemy(e, Math.round(pDef.heavyDmg * 0.35 * MELEE_PACE_MULT), (e.x >= player.x ? 1 : -1) * 260, true, { label: "落地震波" });
          }
        }
        player.attackKey = null;
        player.state = "idle";
        player.animTime = 0;
      } else if (player.state === "jump") {
        player.state = "idle";
        player.animTime = 0;
      }
    }
  }

  player.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, player.x));
}

function getPlayerAttackBox(atk) {
  const reachBonus = fighterPersona(player.persona).reachBonus;
  const rx = atk.reachX + reachBonus;
  const back = atk.backReach;
  const dir = player.facing;
  const x0 = dir === 1 ? player.x - back : player.x - rx;
  const x1 = dir === 1 ? player.x + rx : player.x + back;
  const y0 = player.y - atk.reachY + atk.offsetY;
  const y1 = player.y + 12 + atk.offsetY * 0.2;
  return { x0, x1, y0, y1 };
}

function checkPlayerMeleeHit(atk, pDef) {
  const hb = getPlayerAttackBox(atk);
  const rawDmg = pDef[atk.dmgKey] * atk.dmgMult * MELEE_PACE_MULT;

  for (const e of enemies) {
    if (e.dead || player.hitEnemyIds.has(e.id)) continue;
    const ex0 = e.x - e.def.hurtW * 0.5;
    const ex1 = e.x + e.def.hurtW * 0.5;
    const ey0 = e.y - e.def.hurtH;
    const ey1 = e.y;

    if (hb.x0 <= ex1 && hb.x1 >= ex0 && hb.y0 <= ey1 && hb.y1 >= ey0) {
      player.hitEnemyIds.add(e.id);
      const scale = Math.max(
        GAME_CONFIG.PLAYER.comboScaleMin,
        1 - player.comboHits * GAME_CONFIG.PLAYER.comboScaleStep
      );
      const isCounter = e.state === "windup" || e.state === "attack";
      const counterMult = isCounter ? 1.25 : 1.0;
      const dmg = Math.max(3, Math.round(rawDmg * scale * counterMult));

      if (isCounter) counterCount++;
      player.ep = Math.min(player.maxEp, player.ep + atk.epGain);
      hitstop = Math.max(hitstop, atk.hitstop);
      triggerShake(atk.shakeMag, atk.shakeDur);

      damageEnemy(e, dmg, player.facing * atk.knockVx, atk.heavy, {
        knockVy: atk.knockVy,
        hitstun: atk.hitstun,
        guardBreak: atk.guardBreak,
        wallBounce: atk.wallBounce,
        isCounter,
        label: atk.label,
        staggerAdd: atk.heavy ? 32 : 16
      });
    }
  }
}

function spawnPersonaSkillProjectile(isUlt) {
  const isBlue = player.persona === "blue";
  const pDef = fighterPersona(player.persona);
  const arrow = selectedFighter === "sakuraRift" && isBlue;
  const rift = selectedFighter === "sakuraRift" && !isBlue;
  const starFlame = selectedFighter === "starFlame";
  if (starFlame) vfxList.push({type:"starMuzzle",persona:player.persona,x:player.x+player.facing*70,
    y:player.y-80,dir:player.facing,time:0,dur:.24,scale:1});
  if (rift) vfxList.push({ type: "riftMuzzle", x: player.x + player.facing * 70, y: player.y - 80,
    dir: player.facing, time: 0, dur: .24, scale: 1 });
  if (arrow) vfxList.push({ type: "arrowMuzzle", x: player.x + player.facing * 70, y: player.y - 80,
    dir: player.facing, time: 0, dur: .24, scale: 1 });

  if (isUlt) {
    projectiles.push({
      arrow, rift, starFlame,
      persona: player.persona,
      isUlt: true,
      x: player.x + player.facing * 88,
      y: player.y - 86,
      vx: player.facing * 720,
      dir: player.facing,
      dmg: Math.round(pDef.ultDmg * 0.72),
      radius: 108,
      time: 0,
      life: 1.2,
      pierce: true,
      hitIds: new Set(),
      ticks: 0
    });
    return;
  }

  projectiles.push({
    arrow, rift, starFlame,
    persona: player.persona,
    isUlt: false,
    x: player.x + player.facing * 76,
    y: player.y - 78,
    vx: player.facing * (isBlue ? 660 : 500),
    dir: player.facing,
    dmg: Math.round(pDef.skillDmg * 0.72),
    radius: isBlue ? 64 : 78,
    time: 0,
    life: isBlue ? 1.1 : 0.9,
    pierce: isBlue,
    hitIds: new Set()
  });
}

function resolveGroundPushbox() {
  if (!player || player.dodgeTimer > 0) return;
  for (const e of enemies) {
    if (e.dead) continue;
    if (Math.abs(player.y - e.y) > 58) continue;
    const minGap = e.typeId === "logic_beast" ? 92 : GAME_CONFIG.PUSHBOX_GAP;
    const dx = player.x - e.x;
    const dist = Math.abs(dx);
    if (dist < minGap) {
      const push = (minGap - dist) * 0.5;
      const dir = dx === 0 ? -player.facing : Math.sign(dx);
      player.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, player.x + dir * push));
      e.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, e.x - dir * push));
    }
  }
}

// ======================== 敵人受傷、AI 與死亡 ========================

function damageEnemy(e, dmg, knockVx, heavy = false, opts = {}) {
  if (e.dead) return;
  if (e.def.style && e.state === "dodge") return;
  if (e.def.style && e.state === "guard" && !heavy && !opts.guardBreak) {
    const chip = Math.max(1, Math.round(dmg * 0.22));
    e.hp = Math.max(1, e.hp - chip);
    e.flashTimer = 0.08;
    playSfx("sfxBlock", 0.58);
    addPopup(e.x, e.y - e.def.hurtH - 20, `GUARD -${chip}`, "#78f2ff", 0.7, false);
    return;
  }

  const isTraining = selectedMode === "training";
  e.hp = Math.max(0, e.hp - dmg);
  e.flashTimer = 0.14;

  player.comboHits++;
  player.comboDamage += dmg;
  player.comboResetTimer = GAME_CONFIG.PLAYER.comboResetTime;
  maxCombo = Math.max(maxCombo, player.comboHits);

  score += heavy ? 45 : 22;
  playSfx("sfxHit", heavy ? 0.78 : 0.58);

  const color = opts.color || (player.persona === "blue" ? "#67e8ff" : "#ff6b7c");
  spawnDustBurst(e.x, e.y - e.def.hurtH * 0.55, heavy ? 14 : 8, color);

  if (opts.isCounter) addPopup(e.x, e.y - e.def.hurtH - 52, "COUNTER!", "#ffd166", 0.9, true);
  addPopup(
    e.x + (Math.random() - 0.5) * 28,
    e.y - e.def.hurtH - 18,
    `-${dmg}`,
    opts.isCounter ? "#ffe680" : (heavy ? "#ffd166" : "#ffffff"),
    0.76,
    heavy
  );

  const skillArmor = bossSkillArmorActive(e);
  if (!isTraining && !skillArmor && e.state !== "stagger") {
    e.stagger = Math.min(e.maxStagger, e.stagger + (opts.staggerAdd || (heavy ? 28 : 14)));
    if (e.stagger >= e.maxStagger && e.hp > 0) {
      e.stagger = 0;
      e.state = "stagger";
      e.staggerTimer = 1.65;
      e.animTime = 0;
      e.atkHitDone = false;
      addPopup(e.x, e.y - e.def.hurtH - 72, "BREAK!", "#76f7ff", 1.1, true);
      triggerShake(9, 0.25);
    }
  }

  if (!e.enraged && e.typeId === "knowledge_guardian" && e.hp > 0 && e.hp / e.maxHp <= 0.5) {
    e.enraged = true;
    showBanner("知識守護者 · 狂化覺醒！", "#d27cff", 1.6);
    triggerShake(9, 0.3);
    spawnDustBurst(e.x, e.y - 80, 22, "#c586ff");
  }

  // Skills retain their animation and movement until completion. Lethal damage still defeats the boss.
  if (e.hp <= 0) {
      e.dead = true;
      e.state = "death";
      e.animTime = 0;
      e.vx = knockVx * 0.25;
      e.vy = -120;
      e.onGround = false;
      score += e.def.scoreValue;
      playSfx("sfxAttackHeavy", 0.8);
      triggerShake(11, 0.38);
      addPopup(e.x, e.y - e.def.hurtH - 42, `+${e.def.scoreValue}`, "#69f0a4", 1.1, true);
      return;
  }

  if (skillArmor) return;
  let interrupted = true;
  if (e.armorLeft > 0 && (e.state === "windup" || e.state === "attack")) {
    if (heavy || opts.guardBreak) {
      e.armorLeft = 0;
      addPopup(e.x, e.y - e.def.hurtH - 68, "ARMOR BREAK!", "#ff9f43", 1.0, true);
    } else {
      e.armorLeft--;
      interrupted = false;
    }
  }

  if (interrupted && e.state !== "stagger") {
    e.state = "hit";
    e.animTime = 0;
    e.atkHitDone = false;
    e.vx = knockVx;
    e.wallBounceEligible = Boolean(opts.wallBounce);
    if (opts.knockVy && opts.knockVy < 0) {
      e.vy = opts.knockVy;
      e.onGround = false;
    }
  }
}

function updateEnemies(dt) {
  const diff = getDiffConfig();
  const isTraining = selectedMode === "training";

  for (const e of enemies) {
    e.animTime += dt;
    e.displayHp += (e.hp - e.displayHp) * Math.min(1, dt * 6.5);
    if (e.flashTimer > 0) e.flashTimer -= dt;

    if (!e.onGround || e.vy !== 0) {
      e.vy += GAME_CONFIG.GRAVITY * dt;
      e.y += e.vy * dt;
      if (e.y >= GAME_CONFIG.FLOOR_Y) {
        e.y = GAME_CONFIG.FLOOR_Y;
        e.vy = 0;
        e.onGround = true;
      }
    }

    if (e.dead) {
      const dDur = 4 / GAME_CONFIG.ENEMY_ANIMS.death.fps;
      e.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, e.x + e.vx * dt));
      e.vx *= Math.pow(0.05, dt);
      if (e.animTime >= dDur) {
        e.deathFinished = true;
        e.deathDelay += dt;
        if (e.deathDelay >= 0.7) pendingNextWave = true;
      }
      continue;
    }

    if (isTraining && !trainingAiActive && e.state !== "hit" && e.state !== "stagger") {
      e.state = "idle";
      e.vx = 0;
      e.facing = player.x >= e.x ? 1 : -1;
      continue;
    }

    if (e.atkCd > 0) e.atkCd -= dt;
    if (e.aiDecisionCd > 0) e.aiDecisionCd -= dt;
    if (e.specialCd > 0) e.specialCd -= dt;

    if (e.state === "guard" || e.state === "dodge") {
      e.defenseTimer -= dt;
      if (e.state === "dodge") {
        e.x += e.vx * dt;
        e.vx *= Math.pow(0.12, dt);
      }
      if (e.defenseTimer <= 0) {
        e.state = "idle";
        e.animTime = 0;
        e.vx = 0;
      }
    } else if (e.state === "stagger") {
      e.staggerTimer -= dt;
      e.vx *= Math.pow(0.08, dt);
      e.x += e.vx * dt;
      if (e.staggerTimer <= 0) {
        e.state = "idle";
        e.animTime = 0;
        e.armorLeft = e.def.armorHits;
      }
    } else if (e.state === "hit") {
      e.x += e.vx * dt;
      e.vx *= Math.pow(0.08, dt);

      if (
        e.wallBounceEligible &&
        (e.x <= GAME_CONFIG.WALL_PAD + 4 || e.x >= GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD - 4) &&
        Math.abs(e.vx) > 200
      ) {
        e.wallBounceEligible = false;
        e.vx = -e.vx * 0.56;
        e.vy = -420;
        e.onGround = false;
        addPopup(e.x, e.y - e.def.hurtH - 42, "WALL BOUNCE!", "#ffd166", 0.95, true);
        triggerShake(8.5, 0.2);
        spawnDustBurst(e.x, e.y - 60, 14, "#ffd166");
      }

      if (e.animTime >= 0.34 && e.onGround) {
        e.state = "idle";
        e.animTime = 0;
        e.wallBounceEligible = false;
      }
    } else if (e.state === "windup") {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.state = "attack";
        e.animTime = 0;
        e.atkHitDone = false;
        e.vx = e.facing * e.def.lungeSpeed * (e.enraged ? 1.22 : 1.0);
        playSfx("sfxAttackHeavy", 0.52);
      }
    } else if (e.state === "attack") {
      const aDur = e.special ? 0.46 : 4 / GAME_CONFIG.ENEMY_ANIMS.attack.fps;
      e.x += e.vx * dt;
      e.vx *= Math.pow(0.12, dt);

      if (!e.atkHitDone && e.animTime >= (e.special ? 0.20 : 0.14) && e.animTime <= 0.38) {
        const dist = Math.abs(player.x - e.x);
        const dy = Math.abs(player.y - e.y);
        const inFront = !e.def.style || (player.x - e.x) * e.facing >= -25;
        if (inFront && dist <= e.def.atkRange * (e.special ? 1.4 : 1) && dy < 96) {
          e.atkHitDone = true;
          const dmg = Math.round(e.def.atkDmg * diff.dmgMult * (e.enraged ? 1.18 : 1.0) * (e.special ? 1.25 : 1));
          damagePlayer(dmg, e.x < player.x ? 1 : -1, e);
        }
      }
      if (e.animTime >= aDur) {
        if (e.def.style === "rush" && e.chainLeft > 0 && Math.abs(player.x - e.x) < e.def.atkRange * 1.2) {
          e.chainLeft--;
          e.special = false;
          e.state = "windup";
          e.windupTimer = 0.16;
          e.animTime = 0;
          continue;
        }
        e.state = "idle";
        e.animTime = 0;
        e.atkCd = e.def.atkCd * diff.cdMult * (e.enraged ? 0.72 : 1.0);
        e.armorLeft = e.def.armorHits;
      }
    } else {
      const dx = player.x - e.x;
      const dist = Math.abs(dx);
      e.facing = dx >= 0 ? 1 : -1;
      const enrageSpd = e.enraged ? 1.24 : 1.0;

      const defend = e.def.style && e.aiDecisionCd <= 0 && player.attackKey &&
        dist < e.def.atkRange + 45 && Math.random() < dt * (e.def.style === "guard" ? 5 : 2.4) * diff.aggro;
      if (defend) {
        const dodge = e.def.style === "speed";
        e.state = dodge ? "dodge" : "guard";
        e.defenseTimer = dodge ? 0.23 : 0.42;
        e.aiDecisionCd = 1.6;
        e.animTime = 0;
        e.vx = dodge ? -e.facing * 470 : 0;
      } else if (dist <= e.def.atkRange * (e.def.style === "power" ? 1.12 : 0.9) && e.atkCd <= 0) {
        e.state = "windup";
        e.special = Boolean((e.def.style === "power" || e.typeId === "kitsune") && !(e.specialCd > 0));
        if (e.special) e.specialCd = 4;
        e.chainLeft = e.def.style === "rush" ? 1 : 0;
        e.windupTimer = e.special ? 0.52 : e.def.windupDur * (e.enraged ? 0.85 : 1.0);
        e.animTime = 0;
        e.vx = 0;
      } else if (dist > e.def.atkRange * 0.78) {
        e.state = "walk";
        e.x += e.facing * e.def.speed * diff.spdMult * enrageSpd * dt;
      } else {
        e.state = "idle";
      }
    }

    e.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, e.x));
  }
}

function damagePlayer(dmg, knockDir, attacker) {
  if (player.invuln > 0 || player.hp <= 0) return;

  const pDef = fighterPersona(player.persona);

  if (player.state === "block") {
    if (player.blockTime <= GAME_CONFIG.PLAYER.parryWindow) {
      parryCount++;
      player.ep = Math.min(player.maxEp, player.ep + 18);
      score += 120;
      hitstop = 0.085;
      triggerShake(6, 0.16);
      playSfx("sfxBlock", 0.92);
      spawnDustBurst(player.x + player.facing * 32, player.y - 80, 18, "#ffd166");
      addPopup(player.x, player.y - 168, "PERFECT GUARD! +18 EP", "#ffd166", 1.0, true);
      if (attacker && !bossSkillArmorActive(attacker)) {
        attacker.stagger = Math.min(attacker.maxStagger, attacker.stagger + 38);
        attacker.vx = -knockDir * 190;
      }
      return;
    }

    const chip = Math.max(2, Math.round(dmg * pDef.blockMult));
    if (selectedMode !== "training") player.hp = Math.max(1, player.hp - chip);
    player.ep = Math.min(player.maxEp, player.ep + 10);
    player.vx = knockDir * 120;
    playSfx("sfxBlock", 0.68);
    spawnDustBurst(player.x + player.facing * 32, player.y - 80, 9, "#78f2ff");
    addPopup(player.x, player.y - 150, `BLOCK -${chip}`, "#78f2ff", 0.78, false);
    return;
  }

  perfectClear = false;
  player.comboHits = 0;
  player.comboDamage = 0;

  if (selectedMode !== "training") player.hp = Math.max(0, player.hp - dmg);
  player.invuln = isFightingMode() ? 0.30 : 0.78;
  player.flashTimer = 0.16;
  player.state = "hit";
  player.attackKey = null;
  player.stateTimer = 0.30;
  player.animTime = 0;
  player.vx = knockDir * 245;
  playSfx("sfxHit", 0.7);
  triggerShake(8, 0.2);
  spawnDustBurst(player.x, player.y - 78, 12, "#ff6875");
  addPopup(player.x, player.y - 150, `-${dmg}`, "#ff6875", 0.85, true);

  if (player.hp <= 0 && selectedMode !== "training") {
    if (selectedMode === "versus") {
      finishVersusRound(false);
      return;
    }
    pauseBgm();
    playSfx("sfxDefeat", 0.75);
    openResultScreen(false, "生命值歸零 · 試煉失敗");
  }
}

// ======================== 投射物與粒子更新 ========================

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.time += dt;
    const oldX = pr.x;
    pr.x += pr.vx * dt;

    let removed = false;
    for (const e of enemies) {
      if (e.dead || pr.hitIds.has(e.id)) continue;
      const distX = Math.abs(pr.x - e.x);
      const distY = Math.abs(pr.y - (e.y - e.def.hurtH * 0.52));
      const hitX = pr.normalArrow ? sweptArrowHit(oldX,pr.x,e.x,pr.radius+e.def.hurtW*.35) : distX < pr.radius + e.def.hurtW * 0.35;
      if (hitX && distY < pr.radius + e.def.hurtH * 0.45) {
        pr.hitIds.add(e.id);
        const heavy = !pr.normalArrow || pr.heavy;
        if (pr.normalArrow) player.ep = Math.min(player.maxEp,player.ep+pr.ep);
        damageEnemy(e, pr.dmg, pr.dir * (pr.isUlt ? 420 : 320), heavy, {
          guardBreak: heavy,
          wallBounce: pr.isUlt,
          knockVy: pr.isUlt ? -260 : 0,
          staggerAdd: pr.isUlt ? 55 : 30
        });
        if (pr.arrow) vfxList.push({ type: "arrowImpact", x: pr.x, y: pr.y, dir: pr.dir, time: 0, dur: .4, scale: 1 });
        if (pr.rift) vfxList.push({ type: "riftImpact", x: pr.x, y: pr.y, dir: pr.dir, time: 0, dur: .4, scale: 1 });
        if (pr.starFlame) vfxList.push({type:"starImpact",persona:pr.persona,x:pr.x,y:pr.y,dir:pr.dir,time:0,dur:.4,scale:1});
        if (!pr.pierce) {
          if (!pr.arrow && !pr.rift && !pr.starFlame) vfxList.push({ type: "redExplosion", x: pr.x, y: pr.y, dir: pr.dir, time: 0, dur: 0.40, scale: 0.96 });
          projectiles.splice(i, 1);
          removed = true;
          break;
        }
      }
    }

    if (!removed && (pr.time >= pr.life || pr.x < -120 || pr.x > GAME_CONFIG.STAGE_WIDTH + 120)) {
      projectiles.splice(i, 1);
    }
  }
}

function updateVfx(dt) {
  for (let i = vfxList.length - 1; i >= 0; i--) {
    vfxList[i].time += dt;
    if (vfxList[i].time >= vfxList[i].dur) vfxList.splice(i, 1);
  }
}

function updateAfterimages(dt) {
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].alpha -= dt * 2.4;
    if (afterimages[i].alpha <= 0) afterimages.splice(i, 1);
  }
}

function updateSlashArcs(dt) {
  for (let i = slashArcs.length - 1; i >= 0; i--) {
    slashArcs[i].time += dt;
    if (slashArcs[i].time >= slashArcs[i].dur) slashArcs.splice(i, 1);
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function updatePopups(dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.life -= dt;
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.24, dt);
    if (pop.life <= 0) popups.splice(i, 1);
  }
}

function spawnDustBurst(x, y, count, color) {
  if (isMobileRender()) count = Math.ceil(count * 0.4);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 165;
    particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      size: 4 + Math.random() * 5,
      color,
      life: 0.24 + Math.random() * 0.28,
      maxLife: 0.52
    });
  }
}

// ======================== 雙魂問答系統（結合 questions.js） ========================

function openQuizModal(reason) {
  if (!quizSession || !quizSession.hasNext()) {
    if (reason === "wave_clear") advanceWaveOrVictory();
    return;
  }
  keys.clear();
  gameState = "quiz";
  quizReason = reason;
  quizLocked = false;
  quizPendingJudgment = null;
  quizAnsweredCount++;

  const q = quizSession.drawNext();
  currentQuiz = q;

  const overlay = document.getElementById("quiz-overlay");
  const panel = document.getElementById("quiz-panel");
  const cat = document.getElementById("quiz-category");
  const diffBadge = document.getElementById("quiz-diff");
  const prog = document.getElementById("quiz-progress");
  const streakText = document.getElementById("quiz-streak-text");
  const qEl = document.getElementById("quiz-question");
  const optsEl = document.getElementById("quiz-options");
  const fbEl = document.getElementById("quiz-feedback");
  const contBtn = document.getElementById("quiz-continue-btn");

  const personaCls = q.persona === "red" ? "persona-red" : "persona-blue";
  if (panel) panel.className = `pixel-panel quiz-panel ${personaCls}`;
  if (cat) cat.textContent = q.category;

  if (diffBadge) {
    const dLabel = (window.DIFF_LABELS && window.DIFF_LABELS[q.difficulty]) || q.difficulty;
    diffBadge.textContent = dLabel;
    diffBadge.className = `quiz-diff-badge diff-${q.difficulty.toLowerCase()}`;
  }
  if (prog) prog.textContent = `第 ${quizAnsweredCount} / ${quizSession.maxQuestions} 題`;
  if (streakText) streakText.textContent = `連對：${quizSession.getStreak()} · 戰鬥倍率：${getComboMult().toFixed(2)}×`;
  if (qEl) qEl.textContent = q.question;
  if (fbEl) {
    fbEl.style.color = "#dce8ff";
    fbEl.textContent = reason === "wave_clear"
      ? "答對即可整合靈魂力量並獲得回復與高分獎勵！"
      : "答對觸發「靈魂審判斬」重創敵人，並回復 HP / EP！";
  }
  if (contBtn) contBtn.classList.add("hidden");

  if (optsEl) {
    optsEl.innerHTML = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.textContent = `${String.fromCharCode(65 + idx)}.  ${optText}`;
      btn.addEventListener("click", () => handleQuizAnswer(q, idx, btn));
      optsEl.appendChild(btn);
    });
  }

  if (overlay) overlay.classList.remove("hidden");
  updateUtilityBar(false);
}

function handleQuizAnswer(q, selectedIdx, clickedBtn) {
  if (quizLocked) return;
  quizLocked = true;

  const entry = quizSession.recordAnswer(q, selectedIdx);
  const optsEl = document.getElementById("quiz-options");
  const fbEl = document.getElementById("quiz-feedback");
  const streakText = document.getElementById("quiz-streak-text");
  const contBtn = document.getElementById("quiz-continue-btn");

  const buttons = optsEl ? optsEl.querySelectorAll("button") : [];
  buttons.forEach((b, bi) => {
    b.disabled = true;
    if (bi === q.answer) b.classList.add("correct");
  });

  if (entry.isCorrect) {
    const mult = getComboMult();
    const baseScore = GAME_CONFIG.QUIZ.scoreByDiff[q.difficulty] || 200;
    const gainScore = Math.round(baseScore * mult);
    const bonusDmg = Math.round((GAME_CONFIG.QUIZ.bonusDmgByDiff[q.difficulty] || 30) * mult);
    score += gainScore;
    player.hp = Math.min(player.maxHp, player.hp + GAME_CONFIG.QUIZ.rewardHp);
    player.ep = Math.min(player.maxEp, player.ep + GAME_CONFIG.QUIZ.rewardEp);
    lifetimeStats.bestStreak = Math.max(lifetimeStats.bestStreak, quizSession.getMaxStreak());
    saveStorage();

    if (quizReason !== "wave_clear") {
      quizPendingJudgment = { dmg: bonusDmg, diff: q.difficulty };
    }

    playSfx("sfxQuizCorrect", 0.78);
    if (fbEl) {
      fbEl.style.color = "#8bf7bc";
      fbEl.textContent =
        quizReason === "wave_clear"
          ? `✓ 答對了！HP+${GAME_CONFIG.QUIZ.rewardHp}、EP+${GAME_CONFIG.QUIZ.rewardEp}、分數+${gainScore}。解析：${q.explain}`
          : `✓ 答對了！靈魂審判斬就緒（${bonusDmg} 傷害）、HP+${GAME_CONFIG.QUIZ.rewardHp}、EP+${GAME_CONFIG.QUIZ.rewardEp}。解析：${q.explain}`;
    }
  } else {
    if (clickedBtn) clickedBtn.classList.add("wrong");
    if (selectedMode !== "training") player.hp = Math.max(1, player.hp - 6);
    playSfx("sfxQuizWrong", 0.72);
    if (fbEl) {
      fbEl.style.color = "#ffadb6";
      fbEl.textContent = `✕ 答錯囉！正確答案是 ${String.fromCharCode(65 + q.answer)}。解析：${q.explain}`;
    }
  }

  if (streakText) streakText.textContent = `連對：${quizSession.getStreak()} · 戰鬥倍率：${getComboMult().toFixed(2)}×`;
  if (contBtn) contBtn.classList.remove("hidden");
}

function continueAfterQuiz() {
  if (!quizLocked || gameState !== "quiz") return;
  document.getElementById("quiz-overlay").classList.add("hidden");
  keys.clear();

  const reason = quizReason;
  quizReason = null;

  if (reason === "wave_clear") {
    advanceWaveOrVictory();
    return;
  }

  updateUtilityBar(true);
  gameState = "playing";

  if (quizPendingJudgment) {
    const j = quizPendingJudgment;
    quizPendingJudgment = null;
    const e = getActiveEnemy();
    if (e && !e.dead) {
      vfxList.push({ type: "transform", x: e.x, y: e.y + 8, dir: 1, time: 0, dur: 0.52, scale: 1.32 });
      damageEnemy(e, j.dmg, (e.x >= player.x ? 1 : -1) * 340, true, {
        knockVy: -220,
        guardBreak: true,
        color: "#ffd166",
        staggerAdd: 45
      });
      showBanner(`靈魂審判斬！-${j.dmg}`, "#ffd166", 1.5);
      playSfx("sfxSkillBlue", 0.8);
      triggerShake(10, 0.28);
    }
  }
}

function finishVersusRound(won) {
  if (won === true) versusWins++;
  if (won === false) rivalWins++;
  if (versusWins >= 2 || rivalWins >= 2) {
    pauseBgm();
    playSfx(versusWins >= 2 ? "sfxVictory" : "sfxDefeat", 0.8);
    if (versusWins >= 2) lifetimeStats.wins++;
    openResultScreen(versusWins >= 2, `格鬥單挑 · ${versusWins} : ${rivalWins}`);
    return;
  }
  if (won !== null) versusRound++;
  player.hp = player.maxHp;
  player.displayHp = player.maxHp;
  player.ep = player.maxEp * 0.6;
  player.invuln = 0;
  player.persona = "blue";
  spawnWave(0);
  startReadyIntro(0);
}

function advanceWaveOrVictory() {
  if (selectedMode === "versus") {
    finishVersusRound(true);
    return;
  }
  waveIndex++;
  if (waveIndex >= getWaveIds().length) {
    pauseBgm();
    playSfx("sfxVictory", 0.8);
    lifetimeStats.wins++;
    saveStorage();
    openResultScreen(true, perfectClear ? "無傷制霸 · 雙魂完全同步！" : "試煉突破 · 理性與感性歸一");
  } else {
    if (selectedMode === "circuit") {
      player.hp = Math.min(player.maxHp, player.hp + 35);
      player.ep = Math.min(player.maxEp, player.ep + 25);
    }
    spawnWave(waveIndex);
    startReadyIntro(waveIndex);
  }
}

// ======================== 結算與題目分析畫面 ========================

function openResultScreen(won, subtitleText) {
  gameState = won ? "victory" : "defeat";
  keys.clear();
  hideAllOverlays();
  updateUtilityBar(false);

  if (score > lifetimeStats.bestScore) lifetimeStats.bestScore = score;
  if (quizSession) lifetimeStats.bestStreak = Math.max(lifetimeStats.bestStreak, quizSession.getMaxStreak());
  saveStorage();

  const titleEl = document.getElementById("result-title");
  const subEl = document.getElementById("result-subtitle");
  const battleEl = document.getElementById("result-battle-stats");
  const quizEl = document.getElementById("result-quiz-stats");
  const barsEl = document.getElementById("result-subject-bars");
  const listEl = document.getElementById("result-question-list");

  if (titleEl) {
    titleEl.textContent = won ? "VICTORY 勝利！" : "DEFEAT 戰敗";
    titleEl.className = "result-title " + (won ? "win" : "lose");
  }
  if (subEl) subEl.textContent = subtitleText || (won ? "試煉通過" : "整裝再戰！");

  const mins = Math.floor(battleElapsed / 60);
  const secs = Math.floor(battleElapsed % 60);
  const timeStr = `${mins}:${String(secs).padStart(2, "0")}`;

  if (battleEl) {
    battleEl.innerHTML =
      `<div>最終分數：<strong>${score}</strong></div>` +
      `<div>歷史最高：<strong>${lifetimeStats.bestScore}</strong></div>` +
      `<div>最高連段：<strong>${maxCombo} HIT</strong></div>` +
      `<div>戰鬥耗時：<strong>${timeStr}</strong></div>` +
      `<div>完美彈反：<strong>${parryCount} 次</strong></div>` +
      `<div>剩餘生命：<strong>${Math.ceil(player.hp)} / ${player.maxHp}</strong></div>`;
  }

  const summary = quizSession
    ? quizSession.getSummary()
    : { total: 0, correct: 0, wrong: 0, accuracy: 0, maxStreak: 0, bySubject: [], history: [] };

  if (quizEl && isFightingMode()) {
    quizEl.innerHTML = selectedMode === "versus"
      ? `<div>回合比分：<strong>${versusWins} : ${rivalWins}</strong></div>`
      : `<div>巡迴進度：<strong>${Math.min(waveIndex + (won ? 0 : 1), RIVAL_IDS.length)} / ${RIVAL_IDS.length}</strong></div>`;
  } else if (quizEl) {
    quizEl.innerHTML =
      `<div>作答總數：<strong>${summary.total} 題</strong></div>` +
      `<div>答對題數：<strong>${summary.correct} 題</strong></div>` +
      `<div>答錯題數：<strong>${summary.wrong} 題</strong></div>` +
      `<div>正確率：<strong>${summary.accuracy}%</strong></div>` +
      `<div>最高連對：<strong>${summary.maxStreak} 題</strong></div>` +
      `<div>難度模式：<strong>${getModeConfig().name}</strong></div>`;
  }

  if (barsEl) {
    barsEl.innerHTML = summary.bySubject.map(st => {
      const pct = st.accuracy === null ? 0 : st.accuracy;
      const label = st.total > 0 ? `${st.correct}/${st.total} (${pct}%)` : "未作答";
      return `
        <div class="subj-bar-card">
          <div class="subj-bar-head"><span>${escapeHtml(st.subject)}</span><span>${st.accuracy === null ? "-" : pct + "%"}</span></div>
          <div class="subj-bar-track"><div class="subj-bar-fill" style="width:${pct}%;"></div></div>
          <div class="subj-bar-sub">${label}</div>
        </div>
      `;
    }).join("");
  }

  if (listEl) {
    if (summary.history.length === 0) {
      listEl.innerHTML = isFightingMode() ? `<div class="review-empty">本場為純格鬥對戰。</div>`
        : `<div class="review-empty">本場尚未觸發問答（戰鬥中按 <kbd>E</kbd> 可隨時挑戰 50 題國高中隨機題庫）。</div>`;
    } else {
      listEl.innerHTML = summary.history.map((h, i) => {
        const diffLbl = (window.DIFF_LABELS && window.DIFF_LABELS[h.difficulty]) || h.difficulty;
        const userAns = h.selectedIndex < 0 ? "未作答" : `${String.fromCharCode(65 + h.selectedIndex)}. ${h.options[h.selectedIndex]}`;
        const corAns = `${String.fromCharCode(65 + h.correctIndex)}. ${h.options[h.correctIndex]}`;
        return `
          <div class="review-item ${h.isCorrect ? "ok" : "bad"}">
            <div class="review-head">
              <span class="review-mark ${h.isCorrect ? "ok" : "bad"}">${h.isCorrect ? "✓ 答對" : "✕ 答錯"}</span>
              <span class="review-meta">#${i + 1} · ${escapeHtml(h.category)} · ${escapeHtml(diffLbl)}</span>
            </div>
            <div class="review-q">${escapeHtml(h.question)}</div>
            <div class="review-ans">你的答案：${escapeHtml(userAns)}${h.isCorrect ? "" : ` ／ 正確答案：<strong>${escapeHtml(corAns)}</strong>`}</div>
            <div class="review-exp">解析：${escapeHtml(h.explain)}</div>
          </div>
        `;
      }).join("");
    }
  }

  document.getElementById("result-overlay").classList.remove("hidden");
}

// ======================== 預覽小畫布繪製 ========================

function drawPortraitCrop(ctx, key, dx, dy, dw, dh) {
  const spec = GAME_CONFIG.PORTRAITS[key];
  if (!spec) return;
  const imageKey = key === "blue" || key === "red" ? fighterSheetKey(key, 1) : spec.key;
  if (!IMG[imageKey]) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(IMG[imageKey], spec.sx, spec.sy, spec.sw, spec.sh, dx, dy, dw, dh);
}

function drawReadyPortraits(playerPersona, enemyTypeId) {
  const pCnv = document.getElementById("ready-player-canvas");
  if (pCnv) {
    const pCtx = pCnv.getContext("2d");
    pCtx.clearRect(0, 0, pCnv.width, pCnv.height);
    pCtx.imageSmoothingEnabled = false;
    const grd = pCtx.createRadialGradient(64, 64, 12, 64, 64, 68);
    grd.addColorStop(0, playerPersona === "blue" ? "rgba(67,215,255,0.35)" : "rgba(255,92,108,0.35)");
    grd.addColorStop(1, "rgba(8,12,26,0)");
    pCtx.fillStyle = grd;
    pCtx.fillRect(0, 0, 128, 128);
    drawPortraitCrop(pCtx, playerPersona, 8, 8, 112, 112);
  }
  const eCnv = document.getElementById("ready-enemy-canvas");
  if (eCnv) {
    const eCtx = eCnv.getContext("2d");
    eCtx.clearRect(0, 0, eCnv.width, eCnv.height);
    eCtx.imageSmoothingEnabled = false;
    const grd = eCtx.createRadialGradient(64, 64, 12, 64, 64, 68);
    grd.addColorStop(0, enemyTypeId === "logic_beast" ? "rgba(107,229,255,0.32)" : "rgba(182,110,255,0.38)");
    grd.addColorStop(1, "rgba(8,12,26,0)");
    eCtx.fillStyle = grd;
    eCtx.fillRect(0, 0, 128, 128);
    drawPortraitCrop(eCtx, enemyTypeId, 8, 8, 112, 112);
  }
}

function drawCharPreviewCanvas() {
  const cnv = document.getElementById("char-preview-canvas");
  if (!cnv) return;
  const ctx = cnv.getContext("2d");
  const info = CHAR_DOSSIER[activeCharTab] || CHAR_DOSSIER.blue;
  const img = IMG[info.sheetKey];
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  if (!img) return;
  ctx.imageSmoothingEnabled = false;

  const sh = GAME_CONFIG.SHEET;
  const frame = Math.floor(charPreviewTime * info.fps) % 4;

  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(cnv.width / 2, cnv.height - 14, 64, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cnv.width / 2, cnv.height - 10);
  const dw = sh.CELL_W * info.scale;
  const dh = sh.CELL_H * info.scale;
  ctx.drawImage(img, frame * sh.CELL_W, info.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
  ctx.restore();
}

// ======================== 主場景渲染 ========================

function renderScene() {
  const ctx = drawingContext;
  const W = GAME_CONFIG.VIEW_W;
  const H = GAME_CONFIG.VIEW_H;
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.fillStyle = "#0a0d1c";
  ctx.fillRect(0, 0, W, H);

  if (shakeTime > 0 && settings.shakeEnabled) {
    ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
  }

  const maxCam = Math.max(1, GAME_CONFIG.STAGE_WIDTH - W);
  const ratio = camX / maxCam;

  if (IMG.arenaBg) {
    const bgW = 1440;
    const bgH = 810;
    ctx.drawImage(stageLayer("arenaBg", bgW, bgH), -ratio * (bgW - W), -40, bgW, bgH);
  }
  if (IMG.arenaMid) {
    const midW = 1480;
    const midH = Math.round(midW * (IMG.arenaMid.height / IMG.arenaMid.width));
    ctx.drawImage(stageLayer("arenaMid", midW, midH), -ratio * (midW - W), H - midH - 84, midW, midH);
  }
  if (IMG.arenaFg) {
    ctx.drawImage(stageLayer("arenaFg", GAME_CONFIG.STAGE_WIDTH, H), -camX, 0, GAME_CONFIG.STAGE_WIDTH, H);
  }

  ctx.save();
  ctx.translate(-camX, 0);
  for (const d of ambientDust) {
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x, d.y, d.size, d.size);
  }
  ctx.restore();

  if (isLearningMode() && learningMatch && ["playing", "paused", "learning_quiz", "victory", "defeat"].includes(gameState)) {
    ctx.save(); ctx.translate(-camX, 0); drawLearningWorld(ctx); ctx.restore();
    ctx.restore();
    if (["playing", "paused", "learning_quiz"].includes(gameState)) drawLearningHUD(ctx);
    return;
  }

  if (
    gameState === "main_menu" ||
    gameState === "mode_select" ||
    gameState === "story" ||
    gameState === "chars" ||
    gameState === "controls" ||
    gameState === "settings" ||
    gameState === "exit"
  ) {
    drawMenuShowcase(ctx);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(-camX, 0);

  drawAfterimages(ctx);
  for (const e of enemies) drawEnemy(ctx, e);
  if (player) drawPlayer(ctx);
  drawSlashArcs(ctx);
  drawProjectiles(ctx);
  drawVfx(ctx);
  drawParticles(ctx);
  if (settings.showHitbox) drawDebugHitboxes(ctx);
  drawPopups(ctx);

  ctx.restore();

  if (ultFlashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, ultFlashTimer * 0.9)})`;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();

  if (["playing", "paused", "quiz"].includes(gameState)) drawHUD(ctx);
  if (bannerTimer > 0 && bannerText) drawBanner(ctx);
}

function drawMenuShowcase(ctx) {
  const blueImg = IMG[fighterSheetKey("blue", 1)];
  const redImg = IMG[fighterSheetKey("red", 1)];
  if (!blueImg || !redImg) return;
  const sh = GAME_CONFIG.SHEET;
  const frame = Math.floor(showcaseTime * 6) % 4;
  const footY = GAME_CONFIG.FLOOR_Y + 8;

  const drawHero = (img, cx, facing, scale, auraColor, persona) => {
    const visual = fighterVisualMetrics(selectedFighter, persona);
    scale *= visual.scale / GAME_CONFIG.PLAYER.drawScale;
    const dw = sh.CELL_W * scale;
    const dh = sh.CELL_H * scale;
    const footPad = visual.footPad * scale / visual.scale;

    ctx.save();
    const pulse = 0.86 + Math.sin(showcaseTime * 3.2) * 0.14;
    const grd = ctx.createRadialGradient(cx, footY - 10, 8, cx, footY - 10, 88 * pulse);
    grd.addColorStop(0, auraColor);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(cx, footY - 6, 92 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.52)";
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, 54 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, footY + footPad);
    ctx.scale(facing, 1);
    ctx.drawImage(img, frame * sh.CELL_W, 0, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
    ctx.restore();
  };

  if (previewMode === "blue") drawHero(blueImg, 930, 1, 1.38, fighterPersona("blue").color, "blue");
  else if (previewMode === "red") drawHero(redImg, 930, -1, 1.38, fighterPersona("red").color, "red");
  else {
    drawHero(blueImg, 825, 1, 1.24, fighterPersona("blue").color, "blue");
    drawHero(redImg, 1020, -1, 1.24, fighterPersona("red").color, "red");
  }
}

function drawAfterimages(ctx) {
  const sh = GAME_CONFIG.SHEET;
  for (const af of afterimages) {
    const img = IMG[af.sheetKey];
    if (!img) continue;
    const dw = sh.CELL_W * af.scale;
    const dh = sh.CELL_H * af.scale;
    const footPad = af.footPad ?? sh.BOTTOM_PAD * af.scale;
    ctx.save();
    ctx.globalAlpha = Math.max(0, af.alpha);
    ctx.translate(af.x, af.y + footPad);
    ctx.scale(af.facing, 1);
    ctx.drawImage(img, af.frame * sh.CELL_W, af.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
    ctx.restore();
  }
}

function drawPlayer(ctx) {
  const anim = GAME_CONFIG.PLAYER_ANIMS[player.state] || GAME_CONFIG.PLAYER_ANIMS.idle;
  const sheetKey = fighterSheetKey(player.persona, anim.sheet);
  const img = IMG[sheetKey];
  if (!img) return;

  let frame = Math.floor(player.animTime * anim.fps);
  frame = anim.loop ? frame % anim.frames : Math.min(anim.frames - 1, frame);

  const sh = GAME_CONFIG.SHEET;
  const visual = fighterVisualMetrics(selectedFighter, player.persona);
  const dw = sh.CELL_W * visual.scale;
  const dh = sh.CELL_H * visual.scale;
  const footPad = visual.footPad;

  const airH = Math.max(0, GAME_CONFIG.FLOOR_Y - player.y);
  const shScale = Math.max(0.45, 1 - airH / 280);
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
  ctx.beginPath();
  ctx.ellipse(player.x, GAME_CONFIG.FLOOR_Y + 4, 46 * shScale, 11 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  if (player.invuln > 0 && player.state !== "transform" && Math.floor(player.invuln * 18) % 2 === 0) {
    ctx.globalAlpha = 0.62;
  }
  ctx.translate(player.x, player.y + footPad);
  ctx.scale(player.facing, 1);
  ctx.drawImage(img, frame * sh.CELL_W, anim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
  if (player.flashTimer > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.36;
    ctx.drawImage(img, frame * sh.CELL_W, anim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
  }
  ctx.restore();

  if (player.state === "block" && player.blockTime <= GAME_CONFIG.PLAYER.parryWindow) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 224, 102, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x + player.facing * 26, player.y - 82, 46, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx, e) {
  const img = IMG[e.def.key];
  if (!img) return;
  const anim = enemyAnimationFor(e.typeId,e.state,e.special,img);
  const frame = enemyAnimationFrame(anim,e.animTime,e.state === "windup");

  const sh = GAME_CONFIG.SHEET;
  const visual = bossVisualMetrics(e.typeId, e.def);
  const dw = sh.CELL_W * visual.scale;
  const dh = sh.CELL_H * visual.scale;
  const footPad = visual.footPad;

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
  ctx.beginPath();
  ctx.ellipse(e.x, GAME_CONFIG.FLOOR_Y + 4, 60 * visual.scale * 0.9, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (e.def.style && e.state === "attack" && !isNewBoss(e.typeId)) {
    const t = Math.min(1, e.animTime / 0.46);
    ctx.save();
    ctx.translate(e.x + e.facing * 48, e.y - 82);
    ctx.scale(e.facing, 1);
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = e.special ? "#ffd166" : "#ff7185";
    ctx.lineWidth = e.special ? 9 : 5;
    ctx.beginPath();
    ctx.arc(0, 0, e.special ? 100 : 70, -1.2, 1.1);
    ctx.stroke();
    ctx.restore();
  }

  if (e.enraged && !e.dead) {
    ctx.save();
    const r = 68 + Math.sin(showcaseTime * 10) * 8;
    const grd = ctx.createRadialGradient(e.x, e.y - 78, 12, e.x, e.y - 78, r);
    grd.addColorStop(0, "rgba(197, 134, 255, 0.34)");
    grd.addColorStop(1, "rgba(197, 134, 255, 0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(e.x, e.y - 78, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (e.state === "windup" && !e.dead) {
    ctx.save();
    const prog = Math.max(0.2, e.windupTimer / e.def.windupDur);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(e.x + e.facing * 26, e.y - e.def.hurtH * 0.58, 22 + prog * 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ff5c6c";
    ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("!", e.x + e.facing * 26, e.y - e.def.hurtH - 12);
    ctx.restore();
  }

  if (e.state === "stagger" && !e.dead) {
    ctx.save();
    ctx.fillStyle = "#76f7ff";
    ctx.font = '900 16px ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.fillText("★ STAGGERED ★", e.x, e.y - e.def.hurtH - 16);
    ctx.restore();
  }

  // Keep spell effects behind the boss so the body remains visible.
  if (isNewBoss(e.typeId) && e.state === "attack") {
    drawBossVfx(ctx,e.typeId,e.x+e.facing*70,e.y-80,e.facing,e.animTime/(e.special ? .46 : 4/9),e.special);
  }
  ctx.save();
  ctx.translate(e.x, e.y + footPad);
  ctx.scale(enemyFacesRight(e.typeId) ? e.facing : -e.facing, 1);
  ctx.drawImage(img, frame * sh.CELL_W, anim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
  if (e.flashTimer > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.42;
    ctx.drawImage(img, frame * sh.CELL_W, anim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
  }
  ctx.restore();
}

function drawSlashArcs(ctx) {
  for (const s of slashArcs) {
    const t = s.time / s.dur;
    if (s.starFlame && drawStarFlameFx(ctx,s.persona,s.x,s.y,s.dir,s.time,"attack")) continue;
    if (s.sakuraRift) {
      drawFighterAttackVfx(ctx,s.x,s.y,s.dir,t,s.heavy,s.persona);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.translate(s.x, s.y);
    ctx.scale(s.dir, 1);
    ctx.strokeStyle = s.heavy ? "#ffd166" : s.color;
    ctx.lineWidth = (s.heavy ? 10 : 6) * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * (0.85 + t * 0.28), -Math.PI * 0.42, Math.PI * 0.38);
    ctx.stroke();
    ctx.restore();
  }
}

function drawProjectiles(ctx) {
  for (const pr of projectiles) {
    if (pr.starFlame && drawStarFlameFx(ctx,pr.persona,pr.x,pr.y,pr.dir,pr.time,"shot",pr.isUlt)) continue;
    if (pr.arrow && drawArrowProjectile(ctx,pr.x,pr.y,pr.dir,pr.time,pr.isUlt || pr.heavy)) continue;
    if (pr.rift && drawRiftProjectile(ctx,pr.x,pr.y,pr.dir,pr.time,pr.isUlt)) continue;
    const isBlue = pr.persona === "blue";
    const img = isBlue ? IMG.blueSkillVfx : IMG.redSkillVfx;
    if (!img) continue;
    const spec = isBlue ? GAME_CONFIG.VFX.blueSkill : GAME_CONFIG.VFX.redSkill;
    const frame = Math.min(spec.frames - 1, Math.floor(pr.time / 0.12) % spec.frames);
    const scale = pr.isUlt ? 1.25 : 0.74;
    const dw = spec.w * scale;
    const dh = spec.h * scale;
    ctx.save();
    const hue = fighterEffectHue(pr.persona);
    if (hue && !isMobileRender()) ctx.filter = `hue-rotate(${hue}deg)`;
    ctx.translate(pr.x, pr.y);
    ctx.scale(pr.dir, 1);
    ctx.drawImage(img, frame * spec.w, 0, spec.w, spec.h, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }
}

function drawVfx(ctx) {
  for (const fx of vfxList) {
    if (fx.type === "starMuzzle" || fx.type === "starImpact") {
      drawStarFlameFx(ctx,fx.persona,fx.x,fx.y,fx.dir,fx.time,"burst",fx.type === "starImpact");
      continue;
    }
    if (fx.type === "riftMuzzle" || fx.type === "riftImpact") {
      drawRiftBurst(ctx,fx.x,fx.y,fx.dir,fx.time,fx.dur,fx.type === "riftMuzzle");
      continue;
    }
    if (fx.type === "arrowMuzzle" || fx.type === "arrowImpact") {
      drawArrowBurst(ctx,fx.x,fx.y,fx.dir,fx.time,fx.dur,fx.type === "arrowMuzzle");
      continue;
    }
    const isTrans = fx.type === "transform";
    const img = isTrans ? IMG.transformVfx : IMG.redSkillVfx;
    if (!img) continue;
    const spec = isTrans ? GAME_CONFIG.VFX.transform : GAME_CONFIG.VFX.redSkill;
    const frame = Math.min(spec.frames - 1, Math.floor((fx.time / fx.dur) * spec.frames));
    const dw = spec.w * fx.scale;
    const dh = spec.h * fx.scale;
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.scale(fx.dir, 1);
    const drawY = isTrans ? -dh + 18 : -dh / 2;
    ctx.drawImage(img, frame * spec.w, 0, spec.w, spec.h, -dw / 2, drawY, dw, dh);
    ctx.restore();
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

function drawDebugHitboxes(ctx) {
  ctx.save();
  ctx.lineWidth = 2;

  if (player) {
    const pc = GAME_CONFIG.PLAYER;
    ctx.strokeStyle = "#4dff88";
    ctx.strokeRect(player.x - pc.hurtW * 0.5, player.y - pc.hurtH, pc.hurtW, pc.hurtH);
    ctx.strokeStyle = "#4db8ff";
    ctx.strokeRect(player.x - GAME_CONFIG.PUSHBOX_GAP * 0.5, player.y - 40, GAME_CONFIG.PUSHBOX_GAP, 40);
    if (player.attackKey) {
      const atk = pc.attacks[player.attackKey];
      if (atk && player.attackTime >= atk.activeStart && player.attackTime <= atk.activeEnd) {
        const hb = getPlayerAttackBox(atk);
        ctx.strokeStyle = "#ff4455";
        ctx.fillStyle = "rgba(255,68,85,0.2)";
        ctx.fillRect(hb.x0, hb.y0, hb.x1 - hb.x0, hb.y1 - hb.y0);
        ctx.strokeRect(hb.x0, hb.y0, hb.x1 - hb.x0, hb.y1 - hb.y0);
      }
    }
  }

  for (const e of enemies) {
    if (e.dead) continue;
    ctx.strokeStyle = "#4dff88";
    ctx.strokeRect(e.x - e.def.hurtW * 0.5, e.y - e.def.hurtH, e.def.hurtW, e.def.hurtH);
    if (e.state === "attack" && !e.atkHitDone) {
      ctx.strokeStyle = "#ff4455";
      ctx.strokeRect(e.x - e.def.atkRange, e.y - e.def.hurtH * 0.9, e.def.atkRange * 2, e.def.hurtH * 0.9);
    }
  }
  ctx.restore();
}

function drawPopups(ctx) {
  ctx.save();
  ctx.textAlign = "center";
  for (const pop of popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = `900 ${pop.big ? 26 : 18}px "Microsoft JhengHei", system-ui, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.88)";
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

// ======================== HUD 繪製 ========================

function drawHudBarImage(ctx, kind, x, y, w, h, value, max, display = value) {
  const hp = kind === "hp";
  const frame = hp ? IMG.hpBarFrame : IMG.epBarFrame;
  const fill = hp ? IMG.hpBarFill : IMG.epBarFill;
  if (!frame || !fill) return;
  const b = GAME_CONFIG.BARS[kind], sx = w / b.w, sy = h / b.h;
  const ratio = Math.max(0, Math.min(1, value / Math.max(1,max)));
  const chip = Math.max(ratio, Math.min(1, display / Math.max(1,max)));
  ctx.drawImage(frame,x,y,w,h);
  if (hp && chip > ratio + .002) {
    ctx.fillStyle = "rgba(255, 220, 140, 0.85)";
    ctx.fillRect(x + b.slotX*sx,y + b.slotY*sy,b.slotW*chip*sx,b.slotH*sy);
  }
  if (ratio > .001) ctx.drawImage(fill,0,0,fill.width*ratio,fill.height,
    x + b.slotX*sx,y + b.slotY*sy,b.slotW*ratio*sx,b.slotH*sy);
}

function drawHUD(ctx) {
  if (!player) return;

  const W = GAME_CONFIG.VIEW_W;
  const H = GAME_CONFIG.VIEW_H;
  const pDef = fighterPersona(player.persona);

  ctx.save();

  const pBoxX = 16;
  const pBoxY = 14;
  ctx.fillStyle = "rgba(8, 12, 28, 0.86)";
  ctx.strokeStyle = pDef.color;
  ctx.lineWidth = 2;
  roundRectPath(ctx, pBoxX, pBoxY, 68, 68, 8);
  ctx.fill();
  ctx.stroke();
  drawPortraitCrop(ctx, player.persona, pBoxX + 4, pBoxY + 4, 60, 60);

  const barX = 92;
  const barW = 304;
  const barH = Math.round(barW * (80 / 463));

  ctx.fillStyle = "rgba(8, 12, 28, 0.78)";
  ctx.strokeStyle = pDef.color;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, barX, 12, 126, 22, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pDef.color;
  ctx.font = '800 12px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(pDef.shortName, barX + 10, 27);

  ctx.fillStyle = "#f2f6ff";
  ctx.font = '700 12.5px ui-monospace, monospace';
  ctx.fillText(`HP ${Math.ceil(player.hp)}/${player.maxHp}`, barX + 140, 27);

  drawHudBarImage(ctx,"hp",barX,34,barW,barH,player.hp,player.maxHp,player.displayHp);

  const epY = 76;
  drawHudBarImage(ctx,"ep",barX,epY,barW,barH,player.ep,player.maxEp);
  ctx.fillStyle = "#bfeaff";
  ctx.font = '700 11.5px ui-monospace, monospace';
  ctx.fillText(`EP ${Math.floor(player.ep)}/${player.maxEp}`, barX + 10, epY + barH + 9);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(8, 12, 28, 0.82)";
  ctx.strokeStyle = "rgba(160, 200, 255, 0.5)";
  ctx.lineWidth = 2;
  roundRectPath(ctx, W / 2 - 96, 10, 192, 62, 8);
  ctx.fill();
  ctx.stroke();

  const timerText = selectedMode === "training" ? "∞" : String(Math.ceil(roundTimer)).padStart(2, "0");
  ctx.fillStyle = roundTimer <= 15 && selectedMode !== "training" ? "#ff6b7c" : "#ffd166";
  ctx.font = '900 28px ui-monospace, monospace';
  ctx.fillText(timerText, W / 2, 40);

  ctx.fillStyle = "#8ce9ff";
  ctx.font = '800 11px "Microsoft JhengHei", sans-serif';
  ctx.fillText(selectedMode === "versus" ? `ROUND ${versusRound} · ${versusWins} : ${rivalWins}`
    : `WAVE ${Math.min(waveIndex + 1, getWaveIds().length)}/${getWaveIds().length} · ${getModeConfig().badge}`, W / 2, 55);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 11.5px ui-monospace, monospace';
  ctx.fillText(`SCORE ${score}`, W / 2, 68);

  const ae = getActiveEnemy();
  if (ae && !ae.dead) {
    const eBoxX = W - 84;
    const hudTop = isMobileRender() ? 80 : 62;
    const eBoxY = hudTop;
    ctx.fillStyle = "rgba(18, 12, 30, 0.88)";
    ctx.strokeStyle = ae.enraged ? "#d27cff" : "#ff5c6c";
    ctx.lineWidth = 2;
    roundRectPath(ctx, eBoxX, eBoxY, 68, 68, 8);
    ctx.fill();
    ctx.stroke();
    drawPortraitCrop(ctx, ae.typeId, eBoxX + 4, eBoxY + 4, 60, 60);

    const eBarW = 290;
    const eBarH = 50;
    const ex = eBoxX - eBarW - 10;
    const ey = hudTop + 12;

    ctx.textAlign = "right";
    ctx.fillStyle = ae.enraged ? "#e6b8ff" : "#f5efff";
    ctx.font = '800 14px "Microsoft JhengHei", sans-serif';
    const tag = ae.enraged ? " [狂化]" : (ae.armorLeft > 0 ? " [霸體]" : "");
    ctx.fillText(`${ae.def.name}${tag}`, ex + eBarW, ey - 4);
    drawHudBarImage(ctx,"hp",ex,ey,eBarW,eBarH,ae.hp,ae.maxHp,ae.displayHp);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText(`${Math.ceil(ae.hp)} / ${ae.maxHp}`, ex + eBarW * 252 / 463, ey + 32);

    const sy = ey + eBarH + 5;
    ctx.fillStyle = "rgba(12, 16, 30, 0.86)";
    ctx.fillRect(ex + 90, sy, eBarW - 90, 7);
    ctx.fillStyle = ae.state === "stagger" ? "#69f0a4" : "#76f7ff";
    const stagRatio = ae.state === "stagger" ? 1 : Math.min(1, ae.stagger / ae.maxStagger);
    ctx.fillRect(ex + 90, sy, (eBarW - 90) * stagRatio, 7);
    ctx.strokeStyle = "rgba(130, 225, 255, 0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(ex + 90, sy, eBarW - 90, 7);

    ctx.textAlign = "left";
    ctx.fillStyle = "#a8eaff";
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText("STAGGER", ex + 36, sy + 7);
  }

  if (player.comboHits >= 2) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd166";
    ctx.font = 'italic 900 44px ui-monospace, monospace';
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = 6;
    ctx.strokeText(`${player.comboHits} HIT`, 26, 200);
    ctx.fillText(`${player.comboHits} HIT`, 26, 200);

    ctx.fillStyle = "#ffffff";
    ctx.font = '800 14px ui-monospace, monospace';
    ctx.fillText(`DMG ${player.comboDamage}`, 30, 220);
  }

  if (selectedMode === "training") {
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(10, 16, 36, 0.78)";
    roundRectPath(ctx, 18, 128, 222, 26, 5);
    ctx.fill();
    ctx.fillStyle = trainingAiActive ? "#ff8c9a" : "#69f0a4";
    ctx.font = '800 11.5px "Microsoft JhengHei", sans-serif';
    ctx.fillText(`沙盒練習 · 按 T 切換AI（${trainingAiActive ? "進攻" : "木樁"}）`, 26, 145);
  }

  drawSkillBar(ctx, player);

  ctx.restore();
}

function drawBanner(ctx) {
  const W = GAME_CONFIG.VIEW_W;
  const a = Math.min(1, bannerTimer / 0.3);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(8, 12, 26, 0.8)";
  roundRectPath(ctx, W / 2 - 230, 114, 460, 48, 8);
  ctx.fill();
  ctx.strokeStyle = bannerColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = bannerColor;
  ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(bannerText, W / 2, 146);
  ctx.restore();
}

function drawSkillBar(ctx, actor, learning = false) {
  if (!actor) return;
  const W = GAME_CONFIG.VIEW_W, H = GAME_CONFIG.VIEW_H;
  ctx.save();
  if (isMobileRender()) {
    ctx.translate(W / 2, H - 8);
    ctx.scale(.74, .74);
    ctx.translate(-W / 2, -H + 8);
  }
  const fighter = learning ? actor.fighter : selectedFighter;
  const skills = [
    { img: fighterIcon("light",fighter,actor.persona), key: "J", label: isBowNormal(fighter,actor.persona) ? "輕射" : "輕攻", cd: 0, maxCd: 1 },
    { img: fighterIcon("heavy",fighter,actor.persona), key: "K", label: isBowNormal(fighter,actor.persona) ? "重射" : "重攻", cd: 0, maxCd: 1 },
    { img: fighterIcon("skill",fighter,actor.persona), key: "U", label: "技能", cd: (actor.ep < GAME_CONFIG.PLAYER.skillCost && selectedMode !== "training") ? 1 : 0, maxCd: 1 },
    { img: fighterIcon("block",fighter,actor.persona), key: "L", label: "防禦", cd: 0, maxCd: 1 },
    { img: fighterIcon("transform",fighter,actor.persona), key: "Q", label: "切換", cd: Math.max(0, actor.transformCd), maxCd: GAME_CONFIG.PLAYER.transformCd },
    { img: fighterIcon("dodge",fighter,actor.persona), key: "Shift", label: "閃避", cd: Math.max(0, actor.dodgeCd), maxCd: GAME_CONFIG.PLAYER.dodgeCd }
  ];

  const slotSize = 52;
  const gap = 8;
  const extraW = 132;
  const totalW = skills.length * slotSize + (skills.length - 1) * gap + gap + extraW;
  const startX = (W - totalW) / 2;
  const baseY = H - slotSize - 14;

  skills.forEach((sk, idx) => {
    const sx = startX + idx * (slotSize + gap);
    ctx.fillStyle = "rgba(10, 14, 30, 0.78)";
    ctx.fillRect(sx - 2, baseY - 2, slotSize + 4, slotSize + 4);
    if (sk.img) ctx.drawImage(sk.img, sx, baseY, slotSize, slotSize);

    if (sk.cd > 0) {
      const pct = Math.min(1, sk.cd / sk.maxCd);
      ctx.fillStyle = "rgba(0, 0, 0, 0.64)";
      ctx.fillRect(sx, baseY + slotSize * (1 - pct), slotSize, slotSize * pct);
      if (sk.key === "Q" || sk.key === "Shift") {
        ctx.fillStyle = "#ffffff";
        ctx.font = '800 12px ui-monospace, monospace';
        ctx.textAlign = "center";
        ctx.fillText(sk.cd.toFixed(1), sx + slotSize / 2, baseY + 30);
      }
    }

    ctx.fillStyle = "rgba(12, 16, 34, 0.92)";
    ctx.fillRect(sx, baseY + slotSize - 14, slotSize, 14);
    ctx.fillStyle = "#e6f1ff";
    ctx.font = '700 9.5px ui-monospace, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(`${sk.key} ${sk.label}`, sx + slotSize / 2, baseY + slotSize - 4);
  });

  const extraX = startX + skills.length * (slotSize + gap);
  const drawMiniKey = (y, k, lbl, active, color, subText) => {
    ctx.fillStyle = active ? "rgba(18, 28, 60, 0.88)" : "rgba(10, 12, 24, 0.72)";
    ctx.strokeStyle = active ? color : "rgba(130, 160, 210, 0.28)";
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, extraX, y, extraW, 24, 5);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = active ? color : "#7d8fa8";
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.fillText(`[${k}] ${lbl}`, extraX + 8, y + 16);

    ctx.textAlign = "right";
    ctx.fillStyle = active ? "#ffffff" : "#8896ab";
    ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.fillText(subText, extraX + extraW - 8, y + 16);
  };

  const ultReady = actor.ep >= GAME_CONFIG.PLAYER.ultCost || selectedMode === "training";
  const quizReady = quizCooldown <= 0 || selectedMode === "training";
  drawMiniKey(baseY, "I", "奧義", ultReady, "#ffd166", ultReady ? "READY" : `${GAME_CONFIG.PLAYER.ultCost}EP`);
  if (isFightingMode() && !learning) {
    drawMiniKey(baseY + 28, "VS", "戰績", true, "#6be5ff",
      selectedMode === "versus" ? `${versusWins}:${rivalWins}` : `${waveIndex + 1}/${RIVAL_IDS.length}`);
  } else {
    drawMiniKey(baseY + 28, "E", "問答", quizReady, "#6be5ff", quizReady ? "OPEN" : `${quizCooldown.toFixed(0)}s`);
  }
  ctx.restore();
}
