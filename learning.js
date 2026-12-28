// Local educational combat. All timers advance only while the fight is running.
const LEARNING_MODES = ["learn_solo", "learn_pvp", "learn_coop"];
for (const [id, name] of Object.entries({
  learn_solo: "單人知識格鬥", learn_pvp: "雙人知識對戰", learn_coop: "雙人合作格鬥"
})) {
  GAME_CONFIG.MODES[id] = { id, name, badge: "LEARN", maxQuestions: 0, quizTriggers: [], quizOnWaveClear: false };
}
let learningMatch = null;
let secondFighter = "original";
try {
  const saved = localStorage.getItem("dual_mind_second_fighter");
  if (Object.prototype.hasOwnProperty.call(FIGHTER_ROSTER, saved)) secondFighter = saved;
} catch (_) {}
function isLearningMode() { return LEARNING_MODES.includes(selectedMode); }
function isLearningDuo() { return selectedMode === "learn_pvp" || selectedMode === "learn_coop"; }
function syncLearningPicker() {
  const row = document.getElementById("second-fighter-picker");
  if (row) row.classList.toggle("hidden", !isLearningDuo());
  const guide = document.getElementById("learning-guide");
  if (guide) guide.classList.toggle("hidden", !isLearningMode());
  const p2 = document.getElementById("learning-p2-guide");
  if (p2) p2.classList.toggle("hidden", !isLearningDuo());
  const quizGuide = document.getElementById("learning-p2-quiz-guide");
  if (quizGuide) quizGuide.classList.toggle("hidden", !isLearningDuo());
  const teacher = document.getElementById("teacher-bank");
  if (teacher) teacher.classList.toggle("hidden", !isLearningMode());
}
function bindLearningUI() {
  bindTeacherBank();
  const select = document.getElementById("second-fighter-select");
  if (select) {
    for (const [id, fighter] of Object.entries(FIGHTER_ROSTER)) {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = fighter.name;
      select.appendChild(option);
    }
    select.value = secondFighter;
    select.addEventListener("change", () => {
      if (!Object.prototype.hasOwnProperty.call(FIGHTER_ROSTER, select.value)) return;
      secondFighter = select.value;
      try { localStorage.setItem("dual_mind_second_fighter", secondFighter); } catch (_) {}
    });
  }
  const next = document.getElementById("learning-continue");
  if (next) next.addEventListener("click", continueLearningQuiz);
  bindLearningTouch();
  syncLearningPicker();
}

const LEARNING_KEYS = [
  { KeyA: "left", KeyD: "right", KeyW: "jump", Space: "jump", KeyJ: "light", KeyK: "heavy",
    KeyU: "skill", KeyI: "ult", KeyL: "block", KeyQ: "shift", Tab: "shift", ShiftLeft: "dodge",
    ShiftRight: "dodge", KeyZ: "run", KeyE: "quiz" },
  { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "jump", Numpad1: "light", Numpad2: "heavy",
    Numpad4: "skill", Numpad5: "ult", Numpad0: "block", Numpad3: "shift", Numpad6: "dodge",
    Numpad7: "run", NumpadDecimal: "quiz", KeyO: "light", KeyH: "heavy", KeyY: "skill",
    KeyT: "ult", KeyN: "block", KeyM: "shift", Comma: "dodge", Period: "quiz" }
];
const LEARNING_HELD = new Set(["left", "right", "block", "run"]);
function learningInput(code, down) {
  if (!learningMatch || gameState !== "playing" || !isLearningMode()) return;
  if (selectedMode === "learn_solo" && ["ArrowLeft", "ArrowRight", "ArrowUp"].includes(code)) {
    const action = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "jump" }[code];
    const held = learningMatch.held[0];
    if (down && !held.has(action)) {
      held.add(action);
      if (!LEARNING_HELD.has(action)) learningMatch.pressed[0].push(action);
    } else if (!down) held.delete(action);
    return;
  }
  LEARNING_KEYS.forEach((map, i) => {
    const action = map[code];
    const actor = learningMatch.actors[i];
    if (!action || !actor || actor.cpu) return;
    const held = learningMatch.held[i];
    if (down && !held.has(action)) {
      held.add(action);
      if (!LEARNING_HELD.has(action)) learningMatch.pressed[i].push(action);
    } else if (!down) held.delete(action);
  });
}
function clearLearningInput() {
  if (!learningMatch) return;
  learningMatch.held.forEach(s => s.clear());
  learningMatch.pressed.forEach(a => { a.length = 0; });
}
function learningKeyDown(e) {
  if (e.code === "Escape" || e.code === "KeyP") {
    e.preventDefault();
    if (!e.repeat) { clearLearningInput(); togglePause(); }
    return;
  }
  if (LEARNING_KEYS.some(map => map[e.code])) {
    e.preventDefault();
    if (!e.repeat) learningInput(e.code, true);
  }
}
function learningQuizKey(e) {
  if (e.code === "Enter" && learningMatch?.quiz?.revealed) {
    e.preventDefault();
    if (!e.repeat) continueLearningQuiz();
    return;
  }
  const secondKeys = { Digit7: 0, Digit8: 1, Digit9: 2, Digit0: 3 };
  if (Object.prototype.hasOwnProperty.call(secondKeys, e.code)) {
    e.preventDefault();
    if (!e.repeat) answerLearningQuiz(1, secondKeys[e.code]);
    return;
  }
  const match = /^(Digit|Numpad)([1-4])$/.exec(e.code);
  if (!match) return;
  e.preventDefault();
  if (!e.repeat) answerLearningQuiz(match[1] === "Digit" ? 0 : 1, Number(match[2]) - 1);
}
function bindLearningTouch() {
  const root = document.getElementById("local-touch-controls");
  if (!root) return;
  const pads = [
    [["◀", "KeyA"], ["▶", "KeyD"], ["跳", "KeyW"], ["輕", "KeyJ"], ["重", "KeyK"],
     ["技", "KeyU"], ["奧", "KeyI"], ["防", "KeyL"], ["閃", "ShiftLeft"], ["換", "KeyQ"], ["題", "KeyE"]],
    [["◀", "ArrowLeft"], ["▶", "ArrowRight"], ["跳", "ArrowUp"], ["輕", "Numpad1"], ["重", "Numpad2"],
     ["技", "Numpad4"], ["奧", "Numpad5"], ["防", "Numpad0"], ["閃", "Numpad6"], ["換", "Numpad3"], ["題", "NumpadDecimal"]]
  ];
  pads.forEach((items, i) => {
    const pad = document.createElement("div");
    pad.className = "local-touch-pad";
    const label = document.createElement("span");
    label.textContent = "P" + (i + 1);
    pad.appendChild(label);
    for (const [labelText, code] of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = labelText;
      button.addEventListener("pointerdown", e => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        learningInput(code, true);
      });
      const release = () => learningInput(code, false);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
      pad.appendChild(button);
    }
    root.appendChild(pad);
  });
}
function syncLearningTouch(visible) {
  const el = document.getElementById("local-touch-controls");
  if (!el) return;
  const touch = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  el.classList.toggle("hidden", !(visible && isLearningDuo() && touch));
}

