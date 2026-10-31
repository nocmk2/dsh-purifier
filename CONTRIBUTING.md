# Working on dsh-purifier

## Setup

Use Node.js 22.13+ (22.x), or Node.js 24+, and the checked-in npm lockfile:

```sh
npm ci
npm run ci             # lint, scoped checkJs, portable tests; no DSH installation needed
npm run test:browser   # real Chromium against local fixtures; no DSH installation needed
```

Puppeteer and Lightning CSS are **development** dependencies, not plugin runtime
requirements. `npm ci` normally downloads Puppeteer's pinned browser. For a
non-browser job use `PUPPETEER_SKIP_DOWNLOAD=true npm ci`; install the browser later
with `npx puppeteer browsers install chrome`. On Linux a fresh machine may need
`npx puppeteer browsers install chrome --install-deps`.

Do not replace `package-lock.json` with a global-tool setup. Legacy profile/global
Puppeteer installs remain a fallback for existing developer machines, but local
locked dependencies take priority. A found but broken install is an error.

## What to edit

See [the architecture map](docs/architecture.md).

- Browser behaviour and styles: **`src/`**. `lib/client.js` is generated and must
  not be hand-edited. Run `npm run build` after editing fragments, then commit the
  artifact with the source. `assemble.mjs --check` fails rather than rebuilding
  during verification.
- Host behaviour: **`lib/index.js`, `lib/core/`, `lib/import/`, `lib/cindy/`,
  `lib/workspace-order.js`**. These are handwritten, not build output.
- Preset drawings: `lib/presets/*/icon.svg` and `icon.svg`; `npm run marks` updates
  the embedded drawings and assembles the client.
- A large feature can be an ordered directory (`src/25-rail/`, `src/40-vim/`).
  These are **fragments of one factory**, not independently importable modules.
  Some vim fragments deliberately share the enclosing `installVim` scope.
  Splitting a feature should leave `assemble()` byte-for-byte unchanged.
- A knob still has four declarations: `src/10-tuning.js`, `src/12-form-copy.js`,
  `lib/index.js`, and `cordis.patch.yml`. The verification suite compares them.

The package exports and DSH patch paths are compatibility boundaries. Do not move
host modules out of `lib/` without updating their callers and package consumers.

## Checks and selection

| Command | Scope |
| --- | --- |
| `npm test` | Artifact freshness, tooling unit tests, portable static/stub verification, and ten host-without-host suites |
| `npm run test:unit` | `node:test` tests for assembly, environment resolution, reporting, ASAR reads, browser boot and runner lifecycle |
| `npm run test:browser` | Main browser drive, conversation head, preset icons and package icon pixels |
| `npm run check` | Existing default integration checks plus tooling unit tests; reads an installed DSH |
| `npm run check:all` | Default checks plus live core/probe/import checks, form and icons |
| `npm run ci` | Lint, typecheck, and portable tests; browser CI is a separate job |

Examples:

```sh
npm run check -- --list
npm run check -- --suite board,import,cindy --strict
npm run check -- --suite head --timeout 60 --strict
npm run test:unit -- --timeout 30
node --test --test-name-pattern='asar' test/unit/support.test.mjs
PURIFIER_TRACE=1 npm run check -- --suite browser
```

The runner executes suites **serially**, preserves output in a new
`$TMPDIR/dsh-purifier-check-*` directory, reports each duration, and continues to
collect failures. Each suite gets an isolated temporary directory. A suite has a
3-minute deadline by default; the large browser drive gets 5 minutes and live
DSH suites get 11. `--timeout` overrides this in seconds. On timeout or interrupt,
the process tree is terminated (POSIX process groups / Windows `taskkill`). No
automatic retries hide intermittent failures.

`--strict` (and CI) rejects skipped prerequisites instead of reporting them as a
pass. Portable mode explicitly does **not** verify installed DSH service names,
selector ownership, schemastery projection or an upstream logo checkout. Cindy's
portable check validates the raw tool declaration against a stub; `npm run cindy`
uses the real registry when available and checks its compiled schema.

**Live checks are opt-in:** `core`, `probe` and `imports` install dependencies and
boot scratch DSH profiles. They may need network access and a working `dsh` CLI.
They are deliberately excluded from hosted CI. They are not substitutes for the
portable suites, nor is a portable pass evidence that host integration works.

## Integration paths

No personal checkout path is needed. Explicit CLI paths win over environment
settings; environment settings win over detected defaults. An explicit missing
path is kept (and reported), never silently replaced with a different app.

| Variable | Default |
| --- | --- |
| `DSH_HOME` | `~/.dsh` |
| `DSH_PURIFIER_PROFILE` | `$DSH_HOME/profiles/desktop` |
| `DSH_PURIFIER_HARNESS` | Sibling `../deepseek-harness` checkout |
| `DSH_PURIFIER_ASAR` | Installed macOS app under `/Applications` or `~/Applications` |
| `DSH_PURIFIER_BUNDLES` | Existing ASAR, otherwise the harness checkout's `packages/` |
| `DSH_PURIFIER_LOGO_ASSETS` | Sibling `../purifier/assets` checkout |

```sh
DSH_PURIFIER_ASAR=/path/to/app.asar npm run check -- --strict
node verify.mjs --bundles /path/to/packages --profile /path/to/profile --harness /path/to/harness
node order.test.mjs --bundle /path/to/workspace/lib/client.js
```

Wordmark/form fixtures read the selected ASAR directly, without `npx`, network
access or a shared stale extraction cache. The old `--refresh` flag is harmless;
every read is fresh now. The form suite also needs React/ReactDOM UMD files from
the installed profile or another available legacy dependency root.

## Tooling policy

- ESLint parses runtime modules and the assembled browser file, with a small
  set of correctness rules. New test infrastructure uses the recommended rules.
  Individual `src/` slices cannot be parsed as standalone modules; freshness is
  checked **before** linting their assembled result.
- `tsconfig.json` enables strict `checkJs` with no emitted files for **new test
  infrastructure, the assembler and the runner**. It does not claim the existing runtime or
  legacy mock DOM is fully typed. Expand this boundary incrementally rather
  than suppressing thousands of errors.
- `.editorconfig` records existing indentation conventions; no repository-wide
  reformat is required.
- `.tmp/`, `.pnpm-store/`, `outputs/` and `node_modules/` are ignored by Git/search
  and excluded from lint. Existing scratch data is never automatically deleted.
  Raw `find`/`grep` still require explicit exclusions.
- Test runs do not refresh tracked screenshots. For that explicit task use
  `npm run wordmark -- --docs` (or another browser script's `--docs`). Normal
  wordmark screenshots go to its temporary run directory.

## Known baseline failures

At this refactor's baseline, `npm run form` has three failures, reproduced from
the pre-refactor working-tree snapshot: the fixed knob count, the fixed section
list, and a 176-character pet hint exceeding the hint-length budget. These
assertions remain enabled; `check:all` is not claimed to be green. Fix the form
expectations/content as a separate product change rather than weakening checks
inside a structural refactor.
