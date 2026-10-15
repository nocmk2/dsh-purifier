# dsh-purifier

![Purifier](docs/logo.svg)

Profile bundle for DSH Web: clears the sidebar's background, hides the brand
title and the blank-session hero, and puts a bot whose gaze follows the pointer
where the brand mark was. It also carries **purifier core** — an orchestration
engine with three agent modes, Protoss, Zerg and Terran, that appear in the mode
picker beside Standard and Creator.

## What it is

Two things, one package.

The cosmetic half is one browser plugin. It contributes a stylesheet, one slot
occupant, and a vim layer that drives the whole shell from the keyboard:

- **Transparent sidebar.** The left column paints the sidebar fill token, plus —
  on macOS — a tint and two blue washes over the window's vibrancy material, so
  the vibrancy never reaches the sidebar. The stylesheet clears that background
  on the column itself and outranks all three shipped rules, including the dark
  variant and the Reduce Transparency pair. The fill *token* is left alone: the
  workspace browser fades its session list into it, and clearing it would cut
  the fade off. Off macOS, where no vibrancy material stands behind the frame,
  the sidebar's own column paints the fill; a direct-child rule clears that too.
- **A bot in the mark's box.** `sidebar.brand.mark` — the slot the shipped whale
  mark occupies, in the expanded brand row and in the collapsed rail — now
  carries a ball with two eyes punched through it, aimed at the pointer. It
  ranks below the official occupant's default, so that registration stays and
  yields the cell.
