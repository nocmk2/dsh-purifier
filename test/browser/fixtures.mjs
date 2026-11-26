/**
 * The fixture shell: one frame with the three columns the layer groups stops by,
 * a session tree with two rows, a conversation with one message, the composer,
 * this bundle's own configuration box, and one control that advertises a
 * shortcut the way the shell's own do.
 * @returns the HTML.
 */
function fixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>shell</title>
<style>:root { --dsw-alias-state-business-primary: #4176e6; --dsw-alias-label-caption: rgb(173, 178, 184); --ds-font-family-code: ui-monospace, Menlo, monospace; }
/* The composer's own typography, as the shell ships it: a fixed line box wider
   than the field's own min-height, and a Lexical paragraph inside it. An empty
   paragraph is the state every session opens in, and the one the caret was
   drawn as tall as the field in. */
[data-composer-input] { padding: 4px 8px 0 14px; font-size: 14px; line-height: 27px; min-height: 36px; }
[data-composer-input] p { margin: 0; }
/* The conversation's own flow items, as the shell's reader lays them out: one
   block per message. They carry no tabindex in the app — the reader stops on
   them because they are the output, not because a pointer could reach them — so
   the height here is the whole of what makes them stops. */
[data-chat-flow-key] { height: 32px; margin: 4px 0; }
[data-chat-flow-key] button { height: 20px; }
/* The shell again, verbatim: the card and the controls row the action button is
   set against, in the app's own numbers. What this bundle's sheet does to that
   button is verified in a browser precisely because those numbers are what its
   placement is made of. */
[data-composer-card] { position: relative; display: flex; flex-direction: column; gap: 12px; padding-top: 8px; width: 760px; }
/* The row's own numbers, with the right-hand padding this bundle's sheet asks
   for: the box the button's absolute seat is measured against. The model picker
   is given its own width here, because a bare button in a flex row stretches and
   the app's picker does not. */
[class*='_row'] { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; min-width: 0; padding: 2px 40px 6px 8px; }
[class*='_tools'] { display: flex; align-items: center; gap: 12px; min-width: 0; }
[class*='_trailing'] { display: flex; align-items: center; gap: 12px; flex: none; margin-left: auto; }
[class*='_standardControls'] { display: flex; align-items: center; gap: 12px; min-width: 0; }
[class*='_select'] { height: 28px; width: 175px; flex: none; font-size: 13px; line-height: 20px; }
[class*='_primary'] { width: 34px; height: 34px; flex: none; display: grid; place-items: center; border: 0; border-radius: 999px; transform: translateY(-2px); }
/* The shell's Button, verbatim, as the voice input's microphone renders it —
   ghost, sm, and the trigger's own width — and the activity group it sits in.
   Nothing in the page carries these classes until the composer button's check
   seats a microphone beside the send, and takes it away again. */
[class*='_activity'] { display: flex; align-items: center; flex: none; }
[class*='Button_button'] { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: none; border-radius: var(--dsw-radius-md); cursor: pointer; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); background: transparent; padding: 0 14px; }
[class*='Button_button']:disabled { cursor: not-allowed; opacity: 0.4; }
[class*='Button_sm'] { height: 28px; font-size: 12px; line-height: 18px; padding: 0 10px; border-radius: var(--dsw-radius-sm); }
[class*='Button_ghost']:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
[class*='Button_ghost']:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
[class*='VoiceInput_trigger'] { width: 28px; padding: 0; flex: none; }</style>
</head>
<body>
<div class="L_frame__a" style="display:flex;height:100vh">
  <div class="L_sidebarCol__b" style="width:280px">
    <div role="tree" aria-label="sessions">
      <div class="W_sessionRow__c" role="treeitem" data-row-key="session:1" tabindex="0" style="height:32px">Session one</div>
      <div class="W_sessionRow__c" role="treeitem" data-row-key="session:2" tabindex="0" style="height:32px">Session two</div>
    </div>
    <button class="S_newSession__d" aria-label="New session" aria-keyshortcuts="Meta+N" style="height:32px">New session</button>
  </div>
  <div class="L_centerCol__e" style="flex:1">
    <div data-conversation-region="chat">
      <div data-chat-flow-key="m1" data-chat-node-key="m1">Hello there</div>
      <div data-chat-flow-key="m2" data-chat-node-key="m2">A second message <button type="button" class="C_copy__q" aria-label="Copy message">Copy</button></div>
      <div data-chat-flow-key="m3" data-chat-node-key="m3">A third message</div>
    </div>
    <div data-composer-card>
      <div data-composer-input contenteditable="true" role="textbox" aria-multiline="true" style="height:40px"><p><br></p></div>
      <div class="F_InputBar_row__x">
        <div class="F_InputBar_tools__y"></div>
        <div class="F_InputBar_trailing__z">
          <div class="F_InputBar_standardControls__s"><button type="button" class="F_InputBar_select__t">Example Model Max</button></div>
          <button type="button" class="F_InputBar_primary__p" aria-label="Send"><svg viewBox="0 0 16 16" width="16" height="16"><path d="M8 1v14M2 7l6-6 6 6" fill="none" stroke="currentColor"/></svg></button>
        </div>
      </div>
    </div>
  <!-- The shell's own foot, in its own numbers: InputBar.module.css renders the
       dock as a centred flex row, and the turn stats and the context ring are
       its items. The row is what the status line lands in, so it is the row the
       line's effect on the layout is read from. -->
  <div data-composer-dock class="W_inputDock__g" style="display:flex;justify-content:center;align-items:center;gap:12px;max-width:100%;padding-top:4px">
    <span id="shell-stats" style="flex:none;color:#8a8a8a;font:13px/20px system-ui">12.4k tokens</span>
    <span id="shell-ring" style="flex:none;color:#8a8a8a;font:13px/20px system-ui">&#9673;</span>
  </div>
    <div style="padding:24px"><input class="dsh-purifier-config-input" type="text" inputmode="decimal" value="128" aria-label="Orb spin"></div>
  </div>
  <div class="L_rightbarCol__f" data-rightbar-col style="width:200px"></div>
