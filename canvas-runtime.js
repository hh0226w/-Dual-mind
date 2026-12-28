// Local Canvas 2D runtime for the game's setup/draw loop.
var drawingContext = null;
var deltaTime = 16.67;
var canvasTargetRate = 60;
var gameCanvas = null;
var mobileRender = typeof window.matchMedia === "function" &&
  (window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0 && window.innerWidth < 1100);
var renderScale = mobileRender ? 0.75 : 1;
var adaptiveRate = 60;
function isMobileRender() { return mobileRender; }
function resizeGameBuffer(scale) {
  if (!gameCanvas || !drawingContext) return;
  renderScale = scale;
  gameCanvas.width = Math.round(gameCanvas.logicalWidth * scale);
  gameCanvas.height = Math.round(gameCanvas.logicalHeight * scale);
  drawingContext.setTransform(gameCanvas.width / gameCanvas.logicalWidth, 0, 0,
    gameCanvas.height / gameCanvas.logicalHeight, 0, 0);
  drawingContext.imageSmoothingEnabled = false;
}
function createCanvas(w, h) {
  const canvas = document.createElement("canvas");
  gameCanvas = canvas;
  canvas.logicalWidth = w; canvas.logicalHeight = h;
  drawingContext = canvas.getContext("2d", { alpha: false });
  resizeGameBuffer(renderScale);
  return { parent(id) { document.getElementById(id).appendChild(canvas); } };
}
function pixelDensity() {}
function frameRate(rate) { if (rate > 0) canvasTargetRate = rate; }
function noSmooth() { if (drawingContext) drawingContext.imageSmoothingEnabled = false; }
window.addEventListener("load", () => {
  setup();
  let last = 0;
  let slowFrames = 0, stableFrames = 0, lastRaf = 0;
  function tick(now) {
    if (document.hidden) {
      last = 0; lastRaf = 0;
      requestAnimationFrame(tick);
      return;
    }
    const battle = typeof gameState !== "undefined" && ["playing", "ready", "learning_quiz", "quiz"].includes(gameState);
    const rate = battle ? Math.min(canvasTargetRate, adaptiveRate) : (mobileRender ? 15 : 30);
    if (!last) last = now - 1000 / rate;
    const rafGap = lastRaf ? now - lastRaf : 16.67;
    lastRaf = now;
    const elapsed = now - last;
    if (elapsed >= 1000 / rate - 0.5) {
      deltaTime = elapsed;
      last = now;
      const before = performance.now();
      draw();
      if (mobileRender && battle) {
        const cost = performance.now() - before;
        if (cost > 14 || rafGap > 25 && rafGap < 120) { slowFrames++; stableFrames = 0; }
        else { slowFrames = Math.max(0, slowFrames - 1); stableFrames++; }
        if (slowFrames > 45) {
          if (renderScale > 0.63) resizeGameBuffer(0.625);
          else adaptiveRate = 30;
          slowFrames = 0; stableFrames = 0;
        }
        if (stableFrames > 480 && adaptiveRate < 60) {
          adaptiveRate = 60; stableFrames = 0; slowFrames = 0;
        }
      }
    }
    requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", () => {
    last = 0; lastRaf = 0;
    if (document.hidden && typeof gameState !== "undefined" && gameState === "playing" &&
        typeof showPauseMenu === "function") showPauseMenu();
  });
  requestAnimationFrame(tick);
});
