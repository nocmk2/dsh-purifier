# dsh-purifier

![The logo: the activity orb stopped at its still frame](docs/logo.svg)

Profile bundle for DSH Web: clears the sidebar's background, hides the brand
title and the blank-session hero, and puts a bot whose gaze follows the pointer
where the brand mark was.

## What it is

One browser plugin. It contributes a stylesheet, one slot occupant, and a vim
layer that drives the whole shell from the keyboard:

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
- **A logo on the package.** `package.json` declares `icon.svg`, and the shell's
  plugin inventory draws it in the Installed list, on the bundle's card and on
  its page — the row that used to show the panel's default artwork. The file is
  the same activity orb the loader draws, stopped at its still frame. See
  [The logo](#the-logo).
- **No title.** The wordmark beside the mark is hidden, leaving the bot alone on
  the row. Only the wordmark: the mark's box is the bot's.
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
  pseudo-elements.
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
- **A neutral composer button.** The send arrow, and the stop square that takes
  its seat while a task runs, ship in the info fill — the one blue left in a
  neutral composer. Both take the shell's contrast pair, and the stop is redrawn
  as a ghosted disc with a crisp 9px square in place of the shipped blob.
- **Vim keys over the whole UI.** A modal layer — NORMAL takes the keys, INSERT
  gives them back — that walks the rendered document rather than a model of the
  app, so it keeps working when the shell changes. Its status line is a
  list-slot occupant of the shell's own composer dock, so the mode reads beside
  the turn stats in the shell's type rather than in a pill over the page. See
  [The vim layer](#the-vim-layer).
- **No hero.** The blank-session view centres a headline row holding the whale
  mark, the product headline, and the Preview badge. That row is hidden whole, so
  a new session shows the composer alone. It is reached through the hero stack
  rather than by its own local name: `headline` is also declared by the context
  meter and the approval card, and hiding those would be a defect.

Everything except the bot and the vim layer is pure CSS and applies to whatever
mounts later. The bot shadows one cell, by the priority rule the slot system
already has. The logo occupies no cell at all: it is a file the manifest names.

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
breathes on a 2.6s cycle while a 7s drift walks the gradient along the row, so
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

![The stop button before and after, in both themes](docs/composer-button.png)

The round button at the right of the composer — the send arrow, and the stop
square that takes its seat while a task runs — ships in
`--dsw-alias-button-info-fill`, a saturated blue that was the only chromatic
control left on an otherwise neutral card. Both states take the shell's own
neutral pair instead: the send in `--dsw-alias-button-contrast-fill`, with
`--dsw-alias-label-primary-foreground` for the glyph, which is ink-on-paper in
the dark theme and paper-on-ink in the light one. Its hover is
`--dsw-alias-button-primary-hover`, the step that belongs to that pair.

The two states are told apart by weight as well as by glyph. Solid ink sends;
the stop is a ghosted disc — `--dsw-alias-button-ghost-active-fill`, the weight
the shell already gives an engaged control — carrying a hairline in
`--dsw-alias-border-l4` so it does not dissolve into the card, which is one step
darker than it. Hovering it takes `--dsw-alias-button-ghost-active-hover`.

The glyph is redrawn rather than restyled. The shipped rect fills 10 of the
glyph's 16 units and rounds its corners by 3, which at 34px reads as a blob: the
rule hides that `<svg>` and paints a 9px square with a 2.5px radius in its
place, in `currentColor`, so the shape is this bundle's and the colour still
follows the theme.

Two steps reach the button, and both are needed. `primary` is a local name five
packages declare, and the composer card holds slots registered by others, so the
card's `data-composer-card` alone would still catch their controls; the controls
row that precedes these buttons in the trailing group is what narrows the rule
to the composer's own pair. `verify.mjs` checks both — the suffix is declared by
one package and the card still renders the attribute — along with every
declaration above, including that no rule in the sheet still names the info fill.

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
| Rest | the measured rest pose, yaw +28.49°, pitch +28.62°, roll −13°, with ±16°/±13° of travel — the same amplitudes bloub uses |
| Idle | three-sine drift on all three angles plus a deterministic blink schedule, so a still pointer still gets a live bot |
| No pointer | settles to the rest pose and keeps drifting, rather than freezing on the last point seen |
| Touch | ignored: a lifted finger leaves no cursor, and following it would read as a bug |
| Reduced motion | the idle drift and blinks stop; the pointer still aims |
| Cost | one `requestAnimationFrame`, two `setAttribute` pairs per frame — and only for the ones that moved, so a frame that changes nothing writes nothing — no React render, at most one layout read per frame (a pointer or a resize only marks the box stale), and nothing at all while the document is hidden |

## The logo

![The icon file at the size the Installed list draws it — 30px inside a 40px tile, on the dark and the light ground, then both magnified](docs/icon-tiles.png)

The row that names this package in the Plugins list used to show the panel's
default artwork. It now shows the **activity orb at rest** — the same sphere,
from the same code, that a running row's loader turns: the golden-angle lattice
at the 48 particles the knobs default to, at the loader's own depth cull and
shading table, stopped at one frame.

Nothing about it runs. The shell reads the icon out of the manifest without ever
mounting this bundle in a page, and a still drawing is what a file can carry; the
orb turns on a running row because a running task is what it marks, and a logo
that turned would read as a second loader. The 39 particles that survive the cull
are projected once, in this module, and written out.

Two files carry it, and they differ in one thing — how many blues they hold:

- **`icon.svg`** is what `package.json` names in its top-level `icon` field, which
  the shell resolves into a data URL for the tile — 30px inside a 40px rounded
  square. It carries **one** blue, because that tile follows the app's theme while
  a `prefers-color-scheme` query follows the system's, and the two can disagree:
  one blue reads on either ground, where the wrong one of a pair would not.
- **`docs/logo.svg`** is the copy at the head of this page. It carries **both**
  accents the theme resolves — `#4176e6` on a light ground, `#7aaaff` on a dark
  one — through the media query a markdown viewer already applies to an image,
  because here the reader's colour scheme *is* the ground.

Neither is drawn by hand. `verify.mjs` regenerates both from the module's own
particles — `node verify.mjs --write-logo` writes them — fails when either file
and the module disagree, and holds the two against each other: the page's copy is
the icon's 39 particles, in the same order. The drawing in the sidebar's running
rows, the drawing in the README and the drawing in the Plugins list cannot drift
apart.

The still frame itself is a measurement rather than a taste. A lattice stopped at
any phase has a gap somewhere, so the phase is one a sweep found a small hole at:
4.5 rad, within 0.6% of the best of 4000 phases, and round. The metric is the
worst distance from a point of the silhouette to the nearest particle's edge; the
lattice's worst frames leave a hole 43% wider — 0.219 against 0.153 of the ball's
radius — which is the difference between a ball and a ring. `verify.mjs`
recomputes that hole from the particles the files carry, so a frame that stopped
being a measured one fails rather than ships.

## The vim layer

The whole shell can be driven from the keyboard. It is a modal layer in the vim
sense — NORMAL takes the keys, INSERT gives them back — and it navigates the
*rendered document* rather than a model of the app.

What it moves over is a **stop**: any control the browser would let a pointer
reach. The candidates come from the shell's semantic roles (`role="treeitem"`,
`role="tab"`, `role="button"`, `[tabindex]`, `input`, `contenteditable`,
`a[href]`) and from the hooks it publishes on purpose (`data-row-key`,
`data-chat-node-key`, `data-dockkit-tab`, `data-files-row`, …). A stop that
contains another stop is not in the same list as it: a session row is one stop,
and its action buttons are the level under it, reached with `l`. `h` goes back
out and lands the cursor on the row it went into.

Nothing enumerates the shell's components, which is what keeps the layer working
when they change. The names it does depend on are the hooks above plus a handful of CSS
Module local names, and `verify.mjs` checks every one of them against the
installed bundles.

### The keys

| | |
|---|---|
| `j` `k` | Next / previous stop. The cursor stays inside the column it is in until that column runs out |
| `h` `l` | Out one level / into the stop. `l` on a control does what `enter` does |
| `gg` `G` | First / last stop |
| `0` `$` | First / last stop in the current column |
| `d` `u` `ctrl-d` `ctrl-u` | Half a screen on / back |
| `f` `ctrl-f` `space` `page-down` | A screen on; `b` `ctrl-b` `page-up` for back |
| `[` `]` `gd` `gm` `gr` | Previous / next column, or one by name: the session list, the conversation, the right pane |
| `H` `M` `L` `zz` | Top / middle / bottom of the screen, and centre the cursor |
| `f` `F` | Hints: label every stop; type the label to press it (`f`) or go into it (`F`) |
| `/` `n` `N` | Search the stops by their accessible name; walk the matches |
| `v` | Visual: extend over stops with `j`/`k`, `y` to yank the selection |
| `y` `Y` | Yank the cursor's stop / the whole conversation |
| `enter` `x` | Press the stop |
| `i` `a` `gi` | INSERT at the composer; `esc` comes back |
| `o` `O` `gn` | New session, then insert / new session |
| `:` | Run a command |
| `?` `gh` | The key reference, built from the same table the dispatcher reads |
| `r` | Re-read the page |
| `ctrl-o` `ctrl-i` | Back / forward through the jump list |
| `count` | `3j`, `5G` — every movement takes one |

`Esc` is deliberately *not* taken in NORMAL: the shell stops a running turn on
two Escape presses, and swallowing them would break it. In INSERT the first
Escape leaves the mode and still reaches the shell, so the sequence still works.

### The `:` commands

Names are completed with `tab` and remembered with `↑`/`↓`.

| | |
|---|---|
| `:help` `:hint` `:noh` `:q` `:yank` `:top` `:bottom` `:pane` | The layer's own |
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
session`), hint badges, a `:`/`/` line, and the help panel. All of it lives in
one `position: fixed` overlay appended to the body — like the orb canvases, and
for the same reason: the elements React owns are never touched. The overlay takes
no pointer events, so every click still lands where it would have.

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

![The composer dock: the shell's turn stats and the context ring, with the vim status line reading between them](docs/vim-status.png)

The help panel is closed from the first frame — `?` is the only thing that opens
it. Hiding it on leaving the help, which is all the earlier cut did, is what left
an empty 460×22 box painted in the corner of every session that never asked for
the help.

The cursor box is placed from a rect measured when the level was read, never
from layout, and the level is re-read lazily: a `MutationObserver` only sets a
flag, and the next move pays for the rebuild. A run of `j` over a still page
measures nothing.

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
    framework requires: everything that wraps the rest.
  - `05-features.js` — the feature table and `feature()`. A feature appends
    itself here, and `apply` walks the table without ever learning a name.
  - `06-sheet.js` — the sheet table and `sheet()`, plus the one effect that
    installs the assembled stylesheet.
  - `10-tuning.js` — the nine knobs: defaults, bounds, form order and hover
    text, the browser half's copy of what the host declares.
  - `20-geometry.js` — the sphere, the eye projection, the blink and the idle
    pose.
  - `30-bot.js`, `40-vim.js`, `70-config-form.js`, `80-loader-orb.js`,
    `85-brand-logo.js` — one feature each. A file ends with the `feature(...)`
    call that claims its slot, installs its effect or runs its setup.
  - `55-sheet/*.css` — the stylesheet, one file per thing it dresses, in the
    order the rules stand in the tag. The assembler wraps each file into a
    `sheet(() => \`…\`)` contribution, so an interpolation such as
    `${BOT_CLASS}` still resolves against the module's own scope when the sheet
    is read. A backtick inside one is refused at assembly.
  - `60-knob-write.js` — how a knob value reaches the page, and the style tag it
    rewrites.
  - `90-apply.js` — `apply`, which contributes every registered feature, and the
    module face the loader reads.
  - `99-footer.js` — the closing braces of the registration.
- `lib/client.js` — **generated**: exactly what `src/` assembles to, and the only
  file the shell serves. It is committed because a profile installs this
  checkout in place and the host reads it straight off disk.
- `assemble.mjs` — the assembler, with no dependencies. `node assemble.mjs`
  writes the artifact; `node assemble.mjs --check` writes nothing and fails when
  it is stale, which is the first thing `verify.mjs` runs.
- `lib/index.js` — node half: an empty apply so the Loader has a host row.
- `cordis.patch.yml` — the bundle's patch, inserting the `purifier` row.
- `icon.svg` — the logo, written out of the module's own particles rather than
  drawn by hand, and named by `package.json`'s top-level `icon`.
- `docs/logo.svg` — the same particles for this page, with both accents.
  `node verify.mjs --write-logo` writes both files.
- `verify.mjs` — self-check for the browser half, for the logo files, for the
  selectors and for the artifact (below).
- `verify.browser.mjs` — the same browser half, driven inside a real Chromium
  against a fixture shell, with real key events.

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
- **Knobs are three declarations, not one.** A knob is named in
  `src/10-tuning.js` (`TUNING`, `BOUNDS`, `KNOBS`, `HINTS`), in `lib/index.js`
  (the host's `Config`) and in `cordis.patch.yml` (the shipped defaults).
  `verify.mjs` compares all three.

```sh
npm run build          # node assemble.mjs — write lib/client.js from src/
npm run check          # assemble --check, then both verifiers
```


## How the selectors survive a shell update

Class names here are CSS Module output of the form `<hash>_<localName>`, so the
stylesheet matches on the local-name suffix (`[class*='_sidebarCol']`). The hash
changes between builds and the suffix does not, but a shell rename would still
stop the bundle from doing anything, silently. `verify.mjs` therefore answers
seven questions: is `lib/client.js` still what `src/` assembles, does the browser
half install the stylesheet the shell expects, does each suffix still name
exactly one installed UI package, is every suffix the stylesheet may only use
behind a qualifier still ambiguous enough to need one, do the names the *vim
layer* reaches for still name the same packages, does the client build's own CSS
parser keep every rule, and do the three tables the knobs are declared in — the
host half's Config, the bundle patch, the browser half's own fallbacks — still
agree, in value and in range? It reads the installed bundles straight out of the
application archive, so it checks the running build rather than a checkout.

It also drives the bot. React is not rendered: the stubs hand each ref its node,
collect the effects for the check to run, and let the animation clock advance by
hand — so the geometry under test is the geometry the module computes. The bot
checks assert the masked ball, the two eye outlines, the slot it claims and the
priority it claims it at, and then, frame by frame: the eyes separate across the
face, aim right when the pointer is right, aim down when it is down, squash
vertically on a blink while their width and position hold, settle back when the
pointer is lost, and release their listeners on unmount. The nodes count what
they are asked for, which is how the two costs that are not geometry are pinned:
a burst of pointer events reads no layout, and a repeated pose writes no
attributes. The orb painter is driven the same way, so its clamp on an
out-of-range particle count and its silence while no loader is on screen are
checks rather than claims.

The logo files are held to the same standard, and read back as geometry: the cull
that leaves 39 of the lattice's 48 particles, the size and opacity bands the depth
curve puts them in, the still frame's own hole recomputed from the particles the
files carry, the one ink the icon uses against the pair the page's copy carries,
and the two files held against each other — the page draws the icon's particles,
in the icon's order.

The vim layer is driven against a fixture page too — five stops across two of
the frame's three columns, a composer, and a row with a control inside it. The
checks press real keys through the real capture-phase listener: `j` moves, a
count multiplies it, the column hands over at its end, `gg` and `G` jump, `f`
labels the stops in reading order and one keystroke presses the one it names,
`l` goes into the row and `h` lands back on it, `i` focuses the composer and
INSERT hands the next key straight back, and the `vimEnabled` knob turns the
whole thing off through the projection and on again.

```sh
node verify.mjs                                      # the stub harness, and the bundle scan
node verify.browser.mjs                              # the shipped file in a real browser
node verify.mjs --write-logo                         # rewrite both logo files from the module
node verify.mjs --bundles /path/to/app.asar
node verify.mjs --bundles /path/to/deepseek-harness/packages
node verify.mjs --harness /path/to/deepseek-harness   # the CSS parser's checkout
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

## Knobs

Nine values are configurable; nothing else needs editing. They live in the host
half's `Config` and reach the browser through the settings projection, so the
same nine fields are editable three ways, in this order of precedence:

1. **Plugins → this bundle → Configure** (or the automatic settings page). Every
   knob has a slider and a box, and either one applies the moment it moves: the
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
defaults, against the other two places both are declared.

| Knob | Default | Range | What it does |
|---|---|---|---|
| `orbSpin` | 2.2 | 0–8 | Orb yaw in radians per second; one turn is `2π / orbSpin`, so 2.2 is 2.9s |
| `orbParticles` | 48 | 12–200 | Particles on the sphere. Denser closes into a solid ball, sparser reads as scattered balls |
| `glowBreath` | 2.6 | 0.4–12 | Seconds per breath of the running row's glow |
| `glowDrift` | 7 | 0–60 | Seconds for that glow's gradient to travel its edge; 0 holds it still |
| `botYaw` | 16 | 0–60 | Degrees the bot's gaze turns toward the pointer, horizontally |
| `botPitch` | 13 | 0–60 | The same, vertically |
| `vimEnabled` | 1 | 0–1 | The vim layer: 1 takes the keys outside INSERT, 0 leaves the shell alone |
| `vimAutoInsert` | 1 | 0–1 | The shell focusing a text field other than the composer means INSERT |
| `vimSequenceMs` | 900 | 200–3000 | How long `g` and `z` wait for their second key |

### The form

The form is this bundle's own occupant of `plugins.bundle.config` (and of the
loader row's own page), not the shell's schema-derived one. Every knob gets a
slider and a box, and either one applies the moment it moves: the browser half
rewrites its stylesheet, its orb and its gaze in the same frame, with nothing
waiting on the host.

Each field also explains itself on hover, in the sentence the host half declares
for that knob — the same `description` the shell's schema-derived page shows —
with its range appended unless the range is only off and on, which the label
already says. The browser half cannot read a Config, so that text is a copy in
`HINTS`; `verify.mjs` fails when it stops matching `lib/index.js`, the way it
compares the defaults and the ranges.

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

## Remove

Remove the row from the profile (the Plugins page, or `plugin_manager` with
`remove_bundle`); the stylesheet disappears with the row. Nothing outside the
profile directory and this package is touched.