</div>
<script>
window.__clicks = []
for (const node of document.querySelectorAll('[data-row-key], .S_newSession__d')) {
  node.addEventListener('click', () => window.__clicks.push(node.dataset.rowKey ?? 'newSession'))
}
</script>
</body></html>`
}

/**
 * The same frame with an empty conversation: not one flow item in it. This is
 * the page a real shell stands on twice — at a boot, whose transcript is still
 * on its way back from the host, and at a new session, which has none at all
 * until its first answer renders — and the answers are put in after the layer
 * has mounted, which is the order the running app does it in. The stylesheet's
 * own rule for a flow item stays: it is what the blocks the checks append are
 * laid out by.
 * @returns the HTML.
 */
function lateFixture() {
	return fixture()
		.split('\n')
		.filter((line) => line.trimStart().startsWith('<div data-chat-flow-key') === false)
		.join('\n')
}

/**
 * The fixture rail: the collapsed column as the sidebar renders it, with the
 * shell's own numbers for everything the seam is measured against — the root's
 * collapsed padding, the window strip, the brand row and the New Session bar,
 * each copied from the sidebar's stylesheet. What this bundle's sheet does to
 * that column is checked in a browser because the claim is about where a box
 * lands between two others, and only an engine can answer that.
 *
 * The strip is here even though the mark wears it on macOS alone: the seam
 * hangs on a different head per platform, and dropping the strip mid-run is how
 * the second head is built without a second page.
 *
 * The frame is a grid rather than the flex box the rest of these fixtures use,
 * because the drag that pulls the light out writes the leading track: with a
 * track to lay out, the column's own box answers the drag, and the light's claim
 * — that it stands on the edge the drag is writing — is one the engine can
 * settle. The numbers are the same either way: 40px of column, then the centre.
 * @returns the HTML.
 */
function railFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>rail</title>
<style>
:root { --dsw-radius-sm: 6px; --dsw-radius-md: 8px; --dsw-radius-lg: 16px; --dsw-alias-border-l3: rgba(0, 0, 0, 0.12);
  --dsw-alias-label-primary: #0f1115; --dsw-alias-label-tertiary: #8a9099; --dsw-alias-interactive-bg-hover: rgba(0, 0, 0, 0.06);
  --dsw-alias-bg-base: #151517; --dsw-alias-bg-layer-1: #232324; --dsw-alias-state-business-primary: #4176e6;
  --dsw-elevation-prominent: 0 0 0 .5px rgba(0, 0, 0, 0.12), 0 12px 32px rgba(0, 0, 0, 0.18);
  --dsw-focus-ring-width: 2px; --dsw-focus-ring-color: #4176e6; --ds-ease-in-out: cubic-bezier(.4, 0, .2, 1);
  --dsw-font-family: system-ui; }
body { margin: 0; }
/* The shell's running line, after the transcript's last row while a turn is out:
   a column of its own, in the deep-diving ink, with the divider above it. The
   box is the shell's; what the flow check asks of it is whether this bundle's
   sheet leaves it standing while the strip is drawn. */
[data-chat-running] { display: flex; flex-direction: column; align-items: flex-start; color: #4176e6; font-size: 12px; line-height: 22px; }
[data-chat-running] > span:last-child { display: inline-flex; gap: 6px; }
/* The shell, verbatim: the column, the window strip, the brand row, the New
   Session bar and one panel row, wide and collapsed. */
[class*='_root'] { --dsh-sidebar-inline-padding: 12px; display: flex; flex-direction: column; height: 100%; padding: 6px var(--dsh-sidebar-inline-padding); box-sizing: border-box; }
[class*='_root'][class*='_collapsed'] { padding: 18px 10px 6px; }
/* The ground the panel paints, and the inline band the frame reserves for the
   window chrome beside it: the two numbers the rail's own chrome band is read
   against, both the shell's. */
[data-platform='darwin'] [class*='_centerCol'] { background: var(--dsw-alias-bg-base); }
[data-platform='darwin'] [data-sidebar-collapsed] { --dsh-frame-leading-clearance: 160px; }
/* And the seat the frame mounts beside the window's buttons while the column is
   collapsed: the row the rail's own ground is measured against. */
[class*='_overlayLayer'] { position: absolute; inset: 0; z-index: 20; pointer-events: none; }
[class*='_overlayLayer'] > * { pointer-events: auto; }
[class*='_leadingSeat'] { position: absolute; top: 11px; left: 88px; z-index: 15; display: flex; align-items: center; }
[class*='_controls'] { display: flex; align-items: center; gap: 8px; }
[class*='_topStrip'] { box-sizing: border-box; height: 52px; margin: -6px calc(-1 * var(--dsh-sidebar-inline-padding)) 0; flex: none; display: flex; align-items: center; justify-content: flex-end; padding: 0 12px 2px; }
[class*='_topStrip'] + [class*='_logoRow'] { margin-top: -12px; }
[class*='_logoRow'] { box-sizing: border-box; display: flex; align-items: center; justify-content: flex-end; gap: 8px; height: 60px; margin-bottom: 4px; padding: 8px 0 8px 4px; overflow: hidden; }
[class*='_root'][class*='_collapsed'] [class*='_logoRow'] { justify-content: flex-start; height: 36px; margin-bottom: 12px; padding: 0; overflow: visible; }
[class*='_iconButton'] { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; padding: 0; border: none; background: 0 0; }
[class*='_iconButton']:hover { background: var(--dsw-alias-interactive-bg-hover); }
/* The head's hover, as the shell ships it: the mark yields to the panel glyph
   and the cell takes the icon button's face. */
[class*='_root'][class*='_collapsed'] [class*='_toggle'] [class*='_panelIcon'] { display: none; }
[class*='_root'][class*='_collapsed'] [class*='_toggle']:hover [class*='_panelIcon'] { display: inline; }
[class*='_root'][class*='_collapsed'] [class*='_toggle']:hover [class*='_railMark'] { display: none; }
/* The tooltip the shell mounts beside its anchor rather than inside it, in the
   box Tooltip.module.css gives it and at the side the sidebar asks for. It is
   written into the page here rather than raised by a hover, because what the
   rail's sheet reads is the bubble itself and the role it publishes. */
[role='tooltip'] { position: fixed; display: inline-flex; align-items: center; gap: 8px; padding: 3px 7px; border-radius: var(--dsw-radius-sm); background: #2b2b2e; color: #fff; font: 13px/20px system-ui; }
[class*='_root'][class*='_collapsed'] [class*='_iconButton'] { width: 36px; height: 36px; }
[class*='_railMark'] { display: inline-flex; align-items: center; justify-content: center; }
[class*='_newSession'] { box-sizing: border-box; position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 38px; flex: none; margin: 0 2px 12px; padding: 8px 12px; overflow: hidden; border: .5px solid; }
[class*='_root'][class*='_collapsed'] [class*='_newSession'] { align-self: flex-start; width: 36px; height: 36px; margin: 0 0 12px; padding: 0; }
[class*='_panelList'] { display: flex; flex-direction: column; flex: none; gap: 4px; margin-bottom: 8px; }
[class*='_root'][class*='_collapsed'] [class*='_panelList'] { gap: 12px; margin-bottom: 12px; }
[class*='_panelRow'] { box-sizing: border-box; display: flex; align-items: center; gap: 8px; min-height: 36px; margin: 0 2px; padding: 7px 8px; border: none; background: 0 0; }
[class*='_root'][class*='_collapsed'] [class*='_panelRow'] { width: 36px; height: 36px; justify-content: center; margin: 0; padding: 0; }
/* The browsing region is the hole the rail's directory is drawn over: in the
   shell it takes the rest of the column, and a fixture that left it at its
   content height would put the folder list in a 33px box and hide every folder
   under the first. */
[class*='_regionArea'] { flex: 1; min-height: 0; overflow: hidden; }
[data-composer-input] { padding: 4px 8px 0 14px; font-size: 14px; line-height: 27px; min-height: 36px; }
[data-composer-input] p { margin: 0; }
</style>
</head>
<body>
<div class="L_frame__a" data-sidebar-collapsed="true" style="display:grid;grid-template-columns:40px 1fr;height:100vh">
  <div class="S_sidebarCol__b">
    <div class="S_root__c S_collapsed__d">
      <div class="S_topStrip__e" data-window-drag="true">
        <button type="button" class="S_iconButton__f S_toggle__g" aria-label="Open sidebar">
          <span class="S_railMark__h" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg></span>
          <svg class="S_panelIcon__p" viewBox="0 0 18 18" width="18" height="18"></svg>
        </button>
        <span class="P_bubble__t" role="tooltip" data-side="right">Open sidebar</span>
      </div>
      <div class="S_logoRow__i" data-window-drag="true"></div>
      <button type="button" class="S_newSession__j" aria-label="New session"><span class="S_newSessionLabelMask__k"><span class="S_newSessionContent__l"><svg viewBox="0 0 16 16" width="18" height="18"></svg></span></span></button>
      <span class="P_bubble__u" role="tooltip" data-side="right">New session</span>
      <nav class="S_panelList__m" aria-label="Panels">
        <button type="button" class="S_panelRow__n" aria-label="Plugins"><span class="S_panelGlyph__o"><svg viewBox="0 0 16 16" width="18" height="18"></svg></span></button>
      </nav>
      <div class="S_regionArea__p"></div>
      <div class="S_footArea__q"></div>
    </div>
  </div>
  <div class="L_centerCol__e" style="min-width:0">
    <div data-composer-card><div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p><br></p></div></div>
    <div data-composer-dock style="display:flex;justify-content:center;height:20px"></div>
  </div>
  <div class="L_overlayLayer__o"><div class="L_leadingSeat__s" data-shell-leading="true"><div class="P_controls__t">
    <button type="button" class="P_iconButton__u" aria-label="Open sidebar"><svg viewBox="0 0 18 18" width="16" height="16"></svg></button>
  </div></div></div>
</div>
</body></html>`
}