function makeLearner(id, fighter, persona, x, cpu = false) {
  return { id, fighter, persona, cpu, x, y: GAME_CONFIG.FLOOR_Y, vx: 0, vy: 0,
    facing: x < GAME_CONFIG.STAGE_WIDTH / 2 ? 1 : -1, onGround: true,
    hp: 180, maxHp: 180, ep: 60, maxEp: 100, state: "idle", animTime: 0,
    stateTime: 0, attack: null, attackTime: 0, hitIds: new Set(), buffered: null,
    invuln: 0, dodgeCd: 0, transformCd: 0, blockAge: 1, comboStep: 0, comboTime: 0,
    hitChain: 0, chainTime: 0, cast: null, aiCd: 0, aiBlock: 0, flash: 0 };
}
function learningDef(a) {
  const cacheKey = [a.fighter, a.persona, a.cpu, a.style, a.cpu ? settings.difficulty : ""].join("|");
  if (a._learningDefKey === cacheKey) return a._learningDef;
  const base = GAME_CONFIG.PLAYER.personas[a.persona];
  const def = { ...base, ...(FIGHTER_ROSTER[a.fighter][a.persona] || {}) };
  if (isNewBoss(a.originalEnemy)) {
    const eclipse = a.originalEnemy === "eclipse";
    def.color = eclipse ? "#bd79ff" : a.originalEnemy === "kitsune" ? "#d087ff" : "#ff514f";
    def.accent = eclipse ? "#ff83b8" : a.originalEnemy === "kitsune" ? "#f5c2ff" : "#ff9b6a";
    def.skillName = eclipse ? "星蝕劍陣" : a.originalEnemy === "kitsune" ? "狐火幻舞" : "冥鐮地裂";
    def.ultName = eclipse ? "虛空星束" : a.originalEnemy === "kitsune" ? "九尾天焰" : "深淵斷裁";
  }
  if (a.cpu) {
    const diff = getDiffConfig();
    for (const key of ["lightDmg", "heavyDmg", "skillDmg", "ultDmg"]) def[key] *= diff.dmgMult;
    def.moveMult *= diff.spdMult * (a.style === "speed" ? 1.08 : a.style === "guard" ? 0.92 : 1);
  }
  a._learningDefKey = cacheKey;
  a._learningDef = def;
  return def;
}
function startLearningGame() {
  document.body.classList.remove("fighting-mode");
  resetWorldEntities();
  const duo = isLearningDuo();
  const actors = [makeLearner(0, selectedFighter, "blue", duo ? 360 : 430)];
  if (duo) actors.push(makeLearner(1, secondFighter, "red", selectedMode === "learn_pvp" ? 960 : 550));
  if (selectedMode !== "learn_pvp") {
    const cpu = makeLearner(actors.length, "original", "blue", 980, true);
    cpu.originalEnemy = selectedRival;
    cpu.style = GAME_CONFIG.ENEMIES[selectedRival].style || (selectedRival === "logic_beast" ? "speed" : "guard");
    const baseHp = selectedMode === "learn_coop" ? 330 : selectedRival === "logic_beast" ? 190 : 210;
    cpu.hp = cpu.maxHp = Math.round(baseHp * getDiffConfig().hpMult);
    actors.push(cpu);
  }
  learningMatch = { actors, held: [new Set(), new Set()], pressed: [[], []], shots: [], effects: [], arrowFx: [],
    elapsed: 0, nextTimed: GAME_CONFIG.QUIZ_INTERVAL,
    lastQuiz: -20, manual: false, quiz: null, used: new Set(), subjects: [], history: [],
    correct: [0, 0], streak: [0, 0], maxStreak: 0, pendingEnd: null, quizCount: 0, camera: 0 };
  player = actors[0];
  quizSession = null;
  score = 0; waveIndex = 0; battleElapsed = 0; maxCombo = 0; parryCount = 0;
  lifetimeStats.plays++; saveStorage();
  document.body.classList.toggle("local-learning-duo", duo);
  hideAllOverlays();
  updateUtilityBar(true);
  gameState = "playing";
  syncLearningTouch(true);
  startBgm();
  showBanner("知識格鬥 · FIGHT!", "#ffd166", 1.5);
}

