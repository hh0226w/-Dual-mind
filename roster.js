const FIGHTER_ROSTER = {
  original: { name: "雙魂劍士", caption: "原始藍紅雙魂" },
  starFlame: {
    name: "星杖・炎刃", caption: "星杖術師與炎刃武士",
    blue: { name: "星杖術師", title: "星光法杖", shortName: "星杖術師", color: "#70dfff", accent: "#b8f4ff", lightDmg: 11, heavyDmg: 21, skillDmg: 30, ultDmg: 48, moveMult: 1, reachBonus: 8, blockMult: .16, skillName: "星芒術式", ultName: "星辰爆耀" },
    red: { name: "炎刃武士", title: "烈焰太刀", shortName: "炎刃武士", color: "#ff7843", accent: "#ffd18c", lightDmg: 14, heavyDmg: 26, skillDmg: 34, ultDmg: 55, moveMult: 1.1, reachBonus: 4, blockMult: .2, skillName: "炎月斬", ultName: "星焰天斬" }
  },
  sakuraRift: {
    name: "櫻星・暗曜", caption: "星光弓與裂刃雙型態",
    blue: { name: "櫻星光弓", title: "星弓少女", shortName: "櫻星光弓", color: "#ffa6d3", accent: "#ffe3ae", lightDmg: 11, heavyDmg: 21, skillDmg: 28, ultDmg: 46, moveMult: 1, reachBonus: 14, blockMult: .14, skillName: "星辰光矢", ultName: "櫻星萬箭" },
    red: { name: "暗曜裂刃", title: "暗曜戰姬", shortName: "暗曜裂刃", color: "#d94772", accent: "#ff9db6", lightDmg: 14, heavyDmg: 26, skillDmg: 32, ultDmg: 54, moveMult: 1.12, reachBonus: 0, blockMult: .22, skillName: "黑曜裂斬", ultName: "虛空崩裂" }
  }
};
let selectedFighter = "original";
try {
  const saved = localStorage.getItem("dual_mind_fighter");
  if (saved === "moonflame") selectedFighter = "sakuraRift";
  else if (Object.prototype.hasOwnProperty.call(FIGHTER_ROSTER, saved)) selectedFighter = saved;
} catch (_) {}
function fighterSheetKey(persona, sheet, fighter = selectedFighter) {
  return fighter === "original" ? persona + "Sheet" + sheet : fighter + "_" + persona + "Sheet" + sheet;
}
// Normalize using the idle artwork once so action frames never change scale.
const FIGHTER_ART = {
  original: { blue: [178,213], red: [178,213] },
  sakuraRift: { blue: [170,211], red: [184,213] },
  starFlame: { blue: [176,213], red: [183,213] }
};
function fighterVisualMetrics(fighter, persona) {
  const [height, bottom] = (FIGHTER_ART[fighter] || FIGHTER_ART.original)[persona] || [178,213];
  const scale = 168 / height;
  return { scale, footPad: (223 - bottom) * scale };
}
function fighterPersona(persona) {
  return { ...GAME_CONFIG.PLAYER.personas[persona], ...(FIGHTER_ROSTER[selectedFighter][persona] || {}) };
}
function fighterEffectHue() { return 0; }
function updateFighterShowcase() {}
for (const persona of ["blue","red"]) for (const sheet of [1,2]) {
  GAME_CONFIG.ASSETS.images[fighterSheetKey(persona, sheet, "sakuraRift")] =
    "assets/characters/provided/" + (persona === "blue" ? "sakura" : "obsidian") + "_" + sheet + ".png";
  GAME_CONFIG.ASSETS.images[fighterSheetKey(persona, sheet, "starFlame")] =
    "assets/characters/provided/" + (persona === "blue" ? "star_mage" : "flame_samurai") + "_" + sheet + ".png";
}
const SKILL_ICON_NAMES = ["light","heavy","skill","block","transform","dodge"];
const FORM_ICON_DIRS = {
  original: { blue: "original_blue", red: "original_red" },
  sakuraRift: { blue: "sakura_blue", red: "rift_red" },
  starFlame: { blue: "star_blue", red: "flame_red" }
};
function formIconKey(name, fighter = selectedFighter, persona = "blue") {
  const id = FORM_ICON_DIRS[fighter] ? fighter : "original";
  const side = persona === "red" ? "red" : "blue";
  return "formIcon_"+id+"_"+side+"_"+name;
}
for (const [fighter, forms] of Object.entries(FORM_ICON_DIRS)) {
  for (const [persona, dir] of Object.entries(forms)) for (const name of SKILL_ICON_NAMES) {
    GAME_CONFIG.ASSETS.images[formIconKey(name,fighter,persona)] =
      "assets/ui/icons/"+dir+"/icon_"+name+".png";
  }
}
function fighterIconKeys(fighter) {
  return ["blue","red"].flatMap(p => SKILL_ICON_NAMES.map(n => formIconKey(n,fighter,p)));
}
function syncFighterIcons() {
  document.querySelectorAll(".icon-legend img").forEach((img,i) => {
    const name = SKILL_ICON_NAMES[i];
    if (name) img.src = GAME_CONFIG.ASSETS.images[formIconKey(name,selectedFighter,"blue")];
  });
}
function bindFighterPicker() {
  const picker = document.getElementById("fighter-cards");
  if (!picker) return;
  picker.replaceChildren();
  const buttons = [];
  const refresh = () => buttons.forEach(([btn,id]) => {
    btn.classList.toggle("active", selectedFighter === id);
    btn.setAttribute("aria-pressed", String(selectedFighter === id));
  });
  for (const [id, form] of Object.entries(FIGHTER_ROSTER)) {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "fighter-card";
    const sprites = document.createElement("span"); sprites.className = "fighter-sprites";
    for (const persona of ["blue","red"]) {
      const canvas = document.createElement("canvas"); canvas.width = 108; canvas.height = 88;
      canvas.style.cssText = "width:46%;max-width:90px;image-rendering:pixelated";
      sprites.appendChild(canvas);
      loadGameImage(fighterSheetKey(persona,1,id)).then(img => {
        canvas.getContext("2d").drawImage(img,0,0,272,224,0,0,108,88);
      }).catch(() => {});
    }
    const name = document.createElement("strong"); name.textContent = form.name;
    const caption = document.createElement("small"); caption.textContent = form.caption;
    btn.append(sprites,name,caption);
    btn.addEventListener("click", () => {
      selectedFighter = id;
      try { localStorage.setItem("dual_mind_fighter",id); } catch (_) {}
      refresh(); syncFighterIcons();
    });
    buttons.push([btn,id]); picker.appendChild(btn);
  }
  refresh(); syncFighterIcons();
}
