# Roadmap

What this bundle still owed, what it owes now, and the evidence for each. The
list was derived from what the tree said about itself: a red suite, a knob table
that had drifted from the code, a feature that shipped in `lib/client.js` but not
in Git, a documentation section that did not exist, two engine tools that answered
with an error.

> **Split:** the pet — its overlay, `/pet` command, media, tests and documentation —
> now lives in the independent `../cindy-pet/dsh-plugin` bundle. Items 1–3 and the
> pet part of item 8 below describe the round as it stood in this bundle before
> that split; `dsh-purifier` no longer ships the feature or its knobs.

The state this plan was written against (measured in this checkout, before the
work below):

| Command | Result then |
|---|---|
| `npm run ci` | green — lint, scoped typecheck, 13 portable suites |
| `node verify.mjs` | **3 of 1188 red** — the installed shell's service vocabulary and theme snapshot had moved |
| `npm run test:browser` | green when run alone: `browser` 574/574, `home` 32/32. Two Chromium instances at once starve each other and time out keyboard journeys |
| `npm run form` | **5 of 47 red** — `the shell's tokens came out of the theme bundle` (0 bytes) and the checks that read tokens |
| `npm run wordmark` | **skipped** — its fixture no longer parsed the installed sidebar bundle |
| `npm run order` (default group) | **12 of 22 red** — every anchor of the order patch missed the installed workspace bundle, which this build ships minified. Pre-existing: `lib/workspace-order.js` is unchanged in this work |
| `npm run contrast` | green |
| `node assemble.mjs --check` | current, 84 fragments |

## The agenda

| # | Item | Why it was there | Done when |
|---|---|---|---|
| 1 | **The pet, documented** | `README.md` described `petEnabled`/`petSize` in the knob table but had no feature section, no bullet in *What it is*, and never named `/pet`. `docs/pet-preview.png` was staged and referenced by nothing | A *The pet* section states the manifest contract, the two-element handover, the press/drag split, the remembered corner, the hit ellipse, the still under reduced motion and `/pet`; the bullet list and the host-needs paragraph name it; the preview image is used |
| 2 | **The pet, tested** | Every other interactive feature had a browser suite. The pet had none: its player, manifest handling, drag persistence and knob rode on nothing but the code | `pet.browser.mjs` drives the shipped client over a served fixture; `test/unit/pet-media.test.mjs` holds the naming rule and the media contract; both are registered in `test/suites.mjs` and a `pet` script |
| 3 | **The pet, corrected** | Four faults found while documenting and testing it: the idle chain still played under `prefers-reduced-motion: reduce`; a cancelled pointer left the box where the half-drag put it; `data-tap` was written for every reaction with nothing reading it; and the overlay only heard a knob through the form's own write path, so a projection that said `petEnabled: 0` never reached it | Each is fixed at its cause and pinned by the pet suite |
| 4 | **The form fixture reads today's shell** | The installed theme bundle no longer ships `var tokens = "…"`; it ships template literals. `parseTheme` returned 0 bytes, so the token-dependent half of the form suite was measuring a page with no design tokens | `parseTheme` collects the token payloads in both literal shapes, and the suite is green |
| 5 | **The clipped hint** | `vimEnabled`'s 86-character hint looked like a copy defect and the last census called it a known failure | Closed by 4, not by a copy change: with the tokens present the card measures its real width and the hint fits. Shortening good copy would have hidden the actual fault |
| 6 | **The knob table, guarded** | The table said forty-one values and omitted `flowEnabled`/`flowDrift`; the form drew forty-three. The existing check read the rows that were there, never whether the set was complete | The table carried every knob of that round plus the wordmark, the section's spelled count matched, and `verify.mjs` fails on a missing row or a stale count. After the pet split the bundle declares forty-one |
| 7 | **Doc assets, guarded** | A screenshot referenced by a section can be renamed or left untracked and nothing notices; `docs/effort-slider.png` was exactly that | `verify.mjs` resolves every local image/link in `README.md` and `docs/*.md` against the tree |
| 8 | **Track what ships** | The effort slider's source, the pet's `/pet` command (since moved to `../cindy-pet/dsh-plugin`), `effort-slider.browser.mjs`, `scripts/contrast.mjs` and `docs/effort-slider.png` were untracked although the assembled client and the README depended on them. Two scratch images sat at the repository root | Those files are tracked, the scratch images are out of the tree, and the suites stay green |
| 9 | **CONTRIBUTING tells the truth** | Its *Known baseline failures* block described three failures that no longer existed, and said `check:all` was not claimed green | The block is a *Baseline* section: the current state, what the old reds actually were, the one-browser-at-a-time rule, and — added at the end — the one red the installed build still has |
| 10 | **This file, kept** | A plan is worth reading next month only if it says what happened | The status table below carries the evidence each item closed on |
| 11 | **The engine's child schema** | `core_run` could not start a single child: the installed workflow runtime rejects a schema whose property carries `enum` without `type` (`schema.properties.status.enum requires type or oneOf`) | Both report schemas declare their type beside the enum, and a portable unit test pins the subset rule |
| 12 | **`core_plan` and `core_status` returned a value the harness refused** | Both answered "value is not lossless JSON" while the plan itself was fine: the described plan carried `verdict: undefined`, which does not round-trip | The plan view is a pure module (`lib/core/describe.js`) that omits an absent verdict and names a state rather than leaving it undefined, and a unit test round-trips it through JSON |
| 13 | **The installed-shell checks read the shell as it is** | `node verify.mjs` was red on three checks: the shell's minified bundles declare services as `const inject = [\`theme\`,\`shortcuts\`]` rather than `inject([...])`, and the theme snapshot literal lost its space (`preference:this.preference`) | The service scan accepts both declaration shapes and backticked names, the snapshot is matched by shape, and the suite is green |
| 14 | **The wordmark drive reads today's sidebar bundle** | `npm run wordmark` had stopped running: `parseSidebar` looked for `const css = "…"` and a class map with spaces around its assignment, and the shipped bundle now uses a template literal, `const css$2=…`, and a backticked map. The suite skipped, which reads as "nothing to judge" rather than "the fixture broke" | Both parsers accept the quoted and template-literal shapes, the stylesheet is found by the hashed class name it dresses, and the drive runs its 77 checks against the installed app |
| 15 | **The order patch, re-anchored for a minified bundle** | Found by the default group's last run, not by the plan: every one of the sixteen anchors in `lib/workspace-order.js` missed the installed `dsh-client-ui-workspace` bundle (0 occurrences where 1 is expected, 0 of 3 for the memo dependencies). The build's bundle is minified and backticked — `orderBy:\`updated\``, no `init: () => ({ … })` literal, no label spelling with a space. The patch refused on the first anchor and logged why, so the sidebar kept the shipped menu: the feature was inert, not broken | The patch carries two anchor sets — the readable bundle it was written against and the minified one the app now ships — and picks the set whose every anchor matches; the installed bundle patches, parses and passes the suite; each sort call site is proven to stand inside the component that declares the status board it reads; and a unit test builds a bundle from each set's own anchors so neither set can rot unchecked |