/**
 * The page the toggle's seat is measured on: the macOS sidebar and the shell's
 * own window-chrome seat side by side. `verify.mjs` reads the sheet's rules back
 * — the two numbers the seat is placed at, and the three states the sidebar's
 * copy of the button is in — but whether the two are the same box is a claim
 * about the engine: a fixed control inside a column that clips, against the
 * frame's own absolutely placed seat. So both are measured, expanded and in
 * fullscreen, and the head's own cell is read once the column has collapsed.
 *
 * The seat is rendered unconditionally here — the shell mounts it only once the
 * column is gone, and what this page is about is the box it occupies, which is
 * the same box either way.
 * @returns the HTML.
 */
function seatFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>toggle seat</title>
<style>
:root { --dsw-radius-sm: 6px; --dsw-radius-md: 8px; --dsw-alias-interactive-bg-hover: rgba(0, 0, 0, 0.06);
  --dsw-alias-label-secondary: #5a6068; --dsw-alias-label-primary: #0f1115; --dsw-alias-bg-base: #151517;
  --dsw-alias-border-l3: rgba(0, 0, 0, 0.12); --dsw-specific-sidebar-fill: #202024; }
body { margin: 0; }
/* The shell, verbatim: the frame and the two columns, the window strip and the
   brand row, the icon button, and the seat the frame mounts once the column is
   gone. The seat's own numbers are the ones the sheet is read against. */
[class*='_frame'] { background: var(--dsw-alias-bg-base); grid-template-rows: 100%; height: 100%; display: grid; position: relative; overflow: hidden; }
[class*='_sidebarCol'] { background: var(--dsw-specific-sidebar-fill); border-right: .5px solid var(--dsw-alias-border-l3); min-width: 0; overflow: hidden; }
[class*='_centerCol'] { background: var(--dsw-alias-bg-base); flex-direction: column; min-width: 0; display: flex; overflow: hidden; }
[class*='_overlayLayer'] { z-index: 20; pointer-events: none; position: absolute; inset: 0; }
[class*='_overlayLayer'] > * { pointer-events: auto; }
[class*='_leadingSeat'] { z-index: 15; -webkit-app-region: no-drag; align-items: center; display: flex; position: absolute; top: 11px; left: 88px; }
[data-platform='darwin'][data-fullscreen] [class*='_leadingSeat'] { left: 12px; }
[class*='_root'] { --dsh-sidebar-inline-padding: 12px; box-sizing: border-box; height: 100%; padding: 6px var(--dsh-sidebar-inline-padding); flex-direction: column; display: flex; }
[class*='_root'][class*='_collapsed'] { padding: 18px 10px 6px; }
[class*='_topStrip'] { box-sizing: border-box; height: 52px; margin: -6px calc(-1 * var(--dsh-sidebar-inline-padding)) 0; flex: none; justify-content: flex-end; align-items: center; padding: 0 12px 2px; display: flex; }
[class*='_logoRow'] { box-sizing: border-box; flex: none; justify-content: flex-end; align-items: center; gap: 8px; height: 60px; margin-bottom: 4px; padding: 8px 0 8px 4px; display: flex; overflow: hidden; }
[class*='_root'][class*='_collapsed'] [class*='_logoRow'] { justify-content: flex-start; height: 36px; margin-bottom: 12px; padding: 0; overflow: visible; }
[class*='_iconButton'] { border-radius: var(--dsw-radius-sm); cursor: pointer; width: 28px; height: 28px; color: var(--dsw-alias-label-secondary); background: 0 0; border: none; flex: none; justify-content: center; align-items: center; padding: 0; display: inline-flex; position: relative; }
[class*='_root'][class*='_collapsed'] [class*='_iconButton'] { border-radius: var(--dsw-radius-md); width: 36px; height: 36px; }
/* The shipped rail's own swap: the mark shows while the cell is collapsed, and
   yields to the panel glyph under the pointer. */
[class*='_root'][class*='_collapsed'] [class*='_toggle'] [class*='_panelIcon'] { display: none; }
[class*='_root'][class*='_collapsed'] [class*='_toggle']:hover [class*='_panelIcon'] { display: inline; }
[class*='_root'][class*='_collapsed'] [class*='_toggle']:hover [class*='_railMark'] { display: none; }
[class*='_railMark'] { justify-content: center; align-items: center; display: inline-flex; }
/* The shell renders the mark inside the toggle only while the column is not
   wide. The fixture keeps one DOM for both states, so the difference is stated
   here rather than by swapping the markup. */
[class*='_frame']:not([data-sidebar-collapsed]) [class*='_railMark'] { display: none; }
[class*='_controls'] { align-items: center; gap: 8px; display: flex; }
</style>
</head>
<body>
<div class="L_frame__a" style="grid-template-columns:280px 1fr;height:100vh">
  <div class="S_sidebarCol__b">
    <div class="S_root__c" style="width:280px">
      <div class="S_topStrip__e" data-window-drag="true">
        <button type="button" class="S_iconButton__f S_toggle__g" aria-label="收起侧边栏">
          <span class="S_railMark__h" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg></span>
          <svg class="S_panelIcon__p" viewBox="0 0 18 18" width="16" height="16"></svg>
        </button>
      </div>
      <div class="S_logoRow__i" data-window-drag="true"></div>
    </div>
  </div>
  <div class="L_centerCol__e" style="min-width:0"></div>
  <div class="L_overlayLayer__o"><div class="L_leadingSeat__s" data-shell-leading="true"><div class="P_controls__t">
    <button type="button" class="P_iconButton__u" aria-label="打开侧边栏"><svg viewBox="0 0 18 18" width="16" height="16"></svg></button>
  </div></div></div>
</div>
</body></html>`
}

/**
 * The scrolling page: one frame, a transcript port that ships the engine's own
 * trap — `overflow-y: auto` with no inline declaration, so the visible value
 * computes to `auto` and a wide child can be scrolled sideways — one message
 * wider than that port, one ordinary stop under it, and a strip that really is
 * a horizontal scroller with its far stops off-screen.
 *
 * It exists for one claim: revealing a stop moves the page vertically and, for
 * a stop that fits, sideways — never sideways for a stop the port cannot show,
 * which is what Chromium's `inline: 'nearest'` does to a wide message and what
 * reads in the app as the transcript jumping left and staying there.
 * @returns the HTML.
 */
function scrollFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>scrolling shell</title>
<style>
html, body { margin: 0; height: 100%; overflow: hidden; }
.L_frame__a { display: flex; height: 100vh; }
.L_sidebarCol__b { width: 280px; flex: none; overflow: hidden; }
.L_centerCol__e { flex: 1; min-width: 0; overflow: hidden; display: flex; flex-direction: column; }
/* The shell's transcript, verbatim in the declarations that matter: the sides
   are the composer clearance plus 16px, which is the distance the engine walks
   the port when it chases an oversized stop's start edge. */
.transcript { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 32px; }
.tall { height: 900px; }
[data-chat-node-key] { box-sizing: border-box; height: 32px; margin: 8px 0; background: #2e2e2e; color: #eee; font: 14px sans-serif; }
/* One message holding a wide table, as AssistantMarkdown's breakout renders. */
[data-chat-node-key='wide'] { width: 1600px; }
.strip { overflow-x: auto; white-space: nowrap; }
.strip [data-chat-node-key] { display: inline-block; width: 200px; }
</style>
</head>
<body>
<div class="L_frame__a">
  <div class="L_sidebarCol__b">
    <div role="treeitem" data-row-key="session:1" tabindex="0" style="height:32px">Session one</div>
  </div>
  <div class="L_centerCol__e">
    <div class="transcript">
      <div data-chat-node-key="first" tabindex="0">the first message</div>
      <div class="tall"></div>
      <div data-chat-node-key="wide" tabindex="0">a message holding a wide table</div>
      <div data-chat-node-key="small" tabindex="0">an ordinary message under it</div>
      <div class="strip">
        <div data-chat-node-key="strip:a" tabindex="0">toolbar a</div>
        <div data-chat-node-key="strip:b" tabindex="0">toolbar b</div>
        <div data-chat-node-key="strip:c" tabindex="0">toolbar c</div>
        <div data-chat-node-key="strip:d" tabindex="0">toolbar d</div>
        <div data-chat-node-key="strip:e" tabindex="0">toolbar e</div>
        <div data-chat-node-key="strip:f" tabindex="0">toolbar f</div>
      </div>
    </div>
    <div data-composer-card><div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p><br></p></div></div>
    <div data-composer-dock style="display:flex;justify-content:center;height:20px"></div>
  </div>
</div>
<script>
  // The strip starts part-scrolled, so its first stops are off-screen left and
  // its last ones off-screen right: a reveal there has a real edge to chase.
  document.querySelector('.strip').scrollLeft = 400
</script>
</body></html>`
}

