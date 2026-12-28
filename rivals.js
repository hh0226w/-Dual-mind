GAME_CONFIG.ENEMY_ANIMS.skill = { row: 5, frames: 4, fps: 9, loop: false };
GAME_CONFIG.ASSETS.images.kitsuneSheet = "assets/characters/provided/kitsune.png";
GAME_CONFIG.ASSETS.images.reaperSheet = "assets/characters/provided/reaper.png";
GAME_CONFIG.ASSETS.images.kitsuneFx = "assets/characters/provided/kitsune_fx.png";
GAME_CONFIG.ASSETS.images.reaperFx = "assets/characters/provided/reaper_fx.png";
GAME_CONFIG.ASSETS.images.eclipseSheet = "assets/characters/provided/eclipse.png";
GAME_CONFIG.ASSETS.images.eclipseFx = "assets/characters/provided/eclipse_fx.png";
GAME_CONFIG.ENEMIES.eclipse = {
  key: "eclipseSheet", name: "星蝕魔王", title: "虛空翼王", style: "power",
  maxHp: 1650, speed: 155, atkRange: 205, atkDmg: 25, atkCd: 1.8,
  windupDur: .52, lungeSpeed: 200, drawScale: 1.18, hurtW: 130, hurtH: 175,
  maxStagger: 155, armorHits: 1, scoreValue: 1350, spawnX: 920,
  desc: "以星蝕巨劍斬擊，召喚劍陣、地裂與虛空光束。"
};
GAME_CONFIG.PORTRAITS.eclipse = { key: "eclipseSheet", sx: 98, sy: 19, sw: 76, sh: 84 };
GAME_CONFIG.ENEMIES.kitsune = {
  key: "kitsuneSheet", name: "九尾狐姬", title: "妖狐幻術師", style: "speed",
  maxHp: 1050, speed: 205, atkRange: 170, atkDmg: 17, atkCd: 1.55,
  windupDur: .35, lungeSpeed: 290, drawScale: 1.05, hurtW: 95, hurtH: 150,
  maxStagger: 105, armorHits: 0, scoreValue: 800, spawnX: 920,
  desc: "揮扇召喚狐火，以幻術與紫焰連續進攻。"
};
GAME_CONFIG.ENEMIES.reaper = {
  key: "reaperSheet", name: "冥鐮死神", title: "深淵鐮衛", style: "power",
  maxHp: 1450, speed: 140, atkRange: 185, atkDmg: 24, atkCd: 1.9,
  windupDur: .48, lungeSpeed: 185, drawScale: 1.1, hurtW: 112, hurtH: 165,
  maxStagger: 145, armorHits: 1, scoreValue: 1100, spawnX: 920,
  desc: "以巨鐮橫斬與地裂爆發壓制對手。"
};
GAME_CONFIG.PORTRAITS.kitsune = { key: "kitsuneSheet", sx: 92, sy: 18, sw: 82, sh: 86 };
GAME_CONFIG.PORTRAITS.reaper = { key: "reaperSheet", sx: 92, sy: 18, sw: 82, sh: 86 };
function isNewBoss(id) { return id === "kitsune" || id === "reaper" || id === "eclipse"; }
function enemyFacesRight(id) { return id === "kitsune" || id === "reaper"; }
function bossSkillArmorActive(enemy) {
  return Boolean(enemy && enemy.special && (enemy.state === "windup" || enemy.state === "attack"));
}
function learningBossSkillArmorActive(actor) {
  return Boolean(actor?.originalEnemy && (actor.state === "skill" || actor.state === "ultimate") && actor.stateTime > 0);
}
// Keep a single scale for every frame of each boss animation.
const BOSS_ART = {
  logic_beast: [148,212], knowledge_guardian: [182,212],
  kitsune: [187,213], reaper: [180,213], eclipse: [200,211]
};
function bossVisualMetrics(id, def) {
  const art = BOSS_ART[id];
  if (!art) return { scale: def.drawScale, footPad: 10 * def.drawScale };
  const [height, bottom] = art;
  const scale = 202 / height;
  return { scale, footPad: (223 - bottom) * scale };
}
function enemyAnimationFor(id,state,special = false,img = null) {
  let key = state;
  if (state === "windup") key = "attack";
  else if (state === "stagger") key = "hit";
  else if (state === "skill" || state === "ultimate" || (state === "attack" && special))
    key = isNewBoss(id) ? "skill" : "attack";
  const anim = GAME_CONFIG.ENEMY_ANIMS[key] || GAME_CONFIG.ENEMY_ANIMS.idle;
  // Original enemies have five rows. Only the two new bosses have a sixth.
  const height = img && (img.naturalHeight || img.height);
  if (height && (anim.row + 1) * GAME_CONFIG.SHEET.CELL_H > height)
    return GAME_CONFIG.ENEMY_ANIMS.attack;
  return anim;
}
function enemyAnimationFrame(anim,time,windup = false) {
  if (windup) return 0;
  const frame = Math.max(0,Math.floor(time*anim.fps));
  return anim.loop ? frame % anim.frames : Math.min(anim.frames-1,frame);
}
function drawBossVfx(ctx,id,x,y,dir,phase,special,kind = "attack") {
  if (!isNewBoss(id)) return false;
  const img = IMG[id === "kitsune" ? "kitsuneFx" : id === "eclipse" ? "eclipseFx" : "reaperFx"];
  if (!img) return false;
  const t = Math.max(0,Math.min(.999,phase));
  const frame = Math.min(3,Math.floor(t*4));
  const row = id === "eclipse" ? (kind === "projectile" ? 3 : kind === "impact" ? 2 :
    special ? (t < .5 ? 1 : 2) : 0) :
    kind === "impact" ? 4 : kind === "projectile" ? (id === "kitsune" ? 0 : 2) : special ? 3 : 1;
  const w = special ? 275 : 185, h = w * 112 / 192;
  const ground = (id === "reaper" && special && kind === "attack") ||
    (id === "eclipse" && row === 2);
  ctx.save(); ctx.translate(x,ground ? y+80 : y); ctx.scale(dir,1);
  ctx.globalAlpha = Math.max(.2,1-t*.65);
  ctx.drawImage(img,frame*192,row*112,192,112,ground ? -w/2 : 15-w/2,ground ? -h : -h/2,w,h);
  ctx.restore(); return true;
}
const RIVAL_IDS = ["logic_beast", "knowledge_guardian", "kitsune", "reaper", "eclipse"];
let selectedRival = RIVAL_IDS[0];
let versusWins = 0, rivalWins = 0, versusRound = 1;
try {
  const saved = localStorage.getItem("dual_mind_rival");
  if (RIVAL_IDS.includes(saved)) selectedRival = saved;
} catch (_) {}
function isFightingMode() { return selectedMode === "versus" || selectedMode === "circuit"; }
function getWaveIds() {
  if (["versus", "training", "learn_solo", "learn_coop"].includes(selectedMode)) return [selectedRival];
  if (selectedMode === "circuit") return RIVAL_IDS;
  return GAME_CONFIG.WAVES;
}
function bindRivalPicker() {
  const select = document.getElementById("rival-select");
  if (!select) return;
  select.replaceChildren();
  for (const id of RIVAL_IDS) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = GAME_CONFIG.ENEMIES[id].name;
    select.appendChild(option);
  }
  select.value = selectedRival;
  select.addEventListener("change", () => {
    if (!RIVAL_IDS.includes(select.value)) return;
    selectedRival = select.value;
    try { localStorage.setItem("dual_mind_rival", selectedRival); } catch (_) {}
  });
  syncRivalPicker();
}
function syncRivalPicker() {
  const row = document.getElementById("rival-picker");
  if (row) row.classList.toggle("hidden", !["versus","training","learn_solo","learn_coop"].includes(selectedMode));
  syncLearningPicker();
}
