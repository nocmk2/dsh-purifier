/**
 * Deterministic 24-second (8-beat) timeline, sweet-spot oblique macro camera
 * trajectory, loop-seam envelope, and full-feature UI state for dsh-purifier.
 *
 * Pure functions only: same `t` always produces identical output.
 */

export const DURATION = 24.0;
export const FPS = 24;
export const TOTAL_FRAMES = DURATION * FPS; // 576
export const SCREEN_W = 1280;
export const SCREEN_H = 800;
export const ACCENT = '#4176e6';

export const TEST_KEYFRAMES = [
  {
    id: 1,
    t: 2.25,
    label: 'Beat 1 · Vibrancy Sidebar, BrandBot & Mini-Rail AI Summary',
    focusDesc: 'Two-stop 40px mini rail, workspace directory & hover AI summary card',
  },
  {
    id: 2,
    t: 4.65,
    label: 'Beat 2 · Command Deck (⌘⇧K)',
    focusDesc: 'Grouped fuzzy search across live sessions and shell actions',
  },
  {
    id: 3,
    t: 7.85,
    label: 'Beat 3 · Blank Hero, 3 Purifier Modes & Flat Effort Slider',
    focusDesc: 'Clean blank-session hero, Protoss/Zerg/Terran marks & flat Effort slider',
  },
  {
    id: 4,
    t: 10.65,
    label: 'Beat 4 · 20px Composer, ! Console, Focus Light & Tab Completion',
    focusDesc: '1px top focus light, settled !npm run ci console, ghost Tab & YOLO On',
  },
  {
    id: 5,
    t: 13.50,
    label: 'Beat 5 · Purifier Core (Terran) Board, Fleet DAG & Approval Note',
    focusDesc: 'Live Terran board, curved Fleet DAG graph & plain-language approval note',
  },
  {
    id: 6,
    t: 16.60,
    label: 'Beat 6 · /side Split-Pane Fork & Next-Prompt Stepped Tab',
    focusDesc: 'Right-pane /side conversation fork alongside Next-Prompt stepped folder tab',
  },
  {
    id: 7,
    t: 19.50,
    label: 'Beat 7 · Modal Vim: Folded NORMAL Shelf, TEXT Frame & HINT Badges',
    focusDesc: '36px NORMAL shelf, character-level TEXT selection frame & amber HINT badges',
  },
  {
    id: 8,
    t: 22.35,
    label: 'Beat 8 · Searchable Settings → Purifier & Cross-Agent Importer',
    focusDesc: '41 live-clamped knobs, 6-petal settings mark & multi-agent session importer',
  },
];

export function clamp(x, min, max) {
  return Math.max(min, Math.min(max, x));
}

export function lerp(a, b, u) {
  return a + (b - a) * u;
}