/**
 * The page the orb is read on: the sidebar column holding two session rows, with
 * a loader in the lower one, in the shell's own shape — the column, the row and
 * the `ongoing` dot are what the painter looks for — and a business accent
 * nothing else on the page carries, so a pixel that holds it can only have come
 * through the probe element the accent is resolved with.
 *
 * `__reorder` moves the running row to the top of the list the way the shell
 * reorders it, and starts the glide the shell answers a reorder with, held paused
 * so a check can stand at a chosen moment of it rather than wherever the machine's
 * clock happened to be.
 * @returns the HTML.
 */
function orbFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>orb</title>
<style>
:root { --dsw-alias-state-business-primary: #12ab34; --dsw-alias-label-primary: #0f1115; }
body { margin: 0; background: #101014; }
.L_sidebarCol__b { width: 240px; }
[class*='_sessionRow'] { display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #d6dae0; font: 13px/20px system-ui; }
[class*='_sessionRow'] [data-state='ongoing'] { display: block; width: 24px; height: 24px; flex: none; }
</style>
</head>
<body>
<div class="L_sidebarCol__b"><div class="W_list__l">
<div class="W_sessionRow__idle"><span class="W_title__t">A quiet task</span></div>
<div class="W_sessionRow__run"><span class="W_title__t">A running task</span><svg data-state="ongoing" class="W_dot__d" viewBox="0 0 24 24"><circle class="W_spinnerTrack__k" cx="12" cy="12" r="10" fill="none" stroke="#888"></circle><path class="W_spinnerArc__a" d="M12 2a10 10 0 0 1 10 10" fill="none" stroke="#888"></path></svg></div>
</div></div>
<script>
/* The shell's own reorder, in the shell's own numbers: AnimatedRows reads the
   running row's box before the commit, moves the row, and glides it from the box
   it held over 200ms. The glide is paused here so a check can stand at a chosen
   moment of it rather than wherever the machine's clock happened to be. */
window.__glide = null
window.__reorder = () => {
  const list = document.querySelector("[class*='_sessionRow']").parentElement
  const running = document.querySelector("[class*='_sessionRow']:has([data-state='ongoing'])")
  const before = running.getBoundingClientRect().top
  list.insertBefore(running, list.firstElementChild)
  const after = running.getBoundingClientRect().top
  const glide = running.animate([
    { transform: 'translate(0px, ' + String(before - after) + 'px)' },
    { transform: 'translate(0, 0)' },
  ], { duration: 200, easing: 'ease-out' })
  glide.pause()
  glide.currentTime = 0
  window.__glide = glide
}
window.__glideTo = (at) => { window.__glide.currentTime = at }
</script>
</body></html>`
}

/**
 * A page long enough for the layer's screen jumps: a four hundred message
 * conversation in a scrolled column, a session row in the column beside it, and
 * one message that holds a control of its own — what `zz`, `H`, `M`, `L` and the
 * levels below a stop need to be read against.
 * @returns the HTML.
 */
function longFixture() {
	const rows = Array.from({ length: 400 }, (_, at) => at === 12
		? `  <div data-chat-node-key="m${at}" tabindex="0">message ${at} <button type="button">copy</button></div>`
		: `  <div data-chat-node-key="m${at}" tabindex="0">message ${at}</div>`).join('\n')
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>long</title>
<style>
body { margin: 0; background: #101014; color: #e8eaed; }
.L_frame__a { display: flex; height: 100vh; }
.L_sidebarCol__b { width: 240px; flex: none; overflow: hidden; }
.L_centerCol__e { flex: 1; min-width: 0; overflow-y: auto; padding: 8px 16px; }
[data-chat-node-key] { height: 28px; margin: 4px 0; background: #1b1b20; }
</style>
</head>
<body>
<div class="L_frame__a">
  <div class="L_sidebarCol__b"><div role="treeitem" data-row-key="session:1" tabindex="0" style="height:32px">Session one</div></div>
  <div class="L_centerCol__e" data-conversation-region>
${rows}
  </div>
</div>
</body></html>`
}

/**
 * A page with all three of the frame's columns rendered, each with a stop of its
 * own. Every other fixture here has two at most — a collapsed right pane, or none —
 * so the column moves have only ever been read against a frame that was missing one
 * of them, and "the next column that has stops" has never had a next column to find.
 * @returns the HTML.
 */
function threeFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>three</title>
<style>
body { margin: 0; background: #101014; color: #e8eaed; }
.L_frame__a { display: flex; height: 100vh; }
.L_sidebarCol__b { width: 240px; flex: none; }
.L_centerCol__e { flex: 1; min-width: 0; overflow-y: auto; padding: 8px 16px; }
.L_rightbarCol__f { width: 200px; flex: none; }
[data-chat-node-key], [data-row-key] { height: 28px; margin: 4px 0; background: #1b1b20; }
</style>
</head>
<body>
<div class="L_frame__a">
  <div class="L_sidebarCol__b"><div role="treeitem" data-row-key="session:1" tabindex="0" style="height:32px">Sidebar row</div></div>
  <div class="L_centerCol__e">
    <div data-chat-node-key="m0" tabindex="0">message 0</div>
    <div data-chat-node-key="m1" tabindex="0">message 1</div>
    <div data-composer-card><div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p><br></p></div></div>
  </div>
  <div class="L_rightbarCol__f" data-rightbar-col><button type="button" class="R_inspector__x">Inspector</button></div>
</div>
</body></html>`
}

/**
 * A page for the command deck: the shell's Session tree, a few navigation
 * controls, a scrolling conversation and a composer. The titles are deliberately
 * mixed in language and length, because the deck's claim is that it ranks what
 * the sidebar already drew rather than a tidy fixture vocabulary.
 * @returns the HTML.
 */
function deckFixture() {
const rows = [
['deck', 'Redesign the command deck', 'ongoing'],
['flaky', 'Fix the flaky test', ''],
['zh', '重写命令面板', ''],
['landing', 'Landing page review', 'waiting'],
['notes', 'Release notes', ''],
['import', 'Workspace import', ''],
['untitled', 'Untitled session', ''],
].map(([id, title, state], at) => `    <div class="W_sessionRow__a" role="treeitem" data-row-key="session:${id}" tabindex="0" aria-label="${title}"${at === 0 ? ' aria-current="page"' : ''} style="height:36px">
      <span class="W_state__b"${state === '' ? '' : ` data-state="${state}"`}></span><span class="W_title__c">${title}</span><span class="W_age__d">${at === 0 ? 'now' : `${at + 1}m`}</span>
    </div>`).join('\n')
const messages = Array.from({ length: 18 }, (_, at) => `    <div data-chat-node-key="m${at}" style="height:34px;margin:5px 0">Message ${at}: a line of the conversation.</div>`).join('\n')
return `<!doctype html>
<html data-platform="darwin" lang="en"><head><meta charset="utf-8"><title>deck</title>
<style>
/* The shell's own token sheet, at the values its light and dark themes
   actually publish. The fixture is a real reading surface rather than a dark
   mock: the deck under test must come out looking like a dialog of this app in
   both themes, not like a skin of its own. */
:root {
  --dsw-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif;
  --ds-font-family-code: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
  --dsw-radius-xs: 4px; --dsw-radius-sm: 8px; --dsw-radius-md: 12px;
  --dsw-radius-lg: 16px; --dsw-radius-xl: 20px; --dsw-radius-panel: 28px;
  --dsw-alias-bg-base: rgb(255, 255, 255);
  --dsw-alias-bg-layer-1: rgb(255, 255, 255);
  --dsw-alias-bg-layer-2: rgb(255, 255, 255);
  --dsw-alias-bg-mask-1: rgba(0, 0, 0, 0.24);
  --dsw-mask-blur: none;
  --dsw-alias-border-l1: rgba(0, 0, 0, 0.04);
  --dsw-alias-border-l2: rgba(0, 0, 0, 0.1);
  --dsw-alias-border-l3: rgba(0, 0, 0, 0.12);
  --dsw-alias-border-l4: rgba(0, 0, 0, 0.16);
  --dsw-alias-label-primary: rgb(15, 17, 21);
  --dsw-alias-label-secondary: rgb(97, 102, 107);
  --dsw-alias-label-tertiary: rgb(129, 133, 140);
  --dsw-alias-label-caption: rgb(173, 178, 184);
  --dsw-alias-interactive-bg-hover: rgba(38, 49, 72, 0.06);
  --dsw-alias-interactive-bg-active: rgba(38, 49, 72, 0.1);
  --dsw-alias-state-business-primary: rgb(65, 118, 230);
  --dsw-specific-sidebar-fill: rgb(249, 250, 251);
  --dsw-specific-sidebar-nav-item-active: rgb(235, 238, 242);
  --dsw-alias-menu-group-header-fill: rgba(248, 249, 250, 0.94);
  --dsw-alias-scrollbar-bg-l2: rgba(0, 0, 0, 0.18);
  --dsw-elevation-prominent: 0 0 0 0.5px rgba(0, 0, 0, 0.16), 0 3px 8px 0 rgba(0, 0, 0, 0.04), 0 0 20px 0 rgba(0, 0, 0, 0.05);
  --dsw-elevation-soft: 0 0 0 0.5px rgba(0, 0, 0, 0.16), 0 4px 16px 0 rgba(0, 0, 0, 0.03), 0 0 24px 0 rgba(0, 0, 0, 0.03);
  --dsw-focus-ring-width: 2px;
  --dsw-focus-ring-color: rgb(65, 118, 230);
  --ds-transition-duration: 0.2s;
  --ds-transition-duration-fast: 0.1s;
  --ds-ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
}
body[data-ds-dark-theme] {
  --dsw-alias-bg-base: rgb(21, 21, 23);
  --dsw-alias-bg-layer-1: rgb(35, 35, 36);
  --dsw-alias-bg-layer-2: rgb(44, 44, 46);
  --dsw-alias-bg-mask-1: rgba(0, 0, 0, 0.5);
  --dsw-alias-border-l1: rgba(255, 255, 255, 0.06);
  --dsw-alias-border-l2: rgba(255, 255, 255, 0.1);
  --dsw-alias-border-l3: rgba(255, 255, 255, 0.14);
  --dsw-alias-border-l4: rgba(255, 255, 255, 0.18);
  --dsw-alias-label-primary: rgb(255, 255, 255);
  --dsw-alias-label-secondary: rgb(207, 211, 214);
  --dsw-alias-label-tertiary: rgb(151, 157, 166);
  --dsw-alias-label-caption: rgb(129, 133, 140);
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.07);
  --dsw-alias-interactive-bg-active: rgba(255, 255, 255, 0.11);
  --dsw-specific-sidebar-fill: rgb(27, 27, 28);
  --dsw-specific-sidebar-nav-item-active: rgb(44, 44, 46);
  --dsw-alias-menu-group-header-fill: rgba(48, 49, 54, 0.94);
  --dsw-alias-scrollbar-bg-l2: rgba(255, 255, 255, 0.16);
  --dsw-elevation-prominent: 0 0 0 0.5px rgba(255, 255, 255, 0.14), 0 3px 8px 0 rgba(0, 0, 0, 0.4), 0 0 20px 0 rgba(0, 0, 0, 0.3);
  --dsw-elevation-soft: 0 0 0 0.5px rgba(255, 255, 255, 0.14), 0 4px 16px 0 rgba(0, 0, 0, 0.3), 0 0 24px 0 rgba(0, 0, 0, 0.2);
}
body { margin: 0; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: 13px/20px var(--dsw-font-family); -webkit-font-smoothing: antialiased; }
.L_frame__a { display: grid; grid-template-columns: 260px minmax(0, 1fr); height: 100vh; }
.L_sidebarCol__b { border-right: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-specific-sidebar-fill); padding: 16px 10px; }
.W_brand__e { display: flex; align-items: center; gap: 8px; padding: 0 8px 18px; color: var(--dsw-alias-label-primary); font-weight: 600; font-size: 13px; letter-spacing: .04em; }
.W_brand__e::before { content: ""; width: 14px; height: 14px; border-radius: 50%; background: var(--dsw-alias-label-primary); opacity: .88; }
.W_nav__f { display: flex; gap: 6px; margin: 0 0 12px; }
.W_navButton__g { flex: 1; height: 30px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; cursor: pointer; }
.W_navButton__g:hover { background: var(--dsw-alias-interactive-bg-hover); }
.W_tree__h { display: flex; flex-direction: column; gap: 1px; }
.W_sessionRow__a { position: relative; display: grid; grid-template-columns: 8px minmax(0,1fr) auto; align-items: center; gap: 8px; padding: 0 8px; border-radius: var(--dsw-radius-sm); color: var(--dsw-alias-label-secondary); font-size: 12px; }
.W_sessionRow__a[aria-current] { background: var(--dsw-specific-sidebar-nav-item-active); color: var(--dsw-alias-label-primary); }
.W_sessionRow__a:hover { background: var(--dsw-alias-interactive-bg-hover); }
.W_state__b { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-caption); opacity: .5; }
.W_state__b[data-state="ongoing"] { background: var(--dsw-alias-state-business-primary); opacity: 1; }
.W_state__b[data-state="waiting"] { background: var(--dsw-alias-state-warn-primary, rgb(217, 150, 56)); opacity: 1; }
.W_title__c { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.W_age__d { color: var(--dsw-alias-label-caption); font-size: 10px; }
.L_centerCol__e { position: relative; padding: 24px 28px; overflow: hidden; background: var(--dsw-alias-bg-base); }
.W_head__i { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.W_head__i strong { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; }
[data-conversation-region] { height: 54vh; overflow-y: auto; padding: 4px 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); }
[data-chat-node-key] { color: var(--dsw-alias-label-secondary); font-size: 12px; }
[data-composer-card] { position: absolute; right: 28px; bottom: 24px; left: 28px; height: 92px; padding: 14px; border: 0; border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-bg-layer-1); box-shadow: var(--dsw-elevation-soft); }
[data-composer-input] { color: var(--dsw-alias-label-caption); font-size: 13px; }
[data-composer-card] button { position: absolute; right: 12px; bottom: 12px; width: 28px; height: 28px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-tertiary); }
</style>
</head>
<body>
<div class="L_frame__a">
  <aside class="L_sidebarCol__b">
    <div class="W_brand__e">PURIFIER</div>
    <div class="W_nav__f">
      <button type="button" class="W_navButton__g" data-action="New session" aria-label="New session" aria-keyshortcuts="Meta+N">New session</button>
      <button type="button" class="W_navButton__g" data-action="Open sidebar" aria-label="Open sidebar">Sidebar</button>
    </div>
    <div class="W_tree__h" role="tree" aria-label="Sessions">
