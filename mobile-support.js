// Load large character sheets only when they are needed.
const deferredImages = new Map();
function isDeferredImage(key) {
  return key.startsWith("sakuraRift_") || key.startsWith("starFlame_") || key.startsWith("formIcon_");
}
function loadGameImage(key) {
  if (IMG[key]) return Promise.resolve(IMG[key]);
  if (deferredImages.has(key)) return deferredImages.get(key);
  const path = GAME_CONFIG.ASSETS.images[key];
  if (!path) return Promise.reject(new Error("找不到素材：" + key));
  const promise = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => { IMG[key] = image; resolve(image); };
    image.onerror = () => reject(new Error("無法載入：" + path));
    image.src = path;
  });
  deferredImages.set(key, promise);
  promise.catch(() => deferredImages.delete(key));
  return promise;
}
function fighterImageKeys(fighter) {
  return ["blue", "red"].flatMap(p => [1, 2].map(s => fighterSheetKey(p, s, fighter)));
}
function requiredGameImages() {
  const keys = [...fighterImageKeys(selectedFighter), ...fighterIconKeys(selectedFighter)];
  if (isLearningMode()) {
    if (isLearningDuo()) keys.push(...fighterImageKeys(secondFighter), ...fighterIconKeys(secondFighter));
    if (selectedMode !== "learn_pvp") keys.push(GAME_CONFIG.ENEMIES[selectedRival].key);
  } else {
    for (const id of getWaveIds()) {
      const def = GAME_CONFIG.ENEMIES[id];
      if (def) keys.push(def.key);
    }
  }
  return [...new Set(keys)];
}
let preparingGameImages = false;
async function prepareGameImages() {
  await Promise.all(requiredGameImages().map(loadGameImage));
}

// Resize the three large stage layers once per render scale on mobile.
const mobileStageLayers = new Map();
function stageLayer(key, width, height) {
  const image = IMG[key];
  if (!image || !isMobileRender()) return image;
  const w = Math.max(1, Math.round(width * renderScale));
  const h = Math.max(1, Math.round(height * renderScale));
  const old = mobileStageLayers.get(key);
  if (old && old.width === w && old.height === h) return old;
  const layer = document.createElement("canvas");
  layer.width = w; layer.height = h;
  const context = layer.getContext("2d");
  if (!context) return image;
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 0, 0, w, h);
  mobileStageLayers.set(key, layer);
  return layer;
}

let lastNotifiedState = "";