export function smoothstep(edge0, edge1, x) {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

export function wrapTime(t) {
  return ((t % DURATION) + DURATION) % DURATION;
}

// Sweet-spot oblique macro camera beats in 1280x800 screen coordinates (top-down).
// Start (t=0) and end (t=24) match identically so the loop seam is invisible.
const CAMERA_BEATS = [
  { t: 0.0, lookX: 280, lookY: 230, focusX: 230, focusY: 210, dist: 820, elev: 69.0, azim: -8.0 },
  { t: 1.05, lookX: 280, lookY: 230, focusX: 230, focusY: 210, dist: 820, elev: 69.0, azim: -8.0 },
  { t: 1.60, lookX: 345, lookY: 310, focusX: 365, focusY: 295, dist: 850, elev: 69.0, azim: -7.8 },
  { t: 2.75, lookX: 350, lookY: 312, focusX: 370, focusY: 298, dist: 850, elev: 69.1, azim: -7.8 },
  { t: 3.45, lookX: 695, lookY: 295, focusX: 725, focusY: 255, dist: 845, elev: 69.0, azim: -8.0 },
  { t: 5.65, lookX: 700, lookY: 298, focusX: 730, focusY: 258, dist: 845, elev: 69.1, azim: -7.9 },
  { t: 6.35, lookX: 775, lookY: 340, focusX: 770, focusY: 325, dist: 945, elev: 69.2, azim: -7.6 },
  { t: 8.70, lookX: 780, lookY: 345, focusX: 775, focusY: 328, dist: 945, elev: 69.2, azim: -7.5 },
  { t: 9.35, lookX: 715, lookY: 605, focusX: 675, focusY: 635, dist: 820, elev: 68.8, azim: -7.8 },
  { t: 11.70, lookX: 720, lookY: 608, focusX: 680, focusY: 635, dist: 820, elev: 68.9, azim: -7.7 },
  { t: 12.35, lookX: 765, lookY: 335, focusX: 805, focusY: 315, dist: 1035, elev: 69.0, azim: -7.2 },
  { t: 13.95, lookX: 770, lookY: 340, focusX: 810, focusY: 320, dist: 1035, elev: 69.1, azim: -7.2 },
  { t: 14.35, lookX: 810, lookY: 385, focusX: 840, focusY: 365, dist: 965, elev: 69.1, azim: -7.3 },
  { t: 14.95, lookX: 810, lookY: 390, focusX: 840, focusY: 370, dist: 965, elev: 69.1, azim: -7.3 },
  { t: 15.55, lookX: 812, lookY: 515, focusX: 805, focusY: 520, dist: 1110, elev: 68.9, azim: -7.5 },
  { t: 17.65, lookX: 816, lookY: 518, focusX: 808, focusY: 522, dist: 1110, elev: 69.0, azim: -7.5 },
  { t: 18.35, lookX: 705, lookY: 580, focusX: 685, focusY: 555, dist: 880, elev: 69.3, azim: -7.6 },
  { t: 20.50, lookX: 708, lookY: 578, focusX: 688, focusY: 555, dist: 882, elev: 69.3, azim: -7.6 },
  { t: 21.15, lookX: 725, lookY: 390, focusX: 725, focusY: 375, dist: 965, elev: 69.2, azim: -7.6 },
  { t: 23.25, lookX: 730, lookY: 395, focusX: 730, focusY: 380, dist: 965, elev: 69.2, azim: -7.7 },
  { t: 24.0, lookX: 280, lookY: 230, focusX: 230, focusY: 210, dist: 820, elev: 69.0, azim: -8.0 },
];

export function evalCameraBeats(tau) {
  for (let i = 0; i < CAMERA_BEATS.length - 1; i++) {
    const a = CAMERA_BEATS[i];
    const b = CAMERA_BEATS[i + 1];
    if (tau >= a.t && tau <= b.t) {
      const s = smoothstep(a.t, b.t, tau);
      return {
        lookX: lerp(a.lookX, b.lookX, s),
        lookY: lerp(a.lookY, b.lookY, s),
        focusX: lerp(a.focusX, b.focusX, s),
        focusY: lerp(a.focusY, b.focusY, s),
        dist: lerp(a.dist, b.dist, s),
        elev: lerp(a.elev, b.elev, s),
        azim: lerp(a.azim, b.azim, s),
      };
    }
  }
  return { ...CAMERA_BEATS[0] };
}

/**
 * Gentle cinematic loop seam: softens exposure to 32% and widens DoF by 2.8x
 * across loop wrap (last ~0.58s and first ~0.48s) so state resets cleanly.
 */
export function seamAt(t) {
  const tau = wrapTime(t);
  let u = 1.0;
  if (tau < 0.48) {
    u = smoothstep(0.0, 0.48, tau);
  } else if (tau > 23.42) {
    u = 1.0 - smoothstep(23.42, 24.0, tau);
  }
  return {
    seamOpen: u,
    exposureMul: lerp(0.32, 1.0, u),
    dofMul: lerp(2.8, 1.0, u),
  };
}

/**
 * Pure periodic camera function shotAt(t).
 */
export function shotAt(t) {
  const tau = wrapTime(t);
  const base = evalCameraBeats(tau);
  const phase = (2 * Math.PI * tau) / DURATION;

  const dist = base.dist + 5.0 * Math.sin(phase + 0.4);
  const elevDeg = clamp(base.elev + 0.45 * Math.sin(phase - 0.6), 66.5, 71.5);
  const azimDeg = clamp(base.azim + 0.35 * Math.cos(phase + 0.25), -9.2, -6.2);

  return {
    t: tau,
    fovDeg: 33.0,
    rollDeg: -1.2 + 0.10 * Math.sin(phase),
    elevDeg,
    azimDeg,
    dist,
    lookScreen: [base.lookX, base.lookY],
    focusScreen: [base.focusX, base.focusY],
    lookWorld: [base.lookX - SCREEN_W * 0.5, SCREEN_H * 0.5 - base.lookY, 0],
    focusWorld: [base.focusX - SCREEN_W * 0.5, SCREEN_H * 0.5 - base.focusY, 0],
  };
}

// Simulated pointer coordinates in exact 1280x800 screen space
const CURSOR_WAYPOINTS = [
  { t: 0.0, x: 160, y: 200, op: 0 },
  { t: 0.45, x: 170, y: 195, op: 1 },
  { t: 1.35, x: 24, y: 155, op: 1 }, // Hover collapsed mini-rail folder
  { t: 2.15, x: 185, y: 205, op: 1 }, // Hover running session in mini-rail directory
  { t: 2.85, x: 220, y: 210, op: 1 },
  { t: 3.70, x: 750, y: 209, op: 1 }, // Command Deck row 0 ("Redesign the command deck")
  { t: 5.10, x: 750, y: 209, op: 1 },
  { t: 6.45, x: 1050, y: 252, op: 1 }, // Hover Terran mode row in mode picker
  { t: 7.20, x: 960, y: 492, op: 1 }, // Drag Effort slider thumb from High -> Max
  { t: 8.20, x: 1068, y: 492, op: 1 },
  { t: 9.45, x: 540, y: 668, op: 1 },
  { t: 10.65, x: 645, y: 668, op: 1 }, // Hover near [Tab] chip in composer
  { t: 11.55, x: 660, y: 668, op: 1 },
  { t: 12.60, x: 745, y: 225, op: 1 }, // Hover Core Board verify node
  { t: 13.80, x: 1090, y: 230, op: 1 }, // Sweep toward live Fleet DAG graph
  { t: 14.80, x: 1090, y: 280, op: 0.9 },
  { t: 15.80, x: 560, y: 472, op: 1 }, // Hover Next-Prompt row 0 ("Check · Run browser & form fixtures")
  { t: 17.30, x: 560, y: 472, op: 1 },
  { t: 18.10, x: 600, y: 510, op: 0 }, // Hide cursor during keyboard-driven Vim mode
  { t: 20.70, x: 600, y: 510, op: 0 },
  { t: 21.30, x: 465, y: 495, op: 1 }, // Settings → Purifier Importer row 2
  { t: 22.35, x: 446, y: 500, op: 1 }, // Click second session checkbox in Importer
  { t: 23.35, x: 460, y: 502, op: 0.5 },
  { t: 24.0, x: 160, y: 200, op: 0 },
];

function evalCursor(tau) {
  let x = 160;
  let y = 200;
  let opacity = 0;
  for (let i = 0; i < CURSOR_WAYPOINTS.length - 1; i++) {
    const a = CURSOR_WAYPOINTS[i];
    const b = CURSOR_WAYPOINTS[i + 1];
    if (tau >= a.t && tau <= b.t) {
      const s = smoothstep(a.t, b.t, tau);
      x = lerp(a.x, b.x, s);
      y = lerp(a.y, b.y, s);
      opacity = lerp(a.op, b.op, s);
      break;
    }
  }
  const pressDeck = smoothstep(4.55, 4.68, tau) * (1 - smoothstep(4.82, 4.95, tau));
  const pressNext = smoothstep(17.30, 17.42, tau) * (1 - smoothstep(17.52, 17.64, tau));
  const pressImport = smoothstep(21.92, 22.04, tau) * (1 - smoothstep(22.14, 22.26, tau));
  const pressAmount = Math.max(pressDeck, pressNext, pressImport);
  return { x, y, opacity, pressDeck, pressNext, pressImport, pressAmount };
}

export const CMD_OUTPUT_LINES = [
  '✓ lint & assemble.mjs --check (0 warnings)',
  '✓ tsc --noEmit · 13/13 portable suites ok',
  '✓ host contract ok · exit 0 (1.84s)',
];

/**
 * Pure deterministic UI state at time t (seconds, periodic in 24s).
 */
export function uiStateAt(t) {
  const tau = wrapTime(t);
  const cursor = evalCursor(tau);

  let activeBeat = 1;
  if (tau >= 3.0 && tau < 6.0) activeBeat = 2;
  else if (tau >= 6.0 && tau < 9.0) activeBeat = 3;
  else if (tau >= 9.0 && tau < 12.0) activeBeat = 4;
  else if (tau >= 12.0 && tau < 15.2) activeBeat = 5;
  else if (tau >= 15.2 && tau < 18.0) activeBeat = 6;
  else if (tau >= 18.0 && tau < 20.8) activeBeat = 7;
  else if (tau >= 20.8) activeBeat = 8;

  // Beat 1: Vibrancy sidebar -> 40px collapsed mini rail + directory + AI summary card
  const miniRailProgress = smoothstep(1.05, 1.40, tau) * (1 - smoothstep(2.75, 3.02, tau));
  const miniDirOpen = smoothstep(1.42, 1.68, tau) * (1 - smoothstep(2.72, 2.98, tau));
  const miniCardOpen = smoothstep(1.75, 2.02, tau) * (1 - smoothstep(2.68, 2.95, tau));

  // Beat 2: Command Deck (⌘⇧K)
  const deckOpen = smoothstep(3.20, 3.48, tau) * (1 - smoothstep(5.58, 5.88, tau));
  const deckFull = 'deck';
  const deckChars = clamp(Math.floor(Math.max(0, tau - 3.55) * 7.5), 0, deckFull.length);
  const deckQuery = deckFull.slice(0, deckChars);

  // Beat 3: Clean Blank-Session Hero + 3 Purifier Modes + Flat Effort Slider
  const blankHeroOpen = smoothstep(6.05, 6.28, tau) * (1 - smoothstep(8.75, 8.98, tau));
  const modeMenuOpen = smoothstep(6.22, 6.48, tau) * (1 - smoothstep(8.62, 8.85, tau));
  const effortSliderOpen = smoothstep(6.75, 7.02, tau) * (1 - smoothstep(8.62, 8.85, tau));
  const effortU = smoothstep(7.15, 8.15, tau);
  const effortPos = lerp(4 / 6, 1.0, effortU); // High (4/6) -> Max (6/6)
  const effortLabel = effortPos >= 0.92 ? 'Max' : effortPos >= 0.78 ? 'Extra High' : 'High';

  // Beat 4: Inline ! Console + 1px Top Focus Light + Ghost Tab Completion
  const cmdOpen = smoothstep(9.15, 9.42, tau) * (1 - smoothstep(11.55, 11.82, tau));
  const cmdDone = tau >= 10.15;
  const cmdStarts = [9.30, 9.60, 9.90];
  const cmdLines = CMD_OUTPUT_LINES.map((txt, idx) => {
    const dt = Math.max(0, tau - cmdStarts[idx]);
    const chars = clamp(Math.floor(dt * 95), 0, txt.length);
    return {
      shown: txt.slice(0, chars),
      done: chars >= txt.length,
      visible: dt > 0,
    };
  });
  const inCmdTyping = tau >= 9.15 && tau < 10.22;
  const draftFull = 'Ship the Terran plan';
  const draftChars = clamp(Math.floor(Math.max(0, tau - 10.25) * 52), 0, draftFull.length);
  const ghostFull = ' with verifier gate';
  const ghostAlpha = smoothstep(10.48, 10.65, tau) * (1 - smoothstep(11.40, 11.62, tau));
  const tabAccepted = smoothstep(11.40, 11.62, tau);

  // Beat 5: Purifier Core (terran) Board + Fleet DAG Graph + Approval Note
  const rightPaneFleet = smoothstep(12.05, 12.28, tau) * (1 - smoothstep(15.00, 15.18, tau));
  const coreBoardOpen = smoothstep(12.15, 12.42, tau) * (1 - smoothstep(14.85, 15.10, tau));
  const approvalNoteOpen = smoothstep(12.10, 12.35, tau) * (1 - smoothstep(14.90, 15.15, tau));
  const coreSettled = tau >= 14.20;
  const turnRunning = tau >= 12.05 && tau < 14.65;

  // Beat 6: /side Split-Pane Fork + Next-Prompt Stepped Tab & Menu
  const rightPaneSide = smoothstep(15.22, 15.42, tau) * (1 - smoothstep(17.78, 17.98, tau));
  const nextTabOpen = smoothstep(15.30, 15.52, tau) * (1 - smoothstep(17.55, 17.75, tau));
  const nextMenuOpen = smoothstep(15.50, 15.74, tau) * (1 - smoothstep(17.50, 17.70, tau));
  const nextInserted = tau >= 17.55;

  // Beat 7: Modal Vim (Folded 36px NORMAL shelf + character-frame TEXT + amber HINT badges)
  const vimNormal = smoothstep(18.10, 18.28, tau) * (1 - smoothstep(20.48, 20.68, tau));
  const vimStep = clamp(Math.floor(Math.max(0, tau - 18.30) * 8.5), 0, 8);
  const vimSelectStart = 0;
  const vimSelectEnd = clamp(vimStep, 0, 8);
  const vimHintsOpen = smoothstep(18.85, 19.05, tau) * (1 - smoothstep(20.35, 20.55, tau));

  // Focus light active in Beat 4 and Beat 6 (turns off when Vim shelf folds)
  const focusBeat4 = smoothstep(9.10, 9.35, tau) * (1 - smoothstep(11.75, 11.95, tau));
  const focusBeat6 = smoothstep(15.25, 15.48, tau) * (1 - smoothstep(17.65, 17.85, tau));
  const focusLightAmount = vimNormal > 0.5 ? 0 : Math.max(focusBeat4, focusBeat6);

  // Beat 8: Searchable Settings → Purifier + Cross-Agent Importer
  const settingsOpen = smoothstep(20.88, 21.12, tau) * (1 - smoothstep(23.45, 23.72, tau));
  const importCheckedCount = tau >= 22.0 ? 2 : 1;

  const orbAngle = tau * 4.2;
  const botTargetX = clamp((cursor.x - 180) / 800, -0.7, 1.0);
  const botTargetY = clamp((cursor.y - 36) / 600, -0.4, 1.0);

  return {
    tau,
    activeBeat,
    cursor,
    miniRailProgress,
    miniDirOpen,
    miniCardOpen,
    deckOpen,
    deckQuery,
    blankHeroOpen,
    modeMenuOpen,
    effortSliderOpen,
    effortPos,
    effortLabel,
    cmdOpen,
    cmdDone,
    cmdLines,
    inCmdTyping,
    focusLightAmount,
    draftShown: tabAccepted > 0.5 ? draftFull + ghostFull : draftFull.slice(0, draftChars),
    ghostShown: ghostFull,
    ghostAlpha,
    tabAccepted,
    rightPaneFleet,
    rightPaneSide,
    coreBoardOpen,
    approvalNoteOpen,
    coreSettled,
    turnRunning,
    nextTabOpen,
    nextMenuOpen,
    nextInserted,
    vimNormal,
    vimSelectStart,
    vimSelectEnd,
    vimHintsOpen,
    settingsOpen,
    importCheckedCount,
    orbAngle,
    botTargetX,
    botTargetY,
  };
}