${rows}
    </div>
    <div class="W_nav__f" style="margin-top:14px">
      <button type="button" class="W_navButton__g" data-action="Plugins" aria-label="Plugins">Plugins</button>
      <button type="button" class="W_navButton__g" data-action="Settings" aria-label="Settings">Settings</button>
      <button type="button" class="W_navButton__g" data-action="Delete conversation" aria-label="Delete conversation">Delete</button>
    </div>
  </aside>
  <main class="L_centerCol__e">
    <div class="W_head__i"><strong>Redesign the command deck</strong><span>Purifier workspace</span></div>
    <div data-conversation-region="chat">
${messages}
    </div>
    <div data-composer-card>
      <div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p>Ask for the next change</p></div>
      <button type="button" aria-label="Send message">↑</button>
    </div>
  </main>
</div>
<script>
window.__clicks = []
for (const node of document.querySelectorAll('[data-row-key], [data-action]')) {
  node.addEventListener('click', () => window.__clicks.push(node.getAttribute('data-row-key') ?? node.getAttribute('data-action')))
}
window.__deckCommands = []
window.__commandUi = {
  register: (contribution) => {
    window.__deckCommands.push(contribution)
    return () => {
      const at = window.__deckCommands.indexOf(contribution)
      if (at >= 0) window.__deckCommands.splice(at, 1)
    }
  },
}
window.__localeActive = 'en'
window.__localeListeners = []
window.__locale = {
  getSnapshot: () => ({ active: window.__localeActive }),
  subscribe: (listener) => {
    window.__localeListeners.push(listener)
    return () => {
      const at = window.__localeListeners.indexOf(listener)
      if (at >= 0) window.__localeListeners.splice(at, 1)
    }
  },
}
window.__setLocale = (language) => {
  window.__localeActive = language
  for (const listener of [...window.__localeListeners]) listener()
}
window.__setTheme = (dark) => {
  if (dark) document.body.setAttribute('data-ds-dark-theme', '')
  else document.body.removeAttribute('data-ds-dark-theme')
}
</script>
</body></html>`
}

/**
 * The page the mark is read on: nothing but a body. The bot is this bundle's own
 * mark rather than a dress on the shell's, so what it needs from a page is a
 * place to stand — and what it is read against is its own drawing, rasterized.
 * @returns the HTML.
 */
function gazeFixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>mark</title>
<style>body { margin: 0; background: #101014; color: #e8eaed; }</style>
</head>
<body></body></html>`
}