function learningTargets(a) {
  const actors = learningMatch.actors;
  if (selectedMode === "learn_coop") return a.cpu ? actors.filter(b => !b.cpu && b.hp > 0) : actors.filter(b => b.cpu && b.hp > 0);
  return actors.filter(b => b.id !== a.id && b.hp > 0);
}
function nearestLearningTarget(a) {
  let nearest, distance = Infinity;
  for (const target of learningTargets(a)) {
    const d = Math.abs(target.x - a.x);
    if (d < distance) { nearest = target; distance = d; }
  }
  return nearest;
}
function learningAi(a, dt) {
  const target = nearestLearningTarget(a);
  const held = new Set(), actions = [];
  if (!target) return { held, actions };
  const dist = Math.abs(target.x - a.x);
  a.aiCd -= dt;
  a.aiBlock -= dt;
  if (a.aiBlock > 0) held.add("block");
  else if (dist > 125) held.add(target.x > a.x ? "right" : "left");
  if (a.aiCd <= 0) {
    const aggression = getDiffConfig().aggro;
    const defenseChance = a.style === "guard" ? 0.85 : a.style === "speed" ? 0.72 : 0.45;
    if (target.attack && dist < 215 && Math.random() < defenseChance) {
      if (a.style === "speed" && a.dodgeCd <= 0) actions.push("dodge");
      else { a.aiBlock = 0.3; held.add("block"); }
      a.aiCd = 0.55;
    } else if (a.ep >= 70 && dist < 410 && Math.random() < 0.45) {
      actions.push("ult"); a.aiCd = 1.1;
    } else if (a.ep >= 30 && dist < 340 && Math.random() < 0.55) {
      actions.push("skill"); a.aiCd = 0.85;
    } else if (dist < 175) {
      actions.push(a.style === "power" || Math.random() < 0.32 ? "heavy" : "light");
      a.aiCd = (a.style === "rush" ? 0.24 : 0.32) + (1 - aggression) * 0.45;
    } else a.aiCd = 0.2;
  }
  return { held, actions };
}
function learningEffect(x, y, color, text) {
  if (isMobileRender() && learningMatch.effects.length >= 24) learningMatch.effects.shift();
  learningMatch.effects.push({ x, y, color, text, life: 0.65 });
}
function beginLearningMove(a, action) {
  if (["hit", "transform"].includes(a.state)) return false;
  if (a.attack) {
    const atk = GAME_CONFIG.PLAYER.attacks[a.attack];
    if (a.attackTime < atk.cancelStart) return false;
    if (action === "light" && ["light1", "light2"].includes(a.attack)) {
      a.attack = a.attack === "light1" ? "light2" : "light3";
    } else if (action === "heavy" && a.attack.startsWith("light")) a.attack = "heavy";
    else if (action !== "skill" && action !== "ult" && action !== "shift") return false;
    if (action === "light" || action === "heavy") {
      a.attackTime = 0; a.animTime = 0; a.hitIds.clear(); a.state = a.attack;
      a.stateTime = GAME_CONFIG.PLAYER.attacks[a.attack].duration;
      return true;
    }
  } else if (["skill", "ultimate"].includes(a.state)) return false;
  const def = learningDef(a);
  if (action === "light" || action === "heavy") {
    const move = !a.onGround ? (action === "light" ? "airLight" : "airHeavy")
      : action === "heavy" ? "heavy" : "light1";
    a.attack = move; a.attackTime = 0; a.state = move; a.animTime = 0;
    a.stateTime = GAME_CONFIG.PLAYER.attacks[move].duration; a.hitIds.clear();
    return true;
  }
  if (action === "skill" || action === "ult") {
    const cost = action === "ult" ? 70 : 30;
    if (a.ep < cost) { learningEffect(a.x, a.y - 170, "#ffd166", "EP 不足"); return true; }
    a.ep -= cost; a.attack = null; a.state = action === "ult" ? "ultimate" : "skill";
    a.stateTime = action === "ult" ? 0.62 : 0.4; a.animTime = 0;
    a.cast = { ult: action === "ult", fired: false };
    if (action === "ult") a.invuln = Math.max(a.invuln, 0.35);
    return true;
  }
  if (action === "shift" && a.transformCd <= 0) {
    a.persona = a.persona === "blue" ? "red" : "blue";
    a.attack = null; a.cast = null; a.state = "transform"; a.stateTime = 0.3; a.animTime = 0;
    a.transformCd = 2.2; a.invuln = Math.max(a.invuln, 0.3);
    learningEffect(a.x, a.y - 165, learningDef(a).color, "雙魂切換");
    return true;
  }
  if (action === "dodge" && a.dodgeCd <= 0 && !a.attack) {
    a.state = "run"; a.stateTime = 0.23; a.invuln = 0.3; a.dodgeCd = 0.8;
    a.vx = a.facing * 640; a.animTime = 0; return true;
  }
  if (action === "jump" && a.onGround && !a.attack) {
    a.vy = GAME_CONFIG.PLAYER.jumpVel; a.onGround = false; a.state = "jump"; a.animTime = 0;
    return true;
  }
  return false;
}
function stepLearner(a, dt, hits) {
  if (a.hp <= 0) return;
  const control = a.cpu ? learningAi(a, dt) :
    { held: learningMatch.held[a.id], actions: learningMatch.pressed[a.id].splice(0) };
  a.invuln = Math.max(0, a.invuln - dt); a.dodgeCd = Math.max(0, a.dodgeCd - dt);
  a.transformCd = Math.max(0, a.transformCd - dt); a.animTime += dt;
  a.chainTime -= dt; if (a.chainTime <= 0) a.hitChain = 0;
  a.ep = Math.min(a.maxEp, a.ep + GAME_CONFIG.PLAYER.epRegen * dt);
  const target = nearestLearningTarget(a);
  if (target && !a.attack && !["hit", "transform", "skill", "ultimate"].includes(a.state) && a.dodgeCd < 0.6) {
    a.facing = target.x >= a.x ? 1 : -1;
  }
  const actions = [...control.actions];
  if (actions.includes("quiz")) { if (!a.cpu) learningMatch.manual = true; }
  if (a.buffered) {
    a.buffered.ttl -= dt;
    if (a.buffered.ttl <= 0 || beginLearningMove(a, a.buffered.action)) a.buffered = null;
  }
  for (const action of actions) {
    if (action === "quiz") continue;
    if (!beginLearningMove(a, action)) a.buffered = { action, ttl: 0.16 };
  }
  const blocking = control.held.has("block") && a.onGround && !a.attack &&
    !["hit", "transform", "skill", "ultimate"].includes(a.state) && a.stateTime <= 0;
  if (blocking) {
    a.blockAge = a.state === "block" ? a.blockAge + dt : 0;
    a.state = "block";
  } else a.blockAge = 1;
  if (a.attack) {
    const atk = GAME_CONFIG.PLAYER.attacks[a.attack];
    a.attackTime += dt; a.stateTime -= dt;
    const bow = !a.cpu && isBowNormal(a.fighter,a.persona);
    if (bow && a.attackTime >= atk.activeStart && !a.hitIds.has("__bowFired")) {
      a.hitIds.add("__bowFired");
      const arrow = makeBowArrow(a.x,a.y,a.facing,atk,learningDef(a));
      learningMatch.shots.push({ ...arrow, owner:a.id, age:0, damage:arrow.dmg });
      learningMatch.arrowFx.push({ x:a.x+a.facing*42, y:a.y-80, dir:a.facing, time:0, muzzle:true });
    } else if (!bow && a.attackTime >= atk.activeStart && a.attackTime <= atk.activeEnd) {
      const def = learningDef(a);
      for (const b of learningTargets(a)) {
        const dx = (b.x - a.x) * a.facing;
        if (!a.hitIds.has(b.id) && dx >= -atk.backReach && dx <= atk.reachX + def.reachBonus + 32 &&
          b.y > a.y - atk.reachY + atk.offsetY && b.y - 148 < a.y + 12) {
          a.hitIds.add(b.id);
          hits.push({ a, b, damage: def[atk.dmgKey] * atk.dmgMult * MELEE_PACE_MULT,
            heavy: atk.heavy, ep: atk.epGain });
        }
      }
    }
    if (!bow) a.x += a.facing * atk.lungeVx * dt * 0.65;
    if (a.stateTime <= 0) { a.attack = null; a.state = a.onGround ? "idle" : "jump"; }
  } else if (["hit", "transform", "skill", "ultimate"].includes(a.state)) {
    a.stateTime -= dt;
    a.x += a.vx * dt; a.vx *= Math.pow(0.025, dt);
    if (a.cast && !a.cast.fired && a.stateTime < (a.cast.ult ? 0.4 : 0.24)) {
      a.cast.fired = true;
      const def = learningDef(a), ult = a.cast.ult;
      const arrow = a.fighter === "sakuraRift" && a.persona === "blue" && !a.cpu;
      const rift = a.fighter === "sakuraRift" && a.persona === "red" && !a.cpu;
      const starFlame = a.fighter === "starFlame" && !a.cpu;
      if (starFlame) learningMatch.arrowFx.push({x:a.x+a.facing*70,y:a.y-80,dir:a.facing,time:0,muzzle:true,starFlame:true,persona:a.persona});
      if (arrow) learningMatch.arrowFx.push({ x: a.x + a.facing * 70, y: a.y - 80, dir: a.facing, time: 0, muzzle: true });
      if (rift) learningMatch.arrowFx.push({ x: a.x + a.facing * 70, y: a.y - 80, dir: a.facing, time: 0, muzzle: true, rift: true });
      learningMatch.shots.push({ owner: a.id, x: a.x + a.facing * 75, y: a.y - 80,
        arrow, rift, starFlame, persona:a.persona, boss: isNewBoss(a.originalEnemy) ? a.originalEnemy : null, ult, age: 0,
        vx: a.facing * (ult ? 720 : 600), life: 1.2, radius: ult ? 72 : 48,
        damage: (ult ? def.ultDmg : def.skillDmg) * 0.72, color: def.color, heavy: true });
    }
    if (a.stateTime <= 0) { a.state = a.onGround ? "idle" : "jump"; a.cast = null; }
  } else if (a.stateTime > 0) {
    a.stateTime -= dt; a.x += a.vx * dt;
    if (a.stateTime <= 0) { a.vx = 0; a.state = a.onGround ? "idle" : "jump"; }
  } else if (!blocking) {
    const dir = Number(control.held.has("right")) - Number(control.held.has("left"));
    const speed = (control.held.has("run") ? GAME_CONFIG.PLAYER.runSpeed : GAME_CONFIG.PLAYER.walkSpeed) * learningDef(a).moveMult;
    a.x += dir * speed * dt;
    a.state = !a.onGround ? "jump" : dir ? (control.held.has("run") ? "run" : "walk") : "idle";
  }
  if (!a.onGround) {
    a.vy += GAME_CONFIG.GRAVITY * dt; a.y += a.vy * dt;
    if (a.y >= GAME_CONFIG.FLOOR_Y) { a.y = GAME_CONFIG.FLOOR_Y; a.vy = 0; a.onGround = true; }
  }
  a.x = Math.max(GAME_CONFIG.WALL_PAD, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.WALL_PAD, a.x));
}

