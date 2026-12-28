/* ============================================================
   DUAL MIND — touch-controls.js
   全螢幕切換 + 觸控搖桿與格鬥按鍵映射（相容桌機/平板/手機）
   ============================================================ */
(function () {
  "use strict";

  const KEY_MAP = {
    KeyA: { key: "a", keyCode: 65 },
    KeyD: { key: "d", keyCode: 68 },
    KeyW: { key: "w", keyCode: 87 },
    KeyJ: { key: "j", keyCode: 74 },
    KeyK: { key: "k", keyCode: 75 },
    KeyU: { key: "u", keyCode: 85 },
    KeyI: { key: "i", keyCode: 73 },
    KeyQ: { key: "q", keyCode: 81 },
    KeyE: { key: "e", keyCode: 69 },
    KeyL: { key: "l", keyCode: 76 },
    ShiftLeft: { key: "Shift", keyCode: 16 }
  };

  const activeVirtualKeys = new Set();

  function isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    );
  }

  function updateFullscreenLabel() {
    const btn = document.getElementById("fullscreen-toggle");
    if (!btn) return;
    btn.textContent = isFullscreenActive() ? "🗗 結束全螢幕" : "⛶ 全螢幕";
  }

  async function toggleFullscreen() {
    const target = document.getElementById("game-shell") || document.documentElement;
    try {
      if (!isFullscreenActive()) {
        if (target.requestFullscreen) {
          await target.requestFullscreen({ navigationUI: "hide" });
        } else if (target.webkitRequestFullscreen) {
          target.webkitRequestFullscreen();
        }
        if (screen.orientation && typeof screen.orientation.lock === "function") {
          try {
            await screen.orientation.lock("landscape");
          } catch (_) {
            // iOS Safari 等不支援程式鎖定方向，略過
          }
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        if (screen.orientation && typeof screen.orientation.unlock === "function") {
          try { screen.orientation.unlock(); } catch (_) {}
        }
      }
    } catch (err) {
      console.warn("[DUAL MIND] 全螢幕切換未獲允許：", err);
    } finally {
      updateFullscreenLabel();
    }
  }

  function isOverlayVisible(id) {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains("hidden"));
  }

  function isTouchCapable() {
    return (
      ("ontouchstart" in window) ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0 && window.innerWidth < 1100
    );
  }

  function dispatchVirtualKey(code, pressed) {
    if (pressed) {
      if (activeVirtualKeys.has(code)) return;
      activeVirtualKeys.add(code);
    } else {
      if (!activeVirtualKeys.has(code)) return;
      activeVirtualKeys.delete(code);
    }

    const meta = KEY_MAP[code] || { key: code, keyCode: 0 };
    const ev = new KeyboardEvent(pressed ? "keydown" : "keyup", {
      code,
      key: meta.key,
      keyCode: meta.keyCode,
      which: meta.keyCode,
      bubbles: true,
      cancelable: true
    });
    window.dispatchEvent(ev);
  }

  function releaseAllVirtualKeys() {
    Array.from(activeVirtualKeys).forEach((code) => dispatchVirtualKey(code, false));
  }

  function updateTouchVisibility() {
    const controls = document.getElementById("touch-controls");
    if (!controls) return;

    const blockedByOverlay =
      isOverlayVisible("loading-overlay") ||
      isOverlayVisible("title-overlay") ||
      isOverlayVisible("mode-overlay") ||
      isOverlayVisible("story-overlay") ||
      isOverlayVisible("char-overlay") ||
      isOverlayVisible("controls-overlay") ||
      isOverlayVisible("settings-overlay") ||
      isOverlayVisible("exit-overlay") ||
      isOverlayVisible("ready-overlay") ||
      isOverlayVisible("pause-overlay") ||
      isOverlayVisible("quiz-overlay") ||
      isOverlayVisible("learning-overlay") ||
      isOverlayVisible("result-overlay");

    const inBattleState =
      typeof gameState === "undefined"
        ? !blockedByOverlay
        : gameState === "playing" && !blockedByOverlay;

    const shouldShow = inBattleState && isTouchCapable();
    controls.classList.toggle("hidden", !shouldShow);
    controls.setAttribute("aria-hidden", shouldShow ? "false" : "true");

    if (!shouldShow) {
      releaseAllVirtualKeys();
    }
  }

  function bindFullscreen() {
    const btn = document.getElementById("fullscreen-toggle");
    if (btn && !btn.dataset.fsBound) {
      btn.dataset.fsBound = "1";
      btn.addEventListener("click", () => {
        if (typeof window.unlockAudio === "function") window.unlockAudio();
        toggleFullscreen();
      });
    }
    ["fullscreenchange", "webkitfullscreenchange", "msfullscreenchange"].forEach((ev) => {
      document.addEventListener(ev, updateFullscreenLabel);
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || "";
        if (tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") {
          e.preventDefault();
          toggleFullscreen();
        }
      }
    });
    updateFullscreenLabel();
  }

  function bindTouchPad() {
    const pad = document.getElementById("touch-pad");
    const knob = document.getElementById("touch-knob");
    if (!pad) return;

    let rect = null, pending = null, frame = 0, jumpHeld = false;
    const resetPad = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0; pending = null; rect = null; jumpHeld = false;
      dispatchVirtualKey("KeyA", false);
      dispatchVirtualKey("KeyD", false);
      dispatchVirtualKey("KeyW", false);
      if (knob) knob.style.transform = "translate(0px, 0px)";
    };

    const updatePad = (ev) => {
      if (!rect) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;

      let dx = ev.clientX - cx;
      let dy = ev.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

      dispatchVirtualKey("KeyA", dx < -15);
      dispatchVirtualKey("KeyD", dx > 15);

      if (dy < -26 && !jumpHeld) {
        jumpHeld = true;
        dispatchVirtualKey("KeyW", true);
      } else if (dy > -16 && jumpHeld) {
        jumpHeld = false;
        dispatchVirtualKey("KeyW", false);
      }
    };

    pad.addEventListener("pointerdown", (ev) => {
      if (typeof window.unlockAudio === "function") window.unlockAudio();
      ev.preventDefault();
      pad.setPointerCapture(ev.pointerId);
      rect = pad.getBoundingClientRect();
      updatePad(ev);
    });
    pad.addEventListener("pointermove", (ev) => {
      if (!pad.hasPointerCapture(ev.pointerId)) return;
      ev.preventDefault();
      pending = { clientX: ev.clientX, clientY: ev.clientY };
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        if (pending) updatePad(pending);
        pending = null;
      });
    });
    pad.addEventListener("pointerup", resetPad);
    pad.addEventListener("pointercancel", resetPad);
  }

  function bindTouchButtons() {
    document.querySelectorAll("[data-touch-code]").forEach((btn) => {
      const code = btn.dataset.touchCode;
      btn.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        if (typeof window.unlockAudio === "function") window.unlockAudio();
        btn.classList.add("active");
        dispatchVirtualKey(code, true);
      });
      const release = () => {
        btn.classList.remove("active");
        dispatchVirtualKey(code, false);
      };
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("pointerleave", release);
    });

    document.querySelectorAll("[data-touch-hold]").forEach((btn) => {
      const code = btn.dataset.touchHold;
      btn.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        if (typeof window.unlockAudio === "function") window.unlockAudio();
        btn.classList.add("active");
        dispatchVirtualKey(code, true);
      });
      const release = () => {
        btn.classList.remove("active");
        dispatchVirtualKey(code, false);
      };
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("pointerleave", release);
    });
  }

  function init() {
    bindFullscreen();
    bindTouchPad();
    bindTouchButtons();
    updateTouchVisibility();

    window.addEventListener("resize", updateTouchVisibility);
    window.addEventListener("orientationchange", () => {
      setTimeout(updateTouchVisibility, 120);
    });
    window.addEventListener("blur", releaseAllVirtualKeys);

    window.addEventListener("dualmind-statechange", updateTouchVisibility);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