import { BOOT } from './boot.mjs'

/**
 * Build the plugin context the page mounts with. Cordis hands an effect callback
 * no context of its own, so neither does this.
 * @returns the page-side setup expression.
 */
const MOUNT = `(() => {
	const hooks = []
	let hookAt = 0
	let idSeq = 0
	const react = {
		useRef: () => ({ current: null }),
		// A callback ref is called with the element at the commit that binds it, and
		// its own return value is the cleanup React keeps. The stub is the identity,
		// which is what the mark's paint path is reached through below.
		useCallback: (callback) => callback,
		// React runs an effect after mount and keeps what it returns; the dock
		// check below renders the seat occupant itself and runs that effect.
		useEffect: (callback) => { (window.__effects ??= []).push(callback) },
		// React hands every component instance its own id, and two of this bundle's
		// marks can be on screen at once — the brand row's and the collapsed rail's.
		// The stub counts, which is what lets a check read that the two masks are
		// two masks rather than one mask referenced twice.
		useId: () => ':r' + (idSeq++) + ':',
		// State slots persist across the render passes the checks drive, the way
		// React keeps them, and a pass begins at window.__render below.
		useState: (initial) => {
			const index = hookAt++
			if (hooks.length <= index) hooks[index] = typeof initial === 'function' ? initial() : initial
			return [hooks[index], (next) => { hooks[index] = typeof next === 'function' ? next(hooks[index]) : next }]
		},
	}
	window.__render = (occupant, props) => { hookAt = 0; return occupant(props) }
	// The slots are one array for every occupant the checks render, the way one
	// component's are in React; a check that renders a second component lends it
	// a fresh array and gives the first one's back when it is done.
	window.__hooks = hooks
	const passthrough = (type, props) => ({ type, props })
	const api = window.__row.factory((name) => {
		if (name === 'react') return react
		if (name === 'react/jsx-runtime') return { jsx: passthrough, jsxs: passthrough }
		throw new Error('unexpected require: ' + name)
	})
	window.__disposers = []
	window.__invoked = []
	// The config-forms service as the shell exposes it to a client plugin: one
	// scope per namespace, and the projected knobs in its snapshot. It is built
	// once, outside the context, because the real service hands the same scope to
	// every reader — a fixture that built one per injection would move only the
	// last feature to ask. The shipped default leaves the vim layer off, so the
	// fixture serves the knob turned on — the state the app is in once the form
	// has set it — and everything below is about what the layer does while it
	// answers. The form's own claim on the Plugins page comes through the same
	// injection and is harmless here. A page that measures something other than
	// the layer seeds its own knobs instead of turning them on: the rail's page
	// reads a column, and a key table over it is only noise.
	window.__config = { vimEnabled: 1, ...(window.__configSeed ?? {}) }
	const watchers = []
	const scope = {
		getSnapshot: () => ({ value: window.__config }),
		subscribe: (listener) => { watchers.push(listener); return () => {} },
	}
	// The form's own page is rendered by the checks below — the import panel
	// lives inside it — so the scope those checks pass as a prop is this one.
	window.__scope = scope
	/** The Configure form's own move, seen by every feature that watches a knob. */
	window.__project = (next) => {
		Object.assign(window.__config, next)
		for (const watcher of watchers) watcher()
	}
	// The right column's services, and the read side of the slot registry. The
	// Fleet door is the one feature that mounts another plugin's view: dsh-context
	// registers its Fleet view in the conversation slot, and the door reads the
	// entry out of the registry on every render, registers a page type and its
	// body into the column, and closes the panel it left open when the entry goes.
	// So the ledger here is a page-side array the checks move, the tab registry
	// records what was registered and forgets it again when the door withdraws,
	// and the navigation face records which panels were closed. The view it holds
	// is one marker component, so a check can say the panel under the door is that
	// very function rather than a drawing of the bundle's own.
	window.__fleetStub = (props) => ({ type: 'fleet-view', props })
	window.__fleetLedger = [{ options: { id: 'fleet' }, component: window.__fleetStub }]
	window.__fleetWatch = []
	// Two features stand on these records: the Fleet door registers a page type and
	// reads it back, and the side conversation registers a protocol, a type, a tab
	// body and the seat under it. The registry therefore records every definition
	// and every claim, and each drive reads its own out by kind and key; the fleet
	// types below are that drive's view of the one array.
	window.__tabs = []
	window.__claims = []
	window.__openTabs = []
	window.__fleetClosed = []
	window.__sidePanes = []
	window.__sideHandlers = new Map()
	Object.defineProperty(window, '__fleetTypes', {
		get: () => window.__tabs.filter(definition => definition.kind === 'purifier-fleet'),
	})
	/** The Fleet door's own claim, for a drive that runs outside this closure. */
	window.__fleetBody = () => window.__claims.find(claim => claim.options?.key === 'dsh-purifier/fleet') ?? null
	const slotService = {
		entriesOfSlot: (key) => key === 'conversation.view' ? window.__fleetLedger : [],
		entries: (key) => key === 'conversation.view' ? window.__fleetLedger : [],
		subscribe: (key, listener) => { window.__fleetWatch.push({ key, listener }); return () => {} },
		inject: (key, callback) => {
			const claim = { key, ...callback() }
			window.__claims.push(claim)
			return () => {
				const at = window.__claims.indexOf(claim)
				if (at >= 0) window.__claims.splice(at, 1)
			}
		},
		register: (options, occupant) => ({ options, occupant }),
	}
	const fleetTabs = {
		register: (definition) => {
			window.__tabs.push(definition)
			return () => {
				const at = window.__tabs.indexOf(definition)
				if (at >= 0) window.__tabs.splice(at, 1)
			}
		},
	}
	const fleetRight = {
		openTabs: { getSnapshot: () => window.__openTabs },
		close: (tabId) => { window.__fleetClosed.push(tabId) },
		// The two calls the side conversation makes on the same face: the open that
		// puts its pane up, and the close handler that puts the fork away with the tab.
		openResource: (address, options) => {
			// The column's own contract, so the fixture cannot be kinder than the shell:
			// a kind nothing registered throws where it is opened.
			if (options?.kind !== undefined && window.__tabs.every(definition => definition.kind !== options.kind)) {
				throw new Error('sidebarRight: no tab type is registered as "' + options.kind + '"')
			}
			window.__sidePanes.push({ address, options })
		},
		registerCloseHandler: (kind, handler) => {
			window.__sideHandlers.set(kind, handler)
			return () => { window.__sideHandlers.delete(kind) }
		},
	}
	const ctx = {
		effect: (callback) => {
			const dispose = callback(ctx)
			if (typeof dispose === 'function') window.__disposers.push(dispose)
			return dispose
		},
		inject: (deps, callback) => {
			// The configuration form's own service, and the three the import panel
			// leans on after an import: every one of them is answered with the same
			// context, so a feature reads whichever of them it named. The peer
			// services a page may seed instead — the locale, the slash menu's own
			// registry and the composer's trigger pipeline — are answered only when
			// that page seeded one: a page that did not is a page the service does
			// not exist on, which is the state every feature that injects it already
			// has to survive, and the seam the fixture has always had.
			const forms = {
				get: () => scope,
				whileServed: (namespaces, ready) => { ready(); return () => {} },
			}
			const seeded = (name) => name === 'locale' ? window.__locale
				: name === 'commandUi' ? window.__commandUi
					: name === 'inputTriggers' ? window.__inputTriggers
						: name === 'resources' ? window.__resources : undefined
			const standing = (name) => name === 'configForms' || name === 'sessions' || name === 'workspaces' || name === 'uiWorkspace'
				|| name === 'slots' || name === 'sidebarRightTabs' || name === 'sidebarRight'
			const served = (name) => name === 'configForms' ? forms
				: name === 'slots' ? slotService
					: name === 'sidebarRightTabs' ? fleetTabs
						: name === 'sidebarRight' ? fleetRight : seeded(name) ?? ctx.get(name)
			if (deps.some((dep) => standing(dep) === false && seeded(dep) === undefined)) return () => {}
			if (deps.some((dep) => standing(dep) || seeded(dep) !== undefined)) {
				callback({ ...ctx, get: served })
			}
			return () => {}
		},
		// The shortcut service as the shell exposes it to a client plugin: a
		// catalogue for reading, and the registry behind it for running. Only
		// session.rename is in the catalogue, so the rename command has to take
		// the registry route and the new-session command has to fall through to
		// the control that advertises its key.
		get: (name) => {
			// The three services the rail's directory reads are answered with what
			// the page seeded, when it seeded anything: the Session list is a store
			// of its own, and the archive set and the open Session are two more, so
			// a page that wants a directory to draw has to be able to hand them
			// over. Nothing seeded is the standing fixture — a refresh counter, one
			// Workspace, and a navigation sink — which is what every other page
			// reads.
			if (name === 'sessions') {
				return Object.assign({ refresh: () => { window.__refreshed = (window.__refreshed ?? 0) + 1; return Promise.resolve() } }, window.__sessions ?? {})
			}
			if (name === 'workspaces') {
				const list = { getSnapshot: () => ({ items: [{ workspaceId: 'w1', path: '/tmp/ws', title: 'ws' }] }) }
				return { list: Object.assign(list, window.__workspaces ?? {}) }
			}
			if (name === 'uiWorkspace') {
				return Object.assign({ openSession: (id) => { window.__opened = id } }, window.__uiWorkspace ?? {})
			}
			if (name === 'theme') {
				// The shape the installed service has, read out of its own bundle: the
				// snapshot getTheme() answers with carries preference, fontSize, active,
				// themes and revision, and setTheme refuses an id that is not a
				// registered theme — the throw the layer's :theme is written around. The
				// state lives on the page because the service is asked for again on every
				// command.
				window.__themes ??= []
				window.__preference ??= 'system'
				const themes = ['light', 'dark']
				return {
					getTheme: () => ({
						preference: window.__preference,
						fontSize: 14,
						active: { id: window.__preference === 'system' ? 'light' : window.__preference, colorScheme: 'light', tokens: {} },
						themes: themes.slice(),
						revision: 1,
					}),
					setTheme: (id) => {
						// No template literal here: this whole stub is written inside one.
						if (id !== 'system' && !themes.includes(id)) throw new Error('theme "' + id + '" is not registered')
						window.__themes.push(id)
						window.__preference = id
					},
				}
			}
			return name !== 'shortcuts' ? undefined : {
				catalog: { getSnapshot: () => [{ id: 'session.rename', label: 'Rename session', aria: 'Meta+Alt+G' }] },
				registry: { invoke: (id, context) => { window.__invoked.push({ id, context }) } },
			}
		},
		// The slot service as the shell exposes it: claiming a declared slot runs
		// the callback, whose registration the checks read back.
		slots: {
			inject: (key, callback) => { (window.__claims ??= []).push({ key, ...callback() }); return () => {} },
			register: (options, occupant) => ({ options, occupant }),
		},
	}
	api.apply(ctx)
	window.__remount = () => {
		for (const dispose of window.__disposers.splice(0)) dispose()
		api.apply(ctx)
	}
	return true
})()`

export { fixture, lateFixture, railFixture, seatFixture, scrollFixture, orbFixture, longFixture, threeFixture, gazeFixture, deckFixture, BOOT, MOUNT }
