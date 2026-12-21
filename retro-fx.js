/* retro-fx.js — Lightweight retro-game micro-interaction system
 * Pure vanilla JS + scoped CSS. Zero external libraries, zero audio, zero scroll-jacking.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'nadiah-motion';
  const SCORE_KEY = 'nadiah_pixel_score';
  const PALETTE = ['#1D6CF6', '#16A36E', '#D96CB3', '#8B5CF6', '#0A0A0A'];
  const STICKER_PALETTE = ['#FFD23F', '#1D6CF6', '#16A36E', '#D96CB3', '#8B5CF6', '#0A0A0A'];

  function injectStyles() {
    if (document.getElementById('retro-fx-styles')) return;
    const style = document.createElement('style');
    style.id = 'retro-fx-styles';
    style.textContent = `
      /* 1. Master motion-off overrides */
      html[data-motion="off"] *,
      html[data-motion="off"] *::before,
      html[data-motion="off"] *::after {
        transition-duration: 0ms !important;
        animation-duration: 0ms !important;
        scroll-behavior: auto !important;
      }
      html[data-motion="off"] .retro-marquee-track,
      html[data-motion="off"] .filmstrip-track,
      html[data-motion="off"] .retro-cursor,
      html[data-motion="off"] .retro-sticker-idle {
        animation-play-state: paused !important;
      }
      html[data-motion="off"] .retro-cursor {
        opacity: 0 !important;
      }

      /* Fixed non-blocking particle, shatter & floating-label overlay */
      #retro-fx-layer {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        pointer-events: none;
        z-index: 9999;
      }
      .retro-pixel {
        position: fixed;
        top: 0;
        left: 0;
        border-radius: 0;
        pointer-events: none;
        will-change: transform, opacity;
      }
      .retro-shard {
        position: fixed;
        top: 0;
        left: 0;
        display: inline-block;
        line-height: 1;
        pointer-events: none;
        will-change: transform, opacity;
        white-space: pre;
      }

      /* Floating +1 score & sticker micro-label popups */
      @keyframes retro-float-up {
        0% { transform: translate(-50%, 0); opacity: 1; }
        25% { transform: translate(-50%, -8px); opacity: 1; }
        55% { transform: translate(-50%, -18px); opacity: 1; }
        80% { transform: translate(-50%, -26px); opacity: 0.7; }
        100% { transform: translate(-50%, -32px); opacity: 0; }
      }
      .retro-float-pop {
        position: fixed;
        top: 0;
        left: 0;
        font-family: "Silkscreen", sans-serif;
        font-size: 13px;
        font-weight: 700;
        line-height: 1;
        letter-spacing: 0.04em;
        text-shadow: 2px 2px 0 #0A0A0A;
        pointer-events: none;
        user-select: none;
        z-index: 10000;
        white-space: nowrap;
        animation: retro-float-up 650ms steps(4, end) forwards;
      }

      /* Footer Arcade Score HUD Pill */
      .retro-score-hud {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 8px;
        border: 1px solid #424655;
        background: #11131B;
        color: #E1E2ED;
        font-family: "Red Hat Mono", monospace;
        font-size: 12px;
        line-height: 16px;
        letter-spacing: 0.04em;
        border-radius: 0;
        cursor: pointer;
        transition: border-color 80ms linear, color 80ms linear, background-color 80ms linear;
      }
      .retro-score-hud:hover {
        border-color: #FFD23F;
        color: #FFD23F;
      }
      .retro-score-hud.is-highscore {
        border-color: #FFD23F;
        background: #FFD23F;
        color: #0A0A0A;
        font-weight: 600;
      }
      .retro-score-hud.is-confirm {
        border-color: #D96CB3;
        color: #FFAEDE;
      }

      /* 2. Stepped Neo-Brutalist Button Pushes */
      #contact-cta,
      #run-bench-btn,
      .role-fit-btn,
      #insp-link,
      #cs-ext-link,
      [data-retro-push] {
        box-shadow: 4px 4px 0 #0A0A0A;
        transform: translate(0, 0);
        transition: transform 75ms steps(2, end), box-shadow 75ms steps(2, end), background-color 80ms linear, color 80ms linear !important;
      }
      html:not([data-motion="off"]) #contact-cta:hover,
      html:not([data-motion="off"]) #run-bench-btn:hover,
      html:not([data-motion="off"]) .role-fit-btn:hover,
      html:not([data-motion="off"]) #insp-link:hover,
      html:not([data-motion="off"]) #cs-ext-link:hover,
      html:not([data-motion="off"]) [data-retro-push]:hover {
        box-shadow: 2px 2px 0 #0A0A0A;
        transform: translate(2px, 2px);
      }
      html:not([data-motion="off"]) #contact-cta:active,
      html:not([data-motion="off"]) #run-bench-btn:active,
      html:not([data-motion="off"]) .role-fit-btn:active,
      html:not([data-motion="off"]) #insp-link:active,
      html:not([data-motion="off"]) #cs-ext-link:active,
      html:not([data-motion="off"]) [data-retro-push]:active {
        box-shadow: none;
        transform: translate(4px, 4px);
      }

      /* 3. Infinite Scrolling Marquee Ticker */
      @keyframes retro-marquee-scroll {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .retro-marquee {
        overflow: hidden;
        position: relative;
      }
      .retro-marquee-track {
        display: flex;
        width: max-content;
        animation: retro-marquee-scroll 30s linear infinite;
        will-change: transform;
      }
      .retro-marquee:hover .retro-marquee-track {
        animation-play-state: paused;
      }

      /* 4. Snappy Project Row Highlights & Arrow Nudge */
      .build-row,
      .archive-item {
        transition: background-color 80ms steps(2, end), color 80ms steps(2, end) !important;
      }
      .retro-row-arrow {
        display: inline-block;
        margin-left: 6px;
        font-family: "Red Hat Mono", monospace;
        font-size: 0.85em;
        opacity: 0.55;
        transform: translateX(0);
        transition: transform 80ms steps(2, end), opacity 80ms steps(2, end);
      }
      .build-row:hover .retro-row-arrow,
      .archive-item:hover .retro-row-arrow,
      .build-row.is-active .retro-row-arrow,
      .archive-item.is-selected .retro-row-arrow {
        opacity: 1;
      }
      html:not([data-motion="off"]) .build-row:hover .retro-row-arrow,
      html:not([data-motion="off"]) .archive-item:hover .retro-row-arrow {
        transform: translateX(4px);
      }

      /* 5. Retro Terminal Blinking Cursor */
      @keyframes retro-cursor-blink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0; }
      }
      .retro-cursor {
        display: inline-block;
        margin-left: 2px;
        animation: retro-cursor-blink 680ms steps(1, end) infinite;
      }

      /* 6. Subtle CRT Scanline (accent blocks only) & Hover Pixel-Glitch Flicker */
      .retro-crt {
        position: relative;
      }
      .retro-crt::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
        background-image: repeating-linear-gradient(
          0deg,
          rgba(10, 10, 10, 0.05) 0px,
          rgba(10, 10, 10, 0.05) 1px,
          transparent 1px,
          transparent 3px
        );
      }
      @keyframes retro-glitch-flicker {
        0% { text-shadow: -1.5px 0 #1D6CF6, 1.5px 0 #D96CB3; }
        50% { text-shadow: 1.5px 0 #D96CB3, -1.5px 0 #1D6CF6; }
        100% { text-shadow: none; }
      }
      html:not([data-motion="off"]) .retro-glitch {
        animation: retro-glitch-flicker 120ms steps(2, end) 1;
      }

      /* 7. Breakable Display Words */
      [data-breakable] {
        cursor: crosshair;
        user-select: none;
      }
      @keyframes retro-pop-flash {
        0% { opacity: 0; text-shadow: -2px 0 #1D6CF6, 2px 0 #D96CB3; }
        45% { opacity: 1; text-shadow: 2px 0 #16A36E, -2px 0 #8B5CF6; }
        100% { opacity: 1; text-shadow: none; }
      }
      html:not([data-motion="off"]) .retro-pop-in {
        animation: retro-pop-flash 220ms steps(2, end) 1;
      }

      /* 8. Resume Filmstrip Hover Frame Highlight */
      .filmstrip-viewport:hover .filmstrip-track {
        animation-play-state: paused;
      }
      .filmstrip-track figure {
        transition: transform 80ms steps(2, end), box-shadow 80ms steps(2, end), border-color 80ms linear !important;
      }
      html:not([data-motion="off"]) .filmstrip-track figure:hover {
        transform: translate(-2px, -2px) rotate(0deg) !important;
        box-shadow: 4px 4px 0 #0A0A0A;
        border-color: #0A0A0A;
      }

      /* 9. Clickable 8-Bit Pixel Stickers */
      .retro-sticker {
        padding: 0;
        margin: 0;
        border: 0;
        background: transparent;
        line-height: 0;
        cursor: pointer;
        user-select: none;
        align-items: center;
        justify-content: center;
        filter: drop-shadow(2px 2px 0 #0A0A0A);
        transition: transform 80ms steps(2, end);
      }
      .retro-sticker svg {
        display: block;
        image-rendering: pixelated;
        shape-rendering: crispEdges;
      }
      @keyframes retro-sticker-twinkle {
        0%, 100% { transform: rotate(-6deg) scale(1); }
        50% { transform: rotate(6deg) scale(1.06); }
      }
      html:not([data-motion="off"]) .retro-sticker-idle {
        animation: retro-sticker-twinkle 2.6s steps(2, end) infinite;
      }
      @keyframes retro-sticker-hop {
        0% { transform: translateY(0) rotate(0deg) scale(1); }
        50% { transform: translateY(-7px) rotate(-14deg) scale(1.16); }
        100% { transform: translateY(0) rotate(0deg) scale(1); }
      }
      html:not([data-motion="off"]) .retro-sticker-hop {
        animation: retro-sticker-hop 180ms steps(2, end) 1 !important;
      }

      /* 10. Footer Ledge 3-Kitten Pixel Squad */
      footer#contact {
        position: relative;
      }
      .retro-kitten-ledge {
        position: absolute;
        bottom: 100%;
        left: 0;
        right: 0;
        height: 40px;
        pointer-events: none;
        overflow: hidden;
        z-index: 20;
      }
      .retro-kitten {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 34px;
        height: 34px;
        padding: 0;
        margin: 0;
        border: 0;
        background: transparent;
        line-height: 0;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
        transform-origin: center bottom;
        will-change: transform;
      }
      .retro-kitten:focus-visible {
        outline: 2px solid #1D6CF6;
        outline-offset: 2px;
      }
      .retro-kitten-body {
        display: block;
        width: 34px;
        height: 34px;
      }
      .retro-kitten-body svg {
        display: block;
        width: 34px;
        height: 34px;
        image-rendering: pixelated;
        shape-rendering: crispEdges;
      }
      @keyframes retro-kitten-hop {
        0% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
        100% { transform: translateY(0); }
      }
      html:not([data-motion="off"]) .retro-kitten-hop {
        animation: retro-kitten-hop 180ms steps(2, end) 1;
      }

      /* 11. Crisp 8-Bit Native SVG Pixel Cursors (fine pointers only) */
      @media (pointer: fine) {
        body {
          cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' shape-rendering='crispEdges'%3E%3Crect x='2' y='2' width='2' height='20' fill='%230A0A0A'/%3E%3Crect x='4' y='4' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='6' y='6' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='8' y='8' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='10' y='10' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='12' y='12' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='14' y='14' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='6' width='2' height='14' fill='%23FFFFFF'/%3E%3Crect x='6' y='8' width='2' height='10' fill='%23FFFFFF'/%3E%3Crect x='8' y='10' width='2' height='6' fill='%23FFFFFF'/%3E%3Crect x='10' y='12' width='2' height='4' fill='%23FFFFFF'/%3E%3Crect x='12' y='14' width='2' height='2' fill='%23FFFFFF'/%3E%3Crect x='8' y='16' width='8' height='2' fill='%230A0A0A'/%3E%3Crect x='6' y='18' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='20' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='8' y='18' width='2' height='2' fill='%231D6CF6'/%3E%3Crect x='10' y='18' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='8' y='20' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='10' y='20' width='2' height='2' fill='%231D6CF6'/%3E%3Crect x='12' y='20' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='10' y='22' width='4' height='2' fill='%230A0A0A'/%3E%3C/svg%3E") 2 2, auto;
        }
        a,
        button,
        [role="tab"],
        summary,
        [onclick],
        .retro-sticker,
        .pixel-sticker,
        .retro-kitten,
        .retro-score-hud {
          cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' shape-rendering='crispEdges'%3E%3Crect x='6' y='2' width='4' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='4' width='2' height='8' fill='%230A0A0A'/%3E%3Crect x='6' y='4' width='4' height='8' fill='%23FFFFFF'/%3E%3Crect x='10' y='4' width='2' height='4' fill='%230A0A0A'/%3E%3Crect x='10' y='8' width='8' height='2' fill='%230A0A0A'/%3E%3Crect x='2' y='10' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='10' y='10' width='2' height='2' fill='%23FFFFFF'/%3E%3Crect x='12' y='10' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='14' y='10' width='2' height='2' fill='%23FFFFFF'/%3E%3Crect x='16' y='10' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='18' y='10' width='2' height='6' fill='%230A0A0A'/%3E%3Crect x='0' y='12' width='2' height='4' fill='%230A0A0A'/%3E%3Crect x='2' y='12' width='16' height='4' fill='%23FFFFFF'/%3E%3Crect x='2' y='16' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='16' width='12' height='2' fill='%23FFFFFF'/%3E%3Crect x='16' y='16' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='18' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='6' y='18' width='8' height='2' fill='%2316A36E'/%3E%3Crect x='14' y='18' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='4' y='20' width='12' height='2' fill='%230A0A0A'/%3E%3C/svg%3E") 6 2, pointer;
        }
        [data-breakable] {
          cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' shape-rendering='crispEdges'%3E%3Crect x='10' y='1' width='4' height='7' fill='%230A0A0A'/%3E%3Crect x='11' y='2' width='2' height='5' fill='%23D96CB3'/%3E%3Crect x='10' y='16' width='4' height='7' fill='%230A0A0A'/%3E%3Crect x='11' y='17' width='2' height='5' fill='%23D96CB3'/%3E%3Crect x='1' y='10' width='7' height='4' fill='%230A0A0A'/%3E%3Crect x='2' y='11' width='5' height='2' fill='%23D96CB3'/%3E%3Crect x='16' y='10' width='7' height='4' fill='%230A0A0A'/%3E%3Crect x='17' y='11' width='5' height='2' fill='%23D96CB3'/%3E%3Crect x='6' y='6' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='16' y='6' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='6' y='16' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='16' y='16' width='2' height='2' fill='%230A0A0A'/%3E%3Crect x='10' y='10' width='4' height='4' fill='%230A0A0A'/%3E%3Crect x='11' y='11' width='2' height='2' fill='%23D96CB3'/%3E%3C/svg%3E") 12 12, crosshair;
        }
        input,
        textarea,
        [contenteditable="true"] {
          cursor: text;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function readInitialMotion() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    } catch (_) {}
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  let motionOn = readInitialMotion();

  function isMotionOn() {
    return motionOn;
  }

  // =========================================================================
  // UPGRADE 1: Recolor Hardcoded Avatar Face (Blue -> Warm Arcade Yellow)
  // =========================================================================
  function floodFillAvatarFace(img) {
    if (!img || img.dataset.recolored === 'true') return;
    if (!img.naturalWidth || !img.naturalHeight) return;

    // Guard BEFORE mutating img.src to guarantee zero reload loops
    img.dataset.recolored = 'true';
    img.style.imageRendering = 'pixelated';

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, w, h);

    let imgData;
    try {
      imgData = ctx.getImageData(0, 0, w, h);
    } catch (_) {
      return;
    }

    const data = imgData.data;
    const maxY = Math.floor(h * 0.78);
    const centerX = Math.floor(w * 0.5);
    const startY = Math.floor(h * 0.42);

    function isStrongBlue(r, g, b) {
      return b > r + 40 && b > g + 15;
    }

    // Slight edge tolerance for anti-aliased blue pixels hugging black outlines
    function isFaceBlue(r, g, b) {
      if (b > r + 40 && b > g + 15) return true;
      if (b > 35 && b > r + 15 && b > g + 8) return true;
      return false;
    }

    // Locate starting blue face pixel near (w*0.5, h*0.42)
    let seedX = -1;
    let seedY = -1;
    const maxDy = Math.floor(h * 0.14);
    const maxDx = Math.floor(w * 0.10);

    outer: for (let dy = 0; dy <= maxDy; dy += 2) {
      const yCandidates = dy === 0 ? [startY] : [startY + dy, startY - dy];
      for (let yi = 0; yi < yCandidates.length; yi++) {
        const sy = yCandidates[yi];
        if (sy < 0 || sy >= maxY) continue;
        for (let dx = 0; dx <= maxDx; dx += 2) {
          const xCandidates = dx === 0 ? [centerX] : [centerX + dx, centerX - dx];
          for (let xi = 0; xi < xCandidates.length; xi++) {
            const sx = xCandidates[xi];
            if (sx < 0 || sx >= w) continue;
            const o = (sy * w + sx) * 4;
            if (data[o + 3] > 0 && isStrongBlue(data[o], data[o + 1], data[o + 2])) {
              seedX = sx;
              seedY = sy;
              break outer;
            }
          }
        }
      }
    }

    if (seedX < 0) return;

    // 4-way BFS flood-fill constrained strictly to y < h * 0.78
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const seedIdx = seedY * w + seedX;
    visited[seedIdx] = 1;
    queue[tail++] = seedIdx;

    let faceMinX = w;
    let faceMaxX = 0;
    let faceMinY = h;
    let faceMaxY = 0;

    while (head < tail) {
      const idx = queue[head++];
      const cx = idx % w;
      const cy = (idx - cx) / w;
      const o = idx * 4;
      const bVal = data[o + 2];

      if (cx < faceMinX) faceMinX = cx;
      if (cx > faceMaxX) faceMaxX = cx;
      if (cy < faceMinY) faceMinY = cy;
      if (cy > faceMaxY) faceMaxY = cy;

      // Replace face pixels with warm arcade yellow #FFD23F (255, 210, 63),
      // scaling brightness only on dark anti-aliased border pixels next to black outlines
      if (bVal >= 150) {
        data[o] = 255;
        data[o + 1] = 210;
        data[o + 2] = 63;
      } else {
        const scale = Math.min(1, bVal / 215);
        data[o] = Math.round(255 * scale);
        data[o + 1] = Math.round(210 * scale);
        data[o + 2] = Math.round(63 * scale);
      }

      // 4-way neighbors
      if (cx + 1 < w) {
        const n = idx + 1;
        if (!visited[n]) {
          const no = n * 4;
          if (data[no + 3] > 0 && isFaceBlue(data[no], data[no + 1], data[no + 2])) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
      if (cx - 1 >= 0) {
        const n = idx - 1;
        if (!visited[n]) {
          const no = n * 4;
          if (data[no + 3] > 0 && isFaceBlue(data[no], data[no + 1], data[no + 2])) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
      if (cy + 1 < maxY) {
        const n = idx + w;
        if (!visited[n]) {
          const no = n * 4;
          if (data[no + 3] > 0 && isFaceBlue(data[no], data[no + 1], data[no + 2])) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
      if (cy - 1 >= 0) {
        const n = idx - w;
        if (!visited[n]) {
          const no = n * 4;
          if (data[no + 3] > 0 && isFaceBlue(data[no], data[no + 1], data[no + 2])) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
    }

    // Soften & thin eyebrows using resolution-independent component detection
    softenAvatarEyebrows(data, w, faceMinX, faceMaxX, faceMinY, faceMaxY);

    ctx.putImageData(imgData, 0, 0);
    img.src = canvas.toDataURL('image/png');
  }

  function softenAvatarEyebrows(data, w, faceMinX, faceMaxX, faceMinY, faceMaxY) {
    if (faceMaxX <= faceMinX || faceMaxY <= faceMinY) return;

    const bw = faceMaxX - faceMinX + 1;
    const bh = faceMaxY - faceMinY + 1;
    const labels = new Int32Array(bw * bh);
    const cQueue = new Int32Array(bw * bh);
    const rawComps = [];
    let nextLabel = 1;

    function isDarkPixel(o) {
      return data[o + 3] > 0 && data[o] < 110 && data[o + 1] < 110 && data[o + 2] < 110;
    }

    // 4-way connected-component labeling for dark islands inside the yellow face box
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const li = y * bw + x;
        if (labels[li]) continue;
        const o = ((faceMinY + y) * w + (faceMinX + x)) * 4;
        if (!isDarkPixel(o)) continue;

        const id = nextLabel++;
        let ch = 0;
        let ct = 0;
        labels[li] = id;
        cQueue[ct++] = li;

        let minX = faceMinX + x;
        let maxX = minX;
        let minY = faceMinY + y;
        let maxY = minY;
        let count = 0;
        let touchesEdge = false;

        while (ch < ct) {
          const cur = cQueue[ch++];
          const lx = cur % bw;
          const ly = (cur - lx) / bw;
          const gx = faceMinX + lx;
          const gy = faceMinY + ly;
          count += 1;

          if (gx < minX) minX = gx;
          if (gx > maxX) maxX = gx;
          if (gy < minY) minY = gy;
          if (gy > maxY) maxY = gy;
          if (lx === 0 || lx === bw - 1 || ly === 0 || ly === bh - 1) {
            touchesEdge = true;
          }

          if (lx + 1 < bw) {
            const nli = cur + 1;
            if (!labels[nli] && isDarkPixel((gy * w + (gx + 1)) * 4)) {
              labels[nli] = id;
              cQueue[ct++] = nli;
            }
          }
          if (lx - 1 >= 0) {
            const nli = cur - 1;
            if (!labels[nli] && isDarkPixel((gy * w + (gx - 1)) * 4)) {
              labels[nli] = id;
              cQueue[ct++] = nli;
            }
          }
          if (ly + 1 < bh) {
            const nli = cur + bw;
            if (!labels[nli] && isDarkPixel(((gy + 1) * w + gx) * 4)) {
              labels[nli] = id;
              cQueue[ct++] = nli;
            }
          }
          if (ly - 1 >= 0) {
            const nli = cur - bw;
            if (!labels[nli] && isDarkPixel(((gy - 1) * w + gx) * 4)) {
              labels[nli] = id;
              cQueue[ct++] = nli;
            }
          }
        }

        rawComps.push({ id, ids: [id], count, minX, maxX, minY, maxY, touchesEdge });
      }
    }

    const edgeIds = new Set();
    const minCompPixels = Math.max(4, Math.floor(bw * bh * 0.0002));
    const interior = [];
    for (let i = 0; i < rawComps.length; i++) {
      const c = rawComps[i];
      if (c.touchesEdge) {
        edgeIds.add(c.id);
      } else if (c.count >= minCompPixels) {
        interior.push(c);
      }
    }

    // Merge diagonally touching interior pixel-art pieces (e.g. stepped brow tips & smile corners)
    const used = new Uint8Array(interior.length);
    const merged = [];
    function boxesTouch(a, b) {
      return a.minX <= b.maxX + 1 && a.maxX + 1 >= b.minX &&
             a.minY <= b.maxY + 1 && a.maxY + 1 >= b.minY;
    }

    for (let i = 0; i < interior.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const g = {
        ids: interior[i].ids.slice(),
        count: interior[i].count,
        minX: interior[i].minX,
        maxX: interior[i].maxX,
        minY: interior[i].minY,
        maxY: interior[i].maxY
      };
      let changed = true;
      while (changed) {
        changed = false;
        for (let j = 0; j < interior.length; j++) {
          if (used[j]) continue;
          if (boxesTouch(g, interior[j])) {
            used[j] = 1;
            g.count += interior[j].count;
            if (interior[j].minX < g.minX) g.minX = interior[j].minX;
            if (interior[j].maxX > g.maxX) g.maxX = interior[j].maxX;
            if (interior[j].minY < g.minY) g.minY = interior[j].minY;
            if (interior[j].maxY > g.maxY) g.maxY = interior[j].maxY;
            for (let k = 0; k < interior[j].ids.length; k++) {
              g.ids.push(interior[j].ids[k]);
            }
            changed = true;
          }
        }
      }
      g.width = g.maxX - g.minX + 1;
      g.height = g.maxY - g.minY + 1;
      g.cx = (g.minX + g.maxX) / 2;
      g.cy = (g.minY + g.maxY) / 2;
      merged.push(g);
    }

    // Safety guard: require all 6 facial features (2 brows, 2 eyes, 1 nose, 1 mouth)
    if (merged.length < 6) return;

    merged.sort((a, b) => a.cy - b.cy);
    const brows = merged.slice(0, 2).sort((a, b) => a.cx - b.cx);
    const eyes = merged.slice(2, 4).sort((a, b) => a.cx - b.cx);

    const midEyeX = (eyes[0].cx + eyes[1].cx) / 2;
    const lowerComps = merged.slice(4);
    const nose = lowerComps.find(c => Math.abs(c.cx - midEyeX) <= bw * 0.18) || lowerComps[0];
    if (!nose) return;

    const pxUnit = Math.max(1, nose.height);
    const pad = Math.round(pxUnit * 0.25);

    const eyeIds = new Set(eyes[0].ids.concat(eyes[1].ids));
    const browIds = new Set(brows[0].ids.concat(brows[1].ids));
    const eyeTopLimit = Math.min(eyes[0].minY, eyes[1].minY) - 1;

    // Erase original heavy eyebrows cleanly without touching eyes or outer hijab boundary
    for (let i = 0; i < brows.length; i++) {
      const brow = brows[i];
      const eMinX = Math.max(faceMinX + 1, brow.minX - pad);
      const eMaxX = Math.min(faceMaxX - 1, brow.maxX + pad);
      const eMinY = Math.max(faceMinY + 1, brow.minY - pad);
      const eMaxY = Math.min(faceMaxY - 1, brow.maxY + pad, eyeTopLimit);

      for (let gy = eMinY; gy <= eMaxY; gy++) {
        for (let gx = eMinX; gx <= eMaxX; gx++) {
          const li = (gy - faceMinY) * bw + (gx - faceMinX);
          const lbl = labels[li];
          if (edgeIds.has(lbl) || eyeIds.has(lbl)) continue;

          const o = (gy * w + gx) * 4;
          if (browIds.has(lbl) || data[o] < 235 || data[o + 1] < 190 || data[o + 2] > 95) {
            data[o] = 255;
            data[o + 1] = 210;
            data[o + 2] = 63;
          }
        }
      }
    }

    // Redraw thinner, softer, relaxed #0A0A0A pixel eyebrows above each eye
    const browH = Math.max(1, Math.round(pxUnit * 0.78));
    const tipW = Math.max(1, Math.round(pxUnit * 0.6));
    const tipDrop = Math.max(1, Math.round(browH * 0.32));
    const tipH = Math.max(1, Math.round(browH * 0.85));

    function drawBrowRect(rx, ry, rw, rh) {
      const x0 = Math.max(faceMinX + 1, rx);
      const x1 = Math.min(faceMaxX - 1, rx + rw - 1);
      const y0 = Math.max(faceMinY + 1, ry);
      const y1 = Math.min(faceMaxY - 1, ry + rh - 1, eyeTopLimit);
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const li = (gy - faceMinY) * bw + (gx - faceMinX);
          const lbl = labels[li];
          if (edgeIds.has(lbl) || eyeIds.has(lbl)) continue;
          const o = (gy * w + gx) * 4;
          data[o] = 10;
          data[o + 1] = 10;
          data[o + 2] = 10;
        }
      }
    }

    for (let i = 0; i < eyes.length; i++) {
      const eye = eyes[i];
      const isLeft = i === 0;
      const totalW = Math.max(eye.width, Math.round(eye.width * 1.55));
      const mainW = Math.max(1, totalW - tipW);
      const browY = Math.round(eye.minY - pxUnit * 2.0);

      if (isLeft) {
        const startX = Math.round(eye.cx - totalW * 0.54);
        // Subtle outer stepped tip on far LEFT edge only
        drawBrowRect(startX, browY + tipDrop, tipW, tipH);
        // Clean flat horizontal bar across inner/middle portion
        drawBrowRect(startX + tipW, browY, mainW, browH);
      } else {
        const endX = Math.round(eye.cx + totalW * 0.54);
        const startX = endX - totalW + 1;
        // Clean flat horizontal bar across inner/middle portion
        drawBrowRect(startX, browY, mainW, browH);
        // Subtle outer stepped tip on far RIGHT edge only
        drawBrowRect(startX + mainW, browY + tipDrop, tipW, tipH);
      }
    }
  }

  function initAvatarRecolor() {
    const imgs = document.querySelectorAll('#avatar-bubble-btn img');
    imgs.forEach(img => {
      if (img.dataset.recolored === 'true') return;
      img.style.imageRendering = 'pixelated';
      if (img.complete && img.naturalWidth > 0) {
        floodFillAvatarFace(img);
      } else {
        img.addEventListener('load', () => floodFillAvatarFace(img), { once: true });
      }
    });
  }

  // =========================================================================
  // UPGRADE 2: Arcade Score Counter Easter Egg (+1 on Shattered Words)
  // =========================================================================
  let score = 0;
  let scoreHudEl = null;
  let highScoreTimer = null;
  let confirmResetTimer = null;
  let awaitingReset = false;

  function readSavedScore() {
    try {
      const raw = parseInt(window.localStorage.getItem(SCORE_KEY) || '0', 10);
      return Number.isFinite(raw) && raw > 0 ? raw : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveScore(val) {
    try {
      if (val > 0) {
        window.localStorage.setItem(SCORE_KEY, String(val));
      } else {
        window.localStorage.removeItem(SCORE_KEY);
      }
    } catch (_) {}
  }

  function formatScore(val) {
    return 'SCORE: ' + String(val).padStart(3, '0');
  }

  function renderScoreHud() {
    if (!scoreHudEl) return;
    if (score <= 0) {
      scoreHudEl.classList.add('hidden');
      scoreHudEl.classList.remove('is-highscore', 'is-confirm');
      awaitingReset = false;
      return;
    }
    scoreHudEl.classList.remove('hidden');
    if (awaitingReset) {
      scoreHudEl.textContent = 'Reset score?';
      scoreHudEl.classList.add('is-confirm');
      scoreHudEl.classList.remove('is-highscore');
    } else {
      scoreHudEl.textContent = formatScore(score);
      scoreHudEl.classList.remove('is-confirm');
    }
  }

  function initScoreHud() {
    score = readSavedScore();
    const copyToast = document.getElementById('copy-toast');
    const barContainer = copyToast ? copyToast.parentElement : null;
    if (!barContainer) return;

    scoreHudEl = document.createElement('button');
    scoreHudEl.id = 'retro-score-hud';
    scoreHudEl.type = 'button';
    scoreHudEl.className = 'retro-score-hud hidden';
    scoreHudEl.title = 'Arcade break score — click to reset';
    barContainer.insertBefore(scoreHudEl, barContainer.firstChild);

    scoreHudEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (score <= 0) return;
      if (!awaitingReset) {
        awaitingReset = true;
        clearTimeout(highScoreTimer);
        renderScoreHud();
        clearTimeout(confirmResetTimer);
        confirmResetTimer = setTimeout(() => {
          awaitingReset = false;
          renderScoreHud();
        }, 2600);
      } else {
        clearTimeout(confirmResetTimer);
        clearTimeout(highScoreTimer);
        awaitingReset = false;
        score = 0;
        saveScore(0);
        renderScoreHud();
      }
    });

    renderScoreHud();
  }

  function spawnFloatingText(x, y, text, color) {
    if (!motionOn) return;
    const layer = ensureFxLayer();
    const el = document.createElement('span');
    el.className = 'retro-float-pop';
    el.textContent = text;
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y - 12) + 'px';
    el.style.color = color || '#16A36E';
    layer.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 680);
  }

  function incrementBreakScore(x, y) {
    score += 1;
    saveScore(score);
    awaitingReset = false;
    clearTimeout(confirmResetTimer);

    const plusColor = score % 2 === 1 ? '#16A36E' : '#D96CB3';
    spawnFloatingText(x, y, '+1', plusColor);

    if (!scoreHudEl) return;
    if (score === 10) {
      scoreHudEl.classList.remove('hidden', 'is-confirm');
      scoreHudEl.classList.add('is-highscore');
      scoreHudEl.textContent = 'HIGH SCORE! ★';
      clearTimeout(highScoreTimer);
      highScoreTimer = setTimeout(() => {
        if (!scoreHudEl) return;
        scoreHudEl.classList.remove('is-highscore');
        renderScoreHud();
      }, 1800);
    } else {
      clearTimeout(highScoreTimer);
      scoreHudEl.classList.remove('is-highscore');
      renderScoreHud();
    }
  }

  // =========================================================================
  // UPGRADE 3: Subtle Clickable 8-Bit Pixel Stickers (Crisp Inline SVGs)
  // =========================================================================
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const STICKER_SPRITES = {
    star: {
      size: 32,
      idle: true,
      label: '★',
      color: '#FFD23F',
      aria: 'Pixel star sticker',
      rects: [
        // Outline (#0A0A0A)
        [7, 0, 2, 1, '#0A0A0A'], [6, 1, 1, 2, '#0A0A0A'], [9, 1, 1, 2, '#0A0A0A'],
        [5, 3, 1, 2, '#0A0A0A'], [10, 3, 1, 2, '#0A0A0A'],
        [1, 5, 4, 1, '#0A0A0A'], [11, 5, 4, 1, '#0A0A0A'],
        [0, 6, 1, 1, '#0A0A0A'], [15, 6, 1, 1, '#0A0A0A'],
        [1, 7, 2, 1, '#0A0A0A'], [13, 7, 2, 1, '#0A0A0A'],
        [3, 8, 1, 2, '#0A0A0A'], [12, 8, 1, 2, '#0A0A0A'],
        [2, 10, 1, 3, '#0A0A0A'], [13, 10, 1, 3, '#0A0A0A'],
        [3, 13, 2, 1, '#0A0A0A'], [11, 13, 2, 1, '#0A0A0A'],
        [5, 12, 2, 1, '#0A0A0A'], [9, 12, 2, 1, '#0A0A0A'],
        [7, 11, 2, 1, '#0A0A0A'],
        // Gold fill (#FFD23F)
        [7, 1, 2, 4, '#FFD23F'], [6, 3, 4, 3, '#FFD23F'],
        [1, 6, 14, 1, '#FFD23F'], [3, 7, 10, 1, '#FFD23F'],
        [4, 8, 8, 3, '#FFD23F'], [3, 10, 4, 2, '#FFD23F'], [9, 10, 4, 2, '#FFD23F'],
        [3, 12, 2, 1, '#FFD23F'], [11, 12, 2, 1, '#FFD23F'],
        // Crisp highlight
        [7, 2, 1, 2, '#FFFFFF'], [5, 6, 2, 1, '#FFFFFF']
      ]
    },
    sparkles: {
      size: 32,
      idle: true,
      label: '✦',
      color: '#FFD23F',
      aria: 'Pixel sparkles sticker',
      rects: [
        // Main yellow 4-point star
        [5, 1, 2, 1, '#0A0A0A'], [4, 2, 1, 2, '#0A0A0A'], [7, 2, 1, 2, '#0A0A0A'],
        [3, 4, 1, 1, '#0A0A0A'], [8, 4, 1, 1, '#0A0A0A'],
        [1, 5, 2, 1, '#0A0A0A'], [9, 5, 2, 1, '#0A0A0A'],
        [0, 6, 1, 2, '#0A0A0A'], [11, 6, 1, 2, '#0A0A0A'],
        [1, 8, 2, 1, '#0A0A0A'], [9, 8, 2, 1, '#0A0A0A'],
        [3, 9, 1, 1, '#0A0A0A'], [8, 9, 1, 1, '#0A0A0A'],
        [4, 10, 1, 2, '#0A0A0A'], [7, 10, 1, 2, '#0A0A0A'],
        [5, 12, 2, 1, '#0A0A0A'],
        [5, 2, 2, 10, '#FFD23F'], [4, 4, 4, 6, '#FFD23F'], [1, 6, 10, 2, '#FFD23F'],
        [5, 5, 1, 1, '#FFFFFF'],
        // Magenta companion sparkle (top right)
        [12, 1, 2, 1, '#0A0A0A'], [11, 2, 4, 2, '#0A0A0A'], [12, 4, 2, 1, '#0A0A0A'],
        [12, 2, 2, 2, '#D96CB3'],
        // Cobalt companion sparkle (bottom right)
        [11, 11, 3, 1, '#0A0A0A'], [10, 12, 5, 2, '#0A0A0A'], [11, 14, 3, 1, '#0A0A0A'],
        [12, 12, 1, 2, '#1D6CF6'], [11, 12, 3, 1, '#1D6CF6']
      ]
    },
    laptop: {
      size: 36,
      idle: false,
      label: '</>',
      color: '#16A36E',
      aria: 'Pixel laptop sticker',
      rects: [
        // Screen outer frame (#0A0A0A)
        [2, 2, 12, 1, '#0A0A0A'], [1, 3, 1, 7, '#0A0A0A'], [14, 3, 1, 7, '#0A0A0A'],
        // Cobalt bezel
        [2, 3, 12, 7, '#1D6CF6'],
        // Dark terminal screen
        [3, 4, 10, 5, '#191B23'],
        // Mint code lines & yellow cursor
        [4, 5, 4, 1, '#16A36E'], [9, 5, 2, 1, '#D96CB3'],
        [4, 7, 6, 1, '#16A36E'], [11, 7, 1, 1, '#FFD23F'],
        // Keyboard base outline + silver deck
        [0, 10, 16, 1, '#0A0A0A'],
        [0, 11, 1, 2, '#0A0A0A'], [15, 11, 1, 2, '#0A0A0A'],
        [1, 13, 14, 1, '#0A0A0A'],
        [1, 11, 14, 2, '#E7E7F3'],
        [6, 12, 4, 1, '#8B5CF6']
      ]
    },
    apple: {
      size: 30,
      idle: false,
      label: 'crunch!',
      color: '#F43F5E',
      aria: 'Pixel apple sticker',
      rects: [
        // Stem + mint leaf
        [7, 1, 2, 3, '#0A0A0A'],
        [9, 1, 3, 1, '#0A0A0A'], [12, 2, 1, 1, '#0A0A0A'], [9, 3, 3, 1, '#0A0A0A'],
        [9, 2, 3, 1, '#16A36E'],
        // Apple outline
        [4, 4, 3, 1, '#0A0A0A'], [9, 4, 3, 1, '#0A0A0A'], [7, 5, 2, 1, '#0A0A0A'],
        [3, 5, 1, 1, '#0A0A0A'], [12, 5, 1, 1, '#0A0A0A'],
        [2, 6, 1, 5, '#0A0A0A'], [13, 6, 1, 5, '#0A0A0A'],
        [3, 11, 1, 2, '#0A0A0A'], [12, 11, 1, 2, '#0A0A0A'],
        [4, 13, 3, 1, '#0A0A0A'], [9, 13, 3, 1, '#0A0A0A'], [7, 12, 2, 1, '#0A0A0A'],
        // Coral-red fill (#F43F5E)
        [4, 5, 3, 8, '#F43F5E'], [9, 5, 3, 8, '#F43F5E'],
        [3, 6, 10, 5, '#F43F5E'], [7, 6, 2, 6, '#F43F5E'],
        // Crisp shine pixel
        [4, 7, 1, 2, '#FFFFFF'], [5, 6, 1, 1, '#FFFFFF']
      ]
    },
    trophy: {
      size: 34,
      idle: true,
      label: 'GOLD!',
      color: '#FFD23F',
      aria: 'Pixel trophy sticker',
      rects: [
        // Rim & cup outline
        [3, 1, 10, 1, '#0A0A0A'],
        [1, 2, 2, 1, '#0A0A0A'], [13, 2, 2, 1, '#0A0A0A'],
        [0, 3, 1, 3, '#0A0A0A'], [15, 3, 1, 3, '#0A0A0A'],
        [1, 6, 2, 1, '#0A0A0A'], [13, 6, 2, 1, '#0A0A0A'],
        [3, 2, 1, 6, '#0A0A0A'], [12, 2, 1, 6, '#0A0A0A'],
        [4, 8, 2, 1, '#0A0A0A'], [10, 8, 2, 1, '#0A0A0A'],
        [6, 9, 1, 3, '#0A0A0A'], [9, 9, 1, 3, '#0A0A0A'],
        [4, 12, 8, 1, '#0A0A0A'], [3, 13, 1, 2, '#0A0A0A'], [12, 13, 1, 2, '#0A0A0A'],
        [3, 15, 10, 1, '#0A0A0A'],
        // Gold fill (#FFD23F)
        [4, 2, 8, 6, '#FFD23F'], [6, 8, 4, 1, '#FFD23F'], [7, 9, 2, 3, '#FFD23F'],
        [1, 3, 2, 3, '#FFD23F'], [13, 3, 2, 3, '#FFD23F'],
        // Shine + base pedestal
        [5, 3, 1, 3, '#FFFFFF'],
        [4, 13, 8, 2, '#1D6CF6'], [6, 13, 4, 1, '#D96CB3']
      ]
    },
    book: {
      size: 32,
      idle: false,
      label: 'read!',
      color: '#D96CB3',
      aria: 'Pixel book sticker',
      rects: [
        // Book outer outline
        [2, 2, 12, 1, '#0A0A0A'],
        [1, 3, 1, 10, '#0A0A0A'], [14, 3, 1, 10, '#0A0A0A'],
        [2, 13, 12, 1, '#0A0A0A'],
        // Magenta cover
        [2, 3, 12, 7, '#D96CB3'],
        [2, 3, 2, 10, '#98367A'],
        // Title accent stripe on cover
        [5, 5, 7, 1, '#FFD23F'],
        [5, 7, 5, 1, '#FFFFFF'],
        // Cream pages edge
        [4, 10, 10, 1, '#0A0A0A'],
        [4, 11, 10, 2, '#FAF8FF'],
        // Cobalt bookmark ribbon
        [10, 11, 2, 4, '#1D6CF6'],
        [10, 14, 1, 1, '#0A0A0A'], [11, 14, 1, 1, '#0A0A0A']
      ]
    },
    cat: {
      size: 36,
      idle: false,
      label: 'meow',
      color: '#1D6CF6',
      aria: 'Pixel cat sticker',
      rects: [
        // Pointy ears
        [3, 2, 2, 2, '#0A0A0A'], [9, 2, 2, 2, '#0A0A0A'],
        [4, 3, 1, 1, '#D96CB3'], [9, 3, 1, 1, '#D96CB3'],
        // Head
        [2, 4, 10, 5, '#0A0A0A'],
        // Bright cobalt blue eyes
        [4, 5, 2, 2, '#1D6CF6'], [8, 5, 2, 2, '#1D6CF6'],
        [4, 5, 1, 1, '#FFFFFF'], [8, 5, 1, 1, '#FFFFFF'],
        // Tiny pink nose
        [6, 7, 2, 1, '#D96CB3'],
        // Sitting body + paws resting on footer edge
        [3, 9, 8, 6, '#0A0A0A'],
        [4, 14, 2, 1, '#E1E2ED'], [8, 14, 2, 1, '#E1E2ED'],
        // Curled pixel tail
        [11, 12, 2, 2, '#0A0A0A'], [13, 10, 2, 3, '#0A0A0A'], [12, 9, 2, 1, '#0A0A0A']
      ]
    }
  };

  function buildStickerSvg(sprite) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', String(sprite.size));
    svg.setAttribute('height', String(sprite.size));
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');

    sprite.rects.forEach(([x, y, w, h, fill]) => {
      const r = document.createElementNS(SVG_NS, 'rect');
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('width', String(w));
      r.setAttribute('height', String(h));
      r.setAttribute('fill', fill);
      svg.appendChild(r);
    });
    return svg;
  }

  function resolveStickerType(rawType) {
    if (rawType === 'award') {
      const params = new URLSearchParams(window.location.search);
      const slug = (params.get('project') || 'proveit').toLowerCase().trim();
      return slug === 'proveit' ? 'trophy' : 'star';
    }
    return STICKER_SPRITES[rawType] ? rawType : 'star';
  }

  function initStickers() {
    const hopTimers = new WeakMap();
    document.querySelectorAll('[data-sticker]').forEach(btn => {
      if (btn.dataset.stickerInit === '1') return;
      btn.dataset.stickerInit = '1';

      const type = resolveStickerType(btn.getAttribute('data-sticker'));
      const sprite = STICKER_SPRITES[type];
      const label = btn.getAttribute('data-sticker-label') || sprite.label;

      btn.classList.add('retro-sticker');
      if (sprite.idle) btn.classList.add('retro-sticker-idle');
      if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', sprite.aria);
      if (!btn.getAttribute('title')) btn.setAttribute('title', sprite.aria);

      btn.replaceChildren(buildStickerSvg(sprite));

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!motionOn) return;

        btn.classList.remove('retro-sticker-hop');
        void btn.offsetWidth;
        btn.classList.add('retro-sticker-hop');
        clearTimeout(hopTimers.get(btn));
        hopTimers.set(btn, setTimeout(() => {
          btn.classList.remove('retro-sticker-hop');
        }, 190));

        const rect = btn.getBoundingClientRect();
        const cx = e.clientX || (rect.left + rect.width / 2);
        const cy = e.clientY || (rect.top + rect.height / 2);

        spawnPixelBurst(cx, cy, 6, 130, STICKER_PALETTE);
        spawnFloatingText(cx, rect.top, label, sprite.color);
      });
    });
  }

  // =========================================================================
  // Upgrade 4: Strolling 3-Kitten Pixel Squad on footer#contact Top Ledge
  // =========================================================================
  const KITTEN_GREETINGS = ['meow!', 'purr~', 'mrrp!'];
  const KITTEN_CONFIGS = [
    {
      id: 'black',
      aria: 'Black pixel kitten',
      speed: 25,
      startRatio: 0.14,
      startDir: 1,
      startState: 'walk',
      greetingIndex: 0,
      labelColor: '#1D6CF6',
      colors: {
        outline: '#0A0A0A',
        body: '#0A0A0A',
        belly: '#0A0A0A',
        innerEar: '#D96CB3',
        paw: '#0A0A0A',
        pawShade: '#0A0A0A',
        eye: '#1D6CF6',
        blink: '#1D6CF6',
        nose: '#D96CB3',
        stripe: null,
        chest: null
      }
    },
    {
      id: 'white',
      aria: 'White pixel kitten',
      speed: 31,
      startRatio: 0.50,
      startDir: -1,
      startState: 'walk',
      greetingIndex: 1,
      labelColor: '#D96CB3',
      colors: {
        outline: '#0A0A0A',
        body: '#FFFFFF',
        belly: '#FAF8FF',
        innerEar: '#DEE2F4',
        paw: '#FAF8FF',
        pawShade: '#DEE2F4',
        eye: '#1D6CF6',
        blink: '#0A0A0A',
        nose: '#D96CB3',
        stripe: null,
        chest: null
      }
    },
    {
      id: 'orange',
      aria: 'Orange pixel kitten',
      speed: 27,
      startRatio: 0.80,
      startDir: -1,
      startState: 'sit',
      greetingIndex: 2,
      labelColor: '#FF9F1C',
      colors: {
        outline: '#0A0A0A',
        body: '#FF9F1C',
        belly: '#FF9F1C',
        innerEar: '#FFD23F',
        paw: '#FFD23F',
        pawShade: '#FFD23F',
        eye: '#1D6CF6',
        blink: '#0A0A0A',
        nose: '#D96CB3',
        stripe: '#FFD23F',
        chest: '#FFD23F'
      }
    }
  ];

  function buildKittenRects(c, frame) {
    const O = c.outline;
    const B = c.body;
    const BL = c.belly;
    const E = c.innerEar;
    const P = c.paw;
    const PS = c.pawShade;
    const EYE = c.eye;
    const NOSE = c.nose;
    const rects = [];

    if (frame === 'walkA' || frame === 'walkB') {
      // Pointy ears & 3/4 right-facing head (x = 8..15, y = 2..9)
      rects.push(
        [9, 2, 1, 1, O], [13, 2, 1, 1, O],
        [8, 3, 1, 1, O], [9, 3, 1, 1, E], [10, 3, 3, 1, O], [13, 3, 1, 1, E], [14, 3, 1, 1, O],
        [8, 4, 1, 5, O], [14, 4, 1, 1, O], [15, 5, 1, 4, O], [9, 9, 6, 1, O],
        [9, 4, 5, 1, B],
        [9, 5, 6, 4, B],
        [9, 8, 6, 1, BL]
      );
      if (c.stripe) {
        rects.push([11, 4, 1, 1, c.stripe]);
      }
      // Bright blue eyes & pink nose
      rects.push(
        [10, 6, 1, 2, EYE],
        [13, 6, 1, 2, EYE],
        [12, 7, 1, 1, NOSE]
      );

      // Horizontal body (x = 2..11, y = 8..13)
      rects.push(
        [3, 8, 6, 1, O],
        [2, 9, 1, 4, O],
        [11, 9, 1, 4, O],
        [3, 9, 8, 4, B],
        [4, 11, 6, 1, BL],
        [4, 12, 6, 1, PS === '#0A0A0A' ? B : PS],
        [3, 13, 8, 1, O]
      );
      if (c.stripe) {
        rects.push([5, 9, 1, 2, c.stripe], [7, 9, 1, 2, c.stripe]);
      }
      if (c.chest) {
        rects.push([10, 10, 1, 2, c.chest]);
      }

      if (frame === 'walkA') {
        // Tail raised by 1px
        rects.push(
          [1, 5, 1, 1, O],
          [0, 6, 1, 2, O], [1, 6, 1, 2, B], [2, 6, 1, 2, O],
          [1, 8, 1, 2, O], [2, 8, 1, 2, B]
        );
        // Stride open paws (flush on y = 15)
        rects.push(
          [2, 13, 1, 3, O], [3, 13, 1, 2, B], [3, 15, 1, 1, P], [4, 13, 1, 3, O],
          [5, 14, 1, 2, PS], [6, 14, 1, 2, O],
          [8, 14, 1, 2, O], [9, 14, 1, 2, PS],
          [10, 13, 1, 3, O], [11, 13, 1, 2, B], [11, 15, 1, 1, P], [12, 14, 1, 2, O]
        );
      } else {
        // Tail tip lowered by 1px
        rects.push(
          [0, 6, 2, 1, O],
          [0, 7, 1, 2, O], [1, 7, 1, 2, B], [2, 7, 1, 2, O],
          [1, 9, 1, 1, O], [2, 9, 1, 1, B]
        );
        // Stride closed paws shifted 1px (flush on y = 15)
        rects.push(
          [3, 13, 1, 3, O], [4, 13, 1, 2, B], [4, 15, 1, 1, P], [5, 13, 1, 3, O],
          [6, 14, 1, 2, PS],
          [7, 14, 1, 2, O], [8, 14, 1, 2, PS],
          [9, 13, 1, 3, O], [10, 13, 1, 2, B], [10, 15, 1, 1, P], [11, 13, 1, 3, O]
        );
      }
      return rects;
    }

    // Idle sitting frame ('sit' or 'sitBlink')
    // Head (x = 5..12, y = 2..8)
    rects.push(
      [6, 2, 1, 1, O], [10, 2, 1, 1, O],
      [5, 3, 1, 1, O], [6, 3, 1, 1, E], [7, 3, 3, 1, O], [10, 3, 1, 1, E], [11, 3, 1, 1, O],
      [5, 4, 1, 4, O], [11, 4, 1, 1, O], [12, 5, 1, 3, O],
      [6, 4, 5, 1, B],
      [6, 5, 6, 3, B],
      [6, 7, 6, 1, BL]
    );
    if (c.stripe) {
      rects.push([8, 4, 2, 1, c.stripe]);
    }
    if (frame === 'sitBlink') {
      rects.push(
        [7, 6, 1, 1, c.blink],
        [10, 6, 1, 1, c.blink],
        [9, 6, 1, 1, NOSE]
      );
    } else {
      rects.push(
        [7, 5, 1, 2, EYE],
        [10, 5, 1, 2, EYE],
        [9, 6, 1, 1, NOSE]
      );
    }

    // Upright sitting body (x = 4..12, y = 8..15, flush on y = 15)
    rects.push(
      [5, 8, 1, 1, O], [6, 8, 5, 1, B], [11, 8, 1, 1, O],
      [4, 9, 1, 6, O], [11, 9, 1, 1, O], [12, 10, 1, 6, O],
      [5, 9, 6, 1, B],
      [5, 10, 7, 4, B],
      [8, 11, 4, 2, BL],
      [5, 14, 2, 1, B], [7, 14, 1, 2, O],
      [8, 14, 2, 2, PS], [10, 14, 1, 2, O], [11, 14, 1, 2, P],
      [5, 15, 2, 1, O]
    );
    if (c.stripe) {
      rects.push([5, 10, 2, 1, c.stripe], [5, 12, 2, 1, c.stripe]);
    }
    if (c.chest) {
      rects.push([9, 9, 2, 2, c.chest]);
    }

    // Tucked curled tail at back/base (x = 1..4, y = 11..15)
    rects.push(
      [2, 11, 2, 1, O],
      [1, 12, 1, 2, O], [2, 12, 1, 2, B], [3, 12, 1, 1, O],
      [3, 13, 1, 2, B],
      [2, 14, 1, 1, O],
      [2, 15, 3, 1, O]
    );

    return rects;
  }

  function buildKittenSvg(colors, frame) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '34');
    svg.setAttribute('height', '34');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');

    buildKittenRects(colors, frame).forEach(([x, y, w, h, fill]) => {
      const r = document.createElementNS(SVG_NS, 'rect');
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('width', String(w));
      r.setAttribute('height', String(h));
      r.setAttribute('fill', fill);
      svg.appendChild(r);
    });
    return svg;
  }

  let kittenLedge = null;
  let kittens = [];
  let kittenRafId = null;
  let kittenLastTick = 0;

  function getKittenBounds() {
    const width = kittenLedge ? kittenLedge.clientWidth : window.innerWidth;
    const minX = 8;
    const maxX = Math.max(minX, width - 42);
    return { minX, maxX };
  }

  function applyKittenTransform(k) {
    k.el.style.transform = `translateX(${Math.round(k.x)}px) scaleX(${k.dir})`;
  }

  function setKittenFrame(k, frameName) {
    if (k.currentFrame === frameName) return;
    k.currentFrame = frameName;
    k.body.replaceChildren(k.frames[frameName]);
  }

  function layoutKittensIdle() {
    if (!kittens.length) return;
    const { minX, maxX } = getKittenBounds();
    const startX = Math.min(24, maxX);
    const gap = maxX - startX >= 84 ? 42 : Math.max(36, Math.floor((maxX - startX) / 2));
    kittens.forEach((k, idx) => {
      k.x = Math.min(maxX, Math.max(minX, startX + idx * gap));
      k.dir = 1;
      k.state = 'sit';
      k.blinking = false;
      setKittenFrame(k, 'sit');
      applyKittenTransform(k);
    });
  }

  function stopKittenPatrol() {
    if (kittenRafId !== null) {
      cancelAnimationFrame(kittenRafId);
      kittenRafId = null;
    }
    kittenLastTick = 0;
  }

  function tickKittens(now) {
    if (!motionOn || !kittens.length || !kittenLedge || !kittenLedge.isConnected) {
      stopKittenPatrol();
      return;
    }

    if (!kittenLastTick) kittenLastTick = now;
    const dtMs = Math.min(now - kittenLastTick, 64);
    const dt = dtMs / 1000;
    kittenLastTick = now;

    const { minX, maxX } = getKittenBounds();

    for (let i = 0; i < kittens.length; i++) {
      const k = kittens[i];

      if (k.hovered) {
        setKittenFrame(k, 'sit');
        continue;
      }

      if (now >= k.stateUntil) {
        if (k.state === 'walk') {
          k.state = 'sit';
          k.stateUntil = now + 2000 + Math.random() * 2000;
          k.nextBlinkAt = now + 1100 + Math.random() * 1800;
          k.blinking = false;
          setKittenFrame(k, 'sit');
        } else {
          k.state = 'walk';
          k.stateUntil = now + 4000 + Math.random() * 5000;
          if (Math.random() < 0.35) k.dir = -k.dir;
          k.walkClock = 0;
          k.walkStep = 0;
          setKittenFrame(k, 'walkA');
        }
      }

      if (k.state === 'walk') {
        if (maxX > minX) {
          k.x += k.dir * k.speed * dt;
          if (k.x <= minX) {
            k.x = minX;
            k.dir = 1;
          } else if (k.x >= maxX) {
            k.x = maxX;
            k.dir = -1;
          }
          applyKittenTransform(k);
        }

        k.walkClock += dtMs;
        if (k.walkClock >= 260) {
          k.walkClock -= 260;
          k.walkStep = 1 - k.walkStep;
          setKittenFrame(k, k.walkStep === 0 ? 'walkA' : 'walkB');
        }
      } else {
        if (k.blinking) {
          if (now >= k.blinkUntil) {
            k.blinking = false;
            k.nextBlinkAt = now + 2400 + Math.random() * 2600;
            setKittenFrame(k, 'sit');
          }
        } else if (now >= k.nextBlinkAt) {
          k.blinking = true;
          k.blinkUntil = now + 140;
          setKittenFrame(k, 'sitBlink');
        }
      }
    }

    kittenRafId = requestAnimationFrame(tickKittens);
  }

  function syncKittenMotion() {
    if (!kittens.length) return;
    if (!motionOn) {
      stopKittenPatrol();
      layoutKittensIdle();
      return;
    }

    if (kittenRafId === null) {
      const now = performance.now();
      const { minX, maxX } = getKittenBounds();
      kittens.forEach((k, idx) => {
        k.x = Math.min(maxX, Math.max(minX, k.x));
        if (k.state === 'sit' && !k.hovered) {
          k.state = idx === 2 ? 'sit' : 'walk';
          k.stateUntil = now + (k.state === 'walk' ? 4000 + Math.random() * 4500 : 1800 + Math.random() * 1800);
        }
        k.nextBlinkAt = now + 1800 + Math.random() * 2200;
        k.blinking = false;
        setKittenFrame(k, k.hovered || k.state === 'sit' ? 'sit' : (k.walkStep === 0 ? 'walkA' : 'walkB'));
        applyKittenTransform(k);
      });
      kittenLastTick = 0;
      kittenRafId = requestAnimationFrame(tickKittens);
    }
  }

  function initFooterKittens() {
    const footer = document.querySelector('footer#contact');
    if (!footer || footer.querySelector('.retro-kitten-ledge')) return;

    // Remove any legacy static footer cat sticker so only the 3-kitten squad stands on the ledge
    footer.querySelectorAll('[data-sticker="cat"]').forEach(el => el.remove());

    const ledge = document.createElement('div');
    ledge.className = 'retro-kitten-ledge';
    ledge.setAttribute('aria-label', 'Pixel kittens strolling on footer ledge');
    footer.appendChild(ledge);
    kittenLedge = ledge;

    const { minX, maxX } = getKittenBounds();
    const usable = Math.max(0, maxX - minX);
    const now = performance.now();

    kittens = KITTEN_CONFIGS.map((cfg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'retro-kitten';
      btn.setAttribute('aria-label', cfg.aria);
      btn.setAttribute('title', cfg.aria);

      const body = document.createElement('span');
      body.className = 'retro-kitten-body';
      btn.appendChild(body);

      const frames = {
        walkA: buildKittenSvg(cfg.colors, 'walkA'),
        walkB: buildKittenSvg(cfg.colors, 'walkB'),
        sit: buildKittenSvg(cfg.colors, 'sit'),
        sitBlink: buildKittenSvg(cfg.colors, 'sitBlink')
      };

      const startX = Math.min(maxX, Math.max(minX, minX + usable * cfg.startRatio));
      const k = {
        id: cfg.id,
        el: btn,
        body,
        frames,
        currentFrame: '',
        x: startX,
        dir: cfg.startDir,
        speed: cfg.speed,
        state: cfg.startState,
        stateUntil: now + (cfg.startState === 'walk' ? 4000 + Math.random() * 5000 : 2000 + Math.random() * 2000),
        walkClock: Math.random() * 220,
        walkStep: 0,
        hovered: false,
        blinking: false,
        blinkUntil: 0,
        nextBlinkAt: now + 2000 + Math.random() * 2400,
        greetingIdx: cfg.greetingIndex,
        labelColor: cfg.labelColor,
        hopTimer: null
      };

      setKittenFrame(k, k.state === 'walk' ? 'walkA' : 'sit');
      applyKittenTransform(k);

      btn.addEventListener('mouseenter', () => {
        k.hovered = true;
        k.blinking = false;
        setKittenFrame(k, 'sit');
      });

      btn.addEventListener('mouseleave', () => {
        k.hovered = false;
        if (!motionOn) {
          setKittenFrame(k, 'sit');
          return;
        }
        k.state = 'walk';
        k.stateUntil = performance.now() + 4000 + Math.random() * 5000;
        setKittenFrame(k, k.walkStep === 0 ? 'walkA' : 'walkB');
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!motionOn) return;

        body.classList.remove('retro-kitten-hop');
        void body.offsetWidth;
        body.classList.add('retro-kitten-hop');
        clearTimeout(k.hopTimer);
        k.hopTimer = setTimeout(() => {
          body.classList.remove('retro-kitten-hop');
        }, 190);

        const rect = btn.getBoundingClientRect();
        const cx = e.clientX || (rect.left + rect.width / 2);
        const cy = e.clientY || (rect.top + rect.height / 2);
        const label = KITTEN_GREETINGS[k.greetingIdx % KITTEN_GREETINGS.length];
        k.greetingIdx += 1;

        spawnPixelBurst(cx, cy, 6, 130, STICKER_PALETTE);
        spawnFloatingText(cx, rect.top, label, k.labelColor);
      });

      ledge.appendChild(btn);
      return k;
    });

    window.addEventListener('resize', () => {
      if (!kittens.length) return;
      if (!motionOn) {
        layoutKittensIdle();
        return;
      }
      const bounds = getKittenBounds();
      kittens.forEach(k => {
        k.x = Math.min(bounds.maxX, Math.max(bounds.minX, k.x));
        applyKittenTransform(k);
      });
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        kittenLastTick = 0;
      }
    });

    syncKittenMotion();
  }

  // =========================================================================
  // Lightweight particle + shard RAF engine (auto-idles when empty)
  // =========================================================================
  let fxLayer = null;
  let particles = [];
  let rafId = null;

  function ensureFxLayer() {
    if (fxLayer && fxLayer.isConnected) return fxLayer;
    fxLayer = document.createElement('div');
    fxLayer.id = 'retro-fx-layer';
    fxLayer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fxLayer);
    return fxLayer;
  }

  function clearAllParticles() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    particles.forEach(p => {
      if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    });
    particles = [];
    if (fxLayer) {
      fxLayer.querySelectorAll('.retro-float-pop').forEach(n => n.remove());
    }
  }

  function tickParticles(now) {
    const remaining = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const elapsed = now - p.start;
      if (elapsed >= p.life) {
        if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
        continue;
      }
      const dt = Math.min((now - p.last) / 1000, 0.05);
      p.last = now;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const progress = elapsed / p.life;
      const opacity = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;

      if (p.rot !== 0) {
        p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${Math.round(p.rot)}deg)`;
      } else {
        p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      }
      p.el.style.opacity = opacity.toFixed(2);
      remaining.push(p);
    }
    particles = remaining;
    if (particles.length > 0) {
      rafId = requestAnimationFrame(tickParticles);
    } else {
      rafId = null;
    }
  }

  function startLoop() {
    if (rafId === null && particles.length > 0) {
      rafId = requestAnimationFrame(tickParticles);
    }
  }

  function spawnPixelBurst(x, y, count, spread, customPalette) {
    if (!motionOn) return;
    const layer = ensureFxLayer();
    const now = performance.now();
    const burstCount = count || 9;
    const baseSpeed = spread || 155;
    const colors = customPalette || PALETTE;

    for (let i = 0; i < burstCount; i++) {
      const size = 4 + Math.floor(Math.random() * 4);
      const el = document.createElement('span');
      el.className = 'retro-pixel';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.backgroundColor = colors[i % colors.length];

      const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.55;
      const speed = baseSpeed * (0.55 + Math.random() * 0.65);
      const startX = x - size / 2;
      const startY = y - size / 2;

      el.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
      layer.appendChild(el);

      particles.push({
        el,
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 95,
        gravity: 560,
        rot: 0,
        vrot: 0,
        start: now,
        last: now,
        life: 480 + Math.random() * 140
      });
    }
    startLoop();
  }

  // =========================================================================
  // Cancellable Retro Terminal Typing Engine
  // =========================================================================
  let terminalRunId = 0;
  let terminalTimers = [];
  let lastCmdText = '';
  let lastOutText = '';

  function cancelTerminalTyping() {
    terminalRunId += 1;
    terminalTimers.forEach(id => clearTimeout(id));
    terminalTimers = [];
  }

  function setTerminalImmediate(cmdText, outText) {
    const cmdEl = document.getElementById('insp-cmd');
    const outEl = document.getElementById('insp-out');
    if (cmdEl && typeof cmdText === 'string') cmdEl.textContent = cmdText;
    if (outEl && typeof outText === 'string') outEl.textContent = outText;
  }

  function renderTypedLine(el, text, showCursor) {
    if (!el) return;
    el.textContent = text;
    if (showCursor) {
      const cursor = document.createElement('span');
      cursor.className = 'retro-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      cursor.textContent = '█';
      el.appendChild(cursor);
    }
  }

  function typeTerminal(cmdText, outText, options) {
    const cmdEl = document.getElementById('insp-cmd');
    const outEl = document.getElementById('insp-out');
    if (!cmdEl || !outEl) return;

    const finalCmd = typeof cmdText === 'string' ? cmdText : (cmdEl.textContent || '').replace(/█$/, '');
    const finalOut = typeof outText === 'string' ? outText : (outEl.textContent || '').replace(/█$/, '');
    lastCmdText = finalCmd;
    lastOutText = finalOut;

    cancelTerminalTyping();

    if (!motionOn) {
      setTerminalImmediate(finalCmd, finalOut);
      return;
    }

    const runId = terminalRunId;
    const preOut = options && options.preOut ? options.preOut : null;
    const preDelay = options && options.preDelay ? options.preDelay : 340;

    let cmdIdx = 0;
    let outIdx = 0;

    renderTypedLine(cmdEl, '', true);
    outEl.textContent = '';

    function stepCmd() {
      if (runId !== terminalRunId) return;
      cmdIdx += 1;
      renderTypedLine(cmdEl, finalCmd.slice(0, cmdIdx), true);
      if (cmdIdx < finalCmd.length) {
        terminalTimers.push(setTimeout(stepCmd, 14));
      } else {
        cmdEl.textContent = finalCmd;
        if (preOut) {
          renderTypedLine(outEl, preOut, true);
          terminalTimers.push(setTimeout(startOut, preDelay));
        } else {
          terminalTimers.push(setTimeout(startOut, 80));
        }
      }
    }

    function startOut() {
      if (runId !== terminalRunId) return;
      outIdx = 0;
      stepOut();
    }

    function stepOut() {
      if (runId !== terminalRunId) return;
      outIdx += 1;
      renderTypedLine(outEl, finalOut.slice(0, outIdx), true);
      if (outIdx < finalOut.length) {
        terminalTimers.push(setTimeout(stepOut, 11));
      }
    }

    stepCmd();
  }

  const breakableTimers = new WeakMap();

  function restoreBreakablesImmediately() {
    document.querySelectorAll('[data-breakable]').forEach(el => {
      const t = breakableTimers.get(el);
      if (t) {
        clearTimeout(t.restore);
        clearTimeout(t.flash);
      }
      el.style.visibility = '';
      el.classList.remove('retro-pop-in');
      delete el.dataset.breaking;
    });
  }

  function applyMotionState(persist) {
    document.documentElement.setAttribute('data-motion', motionOn ? 'on' : 'off');
    document.documentElement.classList.toggle('motion-off', !motionOn);

    const filmstrip = document.getElementById('journey-filmstrip');
    if (filmstrip) {
      filmstrip.classList.toggle('filmstrip-paused', !motionOn);
    }

    const motionBtn = document.getElementById('motion-toggle');
    if (motionBtn) {
      motionBtn.textContent = motionOn ? '(Motion: on)' : '(Motion: off)';
      motionBtn.setAttribute('aria-pressed', String(motionOn));
    }

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, motionOn ? 'on' : 'off');
      } catch (_) {}
    }

    if (!motionOn) {
      clearAllParticles();
      restoreBreakablesImmediately();
      cancelTerminalTyping();
      if (lastCmdText || lastOutText) {
        setTerminalImmediate(lastCmdText, lastOutText);
      }
    }

    syncKittenMotion();
  }

  function enhanceProjectRows() {
    const rows = document.querySelectorAll('.build-row, .archive-item');
    rows.forEach(row => {
      const heading = row.querySelector('.font-headline');
      if (!heading || heading.querySelector('.retro-row-arrow')) return;
      const arrow = document.createElement('span');
      arrow.className = 'retro-row-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      heading.appendChild(arrow);
    });
  }

  function enhanceCrtAndGlitch() {
    const inspCmd = document.getElementById('insp-cmd');
    if (inspCmd && inspCmd.parentElement) {
      inspCmd.parentElement.classList.add('retro-crt');
    }
    const avatarBtn = document.getElementById('avatar-bubble-btn');
    if (avatarBtn) {
      const badgeCard = avatarBtn.closest('article');
      if (badgeCard) badgeCard.classList.add('retro-crt');
    }

    const glitchTargets = new Set();
    document.querySelectorAll(
      'header a.font-pixel, [data-component-type="badge"], .build-badge, #cs-badge'
    ).forEach(el => glitchTargets.add(el));

    const glitchTimers = new WeakMap();
    glitchTargets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        if (!motionOn) return;
        el.classList.remove('retro-glitch');
        void el.offsetWidth;
        el.classList.add('retro-glitch');
        clearTimeout(glitchTimers.get(el));
        glitchTimers.set(el, setTimeout(() => {
          el.classList.remove('retro-glitch');
        }, 130));
      });
    });
  }

  function shatterElement(el, event) {
    if (!motionOn || el.dataset.breaking === '1') return;
    const text = (el.textContent || '').trim();
    if (!text) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    el.dataset.breaking = '1';
    const cs = window.getComputedStyle(el);
    const layer = ensureFxLayer();
    const now = performance.now();

    el.style.visibility = 'hidden';

    const chars = Array.from(text);
    const charStep = rect.width / Math.max(chars.length, 1);

    chars.forEach((ch, idx) => {
      if (!ch.trim()) return;
      const shard = document.createElement('span');
      shard.className = 'retro-shard';
      shard.textContent = ch;
      shard.style.fontFamily = cs.fontFamily;
      shard.style.fontSize = cs.fontSize;
      shard.style.fontWeight = cs.fontWeight;
      shard.style.letterSpacing = cs.letterSpacing;
      shard.style.color = idx % 3 === 0 ? PALETTE[idx % (PALETTE.length - 1)] : cs.color;

      const sx = rect.left + idx * charStep;
      const sy = rect.top + (rect.height - parseFloat(cs.fontSize)) * 0.2;
      shard.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
      layer.appendChild(shard);

      const centerOffset = (idx + 0.5) / chars.length - 0.5;
      particles.push({
        el: shard,
        x: sx,
        y: sy,
        vx: centerOffset * 240 + (Math.random() - 0.5) * 90,
        vy: -130 - Math.random() * 140,
        gravity: 720,
        rot: 0,
        vrot: (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 200),
        start: now,
        last: now,
        life: 780 + Math.random() * 120
      });
    });

    const popX = (event && event.clientX) ? event.clientX : (rect.left + rect.width / 2);
    const popY = (event && event.clientY) ? event.clientY : (rect.top + rect.height / 2);
    spawnPixelBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12, 195);
    incrementBreakScore(popX, popY);
    startLoop();

    const restoreTimer = setTimeout(() => {
      el.style.visibility = '';
      el.classList.remove('retro-pop-in');
      void el.offsetWidth;
      el.classList.add('retro-pop-in');
      const flashTimer = setTimeout(() => {
        el.classList.remove('retro-pop-in');
        delete el.dataset.breaking;
      }, 240);
      breakableTimers.set(el, { restore: restoreTimer, flash: flashTimer });
    }, 900);

    breakableTimers.set(el, { restore: restoreTimer, flash: null });
  }

  function bindBreakablesAndBursts() {
    document.querySelectorAll('[data-breakable]').forEach(el => {
      if (!el.getAttribute('title')) {
        el.setAttribute('title', 'Click to break');
      }
      el.addEventListener('click', (e) => {
        shatterElement(el, e);
      });
    });

    document.addEventListener('click', (e) => {
      if (!motionOn) return;
      const target = e.target;
      if (!target || !target.closest) return;

      // Breakables, inline stickers, strolling kittens, and the score HUD handle their own FX
      if (
        target.closest('[data-breakable]') ||
        target.closest('[data-sticker]') ||
        target.closest('.retro-kitten') ||
        target.closest('#retro-score-hud')
      ) {
        return;
      }

      const avatarBtn = target.closest('#avatar-bubble-btn');
      if (avatarBtn) {
        const rect = avatarBtn.getBoundingClientRect();
        const cx = e.clientX || (rect.left + rect.width / 2);
        const cy = e.clientY || (rect.top + rect.height / 2);
        spawnPixelBurst(cx, cy, 6, 155);
        return;
      }

      // Trigger compact 5-6 pixel burst ONLY on interactive/playful targets (no burst on whitespace/text)
      const interactive = target.closest('button, .role-fit-btn, .pixel-sticker');
      if (!interactive) return;

      const rect = interactive.getBoundingClientRect();
      const cx = e.clientX || (rect.left + rect.width / 2);
      const cy = e.clientY || (rect.top + rect.height / 2);
      const count = 5 + Math.floor(Math.random() * 2);
      spawnPixelBurst(cx, cy, count, 135);
    });
  }

  window.RetroFX = {
    isMotionOn,
    typeTerminal,
    spawnPixelBurst
  };

  injectStyles();
  applyMotionState(false);

  function init() {
    applyMotionState(false);

    // Upgrade 1: Always recolor avatar face to warm yellow (even when motion is off)
    initAvatarRecolor();

    const motionBtn = document.getElementById('motion-toggle');
    if (motionBtn && !motionBtn.dataset.retroBound) {
      motionBtn.dataset.retroBound = '1';
      motionBtn.addEventListener('click', () => {
        motionOn = !motionOn;
        applyMotionState(true);
      });
    }

    enhanceProjectRows();
    enhanceCrtAndGlitch();
    initScoreHud();
    initFooterKittens();
    initStickers();
    bindBreakablesAndBursts();

    const inspCmd = document.getElementById('insp-cmd');
    const inspOut = document.getElementById('insp-out');
    if (inspCmd && inspOut) {
      typeTerminal(inspCmd.textContent.trim(), inspOut.textContent.trim());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
