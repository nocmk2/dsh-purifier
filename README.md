# dsh-purifier

![Purifier](docs/logo.svg)

Profile bundle for DSH Web: clears the sidebar's background, gives the brand
row a custom wordmark and a pointer-following bot, and adds a keyboard-first
command deck (`⌘⇧K` / `Ctrl+Shift+K`), a vim layer, a draggable pet and a
composer flow edge. It also carries **purifier core** — an orchestration engine
with three agent modes, Protoss, Zerg and Terran, that appear in the mode picker
beside Standard and Creator.

## Development quick start

Use Node.js 22.13+ (22.x) or 24+ and `npm ci`, then `npm run ci` for lint, scoped JavaScript type
checking, portable tests and the host contract (which skips itself when no DSH is installed). `npm run test:browser` runs Chromium fixtures;
`npm run check` additionally reads an installed DSH. Tests never rebuild a stale
client artifact: edit `src/`, then run `npm run build` explicitly.

See [Contributing](CONTRIBUTING.md) for suite selection, environment overrides,
CI boundaries and known baseline failures, and the [architecture map](docs/architecture.md)
for source/generated ownership. This README remains the feature/design reference.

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
- **A pet in the corner.** A character of the bundle's own — carried as
  transparent clips rather than drawn in CSS — stands in the page's bottom-right
  corner: 190px wide by default, idling on a loop, stepping into a short action
  now and then, and answering a press with a reaction. Two `<video>` elements
  take turns, so a clip boundary is an opacity change rather than a blink; the
  corner stays the page's everywhere but her body; she can be dragged and is
  remembered where she was left; and `/pet` in the composer stands her down or
  back up. She ships off; the switch is opt-in. See [The pet](#the-pet).
- **`/reload`.** One press fetches the page again. The shell hot-swaps this
  bundle's client half over a long-lived event stream, and that stream is the
  part that goes quiet — a machine that slept, a tunnel that reconnected, a host
  that restarted underneath the window all leave the page running with live
  reload silently dead, and the old cure was quitting the application. The row
  reloads the window only: it does not rebuild anything, a running turn belongs
  to the host and keeps running, and a changed `lib/index.js` is still the host's
  row to reload.
- **The purifier mark on the package.** `package.json` declares `icon.svg`, and
  the shell's plugin inventory draws it in the Installed list, on the bundle's
  card and on its page — the row that used to show the panel's default artwork.
  It is the flower the settings page opens on — six petals laid around a ringed
  core — drawn as a static mark for the package. See [The logo](#the-logo).
- **A wordmark of its own.** `sidebar.brand.name` — the cell the shipped product
  wordmark occupies — now carries a text wordmark: Avenir Next 600 at the shell's
  own 18px, filled with a carbon weave, and edited in place with a double-click.
  It ranks below the official occupant's default, so that registration stays
  underneath and the cell returns to it when this bundle unmounts. The cell
  itself is the shell's, so an emptied wordmark is an empty box rather than a
  hidden one. See
  [The wordmark](#the-wordmark).
- **New Session as a row.** The shipped control is a filled 38px bar; it takes
  the box of the panel rows below it instead — no fill, no border, their hover
  surface, gutter, rhythm, glyph and label weight, left-aligned. Only the expanded
  bar: the label is what the rules are scoped by, and the collapsed rail keeps the
  shipped control.
- **A blank Session without its title.** The hero ships the whale, "Into the
  Unknown" and a Preview badge over the workspace row and the composer. On the
  front page that headline is the only thing that is not a control: it takes the
  optical centre the composer should have and leaves the two choices between two
  centres. It is removed whole, so the row and the card settle around the card's
  middle; the row then rises 14px and fades in while the card grows into its box,
  both over 560ms. A soft accent light waits under the card and breathes, and the
  pickers ease their fills and turn their chevrons. See
  [The blank Session](#the-blank-session).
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
  what stays, so its leading glyph says the state in one of two shapes — it
  breathes on the same cycle where a breath can run, and takes the accent, held,
  where none can: the reader who turned the light off, or whose system asks for
  less motion. Read from the shell's Session list rather than from the page, which
  no longer holds the answer. See [The group above it](#the-group-above-it).
- **Running work first in the sidebar.** The Order by menu gains a third
  answer, and the list opens on it: Sessions running now — their own turn, a
  running subagent, or one parked on an approval — lead, then the ones whose
  last run finished unread, then the rest by recency. The spaces are ordered the
  same way, one level up: a Workspace's activity is the newest Session in it, and
  the groups stand newest-first, so the folder that was written to last is the
  one at the top. A reader keeps their expanded groups and a manual arrangement;
  only the old default moves. See [The order](#the-order).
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
- **A light on the field's top edge while it has the keyboard.** The card is the
  width of the column and the one box a reader types into, and nothing on the box
  says the box is listening: the caret stands in the draft and the focus rings
  around it belong to the controls. A 1px line of the accent rides the card's top
  pixel, from corner to corner, with a halo thrown above and below it; it opens
  out from the middle over 200ms on the field's own focus, and a button in the
  same card leaves it dark. It is the typing state's light, so outside INSERT it
  stands down even while the composer holds the focus the shell gave it. See
  [The focus light](#the-focus-light).
- **A composer button drawn into the field.** The send arrow, and the stop
  square that takes its seat while a task runs, ship as a 34px disc in the info
  fill — the one blue left in a neutral composer — in a row of 28px controls it
  outgrew and sat 2px below. Both leave the row for the card's own bottom-right
  corner, and the send is dressed there as the microphone beside it is — the
  shell's own 28px ghost button: the shell's outline send arrow at 18px and its
  regular stroke, in the label's ink, a surface only under the pointer, and the
  Button's 40% while there is nothing to send. The stop is the one state that
  keeps a surface at rest: a ghosted disc with a crisp 9px square in place of the
  shipped blob. See
  [The composer button](#the-composer-button).
- **The effort picker as a flat slider.** The model menu's reasoning-effort
  pane ships as a vertical column of radio rows. It becomes one horizontal,
  black-and-white slider: the labels sit under evenly spaced stops, a square
  thumb rides a two-tone rail, and the track fills to the selected level. A
  pointer drag follows the hand, snaps to the nearest stop and hands that row
  back to the shell; Left and Right walk the same stops. The slide is the
  animation, and it stands down under reduced motion. See
  [The effort slider](#the-effort-slider).
- **The composer's right edge, while a turn runs.** With `flowEnabled` on — the
  default — a running turn turns the card's own right-hand margin to graphite: the
  shell's neutral laid down from the card's outline, giving up into the field, with
  a white sheen sweeping down it and a white wire burning on the outline itself.
  The whole margin is the button that stops the turn, and the disc stands down
  while the edge is up. An idle composer has no edge and keeps the disc above as its
  send button. A press on the edge is a press on the shell's own disc, so it stops
  — or queues a draft typed during the run — exactly when the shell would. See
  [The run edge](#the-run-edge).
- **A drawn caret.** The composer's caret ships in that same accent, and this
  bundle's own box on the Plugins page ships the browser's. Both are replaced by
  one overlay — a bar, a block or an underscore, in the text's own ink, at a
  thickness and on a blink the knobs set — and the field's own caret is taken
  down only while the overlay is up. See [The caret](#the-caret).
- **A two-stop collapse.** The shell's collapse is one boolean, and on macOS a
  collapsed column is zero wide — there is no rail to fall back to. This adds
  one: the first click narrows the column to the brand mark's own box and one
  folder glyph per Workspace, running folders lifted to the top, the open one
  accented and running work lit from within in the shell's own ink, with that
  folder's Sessions one hover to the right — each row's second line is the last
  assistant answer, read in one batch for the rows in view; the second hides it
  the way the shell's own collapse does. The button itself is taken off the column and
  stands in the window's chrome, in the box the shell's own sidebar control
  occupies once the column is gone, so a click never moves it. See
  [The mini rail](#the-mini-rail).
- **A todo list that cannot quietly go stale.** When a turn is about to close
  while the Session's todo projection still holds `pending` or `in_progress`
  items, this bundle steers once: the model has to mark finished items completed
  or say why the rest remain open. It never marks anything itself, and a model
  that ignores the nudge still gets to close the turn — one reminder, not a
  loop. See [The todo guard](#the-todo-guard).
- **The view switcher on the side.** The conversation head keeps the view tabs in
  a row of its own grid, which is what makes it 76px tall and its hairline stand
  that far down the column. The strip leaves that row for a rail hanging from the
  head's leading corner, stood on its end at the column's edge, and the head drops
  back to the one row the shell draws for a Session with a single view. See
  [The session head](#the-session-head).
- **Vim keys over the whole UI.** A modal layer — NORMAL takes the keys, INSERT
  gives them back — that walks the rendered document rather than a model of the
  app, so it keeps working when the shell changes. On a message it goes one level
  down, onto the characters: `h` `l` `j` `k` `w` `b` `e` move, `v` and `V` select
  by character or line, and `y` is an operator (`yy`, `yip`). It ships off, so the shell
  keeps its own keys until `vimEnabled` is turned on. Its status line is a
  list-slot occupant of the shell's own composer dock, so the mode reads beside
  the turn stats in the shell's type rather than in a pill over the page. See
  [The vim layer](#the-vim-layer).
- **A composer that says it is not typing.** NORMAL owns the keys, and the card
  kept the shape INSERT left it in — the height, the placeholder, the controls,
  the caret — so a reader typed into a card that looked open and watched the
  cursor move over a message instead. Outside INSERT it folds to a one-line
  shelf: one line of the draft, the controls row stood down, `NORMAL` at its
  leading edge, and nothing printed where an empty draft would be; the focus
  light, which means typing, stands down with it. The fold is one attribute on
  the layer's own overlay, so the shell's card is never written. See
  [The composer outside INSERT](#the-composer-outside-insert).
- **A completion of the draft.** One second after the typing stops, the model is
  asked to continue the composer's draft, and the continuation is drawn after the
  caret in the shell's own caption grey with a `Tab` chip at its end. Tab takes
  it, through the shell's own asynchronous insertion; Escape, the next keystroke,
  or a caret moved anywhere else puts it away. It is the first feature here that
  talks to a model, so it also has the first of the host routes this bundle
  registers. See
  [The completion](#the-completion).
- **Three things to say next.** A turn ends and the composer is empty, and that is
  the moment the reader is deciding what to ask for: one ask to the model comes
  back as three different kinds of move, drawn on a tab standing on the composer
  card's top edge — above the very character a draft would begin at. Tab unfolds
  them; `↑`/`↓`, `1`–`3`, `↵` or a click picks one, and a pick goes into the draft
  and nowhere else, because the send is the reader's. It is asked when the turn
  *ends*, and once when a Session is opened over a turn that already ended — a
  reload, a fork, a Session picked from the sidebar — with the log's last word
  deciding whether there is anything to suggest. See
  [The next prompts](#the-next-prompts).
- **A note under a command waiting for approval.** The approval card shows a
  command and two buttons, and `git clean -fdx` looks the same size as `ls` in
  a code face. The card's detail cell keeps the command and adds one sentence
  under it — what it will do and what it changes, the irreversible part first —
  from the model the composition already selects. The buttons are never
  touched. See [The approval note](#the-approval-note).
- **A side conversation.** `/side` cuts the conversation on screen into a fork of
  itself, opens the fork in a pane of the right column beside it, and asks a
  question there — under guardrails that make the inherited history reference
  material rather than a task, and keep the side to inspection. `/side what
  changed?` carries the question on the same line. The pane holds the child's own
  conversation with a real composer, and closing its tab archives the fork. See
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
- **A command deck over the whole shell.** `⌘⇧K` on macOS, `Ctrl+Shift+K` elsewhere,
  opens one keyboard surface over the page: the Session rows already in the
  sidebar and the navigation controls already drawn are ranked by a fuzzy query,
  `@` narrows the search to Sessions, `>` narrows it to actions, and Enter presses
  the row or control the reader chose. The deck is built on first open, takes its
  words from the shell's locale, returns focus where it found it, and adds a
  `/deck` row to the shell's own slash menu. It makes no model call and asks the
  host for nothing. See [The command deck](#the-command-deck).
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
  Factory Droid, the Grok CLI, Cline, the DeepSeek CLI and Cindy — and writes any
  one of them, or a ticked batch of them, into a Session
  of this harness: the imported turns become the context the next reply is
  written against, so the conversation continues here rather than being merely
  readable. The transcript trees and the databases are read by the host half, the
  Session is written through the persistence seam the agent loop itself uses, and
  the panel reports what landed and opens it. See [The import](#the-import).

Everything except the bot, the pet, the rail, the notices, the vim layer, the
completion, the approval note, the side conversation, the command line, the
command deck, the core board, the import panel and the order patch is pure CSS
and applies to whatever mounts later. The bot shadows one cell, by the priority
rule the slot system already has. The rail writes one grid track and one
attribute on the document element. The completion occupies the composer card's
floating overlay and asks the host for one line of text. The side conversation
claims a row in the command menu, a source on the same trigger, a seat in the
composer dock, and — in the right column — a resource protocol, a page type and
the two seats the pane is built from, and it is the second feature to ask the
host for anything. The
command line occupies the same floating overlay the completion does, writes one
attribute on the composer card, and is the third feature with a host half: the
one route here that runs something. The import panel is the fourth and the only
one that is not the browser half's to finish — it asks the host what this machine
has, and the host answers by writing a Session, which is why the panel is a page
of its own rather than an effect on the shell. The approval note takes the
approval card's detail cell and asks the host for one sentence, the completion's
call about a different text; the core board takes a seat in the session head and
reads what the engine posted, the one route here whose answer another row of this
package wrote. The pet asks the host for its own media and nothing else: the node
half lists `lib/pet/` as a manifest and streams one clip per file, so adding an
action is dropping a clip into that directory, not teaching either half a name.
The notices and the command deck ask nothing of the host at all: the notices
follow the shell's own Session status and speak through the platform's
notifications, while the deck reads the page the shell has already rendered and
presses the nodes it found there. The order
patch asks the host for nothing either; it is the one feature that changes a
shipped client bundle, because the menu it extends has no slot to register into
and no service that owns the list's order. See [The order](#the-order).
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
row keeps either way is the state the shell publishes — the ongoing dot, which
this bundle paints its orb over. The light was only ever how it moved.

![The same sidebar with the switch on and off: the running row's halo, the group's glyph, and what stays](docs/glow-switch.png)

Read left to right: with the switch on, the running row wears the halo and the
group's glyph is caught mid-breath — held at the trough of it, which is where the
two panes differ most; with it off, the halo is gone — not dimmed, not painted at
zero, absent — and the group's glyph takes the accent and holds it. What stays
either way is the state: the orb the running row is marked by, drawn whether the
light is on or not, and the accent on a folded group's row, which is the one thing
left on screen that can say a Session under it is working. The rail's running folder
keeps its breath on a clock of its own, because that light is state too; see
[The mini rail](#the-mini-rail). The
switch is a preference about light, not about what the app reports.

## The group above it

![The group row's icon at three points in the same breath, then its accent where no breath can run, then an idle group, in the light and dark themes](docs/group-run.png)

A Workspace group is a fold: its own row, and the Session rows under it. Fold it
and every one of those rows leaves the document — the glow, the orb and the
activity dot are unmounted with it — so the running light a folded group had is
gone, and the row that was folded is the only thing left on screen that could
say anything about it. So that row says it, on its leading glyph, in one of two
shapes: the breath, where a breath can run, and the accent, held, where none can.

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

The light is the running row's own, one level up, minus the colour: the same
4.6s breath, over the glyph's opacity and nothing else. The glyph keeps whatever
ink the shell gives it and only its opacity moves, so a lit group is the same
folder in the same colour, breathing. That is a mechanical point rather than a
stylistic one: the shell draws both glyphs through the primitives package, whose
paths are stroked and filled with `currentColor`, so a colour declared where the
breath runs — the activity accent this fragment used to force, or a token that
looked harmless — takes the theme out of the shell's hands.

Which leaves the viewers that breath never reaches, and they arrive by two routes:
the switch can be turned off, and a platform can be told to keep the motion down.
Neither of them is left without the state, because the light was never the state
— so where no breath can run, the glyph takes the accent and holds it. That is
the ink the shell reserves for work in progress — its business state, and the
accent the running row's own light is mixed from — and it is the shape a reader
who cannot see movement can still read. One shape at a time and never both: the
sheet is built from the switch rather than filtered by it at runtime, so the
accent's rule is either at the top level, where the breath it replaces is not, or
behind the query the platform answers — and where the breath does run, the sheet
names no colour at all. What went with the colour is the halo that used to
breathe behind the glyph: it was mixed from the accent, so it could not outlive
it, and a state that was a colour and a movement at once was being said twice.

Only the glyph is dressed, never the row: the mark is scoped to the row in the
rules, and the CSS is only ever applied to a row the pass has marked.

Two details worth keeping: the `_folder` and `_chevron` local names are declared
by other packages too (a conversation's folder chip, every disclosure chevron in
the shell), so both are named only inside the marked row — the pair is one
selector, held by the script that writes the mark and read by both shapes rather
than spelled out twice; and the chevron is dressed beside the folder because
hover swaps one for the other, so the state should not leave with the glyph it
was drawn on.

## The order

The view options menu answers three questions: how sessions are grouped, in
what order they stand, and which archived rows to show. Its Order by group
ships two answers — Manual and Last updated — and the second is the default.
Neither is what a sidebar read during a run needs: a Session that is working
sits at the top only while it keeps writing, and a Session that has just
stopped can sink under an idle one whose title was touched a second later. So
the menu gains a third answer, and the list opens on it:

- **Running now** — a turn of its own, a running subagent, or a Session parked
  on an approval or a question — leads, newest first among themselves.
- **Just finished** — the run ended and its answer is still unread
  (`completionUnread`, the state the completed mark is drawn from) — comes
  next, newest first.
- **Everything else** — newest first, which is the old order.

Pinned rows still lead their group, the selected New Session row still stands
first, and the archived filter still decides which rows exist; the mode changes
which unpinned Session comes first, not what a row means. The mode does not move
a group's Sessions either: Order by has always been about the rows inside one —
the group list only orders the groups themselves, by the newest Session in each,
as the next paragraph says. Search results keep their own ranking.

**The spaces move too.** Ordering the rows inside a group is half an answer when
the group holding the newest work sits two screens down: the group is what the
reader has to find first. So the groups answer the same question one level up —
a Workspace's activity is the newest `updatedAt` among the Sessions in it, and
the groups stand newest-first. The ungrouped bucket takes part like any other
group, and a Workspace with nothing in it sinks to the bottom. Ties keep the
registry order the shell gives them, which is what keeps two Workspaces quiet for
the same minute from trading places on every pass. It is never written down: a
group that goes quiet falls back to the place the reader dragged it to. Two
states hold the shipped order on purpose — the nested workspace tree, where a
child cannot leave its parent, and an in-flight Workspace drag, whose drop
anchors are the registry's sibling order. A list whose order already matches is
handed back as the same array, so a still list does not re-render group by group.

**As the default.** The store's `init` now returns `orderBy: 'running'`, and
the persisted key moves from `dsh.workspace.view.v5` to `v6`. The new key's
init reads the v5 snapshot once: group expansion, the archived filter and a
manual arrangement survive, a `manual` order stays manual, and the old default
(`updated`) becomes the new one. A reader who had chosen Manual keeps it; a
reader who had chosen Last updated gets the running order, which is the point
of moving a default.

**Why a patch.** The menu, the store that remembers the choice, and the sort
that reads it are one built client bundle
(`@deepseek-ai/dsh-client-ui-workspace`) with no slot between them. There is no
fourth-option slot to register into and no service that owns the list's order,
so `lib/workspace-order.js` edits the bundle the Host is about to serve: it
inserts the sort, the group ordering, the menu item, the two labels and the store's
default, then replaces the registry record's bytes and revision and republishes
the composed client graph. The page that opens next receives the patched bundle
in its boot manifest; a page already open receives the graph frame HMR already
knows how to reload. Nothing is written to the archive or to a file by the patch; the view
store persists its own v6 snapshot in the browser, as it always persisted v5.

**When it refuses.** Every edit is an anchor with an expected count, checked
before a byte is replaced. Two anchor sets are held, because the app ships a
minified bundle and the patch predates that: the readable one (indentation,
quoted strings) and the minified one (no indentation, template literals, one-line
literals). A bundle answers to the set whose every anchor is present exactly as
often as expected; when neither does, the refusal names the closest shape and the
first anchor that missed. A build that moved the menu, renamed the sort or
restructured the store does not get a half-edited list: the patch throws on the
first anchor that is missing or doubled, the install logs one line, and the
shipped menu is served untouched. `order.test.mjs` runs the patch against the
bundle installed on this machine, parses the result, drives the three sorts
over a mixed list, orders the groups by their newest Session, checks the v5
migration, checks that each sort call site stands inside the component that
declares the status board (a patch that applies and would throw on its first
render), and checks the install against the registry's shape, so a shell
update that breaks the patch is a failing check rather than a surprise in the
sidebar.

## The notices

Everything this bundle draws about running work — the row's light, the group's
glyph, the rail's folder — is drawn on the page, and a page is only read while it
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
- **Boxes are re-measured on scroll, on resize, on a 1s tick and on the frame after
  the rows change**, and each canvas is sized to the loader's box at
  `devicePixelRatio`. Never per frame — except while a row is gliding to the place
  a reorder gave it, which is the one motion the slow paths cannot land on. A
  Session that just did something is ordered by recency, so its row *moves*, and
  the shell answers a reorder by animating the row from the box it held before the
  commit over 200ms (`AnimatedRows`). A box an animation is moving is read where
  the animation has it, so a painter that measured once and then waited for its own
  second would sit where the row used to be for the whole of the glide. The column
  the rows are rendered in is watched instead — a mutation in it is what a reorder
  is first — and the row's own animation, not the halo's `::before` breath, is what
  the frames after it follow, so the canvas travels with the row and the per-frame
  reads end when the glide does.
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

![The rail at its own width, one folder per Workspace, and the panel a folder opens beside it — the folder's Sessions in the expanded list's rows, each with the last assistant answer underneath, the open one filled and the running one carrying the shell's spinner.](docs/mini-rail.png)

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
  are watched, and so is the class of the sidebar root that marks the shell's
  handoff from its wide content to the rail; the write is idempotent, so its own
  mutation never comes back as work.
- **The stage machine.** `toggleSidebar` on the layout service is the one door
  into the collapse — the sidebar's own control, the window-chrome control macOS
  draws once the column is gone, and the keyboard shortcut all call it — so the
  rail patches that one method. From the rail a click takes the second stop
  without asking the shell for anything (the column was already closed); from
  hidden it is the shell's own expand, and the stage returns to the rail for the
  next collapse. The patch is dropped, and the method restored, when the row
  unmounts. The move between the two stops carries the rail's own 150ms curve.
  That is the shell's wide-content settle, not its slower track token: the shell
  keeps the expanded sidebar mounted and fading until that settle, then swaps in
  the narrow root. The stage attribute and the rail's run of styling and
  directory work therefore wait for the root's `_collapsed` class, so the wide
  content is never restyled under the reader; only the track starts moving at
  the click. The stamp that carries the curve also covers the expand, when the
  document no longer has a stage, and a reduced-motion reader gets the track on
  its number with no slide.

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
reach. So the rail draws its own, under those two controls and over the box the
shell leaves empty for it (`_listArea`): one folder per Workspace the shell groups
by, running folders first and the registry's own order inside each half,
carrying the shell's closed-folder glyph and
nothing else. A Workspace with no visible Session is left out — the folder list is
the visible list, not a registry dump — and the ungrouped bucket is built after
the real Workspaces and takes the same partition, so a stray running Session can
lift it too. The folder holding
the open Session wears the accent, the folder whose panel stands wears the open
glyph, and a folder with work running inside it is *lit*: the shell's own ink —
`label-primary` — laid under the glyph at a low alpha and brightest along the
top edge, with the glyph breathing a little with it. It is state rather than
decoration, so it has a 2.4s clock of its own instead of the glow switch's: off,
the switch leaves that one breath running, because a folder with work in it is the
one thing the rail must still say. Under reduced motion the light holds at its
midpoint and the glyph at full ink.

![The rail at its own width, with one folder per Workspace, and the panel a folder opens one hover to the right: the folder's name, its Sessions in rows carrying the expanded list's title and compact time over the last assistant line, the open one filled, and the running one carrying the shell's spinner.](docs/mini-rail.png)

The Sessions are one hover to the right. A folder opens a panel beside the
column — below the folder when the window has room, above it with its bottom edge
to the folder when it does not — on the shell's menu surface: layer-1, the menu
radius, the prominent elevation, and the shell's own wide-content fade. Its width
is 288px and its height at most 480px, and its rows scroll inside it, so a folder
of forty Sessions is a panel the height of the window rather than one that starts
above it. A click pins it, so a pointer can leave the folder and travel into it;
hovering another folder turns it to that folder, a press outside puts it away,
Escape closes it and hands focus back to the folder, and Up and Down walk its
rows. The first open waits 80ms for the pointer to settle — enough that crossing
the column does not flash a panel over every folder, short enough that a stop
feels like the same gesture. Once the panel stands, another folder needs no wait:
the content fades over 110ms while the box eases its move over 120ms. Closing
keeps a 180ms grace, the time the pointer needs to cross the gap into the panel.

A row is the expanded row on top and a reading line underneath: 48px tall, the
12px radius, the 8px gutter and the 16px leading cell. The first line keeps the
shell's own 14px title on its 20px line and 10px time on its 16px line; the
second is the last thing the assistant actually said, one line at 11/16 in the
tertiary ink. The leading cell carries the shell's own running spinner where the
Session is running — the 14px arc and track in the tertiary ink — because the
panel is the expanded list and the same glyph should say the same thing in both.
The time is the shell's compact bucket, now, 5min, 3h, 2d, 4mo, 1y, in the
reader's language. The row the shell has open is filled, taken from the selection
store rather than guessed at; a row opens its Session through
`uiWorkspace.openSession`, the very call the shell's own rows make. A blank
Session is named the shell's own "New Session" and carries no time and says it
has no reply yet, and a Session whose title never arrived is "Untitled".

The second line is not the hover card's model-written summary: it is the real
last `assistant/message` text, read from the Session log. Reading one log per
row would make a folder of ninety Sessions pay ninety reads, so the panel asks
for the rows it can see plus one screen of margin in a single
`POST /purifier/last` batch. The key is the Session id and its summary
`updatedAt`: the same stamp is the same answer and comes from the cache, a moved
stamp re-reads only that row, and a deleted log answers `missing` rather than an
empty string. The route caps a batch at 24, reads four at a time, and gives each
Session a two-second deadline; one broken or missing log is that row's state, not
a failed panel. A missing log draws `Log unavailable`, a failed read
`Could not read the log`, and a Session with no assistant text yet `No reply
yet`, in the reader's language. The second line costs density — about nine rows
fit the 480px panel instead of fourteen — which is the price of seeing what was
said without opening each Session.

Which rows those are is the shell's own rule rather than a second one: a
subagent's own Session is not a row (its parent's header carries it), a blank
Session is a row only while it is the one in view, and an archived Session is one
the reader has put away — so the folder list and its panel draw exactly the rows
the shell would, and the archive set comes from the same Workspace registry the
shell's own list reads it from.

The directory is not a second scroller either: it is placed over the region's own
list area with a `translate` — the region's children are React's, and appending
to them would fight reconciliation — and it is measured and re-placed when the
rail re-measures (a knob move, a resize) and when the engine reports that the box
it stands over changed shape: a `ResizeObserver`, bound to that box and to the
column it is animated out of.

That box gives the column its top and its height, and nothing across. It is laid
out for the wide sidebar's rows, and the inset it keeps on its left is the
inset the region gives up when the column collapses — the list area inside it
does not, so a folder column placed flush with that edge stands those eight
pixels to the right of the glyphs above it. Across, the folders are centred on
the rail's own rows: the brand cell's box, or the first control under it, read
on every pass. That is the axis the reader reads — a shell that moves its
controls, or a knob that widens the column's pad, takes the folders with them.

The watcher still matters for the other direction. The stage arrives when the
shell swaps its roots, which can be a frame before the track has finished
settling, so the directory's first placement can read a box that sits a row
higher or lower than the one it lands on. A move does not resize anything, so
the observer stays quiet for it: the rail therefore places the directory once
more when the move's own length has passed, and the folders stand on the box
they are actually over instead of the one they were first measured against —
the difference a reader sees as "it is only right after I send a message". A box of a new shape
also moves the folders under a scroll position chosen for the old one — a
shorter window, a wider rail and taller folders — so the folder holding the open
Session is brought back into view with it. The directory subscribes to what it
reads, and watches the box, only while the rail is the state on screen; expanded
or hidden, the rail holds no subscription and no watcher at all.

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
rows, and the directory is a column of folder glyphs where every pixel belongs
to the folder. A drag
writes the width it is at, and snaps to one of the two stops at either end: below
the knob's floor the column hides, past 64px it becomes the sidebar, and a
sidebar pulled in below 240px collapses into the rail. Letting go between 32 and
64 hands that width to the knob, which is what a dragged rail is asking for, and
every track a drag writes carries the same easing stamp — so the stop it lands on
arrives on the rail's 150ms curve.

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
a collapse that holds the stage until the narrow root arrives, the two clicks, a
knob move, a row that mounts late, both mark
policies and the knob that moves between them, both drags and the stop each one
snaps to, the light each press pulls out and the edge it is aimed at, the press a
folder keeps for itself, the folder list and the panel one hover opens, the row
that opens a Session, the card a rested pointer raises and what it says,
unmount, the tab order the head is taken out of and handed back, and the toggle
it hands back — and reads the stylesheet's own rules back,
including that every one of them is scoped to the stage and the mark attributes,
that the folder holding the open Session is drawn in the shell's state colour,
that a running folder is lit in the shell's own ink, that the light is lit by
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

The view switcher is not chrome the head needs. The shell renders it in a second
row of the conversation header — the box that carries it is `grid-column: 1 / -1`
under the title row — so the head is an even 76px and its hairline stands that far
down the column, all for a switch between two readings of the same Session. The
`viewRail` knob can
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

Nothing moves in the DOM. The strip stays where the shell put it, so React still
owns the click, the arrow keys a tablist answers, `aria-selected` and the focus
ring the shell draws; what changes is paint, which is why this is one sheet and
no script.

- **The row is a floor the shell sets, not content.** `min-height: 76px`, plus the
  10px `padding-bottom` the tabless branch adds, is what holds the head open, and
  a strip left in the DOM does not re-trigger that branch — it is still a
  descendant. Both are pinned by one rule, scoped by `:has()` the way the shell's
  own two branches are, so a Session with a single view and the hero are left
  exactly as the shell draws them.
- **The shell's row goes back with the strip.** Since 0.2.1-rc.3 the strip is not
  the head's own child: the row under the title is a box of its own, and the strip
  shares it with the shell's *More conversation views* menu, which rides in that
  row's flow. The row is the strip's wrapper, so it keeps none of the space it
  took — no lead-in, no height — and the menu, chrome of a row the rail no longer
  draws, goes with it; the width the row keeps is what the shell measures to fold
  views, so which tab stands where does not move. `position: static` on that row is
  also what hands the rail the head's padding box rather than the row's. On a shell
  before rc.3 there is no such row, and the two rules match nothing. The menu is
  still one stop away: `viewRail` at `0` draws the shipped head, and the menu with
  it.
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
transcript's axis and to the width handle, the entry menu put back with the head
it rides in, the head a single view gets, and the band a full-bleed view reserves
on the rail's own side.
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

## The blank Session

![The blank Session with the headline gone: the workspace row and the composer, with the light waiting under the card.](docs/blank-session-after.png)

The shell opens a new Session on a hero: the whale, "Into the Unknown" and a
Preview badge, standing over the workspace row and the composer card. On the
front page the headline is the one thing that is not a control. It names a page
the reader is already on, it takes the optical centre the composer should have,
and it leaves the two choices between a title's centre and the card's.

The sheet removes the hero root whole — the stack's direct child that contains a
headline — rather than hiding the text inside it. The root carries a
`height: 100%` of its own and the stack carries a 6px gap; a root left in the
column would keep the title's space and the gap above the row. With it gone the
scroller's centring is the card's: the row and the card settle around the card's
middle, 6px apart, at the width the shell already gave the hero. Nothing in the
DOM moves, and the side panes keep the title they need to name themselves.

What the front page gets instead of the title is motion:

- **The arrival.** The row rises 14px and fades in over 560ms on
  `cubic-bezier(0.16, 1, 0.3, 1)`; the card grows from six tenths of a percent
  inside its own box and never moves or fades. The card is kept still on purpose:
  the caret this bundle draws is a fixed overlay measured from the field, so a
  card that slid would carry its text away from the caret and leave the caret to
  catch up on its 400ms tick. A scale about the card's own centre moves the glyphs
  by a few pixels at the far edge and by a fraction of one where a new
  Session's caret stands, below what an overlay measured to whole pixels can
  show. The curve settles without an overshoot, because a composer that bounces
  is a composer that looks unsure it is allowed to stay.
- **The light.** An 880px ellipse of the accent at 22%, blurred 30px, is laid
  behind the composer stack and isolated under its children. It arrives after the
  card has — the card's entrance is a fade, and a light already standing under a
  a moving card edge would be a light under a moving box — so it waits out the
  card's 560ms, fades up over 700ms, then breathes by scale alone on a
  nine-second cycle. A reduced-motion reader gets it held at that opacity, with
  no breath.
- **The choices.** The workspace chip and the agent-preset chip ease their fill
  and ink over 160ms, close by 3% when pressed, and turn their chevron over
  240ms on the `aria-expanded` the shell already publishes. The folder glyph is
  the first child and stays upright; the chevron is the last and turns.

A reader whose system asks for less motion gets the same layout and the same
states without the entrance, the fade or the breath: the title is gone, the
cards are where they belong, and the light is simply there. `home.browser.mjs`
builds the hero from the shell's own numbers and reads the page before and after
the sheet — the title's box, the stack's centre, the 6px gap, both animation
objects with their delay and curve, the light's two animations, the chevron's
turn, and the same page under reduced motion. `node home.browser.mjs --docs`
re-shoots the two blank-Session figures.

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

## The focus light

![The card with the field blurred and focused, in both themes](docs/composer-focus.png)

The card is the width of the column and it is the one box a reader types into.
Nothing on the box answers a focus. The caret stands in the draft, the shell's
focus rings belong to the controls around it, and the field itself has no ring —
the shell takes that off the editable, on the reasonable belief that the caret is
enough for a text box. So the card is
marked, in light rather than in a second outline: a ring around the roundest
surface in the column would sit beside the card's own edge, while a light on that
edge is the card changing what it is made of.

The top edge is the one the card has free. The run edge owns the right-hand
margin, and is drawn only while a turn is out; the next-prompts tab stands on the
top edge above the first character of the draft, and may cover that hairline
where the two meet, because the hairline is the card's own. The light is not cut
by it: the card's line stops at the tab's feet, and the tab's own three free
sides carry the same 1px light up one side, across the top and down the other, so
the line climbs the tab and comes down on the far side. The command console hangs
above the edge with a step of clear ground. None of them is a line *along* the
edge, so the light takes that line — the card's top 1px, set 22px in at each end,
which is the corner step plus the 2px the light needs to stand clear of both
arcs, with both ends fading to nothing over the first sixth of the width so the
line has nowhere to stop. It is drawn on `::before`, and has to be: `::after` is
where the no-workspace state draws its dashed outline, and a light there would be
two things on one pseudo.

It is the accent — the ink the shell gives focus everywhere else. The line takes
it at 72%, so it reads as light on an edge rather than as a border the card grew
in a colour. The halo it throws, 18px above and 16px below, is the same colour at
40% and 24%: the half above is what the reader sees against
the transcript, and the half below is what makes it light rather than a lid,
because it spills onto the card's own ground under the draft at an alpha the ink
above it is not asked to compete with.

The gate is the field's own focus, not `:focus-within`. The controls this card
holds — the add button, the pickers, the action in the corner — keep their own
rings, and a light that came on for any of them would be the card claiming a
focus it does not have.

Focus is only half of the question, though, because this card can hold it without
the keys. The shell focuses the composer when a session opens, and NORMAL leaves
a clicked field focused — `i` is how the mode is meant to be reached — so a light
gated on the field alone lit the edge over a shelf that would not take a
character, the strongest thing on the card saying "type here" while the layer
said NORMAL in the dock. The state therefore asks the layer's own typing
attribute as well: outside INSERT the light stands down with the fold, and what
marks the card instead is the mode word on the shelf. See [The composer outside
INSERT](#the-composer-outside-insert). Nothing about the light's drawing changes;
the state it answers is the one that types.

It arrives from the middle. The rule draws the line at `scaleX(0)` and the state
opens it to its full width over 200ms while it fades in over the same count, so
the light is switched on where the eye already is — the caret's end of the field
— and spreads from there rather than landing across the card at once. The halo is
scaled with the line, which is what makes it read as light gaining more of itself
rather than as a bar sliding out from under something: no edge travels, and
nothing about the card's geometry moves, because the move is a transform and an
opacity. On the way out it closes on the same curve. A reader whose system asks
for less motion is handed the same light without the move — the state still says
what it says, it just arrives whole. There is no knob: this is a state the card
is in, not a decoration a reader may want less of.

`verify.mjs` reads the two rules back off the sheet — the light on the card's
`::before`, the state on the same pseudo gated by `:has([data-composer-input]:focus)`,
the accent with its fallback, the insets and the two shadows — and checks that
nothing was hung on the outline's pseudo; the typing gate itself is one of the
fold's rules, so the vim section reads it there. The state is a pair of `:has`
matches and a pseudo-element's opacity, which no stylesheet's text can answer, so
`verify.browser.mjs` focuses the field in a real engine and reads the opacity at
0 with the shelf focused in NORMAL, 1 after `i`, 0 again while a button in the
same card holds the focus, and 0 once the field is left — with the line's own
`matrix(0, 0, 0, 1, 0, 0)` to `matrix(1, 0, 0, 1, 0, 0)` read on the same
states. The reduce query is the platform's to answer rather than the sheet's to
claim, so the drive emulates the preference and reads the transition back as
`0s`.

## The composer button

![The send and stop buttons before and after, in both themes](docs/composer-button.png)

**It is dressed as the control beside it.** The shell's voice input seats a
microphone in the same trailing group, one step to the left, and that microphone
is the shell's own ghost Button: a 28px box, an 18px glyph from the shell's icon
set at its regular one-unit stroke, the label's primary ink, a surface only under
the pointer and 40% when it cannot be pressed. The send takes every one of those
numbers. Its mark is the shell's own outline send arrow, so the pair is one hand
rather than two; the surface the pointer raises is the Button's hover and pressed
fill, at the Button's compact 8px corners; and an empty composer stands the same
mark down to 40% in place, the way the shell's Button disables the microphone.
Nothing resizes anything.

It was first drawn as a printed mark rather than a button: a 15px mask with an
8px arrow rising off a short line, the label's ink thinned to 68%, the caption
grey when empty, and ink rather than a surface under the pointer. On its own in
the corner that read as quiet. Beside the microphone it read as a glyph from
another set — half the size, a shade lighter, a different answer to the same
pointer — and the line under the arrow made it an upload rather than a send.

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

The arrow the shell ships on this button is a filled path: a stem and a chevron
welded into one shape, at the weight of a solid glyph, drawn for a white arrow on
a blue disc. On a button drawn in the card's own ink that fill reads heavier than
the microphone's stroke beside it, so it is hidden and replaced — not with a mark
of this bundle's, but with the shell's own `IconSendOutline` artwork, the arrow
its icon set already draws for a send on the queue's rows: a one-unit chevron and
stem on the same 16-unit grid as the microphone, printed at the microphone's
18px. It is masked in `currentColor`, so the state rules above are the only thing
that colours it and the theme still owns the ink. The run edge's arrow and the
command line's prompt are drawn in the same hand at the same 18px, so the corner
does not change size when the composer changes what it is holding.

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
ground off the boxes the engine computes, which is what caught the first 2px. It
also seats the microphone beside the send as the shell's Button renders it and
holds the pair to one dress: the same glyph size, the same ink, the same line,
the same surface under a real pointer, and the same opacity when disabled.

## The effort slider

![The model effort pane drawn as a flat horizontal slider](docs/effort-slider.png)

The model picker opens on two cells — Model and Effort — and drills into a list
of radio rows. The effort cells are one value on a scale: `Low`, `Medium`,
`High`, `Extra High`. A vertical list says which one is checked, but not that
they are one continuous variable, and a control that moves should look like it
moves. The pane becomes a **horizontal slider**, and it is strictly
**black-and-white flat**: a solid surface, one hairline rule, and no accent,
soft gradient, blur or elevation borrowed from anywhere but the shell's own ink.

The menu surface becomes the flat ground. The effort pane adds a small `EFFORT`
caption and a quiet left/right cue, then lays the shell's rows on their side as
equal-width stops. Each stop keeps its label underneath and draws a one-pixel
tick into the rail. The rail itself is a single two-pixel line: ink from the
left edge to the thumb, a muted hairline after it. The thumb is a small square
with a surface-coloured ring, so it reads as the one thing standing on the
line. The selected label alone takes the full ink and weight; the rest stay
muted. Nothing else is drawn — no fill behind the row, no second mark beside
the thumb, and no shadow around the menu.

The rows are still the shell's own `button[role="menuitemradio"]` elements with
their own labels, states and click handlers. The CSS finds the pane from those
roles, not from a CSS Module hash, and `src/51-effort-slider.js` adds only the
gesture: it projects the checked row's centre onto the thumb's `left`, turns a
pointer x through the group's own padding into a live fraction, and on release
snaps to the nearest row, suppresses the pointerup click and clicks that row
once. A drag that begins on one label therefore lands on the row under the
hand, and a click on the rail itself is a click on the nearest stop. The pane's
`ArrowLeft` and `ArrowRight` walk the stops; `Home` and `End` reach its ends.
A mutation watcher marks the menu when React portals it in, follows
`aria-checked`, and drops the listeners when the menu closes.

The animation is the movement itself. The thumb takes 180ms to settle between
stops after a click or key, while a pointer drag writes its position directly
and removes that lag; the pane arrives with the same small 180ms fade. All of
it stands behind `prefers-reduced-motion: no-preference`; under reduce the
flat rail, labels and thumb remain, and every transition is zero. The colours
come from the shell's label and surface tokens, so the light reading is black
on white and the dark reading is white on black without a second sheet.

`effort-slider.browser.mjs` mounts the shipped client against the shell
fixture, finds the portaled pane, checks the horizontal layout and the square
thumb, records the thumb's position, performs a real pointer drag to another
stop, checks that the shell's selected row and the thumb both moved, walks one
more stop with the keyboard, and finally emulates reduced motion to check the
transition is gone.

## The run edge

![The composer idle and running, in both themes](docs/run-edge.png)

The shell draws the composer's action as a single disc in the trailing corner — the
arrow while there is something to send, the square while a turn is out — and it
reports a running turn a second time, in a line of blue text after the last
message: `深度求索中，用时 2 分 57 秒 ···`, with the whale's tail and a shimmer
over it. The transcript is where the answer is being written; the card is where
the reader is, with the draft under the caret, and the interrupt belongs on the
card rather than a screen away from it.

The run edge is that control while a turn is out: **the composer card's own
right-hand margin**, run the full height of the card and pressed to stop the turn.
It is drawn **only while a turn is out**. An idle composer has nothing running to
report and nothing to stop, so it keeps the shell's own send disc in the corner
the composer sheet seats it in; the edge comes in with the run and goes with it.

**In the light reading it paints nothing.** The margin used to be laid in graphite
with a white sheen travelling down it, and on a white card that ribbon read as a
slab standing where the action belongs — a surface the reader had not asked for,
on the one control whose shape is a mark. So the light reading is flat: the strip
is a full-height hit area, and the whole of what it draws is the corner mark
itself — the square while a turn is out, the arrow while a draft typed during the
run would be queued — standing in the shell disc's own 28px box, in the label's
ink, with the ghost step for the pointer.

**Neither reading paints.** The ribbon was the dark reading's — on a dark card a
graphite margin is a face rather than a slab — and it came back for a while. What
it carried was a white sheen, and that was the part being looked at: a light with
nothing under it is a white line drawn on the card, and a light with a slab under
it is a slab. So the strip paints nothing in either reading, and the corner mark
is the whole of what a running turn draws. Gone with the ribbon: the sheen, its
travel, and the contrast audit that justified the dark graphite step — a control
that paints no boundary has no boundary to hold to a ratio.

Either way it stays a strip rather than a pill because that margin is the one part
of the card that is already dead space — the field, the controls row and the dock
all stop short of it — so the control takes no room the composer was using. The
whole strip is the button: there is nothing inside it to aim at.

**What the card shows.** Read in the picture above, top to bottom:

| State | What the card shows | What a press does |
|---|---|---|
| Idle, nothing typed | no edge; the shell's send disc in the label's ink at 40% | nothing — there is nothing to send |
| Idle, a draft typed | no edge; the shell's send disc in the label's ink | the disc sends the draft |
| A turn out, nothing typed | no surface at all; the outlined square in the label's ink, in the disc's corner | the edge stops the turn |
| A turn out, a draft typed | no surface at all; the arrow, in the same corner | the edge queues the draft behind the turn |

**What it presses.** The shell's own disc. The disc is the shell's whole decision
about what the composer's action is right now, and it publishes all of it in the
tree: `disabled` while it can do nothing (an empty draft, an upload still going),
the shipped square glyph while a press stops the turn, the arrow while it sends,
and the label that names it in the reader's language. The edge reads that — a
mutation watch on the card, one read of two buttons per change — and draws what it
reads; a press re-reads the disc and clicks it. So the two running rows above are
not this bundle's rules: they are the shell's, made where the shell makes them, and a
draft typed while a turn runs turns the press into a queue for exactly the reason
the shell's own disc turns into one.

That is also why the edge does not call a `stop` of its own. The slot it sits in
does not publish one — the shell hands `stop` to the composer bar it renders, and
a slot nested inside that bar does not inherit it — so an edge that pressed
`props.stop` pressed nothing in the app, whatever a fixture handed it. There is one
fallback, for a turn whose disc can do nothing because the shell drew no live stop
for it: the edge then asks the Session's own scope for its Conversation and calls
`cancel()`, which is what the shell's own stop is made of.

**Where it lives.** The seat claims `conversation.input.overlay`, the shell's own
slot for entries that float inside the composer card — the same slot the
completion ghost uses — so the strip is a child of the card it belongs to. It
spans that card rather than the anchor it is rendered in, and that takes one move:
the anchor ships as `position: absolute; inset: 0 0 auto; height: 0`, the box for
entries that float *over* the field, so an absolutely positioned child of it has
no height to span and the strip would be as tall as its own padding. The sheet
names that anchor through `:has(.dsh-purifier-flow)` and gives it `display:
contents`: an element that generates no box is neither a containing block for its
positioned children nor a flex item of the card's column, so the strip's `inset: 0
0 0 auto` measures against the card while the card's own layout is left exactly as
it was drawn.

The anchor is named by the sheet rather than marked by the script because the
strip is not its child. The shell renders every entry of the slot inside a wrapper
of its own — `<div data-slot style="display: contents">` — so the strip's parent
is that wrapper; an earlier build marked "the parent", stood down a box that was
never there, and in the app the strip was 24px tall at the card's top while every
fixture without the wrapper measured it at the card's full height. The browser
fixture now renders the wrapper the way the shell does.

The anchor's other tenants land where they did. The slash menu and the popup select
hang from `bottom: calc(100% + 4px); left: 0; right: 0`, which is the card's top
edge whether that 100% is the zero-height anchor's or the card's own. The
completion ghost measures against its own offset parent, which has the same
top-left corner under either rule. The command line's layer used to be `inset: 0`
of the anchor, which would have filled the whole card once the anchor stood down
and dropped the console onto it; it now draws its own zero-height line at the
card's top, which is the same line in either box.

`position: static` would also hand the strip the card, and is the obvious move. It
is wrong because the card is a **flex column with a 12px gap**: a static anchor
becomes one more item of it, so the composer grows a gap taller and the field drops
12px the moment the strip is drawn. Nothing in a stylesheet shows that, and no unit
test can see it — `verify.browser.mjs` holds the card's height and the field's own
top to what they were before the strip was drawn, which is what found it.

**What it says.** One glyph, and **no clock**. An earlier build wrote the run's
duration down the strip — `2分57秒` as a column of five upright glyphs — and it was
taken off: on the one control whose job is to be found and pressed, a column of
digits ticking every second is text to stop and read, and the light already says
the only thing about the run the edge has to say, that it is still going. How long
it has been going is the shell's own line after the last message, which stays
where the shell writes it — see **What it keeps** below. The label the edge carries
for assistive technology is the shell's own word for the press, whole, with no
duration appended.

The glyph says what the press does: the square in the label's ink — the shell's own
stop glyph's shape, drawn rather than shipped, at 14px and a 3.5px radius — or the
arrow, the same stroked mark the composer sheet prints on the shell's disc, at 18px
across the 34px edge. Both are the ink the shell's own disc draws them in rather
than the accent: the accent on this edge is the light, and a mark made of the light
would be the one thing on the margin with nothing to say.

**The hand.** The pointer turns the light up. The graphite steps — every stop of
its gradient raised — and the white in it steps too: the sheen from 10/30 to 18/46,
the wire's shoulder from 22% to 34%. Nothing about where the light is changes, only
how bright it is when it passes, and the strip never moves or changes shape under
the hand about to press it.

**The press.** A press is answered before the turn is. The wire goes fully lit down
the whole edge — a solid 3px line of white with its own bloom — and decays back into
the travelling band over a quarter of a second, while the mark gives to 90% of
itself. The clock is 240ms rather than 300 for a measured reason: an `:active`
animation starts on the frame the engine lands the style, fifty milliseconds after
the press in the browser this sheet is checked in, so a 300ms fade still stood at a
quarter when the reader's 300ms were up. The fade is linear, too — an ease-out spent
its light in the first hundred milliseconds. It is drawn on a layer of its own (`::after` on the sheen, whose both
pseudos are free), so the band underneath is never interrupted: the wire is lit in
two places for a moment, and then the band is all that is left. The point is the
hand-off — pressing this edge stops a turn, which takes a round trip, and for that
round trip the border between "pressed" and "stopped" needs an answer on the card.
It is a fade rather than a movement, so a reader who asked for reduced motion keeps
it: it is the press's answer, not an ornament.

**The light.** The margin turns to graphite: the shell's own neutral
(`--dsw-static-neutral-bluish-700`) laid down from the card's outline — nearly solid
on the pixel the card is drawn on — and given up across the 34px until the field's
ground takes over at 16%. The card does not grow a grey margin while a turn is out;
its edge changes material.

It is graphite rather than the accent, and that is the fourth decision in this
sheet. The accent on a composer is the *action*: the send arrow, the focus light on
the card's top edge, the ring on anything the reader can press. An edge in the same
blue competes with the box the reader is writing into, and on a card that already
holds one blue control it read as a second, louder one. A neutral edge is a
material; what moves over it is the light, and the light is the state.

What moves is white: a sheen that travels down the margin, and the wire on the
outline burning white where the sheen passes. Two layers, one clock (`flowDrift`),
one set of numbers — the two are one light seen twice, the line on the outline and
what it throws across the margin — and they run only while a turn is out. White is
not a theme colour and is not borrowed from one; it is what a light is in either
reading, and it is the only colour the sheet names outright.

The shape of it is the third design, and the earlier ones are in the file's own
history because each taught the next. A neutral margin with a 2px hairline on the
outline was too quiet: the run's state was legible only in the transcript, which
is exactly where the reader is not. A wash of colour across the whole margin
without a wire was a rail with a square in it. What is here is both lessons at
once — the margin is changed (so the state is on the card) and the light has a
source (the wire) and a direction (the gradient), so it reads as light rather than
as a panel.

The band's length is its own rather than a share of the card's height. It was a
percentage at first, and a tall composer — a draft of four lines — turned it into a
streak a third of a screen long. It is now 160px, taking 65% only on a card too
short to hold that many, so the light is the same size on every card and the edge
it travels is however tall the card happens to be. Its keyframes are its own
rather than the running glow's: that sweep travels a gradient *across* a row, and
this one needs the other axis. A viewer who asked for reduced motion keeps the
light, held still in the middle of the edge — it is what says the turn is out, not
an ornament on it, so it is not taken away with the animation.

**The line it is held to.** The margin is a non-text boundary, so it answers to
WCAG 2.1 SC 1.4.11 — 3:1 against what it is drawn on — and it was measured on both
readings of the card rather than judged by eye:

| | margin at the outline | mark on the margin | wire on the margin |
|---|---|---|---|
| light, on `#ffffff` | `#6a6f74` — 5.06:1 ✓ | `#0f1115` — 9.56:1 ✓ | 4.58:1 ✓ |
| dark, on `#2c2c2e` | `#7c8086` — 3.50:1 ✓ | `#f9fafb` — 7.15:1 ✓ | 3.65:1 ✓ |

The dark column is the reason the sheet steps its graphite: `#61666b` composited on
that card is `#5e6367`, **2.28:1** — under the line. The step to `-600` fixes the
boundary and is the *only* one that does not cost something else: `-500` reaches
4.69:1 but drags the white wire down to 2.76:1, and the wire is the part a reader
finds the control by. Both readings keep the mark well clear (7.15:1 and 9.56:1 at
its centre), and the two inner stops are deliberately under 3:1 — the margin has to
fade into the field, and a fade is not a boundary.

**What it takes away.** The shell's own disc, and only the disc — and only while
the strip is there to replace it.

The disc is hidden by ink — `visibility: hidden` and `pointer-events: none` —
rather than by `display: none`, and that is not tidiness: the edge presses it, so
it has to stay in the tree with its handler, its label and its disabled state, and
collapsing it would also take the 28px box the composer sheet seats in the card's
corner with it, so the two sheets would disagree about a button that is not drawn.

*While the strip is there* is the other half, and it is `:has()` that makes it one.
An idle composer — and a card with no Session behind it, or any card with the
switch off — has no edge on it, and hiding the disc for as long as this sheet was
loaded would leave that card with no way to send. Both rules are gated on
`:has(.dsh-purifier-flow)`, so a card without an edge keeps the shell's own disc in
the corner the shell seats it in.

**What it keeps.** The line of blue text after the transcript —
`深度求索中，用时 2 分 57 秒`, with the whale's tail and the shimmer — exactly as
the shell draws it.

An earlier build hid this line with the disc, on the argument that the strip's
light already says the turn is out. The light does say that, and it says nothing
else: the line is the one place the shell writes how long the turn has been going,
and hiding it left a reader waiting on a long turn with no way to tell a minute
from ten. So the two say different things now, and both are wanted: the strip says
*still going*, at the hand that can stop it; the line says *for how long*, in the
transcript where the answer is being written. The strip still carries no clock of
its own — a duration set down a 34px edge is a column of digits to stop and read —
and the line keeps the shell's.

**The switch.** `flowEnabled` draws the strip; `0` leaves the shell's own disc with
nothing of the strip on the card. The running line after the transcript is the
shell's either way.

**What the card gives it.** 34px of trailing padding while the strip is drawn, so
the field, the row and the dock stop short of it instead of running under it. The
controls row's own 40px clearance — reserved by the composer sheet for the disc
the strip has stood down — comes back to the card's edge, so the row's right end
stands against the strip instead of short of it.

**How it is checked.** `verify.mjs` reads the sheet: the strip's place and
material, the states' rules, the wire on the card's own outline, the sheen, the
band's capped length, the pointer's and the press's own rules, the arrow's mask,
the gates, and that no rule in the sheet names the running line — the clock is the shell's, and the sheet leaves it alone.
`verify.browser.mjs` renders the card and presses the edge in each state against a
disc that counts its own clicks — idle, empty and with a draft (no edge; the disc
itself visible and in reach), a turn out (the disc's stop), a turn out with a draft
(the disc's queue), a turn whose disc cannot stop it (the Session's `cancel()`),
and the switch off with a turn out (no edge, the disc back) — resolves the light's
paint in the engine (the wire's width, the two layers' shared clock, the band's
length and the sheen's colour), and renders the shell's own running line while the
strip is up, to hold it to the page with its duration still painted. `npm run
contrast` is the table above in executable form: it reads the tokens out of the
installed shell, recomputes every ratio on the two readings of the card, and exits
non-zero when one of these claims stops being true.

## The caret

The composer's caret ships in the accent — the blue the composer card is now
otherwise free of — and the three inputs this bundle owns ship whatever the
browser gives a text field: its own box on the Plugins page, where the sliders
are typed into; the search box the settings page draws over that form — see
[The form](#the-form); and the wordmark's editor in the sidebar. All four give
way to one drawn caret: a bar, a block or an underscore, in the text's own ink
rather than the accent, at a thickness and on a blink the knobs set.

It is placed from the live selection rather than from a model of the field, so a
click, a drag, a key, a paste and an autoscroll all move it the way they move the
caret. The composer and the inputs report differently, and that is most of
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

## The next prompts

A turn ends and the composer is empty. That is the moment the reader is deciding
what to ask for next, and the deciding costs more than the typing — which is what
the completion above is for once there is something to continue. So when a turn
that was out in this Session stops being out, the host is asked for three things
the reader could send, and the answer is drawn as a tab standing on the composer
card's top edge, directly above the first character of the draft it would become.
Tab opens it; a pick puts one in the draft and nothing else.

**What is drawn.** A tab, and the panel it unfolds. The tab is a tab in the plain
sense: it takes the card's own fill and the card's own hairline on the three sides
that are not the card, and it is hung one pixel over the card's top edge so its
fill covers the hairline there and the two surfaces read as one silhouette. The
tab also carries the card's focus light up its own edge: the card's line stops at
its feet, and its top, left and right are lit at the same 1px, so the line climbs
the tab and comes down the other side instead of being cut by it. It starts where
the text column starts — the seat measures the editable's own left edge and
padding and writes it as `--dsh-purifier-next-inset`, with the composer sheet's
14px as the fallback — so the tab is above the character a draft would begin at
whatever the shell's padding becomes. The panel is the shell's menu
dress, the surface, the blur and the elevation the composer already hangs its own
slash menu in, because what it is is a list of choices. Each row leads with the
kind of move it makes, as a caption chip, then the model's own two to four words
for it in the shell's title weight, over the message itself in secondary ink at two
lines and never more, with the digit that takes it at the trailing edge where the
shell's own menus put a shortcut. A foot carries the three keys and
the one control that asks for three others. Both are children of a zero-height box
pinned to the card's top-left corner, so `top: 0` is the same line whether the
shell's zero-height overlay anchor is the containing block or the card itself is.

**What is asked of the host.** One route, `POST /purifier/next`, behind the same
trust fence as the completion's, answered by one `ctx.llm.stream` call on the
model the composition already selects. What it is given is not the hover card's
transcript: a summary is written from what was *said*, while what to do next is
decided at least as much by what was *done*, so the digest keeps the last sixteen
**turns** — cut at the user's own message rather than at a line count, because one
turn of real work is a dozen tool calls and a sixteen-line window was sometimes
nothing but the tail of one turn, with the ask already outside it. Every message
is carried, and each tool call as the one argument that names it. A call that came
back an error is marked where it stands with the first line of what came back
(`(failed: ENOENT: no such file…)`), which is where the most useful next message
usually comes from; the result's identity is read from the message it answers
with, which is where the log actually writes it. The character ceiling can still
trim turns off the far end, and the last ask is the one line it may not trim: a
digest of commands with no task attached is the thing this is here to avoid. The
reply is asked for as JSON and parsed as JSON, and a fenced or numbered list is
read line by line behind that rather than refused; a sentence of prose is not a
list and is answered as empty, because a model that says "you should run the
tests" is giving advice, and taken as a prompt it would put its words in the
reader's mouth. Three at most, no two the same, each cut between words. Everything
the host cannot do — no model, no default route, the switch off — is a `200` with
an empty list and a reason.

**What makes it a choice.** The three are not three takes on one sentence: each
one carries a `kind` — `carry`, `check` or `open` — and the prompt asks for one of
each rather than for three of anything, so an answer that collapses into
paraphrases can be seen to have done so rather than read that way. The parse
prefers one of each over the order they arrived in: a reply of two checks and one
carry is answered carry, check, and the second check only if nothing else claimed
the third slot. A model that says `continue`, `verify` or `follow-up` is answering
the same question in its own vocabulary and is read through those names; a reply
that names no kind at all — a bare numbered list — is still answered, and its rows
carry none rather than a guessed one. The row draws the kind as the chip ahead of
the title, and `data-kind` keeps the host's own word on the row for anything that
needs to read it.

**What Tab does.** It opens the three over an empty draft, and it never sends
anything: a pick goes through the same `captureInsertion()` / `insertText()` pair
the completion takes with, so the message lands in the field the reader types in,
one undo step, with the caret after it and the send still theirs. Inside the
panel, `↑`/`↓` and Tab walk the rows, `↵` takes the picked one, `1`–`3` take one
directly, `esc` puts the panel away and `换一批`/`More` asks the host for three
others — naming what was already offered so the answer is different. `A tab the
vim layer has already answered in NORMAL mode keeps the key: a key another
listener has consumed is not this one's to answer, which is also what keeps it out
of the completion's way when a ghost is on the line.

**When it stays quiet.** It is asked for when a turn ends, and once when a Session
is first seen with its turn already over — a reload, a fork, a Session opened from
the sidebar — so the tab is there for the turn that ended before the page got here.
The open ask is quiet: it draws no thinking tab, and only becomes a tab when it has
something to show. It is decided by the log — the host answers nothing when the last
word is the user's — and because that log is already written it is never retried. A
turn's ending can instead race the write, and that one is asked about once more when
the host says `unfinished` — the assistant message is written after the running flag
drops, so that retry exists and there is no third. Anything drawn is drawn only
over an empty draft, in the composer's `plain` phase, with no turn out; a draft
typed while it is open puts the panel away with it. A turn that starts makes the
answer stale and it is dropped, along with the ask still out for it.

`verify.mjs` drives the wiring against the stub page: the settle, the request
and its body, the retry, the drawn three and their kinds, Tab's write through the
shell's action face, Escape, and the gates. `next.test.mjs` drives the host half
without a host at all, against a scripted `llm`: the route and its fence, the
digest a real log composes, the kinds through the parse, the refusals, the call's
shape, and every polish rule. What neither can check is where the tab and its
panel land on a card the engine laid out — that is `verify.browser.mjs`'s
fixture, which measures the tab against the card's own edge and the panel against
the field.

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

## The yolo switch

`ask_user_question` is the one tool whose whole purpose is to stop and wait for a
person. A run left to itself — overnight, in a script, with nobody at the screen
— stops there for as long as the wait allows and then comes back with a timeout
and nothing else. With `yoloEnabled` on, the agent answers its own question and
keeps going.

**Where it is flipped.** Two controls, one knob. The configuration form on the
Plugins page has it, like every other knob — but that is three clicks deep, and
this is the one switch whose whole subject is *a question about to be asked*, so
the moment it is wanted is the moment the reader is standing in the composer. So
it also stands in the composer dock, the shell's own row under the input, beside
the turn stats and the vim status line: a small capsule reading `YOLO Off` /
`YOLO On` (免打扰 开／关) that flips on a click. Both controls go through the same
`applyKnob`, so they are one value seen twice and cannot drift, and the write
either one queues is the same debounced write into the profile patch. The capsule
is deliberately quiet — it reads as a caption until the pointer is on it, and only
its "on" state carries an accent, because off is the default and does not need
announcing. `src/50-yolo.js` is the toggle, `src/55-sheet/152-yolo.css` its
sheet.

**Where the seam is.** The tool never answers anything itself: both its `legacy`
and `timed` modes call `ctx.userQuestions.ask(...)`, and that service resolves
the answer through the Cordis waterfall `user-questions/request`. The shipped
answerer is the browser UI package, which registers on the same waterfall with
`ctx.remote.$on`. A host-side participant can answer *first* and never call
`next()`, and the waterfall is decided by exactly that: the first listener that
does not continue the chain settles the request. So the switch is a listener on
that seam, and answering there means the question card is never drawn and the
tool call resolves at once — which is what "do not ask the user" means. No
package is patched, and the browser UI simply never sees the request.

**What it answers.** The option the tool recommended, else the first it offered,
which is the offer's own default. The recommendation is read from the label,
because that is where the tool's own schema puts it: its `options` description
tells the model to "put it first and append \"(Recommended)\" to that label", and
the same marker is recognised in Chinese. A multi-select question takes that one
label rather than all of them — the switch is "do not ask", not "take
everything". A question the call gave no options for is answered as skipped, the
service's own encoding for "this one was passed over", rather than guessed at.

**What it deliberately does not do.** It never sends `custom`. That field is the
reader's own words about their own intent, and composing a sentence there would
put a decision in the user's mouth that no option of the call ever offered. The
batch names each question of the call exactly once, in the order asked, which is
the shape the service validates before it accepts one.

**When it stays out of the way.** The switch is read per request rather than
captured at mount, so turning it off stops the answering on the very next
question. Every other outcome hands the request on untouched — the switch off, a
request that is not shaped like one this can answer, or building the batch
throwing — because a mistake here would leave the agent waiting on *nobody*
rather than on the reader. `ask()` also checks that the caller is the live root
agent before the waterfall runs, so this does not widen who may ask: a delegated
child still fails with `DELEGATED_CALLER` instead of being silently answered.

What was chosen is written to the host's log, one line per auto-answered batch,
because the reader never saw the question — the log is the only place the
decision is recorded.

`verify.mjs` drives the real `apply` against a stub context with a real `next`
behind it: the recommended option and an unmarked one, a question with no
options, a multi-select, a batch of three, the switch off, an unconfigured row,
and the four malformed requests that must be handed on rather than answered. The
knob itself is held to the other four declarations by the same table checks as
every other switch. `verify.browser.mjs` mounts the real bundle in Chromium and
reads the capsule back out of the dock: that it registers as a switch, that it
starts off, that a click turns it on and writes the state on the capsule, that a
second click is its own way back, and that the two states are told apart by an
accent rather than by a second surface.

## The todo guard

`todo_write` is DSH's own tool, and the list belongs to the model. The panel is a
projection of the last `todo/write` snapshot, not a state machine that infers
what happened: a turn can close with one item `in_progress` and five `pending`
because the model never wrote the completed list, and the panel will faithfully
show that. Nothing in the base composition checks it — the To-dos panel is a
read model, and DSH has no built-in turn-end reconciliation.

**The seam.** `agent/turn-stopping` is the last moment before a turn that owes
no response closes. It is a serial hook: a listener that calls
`agent.steer(...)` puts a message back in the next-step inbox, and the loop runs
another step instead of closing. This bundle listens there. It reads the
`todos` projection for the agent whose turn is stopping; if any item is not
`completed`, it steers a reminder naming up to six of them and the two ways out
— finish and mark, or say why the rest stay open. The reminder explicitly says
not to mark an item completed unless it is actually done.

**Why one shot.** A second steer on the same turn would be a guard the model
cannot answer, which is a loop rather than a guard. So the turn is remembered in
a `WeakMap` keyed by the agent: one nudge, then the next `turn-stopping` lets the
turn close even if the list is still open. The guard never writes the list
itself. Marking items completed on the model's behalf would turn a status
display into a claim the work may not support; the honest outcome, when the
model insists on leaving work open, is a turn that closes with the reminder in
its history and the panel still showing the truth.

**What it does not do.** It does not add a knob, a route, or a client surface;
it is a host listener over services the composition already has. A profile
without `sessionProjections` has no To-dos panel and mounts without the guard. A
projection that throws is treated as no list rather than as a reason to hold the
turn open. A turn that is aborted is not steered into another step.

`lib/index.js` carries `todoStopping`, `todoGuardText` and the one-turn memory;
`todo.test.mjs` drives the real `apply` against a stub projection and a stub
agent — the open list, the completed list, no list, an empty list, an aborted
turn, a projection that throws, a missing registry, a long list's six-item
summary, a steer that throws, the one-nudge-per-turn limit, and the disposer
that takes the listener back out.

## The side conversation

`/side` is Codex's own idea, taken whole: a question worth asking without
becoming part of the thread it is asked about. The conversation on screen is cut
into a fork of itself, the fork is opened in a pane of the right column **beside**
the conversation it came from, the question is asked there, and closing that pane
puts the fork away. Nothing about the main thread changes — not its history, not
its draft, not the turn it may be running — and the main thread stays on screen
while the side is read and typed into.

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

**The row it leaves in the sidebar.** A fork sits in the same list as the thread
it was cut from — same workspace, same level, nothing saying the two are
related — so the row is marked and the sheet draws the relation: the row is
taken in from the list's leading edge by 14px, and a quarter-elbow in the
shell's hairline ink runs out of the column above and turns into it. The mark is
an attribute (`data-purifier-side`, carrying the parent's id) rather than an
inserted node, because the row is React's and re-renders on every list update;
the sheet draws everything from the attribute, so a reorder carries the line
along. Only the host half knows the pairs — a Session header records no parent —
so the drawing follows `GET /purifier/side`, asked once on boot and again after
every declaration: the marks live exactly as long as the declarations do.

**The fork is the shell's.** `ctx.sessions.fork({ sessionId, increaseTitle: true })`
cuts at the last completed turn — the call the session list's own fork makes,
title bump included — so a side conversation is an ordinary Session: same
workspace, same preset, same model, same tools. It is a real row in the session
list from the moment it exists, which is the difference this implementation owns,
and the reason it puts the child away on the way out. The bump is what keeps the
directory readable: two rows cut from one conversation would otherwise read as
the same Session twice. The right column does not take the bump — its tab says
`Side from <parent>` — because there the parent's name is the useful part.

**The pane is the shell's too.** The right column's page types are a registry any
bundle may contribute to (`ctx.sidebarRightTabs.register`), and its resource
model turns an address into a live value: `ctx.resources.register` claims one
protocol, and a `dsh-resource://purifierside/session/<child>?parent=<parent>`
address resolves to the child Session's retained reference — the same borrow the
column's shipped chat tab takes — held for exactly as long as a reader holds the
address and let go when the last one does. The child is named in the address
rather than in the tab's navigation parameters because the address is the part a
layout persists: a reload restores the tab, the address resolves again, and the
pane draws the conversation it was drawing. The open asks for a pane of its own
(`preferNewPane`), so the side lands *beside* whatever the column already held,
and the shell's own controls — split, float, fullscreen — apply to it exactly as
they do to the doors the shell ships.

**The conversation in the pane is the shell's, and its composer is real.** The
tab body binds the address's reference with the framework's `SessionProvider` and
renders a seat it declares under itself; that seat is where the framework hands
the *child's* standard props, and it renders the shell's own Component Factory —
`conversation.content`, in the `embedded` occurrence the shipped subagent chat
tab renders — with Chat fixed in place of the View tabs, and the phase read off
the child the way that shipped occurrence reads it. So the transcript, the tool
cards, the approvals and the composer are the shell's own components reading the
child Session rather than a drawing of this bundle's: the composer is the
ordinary one, and typing in it sends to the side thread. None of that depends on
the side being the Session on screen, which is the whole point of the pane.

**What the child is told is the host's.** The browser half declares the child on
`POST /purifier/side`, behind the same trust fence as the completion route, and
the host half keeps the declaration: while it stands, a `purifier:side` section
is rendered into that Session's system prompt and no other's. The section names
the boundary — everything before the first message after the fork is inherited
history, reference material and not a task — allows non-mutating inspection, and
refuses mutation and escalation unless the user asks for them here. A
declaration that does not arrive puts the child away again, because a fork
without guardrails is worse than no fork.

**Leaving is closing the tab.** The pane's chip carries the shell's own close
control, and the column tells this bundle when it is used: a close handler
registered for the pane's kind retracts the declaration and archives the side
Session with `stopActivity`. The keyboard is deliberately not bound — Escape
belongs to the shell and to the vim layer, and a side conversation is a tab a
reader can see rather than a mode to come back from. The column is likewise the
authority on what is open, not this half's memory, because the layout outlives a
page: `/side` while one stands reveals that tab where it is — expanding the
column if it was collapsed — and says so on the line rather than cutting a second
fork.

**The line.** A seat in the composer dock — the row under the composer that
carries the turn stats and the vim layer's status line — and it has one kind of
sentence left to say: a refusal or a failure, in that row's own type. A blank
Session renders no dock at all, so the same line parks in the frame's bottom-right
corner from this bundle's own element, which is also where a `/side` refused for
want of a completed turn is read.

**What it deliberately does not do.** Codex hides the inherited transcript in a
side thread; here the transcript is the child's own log and is shown, and the
guardrail section is what says the history is reference. Codex disables most
slash commands inside a side conversation; here only `/side` is refused. Codex's
side thread is ephemeral, while a DSH Session is durable: the side is archived
rather than deleted, which is the closest thing this shell has to throwing it
away. And the side is the right column rather than a split of the conversation
itself: the shell has one conversation area, keyed to the Session on screen and
with no second occupant, so the column is the surface it offers for a second
conversation — which is why the shipped subagent chat lives there too.

`verify.mjs` drives the browser half against the stub page: the row and its
availability, the argument source and its claim, the protocol and the reference
its address resolves to (and the release when the last reader goes), the page type
with its title and its vetoes, the two seats the pane is built from, the fork and
its declaration, the pane that is opened and the tab that is revealed, the
question that reaches the side Session, the close handler and the archive behind
it, the switch, the line a refusal is read on, and every refusal. `side.test.mjs`
drives the host half without a host: both routes, the fence, each refusal, the
section and its text, the bound on standing declarations, and the knob. How the
line sits in the shell's own dock is `verify.browser.mjs`'s, in a row built from
the shell's own numbers with the turn stats and the context ring as its items:
the line on the stats' own line and the row's line box tall, the row still 24px
and not overflowing, no fill, border or shadow, one line that never wraps, and
the shell's items still inside the row beside it — read with the vim layer's
status line up in the seat next to it, and with a refusal standing in the line,
because a refusal is the only sentence that seat carries now.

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
the cursor under it, in the same 18px inside its 28px box the send mark takes —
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

## The command deck

![The command deck over a shell at work: Sessions and actions in one searchable surface](docs/command-deck.png)

A reader who has been in the shell for an hour knows two things: the Session they
want is somewhere in the sidebar, and there is a control somewhere on the page
that does the thing they need. Reaching either should not mean scanning the
page with a pointer. The command deck is the shortcut for that moment — one
surface that opens in the same frame wherever the reader is, keeps both kinds of
target in one list, and disappears again without leaving a tab stop behind.

**The invocation.** `⌘⇧K` on macOS and `Ctrl+Shift+K` everywhere else. The
unshifted `⌘K`/`Ctrl+K` belongs to the shell's own Session search
(`session.search`), and a profile bundle must not shadow a shipped shortcut, so
the deck takes the shifted variant. It is a
modal overlay rather than a route or a panel: it locks the page behind it,
captures the keys the vim layer would otherwise take, traps Tab on its field, and
Escape returns focus to the control that opened it. A second invocation while it
is open brings the field back to the keyboard rather than close the surface a
reader is using. The `/deck` row in the shell's own slash menu opens the same
thing for a reader who has not learnt the shortcut yet.

**What it reads.** It does not keep a second Session list. On every open it reads
the rows the sidebar has actually drawn — `[data-row-key^="session:"]` — and
every navigation control the page has mounted under an `aria-label`. A Session
result presses that row; an action result presses that button. The page remains
the only model of the page. A control whose label asks for sending, stopping,
deleting, approving or the like is deliberately left out, because a palette
should not turn a stray Enter into a destructive action.

**Ranking and scopes.** A query is matched against titles first, then the row's
description and state: exact names win, then prefixes, then substrings, then the
characters of a title in order. `@` (or `#`) narrows the deck to Sessions; `>`
narrows it to actions; no mark searches both. Matched text is highlighted inside
the title, the current Session is marked, and the count says when the visible
room is smaller than the matches. The empty state explains both scopes rather
than going blank.

**It wears the shell, not a skin.** The deck is a dialog, and it is drawn with
the tokens the shell's own dialogs and menus are drawn with: the card takes
`--dsw-alias-bg-layer-2` and `--dsw-elevation-prominent` with no real border (the
hairline is the first shadow layer), the blocking mask takes
`--dsw-alias-bg-mask-1` and `--dsw-mask-blur`, the rows are
`--dsw-radius-md` menu cells whose selected fill is exactly the
`--dsw-alias-interactive-bg-hover` a pointer gives a menu item, and the shortcut
hints are plain caption text rather than chips. The only accent is the fill
behind the matched span. There is no second palette to keep in step: the light
and dark readings are the shell's, and the drive pins the dark one by changing
`data-ds-dark-theme` and reading the card back.

**Motion with an off switch.** Opening is the dialog's own fade — no travel, no
looping light, no decorative layer. `prefers-reduced-motion: reduce` removes even
that fade, while leaving the same surface and the same focus contract.

**No knob, no request.** The deck adds no setting and asks the host for no route:
its only persistent thing is the shortcut listener, and its overlay is not even
a node until the first open. That is also why it can be always available rather
than switched: a page where nobody presses the shortcut is a page no different
from one without this feature. The host-side locale service is read only to
translate the deck's own words; Session titles and control labels stay exactly
as the shell wrote them.

![The same card in the shell's dark reading](docs/command-deck-dark.png)

`deck.browser.mjs` drives the shipped client in Chromium against a fixture shell,
not against a model of the list: it leaves plain `Meta+K` to the shell's search,
opens with a real `Meta+Shift+K`, types into the
field, moves with the arrow keys, presses a Session row and a page control,
checks the ARIA combobox/listbox state and the dialog's surface, mask, selection
fill and inks against the fixture's own tokens, reads the focus return and body
lock, switches the locale and the theme while the overlay is open, and writes
both screenshots above again with `--docs`.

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

**Twelve readers, one shape.** `lib/import/readers.js` holds one reader per agent,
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
- **pi** (`~/.pi/agent/sessions/<slug>/<stamp>_<uuid>.jsonl`) draws its own base
  prompt into the same log as the conversation, as a `system` message, and
  appends a `compaction` record that summarises everything before it; both are
  that agent's context rather than a turn. It records one assistant *step* per
  record and most of them carry no words at all — a step that only called tools —
  so the answer to a turn is the text of the records between two user records,
  joined; `thinking` blocks are its reasoning, `toolCall` blocks are its tools,
  and a record with `errorMessage` is a turn that never answered. The session's
  own header carries the real directory, so the slug is never resolved.
- **Cindy** (in the app's user-data directory — `CindyGlobal`, `Cindy` or
  `CindyDev`, by region — as `cindy-*.db`) is an app rather than a CLI, and keeps
  its conversations in SQLite: a `sessions` row per task and a `messages` row per
  thing that happened in it. The words are the `user` and `assistant` rows;
  `thinking`, `tool_use` and `tool_result` are its reasoning and its tools, and
  `ask_user` is a question card whose answer comes back as the matching tool
  result, so all of them go with the rest. A message with `rewind_at` was taken
  back, one at or before the session's `cleared_at` belongs to the conversation
  the user cleared away, and a user turn carrying `agent_meta.autoResume` or the
  `[UI_ACTION_TRIGGER]` prefix is the app resuming itself. The same task can
  stand in more than one database after an account changed, and the copy with
  the later clock is the one read. A user turn's content is a JSON object with
  the words in `text`, a bare JSON string or an array of strings in older builds,
  and the composer's quote markers are lines in the text; all of them are read.
- **Purifier** (`~/.purifier/sessions/<uuid>.json`) — this bundle's own sibling —
  is a log of *queries* rather than of messages: each query is one thing the
  reader asked, with the report the agent wrote back and every tool call it made
  in between, and only the first and second of those are a conversation. When a
  session runs out of context the app rewrites the file and prepends a query whose
  `input` is exactly `[compacted context]` and whose report is the summary of
  everything the rewrite dropped; the pair is the app talking about itself, and
  goes together. The session's id, directory, title and model are siblings of the
  queries rather than part of any one of them.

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
place. The log is then handed to `ctx.sessionProjectionCache`, because the
shell's own list names a cold Session from that cache and never from its log.
Folding every log to draw a sidebar is the cost the cache exists to avoid, and a
cache row is normally written when a live Session is created or goes cold — a
log written here was never live, so without this step an imported conversation
would stand in the list as `Untitled` until it was opened once, and search could
not find it by name. The import folds the complete log through the cache's own
cold-read entry point and waits, briefly, for the checkpoint the list will read
before it answers. The one thing the browser half does afterwards is re-read the
shell's own session list, because a Session this bundle wrote is not one the
shell watched being created.

The route is `POST /purifier/import`, behind the same Host/Origin and cookie
fence as the rest of this bundle's routes, and it answers two actions: `list`,
which carries counts and titles and never a conversation, and `import`, which
carries one id. The panel is drawn at the foot of the configuration form — the
sources it found, each with how much of it there is, the newest twenty-five
sessions of the chosen one with their project and age, a target menu offering the
profile's own projects beside the session's own directory, one button per row,
one tick per row, and one above them for all of them. A finished import says what
landed and offers to open it, through the shell's own navigation.

**The wait.** A scan walks every other agent's transcript tree, so it is the one
thing the panel does that is not over by the next frame. It says so in three
places at once: the scan control becomes a turning ring and the word
`Scanning…` — short enough to survive the panel's narrowest width, where the old
long sentence had been clipped to its first letter — the foot's status line
carries that sentence in full (`Reading the sessions the other agents kept on
this machine — this can take a moment…`), and a first scan leaves three bone rows
in the list's own shape rather than an empty list, so the panel opens at close to
the height it will keep. A rescan keeps the rows the reader is already looking at
and dims them: they are still the rows the buttons under them act on, and
blanking them would be the one thing a wait must not do. The ring is the shell's
own spinner at 12px — the same track-and-arc the rail draws beside a running
session — and it holds still, as an arc with a gap, for a reader who asked for
less motion.

**A batch.** Ticking rows offers `Import N selected` in the foot, and a batch is
the same route asked once per ticked row, in the list's order, one request at a
time — a batch is not a second surface the host has to trust. A refusal does not
stop it: the rest are still worth bringing over, and the note at the end says how
many landed and why the first that did not, did not. The shell's session list is
re-read once, at the end, and the ticks are cleared; changing agents or scanning
again clears them too, because a tick is a choice about the rows on screen.

**One tick for the list.** A batch of twenty-five is not twenty-five clicks. A
box above the rows takes every row the list is showing — the newest twenty-five
of the chosen agent, which is exactly what the foot would import — and, once it
holds them all, turns into `Clear all` and says so in words, because a pressed
control should name what pressing it again does. It stands outside the list's
scroller, so the reader who has scrolled to the last row is still deciding about
all of them, and it carries the count it speaks for (`Select all (2)`), so a
twenty-five-row list cannot be misread as a promise about the four hundred
sessions behind it. Half a batch is not all of it: over a partial selection the
box stands unticked, and pressing it finishes the batch rather than clearing it.

`import.test.mjs` reads the fixture homes and holds every reader to what that
corpus taught — the merged reply, the dropped tool result, the injected part, the
deduplicated session, the injected title that falls back to the first question —
and checks the log builder and the seam without a host. `verify.mjs` drives the
route against a stub composition: the fence first, every refusal, a listing that
carries no conversation, and an import that writes a current-format header and
files it under the right project. `verify.browser.mjs` renders the panel inside
the real form in a real Chromium and drives it: the sources it offers, the rows
it draws, the request it posts, the shell's session list re-read, the open
button handing the id to the shell's navigation, a batch with a refusal in
it, and the master tick taking the whole list, giving it back, and finishing
half a batch. `import.probe.mjs` is the end-to-end one, and the only one that can answer
the question that matters — it creates one session per fixture agent through the
real persistence backend in a scratch profile and resumes every one of them,
checking on the way that the shell's list can name each Session from its
projection cache before anyone opens it.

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

## The pet

`petEnabled` ships at `0`: the overlay is mounted and the manifest is read, but
she stays out of the page until the form's switch or `/pet` stands her up.

![The character at her own 190px, standing in the page's bottom-right corner](docs/pet-preview.png)

`src/33-pet.js` mounts one overlay — a `div` carrying two `<video>` elements and
the single ellipse that answers a pointer — and `src/55-sheet/033-pet.css`
dresses it. It stands outside the reconciler like the rest of this bundle's
paint: the elements are created once, live for the life of the window, and
change only when a knob moves or a clip ends.

**The clips belong to the host, and the page names none of them.** The node half
lists `lib/pet/` and groups each file by the first word of its name — `idle-…`
for the loop, `action-…` for what she does on her own, `click-…` for what a
press does — then serves the grouped lists at `/purifier/pet/manifest.json`,
each entry carrying the URL the browser half loads. Adding a clip is dropping a
file into `lib/pet/`; neither half learns its name. The manifest is read with
`cache: 'no-store'`, because the file list is what the bundle on disk ships and
a cached copy would outlive an edit.

**Two elements, because one would blink.** A `<video>` that swaps its `src`
unmounts its decoder around the file, and the character leaves the page for a
frame at every clip boundary. Two elements take turns instead: while the front
one plays, the one behind is handed the next clip and preloads it, and promotion
is an opacity change under a 180ms transition on an element that is already
decoded. A clip that has not decoded within four seconds is played anyway rather
than freezing the chain; the `canplay` that then lands still moves it on.

| | |
|---|---|
| Stands | fixed in the bottom-right corner, 18px in from both edges, above the composer in `z-index`, `aria-hidden`, muted, `playsinline`, no picture-in-picture, out of the tab order |
| Size | `petSize` wide, 96–384px; the clip's own 16:9 frame gives the height, so one number sets the whole box |
| Chain | the first clip is an idle when the bundle ships one; after an idle, 45% of the time an action, after an action 15% — a departure, not a slideshow; a bundle with no idles runs its actions, and one with no clips draws nothing |
| Press | a pointer down begins a drag; released under 4px of travel it is a press, which plays one `click` clip and hands the frame back to what was already queued |
| Drag | the box follows the pointer, clamped wholly on screen with 8px to every edge; a cancelled pointer puts it back where the drag began rather than leaving the half-drag standing |
| Remembered | a dragged box is written to `localStorage` under `purifier:pet-pos` and wins over the corner in the next window; a box the window can no longer hold is pulled back on screen, on a window resize and when the width knob grows |
| Hit area | only a centred ellipse, 58% by 72% of the box, answers a pointer: the rest of the overlay is `pointer-events: none`, so the page under the corner keeps its clicks |
| Still | under `prefers-reduced-motion: reduce` the first frame is loaded and stood in front but never played, and no second clip is fetched — a press starts nothing. Turning the preference back on starts the frame already in front |
| Hidden tab | a tab that is not in front pauses its clips; coming back starts the front one again rather than resuming a decoded backlog |
| Off | `petEnabled` off pauses the clips and takes the box out of the page without asking for a clip. The manifest is still read, so the switch is not a request to the host |
| Unmount | the sources are dropped and the elements removed, so a remount requests the clips again instead of holding decoded megabytes |

**`/pet` is the knob, said from the composer.** The slash menu's row is a
client-owned command registered through `ctx.commandUi`: a label that says which
way the next press goes — *Show the pet* or *Hide the pet* — a description, and
one action. Its write goes through the same path the form's own switch takes, so
the pet follows in the same frame and the host is told the value a reload should
come back with. Nothing about it becomes a model message, for the reason `/side`
is bare: the command's answer is the pet appearing or leaving, not a line in the
transcript.

**What it costs.** Two elements, one manifest read per window, and clips only
while she is on and the document is visible. A hidden tab pauses them; a reader
who asked for less motion never gets a loop at all. Nothing here re-renders
React, and a drag is two style writes and a clamp against the window's size on
each pointer event — no read per frame.

`pet.browser.mjs` drives the player against a stub page: the manifest read and
the first clip arriving as an idle, a synthetic `ended` handing the frame to the
clip preloaded behind it, a press playing a `click` clip and returning to the
chain, a drag writing its corner to storage and a second window mounting there,
the knob off taking the box away and pausing the media, the corners passing a
pointer through while the body does not, and reduced motion holding the first
frame without fetching a second clip.

## The wordmark

The brand row's second cell is `sidebar.brand.name`, the slot the shipped
product wordmark occupies. That registration is neither removed nor rewritten:
this bundle claims the same cell at `priority: -1`, and the lowest priority that
claims a cell is the one that renders — so the product wordmark is not so much
displaced as never mounted, and it comes back as it was the moment the bundle
unmounts. The occupant is `src/15-logo-text.js`, one fragment ending in its own
`feature(...)` call, with the class `dsh-purifier-wordmark`.

The cell is the shell's own. The occupant is a child of the name cell, and the
shell's inline-flex box is what stands it beside the mark at the row's own 8px
gap; nothing in this bundle hides the cell or stands it back up. An emptied
wordmark is an empty box in that layout rather than a hidden one — and the
product wordmark behind the slot stays unmounted only while this bundle is, so
unloading it is all it takes to have the shipped row back.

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

![The purifier mark at the size the Installed list draws it — 30px inside a 40px tile, on the dark and the light ground, then both magnified](docs/icon-tiles.png)

The row that names this package in the Plugins list used to show the panel's
default artwork. It now shows **purifier's mark** — the same flower the settings
page opens on: six petals laid around a ringed core.

### What the drawing is

The mark is six lens petals and two concentric circles:

```svg
<rect width="256" height="256" rx="56" fill="#111516"/>
<path d="M89.16 53.20A63.75 63.75 0 0 1 166.84 53.20A63.75 63.75 0 0 1 89.16 53.20Z"
      fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
<!-- … five more, one every 60° … -->
<circle cx="128" cy="128" r="14.96" fill="none" stroke="#F1F5F2" stroke-width="6.5"/>
<circle cx="128" cy="128" r="24.64" fill="none" stroke="#F1F5F2" stroke-width="6.5"/>
```

Every petal is the same lens: two equal arcs meeting in points, its long axis on
the tangent, half its length 38.84 of the box's 256 units and half its thickness
13.2, on a circle 74.8 from the middle — .85 of the mark's 88-unit radius. Six of
them, a turn apart, make the fan. The core is drawn as the ring's two edges,
which is what keeps the middle a hole rather than a dot; they stand at .17 and
.28 of the radius, a little wider than the field's own .162 and .258, because at
the icon's 6.5-unit hand the two lines would otherwise close into one.

### Where the drawing comes from

The settings page this bundle adds opens on the same flower. `src/76-flower.js`
draws it as a signed distance field — six petals, a ring, and the light both of
them throw — so the mark can turn and glow without an image of it anywhere. The
package's icon is that drawing restated for a file that cannot run a shader: the
same six petals and the same ringed core, in the family's ink on the family's
tile, at a weight that survives 30px.

### Why it was redrawn

This package shipped a byte-for-byte copy of the mark from the project it is
named after, whose particle model the orb loader borrows. That mark was two
heavy shells clamped around a small crystal, and that is a drawing about
*containment* — the opposite of what a purifier does. It has been redrawn twice
since: the shells went first, for one vertical channel broken around a mint
rhombus, and the channel went when the settings page opened on the flower — a
page wearing one mark in its navigation and another in its body is a page with
two brands.

What the drawing is held to is the family it sits in: all seven preset marks in
[the icons](#the-icons-one-per-preset-mode) stand on the same near-black tile,
and this one is a single line-drawn object on that tile in the family's hand.

The claim the shape was chosen for is that it survives the size it is drawn at,
and `icon-tiles.browser.mjs` is what reads that back. It renders the file in a
real Chromium at 60px in an 80px tile — twice the size the Plugins row draws it
— on both grounds, then at three times that size for the figure above, and reads
the pixels:

```
ok    the shell draws the mark at 30px in a 40px tile — 60x60
ok    the fan is still line-work at the size the Plugins row draws — 326 / 326 pixel(s) of ink
ok    the core is still a hole at that size, and still ringed — hole 47 / 47 luminance, ring 38 / 38 pixel(s)
ok    the light ground draws the same drawing — 210 / 58 colour(s)
```

A file that parses is not a drawing that renders, and a mark that renders at
240px can still be mud at 30. The drive is the one that looks, the way
`preset-icons.browser.mjs` looks at the seven. `npm run logo` runs it;
`--docs` writes the figure.

### How it is held

Both files are **this package's own drawing** now, so there is no upstream to
copy from and `--sync-logo` is gone with the copies. What replaced the byte
comparison is the drawing's own contract, read out of the file by `verify.mjs`:
it stands on the family tile; the six petals are one lens, drawn six times, on a
circle a turn apart; the core is a ring drawn as two circles; all of it is one
hand and one ink; and its `<desc>` says what it reads as:

```
ok    the mark is six petals and a ringed core — 6 petal(s), 2 ring(s)
ok    the six petals are one lens, drawn six times — 77.68px long, 26.40px thick, r63.75
ok    the petals sit on one circle, a turn apart — 74.80px out, bearings 30.0 90.0 150.0 210.0 270.0 330.0
ok    the core is a ring drawn as two circles — r14.96 / r24.64, 1.647 apart
ok    the whole mark is drawn in one hand and one ink — 6.5 units, #F1F5F2, fill none
```

`docs/logo.svg`, at the head of this page, is the same drawing at half the mark's
scale — same six petals, same two circles, same `<desc>` — and it is held to the
*mark* rather than to a checkout: `README.md` and the Plugins row are the two
places this package shows itself, and a mark and its lockup drifting apart is the
one thing that can still go wrong here. The check reads both files' geometry and
holds the lockup to the icon at its own scale, so the drawing is described once
and shipped twice.

The manifest half is checked too, by the host's own rules — `iconOf` in
`dsh-app-boot` reads the field relative to the manifest, refuses anything that
leaves the directory or is not SVG, PNG, JPEG or WebP, and refuses a file over
256 KiB, all of which this package has to keep satisfying.

Nothing renders the mark: like every declared icon, it is read out of the manifest
and inlined as a data URL without ever mounting this bundle in a page. That is
why the drawing has no code under `src/` — an icon is an asset, not a feature.
The drive above is a *check*, not a renderer; the shell never runs it.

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
session row in the column beside the answer.

Which read that is, is the whole of the rule. The list is entered by the first
read that *holds* output rather than by the first read: a real shell renders its
transcript after the layer is standing — the host answers asynchronously — and a
new session has none at all until its first answer arrives, so a seed taken off
the first level whatever it held landed the cursor on a session row, where `j`
walked the shell's controls and stopped dead at the last of them while every
answer stood out of reach. Output appearing in a level that had none is that same
moment, and it is taken without a keypress: the observer reads the batch that
brings a flow item in and enters the list from it, so the box sits on the
conversation's first stop as the output renders rather than on whatever the
reader was standing on, and the first `j` afterwards steps from it instead of
spending itself on the seed. Entered, not resumed — the index a level with no
output leaves behind is the last thing the cursor stood on, which is a session
row on a boot — and only entered when output *appears*: a reader who has gone to
the sidebar keeps that place when a later block streams in, and a jump or a
`gc`/`gv` is never undone by a rebuild. A column the reading list does not
cover still walks its own controls, so `[` into the sidebar is a place where `j`
means the next session. A page with no output at all has only the controls, and
then that is the walk.

The two lists are read as one query: the controls' hooks and the output's hook are
one selector, and the engine answers it in document order, which is the order the
walk wants. They were two queries merged by sorting the union, on the theory that
they were not one budget — but the union was cut by one budget in document order
either way, so the second query bought a `compareDocumentPosition` per pair and
nothing else, and at a long conversation's size that sort cost more than the rest
of the read put together. The level is capped at `VIM_MAX_STOPS` — four thousand
stops — and a level the cap cut says so in the status line (`1200/1200+`),
because the cut lands on the document's tail, which in a conversation is where
the newest answers and the composer are. Nothing enumerates the shell's
components, which is what keeps the layer working when they change. The names it
does depend on are the hooks above plus a handful of CSS Module local names, and
`verify.mjs` checks every one of them against the installed bundles.

### The keys

| | |
|---|---|
| `j` `k` | On a message, the next / previous line, crossing into the adjacent message at its edge. On the shell's own controls — the sidebar, the right pane — the next / previous control |
| `tab` `shift-tab` | The same walk over the shell's controls, on the keys its own focus order already uses |
| `gc` `gv` | Read the messages / take hold of the controls by name |
| `h` `l` | On a message, one character left / right. On a control, out one level / into the stop: `l` on a leaf stops there, and `enter` is what presses it |
| `gg` `G` | First / last stop of whichever list is being read; on a message, the first message's first line and the last message's last line. With a count at the stop level, `G` is that stop by number — `50G` is the fiftieth, which is what the status line counts |
| `0` `$` | First / last stop in the current column; on a message, the start and end of the line (`^` is the first nonblank) |
| `d` `u` `ctrl-d` `ctrl-u` | Half a screen on / back |
| `ctrl-f` `space` `page-down` | A screen forward. Use `ctrl-b`, `shift-space` or `page-up` to go back. |
| `[` `]` `gd` `gm` `gr` `gy` | Previous / next column, or one by name: the sidebar, the conversation, the right pane — each is the first stop of that column the walk reaches, which is its first message where it has output and its own chrome where it does not. `gy` is the whole conversation to the clipboard |
| `gs` `gb` `gR` | The shell's own controls by name: settings, the sidebar, the right pane. `gR` is the one two-key binding that needs Shift, and the Shift goes between the two keys |
| `H` `M` `L` `zz` `zt` `zb` | Top / middle / bottom of the screen; centre the cursor, or put it at the top or the foot of the window |
| `f` `F` | On a message, find the next / previous character on the line. On a control, hints: label every stop and type the label to press it |
| `gf` `gF` | Hints from anywhere: label every stop; type the label to press it (`gf`) or go into it (`gF`) |
| `v` | Select what is under the cursor: characters of the message the cursor is on — extend them with the motions, `y` yanks exactly the range — and stops anywhere else |
| `V` | Select whole lines in a message, or the stops on a control — the line-wise selection of a transcript |
| `y` `Y` | `y` is an operator on a message (`yy`, `yw`, `yip`) and a stop yank on a control; `Y` is the whole conversation |
| `enter` | The one key that presses the stop |
| `i` `a` `gi` | Resume typing at the saved caret in the same, unchanged draft. A new or changed draft opens at its end. Press `esc` to return. |
| `o` `O` `gn` | New session, then insert / new session |
| `:` | Run a command |
| `?` `gh` | The key reference, built from the same table the dispatcher reads |
| `r` | Re-read the page |
| `ctrl-o` `ctrl-i` | Back / forward through the jump list: every jump keeps the stop it was made from, to a hundred of them, and the walk says `oldest jump` and `newest jump` at the two ends instead of stopping silently |
| `count` | `3j`, `5d`, `2space` — the movements and the screen jumps take one, and a modifier pressed after the count does not spend it. A jump that names its own place (`gg`, `$`) takes none; `G` does, and means the stop with that number |

There is deliberately no `/` search. `gf` and a label reach a stop by its name
and land on what is on screen; a query would answer with a list of matches and a
second notion of “the next one”, and the layer wants one way to a stop.

`enter` is the only key that presses a stop, and it used to be three. `x` pressed
one outright, and `l` pressed a control it had nothing to walk into — a movement
key doubling as a button, so a reader walking the page with `l` clicked every
leaf they landed on, and could not tell that click from the walk. `x` is gone
from the table, and `l` on such a stop says `nothing to go into` and leaves the
cursor where it is: the press is the one key that always meant it.

`Esc` is deliberately *not* taken in NORMAL: the shell stops a running turn on
two Escape presses, and swallowing them would break it. In INSERT the first
Escape leaves the mode and still reaches the shell, so the sequence still works.
A two-key prefix waiting for its second key hands Escape back for the same
reason: a `g` that was never going anywhere must not eat the first of the two
presses. And an input method composing owns the keyboard outright — the
keystrokes that build a candidate arrive as ordinary keydowns, so the layer reads
`isComposing` (and the legacy 229) and stands down for the whole composition
rather than moving a cursor the reader is not looking at.

Leaving INSERT also lets the field go. A field that keeps the focus keeps the
keys: a control key is dropped by the browser and a character paints into the
field, while the cursor is drawn over the conversation — the eye and the
keyboard in two places at once. So the field is blurred on the way out. What was
typed stays; a selection over it does not, which is what vim does to one on
returning to NORMAL. The browser drive pins both, and that the next key reaches
the stop under the cursor.

The one exception is a turn that is out, and it is the shell's own stop that asks
for it. That stop counts a sequence of two Escape presses, and it resolves each
press against the key's own target — the first element in the composed path,
which is the field the key was delivered to. Blurred on the way out of INSERT,
the field stops being that target before the shell's listener runs: the first
press is counted against the composer and the second is delivered to the body,
the two are not the same press, and the stop is dropped in silence, with nothing
on screen saying so. So while the shell's action disc holds the stop glyph — the
square it draws while a turn runs, the same read the run edge makes of the same
button — the field is kept, and both presses resolve to it. The release lands on
the next key that leaves the field alone, or on an Escape once the disc no longer
holds a stop, which is one rule stated twice: the field is let go when nothing is
running and kept while something is. The drive stands the stop glyph up in the
fixture and reads back the target each press resolved to.

NORMAL keeps that rule from the other side as well. The composer is the one
field a click leaves in NORMAL — `i` is how it is meant to be reached — and
while it holds the focus it does not get the keys that would write into it:
`backspace`, `delete` and the paste and cut chords are answered with
`press i to type` instead of editing a draft the reader cannot see. A terminal
is left alone, because keys there are the terminal's work.

A modal on top takes the keyboard back the same way. While the shell has a
dialog or a menu open, the layer reads the keys off the DOM and stands down —
`enter` would otherwise press the control the dialog is covering, and a menu's
own arrow keys would be spent on the page behind it. `:` is the one key it
keeps, because the command line is how the menu is dismissed.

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

### The text under the cursor

A message is read as text without a second Enter. The first text key in NORMAL
steps into the message under the cursor: the stop frame gives way to a caret and
the key performs itself. The same keys on a control stay the stop layer's, so
`j` walks a sidebar's rows and `h`/`l` stay its levels. This is the chat grammar
t3 uses: motions read, `v`/`V` select, and `y` is an operator.

| Keys in a message | Action |
| --- | --- |
| `j` `k` | Move down or up one nonempty logical line, keeping the preferred column through shorter lines. At the edge, continue into the first line of the next message or the last line of the previous one. |
| `J` `K` | Jump directly to the first line of the next message or the last line of the previous one. |
| `gg` `G` | Go to the first message's first line or the last message's last line. |
| `h` `l` | Move one character left or right within the line. An emoji or a letter with combining accents takes one step. |
| `0` `^` `$` | Go to the start, first nonblank character or end of the current line. |
| `w` `b` `e` | Go to the next word, the start of a word, or the end of a word. Each CJK character is one word. |
| `{` `}` | Go to the previous or next paragraph. At the edge, continue into the adjacent message. |
| `f` `F` `t` `T` | Type a character to find its next or previous occurrence on this line. Lowercase stops on the character, uppercase searches back; `t` and `T` stop just before it. For example, `2f0` finds the second zero. |
| `v` | Start or end an inclusive character selection. Movement extends it, including across messages. |
| `V` | Start or end a line-wise selection; `v` and `V` switch a running selection's kind without losing its anchor. |
| `viw` `vaw` | Select the word under the caret. The second form includes adjacent spaces. |
| `viW` `vaW` | Select a whitespace-delimited word, including punctuation. For example, `viW` selects all of `src/main.js`. |
| `vip` `vap` | Select the paragraph under the caret; the second form includes the blank line beside it. |
| `y` | An operator: `yy` copies the line, `yw` a word, `yiw` the word under the caret, `yip` its paragraph, and a motion after it (`y$`, `yj`, `y{`) copies that range. |
| `y` in VISUAL | Copy the selection, leave it at its head, and return to NORMAL. |
| `ctrl-d` `ctrl-u` `d` `u` | Half a screen down or up. In VISUAL the selection extends with the move. |
| `page-down` `page-up` `space` `shift-space` | A whole screen on or back. In VISUAL the selection extends with the page. |
| `esc` | Clear a running selection first; from the message it returns to the stops. |

Paragraphs, list items, explicit line breaks and lines inside code blocks supply
the line boundaries. Soft wrapping leaves a logical line intact. Copied text
keeps those breaks and includes link text. Buttons and hidden labels are skipped.
A character selection spanning messages puts a blank line between them. A
line-wise yank carries the line break, which is Vim's own rule.

![A character selection in a message](docs/vim-text.png)

### What it draws

NORMAL frames a control. On a message it draws a caret on the current character
and frames nothing, because the message has become text; a character selection
highlights the chosen range, and a line-wise one widens it to the logical lines.
The status line shows the stop's position and, on a message, the character
position within it. The same overlay draws hint badges, the command line and the
help panel. Outside INSERT, the composer folds to a one-line shelf.
[The composer outside INSERT](#the-composer-outside-insert).

The rest of it lives
in one `position: fixed` overlay mounted ahead of the app root — like the orb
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
measures nothing — and the observer has to be told that, because the layer's own
overlay stands inside the tree it watches. Every paint rewrites the mode chip and
the detail line, so a batch of records is read for who wrote it: a batch that came
out of the layer's own nodes is not a page change, and reading it as one is what
made every keystroke re-read the whole document — seven thousand rect reads and
forty-eight milliseconds of main thread per `j` in a two-thousand message
conversation, against a tenth of a millisecond once the layer's own records are
its own business. The one thing read off a real change rather than at the next
keystroke is whether a modal is on top, since that decides who owns the keys.

A scroll is the same economy from the other side: it moves every rect the cursor
was placed from without changing what the page holds, so the boxes are read again
in place — one pass over the stops — rather than by re-reading the level, which
was a second whole-document query per frame.

The page keys move the cursor's box a screen and the view follows it: a page
lands on the nearest stop a screen away — and no further than a screen past that
line — and the port scrolls to it, which is the order the focus is read in. A block
taller than the window has no stop inside it to land on, so there the page is made
of the text: the port scrolls by the step, the box stays on the block the reader is
in, and if that left the box behind the scroll it is handed to the nearest stop the
window shows — a focus nobody can see is one the reader has lost. On a message
the same move is the caret's, which keeps its screen row the way vim's cursor
does, and a running selection extends with it.

A page with nothing that scrolls at all is a page of stops, which is where this key
started: the line a screen away, and the first stop past it.

A scroll that does change the page
is a mutation, and the observer has already said so.

Every scroll the layer makes of its own goes through one door: the walk asks the
engine to keep the stop near, `zz` asks it to centre, and both read the boxes
again afterwards. Only the walk used to, and a centring painted the cursor from
the boxes measured before the move — which put it on whatever row had taken that
place, and left `H`, `M` and `L` answering from the window as it stood before the
scroll. It stayed hidden for as long as the level was re-read on every key, which
is exactly the habit the observer above was cured of.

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

### The composer outside INSERT

NORMAL owns the keys, and that was the whole of what the mode said. The card kept
the shape INSERT left it in: the same height, the same placeholder inviting a
sentence, the same controls row, and the caret this bundle draws for any focused
field. A reader who came back to the composer with a question typed a key and
watched it move the cursor over a message, with nothing on the card to explain
why. The mode chip in the dock says NORMAL, but it is a word under the card, read
after the mistake rather than before it.

So outside INSERT the card folds to a shelf. One line of the draft is left — the
beginning of it, which is where the field's own scrollport is put back on the way
out — and the controls row stands down: those are the pointer's controls, and the
mode is the keyboard's. The shelf is 36px against the card's 92, and it carries
the mode word itself: `NORMAL` at its leading edge, in the blue the dock's chip
takes, with the draft beginning after it. The word stands 16px in from the card's
edge, at 10px in the dock chip's 600 weight; the field's left padding is 78px,
which is the word and its gap, so the first character of a written line begins
after the label rather than under it. A reader who
looks up from the keyboard
now reads the mode on the box they are looking at instead of under it, and the
word is there whether the draft is empty or not — which is the case the dock was
least able to answer for.

An empty shelf holds nothing where the draft would be. It used to print `Press i
to type` there, and two things were wrong with it: a sentence on a surface whose
whole job is to look unlike a place to type, painted inside the field's own
scrollport — one line of its 28px bar, in a root whose content is that line plus
the draft's paragraph, so the box scrolled to the caret and the sentence came out
as the top half of its own letters. So the shell's placeholder is hidden, since
it is the invitation the fold exists to take back, and nothing is printed in its
place: the word at the leading edge is the whole of what the shelf says. The
drawn caret stands down with it: the caret knows which field it is standing in,
and a caret blinking in a shelf would be the box making the same claim the
placeholder did.

The fold is one attribute on the layer's own overlay — `data-typing`, on in
INSERT and off everywhere else — and the sheet reads it through `:has`. The
shell's card is never written, and the mode change is a rule rather than a
render: no node of the shell's is added, removed or restyled by script. The word
is a second condition on the same rule, and it is read off the layer as well: the
shelf wears `normal` only while the layer says `data-mode="normal"`, so VISUAL,
HINT, HELP and the `:` line do not wear a name that is not theirs, and the dock
still names the transient mode. That condition is on the layer rather than on the
status line's chip inside it because the two are not always in the same place: as
soon as a session renders the composer dock, the dock adopts the status line and
the chip lives outside the layer for good — a rule that asked for the chip as a
descendant kept the fold and lost the word on exactly the sessions a reader
spends their time in. The layer is the one node both arrangements share. Two
cards keep their
shape. The workspace trigger — a composer with no workspace — is a picker, and the
picker is what its row is for; it is also where the shell draws its dashed
outline on the card's `::after`, which is the pseudo the word uses, so the two
never meet. A locked field keeps the shell's own placeholder, because the shelf
prints nothing the editor would then have to keep.

There is no transition on the fold. It changes the very boxes the layer measures
its stops from, and a height still moving when the next key arrives is a cursor
drawn from a box that has already gone. The run edge keeps its place — a running
turn has to stay stoppable from the shelf — with its padding reset for the bar.
The next-prompts tab keeps its place too, because the suggestions are for the
reading state, but its `Tab` keycap stands down in NORMAL: Tab walks the shell's
controls there, and only INSERT hands it back to the draft. The label and the
pointer's press stay; the promise goes.

The light on the card's top edge goes with the same state. It says a key arriving
now would land in the field, and over a shelf that is not true; worse, the shell
focuses the composer on its own when a session opens and a click on the shelf
leaves it focused, so the light's focus gate was satisfied exactly when the
typing gate was not. A field that holds the focus without the keys lit the
strongest mark on the card and contradicted the word beside it. So outside
INSERT the light stands down with the fold, and the word is what the card shows
instead; `i` hands the field back, the light opens out of the edge on its own
200ms curve, and the word and the gutter leave with the shelf.

The drive holds the attribute to the mode and to nothing else: it moves on the
way in and out of INSERT, it is taken off when the layer is turned off (the card
comes back with the keys), and a run of `j` over a still page does not rewrite
it. In the browser, NORMAL is a 36px card with the row at `display: none`, the
word `NORMAL` at its leading edge and an empty shelf holding nothing where the
draft would be, with a composer kept focused in NORMAL showing no caret and no
light; INSERT is the card again with its row, its light and its caret, and the
word and the gutter are gone. The word is read once more with the status line
docked, which is the arrangement the app is in all day: the seat is stood up for
that read and taken down again, because a shelf that lost its word the moment the
dock adopted the line was the one thing the shelf checks could not see.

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
    control each knob deserves, the step its inputs take, the label, unit,
    sentence and choice names for every knob in both languages, and the index the
    settings page's search box matches a query against — built from those same
    words, so it can never describe a form the tables no longer draw.
  - `15-logo-text.js` — the wordmark: the occupant that claims the name cell
    below the shipped registration, the editor a double-click opens on it, and
    the fold its value takes on the way to the host.
  - `20-geometry.js` — the sphere, the eye projection, the blink and the idle
    pose.
  - `25-rail/` — ordered layout, groups, cards, flyout and directory fragments;
    the collapse's two stops: the stage attribute, the frame's
    leading track, the character each rail control carries, and the folder
    column and the panel it opens in place of the list the shell keeps out of
    it.
  - `28-view-rail.js` — the view switcher's stage: the one attribute the
    `viewRail` knob writes, which is what tells the stylesheet which of its three
    heads to draw.
  - `40-vim/` — ordered setup, page-reading, movement, actions, command,
    painting, text, keyboard and lifecycle fragments sharing `installVim`'s
    scope.
- `30-bot.js`, `35-group-run.js`, `36-notify.js`, `39-deck.js`, `45-caret.js`,
    `45-complete.js`, `45-next.js`, `46-explain.js`, `47-side.js`, `48-cmd.js`, `49-core-board.js`, `50-flow.js`,
    `50-yolo.js`, `65-mode-copy.js`,
    `66-mode-mark.js`, `70-config-form.js`, `71-import-panel.js`,
    `72-settings-page.js`, `73-settings-mark.js`, `73-fleet-graph.js`, `74-fleet.js`,
    `80-loader-orb.js` — one feature each, except `73-fleet-graph.js`, which is
    the band `74-fleet.js` mounts inside the Fleet panel rather than a feature of
    its own.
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
- `lib/index.js` — node half: the knobs' `Config`, and the eight routes the
  browser half asks for — a completion, an approval note, a hover card's brief,
  the three things to say next, a side declaration, a command to run, a core board
  to read, and the import surface. The import's own code lives beside it, so what stands here
  is the route and the fence.
- `lib/import/readers.js` — one reader per other agent: what it has, and what one
  of its sessions says, all of them answering the same two questions.
- `lib/import/session.js` — the conversation as the events a DSH Session records,
  and the write through `ctx.sessionPersistence`.
- `lib/import/index.js` — the listing and the import, as the route calls them.
- `lib/import-probe.js` — the end-to-end probe row: it imports one fixture
  session per agent inside a real host and resumes every one of them.
- `lib/workspace-order.js` — the sidebar's third order: the anchored rewrite of
  the workspace browser's shipped bundle and the Host-side install that serves
  it. The same rewrite lifts a Workspace holding live work over the ones at
  rest. It is not a route and not a knob, because the menu it changes has no slot
  of its own; see [The order](#the-order).
- `lib/presets/<mode>/` — one directory per preset this bundle can mark, seven
  in all: `icon.svg` is the drawing the family tile carries, and for the three
  modes `modes.patch.yml` declares, `index.js` (the shipped agent-preset plugin,
  re-exported), `package.json` (the manifest whose `icon` the host reads) and
  `locale/{en,zh}.json` (the one-line title and description the Plugins page
  shows) make the directory a Loader row's whole identity. The exports map
  publishes them as `dsh-purifier/preset-<mode>`, which is the specifier
  `modes.patch.yml` names — see [The icons](#the-icons-one-per-preset-mode).
- `mark-table.mjs` — writes the client's copy of every drawing, from
  `lib/presets/<mode>/icon.svg` for the seven preset marks and from
  `settings-nav.svg` for the one the Settings navigation draws, so a mark is
  never transcribed by hand. A redrawn mark is `npm run marks`, then
  `npm run build`.
- `cordis.patch.yml` — the bundle's patch, inserting the `purifier` row.
- `icon.svg` — this package's own mark: six petals around a ringed core, drawn in
  the family's ink on the family's tile, named by `package.json`'s top-level
  `icon`. Drawn by nothing under `src/`; `icon-tiles.browser.mjs` renders it for
  the figure above and holds the fan and the core's hole apart at 30px.
- `settings-nav.svg` — the same petals and core as a navigation glyph: no app
  tile, mask-white strokes, and the shell's 16px line weight. `mark-table.mjs`
  writes it into `src/73-settings-mark.js`; the sheet paints it with
  `currentColor`, so it follows the same ink as the shell's other Settings icons.
- `docs/logo.svg` — the same petals and core at half the mark's scale, as a
  400×128 lockup, for the head of this page. `verify.mjs` holds it to `icon.svg`'s
  own drawing.
- `icon-tiles.browser.mjs` — the package mark rendered in a real Chromium at the
  size the Plugins row draws it, read back as pixels. `npm run logo`.
- `verify.mjs` — self-check for the browser half, for the package mark's own
  contract, for the selectors, for this page's key table and for the artifact
  (below).
- `verify.browser.mjs` — the same browser half, driven inside a real Chromium
  against a fixture shell, with real key events — the orb read back out of its
  canvas, on a page the drive pumps frame by frame, so the one part of the bundle
  that paints per frame is read as pixels rather than as calls; the rail's Session
  directory over the box the shell leaves it; the side conversation driven through
  the row and the trigger source the shell's own menu and composer call, with its
  address read through the column's resource model and the two occupants its pane
  is built from mounted the way the column mounts them; the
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
  than pretending otherwise. The side conversation's row is offered wherever the
  feature may start, and the guards behind it answer in words instead: the switch
  off is a refusal of its own, and a side already standing in the column is
  revealed where it is rather than cut again. A fork that came back empty, a
  Session service the shell does not provide and a start already in flight are
  branches the drive cannot reach; what it reads instead is the answer the shell
  itself reads, `available()`, going false with the switch and true again after
  it. The same shape shows up in the rail's card: what a list move does
  is documented in the fragment's own comment, and the check reads the comment's
  rule rather than an invented one.

  Two of the sections are **journeys** rather than checks: one reader's pass over
  the whole keyboard layer, and one over the rail's three states. They assert
  almost nothing new — every step is read somewhere else already — and what they
  hold is the continuity a single-feature check cannot see: that the layer a
  reader leaves is the layer they come back to, and that a directory drawn again
  is the directory that was put away, with the same folders and the Session that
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
- `home.browser.mjs` — the blank Session, built out of the shell's own numbers
  and read before and after the sheet: the title's box, the stack's centre, the
  arrival's two animations, the light under the card, the chevron's turn, and the
  same page under reduced motion. `--docs` re-shoots
  `docs/blank-session-before.png` and `docs/blank-session-after.png`.
- `form.browser.mjs` — the configuration form, rendered by the real React into a
  real Chromium with the installed shell's tokens: the paint the stub cannot
  see. `--docs` re-shoots `docs/form-light.png` and `docs/form-dark.png`.
- `wordmark.browser.mjs` — the brand row in a real Chromium, built from the
  installed sidebar's stylesheet, class map and tokens plus the drag rules the
  window adds: the three-layer weave as a computed paint in both themes, the
  double-click that opens the editor on the value that stands, Enter, blur,
  Escape and the fold, and the `no-drag` the row needs before any of it is
  reachable. It writes the three wordmark figures on every run.
- `deck.browser.mjs` — the command deck in a real Chromium: the lazy overlay,
  the two scopes, the fuzzy and non-ASCII searches, the shortcut chips, the
  current-Session mark, the ARIA combobox/listbox wiring, Enter pressing the
  shell's own Session row and control, Escape and veil dismissal, the focus
  return, the body lock, and a locale change repainting the open deck. `--docs`
  re-shoots `docs/command-deck.png`.
- `tools/mark-draw.mjs` — draws the seven mode marks from `lib/presets/marks.mjs`
  (the box, the pen, the tile, the seam, the core's folds) and writes them over
  `lib/presets/<mode>/icon.svg`; `--check` reports a drawing that has drifted.
- `preset-icons.browser.mjs` — the seven mode marks loaded into a real Chromium
  at the three sizes the app draws them and read back as pixels, which is the
  only way to catch an SVG that resolves and renders nothing. `--docs` writes
  `docs/preset-icons.png`.
- `complete.test.mjs` — the node half on its own: the completion route mounted
  into a stub composition, driven against a scripted `llm`.
- `next.test.mjs` — the same, for the three things to say next: the route mounted
  into a stub composition with a fixture Session log behind it, driven against a
  scripted `llm` — what the digest keeps of that log, what it makes of a reply,
  and every refusal.
- `side.test.mjs` — the same, for the side conversation: the declaration route
  mounted into a stub composition, the section it turns on, the fence, each
  refusal, and the knob.
- `todo.test.mjs` — the turn-end todo guard on its own: the projection read,
  the one nudge per turn, the completed, absent, empty and aborted cases, a long
  list's six-item summary, a steer that throws, and the disposer.
- `last.test.mjs` — the rail's last-line batch on its own: the last assistant
  text, the empty, tool-only, missing, broken and over-long cases, the batch
  bound and malformed requests, the trust fence, and the cache by `updatedAt`.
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

- **A feature owns a file or ordered directory.** Add `src/35-something.js`,
  end it with `feature({ id: 'something', … })`, and `apply` picks it up from
  the table. For large features use subfragments as in `src/25-rail/` and
  `src/40-vim/`; preserve their concatenated bytes when splitting.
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
npm ci
npm run build          # node assemble.mjs — write lib/client.js from src/
npm run ci             # lint, scoped checkJs, portable tests, host contract (skips itself without a DSH)
npm run test:browser   # Chromium fixtures, no installed DSH
npm run check          # installed-shell integration + existing default suites
npm run check -- --suite board,import --strict  # select suites; logs and deadlines included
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
rail's `_root`, `_collapsed`, `_sectionHeader`, `_search`, `_headerActions` and
`_iconButton` behind the sidebar column, the region that owns them, or the rail's
own entry class — and the running group's `_folder` and `_chevron` behind the
marked row that owns them, since a conversation folder chip and every disclosure
chevron in the shell answer to those names as well. Both halves of the pair are
checked — the packages still share the name, and the stylesheet still qualifies
it.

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

The package mark is checked where it can be: the manifest field against the
host's own rules for it, the drawing's own contract — the family tile, six
petals of one lens a turn apart, a ringed core, one hand and one ink — read out
of the file, and the lockup at the head of this page held to the mark's own
geometry and `<desc>`, because those two files are the only two places this
package shows itself and nothing else would notice them drifting apart.
`icon-tiles.browser.mjs` then draws it at the size the row draws it, which is the
one claim about the shape that only pixels can settle.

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
untouched), a collapse whose stage waits for the shell's narrow root, the
character each control is given from its accessible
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
node home.browser.mjs                                # the blank Session, before and after the sheet
node deck.browser.mjs --docs                         # drive the command deck, and write the figure
node icon-tiles.browser.mjs --docs                   # render the package mark, and write the figure
node verify.mjs --bundles /path/to/app.asar
node verify.mjs --bundles /path/to/deepseek-harness/packages
node verify.mjs --harness /path/to/deepseek-harness   # the CSS parser's checkout
node verify.mjs --purifier /path/to/purifier/assets   # the checkout the mark was redrawn away from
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

## The Fleet door

`dsh-context` draws the agent family — this agent, its parents, and every
subagent as one card each — as a **Fleet** tab of the conversation, and in the
right column it offers its context dashboard alone. This feature closes that
asymmetry: the column's start page lists **Fleet** beside Context, and picking it
opens the same view as a panel beside the chat.

**The view is the plugin's, not a copy of it.** A page type is something any
bundle may contribute — `ctx.sidebarRightTabs.register`, the registry the
column's own doors come from — and the Fleet view is not private to
`dsh-context` either: it is an entry in the shell's `conversation.view` slot,
with the very component the conversation would have rendered. So
`src/74-fleet.js` reads that entry out of the slot registry
(`ctx.slots.entriesOfSlot('conversation.view')`, the entry whose id is `fleet`)
and registers a page type whose body mounts that component with the props the
column hands its seats — the same session share the context dashboard beside it
reads. A release that changes the Fleet tab changes this panel with it, and
nothing of the family has to be redrawn or kept in step. The card's glyph is this
bundle's own drawing, because a guide entry supplies its own ink and this
bundle's only externals are React and its jsx runtime.

**The graph above the family.** The family `dsh-context` draws is made of
Sessions, and a terran run is not: the engine starts each node as a fresh child
through the workflow seam, not as a subagent, so a Fleet panel over a five-node
run can still read *one agent* and *no subagents yet*. The run's shape is on the
core board — the projection `core_status` hands the model and the head's core
control already draws as rows — and `src/73-fleet-graph.js` draws the same board
as a graph in a band above the view: one row per dependency depth, one chip per
node with its state ink, its attempts and its id, and an edge from the parent's
foot to the child's head — a bezier when the two rows are adjacent or nothing
stands between them, and a run down a lane in the side gutter when a chip in a
row between would otherwise hide it. A node sits over the mean of its parents
rather than at whatever index its row gives it, so a join reads as a join.
Hovering a chip asks the native title for the finding or the goal, because the
panel is a column and the chip is one word wide. The band collapses to its head,
and a zerg plan — independent shards by construction — keeps its chips and draws
no edges.

![The Fleet panel with the run's graph above dsh-context's agent family](docs/fleet-graph.png)

The band is read by the same seat ledger as the head's core control, so the two
surfaces cannot disagree about when to ask: once on mount for the panel's own
Session, again when the Session starts or stops running, and on the poll only
while the run still has work out. A Session that never declared a plan gets no
band, and the view is the whole panel exactly as before. `fleetEnabled` is the
switch for both: the door and the graph above it stand and fall together.

**The door lives exactly as long as the entry behind it.** `dsh-context`
registers its Fleet view while its own *Fleet tab* setting is Show and its
placement is not sidebar-only, and takes it back when either changes. A column
with no such entry — the plugin absent, its tab hidden, its placement
sidebar-only — gets no door at all rather than one that opens on nothing. The
feature follows the slot's registrations (`ctx.slots.subscribe`, which is
microtask-batched) and reads the entry again on every render, so a replaced
registration is the component under an open panel rather than a stale one.

**A panel goes with its door.** A page type taken back while its panel is on
screen would leave the shell a tab with nothing to dispatch to — the chip stays
and the body does not — so a door that withdraws closes the panels it left open
first, through the navigation face the column's own controls use:
`ctx.sidebarRight.openTabs` names every open tab, `close(tabId)` puts one away,
and a tab of another kind is left alone.

**One more title, no subtitles.** The shipped guide drops every entry's
description once more than four entries are listed — a longer list drops them to
stay light — so a column with this door shows five titles and no subtitles. That
is the shell's own rule and not this bundle's to bend; `fleetEnabled` is how a
reader takes the door back and gets the subtitles with it. Turning it off closes
an open Fleet panel too, and turning it on again stands the door back up without
a reload.

`verify.browser.mjs` drives the whole life of it against a stubbed column: the
page type and its guide entry as the registry receives them, the body dispatched
by that type, the panel rendered as the *same function* the ledger holds, handed
the seat's own props, the door going down when the ledger loses the entry — with
the panel it held open closing and a tab of another kind left alone — the door
coming back on the plugin's next registration, and the switch taking it away and
giving it back. The same drive mounts the graph band with a stubbed host: a
terran plan's three chips and two edges in the plan's order, the head's mode,
count and phase, a repaired node's attempts, the two-wave stage, the collapse
and the open, a zerg plan's edge-free row, a Session with no plan drawing no
band, and the one board read for the panel's own Session.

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

**One hand.** The marks differ in what they draw and in the ink they draw it in,
never in how heavy the pen was: every outline in all seven files is `15` units of
stroke, turned and capped round, and fills appear only where a shape is *meant*
to be solid — the lighter tone laid on the shape the accent drew. That weight is
the leg of the brackets the package's own icon is cut from, so a mark's own
outline is drawn in the same hand as the furniture it stands between. It is one
number in one place, `HAND` in `lib/presets/marks.mjs`, because two programs need
it and neither owns it: `tools/mark-draw.mjs` draws the files from the spec
beside it, and `verify.mjs` holds every drawing to it — a mark that mixed a round
cap with a butt one, or spent a hairline outline beside a solid block, fails
there rather than in a reader's eye.

`lib/presets/marks.mjs` is what a drawing *is*, in geometry: the box, the pen,
the tile, the seam, and the core's two folds as polylines rather than as a
literal of one file. `tools/mark-draw.mjs` is the hand that draws from it —
`node tools/mark-draw.mjs`, then `npm run marks` and a build, which is what
`tools/mark-draw.mjs --check` is for when a session edited a drawing by hand:
the seven files are checked in, and the check says when one of them is no longer
what the spec draws.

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
(`src/25-rail/10-groups.js`), and the preset copy below. Everything else this bundle says
is written once, in English: the vim layer's sentences about what a key just did
(`src/40-vim/00-setup.js`), the caret's and the completion's, the command line's console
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
npm run check:all     # the offline suite, the engine, the probe and the browser drives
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

Forty-three values are configurable, plus the wordmark; nothing else needs
editing. They live in the host half's `Config` and reach the browser through the
settings projection, so the same fields are editable three ways, in this order
of precedence:

1. **Settings → Purifier**, or the same form in its other two seats —
   **Plugins → this bundle → Configure**, and the loader row's own Configure
   page. Every knob has the control its range deserves — a switch, a segmented
   control, or a slider with a box beside it — and any of them applies the moment
   it moves: the browser half rewrites its stylesheet, its orb and its gaze in
   place, and the write that lands in the profile patch follows a moment later.
   No Save is needed for an edit to take effect; see [The form](#the-form).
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
| `glowEnabled` | 1 | 0–1 | The decorative light this bundle draws around running work — the running row's halo, and the breath the group above it and the core board take. 0 draws no halo and no decorative breath; what is also state keeps saying so: the group's glyph in the accent, and the rail's running folder on its own 2.4s clock |
| `glowBreath` | 4.6 | 0.4–12 | Seconds per breath of the running row's glow |
| `glowDrift` | 29.8 | 0–60 | Seconds for that glow's gradient to travel its edge; 0 holds it still |
| `botRestYaw` | 28.49 | -60–60 | Degrees the gaze rests at before the pointer moves it, horizontally — bloub's measured rest pose, and the number to pull to 0 to face the eyes forward, so they swing evenly either way around the pointer |
| `botRestPitch` | 28.62 | -60–60 | The same, vertically |
| `botYaw` | 26 | 0–60 | Degrees the bot's gaze turns toward the pointer, horizontally |
| `botPitch` | 32 | 0–60 | The same, vertically |
| `railWidth` | 40 | 32–56 | Width of the collapsed sidebar's icon rail. The row box, its glyph and the character scale with it: the brand mark's 24px box at 32, the shell's own 36px box at 44 and up. A drag on the rail's edge writes this |
| `railMarks` | 1 | 0–2 | The character under each rail icon: 0 draws none, 1 only the names a single character already says (CJK), 2 adds the initials of a Latin label — the rail's *own* controls; the folder column draws a glyph and no caption |
| `railCardNote` | 1 | 0–1 | The line the Session's hover card is written on: 1 has the model read that Session's own recent conversation and say what it is working on, 0 leaves the card to the title, the state and the folder and sends nothing |
| `railCardNoteMs` | 8000 | 1000–20000 | How long the card waits for that line, in milliseconds; the card draws the rest of itself when the deadline is reached |
| `caretEnabled` | 1 | 0–1 | The caret this bundle draws in the composer, in the form’s boxes and in the wordmark editor; 0 leaves the browser's own |
| `caretStyle` | 0 | 0–2 | The shape that caret takes: 0 a bar, 1 a block as wide as the glyph it stands in front of, 2 an underscore at the foot of the line |
| `caretWidth` | 2 | 1–8 | Thickness of the bar and the underscore in pixels; a block takes the width of the glyph itself |
| `caretBlinkMs` | 1060 | 0–3000 | Milliseconds per blink, half on and half off; 0 holds the caret solid |
| `vimEnabled` | 0 | 0–1 | The vim layer: 1 takes the keys outside INSERT, 0 leaves the shell alone |
| `vimAutoInsert` | 1 | 0–1 | The shell focusing a text field other than the composer means INSERT |
| `vimSequenceMs` | 900 | 200–3000 | How long a key sequence waits for its next key, including a character after `f`, `t` or `y` in a message |
| `completeEnabled` | 1 | 0–1 | The composer's completion: 1 asks the model after a pause, 0 never asks |
| `completeDelayMs` | 1000 | 200–5000 | How long the draft must stand still before the model is asked |
| `completeMinChars` | 4 | 1–40 | Shortest draft worth asking about; whitespace does not count |
| `completeMaxChars` | 80 | 16–240 | Longest continuation drawn; a longer one is cut between words |
| `completeMaxTokens` | 48 | 8–256 | Token ceiling for the one completion call |
| `completeTimeoutMs` | 5000 | 500–20000 | Deadline for that call; the model is abandoned when it passes |
| `nextEnabled` | 1 | 0–1 | Three things to say next: 1 leaves a tab on the composer's top edge when a turn ends or a Session is opened after one, Tab opens it and a pick goes into the draft; 0 takes the tab away and asks the model nothing |
| `sideEnabled` | 1 | 0–1 | The `/side` command: cut a side conversation from the one on screen, ask a question there under the host half's guardrails, and open it in a pane of the right column; closing that tab puts the fork away |
| `cmdEnabled` | 1 | 0–1 | The composer's `!` mode: 1 runs a draft that starts with the mark in the Session's own workspace, 0 leaves the mark as ordinary text |
| `cmdTimeoutMs` | 20000 | 1000–120000 | Deadline for one `!` command; the command is stopped when it passes, and the console says so |
| `cmdMaxChars` | 8000 | 500–60000 | How much of each stream the console keeps, in characters; past this it is cut and the console says so |
| `viewRail` | 1 | 0–2 | Where the session's view switcher stands: 0 in the head's own second row, 1 a rail on the conversation column's leading edge, 2 the same rail on its trailing edge |
| `notifyEnabled` | 1 | 0–1 | System notifications while the window is not in front: a Session that finished, or one waiting on an approval or a question. A click opens the Session; 0 raises nothing |
| `explainEnabled` | 1 | 0–1 | One sentence under a command waiting for approval, saying what it will do and what it changes; 0 shows the command alone and sends nothing |
| `yoloEnabled` | 0 | 0–1 | Answer `ask_user_question` without asking: the recommended option, else the first offered, is chosen for the reader and the run continues; 0 asks the reader, and what was chosen is logged |
| `coreBoardEnabled` | 1 | 0–1 | The purifier core board in the session head: the plan a core run executes, each node's state, the verdict; 0 takes it away |
| `importEnabled` | 1 | 0–1 | The import panel at the foot of the configuration page: 1 lists what the other coding agents on this machine kept, 0 takes the panel away |
| `importMaxMessages` | 60 | 4–400 | How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused |
| `flowEnabled` | 1 | 0–1 | The composer's right-hand edge while a turn runs: the shell's neutral laid down from the card's outline, a sheen sweeping it, a white wire on the outline itself, and the whole margin as the control that stops the turn. 1 draws the edge and stands the shell's stop disc down while it is up, 0 leaves the shell's own send and stop buttons |
| `flowDrift` | 2.4 | 0–12 | Seconds for that edge's sheen to travel it once; 0 holds the light still while a turn runs |
| `fleetEnabled` | 1 | 0–1 | The Fleet door in the right sidebar's start page: the Fleet view `dsh-context` registers in the conversation, mounted as a panel of that column. 1 lists it and opens it; 0 leaves the column the doors the shell ships. The door needs that plugin — with no Fleet tab of its own to mount, nothing is listed |
| `petEnabled` | 0 | 0–1 | The IP pet in the page's bottom-right corner: a transparent clip that idles, steps into a short action, and answers a press. 1 stands her there; 0 leaves the page without her and asks for no clip. `/pet` in the composer flips this switch from the keyboard, and its row says which way the next press goes |
| `petSize` | 190 | 96–384 | How wide the pet is drawn, in pixels. The height follows the clip's own 16:9 frame, so this one number sets the whole size; she starts 18px in from the corner's edges and can be dragged from there |
| `logoText` | `PURIFIER` | 32 characters | The wordmark beside the sidebar's mark — the one string field, edited in place on the sidebar rather than in this form |

### The form

The form is this bundle's own occupant, not the shell's schema-derived one, and
it stands in three seats: the bundle's card on the Plugins page
(`plugins.bundle.config`), the loader row's page behind its Configure control
(`plugins.row.config`), and a page of the shell's own Settings panel.

Any control applies the moment it moves, in all three: the browser half rewrites
its stylesheet, its orb and its gaze in the same frame, with nothing waiting on
the host.

That third seat is the shell's extension point rather than an overlay of this
bundle's own making. The Settings panel builds its navigation out of the
`settings.section` list slot — `ctx.slots.entries('settings.section')`, sorted by
`order`, each label read through `resolveSlotLabel` — and mounts the chosen entry
in its content column, so one registration is one page beside General, Models,
Plugins and the agent presets. `src/72-settings-page.js` takes order 16, directly
after the shipped Plugins page (15) and before the presets (20), and registers
only while the host serves the `purifier` namespace: a deployment that never
composed this bundle shows no trace of the page, and dropping the namespace drops
the seat with it. The occupant is the very component the Plugins page mounts, on
the same scope; the page wraps it in a heading and one sentence of its own,
because a section draws its own title where the Plugins page supplies one, and
its navigation label is a thunk the panel re-resolves whenever the reading
language moves. The panel's content column is 564px — 800px of panel less its
188px navigation and 24px of padding either side — which is a narrower reading
than the Plugins card's, and the form's `auto-fit` grid answers it with two
columns rather than three.

That row wears this bundle's own mark rather than the gear the panel gives every
id it does not know. The panel offers nothing to hang one on: it builds its rows
out of the `{ id, order, label }` of each registration — every other option is
dropped before the navigation sees it — picks its glyph by id in a table of its
own, and draws a cell with no id on it for a rule to name. So `src/73-settings-mark.js`
does what the preset marks do: it finds the row by the name it says, stands the
shell's glyph aside with an attribute rather than removing it (React owns it and
renders it again), and puts this bundle's navigation glyph in the box that glyph
had. That glyph is not the app tile from `icon.svg`: at 16px a filled square
reads as a different kind of object beside the shell's account, gear and plugin
lines. `settings-nav.svg` keeps the six petals and ringed core but draws them as
a transparent mask in the shell's stroke weight, painted with `currentColor` so
the row follows either theme. `mark-table.mjs` writes the literal from that file
and `verify.mjs` holds it back to it character for character, so the two can
never drift apart.

![The Settings navigation: the General row with the shell's gear, and the Purifier row wearing the package's line glyph](docs/settings-nav.png)

The row is found by its label in both readings, so the shell's language moving
under it does not cost it the mark, and a panel opened after the pass is drawn
was caught by the document watcher: a cell that arrives in a commit of its own is
marked on the spot rather than on the watcher's settle timer, because a row that
wore the gear for a tenth of a second on every open is a flash a reader would see.

![The configuration form, in the light reading](docs/form-light.png)

The page is seventeen sections — the orb and its glow, the bot's gaze,
the sidebar rail, the caret, Vim, the completion, the next prompts, the side
conversation, the command line, the session head, the notifications, the
approval note, yolo, the core board, the import, the flow edge and the Fleet
door — in the order the host half declares its fields, so grouping never
reorders a knob. Each section carries a one-line note
saying what its knobs are about, and each knob is a card: its name, what its
value is counted in, the control, and one sentence about what moving it does to
the screen.

The control is chosen from the range the host declares rather than from taste:

| Range | Control | Knobs |
|---|---|---|
| off and on | a switch, the shell's own 36×20 capsule | `glowEnabled`, `sideEnabled`, `cmdEnabled`, `caretEnabled`, `vimEnabled`, `vimAutoInsert`, `completeEnabled`, `nextEnabled`, `notifyEnabled`, `explainEnabled`, `yoloEnabled`, `coreBoardEnabled`, `importEnabled`, `flowEnabled`, `railCardNote`, `fleetEnabled`, `petEnabled` |
| a few named stops | a segmented control, each stop named and — for the caret — drawn | `railMarks`, `caretStyle`, `viewRail` |
| anything else | a slider, with a box beside it for a typed value | the other twenty-three |

The box beside a slider is a text field rather than a number box, because the
caret this bundle draws can only be placed where a script can read the caret's
index and a number box reports none — see [The caret](#the-caret). The arrows a
number box would have stepped with are stepped by the form itself, by the same
step the slider takes and held at the bound the field declares.

A knob that has left the value this bundle ships says `已改` beside its name and
offers `恢复`: one knob back to its shipped value, without touching the other
forty. Forty-one knobs is a form where "which of these did I move?" is a
question worth answering without a reload.

The Settings seat is also the one that searches. `src/72-settings-page.js` mounts
the occupant with `search`, and the form draws a box over its own sections: the
Plugins card and the loader row's page are read as the form they already are,
which is why the box is the seat's to ask for rather than the form's to impose.
What stands in it narrows the form to the knobs it finds — a section a query
leaves nothing in goes with its fields, an empty query is the form as it ships,
and a query that finds nothing says so rather than drawing a column of headings
over no fields. Whitespace splits a query into terms and every term has to appear
somewhere in the knob's own words, so a second word narrows rather than widens and
the two may be typed in either order: `光标 闪烁` and `闪烁 光标` find the same
two knobs.

A knob is found by its label, the unit its value is counted in, the sentence under
it, the name of every stop an enumerated one has, the title of the section it
stands in — naming a section is a way of asking for what stands under it — and the
knob's own key, which is what the host half, the profile patch and the field's
hover text call it. It is found by those in the reading language only: the other
language's words are not on screen, and a hit whose reason cannot be read looks
like a bug. Only the sections are filtered: the actions row, the import panel and
the live line stay where they are, because a page that hid its Save button while a
query stood would be hiding what a refused write has to say. What the query found
is said under the box in a live region that stands in the page with nothing in it
— so a reader who cannot see the count still hears it change — and takes no line
of its own until then. The × empties the box, and so does Escape with something in
it: the box claims the key rather than letting it through, and the shell's modal
layer reads Escape only when nothing has claimed it, so an empty box's Escape
still closes the panel. The box itself is one of the fields the caret is drawn in.

![The settings page's search: a box holding vim, 匹配 3 个开关 under it, and the Vim keys section left standing](docs/settings-search.png)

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

The Settings seat is held to its own two readings, one per drive. `verify.mjs`
takes the watch apart: the page follows the namespace on a watch of its own and
registers nothing before it is served, the seat carries id `purifier` at order 16,
it injects the same scope the Plugins page reads, its label answers in the
language the panel is being read in, and the occupant it registers is the very
component those two seats mount. `form.browser.mjs` mounts that page in a
Chromium on a 564px column of the panel's own surface and reads what a stub
cannot: the heading at the panel's own 18px/600 in `label-primary`, the note at
13px in `label-tertiary`, and the form arriving under them two fields wide.

The search is read twice for the same reason. `verify.mjs` drives the box through
the stub — that a seat which does not ask for it gets none, that a query narrows
the sections to the knobs it finds in the reader's language and says how many,
that a second term narrows, that a section's own name finds its knobs, that a
query in the other language finds nothing and says so, and that Escape with
something in the box claims the key where an empty box leaves it to the panel —
while `form.browser.mjs` types into it with real key events, which is the only
place the claim that a text field on this page takes typing can be made at all:
the vim layer this bundle ships is listening to every key on that page, and a box
it swallowed would look exactly like a box that worked until someone used it. The
same reading is where the count is measured as no line at all until it has
something to say, where the caret is found standing in the box, where the Escape
above is read off a listener the panel would have put on the document itself, and
where the Plugins card above the page — the same component in another seat — is
found without a box at all.

The row's mark is read by both drives too. `verify.mjs` drives the pass against
the stubbed DOM: the row this bundle registered wears the package's drawing, the
shell's glyph is stood aside rather than removed, a row that is not this bundle's
is left exactly as the shell drew it, the same row in the other reading keeps the
one mark, a cell handed to the watcher in a commit of its own is marked without a
timer, and unmounting gives every row back. It holds the literal against
`icon.svg` from the other side as well, and asks the installed shell whether the
navigation cell it reaches for is still that package's own name. `form.browser.mjs`
mounts the panel's navigation as markup — the shell's own cell, glyph and name —
and reads the mark back out of it: 16px, in front of the name, the drawing
decoded out of its data URL and compared with the file, the glyph hidden but
still a child, and a row added later marked once a real `MutationObserver` has
delivered the commit.

## Remove

Remove the row from the profile (the Plugins page, or `plugin_manager` with
`remove_bundle`); the stylesheet disappears with the row. Nothing outside the
profile directory and this package is touched.