- **The purifier mark on the package.** `package.json` declares `icon.svg`, and
  the shell's plugin inventory draws it in the Installed list, on the bundle's
  card and on its page — the row that used to show the panel's default artwork.
  It is [purifier](../purifier)'s own mark, the one that project's README opens
  with and its site serves as a favicon. See [The logo](#the-logo).
- **No title.** The *shipped* wordmark beside the mark is hidden, so the row keeps
  no product name of its own — what stands there instead is the custom wordmark
  below, and the mark's box stays the bot's.
- **A wordmark of its own.** `sidebar.brand.name` — the cell the shipped product
  wordmark occupies — now carries a text wordmark: Avenir Next 600 at the shell's
  own 18px, filled with a carbon weave, and edited in place with a double-click.
  It ranks below the official occupant's default, so that registration stays
  underneath and the cell returns to it when this bundle unmounts. See
  [The wordmark](#the-wordmark).
- **New Session as a row.** The shipped control is a filled 38px bar; it takes
  the box of the panel rows below it instead — no fill, no border, their hover
  surface, gutter, rhythm, glyph and label weight, left-aligned. Only the expanded
  bar: the label is what the rules are scoped by, and the collapsed rail keeps the
  shipped control.
- **A live glow on the running task.** The session row of a task that is running
  carries a gradient light along its edge that breathes. The gradient sweeps the
  accent toward white and back: it used to run into the success green, which the
  app reserves for a finished task and which read as a green wash on a light
  ground. It hangs off the ongoing
  state dot the shell already renders, so it appears and disappears with the task
  itself, and it stands down for the drag insert markers that own the row's
  pseudo-elements. One knob draws it or does not: what that switch takes is the
  light, never the state.
- **The same light on the group above it.** Fold a Workspace group and its Session
  rows leave the document, the running one among them. The group's own row is
  what stays, so its leading glyph takes the accent and breathes on the same
  cycle — read from the shell's Session list rather than from the page, which no
  longer holds the answer. See [The group above it](#the-group-above-it).
- **A notice when you are away.** A task handed to the agent is a task its
  reader walked away from, and everything above is drawn on a page nobody is
  looking at. While the window is not in front, a Session that finishes, or one
  that stops to wait on an approval or a question, raises one system
  notification titled with its name; a click brings the window back to that
  Session. See [The notices](#the-notices).
- **An activity orb instead of a spinner.** The ring that marks that row is
  replaced by a turning sphere of particles, drawn on a canvas over it.
- **A phone glyph instead of the mobile-device row.** `dsh-plugin-mobile-gateway`
  puts a full-width "移动设备" button in the sidebar footer, above the account row.
  Only its glyph is kept, and it moves onto the account row's own line.
- **A composer card at the conversation's radius.** The card ships at the panel
  step — 28px, the tier the shell otherwise keeps for dialogs — while everything
  it sits among is a step down: the bubbles and the attachment cards take 20px,
  the code blocks and menus 16px. It takes the conversation's 20px, and so does
  the dashed outline the no-workspace state draws on it.
- **A composer button drawn into the field.** The send arrow, and the stop
  square that takes its seat while a task runs, ship as a 34px disc in the info
  fill — the one blue left in a neutral composer — in a row of 28px controls it
  outgrew and sat 2px below. Both leave the row for the card's own bottom-right
  corner, and it is not drawn as a button there: no ring, no surface under the
  pointer, no size of its own — a stroke of the card's ink, 15px of mark inside
  the 28px box, redrawn as an arrow rising off a line and answered by ink rather
  than by a shape. The stop is the one state allowed a surface: a ghosted disc
  with a crisp 9px square in place of the shipped blob. See
  [The composer button](#the-composer-button).
- **A drawn caret.** The composer's caret ships in that same accent, and this
  bundle's own box on the Plugins page ships the browser's. Both are replaced by
  one overlay — a bar, a block or an underscore, in the text's own ink, at a
  thickness and on a blink the knobs set — and the field's own caret is taken
  down only while the overlay is up. See [The caret](#the-caret).
- **A two-stop collapse.** The shell's collapse is one boolean, and on macOS a
  collapsed column is zero wide — there is no rail to fall back to. This adds
  one: the first click narrows the column to the brand mark's own box, icons
  only, a character under the names one character already says, and the
  Sessions themselves under those — one tile per row, the open one filled,
  running work lit from within in the shell's own ink; the second hides it the way the
  shell's own collapse does. The button itself is taken off the column and
  stands in the window's chrome, in the box the shell's own sidebar control
  occupies once the column is gone, so a click never moves it. See
  [The mini rail](#the-mini-rail).
- **The view switcher on the side.** The conversation head keeps the view tabs in
  a row of its own grid, which is what makes it 76px tall and its hairline stand
  that far down the column. The strip leaves that row for a rail hanging from the
  head's leading corner, stood on its end at the column's edge, and the head drops
  back to the one row the shell draws for a Session with a single view. See
  [The session head](#the-session-head).
- **Vim keys over the whole UI.** A modal layer — NORMAL takes the keys, INSERT
  gives them back — that walks the rendered document rather than a model of the
  app, so it keeps working when the shell changes. It ships off, so the shell
  keeps its own keys until `vimEnabled` is turned on. Its status line is a
  list-slot occupant of the shell's own composer dock, so the mode reads beside
  the turn stats in the shell's type rather than in a pill over the page. See
  [The vim layer](#the-vim-layer).
- **No hero.** The blank-session view centres a headline row holding the whale
  mark, the product headline, and the Preview badge. That row is hidden whole, so
  a new session shows the composer alone. It is reached through the hero stack
  rather than by its own local name: `headline` is also declared by the context
  meter and the approval card, and hiding those would be a defect.
- **A completion of the draft.** One second after the typing stops, the model is
  asked to continue the composer's draft, and the continuation is drawn after the
  caret in the shell's own caption grey with a `Tab` chip at its end. Tab takes
  it, through the shell's own asynchronous insertion; Escape, the next keystroke,
  or a caret moved anywhere else puts it away. It is the one feature here that
  talks to a model, so it also has the first of the four host routes this bundle
  registers. See
  [The completion](#the-completion).
- **A note under a command waiting for approval.** The approval card shows a
  command and two buttons, and `git clean -fdx` looks the same size as `ls` in
  a code face. The card's detail cell keeps the command and adds one sentence
  under it — what it will do and what it changes, the irreversible part first —
  from the model the composition already selects. The buttons are never
  touched. See [The approval note](#the-approval-note).
- **A side conversation.** `/side` cuts the conversation on screen into a fork of
  itself, opens the fork in its place, and asks a question there — under
  guardrails that make the inherited history reference material rather than a
  task, and keep the side to inspection. `/side what changed?` carries the
  question on the same line. Escape at an empty composer goes back and puts the
  fork away, and so does navigating off it. See
  [The side conversation](#the-side-conversation).
- **A command line of your own.** A draft whose first character is `!` is not a
  message: it runs in the Session's own workspace — through the composition's own
  shell executor, on the same trust fence as the rest of this bundle's routes —
  and its output is drawn in a console above the composer as the command writes
  it, with the exit code, the working directory and both streams. The model never
  sees it unless the reader hands a settled run over: one control puts it into
  the draft, fenced, for the reader to ask about and send. `↑`/`↓` walk what has
  been run, Escape leaves the line, and the corner's send button runs it rather
  than sending it, so a marked line can never reach the model by accident.
  See [The command line](#the-command-line).
- **A board for a purifier core run.** `core_run` blocks until its run settles,
  and while it is out the conversation shows one tool call that says nothing.
  The session head carries a control beside the shell's own background-jobs
  list — `core 2/5` and a dot that breathes while work is out — which opens the
  plan as the engine moves it: the objective, one row per node with its state,
  what it found or what it was for, its attempts and what it waited on, and the
  verifier's verdict. A Session that never declared a plan draws nothing. See
  [The core board](#the-core-board).
- **A conversation imported from another agent.** The foot of this bundle's
  configuration page carries a panel that reads what the *other* coding agents on
  this machine kept — Claude Code, Codex, Gemini CLI, OpenCode, the Cursor CLI,
  Factory Droid, the Grok CLI, Cline and the DeepSeek CLI — and writes any one of
  them, or a ticked batch of them, into a Session
  of this harness: the imported turns become the context the next reply is
  written against, so the conversation continues here rather than being merely
  readable. The transcript trees are read by the host half, the Session is
  written through the persistence seam the agent loop itself uses, and the panel
  reports what landed and opens it. See [The import](#the-import).

Everything except the bot, the rail, the notices, the vim layer, the completion,
the approval note, the side conversation, the command line, the core board and
the import panel is pure CSS
and applies to whatever mounts later. The bot shadows one cell, by the priority
rule the slot system already has. The rail writes one grid track and one
attribute on the document element. The completion occupies the composer card's
floating overlay and asks the host for one line of text. The side conversation
claims a row in the command menu, a source on the same trigger, and a seat in
the composer dock, and it is the second feature to ask the host for anything. The
command line occupies the same floating overlay the completion does, writes one
attribute on the composer card, and is the third feature with a host half: the
one route here that runs something. The import panel is the fourth and the only
one that is not the browser half's to finish — it asks the host what this machine
has, and the host answers by writing a Session, which is why the panel is a page
of its own rather than an effect on the shell. The approval note takes the
approval card's detail cell and asks the host for one sentence, the completion's
call about a different text; the core board takes a seat in the session head and
reads what the engine posted, the one route here whose answer another row of this
package wrote. The notices ask nothing of the host at all: they follow the shell's
own Session status and speak through the platform's notifications.
The logo occupies no cell at all: it is a file the manifest names.

## The running-task glow

![The running row's glow at three points in its breath, then an idle row, in the light and dark themes](docs/running-edge.png)

The hook is the shell's own activity marker: of every `StateDot` state, only
`ongoing` renders an `<svg data-state="ongoing">` rather than a dot span, so that
attribute names exactly the rows with live work — a running session, or one whose
subagents are running.

The light is the row's `::before`: the gradient, blurred and set just outside the
row, so nothing is drawn *on* the edge and the row keeps its own shape. The
gradient is one hue — the accent, mixed 40% toward white at its middle — so it
reads as the same activity light the orb and the loader use, in either theme. It
breathes on a 4.6s cycle while a 29.8s drift walks the gradient along the row, so
the light travels while it pulses. The breath is kept narrow — the halo stands at
0.22 and the breath carries it between 0.14 and 0.34 — because a wide one, which
this opened with at 0.18 to 0.62, read as a lamp switching rather than as a light
breathing. It takes neither layout space nor the pointer.

An earlier cut also drew a crisp 1px masked ring on `::after`. Dropping it leaves
the row borderless: the halo alone reads as light rather than as a box. To bring
it back, add a `::after` rule with `padding: 1px`, `border-radius: inherit` and
the `content-box` + `exclude` mask pair, and give it the same two animations.

`@media (prefers-reduced-motion: no-preference)` wraps both animations: with
reduced motion the edge stays lit and still, which still says "running".

`glowEnabled` is the switch, and it is read as the element's own existence: the
halo is generated by its `content`, so off is `content: none` — not a dimmed
light but one that is not in the document at all, with no box to blur and no
animation left to run on. The reduced-motion still version above and this switch
are independent, and the switch is the one that takes the light away. What the
row keeps either way is the shell's own ongoing dot: that is the state, and the
light was only ever how it moved.

![The same sidebar with the switch on and off: the running row's halo and the group's, and what stays](docs/glow-switch.png)

Read left to right: with the switch on, the running row wears the halo and the
group's glyph wears its own; with it off, both are gone — not dimmed, not painted
at zero, absent — while the rail's running tile keeps its still fill, which in a
column of characters is the only thing that can say a Session is working, and the
group's glyph keeps the accent. The switch is a preference about light, not about
what the app reports.

## The group above it

![The group row's icon at three points in the same breath, then an idle group, in the light and dark themes](docs/group-run.png)

A Workspace group is a fold: its own row, and the Session rows under it. Fold it
and every one of those rows leaves the document — the glow, the orb and the
activity dot are unmounted with it — so the running light a folded group had is
gone, and the row that was folded is the only thing left on screen that could
say anything about it. So that row says it: its leading glyph takes the accent
and breathes.

The state cannot come from the document, for the same reason, so it comes from
the two snapshots the workspace browser itself derives its rows from:
`ctx.sessions.list` (a Session is live when it is running or when one of its
subagents is — the ongoing dot's own pair, except that a pending interaction
outranks that dot and does not outrank this light: a Session waiting on an
approval is still working) and
`ctx.workspaces.list` (which accounts Sessions to groups). A Session no Workspace
accounts for is the shell's ungrouped bucket, whose key is the empty string. What
*is* read from the document is the tree: which group nests in which is the
shell's grouping mode made visible — a child's section stands inside its
parent's — and a group whose child is folded renders no child section at all, so
the relation is remembered from the last time it was on screen. Either snapshot
moving re-reads the groups, which is what turns a folded group's light off when
the work inside it ends, with no row left to observe.

The light is the running row's own, one level up: the accent, the same 4.6s
breath, and a soft halo on the glyph's `::before` — generated before the glyph,
so the halo sits behind it and the icon stays crisp. The halo borrows the row
glow's keyframes outright rather than retiming them, and holds at the same 0.22
in its still state, so a viewer who asked for reduced motion keeps a lit, quiet
glyph. The same switch stands this light down: it takes the halo and the swing —
the halo's `content`, the glyph's iteration count — and keeps the colour, because
a running group is still a glyph in the activity accent, which says the state on
its own. Only the glyph is dressed, never the row: the mark is scoped to the row
in the rules, and the CSS is only ever applied to a row the pass has marked.

Two details worth keeping: the `_folder` and `_chevron` local names are declared
by other packages too (a conversation's folder chip, every disclosure chevron in
the shell), so both are named only inside the marked row; and the chevron is
dressed beside the folder because hover swaps one for the other — the light
should not leave with the glyph it was drawn on.

## The notices

Everything this bundle draws about running work — the row's light, the group's
glyph, the rail's tile — is drawn on the page, and a page is only read while it
is in front. The moment that matters most is the one where it is not: a task
handed to the agent is a task its reader walked away from, and an agent that
stops on an approval or a question is waiting on someone who is not looking.

**What raises one.** Two transitions, and only while the reader is somewhere
else — the page hidden, or the window holding it not the one with the focus:

- a Session that **stops running** says `Finished — your turn`;
- a Session that **starts waiting on the reader** says what for: an approval
  (`Waiting for you to approve bash` when the request names its tool), a
  question, or a plan put up for review — the three pending-interaction domains
  the shell itself registers, plus a sentence for any domain this build does not
  know.

A wait outranks a finish, because it is what the reader has to act on: a Session
that stops running *because* it is waiting on an approval is a Session waiting on
an approval. An interaction is news once, and the next one is a new object and
news again, which is what a run of approvals is. The notice is titled with the
Session's own name in the list — the label the reader will look for when the
window comes back — and tagged per Session, so a newer one replaces the last
rather than stacking. Its sentence is in the shell's language.

**Where the state comes from.** `uiSession.sessionStatus` — the map the
sidebar draws the running dot, the pending badge and the unread mark from — so
nothing here decides what "running" or "waiting" means. Only top-level Sessions
speak, the ids the Session list names: a subagent or one of the core engine's
workers finishing is a step of the task, not its end, and a run that fans out to
eight workers is one notice rather than nine. The first snapshot is a baseline,
not news: a page that opens onto a Session already waiting has its reader
looking at it.

**What a click does.** It brings the window forward and opens the Session
through the shell's own navigation — the call a session row makes — and takes
the notice down. The window coming back takes down every notice the page raised:
they were for a reader who was away. A reader looking at another Session in the
same window is not away, and gets nothing — the shell's own unread mark is on
the row beside them.

**Permission.** In the desktop app a notice is shown at once. A page whose
permission is still undecided asks the moment the first notice is due, once; a
refusal is final, and nothing here asks again or falls back to anything louder.
`notifyEnabled` is the switch.

`verify.mjs` moves the status map the way the shell does and reads back what the
platform was asked to show: the baseline, the finish and the wait, the tool
named, the subagent kept quiet, the interaction not announced twice, the click
and its navigation, the window coming back, the language, the switch, and the
permission asked once and taken as final.

## The running loader

![Four phases of the orb at 56px, then the same at its real 14px, magnified 6x](docs/loading-orb.png)

The shipped loader is a ring plus a sweeping arc, two `<circle>`s the shell renders
inside `StateDot` for the `ongoing` state. Both are hidden, and the activity orb is
painted over the loader's box.

That needs a canvas, so this is the one part of the bundle that runs per frame:

- **The model is purifier's** (`../purifier`, `src/modes/tui/widgets/particles.rs`):
  a golden-angle lattice walked pole to pole, yaw at `t` and pitch at `0.7t`, and
  an orthographic projection. Particles behind `depth 0.18` are culled, as purifier
  culls them for a small widget. The lattice is precomputed once — including each
  particle's ring radius, which never changes — so a frame does the two rotations,
  a projection and a table read per particle.
- **Depth is opacity, not darkening.** Purifier multiplies each particle toward
  black by `0.2 + 0.8 * depth^1.5`. That works on a terminal's own background, but
  here the sidebar is transparent: the dark particles showed up as a ring of black
  specks wherever the sphere curved away. The accent is drawn at
  `0.3 + 0.7 * depth^1.2` instead, so the far side of the ball fades into whatever
  is behind it — vibrancy, wallpaper, or the light theme — and never darkens on top
  of it. Size still falls off with depth, which is what keeps the volume. That
  curve is a pure function of depth, so it is baked into a 257-entry table once and
  read per particle: a frame spends no `Math.pow` on it.
- **The canvases belong to the plugin.** They live in `document.body` and are moved
  over their loaders by `transform`, because the row's children are React's and
  injecting into them would fight reconciliation. One canvas per visible loader.
- **Boxes are re-measured on scroll, on resize and on a 1s tick**, never per frame,
  and each canvas is sized to the loader's box at `devicePixelRatio`.
- **The accent is resolved through a probe element** — reading a custom property
  returns its `var()` chain, not a colour — and only while an orb is on screen:
  that read forces a style resolution, so a plugin with nothing to draw does not
  make one.
- **The animation stops when no loader is on screen**, and skips work entirely
  while the document is hidden.

A viewer who asked for reduced motion gets the sphere with no rotation.

## The New Session row

The shipped control is a 38px bar with an elevated fill, a 0.5px border, a 500
label and a centred run. It is the first entry of the list the panel rows under
it belong to, so it takes their row instead: transparent, no border,
`min-height: 36px`, the rows' 7/8 padding and 2px inset, their
`--dsw-alias-interactive-bg-hover` surface on hover, an 8px gutter, a 400 label,
a left-aligned run, and the 4px the list keeps between its entries. Its glyph is
the one part the row box cannot size — the bar ships an emphasized 14px one where
the panel glyphs are 16px at a 1px stroke — so the icon's own width, height and
stroke are set here.

Two qualifiers carry those rules. The label is one: it renders only while the
sidebar is expanded, so the rail — 36px, glyph alone, centred, on the 12px
rhythm its own list keeps — keeps the shipped control. The layout column is the
other. The fill is painted by four shipped rules, and the strongest of them,
macOS in the dark theme on hover, reaches (0,4,0); a plain
`html [class*='_newSession']` rule sits at (0,1,2) and would lose. The column
that owns the bar stands in the selector, so the row wins on weight rather than
on `!important`.

The rhythm is written as `margin-bottom` alone. The sides keep the shipped 2px
inset, and the top the 8px margin the Windows titlebar's own rule writes — a
`margin` shorthand here would outrank that rule and pull the bar up under the
caption.

## The mini rail

![Left: the rail before — a column of icons over a hole the height of the window, and a footer wider than the column. Centre and right: the rail now, at its default width and at its narrowest, with the Session directory in that hole and every footer seat on its own line.](docs/mini-rail.png)

The shell's collapse is one boolean, and on macOS — and behind the Windows
caption — a collapsed column is *zero* wide: the 56px icon rail the other
platforms keep is not there. So there is nothing between the sidebar and no
sidebar, which is what this adds: the collapse's first stop is a rail as wide as
the brand mark's own box, and the second hides the column the way the shell
always did.

Three pieces make it, and no listener on any button:

- **The stage.** `data-purifier-rail="mini"` goes on the document element while
  the rail stands, and comes off again the moment the column is expanded or
  hidden. Every rule in `55-sheet/120-mini-rail.css` is scoped by it, so the
  bundle restyles the sidebar only in this one state and the shell's own two are
  untouched.
- **The track.** The rail's width is the first `grid-template-columns` track of
  the frame, and the frame writes it inline — a zero on macOS, 56px elsewhere —
  so the rail rewrites that one track and leaves the rest of the template to the
  shell's solve. `data-sidebar-collapsed` and the frame's own `style` attribute
  are the two things watched; the write is idempotent, so its own mutation never
  comes back as work.
- **The stage machine.** `toggleSidebar` on the layout service is the one door
  into the collapse — the sidebar's own control, the window-chrome control macOS
  draws once the column is gone, and the keyboard shortcut all call it — so the
  rail patches that one method. From the rail a click takes the second stop
  without asking the shell for anything (the column was already closed); from
  hidden it is the shell's own expand, and the stage returns to the rail for the
  next collapse. The patch is dropped, and the method restored, when the row
  unmounts. The move between the two stops is eased on the shell's own curve: the
  shell stamps its animating attribute for its own toggles, and the second stop is
  not one of them, so the rail stamps the frame for the length of the move itself.

The button itself is not on the column. A control drawn on the sidebar travels
with every collapse — this one went from the column's right end to the rail's
head, better than two hundred pixels away, and a reader who clicked it had to go
and find it again — so the toggle is given the one box in the window that does
not move: the seat the shell mounts its own sidebar control in once the column
is gone, beside the window's buttons, 88px in and 11px down, and 12px in on
fullscreen, where there is no band of buttons to clear. Every state keeps that
box, and each state is a different copy of the same button. Expanded, the
sidebar's own toggle is drawn there — the same 28px box the window chrome gives
its controls, off the column and fixed in the window. While the rail stands, the
shell's own seat draws its control on those same two numbers, and it is that
control which takes the second stop, so the pointer that collapsed the column is
still over the button that opens it. With the column gone the seat stands alone,
and the sidebar's copy of the button steps out of the way rather than doubling
it. The rule is scoped by the window strip, which the darwin shell renders —
the desktop window and a browser served by a macOS host wear the same band, and
the same seat — while behind the Windows caption the shell already pins its own
toggle at the window's left edge, and a platform with no strip has no seat to
stand in.

The rail's head, then, is the mark's cell and nothing else. It is still the
shell's toggle — the shell is what draws the bot in the rail — so the sheet
answers what the shell would do with it (the hover swap, the button face, the
bubble), and the script takes it out of the tab order while the rail stands: a
cell that looks like the brand mark is not offered to the keyboard as a control
the pointer cannot use. The shell's own shortcut still reaches the patched
toggle whether or not a control is on screen, and the head hands itself back the
moment the column is expanded again.

The rail has no labels: the shell unmounts them with the wide content, and what
is left in the DOM is the accessible name it already publishes for the tooltip.
So a control's own name is shortened and written onto it as
`data-purifier-mark`, which the stylesheet draws under the glyph with `attr()`.
The rule is scoped by the attribute itself, so a control the shell gives no
accessible name carries no empty line under it, and the collapse toggle is
skipped out of the pass: its cell is the brand mark's, which already shows what
it is.

What a name shortens to is the knob's business (`railMarks`). A Han, kana or
Hangul name is a word in one character — 会话 is 会 — and that is the whole label
the reader needs, so those draw their first character. A Latin one is not: `NS`
for *New session* is a code the reader has to learn, `N` is worse, and the rail
is narrow enough that a caption nobody can read is only noise — so a Latin label
draws nothing by default and leaves the name to the tooltip the shell already
shows on hover. `railMarks=2` asks for the initials of the first two words
anyway, and `0` draws no character at all.

Geometry is one number, and everything else is derived from it. At the default
(`railWidth` 40) the rail is the brand mark's 32px box plus 4px a side, its rows
are 32×33 stacks — the shell's 17px glyph over a 12px character on the shell's
caption ink — and the icons are centred in the column. Turning the knob up grows
the *box* with it, up to the 36px the shell's own rail draws its controls in, and
the glyph (16→18), the character (11→13px) and the row's height step with it, so a
wider rail is a bigger rail rather than the same one with more air around it. At
the widest setting the two geometries meet: 36px rows in a 56px column are what
the shipped rail already is.

The mark's row is parted from the controls under it. A column of glyphs running
from the bot down reads as one list, and the bot is not an entry in it, so the
row that wears the mark opens a 12px gap and a hairline stands in the middle of
it — the directory's own seam, 12px of `border-l3`, which is what the two
partings have in common. The gap is the head's own bottom margin rather than a
row of its own, so nothing under it moves for it and the shell's boxes stay the
shell's. Which row is the head is the platform's business: the window strip on
macOS, where the shell draws the brand mark in the collapse toggle's own cell,
and the brand row everywhere else, where that toggle is a row in its own right.
The empty brand row macOS
leaves under the strip is already measured to nothing for the rail, which is
what lets one margin carry the seam on both — and the seam is drawn only while
the stage is on, so an expanded column keeps the shell's own rhythm there.

Hovering that head does not turn it into a button. The shipped rail swaps the
mark for the panel glyph the moment the pointer rests on the cell, hands the
cell the icon button's own hover face, and mounts the toggle's tooltip beside
it — a label written for a column the shell believes is gone. The cell is the
mark's here and nothing else — the button is the one standing in the window's
chrome — so hover takes neither the glyph, nor the face, nor the bubble, and the
cell takes no pointer at all. The bubble is the tooltip's own node, mounted
beside its anchor rather than inside it, so the sheet reaches it as the head's
sibling and by the role it publishes: the one name of it that is not a CSS
module hash. The shell's accessible name and focus ring are left alone: what the
cell is not, while the rail stands, is a control.

The workspace region is where the shipped rail disagrees most: its search row is
a 36px box with a 12px tail, and the add row's header keeps a 4px inset, so both
are rewritten to the row box — a rail narrower than the shipped one would
otherwise clip them.

What the region does *not* render is the point of the rail. Rail state draws the
two browsing controls and nothing else: the shell keeps the Session list out of a
collapsed column on purpose, which leaves a stack of glyphs over a hole the
height of the window — and the list is the one thing a reader collapses *to*
reach, running work included. So the rail draws its own, under those two
controls and over the box the shell leaves empty for it (`_listArea`): one tile
per row of the Session list snapshot, in the store's own order, each carrying the
character its title starts with and a click that opens it through
`uiWorkspace.openSession` — the very call the shell's own list rows make. The row
the shell has open is filled, taken from the selection store the shell persists
rather than guessed at, and it is the row the directory opens on: the box holds a
fraction of a long list under a scrollbar the sheet hides, so that tile is placed
at the head of it when the directory is first drawn and whenever the open Session
moves, while a reader's own scroll is left where it was found. A running Session
is *lit*: the tile fills with the
shell's own ink — `label-primary`, the colour the character on it is drawn in,
laid under the glyph at a low alpha and brightest along the top edge — and
breathes on the running glow's cycle, one stop higher than the glow's own swing
so the light never dims into the fill the open Session wears. The accent is what
a *row* says running in; a rail is a column of characters in one ink, and a hue
arriving in the middle of it reads as a second colour in a list that has only
one. Of the three lights this bundle draws around running work, this is the one
the switch leaves lit: `glowEnabled` is read here as the breath's own iteration
count, so off stops the movement and holds the fill at its still value, because
in a column of characters that fill is the only thing that can say a Session is
working. The ring that came first was measured
off the glyph, and at a Han character's own width a circle and the letter met;
it was also the one spinner left in a bundle that takes spinners out. A fill has
no edge to collide with, and the tile is the one box in the rail carrying
nothing else. A hairline opens the
run, because the rows above it are the shell's chrome and Sessions are not,
and a column of characters with no seam between them reads as one list.

![The card a tile shows while the pointer rests on it: the whole title, the state and how long ago it moved, and the folder the Session lives in.](docs/mini-rail-card.png)

A tile is one character — that is what makes the rail a rail — so the rest of
what the list knows about the Session is behind a hover: the whole title, whether
it is running, how long ago it last moved and the folder it lives in, on a card
that stands beside the rail rather than over it. It is this bundle's own card
rather than the shell's tooltip, which shows one line of the title after a second
in the platform's type; the state word and the "how long ago" are the only
strings this bundle writes for the rail, and the shell's locale service is read
at the moment the card is drawn rather than followed — a card is up for as long
as a pointer rests, and a watch nothing else wanted would hold a subscription for
the whole life of the rail.

Which rows those are is the shell's own rule rather than a second one: a
subagent's own Session is not a row (its parent's header carries it), a blank
Session is a row only while it is the one in view, and an archived Session is one
the reader has put away — so the rail draws exactly the rows the shell would, and
the archive set comes from the same Workspace registry the shell's own list reads
it from.

The directory is not a second scroller either: it is placed over the region's own
list area with a `translate` — the region's children are React's, and appending
to them would fight reconciliation — and it is measured and re-placed on the same
events that re-measure the rail (a knob move, a resize). Those are also the events
that change the shape of the box it is drawn in — a shorter window, a wider rail
and taller rows — and a box of a new shape moves the rows under a scroll position
chosen for the old one, so the open Session's row is brought back into view with
it. It subscribes to what it reads only while the rail is the state on screen;
expanded or hidden, the rail holds no subscription at all.

The foot is the other place the column meets other plugins. `sidebar.footer.action`
is a slot, and a rail that keeps the shell's own single-seat layout breaks the
moment a reader has two of them: with the account seat that is three controls
wider than the column, so the outermost hangs off the left edge and the middle
one rides the right one's box. A seat's own sheet often pins that layout with an
`!important` of its own, so the direction is asserted at the same weight here:
one control per line, each measured like every other rail row, each taking the
rail's own hover, and none of them drawing the platform's button face.

macOS is the one platform whose rail shares its top band with the window's own
buttons, and it is the platform whose seat for a sidebar control — the frame's
own `data-shell-leading` box, beside those buttons — is where the toggle stands
in every state. So the strip's own copy of that button is placed on the seat's
numbers rather than at the strip's right end, and the strip is left holding the
mark. That strip is measured for the 56px rail — it
cancels the column's inline padding with its own negative margins, keeps a 12px
inset and holds a 36px box — so in a 32px column the brand mark landed on the
traffic lights at (16, 18). In the rail the strip becomes the rail's first row
instead: no negative margins, the row box, centred, and the column starts at the
58px the expanded brand mark already sits at (52px strip − 12px tuck + 8px row
padding, the identity centred in the 60px row). Collapsing therefore never moves
the mark vertically, the window buttons keep their corner, and the empty logo
row gives up the row it keeps for the expanded brand.

Those buttons are also *wider* than the rail: three 12px circles 20px apart run
to 68px, which the column reaches only past its widest setting, so the panel's
own ground — the edge the column's transparent band gives up — ran between them.
Red and yellow on the material, the green entirely on the panel: neither half is
wrong on its own and together they read as a seam through the window's own
buttons. So the head of the rail wears that ground itself. The column paints the
`bg-base` the centre column paints, from the frame's own corner down over the row
the window's controls stand in — the lights' 12px circles open at 18px and the
seat the frame mounts beside them is 28px from 11px down, so 40px is that row —
and then hands the material back over the 18px under it, so the ground is whole
again on the line the rail's head opens at, which is the 58px above. It is the
column's own surface and not a band laid over the frame: the panel to its right
paints the same token from its own edge, so what the buttons stand on is one
surface across the seam, and the sheet has nothing to keep clear of. The
hand-back is *drawn* rather than cut, and that is the whole of it: a band that
simply stopped on that line is what this replaces, and what it looked like was a
rail sawn off at the top, with the mark hanging under the cut.

The width is also a gesture. The rail's right edge is its own handle — the shell
hides the sidebar's while the column is collapsed — and the sidebar's own handle
becomes the rail's once a drag passes the shell's floor, where the layout clamps
a dragged sidebar at 264px and what a reader is asking for is the rail. The
handle is the column's own side padding and nothing more, because a row is the
width of the box: a band any wider than that gap swallows presses meant for the
rows, and the directory is a column of one-character buttons where every pixel
belongs to the tile. A drag
writes the width it is at, and snaps to one of the two stops at either end: below
the knob's floor the column hides, past 64px it becomes the sidebar, and a
sidebar pulled in below 240px collapses into the rail. Letting go between 32 and
64 hands that width to the knob, which is what a dragged rail is asking for, and
every track a drag writes carries the same easing stamp — so the stop it lands on
arrives on the shell's own curve.

A drag is also the one gesture here with nothing said about it: the column
follows the pointer, and the only thing that changes on screen is the seam. So
the seam lights. While the pointer is down, one hairline of the shell's own
accent stands on that edge — brightest on the line the pointer took hold of it
on, and faded away over half a window above and below, so it reads as light
pulled out of a hand rather than as a border that was always there — and it is
*drawn* out of the grip over 220ms rather than switched on. It is placed from the
drag's own numbers and never the pointer's: below the shell's 264px floor the
width clamps and the edge stops following the pointer, and the edge is what a
reader is pulling. Letting go puts the light out where it was let go, on the
shell's own curve, and a reader who asked for reduced motion gets the whole ray
standing still.

The light is also what found the bug it would otherwise have been a lie about.
The frame's own watcher repaints the rail from the knob whenever the track moves
— and a drag's writes are track moves — so a width a reader pulled out was put
back under the pointer on the next turn of the observer, and the rail's own edge
drag could not be dragged at all. The stage paint now leaves the track to the
drag while a drag the rail owns is in flight, and takes it back the moment the
pointer is up.

`verify.mjs` drives the whole stage machine against a stubbed frame — expand,
collapse, the two clicks, a knob move, a row that mounts late, both mark
policies and the knob that moves between them, both drags and the stop each one
snaps to, the light each press pulls out and the edge it is aimed at, the press a
tile keeps for itself, the directory's tiles and the one
call that opens a Session, the card a rested pointer raises and what it says,
unmount, the tab order the head is taken out of and handed back, and the toggle
it hands back — and reads the stylesheet's own rules back,
including that every one of them is scoped to the stage and the mark attributes,
that a running tile is drawn in the shell's state colour, that the light is lit by
the frame's dragging stamp and by nothing else, that it is drawn out of the grip
only for a viewer who asked for motion, that macOS keeps
the window strip in the rail's own geometry, that the ground the window's
buttons stand in is the rail's own column wearing the panel's token over the row
those controls stand in and handing it back by the line the rail's head opens
at — and that no band is left over the frame it used to be laid on — that the
head keeps the mark while the
pointer rests on it — the glyph, the face and the bubble the shipped rail would
put there all answered — and that the head wearing the mark
carries the gap and the hairline on both platforms. The toggle's seat is read
there too: the two numbers every state keeps — 88 and 11, and 12 in fullscreen —
the head that goes back to being the mark's cell, the copy that steps aside once
the column is gone, and the seat's own bubble standing down where its copy would
be wrong. Where the seam *lands* is not
a fact about the sheet, so that half is `verify.browser.mjs`: the collapsed column
is built out of the sidebar's own numbers and the gap, the hairline's box and its
centre are read off the engine — on the strip, on the brand row, and gone again
the moment the column is expanded — and so is the ground: that the token the
column wears resolved to the panel's own colour, that the two are one surface
where they meet, that the opaque run covers the seat the frame mounts its
control in, that the material is whole again by the head's own line, that no
band is left over the frame, and that it is macOS's alone. The head is read
there with a real pointer resting on it, and the
row under it is read beside it: the head's label goes, the rows' own labels are
left where they are. And the seat is read there as the one thing the sheet
cannot answer — whether two boxes are one box: the sidebar's fixed toggle
against the frame's own absolute seat, in both window states and in fullscreen,
and the head's cell once the column has collapsed, with a real pointer and the
script's own tab-order write. The drag is real there too: the page's frame
is a grid with a track to write, so a mouse is pressed on the rail's own edge
band and moved out, and the light is read back where it lands — on the column's
own right edge, through the seam, lit while the pointer is down and out again
once it is let go.

## The session head

![Before: the head at 76px, its hairline standing under a second row of view tabs.](docs/conversation-head-before.png)
![After: the head one row tall, the switcher stood on its end at the column's leading edge.](docs/conversation-head-after.png)
![The other stop: the same rail on the column's trailing edge.](docs/conversation-head-right.png)

The view switcher is not chrome the head needs. The shell renders it as a second
row of the conversation header — `grid-column: 1 / -1` under the title row — so
the head is an even 76px and its hairline stands that far down the column, all
for a switch between two readings of the same Session. The `viewRail` knob can
stand the tabs on their end instead, in the gutter the transcript's own axis
leaves at either edge of the column: the same gutter, and the same 28px box, the
shell's own turn rail already stands in on the right. The head then drops back to
the one row the shell draws for a Session with a single view — 10px of padding,
the 30px title row, 10px under it — and its hairline comes up with it.

The knob is three stops, and the head the shell ships is one of them: `0` writes
no attribute at all, so the shipped head is what is left when nothing matches
rather than something undone. The script (`src/28-view-rail.js`) owns that
attribute and nothing else — the rest is the stylesheet, which carries every
variant behind it.

Nothing moves in the DOM. The strip stays the header's own child, so React still
owns the click, the arrow keys a tablist answers, `aria-selected` and the focus
ring the shell draws; what changes is paint, which is why this is one sheet and
no script.

- **The row is a floor the shell sets, not content.** `min-height: 76px`, plus the
  10px `padding-bottom` the tabless branch adds, is what holds the head open, and
  a strip left in the DOM does not re-trigger that branch — it is still a
  descendant. Both are pinned by one rule, scoped by `:has()` the way the shell's
  own two branches are, so a Session with a single view and the hero are left
  exactly as the shell draws them.
- **The rail hangs from the head's own padding box.** `top: 100%` on an absolutely
  positioned child measures that box, so the hairline's own width comes off the 8px
  the rail asks for. Its placement is dropped with the row: `grid-column: 1 / -1`
  would otherwise make the head's *grid area* the rail's containing block — an
  origin inside the head's own padding, which would travel with the shell's grid
  instead of standing on the column's edge.
- **The cells are the shell's tabs, turned.** The 13/16 type, the tertiary ink and
  the business blue the shell gives the chosen view are all the shell's own; the
  2px underline becomes a 2px spine down the cell's trailing edge, and the labels
  are written with `writing-mode: vertical-rl` — upright for a Han label, turned
  for a Latin one. The strip takes no pointer events of its own, so the air around
  the cells still belongs to the transcript and to the width handle underneath it,
  and the cells are parted by the width of a line rather than stacked as one word.
- **A full-bleed view keeps its own band.** A view that elects a composer overlay —
  today the trajectory ledger — owns a scroller that runs to the column's edge, so
  the rail's 36px is reserved inside the view rather than painted over it.

`verify.mjs` reads the rules as text — every one of them behind the stage
attribute, the head's row given back only where a switcher stands, the two stops
disagreeing about the edge and nothing else — and holds the hooks the sheet scopes
on against the installed shell, so a rename fails loudly rather than leaving the
rail unscoped. Whether the frame those rules describe lands is `head.browser.mjs`:
the column is built from the shell's own numbers, the settings projection is
served the way the shell serves it, and the knob is moved through all three stops
in one page — the 76 and the 50, the rail's box against the column's edge on
either side, the cells' writing mode, the bar's colour, the gap to the
transcript's axis and to the width handle, the head a single view gets, and the
band a full-bleed view reserves on the rail's own side.
`node head.browser.mjs --docs` re-shoots the three screenshots above.

## The mobile-device entry

![Before: a labelled row of its own. After: the glyph on the account row.](docs/mobile-entry.png)

`dsh-plugin-mobile-gateway` registers a `sidebar.footer.action` occupant: a button
whose phone glyph carries a `移动设备` label whenever the sidebar is expanded. That
label and the row it sits on are what this removes, leaving the glyph on the line
of the account row below it.

Three things about that button shape the rules:

- **It styles itself inline.** The plugin writes `width`, `height`, `margin` and
  `padding` as inline styles, so the box override needs `!important`; a plain rule
  loses to the element's own style attribute.
- **Its label is the only `<span>` it has**, next to the glyph's `<svg>`, so
  hiding that span hides the copy and nothing else. The `title` and `aria-label`
  stay, and the panel still opens on click.
- **The label exists only while the sidebar is expanded**, which is exactly the
  scope the layout change needs: `:has(… > span)` keeps it off the collapsed rail,
  where two controls would not fit on one line.

The footer's own class names come from the sidebar's stylesheet. The actions
container shares its local name with another package, so every rule is scoped
under the footer area, whose name is unique to the sidebar.

## The composer card

The card is the one surface in the message column that ships at the shell's
panel radius — `--dsw-radius-panel`, 28px, a step the shell otherwise spends on
dialogs and floating panels. Everything the card sits among is a step down: the
message bubble and the attachment cards take `--dsw-radius-xl` (20px), the code
blocks, the menus and the tool rows `--dsw-radius-lg` (16px). A screenshot says
the same without the tokens: fitting the two corners puts the card's arc at 1.9×
the code card's, so the capsule was the roundest thing in the column, with
nothing to answer to, which is what reads as too round beside them.

The card takes `xl`, the step the conversation's own surfaces already share, and
the dashed outline that marks the no-workspace state takes it too. That outline
is a second arc on the same box — the shell draws it at `inset: 0` from
`cardWorkspaceTrigger::after` on the card itself — so a card that took one step
while the outline kept the other would show two corners in that state.

`verify.mjs` reads both rules back off the stylesheet: the preludes must be the
card itself, `::after` included, and both must carry the `xl` step. It also
checks that the panel step is not named anywhere in the sheet, so that tier
stays where it belongs — the dialogs'.

## The composer button

![The send and stop buttons before and after, in both themes](docs/composer-button.png)

**It is not drawn as a button.** A ring, a surface under the pointer and a size
of its own are what a control looks like; this is none of them, in any state. The
corner carries a stroke of the card's ink — 15px of mark inside the 28px box the
shell still gives it — and what the states change is that ink: the label's
primary, thinned to 68%, while there is something to send; the caption grey while
there is not. The pointer gets the label's own ink rather than a surface
appearing under it, which is a change of value and not the arrival of a shape.
Nothing resizes anything.

The action button at the right of the composer — the send arrow, and the stop
square that takes its seat while a task runs — ships as a 34px disc in
`--dsw-alias-button-info-fill`, a saturated blue that was the only chromatic
control left on an otherwise neutral card. It was also the only control on the
card that was not 28px: the add button beside it, the permission picker and the
model's name are all 28, and the picker and the model's name share the button's
own row. A button a size up from the row it sits in has to be lifted to sit in
it, which is what its shipped `translateY(-2px)` is, and what put its centre 2px
below everything else on the line. Beside the field above it, the read was a
control from somewhere else pasted onto the card.

It keeps its place in the tree — the slot order, the shell's own handler, the
label that names it and the focus it takes are all still the shell's — and gives
up its geometry. The sheet lifts it out of the row and sets it against the
card's own bottom-right corner at 28px.

The corner is the row's own geometry rather than the card's edge. The card's
side padding is the row's 8px and the row is 36px tall around the 28px controls
it centres, so a button pinned to the card's 8px inset would land those same 2px
high — the misalignment, mirrored. It takes 6px at the foot instead: its centre
then falls on the row's content line, which is the line the model's name keeps.
The row gives up the width of it on its right — 8px of inset, 28 of button, 4 of
clear ground, 40 in all — because a button out of the flow leaves nothing behind
to stop a label running under it.

The stop is heavier than the send, because it is the state that has to be found
while a run is going: the disc comes back at
`--dsw-alias-button-ghost-active-fill`, the weight the shell already gives an
engaged control, with the glyph in the label's ink and its hover at
`--dsw-alias-button-ghost-active-hover`. Its glyph is redrawn rather than
restyled. The shipped rect fills 10 of the glyph's 16 units and rounds its
corners by 3, which reads as a blob rather than as a square: the rule hides that
`<svg>` and paints a 9px square with a 2.5px radius in its place, in
`currentColor`, so the shape is this bundle's and the colour still follows the
theme. Against the 28px button that lands where the shipped 10/16 landed against
its 34px disc.

### The mark

The arrow the shell ships is a filled path: a stem and a chevron welded into one
shape, at the weight of a solid glyph. On a button drawn in the card's own ink
rather than on a disc of its own, that fill reads heavier than everything beside
it, so this bundle draws its own: a 1.25px stroke with round caps, over a short
line. The line is what makes it this bundle's — the arrow rises off it, the way
the completion ghost rises off the caret — and it is drawn to the same 16 units
as the glyph it replaces. It is ~15px inside the 28px box, in `currentColor`
through an SVG mask, so the state rules above are the only thing that colours it
and the theme still owns the ink.

Two steps reach the button, and both are needed. `primary` is a local name five
packages declare, and the composer card holds slots registered by others, so the
card's `data-composer-card` alone would still catch their controls; the controls
row that precedes this button in the trailing group is what narrows the rules to
it. `verify.mjs` checks both — the suffix is declared by one package and the
card still renders the attribute — along with every declaration above, including
that no rule in the sheet still names the info fill. The placement itself is
checked in a browser, because it is a claim about where a 28px box lands inside
a card whose paddings are the shell's: `verify.browser.mjs` renders the card
from the shipped markup and asserts the insets, the row's line and the clear
ground off the boxes the engine computes, which is what caught the first 2px.

## The caret

The composer's caret ships in the accent — the blue the composer card is now
otherwise free of — and the two inputs this bundle owns ship whatever the browser
gives a text field: its own box on the Plugins page, where the sliders are typed
into, and the wordmark's editor in the sidebar. All three give way to one drawn
caret: a bar, a block or an underscore, in the text's own ink rather than the
accent, at a thickness and on a blink the knobs set.

It is placed from the live selection rather than from a model of the field, so a
click, a drag, a key, a paste and an autoscroll all move it the way they move the
caret. The composer and the two inputs report differently, and that is most of
the work. The composer is a contenteditable, so its caret is a collapsed range
the browser measures itself — except where there is no text in front of it, which
is a composer that has just been emptied and every empty line in one: Chromium
answers that range 0×0, and what it would leave the caret measured against is not
a line but the *field*, which opened as a caret as tall as the composer and
sitting on its padding edge instead of where a glyph starts. So the line is read
for itself there, off the boxes the field already has rather than by putting one
into it: the inline box in front of the caret, else the one behind it, else — for
a line with nothing inline in it at all, which is the editable root Lexical has
not put a paragraph into yet, and the state a session opens in — the block the
caret stands in, at that block's own text inset and on the line-height it lays
its lines out on. Nothing is written into the editor to measure any of it: the
composer belongs to Lexical, whose reconciler commits an update for any node put
in its tree, and the shell turns every update into a trigger track over the draft
on screen — which is the menu above the composer, closed by a caret repaint. The
bundle's boxes are `<input>`s, whose caret no script can see — the selection APIs
stop at their edge, and they are text fields rather than number boxes for exactly
that reason, since a number box does not even report an index. So the text before
the caret is laid out in a hidden copy of the box and the glyph at the caret is
measured there, in the field's own type and inside its own box.

![The empty composer's caret before and after: a bar as tall as the field, then one the height of the line and on the text's own left edge](docs/caret-empty.png) That is also why the box is a text field with a decimal keypad rather
than `type=number`: a caret that cannot be read is a caret that can only be
hidden, not drawn. The arrows a number box would have stepped with are stepped by
the form instead, by the same step the slider beside the box takes.

![The composer before the editor has put a paragraph into it, before and after: a caret on the card's own left edge and below the input line, then one on the text's first line at the text's own left inset](docs/caret-root.png) That
state — the editable root with nothing in it yet — is the one a blank session
opens in, and the one the caret was landing outside the field in: the line is
read off the field itself there, at the field's own text inset and on the
line-height it lays its lines out on.

The native caret is taken down by an attribute written on the field the overlay
was placed for, and only while the overlay is actually up. A blur, a selection
that is not collapsed, an IME composition in flight, and Lexical's own block
cursor beside a chip all stand the overlay down and hand the field its caret
back: a caret that cannot be placed is the browser's, never a hole where a caret
used to be. A keyboard that composes keeps the caret it knows for as long as it
is composing, which is every keystroke for it.

A caret that has just moved is solid, and blinks only once it has stood still,
which is what the editors this one is measured against do. The paint is
immediate for a key, a click or a composition — a caret that waits for a frame is
a caret the key has already outrun, and a frame is not promised to a window in
the background — and only a scroll waits for one, because a scroll asks a hundred
times a second for the same caret. The block takes the width of the glyph it
stands in front of, and is blended by difference so that the character stays
readable under it instead of hidden by it. A viewer who asked for reduced motion
gets a caret, not a blinking one.

## The completion

One second after the typing stops, the composer's draft is sent to the model and
what comes back is drawn after the caret: the continuation in the shell's own
caption grey, and a `Tab` chip at its end. Tab takes it. It is the first feature
here to leave the page and the first with a host half, and the side conversation,
the command line and the import panel each have one too.

**What is drawn.** The ghost is not text in the editor. The composer is a Lexical
`contenteditable`, and the shell's draft lives in the editor's model — a plugin
that wrote into that DOM would be writing into a reconciler's projection. So the
continuation is a box of this bundle's own, placed over the text column at the
caret the engine reports for the current selection: the next character's own
cell when the line has room, the start of the line below when it does not, with
the box capped to the room that line has left so the chip stays at the end of
what is drawn. The font metrics are copied off the editable rather than
inherited, because the card is the shell's to re-dress. It claims
`conversation.input.overlay`, the shell's own slot for floating entries inside
the composer card, so the box rides the card the caret is measured against and
never touches the editable.

**What is asked of the host.** One route, `POST /purifier/complete`, registered
by `lib/index.js` behind the composition's trust fence: the draft, JSON-framed so
no line of it can read as an instruction, goes out as a one-shot `ctx.llm.stream`
call on the model the composition already selects (`agentDefaultModel`), capped
by `completeMaxTokens`, stopped at the first newline, and abandoned the moment
the browser half stops waiting — a new keystroke aborts the fetch, which closes
the connection, which aborts the call. The answer is polished before it is drawn:
one line, no echo of the draft, no quotes the model wrapped it in, the space it
led with kept only when the draft has not already ended in one, and cut to
`completeMaxChars` between words rather than inside one. Everything the host
cannot do — no model mounted, no default route, the switch off — is a `200` with
an empty continuation and a reason, so the browser half has one shape to read.

**What Tab does.** Nothing the shell does not already offer. The shell publishes
`captureInsertion()` and `insertText(text, span)` on the composer's own action
face, and that pair is what a completion is taken with: the span is captured at
the moment of acceptance, so a draft that moved, a locked editor or a submitted
turn refuses the write and the ghost simply goes. The insertion is the shell's,
one undo step, chips and all — this bundle never writes into the editor.

**When it stays quiet.** Tab is the shell's focus gesture while nothing is drawn,
and the listener only speaks when a ghost is on screen. The line is left alone
while an IME is composing, while the shell is drawing its own claim hint in the
same place, while the caret is not at the end of the draft, while the draft is
under `completeMinChars`, and outside the composer's `plain` phase — a slash
command being typed belongs to the shell's own menu, not to a model.

`verify.mjs` drives the wiring against the stub page: the debounce, the request
and its body, the drawn continuation and its chip, Tab's write through the
shell's action face, Escape, and the gates. `complete.test.mjs` drives the host
half without a host at all, against a scripted `llm`: the route and its fence,
the refusals, the call's shape, and every polish rule. What neither can check is
the geometry of a real caret — that is `verify.browser.mjs`'s fixture, where the
ghost is placed against a caret the engine measured.

## The approval note

The approval card shows the command an agent wants to run, a headline, and two
buttons. A command is the one thing on that card most likely to be read by
someone who did not write it, at the moment they are asked to let it run — and
`git clean -fdx`, `rm -rf "$DIR"/` and a pipeline of three `sed`s all look the
same size in a code face. So the card gets a line under the command: what it
will do and what it changes, the irreversible part first.

**Where it stands.** In the card's own detail cell, `conversation.approval.detail`
— the single seat the approval card renders under its headline, which the chat
package fills with the bare command. This occupant ranks above that one
(`priority: -1`, the rule the bot's cell uses) and draws the same command, read
from the conversation the way the shell reads it — the started tool call the
approval names, and the `command` its arguments carry — with the note beneath it
in the shell's UI face rather than the cell's code face. A call that carries no
command draws nothing, which is what the shell's cell draws too. While the model
is asked, the line says `Explaining this command…` in the caption grey.

**What is asked.** One call per command, on `POST /purifier/explain`, behind the
same fence as the completion: the tool's name and the command, JSON-framed under
their own keys so no line of a command can pass for an instruction, in the
language the shell is read in, to the model the composition already selects. The
model is told to answer in one sentence of at most thirty words, to say first
anything destructive or irreversible, and to say so when the command only reads.
The answer is one line, unquoted, folded, and cut between words at 280
characters; a call is bounded at 120 tokens and 8 seconds. Every way of saying
nothing — the switch off, no model, no selected model, a call that throws, ends
in error, answers with a tool call or with nothing — is a 200 with an empty note
and the reason, and the card is the command alone. A note once given is kept for
the page, per language and command, so a card that remounts does not ask again.

**What it does not do.** It never touches the buttons, the Enter and Escape the
card answers, or the decision: the note is reading matter, and the card works the
same whether it arrives, fails, or is switched off. It sends the command to the
model — which is why `explainEnabled` is a switch, and why turning it off sends
nothing at all.

`verify.mjs` drives the cell against a stubbed conversation and host: the call it
reads and the ones it does not, the request and its language, the line while it
waits and once it is told, the cache, a card that goes away mid-request, the
failure that leaves the command alone, and the switch. `explain.test.mjs` drives
the route against a scripted model: the framing, the model it asks, the prompt
and its language, the polish, the bounds, the fence and every silence.

## The side conversation

`/side` is Codex's own idea, taken whole: a question worth asking without
becoming part of the thread it is asked about. The conversation on screen is cut
into a fork of itself, the fork is opened in its place, the question is asked
there, and leaving puts the fork away. Nothing about the main thread changes —
not its history, not its draft, not the turn it may be running.

**Two surfaces, because a client command is bare.** The row in the slash menu is
a client-owned command registered through `ctx.commandUi`: a label, a
description, and one action the bare invocation runs, with no model message ever
existing. The shell's own resolver answers an argued line — `/side what
changed?` — with nothing, and a slash line nothing claims is sent as an ordinary
prompt, so the argument form is a trigger source of this bundle's own, on the
same `/` trigger and with no candidates of its own. It claims the token on
space, which is what leaves `[question]` on the composer and hands the text back
on submit; a bare token the menu's row did not take is refused there rather than
becoming a prompt.

**Empty is still an answer, and it has to be a promised one.** The pipeline
chains `.then` on what a source's `candidates` returns, so the silent source
above answers with `async () => []` rather than a bare `[]`. The difference is
the whole `/` menu: the roster is seeded pending and then asked in order, so an
answer that is not a promise throws where it is read — before any source behind
it has been asked — and every group stays a pair of skeleton rows for as long as
the menu is up. A source that is first in the roster and silent is therefore not
a source that shows nothing; it is a source that takes the shell's own commands,
context and skills down with it.

**The fork is the shell's.** `ctx.sessions.fork({ sessionId })` cuts at the last
completed turn — the call the session list's own fork makes — so a side
conversation is an ordinary Session: same workspace, same preset, same model,
same tools. It is a real row in the session list from the moment it exists,
which is the difference this implementation owns, and the reason it puts the
child away on the way out.

**What the child is told is the host's.** The browser half declares the child on
`POST /purifier/side`, behind the same trust fence as the completion route, and
the host half keeps the declaration: while it stands, a `purifier:side` section
is rendered into that Session's system prompt and no other's. The section names
the boundary — everything before the first message after the fork is inherited
history, reference material and not a task — allows non-mutating inspection, and
refuses mutation and escalation unless the user asks for them here. A
declaration that does not arrive puts the child away again, because a fork
without guardrails is worse than no fork.

**Leaving.** Escape, while a side conversation is open and on screen and the
composer is empty, goes back to where the fork was cut from and archives the
side Session with `stopActivity`. The key is left to the shell whenever the
composer holds a draft, and the line itself is clickable, so the gesture has a
pointer path too. Navigating anywhere else is the same ending: the shell's own
selection moves, and the side goes with it.

**The line.** A seat in the composer dock — the row under the composer that
carries the turn stats and the vim layer's status line — reads `Side from
⟨parent⟩ · Esc to return` while the side conversation is on screen, and a
refusal or a failure while one stands, in that row's own type. A blank Session
renders no dock at all, so the same line parks in the frame's bottom-right
corner from this bundle's own element, which is also where a `/side` refused for
want of a completed turn is read.

**What it deliberately does not do.** Codex hides the inherited transcript in a
side thread; here the transcript is the child's own log and is shown, and the
guardrail section is what says the history is reference. Codex disables most
slash commands inside a side conversation; here only `/side` is refused. And
Codex's side thread is ephemeral, while a DSH Session is durable: the side is
archived rather than deleted, which is the closest thing this shell has to
throwing it away.

`verify.mjs` drives the browser half against the stub page: the row and its
availability, the argument source and its claim, the fork and its declaration,
the question that reaches the side Session, the line the dock draws, Escape and
the archive, the navigation that discards, and every refusal. `side.test.mjs`
drives the host half without a host: both routes, the fence, each refusal, the
section and its text, the bound on standing declarations, and the knob. How the
line sits in the shell's own dock is `verify.browser.mjs`'s, in a row built from
the shell's own numbers with the turn stats and the context ring as its items:
the line on the stats' own line and the row's line box tall, the row still 24px
and not overflowing, no fill, border or shadow, one line that never wraps, and
the shell's items still inside the row beside it — read with the vim layer's
status line up in the seat next to it.

## The command line

A draft whose first character is `!` is not a message. It is a command, run in
the Session's own workspace, and what comes back is drawn in a console above the
composer: the line, its state, both streams, the exit code, the directory it ran
in, and how long it took. The model is never told any of it, and nothing about
the conversation changes — which is the point. A coding agent's own shell always
costs a turn; this one is for the question you want answered without one.

**The mark is the mode.** No key opens it and none is taken to type it: `!` is an
ordinary character in the composer until it is the first one on the line, so the
mode is armed by exactly the text that will run, and deleting the mark gives the
line back to the shell. That is also how the mode is left: Escape clears the line,
and the key is *not* swallowed — the shell stops a running turn on two Escape
presses and closes its own menus with one, and both have to keep working.
`verify.mjs` pins the key both ways: consumed on Enter, handed back on Escape. A
message that has to start with the mark is written with a space in front of it:
the mode is the draft's *first* character, and the shell trims a draft before it
sends it, so the space is gone by the time the message is.

**What it draws, and where.** The card takes one attribute while the line under
the caret is a command, and the sheet keys everything off it: the field is set in
the shell's code face, the corner control is redrawn as a prompt — a chevron with
the cursor under it, in the same 15px inside its 28px box the send mark takes —
and, while the line holds the mark and nothing else, a hint stands after the
caret saying what the two keys do. The hint is placed from the range the engine
reports, in the field's own metrics, in the caption grey, and takes no pointer;
it is not text in the editor, for the reason the completion ghost is not: the
composer is a Lexical `contenteditable`, and a bundle that wrote into that DOM
would be writing into a reconciler's projection.

**The console.** A run is answered above the composer, as it runs, in the composer card's own
floating overlay — the slot the shell declares for entries that belong to the
card without being part of its flow — anchored by its foot so a long output grows
into the conversation instead of pushing the card down, and capped to a share of
the window so both stay readable. It wears the shell's floating-panel material
rather than a surface of its own: the menu fill, the panel elevation and the menu
backdrop filter. The head carries the line as it was typed, the state
(`running…`, `exit 1`, `timed out after 20s`, `not run`), and — once the run has
settled — the control that closes it. A run still in flight has none: the panel
is where its answer will be read, and the deadline, not a click, is what ends the
wait. The body is stdout, and stderr under its own label when there is any,
because the two are not one stream; the foot carries where it ran, how long it
took, and a note when the knob cut the output. A refusal — an empty command, a
composition with no executor, the switch off — is a sentence in the same place,
never a status the page has to interpret.

**What runs it.** `POST /purifier/exec`, registered by `lib/index.js` behind the
same trust fence as the completion and the side declaration, because this is the
route that changes the machine. The host half resolves the Session's own
workspace out of `ctx.workspaceRegistry` — the directory the model's own shell
would run in for that Session — and hands the line to the composition's own
`ctx.shell`, with the deadline the knob declares and an abort signal wired to the
response. Nothing here decides what a command may touch: a confined composition
runs it confined and a full-access one runs it full-access, exactly as the
model's own shell does, and a sandbox that refused the command is named in the
answer. Output is clipped to the knob per stream, and the answer says when it
was. A Session in no workspace, or a composition with no registry, leaves the
executor its own default directory.

**What it takes over.** Enter, while the composer holds a marked line and has the
caret: the listener sits on the window in the capture phase, ahead of the
composer's own keymap, so the shell never sees the key. `↑`/`↓` walk the lines
that have been run, with the line being typed as the working buffer — a command
written across lines is a script, and keeps its arrows. And the card's own action
button, which is the other way a draft can leave the composer: inside a command
line a press on it runs the line instead of sending it, so a pointer cannot hand
the model a `!` line by accident. One command runs at a time: while one is out,
the console says so and Enter leaves the next line alone.

**The stream.** The run is asked for as a stream, and the host half answers one
JSON value per line: the output as the command writes it, then — as the last
line — the same answer an unstreamed run would have sent. The output is read off
the executor's own non-consuming readers, the `observed` pair every execution
handle carries beside its `result()`, so following the run takes nothing away
from the answer at the end; it is read every 120ms, from where the last read
stopped, and only what is new is sent. Each stream stops being sent at the knob's
ceiling, and the final answer is still the one that says the output was cut. The
console draws each update into the run on screen, and keeps the output's foot in
view if that is where the reader was — a reader who scrolled up to read something
is left there. A line the network delivers in two pieces is read as one, a line
that does not parse is skipped, and a stream that ends without its answer says
the host half did not answer. A host half that predates the stream answers the
whole run as JSON, and the console reads that the old way.

**Handing a run over.** Once a run has settled, its head offers `to draft`:
the run goes into the composer as text — what was run, how it ended and where,
and each stream fenced apart under a fence longer than any run of backticks the
output carries — after whatever the reader was already writing, and the console
makes way. Nothing is sent: the model is told only what the reader then sends,
which is what keeps the command line's promise. The commonest next step after a
private run is "this failed — why?", and that is a question now one press away
rather than a copy and a paste. A refusal never ran and an answer that never
arrived has nothing true to say, so neither offers it; a command line still being
written gives way to the block, and is kept in the history the arrows walk.

**What it deliberately does not do.** It does not feed stdin, so anything
interactive waits for the deadline and is stopped by it; a session you want to
drive belongs in the terminal pane. It is not the model's shell and never
becomes part of the session log on its own — a private shell is the whole of the
idea — and it is not a second way to send a message: a marked line has no path
to the model, and a settled run reaches it only as words the reader chose to
send.

`verify.mjs` drives the browser half against the stub page: the mark arming the
card, the hint and where it is placed, Enter's request and the key it takes, the
cleared draft, the console in each state, the stream drawn while the run runs —
a line split across two chunks, a line that does not parse, a stream that ends
without its answer — the hand-over and the block it writes, the refusal of a bare mark, the history
both ways, Escape handed back to the shell, the action button, the Session the
console belongs to, and the knob taking the whole mode away. `verify.browser.mjs`
measures the boxes no stub can: that the hint opens on the caret's own cell,
the console stands 8px above the card's top edge, spanning it inset for inset,
and the hand-over sits on the head's own line between the state and the close,
with a real Enter typed through the real listener. `command.test.mjs`
drives the host half without a host: the route and its fence, the workspace it
runs in, the deadline and the signal it carries, the two streams and their
clipping, the stream — its head before any output, each update carrying only
what is new, the flush before the answer, the ceiling, and the readers left
alone once the command settles — a deadline and a sandbox denial as results rather than refusals, every
refusal, and a registry that cannot answer.

## The import

Every coding agent on a working machine keeps its own history, in its own shape,
under its own directory — and a conversation worth continuing is usually in one
of them. This bundle's configuration page therefore ends in a panel that lists
what the other agents here have, and writes any one of them into a Session of
this harness. It is the one feature here whose subject is not the shell: it is
the boundary between two tools, and both halves of it are this bundle's.

**Why a Session, and not a transcript.** A Session is an append-only log of
events, and that log *is* the conversation: the model reads it back as the turns
that came before, so an imported conversation is not a document to look at but a
context to answer from. That is the whole claim of the feature — an imported
Claude Code session continues the way a DSH session continues, with the imported
turns in front of the reply. `import.probe.mjs` is what holds the claim: it boots
a real host against a fixture home, imports one session per agent, and *resumes*
each one through the agent loop, which is the difference between importing a
conversation and importing a transcript.

**What is imported.** The words, and nothing else. Tool calls, tool results,
reasoning, injected context and compaction summaries are dropped rather than
mapped: they name another harness's tools with another harness's ids, and a
session that continues here calls this harness's own tools when it needs them. A
turn becomes one `user/message` and one `assistant/message` in a turn of its own,
with the times the source recorded; the title the source agent gave the session
becomes a `session/title` event citing the first human message, so the panel's
import lands in the sidebar with a name rather than a uuid. `importMaxMessages`
carries the newest N messages, because a four-hundred-turn history is a context
budget rather than a courtesy.

**Nine readers, one shape.** `lib/import/readers.js` holds one reader per agent,
all answering the same two questions — what is here, and what does one of them
say — so the panel and the route never learn a format. Each was written against a
real corpus, and what they encode is what that corpus taught:

- **Claude Code** (`~/.claude/projects/<slug>/<uuid>.jsonl`) writes one assistant
  reply as several records sharing a message id and orders them by
  `apiBlockIndex`, so they are merged; `isMeta` records, `toolUseResult` records
  and sidechain records are the CLI talking to itself, and `ai-title` is the name
  it gave the session.
- **Codex** (`~/.codex/sessions/<date>/rollout-*.jsonl[.zst]`) says every user
  turn twice — once as an event, once as a response item carrying the injected
  environment context — so the event copy wins; its `threads` table in
  `state_5.sqlite` is what a listing reads, because opening a thousand
  compressed logs to draw twenty-five rows is not a listing.
- **Gemini CLI** (`~/.gemini/tmp/<project>/chats/session-*.json|.jsonl`) spells
  a message's content as a string or as an array of blocks, appends `$set`
  patches that are not messages, and can hold the same session twice after its
  project directory scheme changed — the copy with the later `lastUpdated` wins.
- **OpenCode** (`~/.local/share/opencode/storage/`) keeps the words in *part*
  files, one level below the messages; its own `synthetic` marker says which
  parts the agent injected, and a message carrying `error` is a turn that never
  answered.
- **The Cursor CLI** (`~/.cursor/projects/<slug>/agent-transcripts/`) wraps the
  user's turn in a `<user_query>` tag, stores tool calls without results, and
  records no directory at all — the project comes from the slug, resolved
  greedily against the filesystem, and answers null when it no longer exists.
- **Factory Droid** (`~/.factory/sessions/<slug>/<uuid>.jsonl`) names the session
  and its directory in a `session_start` record, and wraps its own environment
  dump in a `<system-reminder>` tag.
- **The Grok CLI** (`~/.grok/sessions/<url-encoded cwd>/<id>/chat_history.jsonl`)
  keeps the model's own transcript beside a `summary.json` that names the session,
  its model and where it ran. A user record the CLI wrote itself carries a
  `synthetic_reason` — except the `<user_info>` environment dump that opens every
  session, which marks itself no other way — and the reader's words arrive in a
  `<user_query>` tag, the Cursor CLI's spelling. An assistant record whose reply
  was only tool calls is the empty string.
- **Cline** lives in an editor's storage rather than a dot-directory — the
  extension's global storage in VS Code, Cursor, Windsurf and their kin, one
  `tasks/<id>/` folder per task and a `state/taskHistory.json` that names each and
  says where it ran. Of its two logs the one with words in it is what the panel
  showed, `ui_messages.json`: the task is the first bubble (`say: "task"` in newer
  builds, a plain `say: "text"` in older ones), every later thing the reader typed
  is `user_feedback`, and an answer is a `completion_result`, a question back or a
  plan reply, the last two possibly a JSON body whose words are one field of it.
  Every other text bubble is Cline narrating its work between tool calls — its
  reasoning, and dropped — except the last of them in a turn that never reached an
  answer, which is the only reply that turn has. A `partial` bubble is one frame of
  a bubble still streaming, and is skipped.
- **The DeepSeek CLI** (`~/.deepseek/sessions/<uuid>.json`) carries its metadata
  in the document, which makes it the one reader that needs nothing but the file.

Three rules are the same in all of them, and each is why the code is shaped the
way it is. A session id is never turned into a path: the id the browser sends is
matched against the sessions the reader itself enumerated, so a traversal-shaped
id is simply an id that matches nothing. An unknown record is skipped rather than
fatal, because each of these formats is written by a tool that versions
independently of this bundle. And the conversation is text, because the tools are
not.

**What writes the Session.** `lib/import/session.js` builds the events and hands
them to `ctx.sessionPersistence` — the same seam the agent loop uses — so the
backend, not this bundle, decides the file name, the directory and the
compression. The header is the current format (v4), carries the directory the
source recorded, and records no agent preset: an imported session runs under
whatever preset the profile defaults to, which is the one thing about it the
importing harness knows better than the imported one. The handle is flushed
before it is closed, and only then is the session listable; the workspace
registry files it under that directory, and a session whose project has moved or
is gone imports unfiled, which is where the shell lists any session it cannot
place. The one thing the browser half does afterwards is re-read the shell's own
session list, because a Session this bundle wrote is not one the shell watched
being created.

The route is `POST /purifier/import`, behind the same Host/Origin and cookie
fence as the rest of this bundle's routes, and it answers two actions: `list`,
which carries counts and titles and never a conversation, and `import`, which
carries one id. The panel is drawn at the foot of the configuration form — the
sources it found, each with how much of it there is, the newest twenty-five
sessions of the chosen one with their project and age, a target menu offering the
profile's own projects beside the session's own directory, one button per row,
and one tick per row. A finished import says what landed and offers to open it,
through the shell's own navigation.

**A batch.** Ticking rows offers `Import N selected` in the foot, and a batch is
the same route asked once per ticked row, in the list's order, one request at a
time — a batch is not a second surface the host has to trust. A refusal does not
stop it: the rest are still worth bringing over, and the note at the end says how
many landed and why the first that did not, did not. The shell's session list is
re-read once, at the end, and the ticks are cleared; changing agents or scanning
again clears them too, because a tick is a choice about the rows on screen.

`import.test.mjs` reads the fixture homes and holds every reader to what that
corpus taught — the merged reply, the dropped tool result, the injected part, the
deduplicated session, the injected title that falls back to the first question —
and checks the log builder and the seam without a host. `verify.mjs` drives the
route against a stub composition: the fence first, every refusal, a listing that
carries no conversation, and an import that writes a current-format header and
files it under the right project. `verify.browser.mjs` renders the panel inside
the real form in a real Chromium and drives it: the sources it offers, the rows
it draws, the request it posts, the shell's session list re-read, the open
button handing the id to the shell's navigation, and a batch with a refusal in
it. `import.probe.mjs` is the end-to-end one, and the only one that can answer
the question that matters — it creates one session per fixture agent through the
real persistence backend in a scratch profile and resumes every one of them.

## The bot

![The bot at five pointer positions: centre, right, left, down, up](docs/preview.png)

The five gaze states above are rendered from this module's own geometry, the
same functions `verify.mjs` drives.

The eyes are painted on a sphere, not laid flat: each takes the sphere's tangent
frame at its own position and is projected orthographically, so compression and
tilt near the limb follow from the geometry instead of being animated. The model
and its constants are [bloub](../bloub)'s (`src/bot/face.ts`, `src/ui/gaze.ts`);
they are measurements of the x.ai reference video rather than choices, so they
travel unchanged. A blink scales the tangent frame's vertical column, which the
self-check pins.

What it does with the pointer, all of it in `src/30-bot.js`:

| | |
|---|---|
| Aim | `nx`/`ny` normalized against the half window, not the mark's own box, so a 24px mark saturates at the screen edge and reads as watching the whole window |
| Follow | exponential, 120ms constant, so coarse pointer events do not jitter the gaze |
| Rest | the measured rest pose, yaw +28.49°, pitch +28.62°, roll −13°. Its two angles are the `botRestYaw`/`botRestPitch` knobs: pulled to 0 the eyes face forward and the pointer swings them evenly either way, which is what lines them up with the cursor; the travel is ±26°/±32°, bloub's own amplitudes being ±16°/±13° |
| Idle | three-sine drift on all three angles plus a deterministic blink schedule, so a still pointer still gets a live bot |
| No pointer | settles to the rest pose and keeps drifting, rather than freezing on the last point seen |
| Touch | ignored: a lifted finger leaves no cursor, and following it would read as a bug |
| Reduced motion | the idle drift and blinks stop; the pointer still aims |
| Cost | one `requestAnimationFrame`, two `setAttribute` pairs per frame — and only for the ones that moved, so a frame that changes nothing writes nothing — no React render, at most one layout read per frame (a pointer or a resize only marks the box stale), and nothing at all while the document is hidden |

**The initial angle.** A gaze is two numbers per axis: where it rests, and how
far it turns from there. bloub aims around a base of its own — `TURN` sideways,
`PITCH` vertically — and calls its travel `YAW_MAX`/`PITCH_MAX`; this bundle
shipped the travel as a knob and the base as a constant. The gaze therefore never
left the upper right, a pointer at the window's left edge still leaving it at yaw
+2.49°, with the outer eye never crossing the mark's own centre line. Both angles
of the rest pose are knobs now. Set them to 0 and the eyes hang on that line,
crossing it when the pointer does; leave them at the measured 28.49°/28.62° and
the reference's own look is what ships, which is what `docs/preview.png` was
drawn from.

## The wordmark

The brand row's second cell is `sidebar.brand.name`, the slot the shipped
product wordmark occupies. That registration is neither removed nor rewritten:
this bundle claims the same cell at `priority: -1`, and the lowest priority that
claims a cell is the one that renders — so the product wordmark is not so much
displaced as never mounted, and it comes back as it was the moment the bundle
unmounts. The occupant is `src/15-logo-text.js`, one fragment ending in its own
`feature(...)` call, with the class `dsh-purifier-wordmark`.

One of this bundle's own rules has to be answered first. The no-title fragment
turns the name cell off with a `display: none`, which is what a brand row with no
wordmark wants and what a row with one cannot live with, so the wordmark's
stylesheet stands the cell back up as the shell's own inline flex box, in a file
that follows that one in the sheet. The shipped text is still not visible behind
it: the priority rule leaves it unmounted rather than hidden.

What the cell draws is pinned rather than inherited. The wordmark is Avenir Next
600 at the shell's own 18px over 24px, tracked at .06em — a little past the
.04em the shipped cell carries, because a tracked mark reads as a mark. Those
numbers are declarations in `src/55-sheet/020-brand-wordmark.css` rather than
values taken from the cell: the row's height is what the shell's layout solved
around, and type that followed the cell would let a stylesheet this bundle does
not own change it.

The glyphs are filled with a carbon weave rather than laid over with one. The
paint is an ink gradient over two opposing 45-degree hairlines on a 3px period —
0.6px of stroke, 0.6px of gap — and it stands as the text's own `background`,
clipped to the glyphs, so the weave stops at the letterforms. A wash over the
text would have to paint the ground behind the row to show its hairlines; a fill
cannot, because there is nothing over the row but the letters themselves. The
dark theme carries its own ink for the gradient and for the hairlines — near-white
with dark hairlines, where the light theme has the reverse — because ink that
reads on a light ground is a smudge on a dark one, and the weave's own contrast
is the whole of the effect.

Which ink is drawn is decided by the shell's own theme attribute,
`body[data-ds-dark-theme]`, and not by the colour of the surface behind the row.
The surface is not one thing to read: on macOS the sidebar is the window's
vibrancy material with the column cleared, and elsewhere the fill token paints
it, so there is no single element whose background could be measured. The
attribute is the shell's statement about which ink belongs there, and it is the
one the shipped theme keys its own tokens on — the sidebar fragment in this sheet
reads it the same way. It is marked on the body, not on the document element, and
a rule written against the document element matches nothing at all: it leaves a
dark sidebar drawing the light ink, a near-black word on a near-black ground.
`wordmark.browser.mjs` reads the marker out of the installed theme bundle and
holds both sides to it, which is what that defect cost to learn.

Editing is in place. A double-click puts an `<input>` into the same box, at the
same font metrics and under the same paint, so the row does not move when the
box opens, and the value it opens with is the value that is drawn. That box is
one of the two inputs this bundle owns, so the drawn caret follows it as well —
see [The caret](#the-caret).

**The row is the window's, and the wordmark is not.** The shell marks the brand
row `data-window-drag`, and on the desktop that marker is the window's caption:
a drag region keeps the mouse for the window, so nothing drawn inside it is
hovered and no click reaches it. The shipped row has nothing interactive in it —
a product wordmark is a picture — so no rule ever answered the marker, and the
first thing that did need the pointer found the double-click going to the window
instead: the editor's only door, and it never opened. Both the row and the
occupant therefore declare `-webkit-app-region: no-drag`, the row through the
marker it carries rather than through the column around it. The band that keeps
the drag is the window strip above the row, the one the traffic lights stand in,
which the shell marks on its own and no rule here touches. `wordmark.browser.mjs`
carries the shell's two drag declarations into its fixture, so the claim is read
off a real cascade — a box carrying only the marker computes `drag`, the row and
the wordmark compute `no-drag` — rather than asserted about a page where the
marker means nothing.

| | |
|---|---|
| Double-click | Opens the box on the wordmark, holding what is drawn |
| Enter | Commits the value and closes the box |
| Blur | Commits the same way, for a click anywhere else |
| Escape | Reverts to the value the edit opened with |
| Empty or whitespace-only | Commits as the empty string, which clears the wordmark |

The value is the `logoText` string field of the `purifier` settings namespace.
It is written through the same `configForms` scope `mutate(ops, revision)` path
the numeric knobs use — see `src/60-knob-write.js` for that call shape — so the
edit is live in the row before the write leaves the page, and the write lands in
the profile's `cordis.patch.yml` under the `purifier` row, where it can also be
typed by hand. The host half declares the field in a `STRING_FIELDS` table
beside `FIELDS`: type `string`, default `PURIFIER`, a 32-character ceiling, and
`volatile` like every knob — a field that is not volatile is not projected to
the browser, and an in-place edit would then have nothing to persist through. A
page with no settings provider keeps the browser half's own copy of that same
default.

![The brand row in the light reading: the mark's own box and the wordmark, the weave drawn in the ink a light ground is given.](docs/wordmark-light.png)
![The same row with the theme marked dark: near-white ink and dark hairlines, the reverse of the ground above.](docs/wordmark-dark.png)
![The wordmark alone, magnified to three times its own size, where the opposing hairlines on the 3px period are legible.](docs/wordmark-zoom.png)

What the figures show is the four declarations above — the face, the size, the
tracking and the weave — on both grounds the shell marks and at a size the row
itself never reaches. `node wordmark.browser.mjs` shoots all three on every run,
at `deviceScaleFactor` 2 for the two rows and 3 for the crop, and skips the claim
about a shot rather than the shot when the machine will not draw the page.

## The logo

![The purifier icon at the size the Installed list draws it — 30px inside a 40px tile, on the dark and the light ground, then both magnified](docs/icon-tiles.png)

The row that names this package in the Plugins list used to show the panel's
default artwork. It now shows **purifier's mark**: the geometric core with the
mint crystal, from the project this bundle is named after — and whose particle
model the orb loader in the rows above is borrowed from.

That project keeps two files under `assets/`. `icon.svg` is the square mark,
which its own site serves as the favicon; `logo.svg` is the 400×128 lockup its
README opens with. This package ships the first as its `icon.svg` — the one the
manifest names, drawn at 30px inside a 40px tile — and the second as
`docs/logo.svg`, at the head of this page.

Both are **copies**, which is the one thing worth knowing about them. A copy is a
fork: purifier could redraw its mark and this package would keep shipping the old
one, with nothing to notice it. So `verify.mjs` holds each copy against that
checkout — the way the CSS parser check holds the stylesheet against the client
build — and says so when the checkout is not there:

```
ok    icon.svg is purifier's icon.svg, unedited — 620 bytes
ok    docs/logo.svg is purifier's logo.svg, unedited — 821 bytes
```

Editing either file here is what that check fails on; `node verify.mjs
--sync-logo` copies them again from `../purifier/assets/`, which is how they are
meant to change. The manifest half is checked too, by the host's own rules —
`iconOf` in `dsh-app-boot` reads the field relative to the manifest, refuses
anything that leaves the directory or is not SVG, PNG, JPEG or WebP, and refuses
a file over 256 KiB, all of which this package has to keep satisfying.

Nothing renders the mark: like every declared icon, it is read out of the manifest
and inlined as a data URL without ever mounting this bundle in a page. That is
why there is no code for it anywhere under `src/` — an icon is an asset, not a
feature.

## The vim layer

The whole shell can be driven from the keyboard. It is a modal layer in the vim
sense — NORMAL takes the keys, INSERT gives them back — and it navigates the
*rendered document* rather than a model of the app.

What it moves over is a **stop**: a control the browser would let a pointer reach,
or one of the conversation's own output blocks. The controls come from the
shell's semantic roles (`role="treeitem"`, `role="tab"`, `role="button"`,
`[tabindex]`, `input`, `contenteditable`, `a[href]`) and from the hooks it
publishes on purpose (`data-row-key`, `data-chat-node-key`, `data-dockkit-tab`,
`data-files-row`, …). The output comes from the shell's reader's own hook,
`data-chat-flow-key` inside `[data-conversation-region="chat"]` — a prompt, an
answer, a run of tool calls — which carries no `tabindex` and is a stop because
it is what the layer is *for*, not because a pointer could reach it. A stop that
contains another stop is not in the same list as it: a session row is one stop,
and its action buttons are the level under it, reached with `l`. `h` goes back
out and lands the cursor on the row it went into.

**Reading and the shell's controls are two walks.** `j` walks the output and
`tab` walks the controls, and `gc` and `gv` name the two outright; the status
line says `· controls` while the second one is in hand. Opening on the output is
the point of the split: a session opens with the caret in the composer, and a
cursor that opened on the first reachable thing in the document would stand on a
session row in the column beside the answer. So the first read of a page seeds
the cursor on the first message, and after that it goes where it is put — a jump,
a column move, a `gc`/`gv` — and is never dragged back by a rebuild. A column the
reading list does not cover still walks its own controls, so `[` into the
sidebar is a place where `j` means the next session. A page with no output at all
has only the controls, and then that is the walk.

The two lists are read apart rather than as one query because they are not one
budget: the controls come first in the shell's markup, and a long conversation
would spend the layer's whole stop allowance before the first message was looked
at. Nothing enumerates the shell's components, which is what keeps the layer
working when they change. The names it does depend on are the hooks above plus a
handful of CSS Module local names, and `verify.mjs` checks every one of them
against the installed bundles.

### The keys

| | |
|---|---|
| `j` `k` | Next / previous message of the conversation's output. In a column the output does not cover — the sidebar, the right pane — the column's own controls |
| `tab` `shift-tab` | The same walk over the shell's controls, on the keys its own focus order already uses |
| `gc` `gv` | Read the messages / take hold of the controls by name |
| `h` `l` | Out one level / into the stop. `l` on a control does what `enter` does |
| `gg` `G` | First / last stop of whichever list is being read |
| `0` `$` | First / last stop in the current column |
| `d` `u` `ctrl-d` `ctrl-u` | Half a screen on / back |
| `f` `ctrl-f` `space` `page-down` | A screen on; `b` `ctrl-b` `page-up` for back |
| `[` `]` `gd` `gm` `gr` `gy` | Previous / next column, or one by name: the sidebar, the conversation, the right pane — each is the first stop of that column the walk reaches, which is its first message where it has output and its own chrome where it does not. `gy` is the whole conversation to the clipboard |
| `gs` `gb` `gR` | The shell's own controls by name: settings, the sidebar, the right pane. `gR` is the one two-key binding that needs Shift, and the Shift goes between the two keys |
| `H` `M` `L` `zz` | Top / middle / bottom of the screen, and centre the cursor |
| `f` `F` | Hints: label every stop; type the label to press it (`f`) or go into it (`F`) |
| `v` | Visual: extend over stops with `j`/`k`, `y` to yank the selection |
| `y` `Y` | Yank the cursor's stop / the whole conversation |
| `enter` `x` | Press the stop |
| `i` `a` `gi` | INSERT at the composer; `esc` comes back |
| `o` `O` `gn` | New session, then insert / new session |
| `:` | Run a command |
| `?` `gh` | The key reference, built from the same table the dispatcher reads |
| `r` | Re-read the page |
| `ctrl-o` `ctrl-i` | Back / forward through the jump list: every jump keeps the stop it was made from, to a hundred of them, and the walk says `oldest jump` and `newest jump` at the two ends instead of stopping silently |
| `count` | `3j`, `5d` — the movements take one, and a modifier pressed after the count does not spend it. A jump that names its own place (`gg`, `G`, `$`) takes none |

There is deliberately no `/` search. `f` and a label reach a stop by its name and
land on what is on screen; a query would answer with a list of matches and a
second notion of “the next one”, and the layer wants one way to a stop.

`Esc` is deliberately *not* taken in NORMAL: the shell stops a running turn on
two Escape presses, and swallowing them would break it. In INSERT the first
Escape leaves the mode and still reaches the shell, so the sequence still works.

Leaving INSERT also lets the field go. A field that keeps the focus keeps the
keys: a control key is dropped by the browser and a character paints into the
field, while the cursor is drawn over the conversation — the eye and the
keyboard in two places at once. So the field is blurred on the way out. What was
typed stays; a selection over it does not, which is what vim does to one on
returning to NORMAL. The browser drive pins both, and that the next key reaches
the stop under the cursor.

### The `:` commands

Names are completed with `tab` and remembered with `↑`/`↓`.

| | |
|---|---|
| `:help` `:hint` `:q` `:yank` `:top` `:bottom` `:pane` | The layer's own |
| `:vim on\|off` | Turn the keys off without a reload; the knob or a reload brings them back |
| `:theme light\|dark\|system` | Through the theme service |
| `:stop` | Two Escape presses at the conversation, which is what the shell listens for |
| `:new` `:search` `:settings` `:shortcuts` `:sidebar` `:right` `:files` `:browser` `:terminal` `:add` `:rename` `:fork` `:archive` | The shell's own controls |

A shell command is reached three ways, in this order.

1. **The shell's own command registry.** The shortcut service publishes its
   catalogue but no dispatch, and several of these commands — rename, fork,
   archive — own no control at all: they live in a menu, behind a pointer. The
   registry behind the service is the object the native menu path invokes
   through, and “run this command without a key” is exactly what that entry
   point is for, so it is reached first, with the input owner the shell would
   have resolved. It is an internal field, which is why the layer reaches it
   defensively and why `verify.mjs` checks the installed service still carries
   it.
2. **The control that advertises the command's key.** `aria-keyshortcuts` is
   written by the component that bound the control to the command, so the layer
   finds the button by the *accepted binding* the catalogue publishes — which
   follows the user's own rebinding and needs no name from this bundle.
3. **The local-name fallbacks** in the table above, for a control the shell never
   gave a key to.

### What it draws

A cursor exactly over the stop it is on, a status line (`NORMAL · 3/57 · New
session`), hint badges, a `:` line, and the help panel. All of it lives in
one `position: fixed` overlay mounted ahead of the app root — like the orb
canvases, and for the same reason: the elements React owns are never touched.
Ahead of the root rather than at the end of the body, because the desktop shell
gives `#root` the window's draggable regions and marks every other child of the
body `no-drag`, and Chromium composites those rectangles in document order: the
last one over a point decides whether it drags. A full-window layer left at the
end of the body is the last word over all of them, and the window stops moving
from its own title bar — which is what it did. Ahead of the root, every region
the shell draws after the layer wins the overlap, and where the layer paints is
unchanged: it is fixed, with a z-index of its own. The overlay takes no pointer
events, so every click still lands where it would have.

The cursor's box is drawn in one ink: its border, its fill and the halo outside
it are all `currentColor`, and the layer sets that to the label's grey-white
rather than to the accent, so the box reads as a frame over the row it is on
instead of as a second blue standing beside the composer's. The mode chip and
the `:` line name the accent themselves and keep theirs.

The status line is the one part of that overlay that prefers the shell's own
chrome: the bundle occupies `conversation.composer.dock` — a list slot — with an
empty seat, and the layer moves the line into it the moment the dock renders, so
the mode and the stop it is on read as two more items in the row that already
carries the turn stats, in that row's type, separated by the shell's own dot.
Nothing about it is a bubble: no fill, no border, no shadow, in either home. A
blank session renders no dock at all, and then the line parks in the frame's
bottom-right corner as the same quiet text. The seat renders nothing itself and
puts nothing on the page, so a shell without that slot simply never docks the
line. `verify.mjs` drives the move both ways and `verify.browser.mjs` reads the
computed style on each side of it.

That row is the shell's own, and the shell centres it on the row's own width —
which is why the line is given a slot rather than a width. The detail reads
`3/57 · ⟨stop⟩`, two stops are never the same length twice, and a row centred on
its content moves *every* item in it when one of them changes width: measured
against the shell's own rules, a single `G` dragged the turn stats and the
context ring 51px sideways under the composer. The seat is therefore a fixed
slot — 34 `ch`, shrinking with the row when the window is narrow, with the line
cut by an ellipsis inside it — so the width the row is centred on no longer
depends on what the line says. And the docked line is exactly the shell's own
line box tall, one line and no vertical padding, so docking it leaves the
composer stack where it was instead of growing the row by the 2px a pill's
padding used to add. `verify.mjs` reads both declarations back off the sheet and
`verify.browser.mjs` holds the shell's own items to zero movement across a run
of moves.

![The composer dock: the shell's turn stats and the context ring, with the vim status line reading between them](docs/vim-status.png)

The help panel is closed from the first frame — `?` is the only thing that opens
it. Hiding it on leaving the help, which is all the earlier cut did, is what left
an empty 460×22 box painted in the corner of every session that never asked for
the help.

The cursor box is placed from a rect measured when the level was read, never
from layout, and the level is re-read lazily: a `MutationObserver` only sets a
flag, and the next move pays for the rebuild. A run of `j` over a still page
measures nothing.

Revealing a stop is mostly the engine's own `scrollIntoView` — it knows the
nested ports, the sticky headers and the scroll margins, and nothing here wants
to reimplement that. The one thing it is not trusted with is the inline axis of
a port that cannot show the stop at all. A message wider than the transcript — a
wide table, a run of long code lines — is exactly that, and Chromium answers
`inline: 'nearest'` by scrolling the transcript to the message's own start edge:
the column reads as having jumped left and stayed there. The layer therefore
reads back the inline position of every port above the stop and restores the
ones it finds scrolled, when the stop is wider than that port *and* its start
edge was in view already — there is no edge left to chase, and the vertical move
is what the eye was following. A stop that does fit keeps the engine's answer,
which is what brings a control inside a scrolled strip into view.
`verify.browser.mjs` builds both shapes and measures the ports either side.

### The one thing it asks of the shell

`watchTuning` used to compare the projection against the live knob table, so the
first reader of a change consumed it and every later reader never saw it: the
stylesheet's watch always won and the vim layer's watch never fired. Each
reader now keeps the values *it* last accepted. Two readers of one projection is
the normal case here — the stylesheet and the vim layer both follow it — and the
self-check drives a `vimEnabled` change through the projection to pin it.

## Layout

The browser half is a single shipped file built out of many: `lib/client.js` is
what `src/` assembles to, and `src/` is what gets edited.

- `src/` — one fragment per file, concatenated in path order. The numeric
  prefixes are the order, and there is no manifest to update.
  - `00-banner.js` — the loader registration, the module shim and the two
    framework requires: everything that wraps the rest. It also opens the
    bundle's own scope, because the loader serves the artifact as a classic
    script and evaluates it again on every re-sync: a top-level `const` there is
    a binding on the page's global lexical scope, and the second evaluation of
    the same name is a SyntaxError that takes the whole bundle with it.
  - `05-features.js` — the feature table and `feature()`. A feature appends
    itself here, and `apply` walks the table without ever learning a name.
  - `06-sheet.js` — the sheet table and `sheet()`, plus the one effect that
    installs the assembled stylesheet.
  - `07-glow.js` — the glow switch read as the sheet's own values: the `content`
    that generates every halo, and the iteration count every breath takes, so a
    knob that moves re-reads the fragments rather than filtering a running
    animation.
  - `10-tuning.js` — the knobs: defaults, bounds and hover text, the browser
    half's copy of what the host declares.
  - `12-form-copy.js` — the form's own words and its model: the sections, the
    control each knob deserves, the step its inputs take, and the label, unit,
    sentence and choice names for every knob in both languages.
  - `15-logo-text.js` — the wordmark: the occupant that claims the name cell
    below the shipped registration, the editor a double-click opens on it, and
    the fold its value takes on the way to the host.
  - `20-geometry.js` — the sphere, the eye projection, the blink and the idle
    pose.
  - `25-rail.js` — the collapse's two stops: the stage attribute, the frame's
    leading track, the character each rail control carries, and the Session
    directory the rail draws in place of the list the shell keeps out of it.
  - `28-view-rail.js` — the view switcher's stage: the one attribute the
    `viewRail` knob writes, which is what tells the stylesheet which of its three
    heads to draw.
- `30-bot.js`, `35-group-run.js`, `36-notify.js`, `40-vim.js`, `45-caret.js`,
    `45-complete.js`, `46-explain.js`, `47-side.js`, `48-cmd.js`, `49-core-board.js`, `65-mode-copy.js`,
    `66-mode-mark.js`, `70-config-form.js`, `71-import-panel.js`,
    `80-loader-orb.js` — one feature each.
    A file ends with the `feature(...)` call that claims its slot, installs its
    effect or runs its setup.
  - `55-sheet/*.css` — the stylesheet, one file per thing it dresses, in the
    order the rules stand in the tag. The assembler wraps each file into a
    `sheet(() => \`…\`)` contribution, so an interpolation such as
    `${BOT_CLASS}` still resolves against the module's own scope when the sheet
    is read. A backtick inside one is refused at assembly.
  - `60-knob-write.js` — how a knob value reaches the page, and the style tag it
    rewrites.
  - `90-apply.js` — `apply`, which contributes every registered feature, and the
    module face the loader reads.
  - `99-footer.js` — the closing braces of the registration, and of the scope
    the banner opened around it.
- `lib/client.js` — **generated**: exactly what `src/` assembles to, and the only
  file the shell serves. It is committed because a profile installs this
  checkout in place and the host reads it straight off disk.
- `assemble.mjs` — the assembler, with no dependencies. `node assemble.mjs`
  writes the artifact; `node assemble.mjs --check` writes nothing and fails when
  it is stale, which is the first thing `verify.mjs` runs.
- `lib/index.js` — node half: the knobs' `Config`, and the six routes the
  browser half asks for — a completion, an approval note, a side declaration, a
  command to run, a core board to read, and the import surface. The import's own code lives beside it, so what stands here
  is the route and the fence.
- `lib/import/readers.js` — one reader per other agent: what it has, and what one
  of its sessions says, all of them answering the same two questions.
- `lib/import/session.js` — the conversation as the events a DSH Session records,
  and the write through `ctx.sessionPersistence`.
- `lib/import/index.js` — the listing and the import, as the route calls them.
- `lib/import-probe.js` — the end-to-end probe row: it imports one fixture
  session per agent inside a real host and resumes every one of them.
- `lib/presets/<mode>/` — one directory per preset this bundle can mark, seven
  in all: `icon.svg` is the drawing the family tile carries, and for the three
  modes `modes.patch.yml` declares, `index.js` (the shipped agent-preset plugin,
  re-exported), `package.json` (the manifest whose `icon` the host reads) and
  `locale/{en,zh}.json` (the one-line title and description the Plugins page
  shows) make the directory a Loader row's whole identity. The exports map
  publishes them as `dsh-purifier/preset-<mode>`, which is the specifier
  `modes.patch.yml` names — see [The icons](#the-icons-one-per-preset-mode).
- `mark-table.mjs` — writes the client's copy of every drawing from
  `lib/presets/<mode>/icon.svg`, so a mark is never transcribed by hand. A
  redrawn mark is `npm run marks`, then `npm run build`.
- `cordis.patch.yml` — the bundle's patch, inserting the `purifier` row.
- `icon.svg` — purifier's own square mark, copied from that checkout's `assets/`
  and named by `package.json`'s top-level `icon`. No code renders it.
- `docs/logo.svg` — purifier's README lockup, for the head of this page.
  `node verify.mjs --sync-logo` copies both again.
- `verify.mjs` — self-check for the browser half, for the logo's provenance, for
  the selectors, for this page's key table and for the artifact (below).
- `verify.browser.mjs` — the same browser half, driven inside a real Chromium
  against a fixture shell, with real key events — the orb read back out of its
  canvas, on a page the drive pumps frame by frame, so the one part of the bundle
  that paints per frame is read as pixels rather than as calls; the rail's Session
  directory over the box the shell leaves it; the side conversation driven through
  the row and the trigger source the shell's own menu and composer call; the
  completion's rules read against a real caret and a real draft; and the mark
  itself rasterized, so the eyes are read as the holes they are.

  It also reads what a fixture hides by answering `ok`. Every route this bundle
  calls is driven again with a host that refuses, throws, or answers late — the
  side conversation that has to put an unguarded child away, the completion that
  must not draw a ghost from an answer to a draft that has moved on, the command
  console that must say what happened rather than wait forever, the import panel
  that says it could not read — and each of them is read twice: once for what it
  says, and once for what the next attempt does, since a failure that wedges a
  feature is the failure that matters.

  The same claim appearing in two drives is not a duplicate. `verify.mjs` reads
  the stub and this drive reads the engine: one holds the shape, the other holds
  the behaviour, and neither is a substitute for the other. What would be a
  duplicate is the same claim twice in one file, which the labels are named to
  avoid.

  Counts written into a comment rot, and this repository has had three of
  them: two still values described as a midpoint their own numbers did not
  give, and a drive described as projecting six knobs when it had grown to
  twenty-four. The prescription is to write the **relation** rather than the
  count — "just under the midpoint", "the knobs the host serves below" — or to
  leave the number out entirely. Whether the ones that stay can be checked is a
  question about where the number is written, not about whether it is prose.
  Every table in this README is held to the code — the keys, the controls, the
  defaults and the ranges, and the count the `ctrl-o` row states — because both
  sides of each of those pairs can be read by a machine. What a machine cannot
  read is a comment in a source fragment: the sheet the browser receives is
  built from the fragments with their comments stripped, so a count in one is a
  person's to hold. A sweep of the 128 comment sentences that name a count is
  worth an hour every few releases, and that hour is a person's, not the
  suite's.

  Some branches are deliberately unreachable, and the suite says so rather
  than pretending otherwise. The side conversation's line carries one kind of
  sentence — the **host's** refusal, from the two places `sideSay` is called —
  while the six reasons its own guard can answer with (the switch off, no
  Session open, one already open, one already starting, no Session service, a
  fork that came back empty) are answers the shell never asks for, because the
  row is offered only where they do not apply. What is checked instead is the
  answer the shell reads: `available()` goes false while a side is open and true
  again after. The same shape shows up in the rail's card: what a list move does
  is documented in the fragment's own comment, and the check reads the comment's
  rule rather than an invented one.

  Two of the sections are **journeys** rather than checks: one reader's pass over
  the whole keyboard layer, and one over the rail's three states. They assert
  almost nothing new — every step is read somewhere else already — and what they
  hold is the continuity a single-feature check cannot see: that the layer a
  reader leaves is the layer they come back to, and that a directory drawn again
  is the directory that was put away, with the same Tiles and the Session that
  was open still open. A journey costs more than a check, because it borrows
  every helper, hook and expectation at once, and each of them has to hold on
  *its* page. Before borrowing one, find out who installed it: the vim journey
  opens a page of its own because the knob helper belongs to that page's fixture,
  while the rail journey runs inside the rail's own section, because the store
  helpers are installed by the drive and exist nowhere else.

  Three questions are worth asking before a round is spent on a check, because
  each of them has ended one early here. **Who installed the thing this borrows**,
  and does it exist on the page the check runs on. **Is the reading the check
  made impossible rather than wrong** — a helper that commits a line by default,
  a slice bounded by a comment the artifact has stripped, a prefix that already
  carries its colon: six rounds ended that way, and every one of them was the
  instrument rather than the plugin. And **does this fixture carry the signal at
  all** — the completion's source, the card's mark, the rail beside a side
  conversation: three subjects that no page here can show, and the honest move is
  to say so and stop rather than to grow a fixture for one assertion. The first
  two are worth a fix; the third is worth a sentence in the report.

  The sheets are also mined for the promises their prose makes, which is where
  several guards in `verify.mjs` came from. Three shapes are worth reading for,
  each of which has found something real here: a **number** a sentence names
  against the declaration under it (two comments described a relation their own
  values did not satisfy); a **class name** a comment mentions against the
  selectors the same sheet carries (rare in this repository — the prose here
  describes roles, not selectors); and a **structural promise** — "only ever",
  "every", "before", "never" — against the rules that would have to keep it. The
  last shape is the one that pays: it produced the footer fragments' shared
  scope, the wordmark's order and specificity, and the scoping of a local name
  three packages declare. Whatever reads for these should print candidates and
  stop there: every one of the six the reader accepted or rejected was a
  judgement about another file's intentions, not a fact the script could know.
- `head.browser.mjs` — the conversation head, built out of the shell's own numbers
  and read twice in one page: as the shell draws it, and with the rail. `--docs`
  re-shoots `docs/conversation-head-before.png` and `docs/conversation-head-after.png`.
- `form.browser.mjs` — the configuration form, rendered by the real React into a
  real Chromium with the installed shell's tokens: the paint the stub cannot
  see. `--docs` re-shoots `docs/form-light.png` and `docs/form-dark.png`.
- `wordmark.browser.mjs` — the brand row in a real Chromium, built from the
  installed sidebar's stylesheet, class map and tokens plus the drag rules the
  window adds: the three-layer weave as a computed paint in both themes, the
  double-click that opens the editor on the value that stands, Enter, blur,
  Escape and the fold, and the `no-drag` the row needs before any of it is
  reachable. It writes the three wordmark figures on every run.
- `preset-icons.browser.mjs` — the seven mode marks loaded into a real Chromium
  at the three sizes the app draws them and read back as pixels, which is the
  only way to catch an SVG that resolves and renders nothing. `--docs` writes
  `docs/preset-icons.png`.
- `complete.test.mjs` — the node half on its own: the completion route mounted
  into a stub composition, driven against a scripted `llm`.
- `side.test.mjs` — the same, for the side conversation: the declaration route
  mounted into a stub composition, the section it turns on, the fence, each
  refusal, and the knob.
- `command.test.mjs` — the same, for the route that runs something: the exec
  route mounted into a stub composition, driven against a scripted `shell` and a
  stubbed workspace registry.
- `explain.test.mjs` — the approval note's route on its own, mounted into a stub
  composition and driven against a scripted `llm`.
- `board.test.mjs` — the core board's host half on its own: the board read and
  written through two distinct evaluations of its module, its bound, and the
  route mounted into a stub composition — the fence, each refusal, and the
  switch.
- `import.test.mjs` — the importers on their own: the fixture homes every reader
  is held to, the event log one import builds, and the write through a recording
  persistence seam.
- `core.test.mjs` — the engine's own suite, in a real host with a stubbed model:
  the scenarios the harness inside it runs — readiness order, policies, repair,
  blocked propagation, mode rules, plan validation — and the three modes read
  back as compositions.
- `import.probe.mjs` — the importers end to end: a scratch profile with a
  fixture home and a temporary sessions root, one session per fixture agent
  written through the real backend, and a resume of each one. `--keep` leaves the fixture home and
  the report behind.
- `test/import-fixtures.js` — one small home in each agent's real layout, written
  with the traps its corpus taught; shared by the unit test, `verify.mjs` and the
  probe so all three read the same thing.
- `test/import.patch.yml` — the probe's composition: the scratch roots, the
  workspace registry, and the preset an imported session resolves to.

## Editing

The split is for sessions that run in parallel. Two features are two files, so
two sessions edit two files and meet nowhere: nothing is shared but the feature
table's signature, the knob table and the paths.

- **A feature is one file.** Add `src/35-something.js`, end it with
  `feature({ id: 'something', … })`, and touch nothing else — `apply` picks it up
  from the table.
- **A rule belongs to the thing it dresses.** Add or edit the file under
  `src/55-sheet/` that owns it. Its name's number is its place in the tag, so a
  rule that must follow another gets a later number rather than a louder
  selector. A new sheet file needs no registration at all.
- **Then assemble.** `node assemble.mjs`, or `npm run build`. The artifact is
  what the shell serves and what the checks read, and `verify.mjs` fails on a
  stale one, so a forgotten build is a red check rather than a green check of
  the previous bytes.
- **Knobs are four declarations, not one.** A knob is named in
  `src/10-tuning.js` (`TUNING`, `BOUNDS`, `HINTS`), in `src/12-form-copy.js`
  (its section, its control, and its words), in `lib/index.js` (the host's
  `Config`) and in `cordis.patch.yml` (the shipped defaults). `verify.mjs`
  compares all four.

```sh
npm run build          # node assemble.mjs — write lib/client.js from src/
npm run check          # assemble --check, verify.mjs, the browser drives, the four host suites
```

## How the selectors survive a shell update

Class names here are CSS Module output of the form `<hash>_<localName>`, so the
stylesheet matches on the local-name suffix (`[class*='_sidebarCol']`). The hash
changes between builds and the suffix does not, but a shell rename would still
stop the bundle from doing anything, silently. `verify.mjs` therefore answers
a list of questions: is `lib/client.js` still what `src/` assembles, does the
browser half install the stylesheet the shell expects, does each suffix still
name exactly one installed UI package, is every suffix the stylesheet may only
use behind a qualifier still ambiguous enough to need one, do the names the *vim
layer*, the *rail* and the *running-group pass* reach for still name the same
packages, does the client
build's own CSS parser keep every rule, does this page's key table name every
key the layer binds and no key it has dropped, and do the three tables the knobs are
declared in — the host half's Config, the bundle patch, the browser half's own
fallbacks — still agree, in value and in range? It reads the installed bundles
straight out of the application archive, so it checks the running build rather
than a checkout.

Three of those questions are about names that are not selectors, and a fourth
about the calls made on them, because the stubs this bundle is tested against
answer to whatever it asks for — they were written from the same table. A method
the shell does not have is worse than a missing name: every call the bundle makes
is written with `?.`, so a renamed method is not an error, it is silence. A *service* it reaches for by name is checked
against the shell's own vocabulary, which is read off the plugins that inject or
provide it; the one *field* it reads out of a service's snapshot (`:theme` reads
`preference` off the theme service) is checked against the literal that builds
that snapshot; and the one *synthetic key* it presses — `:q` dismisses a dialog
it cannot close itself — is checked against the shell's client bundles, none of
which may read `.isTrusted` off an event, since a shell that began to would turn
that key into one that says it dismissed something and did not. The calls are
checked the way they are written — `uiWorkspace.openSession(id)`,
`archiveSession(sessionId, options)`, `sessions.fork({ sessionId, … })` — against
the same calls in the shell's own plugins, which is where each of them is read
from.

A name more than one package declares is only usable behind a qualifier, and
each entry in that table carries the qualifier the stylesheet must show: the
hero's `headline` behind its `:has()` stack, the rail's `_root`, `_collapsed`,
`_sectionHeader`, `_search`, `_headerActions` and `_iconButton` behind the
sidebar column, the region that owns them, or the rail's own entry class — and
the running group's `_folder` and `_chevron` behind the marked row that owns
them, since a conversation folder chip and every disclosure chevron in the shell
answer to those names as well. Both
halves of the pair are checked — the packages still share the name, and the
stylesheet still qualifies it.

It also drives the bot. React is not rendered: the stubs hand each ref its node,
collect the effects for the check to run, and let the animation clock advance by
hand — so the geometry under test is the geometry the module computes. The bot
checks assert the masked ball, the two eye outlines, the slot it claims and the
priority it claims it at, and then, frame by frame: the eyes separate across the
face, aim right when the pointer is right, aim down when it is down, squash
vertically on a blink while their width and position hold, settle back when the
pointer is lost, and release their listeners on unmount. The rest angles are
checked the same way: at 0 the eyes hang either side of the mark's own centre
line, a pointer on the left takes both past it and one below takes both under
it, while the measured 28.49°/28.62° keeps the outer eye right of that line.
The nodes count what
they are asked for, which is how the two costs that are not geometry are pinned:
a burst of pointer events reads no layout, and a repeated pose writes no
attributes. The orb painter is driven the same way, so its clamp on an
out-of-range particle count and its silence while no loader is on screen are
checks rather than claims.

The logo is checked where it can be: the manifest field against the host's own
rules for it, and each copy against purifier's file when that checkout is here —
byte for byte, because a redrawn mark upstream is exactly the kind of drift no
other check would see.

The vim layer is driven against a fixture page too — five stops across two of
the frame's three columns, a composer, and a row with a control inside it. The
checks press real keys through the real capture-phase listener: `j` moves, a
count multiplies it, the column hands over at its end, `gg` and `G` jump, `f`
labels the stops in reading order and one keystroke presses the one it names,
`l` goes into the row and `h` lands back on it, `i` focuses the composer and
INSERT hands the next key straight back, and the `vimEnabled` knob turns the
whole thing off through the projection and on again. Since the knob ships off,
both harnesses turn it on before they start — the stub through the projection,
the browser fixture through a `configForms` scope — so the checks are about what
the layer does while it answers. The stub also stands the served page's own app
root in the body first, so the check that the overlay is mounted *ahead* of it
reads the order the window's draggable regions are composited in rather than a
list of children that only happens to look right.

The rail is driven against a stubbed frame: an expanded shell (which must stay
untouched), a collapse, the character each control is given from its accessible
name, the click that takes the second stop without calling the shell, the click
that gives the collapse back to it, a knob moved under the standing rail, a row
that mounts late, and the unmount that drops the watchers and restores the
toggle method it patched. The `MutationObserver` those watchers need is
published by that check alone: the vim layer installs earlier and takes a
different path when one exists, which is how a stub stays honest about what each
feature actually uses.

The running-group pass is driven the same way, against a stubbed tree and two
stubbed snapshots: a group whose Session runs, a group whose Session only runs a
subagent, a group with nothing live under it, and the ungrouped bucket — then the
fold, which takes the running row out of the document while the mark stays on the
group; the work ending while it is folded, which turns the mark off with no row
left to observe it; and the unmount, which drops the marks, the row watcher and
the two subscriptions. Two of its checks are cost claims rather than behaviour:
a second pass writes nothing at all, and no pass measures anything.

```sh
node verify.mjs                                      # the stub harness, and the bundle scan
node verify.browser.mjs                              # the shipped file in a real browser
node head.browser.mjs                                # the conversation head, before and after the rail
node verify.mjs --sync-logo                          # copy the logo again from ../purifier
node verify.mjs --bundles /path/to/app.asar
node verify.mjs --bundles /path/to/deepseek-harness/packages
node verify.mjs --harness /path/to/deepseek-harness   # the CSS parser's checkout
node verify.mjs --purifier /path/to/purifier/assets   # the checkout the logo comes from
```

The parser check skips itself when that checkout is not reachable, and says so.

`verify.browser.mjs` is the other half of the same idea. A stub cannot fail the
way a browser does, so that one loads the shipped file into a real Chromium
against a fixture of the shell's hooks and presses real keys — the loader row,
the factory, `apply`, the capture-phase listener, the overlay, and whatever the
DOM does with all of it. It earned its place on the first run: the effect
callback the layer is registered under takes no context of its own, and the stub
handed it one, so only a real `apply` found that the layer was reading
`undefined.inject` while mounting. Puppeteer is borrowed from the machine rather
than declared as a dependency — a cosmetic profile bundle should not ship a
browser — and the check skips itself, loudly, when there is none.

## Names

The package is `dsh-purifier`, its directory is `dsh-purifier/`, its row id is
`purifier` — which is also its settings namespace — and the CSS, classes and
keyframes it owns are prefixed `dsh-purifier-`. The old name
(`dsh-client-ui-clear-sidebar`, row `clear-sidebar`) is gone from the package and
from the profile.

## Wiring

The bundle is not a plugin row by itself. A profile consumes it as a bundle
layer, exactly like `dsh-context`:

1. The profile manifest lists the package under `dependencies` (a `link:` path
   for a checkout) and under `dsh.profile.bundles`.
2. Because the bundle declares `dsh.bundle.patch`, this package's
   `cordis.patch.yml` is applied after the base and web-app layers, inserting
   the row.
3. The row carries `dsh.client.platform: web`, so the bundle's `./client` export
   becomes a browser row in the boot graph.
4. The manifest also carries a top-level `icon`, which the shell reads on its own
   — the plugin inventory shows the logo without activating this plugin, so the
   icon is a file in this package rather than anything the browser half renders.

The `plugin_manager` tool installs exactly this shape from a path:

```
plugin_manager install_bundle target=/path/to/dsh-purifier
```

A profile declares its bundles at boot, so the browser half reaches an open page
on the next page load, and the row itself is live as soon as the profile
recomposes.

## The core probe

`lib/probe.js` is not part of the cosmetic bundle. It is the floor test for
**purifier core** — the orchestration engine in this package — and it answers
the four questions such an engine depends on:

1. **Can code in this checkout import harness runtime packages?** A linked
   package sits outside the profile tree, so Node's own lookup walks this
   checkout's ancestors and finds nothing. The harness answers a bare specifier
   from its installation scope only when the package declares it as a peer, which
   is why `@deepseek-ai/cordis` and `@deepseek-ai/dsh-tools` stand in
   `peerDependencies`. Drop one and the row fails to load with
   `ERR_MODULE_NOT_FOUND`.
2. **Can a row register a model-facing tool?** `core_probe` is built with the
   same `defineTool` every shipped tool uses, and the registry hands it back by
   name and projects it into the schema the model is shown.
3. **Can a row provide a service of its own inside a preset's isolated realm?**
   That realm is the whole mechanism by which two presets — or a preset and the
   host — run different engines without colliding. The service name and the
   `isolate` key in the patch must be the same string; a mismatch is a duplicate
   registration, which fails loudly.
4. **Can a preset's child row name a subpath of this bundle?** `probe.preset.yml`
   mounts `dsh-purifier/probe` inside a preset, and the top-level row mounts the
   same module at the same time: two mounts, two Loader layers, no collision.

`npm run probe` runs the experiment end to end. It builds a scratch profile of
its own (`~/.dsh/profiles/purifier-probe`, or `$DSH_PURIFIER_PROBE_PROFILE`),
links this checkout into it, boots a real host with both overlays, and reads back
the reports the rows write. It never touches the profile you are using.

```
node probe.mjs          # ten checks: the two mounts, their imports, their tools
node probe.mjs --keep   # leave the reports in /tmp for reading
```

What it does not prove: a scratch profile carries no credentials, so the boot
reaches the first model request and stops there. The tool is in the model-facing
projection by then — that is what the check reads — but a model actually calling
it is unverified on this machine.

## The core engine

`lib/core/` is a host plugin in six files. It exists because DSH's presets can
choose *tools* but nothing in the harness runs a *plan*: a multi-step job is
either a sequence of the model's own calls or a script the model writes. Purifier
core is the third thing — a plan with contracts, executed by the host, in the
shape puri's own graph and swarm cores take.

| File | What it owns |
|---|---|
| [graph.js](lib/core/graph.js) | Nodes, contracts, edges, readiness, blocked propagation, completion policies. Pure functions over plain data. |
| [prompts.js](lib/core/prompts.js) | The worker contract and the verifier's brief, plus the schemas both must return. |
| [report.js](lib/core/report.js) | The reduce: evidence merged and de-duplicated in code, gaps named, one bounded report. |
| [engine.js](lib/core/engine.js) | The service: plan, drain, repair, verify, and the run's outcome. |
| [index.js](lib/core/index.js) | The model-facing half: five tools and the protocol prompt section. |
| [board.js](lib/core/board.js) | Where each Session's plan is posted as it moves, for the page's [core board](#the-core-board) to read. |

What it decides, and what it deliberately does not:

- **Readiness, not waves.** Nodes run as soon as their inputs settle. Puri's own
  review of its graph core names the wave barrier as a cost it pays — a fast node
  waiting on a slow one in the same wave — so the depth numbers survive as
  display only, and scheduling is by readiness.
- **A failure blocks its descendants.** They are marked `blocked` and never run,
  rather than being handed an absence to reason about.
- **Evidence is a first-class field.** Each node declares `attempted`,
  `successful-call`, or `non-empty-evidence`, and a report that does not meet its
  policy is `partial`, not `success`. Partial nodes get one repair attempt with
  the reason attached.
- **The verifier is a different child.** It never sees the conversation: only the
  objective, the criteria, and the claims with their evidence. A rejection
  demotes what met its own contract to `unverified`.
- **Children are not its business.** Every worker goes through
  `ctx.workflowEngine`, which already owns child creation, structured output,
  cancellation, concurrency and cleanup. That is also what makes the engine
  testable without a model: swap the workflow engine for a stub and every
  scheduling decision still runs.

The tools are `core_plan`, `core_run`, `core_status`, `core_verify`, and
`core_mode` — the last switching between `terran` and `zerg` while a session
runs, refusing while the current plan still has unsettled nodes.

## The core board

`core_run` blocks until its run settles, and a run is minutes of child agents:
while it is out, the conversation shows one tool call that says nothing, and when
it comes back the answer is a report written for the model. The board is the
reader's view of the same run.

**Where it stands.** In the session head's action row — `conversation.session.header.actions`,
the list slot the shell's own background-jobs control occupies — after that
control, and dressed as it is: the same 12px trigger in the tertiary ink, the
same floating menu material, the same row rhythm. The two answer the same
question about a Session, "what is running in here?", and a reader should not
have to learn a second shape for it. The trigger reads `core 2/5` — settled nodes
over all of them — beside a dot that takes the accent and breathes while work is
out and stands still once it has settled; the glow switch stops that breath the
way it stops every other.

**What it opens.** The run's mode and where it is (`running…`, `verifying…`,
`planned`, `verified`, `rejected`), the objective, and one row per node in the
order the plan declares them: a dot in the node's state ink, its id, its state,
what it found once it has — the summary its worker reported — and what it was for
until then, `×2` for a node a repair took twice, and `after lib, test` for a node
that waited on others. Under the rows, the verifier's verdict, its reasons and
what was missing. Escape closes it and is taken while it does; a press anywhere
else closes it the way the shell's own popovers close.

**Where the plan comes from.** The engine runs inside a preset's isolated
group and answers the model; the page asks this bundle's host row, which lives in
the host realm and has no handle on any preset's engine. Both are this package,
in one process, so they meet on a board: `lib/core/board.js` keeps the last
snapshot of each Session's plan under a registered symbol on `globalThis`, the
engine posts one every time its plan moves — a declaration, a batch going out and
coming back, the verifier, the end, and the end of a run that threw — and
`POST /purifier/core` reads it back, behind the same fence as every other route.
The symbol rather than a module-level map is deliberate: the Loader evaluates
this package more than once — a preset's row and the host's row are two mounts,
and a reload is another — and a map per evaluation would be the engine writing to
one board while the route reads another. What is posted is the projection
`core_status` hands the model — objective, nodes, states, summaries, counts,
verdict — and never the evidence or the prompts. The board keeps the last 64
Sessions' plans, the least recently moved going first.

**When it asks.** Once when the seat mounts; again whenever its Session starts
or stops running, which is when a run may begin and when the last of it has to be
read; and every 1.5s only while the Session is running or the plan says work is
still out. A page whose Sessions are idle asks nothing, and a Session that never
declared a plan answers null and draws nothing — every other Session's head is
exactly the shell's. A host half that refuses or does not answer is a board that
is not drawn, and `coreBoardEnabled` takes the whole control away without
asking.

`verify.mjs` drives the seat against a stubbed host and Session list: the read on
mount, the wake on a run starting and ending, the poll only while something is
live, the trigger's count, every part of a row, the head and the verdict, Escape,
the switch both ways, a refusal, and the unmount. `core.test.mjs` boots a real
host and reads the board while the stubbed workers are out: a declared plan
posted before it runs, each node posted running while its worker is out and its
parent already settled, the end posted with the verdict, and no evidence on it.

## The three modes

`modes.patch.yml` declares three presets. A preset is a complete child list, not
a diff, so each one restates the ordinary tools and differs in what it mounts
around them:

| Mode | Composition | For |
|---|---|---|
| **Protoss** | No orchestration at all: no subagent tools, no workflow engine, no engine. One agent, one loop. | Work that is small, genuinely serial, or wants tight supervision. The cheapest of the three. |
| **Zerg** | The engine in `zerg` mode plus the delegation tools. `dependsOn` is refused: a swarm is for pieces that do not need each other. | Fan-out with independent shards and a merged, de-duplicated result. |
| **Terran** | The engine in `terran` mode plus the delegation tools. Contract-aware nodes, explicit edges, readiness scheduling, blocked propagation, repair, independent verification. | Multi-step work where the steps have real order and the run must be able to say what it proved. |

Each mounts its own workflow engine instance and its own `purifierCore` service
inside one isolated group, which is the same shape the shipped presets use — so
two modes never share an engine, and a mode never leaks a service into the host
realm.

The modes appear in the new-task picker as *Protoss mode*, *Zerg mode* and
*Terran mode*, after the shipped four. The preset is bound when a task starts,
so switching between Terran and Zerg inside one task is `core_mode`'s job, while
moving to Protoss means starting a task under it.

### The icons, one per preset mode

A Loader row's display identity belongs to its *module specifier*, not to its row
id. The shell's metadata reader resolves two resources for a row: the copy, from
`<specifier>/locale/<language>.json`, and the icon, from the `icon` field of the
manifest at `<specifier>/package.json` — a relative path inside the manifest's
own directory to an SVG, PNG, JPEG or WebP below 256 KiB, which the host reads
and inlines as a data URL. There is no `<specifier>/icon` route, and a bundle
that publishes one is addressing a path nothing asks for: three rows naming the
shipped `@deepseek-ai/dsh-agent-preset` are three rows wearing that package's one
sentence and no icon at all, which is what the Plugins page showed while all
three read *Declare an Agent capability composition in Cordis YAML*.

So each of this bundle's three modes names a subpath of this bundle instead.
`lib/presets/<mode>/` carries the four files that make a row an identity:
`index.js`, the shipped plugin class re-exported rather than a second
implementation of the preset contract — `static Config`, `static inject` and the
loader's group marker all ride on the class object, so a row renamed this way
mounts exactly the composition it did before:

```js
export { default } from '@deepseek-ai/dsh-agent-preset'
```

`package.json` beside it is the manifest whose `icon` the host reads, `icon.svg`
is the drawing, and `locale/en.json` with `locale/zh.json` is the mode's own
sentence in either language. This bundle's exports map publishes all four under
`dsh-purifier/preset-<mode>`. The module import resolves because the specifier
stands in `peerDependencies`, the same road `lib/core/*` and `lib/probe.js` take
into the harness — a linked package is outside the profile tree, and the profile
answers a bare peer specifier from its own installation.

The four **shipped** presets cannot be given a row of their own. Their rows name
`@deepseek-ai/dsh-agent-preset` in the web-app layer, and a Loader patch may
assert a row's name but never change it, so `preset-standard` cannot be pointed
at another manifest from outside the shell. Their marks are therefore drawn by
the client half, where every preset the roster publishes is rendered anyway. One
file per preset this bundle can mark, `lib/presets/<mode>/icon.svg`, serves both
routes: a row that names ours wears it in the Plugins page, and the overlay draws
it wherever a preset's name appears.

The seven drawings split into two families on one shared ground. Every mark
stands on the same tile — the near-black rounded square purifier's own icon is
cut from — and what separates a drawing's furniture from its ink is a comment,
`<!-- ink -->`, rather than a shape, so the two can differ above that seam
without any rule having to guess at geometry. The shell's four keep the purifier
core's brackets there, because they speak for the core this bundle is built on.
This bundle's three do not: a mode *is* a row in the picker's menu, and the brand
mark on all three of them said less about which one had been chosen than three
drawings of their own say. So each mode draws the menu it is picked from —
protoss one row, zerg three rows joined by nothing, terran three rows hanging off
one rail — in its own accent, on the tile that all seven share.

The overlay is `src/66-mode-mark.js`. A list row's name — the picker's menu rows
and the roster cards in Settings — carries the whole tile, as a badge on the
text's baseline. The new-task chip and the session header have the box the
shell's own generic glyph occupied, so there the mark is the ink alone, and that
glyph is stood aside rather than removed, because React owns it and renders it
again on the next pass. Identity is the name, matched in both readings: the three
this bundle translates take theirs from the copy table beside them, and the
shell's four are pinned here — so a shell that renames one of them stops showing
its mark rather than showing the wrong one, and a preset a reader wrote is left
exactly as the shell drew it.

| Preset | Mark | Reads as |
|---|---|---|
| Standard | a green hexagon inside the brackets | the whole kit, in its plainest form |
| PTC | three cyan bars, each shorter than the last | many calls in, one result out |
| Minimal | one small grey shard, alone | the fewest moving parts |
| Creator | a rose plus | one more thing, written for the shell |
| Protoss | one amber menu row, alone on the tile | one agent, one loop — the line |
| Zerg | three violet menu rows, joined by nothing | independent workers, fanned out at once |
| Terran | three blue menu rows hanging off a darker rail | ordered steps, joined by explicit edges |

![The seven preset marks, at the sizes the app draws them](docs/preset-icons.png)

`mark-table.mjs` writes the client's copy of every drawing from the file itself,
cut at the `<!-- ink -->` seam each one carries, so a mark has one home and a
redrawn mark is one command rather than seven transcriptions. `verify.mjs` holds
the table to those files from the other side: each drawing travels whole, each
glyph is the ink below its own file's seam and nothing else, the shell's four
wear the brackets while this bundle's three wear menu rows, every name answers to
exactly one mark, and each of this bundle's three rows resolves its module, its
manifest, its icon and both dictionaries through the exports map. The mount itself is the probe's business — `npm run probe` boots
a real host with this bundle's patches, so a specifier that fails to resolve
fails there. `preset-icons.browser.mjs` draws all seven in a real Chromium at 40,
32 and 20 pixels, then draws one the way a surface does — the artifact's own
rules, the data-URL form the pass builds, the shell's glyph stood aside — and
reads the pixels back, because a file that parses is not a drawing that renders.

### The copy, in the reader's language

Not every sentence here is written twice, and the line between the two kinds is
worth knowing. Four surfaces follow the shell's locale service — the
configuration form's groups and fields (`src/12-form-copy.js`), the import panel
(`src/71-import-panel.js`), the rail's card, whose two state words and
`Intl.RelativeTimeFormat` stamp are read at the moment the card is drawn
(`src/25-rail.js`), and the preset copy below. Everything else this bundle says
is written once, in English: the vim layer's sentences about what a key just did
(`src/40-vim.js`), the caret's and the completion's, the command line's console
(`src/48-cmd.js`) and the side conversation's line (`src/47-side.js`). Those four
fragments contain no reference to a locale at all, and the browser drive reads
both halves of every table that exists — so a surface added to the first list
comes with a table the suite already guards, and one added to the second is a
sentence nobody has to translate.

The roster publishes a custom preset's name and description *verbatim*:
`presetDisplayText` consults the shell's dictionaries only for the four shipped
ids, because user-authored metadata is deliberately never translated. A bundle
that ships presets therefore owns their translation too, and this one carries
the Chinese in `src/65-mode-copy.js` — one entry per mode, the English pair it
translates and the Chinese pair it shows.

The overlay is the other half of that file. While the shell reads Chinese it
rewrites the spans the picker renders preset copy in — the new-task chip, the
picker's menu rows, the session header's label (whose icon it leaves standing,
touching only its text node) and the roster cards in Settings, hover titles
included — and watches the document, because the chip mounts late, the menu is
created on demand and the roster renders after its read arrives. Switching back
to English restores the shell's own copy in one pass and stands the watcher
down; the subscription stays, because the shell may switch again.

Two limits are deliberate. The chip's staged-pick reveal draws one span per
character for about half a second, and those spans are left alone: the label
they settle into is picked up on the next pass. And the English side of the
table is a copy of `modes.patch.yml`, so `verify.mjs` fails when a description
stops matching the declaration it translates — the failure mode of a drifted
copy is a picker that silently shows English again.

```
npm run core          # the engine's own suite, in a real host with a stubbed model
npm run form          # the configuration form, in a real Chromium with real React
npm run icons         # the seven preset marks, drawn and read back
npm run marks         # the client's copy of every drawing, rewritten from the files
npm run check:all     # the offline suite, the engine, the probe, the six browser drives
```

`core.test.mjs` boots the same scratch profile with a stubbed workflow seam and
a harness inside it: 44 checks drive the engine (readiness order, policies,
repair, blocked propagation, mode rules, plan validation, what a rejection does
to a settled node) and 24 audit the three modes as compositions (the registry's
own activation audit, plus each declaration read back). No credentials are
needed, because none of those decisions are model behaviour.

### The engine's own settings

Each mode's engine row carries its configuration, and it is the preset row — not
this bundle's knobs — that owns it:

| Field | Default | Meaning |
|---|---|---|
| `mode` | — | `terran` or `zerg`; `core_mode` may switch it while a session runs |
| `verify` | `true` | Run the independent verifier once the plan settles |
| `maxRepairRounds` | `1` | Extra attempts a node that missed its completion policy gets |
| `maxNodes` | `32` | Largest plan the engine accepts |
| `batchLimit` | `0` | Nodes per batch; 0 runs every ready node at once |
| `reportChars` | `12000` | Budget for the rendered report |
| `evidenceChars` / `evidenceItems` | `400` / `4` | How much of a parent's evidence a dependent or the verifier is shown |
| `summaryChars` / `objectiveChars` | `600` / `1500` | Prompt budgets |

Edit them where the preset lives: the Agent presets section of Settings shows
each declaration and writes edits back into the profile patch above this layer.

### Verifying the live loop

Every check in this repository stops at the model boundary, because a scratch
profile has no credentials. The one link left to a person is therefore short: a
profile that can reach a model, one task, and one sentence asking for the
engine. With your own provider configured:

```
dsh purifier-probe --patch ~/.dsh/profiles/desktop/cordis.patch.yml \
  "Plan and run a three-node purifier graph: one node to count the .js files in
   lib/, one to count them in test/, one depending on both to report the total.
   Use core_plan and core_run."
```

What to look for: `core_plan` returns a node table and a ready set, `core_run`
returns a report whose nodes are `success`, and — the part no stub can prove —
the working directory afterwards holds whatever the workers claim to have done.

## Knobs

Thirty-four values are configurable, plus the wordmark; nothing else needs
editing. They live in the host half's `Config` and reach the browser through the
settings projection, so the same fields are editable three ways, in this order
of precedence:

1. **Plugins → this bundle → Configure** (or the automatic settings page). Every
   knob has the control its range deserves — a switch, a segmented control, or a
   slider with a box beside it — and any of them applies the moment it moves: the
   browser half rewrites its stylesheet, its orb and its gaze in place, and the
   write that lands in the profile patch follows a moment later. No Save is
   needed for an edit to take effect; see [The form](#the-form).
2. **`cordis.patch.yml`** in this package (the defaults, shown there with their
   units) or the profile's own patch.
3. **Nothing at all** — the browser half carries the same defaults and uses them
   when no settings provider is mounted.

Whichever route a value takes, the browser half clamps it to the range below
before using it: a patch written by hand never passes the form, and a stray
number must not be able to build a NaN lattice or write an `animation`
declaration the CSS parser drops. `verify.mjs` compares those ranges, and the
defaults, against the other two places both are declared. The wordmark is the one
field with no range: it is folded rather than clamped, at both ends of the round
trip, and its own three declarations are compared instead.

| Knob | Default | Range | What it does |
|---|---|---|---|
| `orbSpin` | 4.6 | 0–8 | Orb yaw in radians per second; one turn is `2π / orbSpin`, so 4.6 is 1.4s |
| `orbParticles` | 15 | 12–200 | Particles on the sphere. Denser closes into a solid ball, sparser reads as scattered balls |
| `glowEnabled` | 1 | 0–1 | The light this bundle draws around running work — the running row's halo, the group above it, and the breath all three take. 0 draws no halo and breathes nowhere, and leaves only still marks |
| `glowBreath` | 4.6 | 0.4–12 | Seconds per breath of the running row's glow |
| `glowDrift` | 29.8 | 0–60 | Seconds for that glow's gradient to travel its edge; 0 holds it still |
| `botRestYaw` | 28.49 | -60–60 | Degrees the gaze rests at before the pointer moves it, horizontally — bloub's measured rest pose, and the number to pull to 0 to face the eyes forward, so they swing evenly either way around the pointer |
| `botRestPitch` | 28.62 | -60–60 | The same, vertically |
| `botYaw` | 26 | 0–60 | Degrees the bot's gaze turns toward the pointer, horizontally |
| `botPitch` | 32 | 0–60 | The same, vertically |
| `railWidth` | 40 | 32–56 | Width of the collapsed sidebar's icon rail. The row box, its glyph and the character scale with it: the brand mark's 24px box at 32, the shell's own 36px box at 44 and up. A drag on the rail's edge writes this |
| `railMarks` | 1 | 0–2 | The character under each rail icon: 0 draws none, 1 only the names a single character already says (CJK), 2 adds the initials of a Latin label — the rail's *own* controls, since a Session's tile is one character by definition |
| `caretEnabled` | 1 | 0–1 | The caret this bundle draws in the composer, in its Plugins-page box and in the wordmark editor; 0 leaves the browser's own |
| `caretStyle` | 0 | 0–2 | The shape that caret takes: 0 a bar, 1 a block as wide as the glyph it stands in front of, 2 an underscore at the foot of the line |
| `caretWidth` | 2 | 1–8 | Thickness of the bar and the underscore in pixels; a block takes the width of the glyph itself |
| `caretBlinkMs` | 1060 | 0–3000 | Milliseconds per blink, half on and half off; 0 holds the caret solid |
| `vimEnabled` | 0 | 0–1 | The vim layer: 1 takes the keys outside INSERT, 0 leaves the shell alone |
| `vimAutoInsert` | 1 | 0–1 | The shell focusing a text field other than the composer means INSERT |
| `vimSequenceMs` | 900 | 200–3000 | How long `g` and `z` wait for their second key |
| `completeEnabled` | 1 | 0–1 | The composer's completion: 1 asks the model after a pause, 0 never asks |
| `completeDelayMs` | 1000 | 200–5000 | How long the draft must stand still before the model is asked |
| `completeMinChars` | 4 | 1–40 | Shortest draft worth asking about; whitespace does not count |
| `completeMaxChars` | 80 | 16–240 | Longest continuation drawn; a longer one is cut between words |
| `completeMaxTokens` | 48 | 8–256 | Token ceiling for the one completion call |
| `completeTimeoutMs` | 5000 | 500–20000 | Deadline for that call; the model is abandoned when it passes |
| `sideEnabled` | 1 | 0–1 | The `/side` command: cut a side conversation from the one on screen, ask a question there under the host half's guardrails, and leave with Escape |
| `cmdEnabled` | 1 | 0–1 | The composer's `!` mode: 1 runs a draft that starts with the mark in the Session's own workspace, 0 leaves the mark as ordinary text |
| `cmdTimeoutMs` | 20000 | 1000–120000 | Deadline for one `!` command; the command is stopped when it passes, and the console says so |
| `cmdMaxChars` | 8000 | 500–60000 | How much of each stream the console keeps, in characters; past this it is cut and the console says so |
| `viewRail` | 1 | 0–2 | Where the session's view switcher stands: 0 in the head's own second row, 1 a rail on the conversation column's leading edge, 2 the same rail on its trailing edge |
| `notifyEnabled` | 1 | 0–1 | System notifications while the window is not in front: a Session that finished, or one waiting on an approval or a question. A click opens the Session; 0 raises nothing |
| `explainEnabled` | 1 | 0–1 | One sentence under a command waiting for approval, saying what it will do and what it changes; 0 shows the command alone and sends nothing |
| `coreBoardEnabled` | 1 | 0–1 | The purifier core board in the session head: the plan a core run executes, each node's state, the verdict; 0 takes it away |
| `importEnabled` | 1 | 0–1 | The import panel at the foot of the configuration page: 1 lists what the other coding agents on this machine kept, 0 takes the panel away |
| `importMaxMessages` | 60 | 4–400 | How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused |
| `logoText` | `PURIFIER` | 32 characters | The wordmark beside the sidebar's mark — the one string field, edited in place on the sidebar rather than in this form |

### The form

The form is this bundle's own occupant of `plugins.bundle.config` (and of the
loader row's own page), not the shell's schema-derived one. Any control applies
the moment it moves: the browser half rewrites its stylesheet, its orb and its
gaze in the same frame, with nothing waiting on the host.

![The configuration form, in the light reading](docs/form-light.png)

The page is thirteen sections — the orb and its glow, the bot's gaze, the
sidebar rail, the caret, Vim, the completion, the side conversation, the command
line, the session head, the notifications, the approval note, the core board and
the import — in the order the host half declares its fields,
so grouping never reorders a knob. Each section carries a one-line note
saying what its knobs are about, and each knob is a card: its name, what its
value is counted in, the control, and one sentence about what moving it does to
the screen.

The control is chosen from the range the host declares rather than from taste:

| Range | Control | Knobs |
|---|---|---|
| off and on | a switch, the shell's own 36×20 capsule | `glowEnabled`, `sideEnabled`, `cmdEnabled`, `caretEnabled`, `vimEnabled`, `vimAutoInsert`, `completeEnabled`, `notifyEnabled`, `explainEnabled`, `coreBoardEnabled`, `importEnabled` |
| a few named stops | a segmented control, each stop named and — for the caret — drawn | `railMarks`, `caretStyle`, `viewRail` |
| anything else | a slider, with a box beside it for a typed value | the other twenty |

The box beside a slider is a text field rather than a number box, because the
caret this bundle draws can only be placed where a script can read the caret's
index and a number box reports none — see [The caret](#the-caret). The arrows a
number box would have stepped with are stepped by the form itself, by the same
step the slider takes and held at the bound the field declares.

A knob that has left the value this bundle ships says `已改` beside its name and
offers `恢复`: one knob back to its shipped value, without touching the other
thirty-three. Thirty-four knobs is a form where "which of these did I move?" is a
question worth answering without a reload.

`logoText` is not in this form: the form is the numeric knobs' editor, and the
wordmark is edited in place on the sidebar instead — see
[The wordmark](#the-wordmark).

Each field explains itself on hover, in the sentence the host half declares for
that knob — the same `description` the shell's schema-derived page shows — with
its range appended unless the range is only off and on, which the switch and the
name already say. The browser half cannot read a Config, so that text is a copy
in `HINTS`; `verify.mjs` fails when it stops matching `lib/index.js`, the way it
compares the defaults and the ranges.

The form reads in the shell's own language. `src/12-form-copy.js` carries the
words for both — a name, a unit, one sentence and the names of an enumerated
knob's stops, per knob — and `src/70-config-form.js` follows the locale service
the way the mode copy does, re-rendering every mounted form when the reading
changes. English is what a deployment with no locale service gets, which is also
what the tables fall back to. The structure lives in the same file: which section
a knob is read in, which control edits it, and the step its two inputs take — so
`verify.mjs` can hold one table against the host's Config instead of three.

The write that persists the value is the part that waits. It is debounced by
300ms — a control that is let go flushes at once — so a drag is one entry in the
profile patch rather than sixty, and it carries the revision the host holds *at
that moment* rather than the one the form was rendered from, because a drag
writes more than once. Drag a knob to where it started and nothing is written at
all.

The projection is one round trip behind during a drag, so an edit is remembered
as pending until the host echoes it back: a value arriving from the projection
while a write is in flight is ignored rather than allowed to pull the knob back
out from under the pointer. `Save` is what writes without waiting, and what
retries a write the host refused — a refusal costs the entry in the profile
patch, never the change on screen, which is already live.
The Config is hand-written rather than a schemastery schema: an out-of-tree
bundle cannot resolve `@deepseek-ai/schemastery`, and the two consumers only need
structure — `Config['~standard'].validate` for the Loader, and `toJSON()` plus
per-field `meta.volatile` for the form the settings service rehydrates with its
own copy. `verify.mjs` drives both paths against the app's schemastery, because a
Config that fails the second one throws inside the settings `describe()` and
takes every plugin's settings page down with it.

Three things still live in `lib/client.js` and are not knobs: the glow's gradient
stops (`--dsh-purifier-glow`), the opacity range its breath moves between, and the
orb's depth cull (`ORB_CULL`).

The form is checked twice: `verify.mjs` drives the occupant against a stubbed
React — the field order, the control each range gets, the labels wired to their
controls, both languages, and the whole write path — while `form.browser.mjs`
renders it in a real Chromium with the real React and the installed shell's own
tokens, which is the only place its *paint* can be read: the card's surface, the
capsule's two fills, the glider under the chosen stop, the two signed rest-angle
sliders, whether every hint's sentence fits the two lines its card clamps it to —
a longer one loses its tail in silence — and the columns the grid answers its
width with. `node form.browser.mjs --docs` re-shoots the two screenshots above.

## Remove

Remove the row from the profile (the Plugins page, or `plugin_manager` with
`remove_bundle`); the stylesheet disappears with the row. Nothing outside the
profile directory and this package is touched.
