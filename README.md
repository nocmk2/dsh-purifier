# dsh-purifier

![Purifier](docs/logo.svg)

A DeepSeek Harness (`dsh`) profile bundle that turns the Web workspace into a transparent, keyboard-first cockpit and adds **Purifier Core** — an orchestration engine with three agent modes (**Protoss**, **Zerg**, and **Terran**).

![dsh-purifier macro product demo](docs/purifier-demo.webp)

*24-second offline WebGL2 macro demo across all features: Vibrancy sidebar, `BrandBot`, particle orbs & 40px mini-rail AI summary → Command Deck (`⌘⇧K`) → Clean blank hero, Protoss/Zerg/Terran modes & flat Effort slider → 20px composer, 1px focus light, `!` console, `Tab` completion & `YOLO On` → Purifier Core (`Terran`) board, Fleet DAG graph & approval note → `/side` fork & Next-Prompt stepped tab → Vim `NORMAL` shelf, character-frame `TEXT` & `HINT` badges → Searchable `Settings → Purifier` (41 knobs) & Cross-Agent importer. Full 2880×1800 AV1/H.264 master renders locally with `npm run film` ([hero still](docs/purifier-poster.webp)).*

---

## What It Adds

### Workspace & Sidebar
- **Transparent vibrancy sidebar** with custom editable wordmark (`PURIFIER` by default) and pointer-following bot mark.
- **Two-stop collapse mini rail** (`32–56px`) showing running-first workspaces and hover session previews with model-summarized notes.
- **Running-first ordering** in the sidebar (`Running now` → `Just finished` → `Recency`), synced at the workspace group level.
- **Breathing activity glow & particle orb** on active sessions, folded workspace indicators, and native system notifications while the window is away.
- **Compact layout polish** including left/right view rail, flat New Session row, clean blank-session hero, and compact mobile-gateway button.

### Keyboard & Composer
- **Command Deck (`⌘⇧K` / `Ctrl+Shift+K`)**: fuzzy search across live sessions (`@`) and shell actions (`>`), also available via `/deck`.
- **Modal Vim layer**: `NORMAL` / `INSERT` / character-level `TEXT` navigation and selection across messages and controls (`vimEnabled`).
- **Inline `!` shell console**: prefix any draft with `!` to execute directly in the session workspace, stream stdout/stderr in place, and attach settled output to a draft.
- **Draft completion & Next prompts**: ghost `Tab` continuation while typing, plus three categorized post-turn follow-ups perched on the composer's top edge.
- **Graphite run edge & focus light**: 1px top-edge typing focus halo, whole-margin graphite stop/queue edge during turns, flat effort slider, `/side` split-pane conversation forks, `/reload`, approval command summaries, and a drawn caret.

### Purifier Core & Agent Modes
- **Three built-in modes** beside Standard and Creator:
  - **Protoss** — single-core linear runner with no delegation overhead.
  - **Zerg** — parallel swarm sharding with isolated worker contexts.
  - **Terran** — dependency-ordered DAG execution with verifier contracts.
- **Live Core Board**: session-head status trigger (`core 3/4`) opening live node states, retries, and verifier verdicts, plus a todo-completion turn guard.

### Cross-Agent Import & Live Settings
- **Session importer**: pull existing conversations from Claude Code, Codex, Gemini CLI, OpenCode, Cursor CLI, Factory Droid, Grok CLI, Cline, DeepSeek CLI, and Cindy directly into DSH sessions.
- **Searchable `Settings → Purifier` page**: 43 live-clamped knobs (`orbSpin`, `glowEnabled`, `railWidth`, `vimEnabled`, `flowEnabled`, `yoloEnabled`, `snowEnabled`, and more) applied immediately without waiting for save.

---

## Install

### From GitHub (DSH CLI)
```sh
dsh plugin --profile desktop add github:nocmk2/dsh-purifier
# or for the Web profile:
dsh plugin --profile web add github:nocmk2/dsh-purifier
```

### From DSH Web UI
1. Open **Plugins → Add plugin**.
2. Enter `github:nocmk2/dsh-purifier` (or a local checkout path).
3. Install and enable the bundle.

### From a Local Checkout
```sh
git clone https://github.com/nocmk2/dsh-purifier.git
# Using the agent tool or DSH CLI:
dsh plugin --profile desktop add /path/to/dsh-purifier
```

> Upgrading a GitHub-installed bundle is performed by removing and re-adding the bundle in **Plugins** (or via `dsh plugin remove` / `add`).

---

## Shortcuts & Commands

| Input | Action |
|---|---|
| `⌘⇧K` / `Ctrl+Shift+K` or `/deck` | Open Command Deck across sessions and UI actions |
| `!<command>` | Execute shell command in the session's workspace |
| `Tab` | Accept ghost draft completion or unfold post-turn suggestions |
| `/side [question]` | Fork current conversation into a side-pane inspection thread |
| `/reload` | Reload the Web client window without interrupting active host turns |

---

## Development & Reference

Requires **Node.js 22.13+ (22.x) or 24+**:

```sh
npm ci
npm run ci             # lint, typecheck, portable tests & host contract
npm run test:browser   # Chromium UI & fixture verification
npm run film:test      # 8 keyframe test stills (1440x900) via Headless Chrome WebGL2
npm run film           # full 24s 2880x1800 AV1/H.264/WebP product demo
```

Edit `src/` for browser fragments and `lib/` for host modules, then run `npm run build` to regenerate `lib/client.js` before committing.

- **[Full Feature & Knob Reference](docs/reference.md)** — complete technical specifications, all 41 configuration knobs, and Vim keybinding tables.
- **[Architecture Map](docs/architecture.md)** — source vs. generated ownership and suite boundaries.
- **[Contributing](CONTRIBUTING.md)** — test suites, environment overrides, and baseline policy.
- **[Roadmap](docs/roadmap.md)** — tracked tasks and verification evidence.

## Uninstall

Remove `dsh-purifier` from **Plugins** in the sidebar (or run `dsh plugin --profile <name> remove dsh-purifier`). All injected stylesheets and runtime panels unmount cleanly with the row.