function resolveLearningHit(hit) {
  const { a, b } = hit;
  if (b.hp <= 0 || b.invuln > 0) return;
  if (b.state === "block") {
    if (b.blockAge <= GAME_CONFIG.PLAYER.parryWindow) {
      b.ep = Math.min(b.maxEp, b.ep + 18);
      if (!learningBossSkillArmorActive(a)) {
        a.attack = null; a.cast = null; a.state = "hit"; a.stateTime = 0.4; a.animTime = 0;
        a.vx = -a.facing * 140;
      }
      if (!b.cpu) parryCount++;
      learningEffect(b.x, b.y - 155, "#ffd166", "PERFECT +18 EP");
    } else {
      const chip = Math.max(1, Math.round(hit.damage * learningDef(b).blockMult));
      b.hp = Math.max(0, b.hp - chip); b.ep = Math.min(b.maxEp, b.ep + 5);
      learningEffect(b.x, b.y - 155, "#80dfff", "格擋 -" + chip);
    }
    b.invuln = 0.1;
    return;
  }
  const scale = Math.max(GAME_CONFIG.PLAYER.comboScaleMin, 1 - a.hitChain * GAME_CONFIG.PLAYER.comboScaleStep);
  const damage = Math.max(1, Math.round(hit.damage * scale));
  b.hp = Math.max(0, b.hp - damage);
  if (!learningBossSkillArmorActive(b)) {
    b.attack = null; b.cast = null; b.buffered = null; b.state = "hit"; b.stateTime = hit.heavy ? 0.4 : 0.28;
    b.animTime = 0; b.vx = a.facing * (hit.heavy ? 260 : 130);
  }
  b.invuln = 0.08;
  a.ep = Math.min(a.maxEp, a.ep + (hit.ep || 0)); a.hitChain++; a.chainTime = 1.55;
  if (!a.cpu) { maxCombo = Math.max(maxCombo, a.hitChain); score += damage * 5; }
  learningEffect(b.x, b.y - 155, "#ffd166", "-" + damage);
  playSfx("sfxHit", hit.heavy ? 0.7 : 0.45);
}
function learningOutcome() {
  const m = learningMatch, a = m.actors;
  if (selectedMode === "learn_pvp") {
    if (a[0].hp <= 0 || a[1].hp <= 0 || m.elapsed >= 99) {
      const diff = a[0].hp - a[1].hp;
      return { won: diff > 0, draw: diff === 0, text: diff === 0 ? "雙方平手" : diff > 0 ? "P1 獲勝" : "P2 獲勝" };
    }
  } else {
    const cpu = a.find(b => b.cpu);
    const humans = a.filter(b => !b.cpu);
    if (cpu.hp <= 0 || humans.every(b => b.hp <= 0) || m.elapsed >= 99) {
      const won = cpu.hp <= 0 && humans.some(b => b.hp > 0);
      return { won, text: won ? "挑戰成功" : "挑戰結束" };
    }
  }
  return null;
}
function updateLearningMatch(dt) {
  const m = learningMatch;
  if (!m) return;
  m.elapsed += dt; battleElapsed = m.elapsed;
  const hits = [];
  for (const a of m.actors) stepLearner(a, dt, hits);
  for (let i = m.shots.length - 1; i >= 0; i--) {
    const shot = m.shots[i], owner = m.actors[shot.owner];
    const oldX = shot.x;
    shot.x += shot.vx * dt; shot.life -= dt; shot.age += dt;
    const target = learningTargets(owner).find(b => (shot.normalArrow ? sweptArrowHit(oldX,shot.x,b.x,shot.radius+28) : Math.abs(shot.x - b.x) < shot.radius + 28) &&
      Math.abs(shot.y - (b.y - 78)) < shot.radius + 55);
    if (target) {
      if (shot.boss) m.arrowFx.push({ x: shot.x, y: shot.y, dir: Math.sign(shot.vx), time: 0, boss: shot.boss });
      if (shot.starFlame) m.arrowFx.push({x:shot.x,y:shot.y,dir:Math.sign(shot.vx),time:0,starFlame:true,persona:shot.persona,impact:true});
      if (shot.arrow) m.arrowFx.push({ x: shot.x, y: shot.y, dir: Math.sign(shot.vx), time: 0, muzzle: false });
      if (shot.rift) m.arrowFx.push({ x: shot.x, y: shot.y, dir: Math.sign(shot.vx), time: 0, muzzle: false, rift: true });
      hits.push({ a: owner, b: target, damage: shot.damage, heavy: shot.normalArrow ? shot.heavy : true, ep: shot.normalArrow ? shot.ep : 0 });
      m.shots.splice(i, 1);
    } else if (shot.life <= 0 || shot.x < 0 || shot.x > GAME_CONFIG.STAGE_WIDTH) m.shots.splice(i, 1);
  }
  // Resolve collected hits after both players act so simultaneous hits can trade.
  for (const hit of hits) resolveLearningHit(hit);
  for (let i = m.arrowFx.length - 1; i >= 0; i--) {
    const fx = m.arrowFx[i]; fx.time += dt;
    if (fx.time >= (fx.muzzle ? .24 : .4)) m.arrowFx.splice(i,1);
  }
  for (let i = m.effects.length - 1; i >= 0; i--) {
    m.effects[i].life -= dt; m.effects[i].y -= 42 * dt;
    if (m.effects[i].life <= 0) m.effects.splice(i, 1);
  }
  const xs = m.actors.filter(a => a.hp > 0).map(a => a.x);
  const center = xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : GAME_CONFIG.VIEW_W / 2;
  m.camera += (Math.max(0, Math.min(GAME_CONFIG.STAGE_WIDTH - GAME_CONFIG.VIEW_W, center - GAME_CONFIG.VIEW_W / 2)) - m.camera) * Math.min(1, dt * 6);
  camX = m.camera;
  const outcome = learningOutcome();
  if (outcome) {
    m.pendingEnd = outcome;
    finishLearningMatch();
    return;
  }
  const due = m.elapsed >= m.nextTimed;
  if (due) {
    while (m.nextTimed <= m.elapsed) m.nextTimed += GAME_CONFIG.QUIZ_INTERVAL;
    openLearningQuiz("定時知識挑戰", false);
  } else if (m.manual) {
    if (m.elapsed - m.lastQuiz < 20) showBanner("問答冷卻中", "#ffd166", 1);
    else openLearningQuiz("能量問答", false);
  }
  m.manual = false;
}