## What this round did not do

- **Splitting the two legacy verification drivers.** `docs/architecture.md` asks
  for each journey to get explicit inputs and cleanup, with a regression test
  first. That is a refactor of tens of thousands of lines of stateful checks; it
  wants its own round.
- **Re-recording the tracked screenshots.** They are refreshed only by their
  explicit `--docs` tasks, and nothing here changes the pixels they measure.
- **The live suites** (`core`, `probe`, `imports`). They install dependencies and
  boot scratch profiles; they stay opt-in and out of this round's evidence.
- **Reloading the running profile.** Items 11, 12 and 15 are fixed in the
  repository, but this session's already-loaded copy of the plugin still holds
  the old code. The engine's tools and the order patch take effect when the app
  reloads the profile (⌘Q and reopen, as the plugin's own notes say); the portable
  tests do not depend on that reload.

## Status

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | The pet, documented | **moved** | Now `../cindy-pet/dsh-plugin/README.md` and `docs/pet-preview.png`; `dsh-purifier` no longer documents a pet |
| 2 | The pet, tested | **moved** | Now `../cindy-pet/dsh-plugin/test/pet.browser.mjs` (29 checks) and `test/pet-manifest.test.mjs` (4 tests, including 640×360/24fps/VP9+alpha read from all ten clips with ffprobe) |
| 3 | The pet, corrected | **moved** | Now `../cindy-pet/dsh-plugin/src/10-pet.js`: the still frame under reduce, the cancelled drag's restore, and `watchTuning` instead of a bare `LIVE` entry. The independent suite covers the first two; the knob watcher is what the knob-off check exercises |
| 4 | The form fixture reads today's shell | **done** | `parseTheme` reads quoted and template-literal payloads; `npm run form` → `all 47 checks passed` (was 5 red) |
| 5 | The clipped hint | **closed by 4** | No copy change. The form suite's `every hint fits the two lines its card gives it` passes with the real tokens, which is what the "clip" was measuring |
| 6 | The knob table, guarded | **done** | `flowEnabled`/`flowDrift` rows added, the count updated; after the split the table says `Forty-one`; `verify.mjs` gains "a row for every knob" and "the count it opens with". A doctored README (row deleted, count changed) produced exactly those two failures plus the docs one, and was restored |
| 7 | Doc assets, guarded | **done** | `checkDocsAssets` in `verify.mjs`: 38 targets resolved, 1 outside the tree (`../bloub`). A doctored image path failed it |
| 8 | Track what ships | **done** | The feature sources and the docs still are staged with `git add`; the two root scratch images moved to `.tmp/root-scratch/`. `assemble --check`, lint and the suites stay green |
| 9 | CONTRIBUTING tells the truth | **done** | `CONTRIBUTING.md` §*Baseline* replaces the old block, the one-browser-at-a-time rule sits next to the runner's description, and the `order` suite's known red is recorded there with its cause |
| 10 | This file, kept | **done** | This table |
| 11 | The engine's child schema | **done** | `lib/core/prompts.js` adds `type: 'string'` to both enums; `test/unit/core-contract.test.mjs` asserts the subset rule and passes. The failure was reproduced first: `core_run` → `WorkflowError: … schema.properties.status.enum requires type or oneOf` |
| 12 | `core_plan` and `core_status` JSON | **done** | `lib/core/describe.js` + `engine.js` delegate to it; the unit test asserts a JSON round trip and no undefined-valued key. Reproduced first: both tools answered "value is not lossless JSON" |
| 13 | The installed-shell checks | **done** | `verify.mjs`'s service scan and theme-snapshot match; `node verify.mjs` → `all 1188 checks passed` (was 3 red) |
| 14 | The wordmark drive | **done** | `wordmark.browser.mjs` parses the shipped bundle's template literals and backticked class map; `node wordmark.browser.mjs` → `77 of 77 wordmark checks passed` (was a skip) |
| 15 | The order patch, re-anchored | **done** | `lib/workspace-order.js` holds `EDITS_READABLE` and `EDITS_MINIFIED` under `SHAPES`, `shapeOf` picks the set every anchor of which matches, and `patchWorkspaceClient` applies it. `node order.test.mjs` → `69 check(s), no failures` (was 12 failures); `test/unit/workspace-order.test.mjs` → 5 tests over both sets. `npm run check` → 0 failed suites. README §*The order* states the two shapes and the scope check; CONTRIBUTING no longer lists it as a known red |
