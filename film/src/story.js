/**
 * Deterministic timeline, camera trajectory, loop-seam envelope, and UI state
 * for the 12-second dsh-purifier macro product film.
 *
 * Pure functions only: same `t` always produces identical output.
 */

export const DURATION = 12.0;
export const FPS = 24;
export const TOTAL_FRAMES = DURATION * FPS; // 288
export const SCREEN_W = 1280;
export const SCREEN_H = 800;
export const ACCENT = '#4d85ff';

export const TEST_KEYFRAMES = [
  {
    id: 1,
    t: 2.35,
    label: 'Beat 1 · Command Deck (⌘⇧K)',
    focusDesc: 'Command Deck query "deck", focused session row & cursor press',
  },
  {
    id: 2,
    t: 5.05,
    label: 'Beat 2 · Focus Light, ! Console & Tab Completion',
    focusDesc: 'Inline !npm run ci pass console, 1px top focus light & ghost Tab chip',
  },
  {
    id: 3,
    t: 7.75,
    label: 'Beat 3 · Purifier Core · Terran Board',
    focusDesc: 'Live Terran DAG board with verify node pulsing in single cobalt accent',
  },
  {
    id: 4,
    t: 10.15,
    label: 'Beat 4 · Next-Prompt Tab & Vim NORMAL',
    focusDesc: 'Stepped focus tab above 20px composer, next move menu & NORMAL shelf',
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

// Camera beat table in 1280x800 screen coordinates (top-down).
// Start (t=0) and end (t=12) match identically so the loop seam is invisible.
const CAMERA_BEATS = [
  { t: 0.0, lookX: 625, lookY: 238, focusX: 540, focusY: 232, dist: 565, elev: 53.5, azim: -17.0 },
  { t: 1.2, lookX: 625, lookY: 238, focusX: 540, focusY: 232, dist: 555, elev: 53.3, azim: -17.1 },
  { t: 2.9, lookX: 628, lookY: 242, focusX: 545, focusY: 234, dist: 560, elev: 53.6, azim: -17.0 },
  { t: 4.1, lookX: 595, lookY: 605, focusX: 555, focusY: 632, dist: 565, elev: 54.0, azim: -17.2 },
  { t: 5.9, lookX: 602, lookY: 612, focusX: 565, focusY: 632, dist: 560, elev: 54.2, azim: -17.1 },
  { t: 6.9, lookX: 980, lookY: 244, focusX: 915, focusY: 254, dist: 545, elev: 53.6, azim: -16.6 },
  { t: 8.0, lookX: 985, lookY: 246, focusX: 920, focusY: 254, dist: 545, elev: 53.8, azim: -16.5 },
  { t: 8.65, lookX: 1045, lookY: 655, focusX: 1140, focusY: 678, dist: 520, elev: 54.4, azim: -16.4 },
  { t: 9.25, lookX: 980, lookY: 635, focusX: 1090, focusY: 668, dist: 530, elev: 54.2, azim: -16.6 },
  { t: 9.9, lookX: 580, lookY: 488, focusX: 495, focusY: 458, dist: 548, elev: 53.8, azim: -16.9 },
  { t: 10.95, lookX: 590, lookY: 545, focusX: 540, focusY: 565, dist: 548, elev: 53.9, azim: -16.9 },
  { t: 12.0, lookX: 625, lookY: 238, focusX: 540, focusY: 232, dist: 565, elev: 53.5, azim: -17.0 },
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
 * Seam envelope: drops exposure to 15% and widens DoF by 6x across loop edges
 * (last ~0.8s and first ~0.6s) so UI state resets invisibly in darkness/blur.
 */
export function seamAt(t) {
  const tau = wrapTime(t);
  let u = 1.0;
  if (tau < 0.62) {
    u = smoothstep(0.0, 0.62, tau);
  } else if (tau > 11.18) {
    u = 1.0 - smoothstep(11.18, 12.0, tau);
  }
  return {
    seamOpen: u,
    exposureMul: lerp(0.15, 1.0, u),
    dofMul: lerp(6.0, 1.0, u),
  };
}

/**
 * Pure periodic camera function shotAt(t).
 */
export function shotAt(t) {
  const tau = wrapTime(t);
  const base = evalCameraBeats(tau);
  const phase = (2 * Math.PI * tau) / DURATION;

  const dist = base.dist + 8.0 * Math.sin(phase + 0.4);
  const elevDeg = clamp(base.elev + 0.75 * Math.sin(phase - 0.6), 50.0, 58.0);
  const azimDeg = clamp(base.azim + 0.55 * Math.cos(phase + 0.25), -18.0, -16.0);

  return {
    t: tau,
    fovDeg: 34.0,
    rollDeg: -3.0 + 0.14 * Math.sin(phase),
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
  { t: 0.0, x: 760, y: 340, op: 0 },
  { t: 0.9, x: 750, y: 295, op: 1 },
  { t: 1.95, x: 696, y: 236, op: 1 }, // Hover Command Deck row 0 ("Redesign the command deck")
  { t: 2.75, x: 696, y: 236, op: 1 },
  { t: 3.45, x: 560, y: 540, op: 0.9 },
  { t: 4.45, x: 706, y: 638, op: 1 }, // Hover near [Tab] chip
  { t: 5.55, x: 724, y: 638, op: 1 },
  { t: 6.2, x: 860, y: 420, op: 1 },
  { t: 7.0, x: 930, y: 256, op: 1 }, // Hover Terran verify node
  { t: 8.15, x: 1152, y: 678, op: 1 }, // Hover graphite flow edge stop
  { t: 9.0, x: 1152, y: 678, op: 1 },
  { t: 9.8, x: 642, y: 468, op: 1 }, // Hover Next-Prompt row 0 ("Run browser & form fixtures")
  { t: 10.65, x: 642, y: 468, op: 1 },
  { t: 11.4, x: 640, y: 515, op: 0 },
  { t: 12.0, x: 760, y: 340, op: 0 },
];

function evalCursor(tau) {
  let x = 760;
  let y = 340;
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
  const pressDeck = smoothstep(2.20, 2.32, tau) * (1 - smoothstep(2.50, 2.64, tau));
  const pressNext = smoothstep(10.02, 10.14, tau) * (1 - smoothstep(10.32, 10.46, tau));
  const pressAmount = Math.max(pressDeck, pressNext);
  return { x, y, opacity, pressDeck, pressNext, pressAmount };
}

export const CMD_OUTPUT_LINES = [
  '$ npm run ci',
  '✓ lint & assemble.mjs --check (0 warnings)',
  '✓ tsc --noEmit · 14/14 portable suites ok',
  '✓ host contract ok · exit 0 (1.84s)',
];

/**
 * Pure deterministic UI state at time t (seconds, periodic in 12s).
 */
export function uiStateAt(t) {
  const tau = wrapTime(t);
  const cursor = evalCursor(tau);

  // Beat boundaries (single accent ownership)
  // Beat 1: 0.00 .. 3.35 -> Command Deck
  // Beat 2: 3.35 .. 6.35 -> Composer Focus Light + ! Console + Ghost Tab Completion
  // Beat 3: 6.35 .. 9.30 -> Purifier Core · Terran Board + Graphite Flow Edge
  // Beat 4: 9.30 .. 12.0 -> Next-Prompt Tab + Vim NORMAL Shelf
  let activeBeat = 1;
  if (tau >= 3.35 && tau < 6.35) activeBeat = 2;
  else if (tau >= 6.35 && tau < 9.30) activeBeat = 3;
  else if (tau >= 9.30) activeBeat = 4;

  // Beat 1: Command Deck open & typing "deck"
  const deckOpen = smoothstep(0.35, 0.72, tau) * (1 - smoothstep(2.85, 3.30, tau));
  const deckFull = 'deck';
  const deckChars = clamp(Math.floor(Math.max(0, tau - 0.85) * 7.5), 0, deckFull.length);
  const deckQuery = deckFull.slice(0, deckChars);

  // Beat 2a: Inline ! console (3.35 .. 5.80), Beat 2b: Composer completion (4.45 .. 6.35)
  const cmdOpen = smoothstep(3.40, 3.72, tau) * (1 - smoothstep(5.45, 5.80, tau));
  const cmdDone = tau >= 4.75;
  const cmdStarts = [3.48, 3.85, 4.22, 4.58];
  const cmdLines = CMD_OUTPUT_LINES.map((txt, idx) => {
    const dt = Math.max(0, tau - cmdStarts[idx]);
    const chars = clamp(Math.floor(dt * 85), 0, txt.length);
    return {
      shown: txt.slice(0, chars),
      done: chars >= txt.length,
      visible: dt > 0,
    };
  });

  // Composer top focus light (open during Beat 2 & Beat 4 tab step)
  const focusLightBeat2 = smoothstep(3.45, 3.75, tau) * (1 - smoothstep(6.25, 6.45, tau));
  const focusLightBeat4 = smoothstep(9.35, 9.65, tau) * (1 - smoothstep(10.55, 10.85, tau));
  const focusLightAmount = Math.max(focusLightBeat2, focusLightBeat4);

  // Composer draft typing & ghost Tab completion in Beat 2
  const draftFull = 'Ship the Terran plan';
  const draftChars = clamp(Math.floor(Math.max(0, tau - 4.45) * 42), 0, draftFull.length);
  const ghostFull = ' with verifier gate';
  const ghostAlpha = smoothstep(4.80, 5.00, tau) * (1 - smoothstep(6.05, 6.30, tau));
  const tabAccepted = smoothstep(5.85, 6.08, tau);

  // Beat 3: Purifier Core · Terran Board + Graphite Flow Edge
  const coreBoardOpen = smoothstep(6.35, 6.65, tau) * (1 - smoothstep(8.75, 9.15, tau));
  const coreSettled = tau >= 8.85;
  const flowEdgeAmount = smoothstep(6.40, 6.70, tau) * (1 - smoothstep(9.05, 9.35, tau));
  const flowSheenPhase = ((tau - 6.40) / 2.4) % 1;

  // Beat 4: Next-Prompt folder tab + menu + Vim NORMAL shelf
  const nextTabOpen = smoothstep(9.30, 9.60, tau) * (1 - smoothstep(10.95, 11.20, tau));
  const nextMenuOpen = smoothstep(9.50, 9.80, tau) * (1 - smoothstep(10.50, 10.75, tau));
  const vimNormal = smoothstep(10.45, 10.75, tau);

  const orbAngle = tau * 4.6;
  const botTargetX = clamp((cursor.x - 180) / 800, -0.7, 1.0);
  const botTargetY = clamp((cursor.y - 36) / 600, -0.4, 1.0);

  return {
    tau,
    activeBeat,
    cursor,
    deckOpen,
    deckQuery,
    cmdOpen,
    cmdDone,
    cmdLines,
    focusLightAmount,
    draftShown: tabAccepted > 0.5 ? draftFull + ghostFull : draftFull.slice(0, draftChars),
    ghostShown: ghostFull,
    ghostAlpha,
    tabAccepted,
    coreBoardOpen,
    coreSettled,
    flowEdgeAmount,
    flowSheenPhase: flowSheenPhase < 0 ? flowSheenPhase + 1 : flowSheenPhase,
    nextTabOpen,
    nextMenuOpen,
    vimNormal,
    orbAngle,
    botTargetX,
    botTargetY,
  };
}