const LEARNING_SUBJECTS = { math: "數學", english: "英文", science: "自然", history: "歷史", logic: "邏輯推理" };
function learningShuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function nextLearningQuestion() {
  const m = learningMatch;
  let pool = QUIZ_BANK.filter(q => !m.used.has(q.id));
  if (!pool.length) { m.used.clear(); pool = QUIZ_BANK.slice(); }
  const raw = learningShuffle(pool)[0];
  const choices = learningShuffle(raw.options.map((text, index) => ({ text, correct: index === raw.answer })));
  return { ...raw, options: choices.map(c => c.text), answer: choices.findIndex(c => c.correct) };
}
function openLearningQuiz(reason, final) {
  const m = learningMatch;
  if (!m || gameState !== "playing") return;
  const q = nextLearningQuestion();
  m.used.add(q.id);
  m.quiz = { q, answers: Array(isLearningDuo() ? 2 : 1).fill(null), time: 20, revealed: false, final, reason };
  m.lastQuiz = m.elapsed; m.quizCount++;
  clearLearningInput();
  gameState = "learning_quiz";
  syncLearningTouch(false);
  document.getElementById("learning-overlay").classList.remove("hidden");
  renderLearningQuiz();
}
function renderLearningQuiz() {
  const quiz = learningMatch.quiz, q = quiz.q;
  document.getElementById("learning-title").textContent = quiz.reason;
  document.getElementById("learning-question").textContent = q.question;
  const root = document.getElementById("learning-answers");
  root.replaceChildren();
  root.classList.toggle("single", quiz.answers.length === 1);
  quiz.answers.forEach((answer, i) => {
    const group = document.createElement("div");
    group.className = "learning-answer-group";
    const title = document.createElement("h3");
    title.textContent = "P" + (i + 1) + (answer === null ? " · 作答中" : " · 已鎖定");
    group.appendChild(title);
    q.options.forEach((option, index) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "learning-option";
      btn.textContent = (i === 1 ? ["7", "8", "9", "0"][index] : index + 1) + ". " + option;
      btn.classList.toggle("chosen", quiz.revealed && answer === index);
      btn.classList.toggle("correct", quiz.revealed && index === q.answer);
      btn.disabled = answer !== null || quiz.revealed;
      btn.addEventListener("click", () => answerLearningQuiz(i, index));
      group.appendChild(btn);
    });
    root.appendChild(group);
  });
  const feedback = document.getElementById("learning-feedback");
  const next = document.getElementById("learning-continue");
  feedback.classList.toggle("hidden", !quiz.revealed);
  next.classList.toggle("hidden", !quiz.revealed);
  if (quiz.revealed) {
    const results = quiz.answers.map((v, i) => "P" + (i + 1) + " " +
      (v === q.answer ? (quiz.final ? "答對" : "答對 · +35 EP") : v === -1 ? "未作答" : "答錯"));
    feedback.textContent = results.join("　｜　") + "。正解 " + (q.answer + 1) + ". " + q.options[q.answer] + "。 " + q.explanation;
    next.textContent = quiz.final ? "查看結算 →" : "繼續格鬥 →";
  }
  updateLearningQuizMeta();
}
function updateLearningQuizMeta() {
  const quiz = learningMatch.quiz;
  const keys = quiz.answers.length === 2 ? "P1 1–4 ／ P2 7、8、9、0 或數字鍵盤 1–4" : "按 1–4 或點選答案";
  const difficulty = { EASY: "基礎", NORMAL: "進階", HARD: "挑戰" }[quiz.q.difficulty];
  document.getElementById("learning-meta").textContent = LEARNING_SUBJECTS[quiz.q.subject] + " · " + difficulty + " · " +
    (quiz.revealed ? "查看解析" : Math.ceil(quiz.time) + " 秒 · " + keys);
}
function answerLearningQuiz(i, index) {
  const quiz = learningMatch?.quiz;
  if (gameState !== "learning_quiz" || !quiz || quiz.revealed || i >= quiz.answers.length ||
      quiz.answers[i] !== null || index < 0 || index > 3) return;
  quiz.answers[i] = index;
  if (quiz.answers.every(v => v !== null)) revealLearningQuiz();
  else renderLearningQuiz();
}
function revealLearningQuiz() {
  const m = learningMatch, quiz = m.quiz;
  if (quiz.revealed) return;
  quiz.revealed = true;
  quiz.answers.forEach((answer, i) => {
    const correct = answer === quiz.q.answer;
    m.streak[i] = correct ? m.streak[i] + 1 : 0;
    m.maxStreak = Math.max(m.maxStreak, m.streak[i]);
    if (correct) {
      m.correct[i]++;
      if (!quiz.final) {
        const a = m.actors[i];
        a.ep = Math.min(a.maxEp, a.ep + 35);
        if (selectedMode === "learn_coop" && a.hp <= 0) {
          a.hp = 35; a.invuln = 1; a.state = "idle"; a.stateTime = 0;
        }
      }
      if (i === 0 || selectedMode === "learn_coop") score += 100;
    }
    m.history.push({ ...quiz.q, question: "P" + (i + 1) + " · " + quiz.q.question,
      category: LEARNING_SUBJECTS[quiz.q.subject], selectedIndex: answer, correctIndex: quiz.q.answer,
      isCorrect: correct, explain: quiz.q.explanation });
  });
  renderLearningQuiz();
}
function updateLearningQuiz(dt) {
  const quiz = learningMatch?.quiz;
  if (!quiz || quiz.revealed) return;
  const previous = Math.ceil(quiz.time);
  quiz.time = Math.max(0, quiz.time - dt);
  if (quiz.time <= 0) {
    quiz.answers = quiz.answers.map(v => v === null ? -1 : v);
    revealLearningQuiz();
  } else if (Math.ceil(quiz.time) !== previous) updateLearningQuizMeta();
}
function continueLearningQuiz() {
  if (gameState !== "learning_quiz" || !learningMatch?.quiz?.revealed) return;
  document.getElementById("learning-overlay").classList.add("hidden");
  learningMatch.quiz = null;
  if (learningMatch.pendingEnd) { finishLearningMatch(); return; }
  gameState = "playing"; clearLearningInput(); syncLearningTouch(true);
}
function finishLearningMatch() {
  const m = learningMatch, outcome = m.pendingEnd;
  const history = m.history;
  const summary = {
    total: history.length, correct: history.filter(h => h.isCorrect).length,
    wrong: history.filter(h => !h.isCorrect).length, maxStreak: m.maxStreak, history,
    accuracy: history.length ? Math.round(history.filter(h => h.isCorrect).length / history.length * 100) : 0,
    bySubject: Object.entries(LEARNING_SUBJECTS).map(([subject, label]) => {
      const entries = history.filter(h => h.subject === subject);
      const correct = entries.filter(h => h.isCorrect).length;
      return { subject: label, total: entries.length, correct, accuracy: entries.length ? Math.round(correct / entries.length * 100) : null };
    })
  };
  quizSession = { getSummary: () => summary, getMaxStreak: () => m.maxStreak };
  player = m.actors[0];
  syncLearningTouch(false); clearLearningInput();
  pauseBgm();
  if (outcome.won) lifetimeStats.wins++;
  playSfx(outcome.won ? "sfxVictory" : "sfxDefeat", 0.75);
  const scores = isLearningDuo() ? ` · P1 答對 ${m.correct[0]} / P2 答對 ${m.correct[1]}` : ` · 答對 ${m.correct[0]} 題`;
  openResultScreen(outcome.won, outcome.text + scores);
  if (outcome.draw || (selectedMode === "learn_pvp" && !outcome.won)) {
    const title = document.getElementById("result-title");
    if (title) title.textContent = outcome.draw ? "DRAW · 平手" : "P2 勝利！";
  }
}

function drawLearningWorld(ctx) {
  const m = learningMatch;
  if (!m) return;
  const sh = GAME_CONFIG.SHEET;
  // Draw opponents first so a large boss cannot hide the players.
  for (const a of [...m.actors].sort((a,b) => Number(b.cpu) - Number(a.cpu))) {
    const anim = GAME_CONFIG.PLAYER_ANIMS[a.hp <= 0 ? "knockdown" : a.state] || GAME_CONFIG.PLAYER_ANIMS.idle;
    const img = IMG[fighterSheetKey(a.persona, anim.sheet, a.fighter)];
    if (!img && !a.originalEnemy) continue;
    let frame = a.hp <= 0 ? 3 : Math.floor(a.animTime * anim.fps);
    frame = anim.loop && a.hp > 0 ? frame % anim.frames : Math.min(anim.frames - 1, frame);
    const visual = a.originalEnemy
      ? bossVisualMetrics(a.originalEnemy, GAME_CONFIG.ENEMIES[a.originalEnemy])
      : fighterVisualMetrics(a.fighter, a.persona);
    const scale = visual.scale;
    const dw = sh.CELL_W * scale, dh = sh.CELL_H * scale;
    if (isNewBoss(a.originalEnemy) && (a.attack || ["skill","ultimate"].includes(a.state))) {
      drawBossVfx(ctx,a.originalEnemy,a.x+a.facing*70,a.y-80,a.facing,
        (a.animTime % .45)/.45,["skill","ultimate"].includes(a.state));
    }
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath(); ctx.ellipse(a.x, GAME_CONFIG.FLOOR_Y + 4, a.originalEnemy ? 54 * scale : 44, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(a.x, a.y + visual.footPad); ctx.scale(a.facing, 1);
    if (a.invuln > 0 && Math.floor(a.invuln * 20) % 2 === 0) ctx.globalAlpha = 0.65;
    if (a.originalEnemy) {
      const def = GAME_CONFIG.ENEMIES[a.originalEnemy];
      const enemyImg = IMG[def.key];
      const enemyState = a.hp <= 0 ? "death" : a.attack ? "attack" : a.state === "run" ? "walk" : a.state;
      const enemyAnim = enemyAnimationFor(a.originalEnemy,enemyState,false,enemyImg);
      const ef = enemyAnimationFrame(enemyAnim,a.animTime);
      if (enemyImg) {
        ctx.save(); ctx.scale(enemyFacesRight(a.originalEnemy) ? 1 : -1, 1);
        ctx.drawImage(enemyImg, ef * sh.CELL_W, enemyAnim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
        ctx.restore();
      }
    } else ctx.drawImage(img, frame * sh.CELL_W, anim.row * sh.CELL_H, sh.CELL_W, sh.CELL_H, -dw / 2, -dh, dw, dh);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = a.cpu ? "#ff8a99" : a.id === 0 ? "#79dfff" : "#ffe08a";
    ctx.textAlign = "center"; ctx.font = "800 14px sans-serif";
    ctx.fillText(a.cpu ? "CPU" : "P" + (a.id + 1), a.x, a.y - (a.originalEnemy ? 216 : 180));
    if (a.state === "block") {
      ctx.strokeStyle = "#80dfff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(a.x + a.facing * 24, a.y - 80, 45, -1.25, 1.25); ctx.stroke();
    }
    if (a.attack && !a.cpu && a.fighter === "starFlame") {
      drawStarFlameFx(ctx,a.persona,a.x+a.facing*50,a.y-80,a.facing,a.attackTime,"attack");
    } else if (a.attack && !isNewBoss(a.originalEnemy)) {
      if (!a.cpu && isBowNormal(a.fighter,a.persona)) { ctx.restore(); continue; }
      if (a.fighter === "sakuraRift" && !a.cpu) {
        const atk=GAME_CONFIG.PLAYER.attacks[a.attack];
        const phase=Math.min(.99,a.attackTime/atk.duration);
        drawFighterAttackVfx(ctx,a.x+a.facing*50,a.y-80,a.facing,phase,atk.heavy,a.persona);
      } else {
        ctx.strokeStyle = learningDef(a).color; ctx.lineWidth = GAME_CONFIG.PLAYER.attacks[a.attack].heavy ? 8 : 4;
        ctx.translate(a.x + a.facing * 50, a.y - 80); ctx.scale(a.facing, 1);
        ctx.beginPath(); ctx.arc(0, 0, 63, -1.15, 1.1); ctx.stroke();
      }
    }
    ctx.restore();
  }
  for (const shot of m.shots) {
    if (shot.starFlame && drawStarFlameFx(ctx,shot.persona,shot.x,shot.y,Math.sign(shot.vx),shot.age,"shot",shot.ult)) continue;
    if (shot.boss && drawBossVfx(ctx,shot.boss,shot.x,shot.y,Math.sign(shot.vx),(shot.age % .4)/.4,true,"projectile")) continue;
    if (shot.arrow && drawArrowProjectile(ctx,shot.x,shot.y,Math.sign(shot.vx),shot.age,shot.ult || (shot.normalArrow && shot.heavy))) continue;
    if (shot.rift && drawRiftProjectile(ctx,shot.x,shot.y,Math.sign(shot.vx),shot.age,shot.ult)) continue;
    ctx.save(); ctx.fillStyle = shot.color;
    if (!isMobileRender()) { ctx.shadowColor = shot.color; ctx.shadowBlur = 15; }
    ctx.beginPath(); ctx.ellipse(shot.x, shot.y, shot.radius, shot.radius * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  for (const fx of m.arrowFx) {
    if (fx.starFlame) { drawStarFlameFx(ctx,fx.persona,fx.x,fx.y,fx.dir,fx.time,"burst",fx.impact); continue; }
    if (fx.boss) { drawBossVfx(ctx,fx.boss,fx.x,fx.y,fx.dir,fx.time/.4,true,"impact"); continue; }
    if (fx.rift) drawRiftBurst(ctx,fx.x,fx.y,fx.dir,fx.time,fx.muzzle ? .24 : .4,fx.muzzle);
    else drawArrowBurst(ctx,fx.x,fx.y,fx.dir,fx.time,fx.muzzle ? .24 : .4,fx.muzzle);
  }
  for (const fx of m.effects) {
    ctx.save(); ctx.globalAlpha = Math.min(1, fx.life * 3); ctx.fillStyle = fx.color;
    ctx.textAlign = "center"; ctx.font = "900 19px sans-serif"; ctx.fillText(fx.text, fx.x, fx.y); ctx.restore();
  }
}
function drawLearningHUD(ctx) {
  const m = learningMatch;
  if (!m) return;
  const width = 304, height = 53;
  m.actors.forEach((a, i) => {
    const x = i === 0 ? 18 : i === 1 ? GAME_CONFIG.VIEW_W - width - 18 : (GAME_CONFIG.VIEW_W - width) / 2;
    const y = i === 2 ? 84 : i === 1 ? (isMobileRender() ? 80 : 62) : 14;
    const color = a.cpu ? "#ff7185" : i === 0 ? "#55d7ff" : "#ffd166";
    ctx.save();
    ctx.fillStyle = color; ctx.font = "800 14px sans-serif"; ctx.textAlign = "left";
    ctx.fillText((a.cpu ? "CPU" : "P" + (a.id + 1)) + " · " + (a.originalEnemy ? GAME_CONFIG.ENEMIES[a.originalEnemy].name : FIGHTER_ROSTER[a.fighter].name), x + 6, y + 13);
    drawHudBarImage(ctx,"hp",x,y + 17,width,height,a.hp,a.maxHp);
    drawHudBarImage(ctx,"ep",x,y + 57,width,height,a.ep,a.maxEp);
    ctx.fillStyle = "#f2f6ff"; ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillText("HP " + Math.ceil(a.hp) + "/" + a.maxHp + " · EP " + Math.floor(a.ep) + "/" + a.maxEp,x + 10,y + 108);
    ctx.restore();
  });
  ctx.save(); ctx.fillStyle = "#fff0b4"; ctx.textAlign = "center"; ctx.font = "900 24px monospace";
  ctx.fillText(String(Math.max(0, Math.ceil(99 - m.elapsed))).padStart(2, "0"), GAME_CONFIG.VIEW_W / 2, 30);
  ctx.font = "700 12px sans-serif";
  ctx.fillText("知識挑戰 " + m.quizCount + " 次", GAME_CONFIG.VIEW_W / 2, 49);
  ctx.restore();
  drawSkillBar(ctx, m.actors[0], true);
}

const TEACHER_BANK_KEY = "dual_mind_teacher_bank_v1";
let teacherQuestions = [];
let teacherOnly = false;
function validTeacherQuestion(q) {
  return q && Object.prototype.hasOwnProperty.call(LEARNING_SUBJECTS, q.subject) &&
    ["EASY", "NORMAL", "HARD"].includes(q.difficulty) &&
    typeof q.question === "string" && q.question.trim().length > 0 && q.question.length <= 500 &&
    Array.isArray(q.options) && q.options.length === 4 &&
    q.options.every(v => typeof v === "string" && v.trim().length > 0 && v.length <= 200) &&
    new Set(q.options.map(v => v.trim())).size === 4 &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 &&
    typeof q.explanation === "string" && q.explanation.trim().length > 0 && q.explanation.length <= 600;
}
function cleanTeacherQuestion(q) {
  return { id: "CUSTOM_" + Date.now() + "_" + Math.random().toString(36).slice(2),
    subject: q.subject, difficulty: q.difficulty, question: q.question.trim(),
    options: q.options.map(v => v.trim()), answer: q.answer, explanation: q.explanation.trim() };
}
try {
  const saved = JSON.parse(localStorage.getItem(TEACHER_BANK_KEY) || "{}");
  if (Array.isArray(saved.questions)) teacherQuestions = saved.questions.filter(validTeacherQuestion).slice(0, 500)
    .map(q => ({ ...cleanTeacherQuestion(q), id: typeof q.id === "string" ? q.id : cleanTeacherQuestion(q).id }));
  teacherOnly = Boolean(saved.only && teacherQuestions.length);
} catch (_) {}
function saveTeacherBank(message) {
  const status = document.getElementById("teacher-status");
  try {
    localStorage.setItem(TEACHER_BANK_KEY, JSON.stringify({ questions: teacherQuestions, only: teacherOnly }));
    if (status) status.textContent = message;
  } catch (_) {
    if (status) status.textContent = "瀏覽器無法儲存，變更僅在本次開啟期間有效。";
  }
  renderTeacherBank();
}
function renderTeacherBank() {
  const root = document.getElementById("teacher-list");
  const only = document.getElementById("teacher-only");
  if (only) { only.checked = teacherOnly; only.disabled = !teacherQuestions.length; }
  if (!root) return;
  root.replaceChildren();
  for (const q of teacherQuestions) {
    const row = document.createElement("div"); row.className = "teacher-entry";
    const text = document.createElement("span");
    text.textContent = LEARNING_SUBJECTS[q.subject] + " · " + q.question;
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "btn-secondary";
    remove.textContent = "移除";
    remove.addEventListener("click", () => {
      teacherQuestions = teacherQuestions.filter(v => v !== q);
      if (!teacherQuestions.length) teacherOnly = false;
      saveTeacherBank("已移除題目。");
    });
    row.appendChild(text); row.appendChild(remove); root.appendChild(row);
  }
}
function bindTeacherBank() {
  const form = document.getElementById("teacher-question-form");
  if (!form) return;
  const get = id => document.getElementById(id);
  const status = get("teacher-status");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const q = { subject: get("teacher-subject").value, difficulty: get("teacher-difficulty").value,
      question: get("teacher-question").value, options: [0, 1, 2, 3].map(i => get("teacher-option-" + i).value),
      answer: Number(get("teacher-answer").value), explanation: get("teacher-explanation").value };
    if (!validTeacherQuestion(q)) { status.textContent = "請填寫完整內容，四個選項需互不相同。"; return; }
    if (teacherQuestions.length >= 500) { status.textContent = "自訂題庫最多 500 題。"; return; }
    teacherQuestions.push(cleanTeacherQuestion(q));
    form.reset(); saveTeacherBank("已新增題目。");
  });
  get("teacher-only").addEventListener("change", e => {
    teacherOnly = Boolean(e.target.checked && teacherQuestions.length);
    saveTeacherBank(teacherOnly ? "目前僅使用自訂題目。" : "目前混合內建與自訂題目。");
  });
  get("teacher-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ version: 1, questions: teacherQuestions }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = "dual-mind-teacher-bank.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  get("teacher-import").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2000000) throw new Error("檔案過大");
      const data = JSON.parse(await file.text()), list = Array.isArray(data) ? data : data.questions;
      if (!Array.isArray(list) || !list.every(validTeacherQuestion)) throw new Error("題目格式不正確");
      const seen = new Set(teacherQuestions.map(q => q.question.trim()));
      let added = 0;
      for (const q of list) {
        if (teacherQuestions.length >= 500 || seen.has(q.question.trim())) continue;
        teacherQuestions.push(cleanTeacherQuestion(q)); seen.add(q.question.trim()); added++;
      }
      saveTeacherBank("已匯入 " + added + " 題。");
    } catch (_) { status.textContent = "匯入失敗。請選擇有效的題庫 JSON 檔。"; }
    e.target.value = "";
  });
  renderTeacherBank();
}
