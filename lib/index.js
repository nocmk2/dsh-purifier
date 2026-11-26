/**
 * Purifier — node half.
 *
 * Declares the knobs the browser half reads through the settings projection, so
 * they are edited in the app (Plugins → this bundle → Configure, and the
 * automatic settings page) instead of in `lib/client.js`. Beside them it
 * declares the one field that is not a knob — `logoText`, the sidebar wordmark —
 * which the same projection carries and the sidebar itself edits in place.
 *
 * The Config here is a hand-written Standard Schema, not a schemastery schema:
 * an out-of-tree bundle cannot resolve `@deepseek-ai/schemastery`, and the
 * things the Loader and the settings projection need from a Config are
 * structural. The Loader calls `Config['~standard'].validate`, and the settings
 * service rehydrates the form from `Config.toJSON()` — schemastery's own
 * descriptor format — with its own copy of schemastery. `meta.volatile` on each
 * field is what marks it live-editable: the form is built from the volatile
 * fields alone, and the browser half reads the accepted values back out. The
 * third reader is the schema inspector behind `--dump-config-schema`, which asks
 * for the `Symbol.for('schemastery')` mark; the Config carries it so a dump
 * reports these rows as a schema instead of `unsupported`, and the comment on
 * that mark below says why `vendor` cannot follow it.
 *
 * The import panel's other half lives beside this file rather than in it: the
 * formats are `lib/import/readers.js`, the log an import writes is
 * `lib/import/session.js`, and `lib/import/index.js` is the seam between them
 * and the one route below that the panel calls.
 */

import { readdirSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { read as readBoard } from './core/board.js'
import { importSession, listSources } from './import/index.js'
import { PET_DIR_URL, petKind, petManifest } from './pet-manifest.js'
import { watchWorkspaceOrder } from './workspace-order.js'

/**
 * How many sessions of each agent a listing carries. The panel shows one agent
 * at a time, and a page this size is more than a reader scrolls.
 */
const IMPORT_PAGE = 25

/**
 * Every knob: name, starting value, the bounds its form enforces, and the label
 * that form shows. The browser half falls back to the same defaults when no
 * settings provider is mounted.
 */
const FIELDS = [
  ['orbSpin', 4.6, 0, 8, 'Orb yaw rate in radians per second; one turn takes 2*pi / orbSpin seconds'],
  ['orbParticles', 15, 12, 200, 'Particles on the orb sphere'],
  ['glowEnabled', 1, 0, 1, 'The decorative light this bundle draws around running work, and the breath it takes; 1 draws it, 0 leaves only state: the shell’s state dot, a group glyph’s accent, and the rail folder’s own breath'],
  ['glowBreath', 4.6, 0.4, 12, 'Seconds per breath of the running row glow'],
  ['glowDrift', 29.8, 0, 60, 'Seconds for the glow gradient to travel its edge, or 0 to hold it still'],
  ['botRestYaw', 28.49, -60, 60, 'Degrees the bot gaze rests at before the pointer moves it, horizontally'],
  ['botRestPitch', 28.62, -60, 60, 'Degrees the bot gaze rests at before the pointer moves it, vertically'],
  ['botYaw', 26, 0, 60, 'Degrees the bot gaze turns toward the pointer, horizontally'],
  ['botPitch', 32, 0, 60, 'Degrees the bot gaze turns toward the pointer, vertically'],
  ['railWidth', 40, 32, 56, 'Width of the collapsed sidebar icon rail in pixels; the row box and its glyph grow with it, from the brand mark box at 32 to the shipped rail box at 48'],
  ['railMarks', 1, 0, 2, 'The character under each rail icon: 0 draws none, 1 only names that are one character already (CJK), 2 the initials of every label as well'],
  ['railCardNote', 1, 0, 1, 'A line on the rail’s hover card saying what that Session is working on, read from its own recent conversation by the model the composition already selects; 1 asks for it, 0 leaves the card to the title, the state and the folder'],
  ['railCardNoteMs', 8000, 1000, 20000, 'Deadline for one hover-card summary, in milliseconds; the card draws without it when it is reached'],
  ['caretEnabled', 1, 0, 1, 'The caret this bundle draws in the composer, in the form’s boxes and in the wordmark editor; 1 draws it, 0 leaves the caret the browser ships'],
  ['caretStyle', 0, 0, 2, 'Caret shape: 0 a bar, 1 a block as wide as the glyph it stands in front of, 2 an underscore at the foot of the line'],
  ['caretWidth', 2, 1, 8, 'Thickness of the bar and the underscore in pixels; a block takes the width of the glyph itself'],
  ['caretBlinkMs', 1060, 0, 3000, 'Milliseconds per blink of the caret, half on and half off; 0 holds it solid'],
  ['vimEnabled', 0, 0, 1, 'Vim keys over the whole shell; 1 on, 0 off'],
  ['vimAutoInsert', 1, 0, 1, 'Typing mode when the shell focuses a text field other than the composer'],
  ['vimSequenceMs', 900, 200, 3000, 'Milliseconds a two-key command such as gg waits for its second key'],
  ['completeEnabled', 1, 0, 1, 'Complete the composer draft with the model after a pause; 1 on, 0 off'],
  ['completeDelayMs', 1000, 200, 5000, 'Milliseconds the draft must stand still before the model is asked'],
  ['completeMinChars', 4, 1, 40, 'Shortest draft the completion asks about, in characters'],
  ['completeMaxChars', 80, 16, 240, 'Longest continuation the model may contribute, in characters'],
  ['completeMaxTokens', 48, 8, 256, 'Token ceiling for one completion call'],
  ['completeTimeoutMs', 5000, 500, 20000, 'Deadline for one completion call, in milliseconds'],
  ['nextEnabled', 1, 0, 1, 'Three things to say next, on a tab at the composer’s edge when a turn ends or a Session is opened after one: press Tab to open them, Enter to put one in the draft; 1 offers them, 0 takes the tab away'],
  ['sideEnabled', 1, 0, 1, 'The /side command: cut a side conversation from this one, ask a question there under guardrails that keep it to inspection, and open it in a pane of the right column beside the conversation it came from — closing that tab puts the fork away; 1 on, 0 off'],
  ['cmdEnabled', 1, 0, 1, 'The ! command line in the composer: a draft whose first character is ! is run in the Session’s own workspace instead of being sent to the model; 1 on, 0 off'],
  ['cmdTimeoutMs', 20000, 1000, 120000, 'Deadline for one ! command, in milliseconds; the command is stopped when it is reached, and the console says so'],
  ['cmdMaxChars', 8000, 500, 60000, 'Longest output one ! command may show, in characters per stream; the console says when the knob cut it'],
  ['viewRail', 1, 0, 2, 'Where the session head’s view switcher stands: 0 leaves it in the shell’s own second row, 1 hangs it as a rail on the conversation column’s leading edge, 2 the same rail on its trailing edge'],
  ['notifyEnabled', 1, 0, 1, 'System notifications while this window is not in front: a Session that finished, or one waiting on an approval or a question; click one to open its Session; 1 on, 0 off'],
  ['explainEnabled', 1, 0, 1, 'One sentence under a command waiting for approval, saying what it will do and what it changes, asked of the model the composition already selects; 1 on, 0 off'],
  ['yoloEnabled', 0, 0, 1, 'Answer ask_user_question without asking: the option the tool recommended, or the first it offered, is chosen for the reader and the agent continues; 1 on, 0 off, and the reader is asked as usual'],
  ['coreBoardEnabled', 1, 0, 1, 'The purifier core board in the session head: the plan a core run is executing, each node’s state, and the verifier’s verdict; 1 shows it, 0 takes it away'],
  ['importEnabled', 1, 0, 1, 'The import panel at the foot of this bundle’s configuration page: read a session another coding agent kept on this machine and open it here as a Session of this harness; 1 shows the panel, 0 takes it away'],
  ['importMaxMessages', 60, 4, 400, 'How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused'],
  ['flowEnabled', 1, 0, 1, 'The strip down the right-hand edge of the composer while a turn runs: the run’s light is drawn on it and a press on it stops the turn; an idle composer keeps the shell’s own send button. 1 draws it and stands the shell’s stop button down while it is up, 0 leaves the shell’s controls and the running line after the transcript'],
  ['flowDrift', 2.4, 0, 12, 'Seconds for the composer’s flow light to sweep the edge once, or 0 to hold the light still while a turn runs'],
  ['fleetEnabled', 1, 0, 1, 'The Fleet door in the right sidebar’s start page: the Fleet view dsh-context registers in the conversation, mounted as a panel of that column and opened beside the chat; 1 lists it and opens it, 0 leaves the column the doors the shell ships'],
  ['petEnabled', 0, 0, 1, 'The IP pet in the corner of the page: a transparent animation that idles, breathes and reacts to a press; 1 stands it there, 0 leaves the page without it'],
  ['petSize', 190, 96, 384, 'Width of the pet in pixels; its height follows the animation’s own 16:9 frame, and the corner it stands in keeps a fixed inset'],
]

/**
 * The one field that is not a knob: name, starting value, the length its form
 * enforces, and the label that form shows. It is declared apart from `FIELDS`
 * because it is read and written by a different path. The knobs are numbers a
 * slider moves and the browser half clamps; this is a line of text, typed in
 * place on the sidebar and stored here, so the browser half sanitizes it with
 * its own copy of the rule below rather than clamping it against a range.
 *
 * It is `volatile` like every knob, which is what makes the settings service
 * project it to the browser at all — and the projection is the only thing the
 * in-place editor can write through.
 */
const STRING_FIELDS = [
  ['logoText', 'PURIFIER', 32, 'The wordmark drawn to the right of the sidebar mark; type it in place on the sidebar (double-click the text), and this field is where it is stored'],
]

/** The wordmark's length ceiling, shared by the field's bounds and the fold. */
const MAX_TEXT = STRING_FIELDS[0][2]

/**
 * One field, in the shape the settings projection reads. It duck-types every
 * Config before it rehydrates: `volatileForm` tests `meta.volatile`, then
 * `type`, then walks `dict`, and turns each live field into a real schema with
 * `new z(field.toJSON())`. So a field needs `meta` with `volatile`, a type, and
 * `toJSON` — nothing else.
 *
 * The descriptor carries a COPY of the meta. Schemastery's rehydration keeps the
 * object it is handed and the settings service then walks the result deleting
 * `meta.volatile`; handing out this object itself would let the first describe
 * strip the flag from the declaration, after which the form has no live fields
 * and the namespace disappears from every later projection.
 *
 * `min`/`max` are the bounds the field's own type validates against: for a
 * number the range its input enforces, for a string 0 and the length ceiling.
 * @param type - the JSON type of the field.
 * @param value - starting value.
 * @param min - lower bound the form enforces, or 0 for a string.
 * @param max - upper bound the form enforces, or the length ceiling for a string.
 * @param description - the form's label for the field.
 * @returns the field.
 */
function field(type, value, min, max, description) {
  const meta = { min, max, default: value, description, volatile: true }
  return { meta, type, toJSON: () => ({ type, meta: { ...meta } }) }
}

/**
 * The wordmark as the host stores it: one line, no control characters, no run
 * of whitespace, at most `MAX_TEXT` characters.
 *
 * The browser half carries its own copy of this rule, because it cannot read a
 * Config — a page may mount this bundle with no settings provider at all, and
 * it sanitizes what a user typed before it writes anything. The two have to
 * agree: a value this function would fold differently from the browser half's
 * is a value that changes shape on the way back through the projection.
 * @param raw - what the profile patch, or a write, carried.
 * @returns the accepted wordmark.
 */
function sanitizeText(raw) {
  return String(raw)
    // Control characters become the separator they stand for rather than
    // vanishing: a newline the user typed between two words is a space, and
    // dropping it would run the words together.
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT)
}

/**
 * schemastery's descriptor for the whole object: one ref per field, then the
 * object that names them. Field order is the form's row order — the knobs
 * first, the wordmark last, so the automatic settings page reads the way the
 * Configure form does.
 * @returns the JSON a schemastery consumer can rehydrate.
 */
function descriptor() {
  const refs = {}
  const dict = {}
  FIELDS.forEach(([name, value, min, max, description], index) => {
    const ref = String(index + 1)
    refs[ref] = { type: 'number', meta: { min, max, default: value, description, volatile: true } }
    dict[name] = index + 1
  })
  STRING_FIELDS.forEach(([name, value, max, description], index) => {
    const ref = String(FIELDS.length + index + 1)
    refs[ref] = { type: 'string', meta: { min: 0, max, default: value, description, volatile: true } }
    dict[name] = FIELDS.length + index + 1
  })
  const uid = FIELDS.length + STRING_FIELDS.length + 1
  refs[String(uid)] = { type: 'object', meta: { default: {} }, dict }
  return { uid, refs }
}

/**
 * Accept configured values, clamped to the declared bounds. A value that is
 * missing or unusable falls back to its default rather than failing the plugin:
 * a mistyped knob should not take the sidebar's styling down with it.
 *
 * The wordmark is the one exception, and it is deliberate. A knob's default is
 * always a usable value, so falling back to it costs nothing; the wordmark's
 * default is a word, and an emptied field is a legitimate state — the user
 * cleared the text. A string that is not a string is therefore DROPPED rather
 * than defaulted, so "cleared" stays distinguishable from "never set": absent
 * means the browser half keeps what it has, empty means the wordmark is gone.
 * @param value - raw config from the profile patch.
 * @returns every knob, accepted, and the wordmark when one was carried.
 */
function accept(value) {
  const input = value !== null && typeof value === 'object' ? value : {}
  const accepted = {}
  for (const [name, fallback, min, max] of FIELDS) {
    const raw = input[name]
    const number = typeof raw === 'number' ? raw : Number(raw)
    accepted[name] = Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
  }
  for (const [name] of STRING_FIELDS) {
    if (typeof input[name] === 'string') accepted[name] = sanitizeText(input[name])
  }
  return accepted
}

/** Config for the Loader and the settings form. */
export const Config = {
  /** Read by `volatileForm` before it looks at the type. */
  meta: {},
  type: 'object',
  /** One entry per field; every one is live-editable. */
  dict: {
    ...Object.fromEntries(FIELDS.map(([name, value, min, max, description]) => [
      name,
      field('number', value, min, max, description),
    ])),
    ...Object.fromEntries(STRING_FIELDS.map(([name, value, max, description]) => [
      name,
      field('string', value, 0, max, description),
    ])),
  },
  toJSON: descriptor,
  /**
   * The mark the Loader's schema inspector looks for, and the reason it is here
   * rather than on its own: `dsh-app-boot`'s isNativeConfigSchema reads
   * `Reflect.get(Config, Symbol.for('schemastery')) === true` beside `type` and
   * `meta`, and a row that fails it is reported `unsupported`, which turns the
   * whole `--dump-config-schema` run into an error. The inspection is a dump
   * path, so this costs the running composition nothing; it only stops a defect
   * of this Config from being read as a defect of the host.
   *
   * It is a global symbol on purpose — no `@deepseek-ai/schemastery` import is
   * needed, which matters because an out-of-tree bundle cannot resolve that
   * package. And note what is NOT done here: `~standard.vendor` stays
   * `'dsh-purifier'` on purpose. The Loader's volatile fast path keys on
   * `vendor === 'schemastery'`; claiming it would make every knob edit take that
   * path, where `_commitVolatile` finds no volatile references (`accept()`
   * returns plain numbers) and returns success without applying anything — a
   * silent no-op, worse than the remount that happens today.
   */
  [Symbol.for('schemastery')]: true,
  '~standard': {
    version: 1,
    vendor: 'dsh-purifier',
    validate: (value) => ({ value: accept(value) }),
  },
}

/* ------------------------------------------------------------- the completion */

/**
 * The route the browser half asks for a continuation on. The page is served
 * from the same origin, so the ghost asks with an ordinary fetch, and the
 * composition's trust fence — not this package — decides who is answered.
 */
const COMPLETE_PATH = '/purifier/complete'

/** Ceiling on one request body. A draft is a message, not a document. */
const MAX_BODY_BYTES = 16 * 1024

/**
 * The shape a Session id has to have to be looked up: a name the shell minted,
 * not a path. It is not what keeps a Session private — the trust fence and the
 * shell's own visibility rules are — it is what keeps a name out of a lookup
 * that never could have matched.
 */
const SESSION_ID = /^[A-Za-z0-9._:+-]{1,200}$/

/**
 * What the model is told, once per call. The draft itself arrives JSON-framed
 * under its own key, so no line of it can pass for an instruction; the empty
 * answer is named as an outcome rather than left to be inferred, because a
 * draft that already reads as a message is the common case and a model that
 * guesses instead of stopping would put words in the writer's mouth.
 */
const COMPLETE_SYSTEM = [
  'You are the autocomplete of the message box inside an AI coding assistant.',
  'Continue the draft from exactly where it stops, and reply with the continuation alone.',
  'Never repeat the draft, never explain it, never quote it, never label it, never wrap it in quotes.',
  'One short line, at most a dozen words, in the language the draft is written in.',
  'Reply with nothing at all when the draft already reads as a complete message.',
].join('\n')

/** A continuation the model wrapped in quotes, which is packaging, not the text. */
const QUOTE_PAIR = /^(["'`])([\s\S]*)\1$/

/**
 * The continuation as the composer should receive it: one line, joined to the
 * draft the way the model spaced it, and never an echo of what is written
 * already — a model that answers with the draft, whole or as its tail, is not
 * continuing it.
 * @param draft - the draft that was sent.
 * @param raw - what the model produced.
 * @param limit - the character ceiling the knob declares.
 * @returns the continuation, or the empty string when there is nothing to draw.
 */
function polish(draft, raw, limit) {
  const line = raw.split('\n', 1)[0]
  const unwrapped = line.replace(QUOTE_PAIR, '$2').replace(/[\u0000-\u001f\u007f]/g, ' ')
  const spaced = /^\s/.test(unwrapped)
  let text = unwrapped.replace(/^\s+/, '').trimEnd()
  if (text === '') return ''
  if (text.length <= draft.length && draft.toLowerCase().endsWith(text.toLowerCase())) return ''
  if (text.length > limit) {
    const edge = text.lastIndexOf(' ', limit)
    text = (edge > limit * 0.6 ? text.slice(0, edge) : text.slice(0, limit)).trimEnd()
  }
  if (text === '') return ''
  // The space the model led with is the space it wants between the two; a draft
  // that already ends in whitespace does not need a second one.
  return spaced && !/\s$/.test(draft) ? ` ${text}` : text
}

/**
 * Say one line about a completion that did not arrive. The host's logger is
 * optional the way everything else here is: a composition that mounts this row
 * without one still answers, it simply answers quietly.
 * @param ctx - the plugin context.
 * @param message - the line to log.
 */
function warn(ctx, message) {
  try {
    ctx.logger?.warn?.(`purifier: ${message}`)
  } catch {
    // A logger that refuses a line is not a reason to fail a request.
  }
}

/**
 * One failure, as a line: the stream protocol's own code and message when it
 * named them, and whatever the throw carried when it did not.
 * @param failure - the error or the stream's failure payload.
 * @returns the line.
 */
function describe(failure) {
  if (failure === null || typeof failure !== 'object') return String(failure)
  const code = typeof failure.code === 'string' ? failure.code : ''
  const message = typeof failure.message === 'string' ? failure.message : String(failure)
  return code === '' ? message : `${code}: ${message}`
}

/**
 * One continuation, from the model the composition already selects.
 *
 * The route is that selection rather than a knob: a bundle naming its own
 * provider would be a second place to change when the user moves models, and
 * this is an auxiliary call about the same conversation. Sampling is left at
 * the adapter's defaults except for the three things a completion must bound —
 * the tokens it may spend, the line it may take, and the time it may take.
 * @param ctx - the plugin context.
 * @param knobs - the accepted knobs.
 * @param draft - the draft to continue.
 * @param abandoned - aborted when the browser half stops waiting for this call.
 * @returns the continuation and the model-free reason it is what it is.
 */
async function continuation(ctx, knobs, draft, abandoned) {
  if (knobs.completeEnabled !== 1) return { completion: '', reason: 'off' }
  const llm = ctx.get('llm', false)
  if (llm === undefined || llm === null || typeof llm.stream !== 'function') {
    return { completion: '', reason: 'unavailable' }
  }
  const selection = ctx.get('agentDefaultModel', false)?.currentSelection?.()
  if (selection === undefined || selection === null || typeof selection.provider !== 'string') {
    return { completion: '', reason: 'no-route' }
  }
  const deadline = AbortSignal.timeout(knobs.completeTimeoutMs)
  let raw = ''
  let finish = null
  try {
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      system: COMPLETE_SYSTEM,
      messages: [{
        role: 'user',
        content: [{ type: 'text', text: `Continue this draft:\n${JSON.stringify(draft)}` }],
      }],
      maxTokens: knobs.completeMaxTokens,
      stop: ['\n'],
      signal: AbortSignal.any([deadline, abandoned.signal]),
    })
    for await (const chunk of stream) {
      if (chunk === null || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') raw += chunk.text
      else if (chunk.type === 'finish') finish = chunk.reason
    }
  } catch (error) {
    // A throw here is a failure the stream protocol did not name. There is
    // nothing to draw either way, and the draft is not waiting on this — but a
    // completion that stops arriving is worth a line in the host's log, because
    // the browser half has nowhere to put it.
    warn(ctx, `completion call failed — ${describe(error)}`)
    return { completion: '', reason: 'error' }
  }
  const kind = finish !== null && typeof finish.kind === 'string' ? finish.kind : 'stop'
  if (kind === 'error' || kind === 'aborted') {
    // An abort is the ordinary way a completion ends: the reader typed on, or
    // the deadline named itself. Only a failure is worth the host's log.
    if (kind === 'error' && !deadline.aborted) {
      const failure = finish !== null && finish.failure !== null && typeof finish.failure === 'object' ? finish.failure : {}
      warn(ctx, `completion call ended error — ${describe(failure)}`)
    }
    return { completion: '', reason: deadline.aborted ? 'timeout' : kind }
  }
  // A ceiling is not a failure: the continuation stops mid-thought, which is
  // still a continuation, and `polish` drops the word the ceiling cut in half.
  if (kind !== 'stop' && kind !== 'max-tokens') return { completion: '', reason: kind }
  const completion = polish(draft, raw, knobs.completeMaxChars)
  return { completion, reason: completion === '' ? 'empty' : 'ok' }
}

/**
 * Answer one completion with JSON.
 * @param response - the response to answer on.
 * @param status - the status code.
 * @param value - the body, serialized as JSON.
 */
function sendJson(response, status, value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8')
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('content-length', String(body.byteLength))
  // A draft is the user's text on its way out; nothing may keep a copy.
  response.setHeader('cache-control', 'no-store')
  response.end(body)
}

/**
 * Read a request body, refusing one that is larger than the ceiling. The
 * remainder is drained before the refusal so the answer is a response rather
 * than a socket cut.
 * @param request - the incoming request.
 * @param ceiling - the most bytes this route will carry.
 * @returns the body text, or null when it is too large.
 */
async function readBody(request, ceiling = MAX_BODY_BYTES) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.byteLength
    if (size > ceiling) {
      request.resume()
      return null
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size).toString('utf8')
}

/**
 * Answer one request with a continuation of the draft it carries.
 *
 * The fence comes first: this route reads what the user typed, so it stands
 * behind the same Host/Origin and cookie gate the shell's own API does, and a
 * request that fails it is answered with the fence's status and nothing else.
 * Every other refusal is a 200 with an empty continuation and the reason, so
 * the browser half has one shape to read and the reason is visible in the log
 * rather than in a status the ghost would have to interpret.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function completeRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { completion: '', reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { completion: '', reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { completion: '', reason: 'too-large' })
    return
  }
  let draft = null
  try {
    const parsed = JSON.parse(body)
    if (parsed !== null && typeof parsed === 'object' && typeof parsed.draft === 'string') draft = parsed.draft
  } catch {
    // Swallowed: a body that is not JSON is exactly the null draft below.
    draft = null
  }
  if (draft === null) {
    sendJson(response, 400, { completion: '', reason: 'bad-request' })
    return
  }
  // The browser half aborts its fetch when the draft moves on; that closes this
  // connection, and a model call with no reader left has nothing to answer.
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  const answer = await continuation(ctx, knobs, draft, abandoned)
  if (response.writableEnded || response.destroyed) return
  sendJson(response, 200, answer)
}

/* --------------------------------------------------------- the approval note */

/**
 * The route the approval card asks for its one sentence on. Same origin, same
 * fence, same model as the completion: an auxiliary call about the conversation
 * the reader is in, on the model the composition already selects.
 */
const EXPLAIN_PATH = '/purifier/explain'

/** The most of one command the note will be asked about. */
const EXPLAIN_MAX_COMMAND = 8 * 1024

/** Token ceiling for one note: one sentence, with room for a long path in it. */
const EXPLAIN_MAX_TOKENS = 120

/** Deadline for one note. The card is usable without it, so it is not waited on long. */
const EXPLAIN_TIMEOUT_MS = 8000

/** The longest note drawn; a model that runs on is cut between words. */
const EXPLAIN_MAX_CHARS = 280

/**
 * What the model is told, once per note. The command arrives JSON-framed under
 * its own key, so no line of it can pass for an instruction — a command is the
 * one thing on this card most likely to have been written by someone else. The
 * sentence leads with what cannot be undone, because that is what an approval
 * is for.
 * @param language - `zh` or `en`, the language the shell is read in.
 * @returns the system text.
 */
function explainSystem(language) {
  return [
    'You explain a shell command that an AI coding assistant wants to run and that is waiting for the user’s approval.',
    'Say in one sentence, at most thirty words, what the command will do and what it changes: files written, moved or deleted, packages installed, network access, processes stopped, history rewritten.',
    'If anything it does is destructive or cannot be undone, say that first.',
    'If it only reads and changes nothing, say so.',
    'Reply with the sentence alone: no preamble, no quotes, no markdown.',
    language === 'zh' ? 'Write the sentence in Simplified Chinese.' : 'Write the sentence in English.',
  ].join('\n')
}

/**
 * The note as the card should draw it: one line, unquoted, whitespace folded,
 * and cut between words at the ceiling.
 * @param raw - what the model produced.
 * @returns the note, or the empty string when there is nothing to draw.
 */
function polishNote(raw) {
  let text = raw.split('\n').map(line => line.trim()).filter(line => line !== '')[0] ?? ''
  text = text.replace(QUOTE_PAIR, '$2').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length > EXPLAIN_MAX_CHARS) {
    const edge = text.lastIndexOf(' ', EXPLAIN_MAX_CHARS)
    text = `${(edge > EXPLAIN_MAX_CHARS * 0.6 ? text.slice(0, edge) : text.slice(0, EXPLAIN_MAX_CHARS)).trimEnd()}…`
  }
  return text
}

/**
 * One note, from the model the composition already selects.
 * @param ctx - the plugin context.
 * @param knobs - the accepted knobs.
 * @param request - the command, the tool that asked, and the reader's language.
 * @param abandoned - aborted when the card stops waiting for this note.
 * @returns the note and the model-free reason it is what it is.
 */
async function explanation(ctx, knobs, request, abandoned) {
  if (knobs.explainEnabled !== 1) return { explanation: '', reason: 'off' }
  const llm = ctx.get('llm', false)
  if (llm === undefined || llm === null || typeof llm.stream !== 'function') return { explanation: '', reason: 'unavailable' }
  const selection = ctx.get('agentDefaultModel', false)?.currentSelection?.()
  if (selection === undefined || selection === null || typeof selection.provider !== 'string') return { explanation: '', reason: 'no-route' }
  const deadline = AbortSignal.timeout(EXPLAIN_TIMEOUT_MS)
  let raw = ''
  let finish = null
  try {
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      system: explainSystem(request.language),
      messages: [{
        role: 'user',
        content: [{ type: 'text', text: `Command waiting for approval:\n${JSON.stringify({ tool: request.tool, command: request.command })}` }],
      }],
      maxTokens: EXPLAIN_MAX_TOKENS,
      signal: AbortSignal.any([deadline, abandoned.signal]),
    })
    for await (const chunk of stream) {
      if (chunk === null || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') raw += chunk.text
      else if (chunk.type === 'finish') finish = chunk.reason
    }
  } catch (error) {
    warn(ctx, `approval note call failed — ${describe(error)}`)
    return { explanation: '', reason: 'error' }
  }
  const kind = finish !== null && typeof finish.kind === 'string' ? finish.kind : 'stop'
  if (kind === 'error' || kind === 'aborted') {
    if (kind === 'error' && !deadline.aborted) {
      const failure = finish !== null && finish.failure !== null && typeof finish.failure === 'object' ? finish.failure : {}
      warn(ctx, `approval note call ended error — ${describe(failure)}`)
    }
    return { explanation: '', reason: deadline.aborted ? 'timeout' : kind }
  }
  if (kind !== 'stop' && kind !== 'max-tokens') return { explanation: '', reason: kind }
  const text = polishNote(raw)
  return { explanation: text, reason: text === '' ? 'empty' : 'ok' }
}

/**
 * Answer one approval note.
 *
 * The fence comes first: this route sends a command the agent wants to run to a
 * model, so it stands behind the same gate as the shell's own API. Every other
 * refusal is a 200 with an empty note and the reason, the completion's shape, so
 * the card has one answer to read and a missing note is never an error on it.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function explainRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { explanation: '', reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { explanation: '', reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { explanation: '', reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  const command = parsed !== null && typeof parsed === 'object' && typeof parsed.command === 'string' ? parsed.command.trim() : ''
  if (command === '' || command.length > EXPLAIN_MAX_COMMAND) {
    sendJson(response, 400, { explanation: '', reason: 'bad-request' })
    return
  }
  const tool = typeof parsed.tool === 'string' ? parsed.tool.slice(0, 64) : ''
  const language = parsed.language === 'zh' ? 'zh' : 'en'
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  const answer = await explanation(ctx, knobs, { command, tool, language }, abandoned)
  if (response.writableEnded || response.destroyed) return
  sendJson(response, 200, answer)
}

/* ------------------------------------------------------------- the rail brief */

/**
 * The route the rail's hover card asks its one line on.
 *
 * A tile in the collapsed rail is one character, so the card behind it is where
 * the rest of the Session has to be reachable: the title, the state and the
 * folder are the list's own facts and the browser half reads them straight off
 * the store, but *what this Session is actually about* is in its conversation
 * and nowhere else. That is the one thing left, and it is the host's to read:
 * the transcript's events live behind the persistence seam, and the sentence is
 * a model call on the composition's own selection.
 *
 * The conversation is read fresh per hover rather than projected, for the same
 * reason the approval note is: this is an auxiliary call about one Session at
 * one moment, and a standing subscription to every Session's transcript to
 * answer a card the reader may never open is not a trade worth making. The card
 * caches the answer on its own side.
 */
const BRIEF_PATH = '/purifier/brief'

/**
 * How many of the newest messages the brief is written from. A card says what
 * the Session is doing now, and the tail of a long conversation is what says
 * that; the head is what the title already covers.
 */
const BRIEF_MESSAGES = 24

/** The most of one message the brief carries, in characters. */
const BRIEF_MESSAGE_CHARS = 1200

/** The most conversation, in characters, one brief is written from. */
const BRIEF_MAX_CHARS = 12 * 1024

/** Token ceiling for one brief: a line or two, with room for a path in it. */
const BRIEF_MAX_TOKENS = 160

/** The longest brief drawn; a model that runs on is cut between words. */
const BRIEF_MAX_NOTE = 240

/**
 * The event types the brief is written from — the two that carry what was
 * *said*, rather than what was done. Tool calls and results are deliberately
 * left out: they are most of a transcript's bytes, they are the least of its
 * meaning, and a summary of them is a summary of the summary.
 */
const BRIEF_KINDS = new Set(['user/message', 'assistant/message'])

/**
 * One message's text, out of the content blocks the event carries. Reasoning is
 * dropped — it is the model's scratch paper, not the conversation — and so is
 * everything that is not text.
 * @param content - the event's content blocks.
 * @returns the text, or the empty string.
 */
function briefText(content) {
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block === null || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') parts.push(block.text)
  }
  return parts.join('\n').trim()
}

/**
 * The conversation as the brief reads it: the newest `BRIEF_MESSAGES` things
 * said, oldest first, flattened to `speaker: text` lines and cut to the byte
 * ceiling.
 *
 * The events arrive in `seq` order and the tail is what a card is about, so the
 * slice is taken from the end. A message longer than `BRIEF_MESSAGE_CHARS` is
 * cut at its own tail rather than dropped, because a long paste is usually the
 * thing being asked about; a whole conversation over `BRIEF_MAX_CHARS` keeps
 * its newest lines for the same reason.
 * @param events - the Session's committed events, oldest first.
 * @returns the transcript, oldest first, one line per message.
 */
function briefTranscript(events) {
  const said = []
  for (const event of events) {
    if (event === null || typeof event !== 'object' || !BRIEF_KINDS.has(event.type)) continue
    const data = event.data
    if (data === null || typeof data !== 'object') continue
    const message = event.type === 'user/message' ? data : data.message
    if (message === null || typeof message !== 'object') continue
    const text = briefText(message.content)
    if (text === '') continue
    said.push(`${event.type === 'user/message' ? 'user' : 'assistant'}: ${text.length > BRIEF_MESSAGE_CHARS ? `${text.slice(0, BRIEF_MESSAGE_CHARS)}…` : text}`)
  }
  const tail = said.slice(-BRIEF_MESSAGES)
  let total = 0
  const kept = []
  for (let index = tail.length - 1; index >= 0; index -= 1) {
    total += tail[index].length
    if (total > BRIEF_MAX_CHARS && kept.length > 0) break
    kept.unshift(tail[index])
  }
  return kept.join('\n\n')
}

/**
 * What the model is told, once per brief. The transcript arrives JSON-framed
 * under its own key, so no line of it can pass for an instruction — a
 * conversation is the one thing here written by someone else, and it is full of
 * things that look like orders.
 * @param language - `zh` or `en`, the language the shell is read in.
 * @returns the system text.
 */
function briefSystem(language) {
  return [
    'You read the tail of one conversation between a user and an AI coding assistant, and say what that session is about.',
    'Write one or two sentences, at most forty words: what the user is trying to get done, and where it stands now.',
    'Describe the session, never address the reader and never continue the conversation.',
    'Say what is being worked on and what the state of it is; do not list the messages, do not quote them, and do not mention tools or files unless they are what the session is about.',
    'Reply with the sentence alone: no preamble, no quotes, no markdown, no labels.',
    language === 'zh' ? 'Write it in Simplified Chinese.' : 'Write it in English.',
  ].join('\n')
}

/**
 * The brief as the card should draw it: one paragraph, unquoted, whitespace
 * folded, and cut between words at the ceiling.
 * @param raw - what the model produced.
 * @returns the brief, or the empty string when there is nothing to draw.
 */
function polishBrief(raw) {
  let text = raw.split('\n').map(line => line.trim()).filter(line => line !== '').join(' ')
  text = text.replace(QUOTE_PAIR, '$2').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length > BRIEF_MAX_NOTE) {
    const edge = text.lastIndexOf(' ', BRIEF_MAX_NOTE)
    text = `${(edge > BRIEF_MAX_NOTE * 0.6 ? text.slice(0, edge) : text.slice(0, BRIEF_MAX_NOTE)).trimEnd()}…`
  }
  return text
}

/**
 * One Session's committed events, as every route here reads them.
 *
 * The service is `sessionQuery`, and what it offers is an observation:
 * `observeSession` hands back a lease over a live or a prepared log, whose
 * `events` are the committed ones at the cut the lease was taken. `read` — the
 * name these routes used to ask for — is not a method the service has, and a
 * lookup that guards `typeof query.read !== 'function'` therefore answered "no
 * conversation" for every Session it was ever handed: a failure shaped exactly
 * like a Session with nothing in it. `readSession` stands behind the lease for a
 * shell that offers only the whole-log form.
 *
 * A profile without the service, or one whose Session is not visible to it,
 * answers with no events rather than a failure: every caller here has something
 * else to draw either way.
 * @param ctx - the plugin context.
 * @param sessionId - the Session to read.
 * @param signal - aborted when the reader stops waiting.
 * @returns the events, oldest first, or an empty list when nothing can be read.
 */
async function sessionEvents(ctx, sessionId, signal) {
  const query = ctx.get('sessionQuery', false)
  if (query === null || query === undefined) return []
  if (typeof query.observeSession === 'function') {
    const observation = await query.observeSession(sessionId, { signal, projectionMode: 'none' })
    try {
      const events = observation?.events
      return Array.isArray(events) ? events : []
    } finally {
      // The lease pins a prepared log in the service's own cache until it is let
      // go, and this read runs once a turn rather than once a session.
      if (typeof observation?.[Symbol.dispose] === 'function') observation[Symbol.dispose]()
    }
  }
  if (typeof query.readSession === 'function') {
    const observation = await query.readSession(sessionId)
    const events = observation?.events
    return Array.isArray(events) ? events : []
  }
  return []
}

/**
 * The tail of one Session's conversation, as the brief reads it.
 *
 * A live Session is read from the attached Session the same way a cold one is
 * read from its log — through `sessionQuery`, which prefers the live graph and
 * falls back to persistence — so a Session the reader is in right now and one
 * from last week take the same path.
 * @param ctx - the plugin context.
 * @param sessionId - the Session to read.
 * @param signal - aborted when the card stops waiting.
 * @returns the transcript, or the empty string.
 */
async function briefRead(ctx, sessionId, signal) {
  return briefTranscript(await sessionEvents(ctx, sessionId, signal))
}

/**
 * One brief, from the model the composition already selects.
 * @param ctx - the plugin context.
 * @param knobs - the accepted knobs.
 * @param sessionId - the Session the card is drawn for.
 * @param language - `zh` or `en`, the language the shell is read in.
 * @param abandoned - aborted when the card stops waiting for this brief.
 * @returns the brief and the model-free reason it is what it is.
 */
async function brief(ctx, knobs, sessionId, language, abandoned) {
  if (knobs.railCardNote !== 1) return { brief: '', reason: 'off' }
  let transcript = ''
  try {
    transcript = await briefRead(ctx, sessionId, abandoned.signal)
  } catch (error) {
    warn(ctx, `the hover-card summary could not read the conversation — ${describe(error)}`)
    return { brief: '', reason: 'unreadable' }
  }
  if (transcript === '') return { brief: '', reason: 'empty' }
  const llm = ctx.get('llm', false)
  if (llm === undefined || llm === null || typeof llm.stream !== 'function') return { brief: '', reason: 'unavailable' }
  const selection = ctx.get('agentDefaultModel', false)?.currentSelection?.()
  if (selection === undefined || selection === null || typeof selection.provider !== 'string') return { brief: '', reason: 'no-route' }
  const deadline = AbortSignal.timeout(knobs.railCardNoteMs)
  let raw = ''
  let finish = null
  try {
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      system: briefSystem(language),
      messages: [{
        role: 'user',
        content: [{ type: 'text', text: `The tail of the conversation:\n${JSON.stringify(transcript)}` }],
      }],
      maxTokens: BRIEF_MAX_TOKENS,
      signal: AbortSignal.any([deadline, abandoned.signal]),
    })
    for await (const chunk of stream) {
      if (chunk === null || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') raw += chunk.text
      else if (chunk.type === 'finish') finish = chunk.reason
    }
  } catch (error) {
    warn(ctx, `hover-card summary call failed — ${describe(error)}`)
    return { brief: '', reason: 'error' }
  }
  const kind = finish !== null && typeof finish.kind === 'string' ? finish.kind : 'stop'
  if (kind === 'error' || kind === 'aborted') {
    if (kind === 'error' && !deadline.aborted) {
      const failure = finish !== null && finish.failure !== null && typeof finish.failure === 'object' ? finish.failure : {}
      warn(ctx, `hover-card summary call ended error — ${describe(failure)}`)
    }
    return { brief: '', reason: deadline.aborted ? 'timeout' : kind }
  }
  if (kind !== 'stop' && kind !== 'max-tokens') return { brief: '', reason: kind }
  const text = polishBrief(raw)
  return { brief: text, reason: text === '' ? 'empty' : 'ok' }
}

/**
 * Answer one brief.
 *
 * The fence comes first: this route reads a conversation and sends part of it
 * to a model, so it stands behind the same gate as the shell's own API. Every
 * other refusal is a 200 with an empty brief and the reason, so the card has
 * one answer to read and a missing line is never an error on it.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function briefRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { brief: '', reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { brief: '', reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { brief: '', reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  const session = parsed !== null && typeof parsed === 'object' && typeof parsed.session === 'string' && SESSION_ID.test(parsed.session)
    ? parsed.session
    : null
  if (session === null) {
    sendJson(response, 400, { brief: '', reason: 'bad-session' })
    return
  }
  const language = parsed.language === 'zh' ? 'zh' : 'en'
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  const answer = await brief(ctx, knobs, session, language, abandoned)
  if (response.writableEnded || response.destroyed) return
  sendJson(response, 200, answer)
}

/* ------------------------------------------------------------- the rail last */

/**
 * The route the rail asks for the last assistant line of several visible
 * Sessions at once. One request per panel scroll is the point: the Session
 * metadata carries no message text, so each row otherwise owns a log read and a
 * network turn, and a folder of ninety Sessions would pay both ninety times.
 *
 * It is a read-through cache, not a second store. A missing key or an
 * `updatedAt` that does not match the summary is a miss and is read again; a
 * deleted log is a `missing` result rather than an empty answer, so the row can
 * tell "the assistant has not said anything" from "the log is gone".
 */
const LAST_PATH = '/purifier/last'

/** The most Sessions one batch may name; the panel shows far fewer at once. */
const LAST_BATCH_MAX = 24

/** The longest last line a row draws, in characters. */
const LAST_CHARS = 160

/** How long one Session's read may take before that item is reported timed out. */
const LAST_TIMEOUT_MS = 2000

/** A ceiling on the whole batch, so one slow worker cannot pin the response. */
const LAST_BATCH_MS = 8000

/** How long a successful answer is reused; the key already carries `updatedAt`. */
const LAST_CACHE_MAX = 256

/** How long a missing or failed answer is kept before the row may ask again. */
const LAST_MISSING_TTL_MS = 30_000
const LAST_ERROR_TTL_MS = 5_000

/** The answers, by `id` and the summary stamp that asked for them. */
const LAST_CACHE = new Map()

/**
 * One Session's last assistant text, flattened to one line and cut to the
 * row's width. A message with no text (a tool call, a reasoning-only turn) is
 * passed over; the last thing the assistant actually said is what a row means.
 * @param events - the Session's committed events, oldest first.
 * @returns the line, or the empty string when the assistant said nothing.
 */
function lastPlain(text) {
  return text
    .replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, ' $1 ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * One Session's last assistant text, flattened to one plain line and cut to
 * the row's width. Markdown emphasis, code ticks and link syntax are packaging
 * around the sentence, not the sentence: the row draws prose, so the markers
 * are taken out rather than displayed.
 * @param events - the Session's committed events, oldest first.
 * @returns the line, or the empty string when the assistant said nothing.
 */
function lastAssistantText(events) {
  for (let at = events.length - 1; at >= 0; at -= 1) {
    const event = events[at]
    if (event === null || typeof event !== 'object' || event.type !== 'assistant/message') continue
    const message = event.data === null || typeof event.data !== 'object' ? null : event.data.message
    const text = lastPlain(briefText(message?.content))
    if (text === '') continue
    return text.length > LAST_CHARS ? `${text.slice(0, LAST_CHARS - 1)}…` : text
  }
  return ''
}

/** The last event's sequence, for a reader that wants to tell how fresh the line is. */
function lastSeq(events) {
  for (let at = events.length - 1; at >= 0; at -= 1) {
    const seq = events[at]?.seq
    if (typeof seq === 'number') return seq
  }
  return null
}

/** Whether a cached answer may still be used at this moment. */
function lastFresh(hit) {
  if (hit === undefined) return false
  const age = Date.now() - hit.at
  if (hit.value.state === 'missing') return age < LAST_MISSING_TTL_MS
  if (hit.value.state === 'error' || hit.value.state === 'timeout') return age < LAST_ERROR_TTL_MS
  return true
}

/** Remember one answer, keeping the cache bounded by insertion order. */
function lastRemember(key, value) {
  LAST_CACHE.delete(key)
  LAST_CACHE.set(key, { at: Date.now(), value })
  while (LAST_CACHE.size > LAST_CACHE_MAX) {
    const oldest = LAST_CACHE.keys().next().value
    if (oldest === undefined) break
    LAST_CACHE.delete(oldest)
  }
}

/**
 * Read one item: cache first, then the log, mapping every failure to a state a
 * row can draw. It never throws at the batch: one Session's broken or missing
 * log is that row's answer, not the whole panel's.
 * @param ctx - the scoped context carrying the Session query.
 * @param item - the requested id and summary stamp.
 * @param signal - the batch's abort signal.
 * @param deadline - the timeout whose firing is reported as `timeout`.
 * @returns the item result.
 */
async function lastResult(ctx, item, signal) {
  const key = `${item.id}\u0000${item.updatedAt}`
  const hit = LAST_CACHE.get(key)
  if (lastFresh(hit)) return hit.value
  const deadline = AbortSignal.timeout(LAST_TIMEOUT_MS)
  const itemSignal = AbortSignal.any([signal, deadline])
  let value
  try {
    const events = await sessionEvents(ctx, item.id, itemSignal)
    const text = lastAssistantText(events)
    value = {
      id: item.id,
      state: text === '' ? 'empty' : 'ok',
      text,
      updatedAt: item.updatedAt,
      seq: lastSeq(events),
    }
  } catch (error) {
    const code = error !== null && typeof error === 'object' && typeof error.code === 'string' ? error.code : ''
    if (deadline.aborted) value = { id: item.id, state: 'timeout', text: '', updatedAt: item.updatedAt }
    else if (code === 'SESSION_QUERY_SESSION_NOT_FOUND') value = { id: item.id, state: 'missing', text: '', updatedAt: item.updatedAt }
    else value = { id: item.id, state: 'error', text: '', updatedAt: item.updatedAt, reason: code || 'unreadable' }
  }
  lastRemember(key, value)
  return value
}

/**
 * Read the batch with the same four-at-a-time bound the query service uses for
 * persisted logs: twenty-four cold Sessions at once would be twenty-four
 * parallel replays, which is exactly the cost this route exists to cap.
 * @param ctx - the scoped context.
 * @param items - the unique requested items.
 * @param signal - the batch's abort signal.
 * @param deadline - the per-batch timeout.
 * @returns one result per item, in request order.
 */
async function lastBatch(ctx, items, signal) {
  const results = new Array(items.length)
  let cursor = 0
  const worker = async () => {
    for (;;) {
      const at = cursor
      cursor += 1
      if (at >= items.length) return
      results[at] = await lastResult(ctx, items[at], signal)
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker))
  return results
}

/**
 * Validate the batch body. A malformed or oversized body is refused as a whole;
 * a well-shaped batch answers every item it named.
 * @param parsed - the JSON body.
 * @returns the unique items, or null.
 */
function lastItems(parsed) {
  if (parsed === null || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return null
  if (parsed.items.length === 0 || parsed.items.length > LAST_BATCH_MAX) return null
  const unique = new Map()
  for (const item of parsed.items) {
    if (item === null || typeof item !== 'object') return null
    if (typeof item.id !== 'string' || !SESSION_ID.test(item.id)) return null
    if (typeof item.updatedAt !== 'number' || !Number.isFinite(item.updatedAt)) return null
    if (!unique.has(item.id)) unique.set(item.id, { id: item.id, updatedAt: item.updatedAt })
  }
  return [...unique.values()]
}

/**
 * Answer one batch of last lines.
 * @param ctx - the scoped context carrying the Session query.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function lastRoute(ctx, request, response) {
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { items: [] })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { items: [] })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { items: [] })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    parsed = null
  }
  const items = lastItems(parsed)
  if (items === null) {
    sendJson(response, 400, { items: [] })
    return
  }
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  const deadline = AbortSignal.timeout(LAST_BATCH_MS)
  const signal = AbortSignal.any([abandoned.signal, deadline])
  const results = await lastBatch(ctx, items, signal)
  if (response.writableEnded || response.destroyed) return
  sendJson(response, 200, { items: results })
}

/* ----------------------------------------------------------- the next prompts */

/**
 * The route the composer asks what to say next on.
 *
 * A turn has just ended, or a Session has been opened after one and the browser
 * half is seeing it for the first time: the reader is deciding what to ask for,
 * and the deciding is the expensive part. This answers with three things they
 * could send — one carrying the work on, one checking it, one opening what the
 * conversation left unfinished, each named as the kind it is rather than left as
 * three paraphrases of one — which the browser half draws on a tab in the
 * composer's own edge and takes with a key (see `src/45-next.js`). Same origin,
 * same fence, same model as the completion and the hover-card summary: an
 * auxiliary call about the conversation the reader is in, on the model the
 * composition already selects. The open ask is decided by the log: a last word
 * that is the user's is answered as `unfinished` and the browser half, knowing it
 * is not racing a write, takes that as final.
 *
 * What it is given is not the hover-card summary's transcript. A summary is
 * written from what was *said*; what to do next is decided at least as much by
 * what was *done* — the file that was edited, the command that failed, the
 * parser a diff touched — so the digest below keeps the tool calls the summary
 * drops and drops the prose a tool call already implies.
 */
const NEXT_PATH = '/purifier/next'

/**
 * How many of the newest turns the digest carries — turns, not lines.
 *
 * Counting lines was the earlier mistake: one turn of real work is a dozen tool
 * calls, so a sixteen-line window was sometimes the tail of a single turn with
 * the user's own ask already outside it, and the answer was written from a list
 * of commands with no task attached. A turn begins at the user's message, so the
 * window is cut there instead, and a conversation with fewer turns than this
 * carries all of it.
 */
const NEXT_TURNS = 16

/** The most of one message the digest carries, in characters. */
const NEXT_MESSAGE_CHARS = 400

/** The most of one tool call's argument the digest carries, in characters. */
const NEXT_TOOL_CHARS = 160

/**
 * The most of a failed call's own words the digest carries — the first line of
 * what came back, in characters.
 *
 * `(failed)` alone says a step did not work and not what went wrong, which is
 * the one thing a next message is usually written from: the text of a red test
 * or a refused command is what tells the reader whether to fix, to rerun or to
 * drop the approach. One line, because a stack trace is the reader's to open and
 * not the suggester's to read.
 */
const NEXT_FAILURE_CHARS = 120

/**
 * The three kinds of move a suggestion makes, in the order they are worth
 * having. Three paraphrases of "carry on" are three ways of saying nothing, and
 * a reader choosing between them is not choosing anything — so the kinds are
 * named here, asked for as a field, and carried to the browser half, which draws
 * each row's kind. A choice between a continuation, a check and an unfinished
 * thread is a choice of direction.
 */
const NEXT_KINDS = ['carry', 'check', 'open']

/**
 * The names a model gives those three when it answers in its own words. The
 * schema asks for `carry`, `check` and `open`; a model that writes `continue`,
 * `verify` or `follow-up` is answering the same question, and the name is read
 * through this table rather than the entry being dropped over its vocabulary.
 */
const NEXT_KIND_NAMES = new Map([
  ['carry', 'carry'], ['continue', 'carry'], ['carryon', 'carry'], ['next', 'carry'], ['proceed', 'carry'], ['advance', 'carry'], ['继续', 'carry'],
  ['check', 'check'], ['verify', 'check'], ['test', 'check'], ['review', 'check'], ['validate', 'check'], ['inspect', 'check'], ['核对', 'check'],
  ['open', 'open'], ['unfinished', 'open'], ['finish', 'open'], ['complete', 'open'], ['followup', 'open'], ['gap', 'open'], ['risk', 'open'], ['补完', 'open'],
])

/** The most conversation, in characters, one answer is written from. */
const NEXT_MAX_CHARS = 8 * 1024

/** Token ceiling for one answer: three short messages and their titles. */
const NEXT_MAX_TOKENS = 420

/**
 * Deadline for one answer. It is not a knob the way the completion's is — the
 * answer is not waited on by anything, and a tab that has not arrived is a tab
 * that is not drawn — so the value is set where the wait is short enough to be
 * lived with and long enough for three messages, and left alone.
 */
const NEXT_TIMEOUT_MS = 15000

/** How many next messages an answer carries. The browser half draws a tab per one. */
const NEXT_COUNT = 3

/** The most of a model's previous answers the request may name, and their ceiling. */
const NEXT_AVOID = 3
const NEXT_AVOID_CHARS = 240

/** The longest title drawn, and the longest message. Past these a word is cut. */
const NEXT_TITLE_CHARS = 40
const NEXT_TEXT_CHARS = 240

/** The argument fields worth showing, in the order they are worth showing. */
const NEXT_ARGS = ['command', 'file_path', 'filePath', 'path', 'pattern', 'query', 'url', 'skill', 'prompt', 'name']

/**
 * One string, cut to a ceiling between words where there is one to cut at.
 * @param text - the string to cut.
 * @param limit - the most characters kept.
 * @returns the string, with an ellipsis where anything was dropped.
 */
function nextCut(text, limit) {
  if (text.length <= limit) return text
  const edge = text.lastIndexOf(' ', limit)
  return `${(edge > limit * 0.6 ? text.slice(0, edge) : text.slice(0, limit)).trimEnd()}…`
}

/**
 * One tool call's arguments, as one line a reader would recognise. A command or
 * a path is what says which call this was; the rest of an argument object is
 * usually boilerplate the model already knows from the name.
 * @param raw - the arguments, as the model wrote them.
 * @returns the line, or the empty string when there is nothing to say.
 */
function nextTool(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') return ''
  let args = null
  try {
    args = JSON.parse(raw)
  } catch {
    // Arguments that are not JSON are still the call's own text: shown as they
    // came rather than dropped, because a call with no argument at all says the
    // least of anything in the digest.
    return nextCut(raw.replace(/\s+/g, ' ').trim(), NEXT_TOOL_CHARS)
  }
  if (args === null || typeof args !== 'object') return ''
  let value = ''
  for (const key of NEXT_ARGS) {
    if (typeof args[key] === 'string' && args[key].trim() !== '') { value = args[key]; break }
  }
  if (value === '') {
    for (const one of Object.values(args)) {
      if (typeof one === 'string' && one.trim() !== '') { value = one; break }
    }
  }
  return nextCut(value.replace(/\s+/g, ' ').trim(), NEXT_TOOL_CHARS)
}

/**
 * Which call a result answers.
 *
 * The log writes the identity in two places, and they are not the same one: a
 * `tool/call` carries `callId` at the top of its data, while a `tool/result`
 * carries it on the message it answers with, and a test fixture may put it in
 * either. Reading only the first was why a failed call usually landed as an
 * anonymous line instead of a mark on the call it belonged to.
 * @param data - the event's data.
 * @returns the identity, or the empty string when the event names none.
 */
function nextCallId(data) {
  const id = data.callId ?? data.message?.toolCallId ?? data.message?.source?.callId
  if (typeof id === 'string') return id
  return id === undefined || id === null ? '' : String(id)
}

/**
 * What a failed call has to say for itself: one line of it, without the word
 * that is already in the mark it lands inside.
 * @param data - the failed result's data.
 * @returns the first line of the failure, or the empty string.
 */
function nextFailure(data) {
  const error = data.error
  let said = ''
  if (typeof error === 'string') said = error
  else if (error !== null && typeof error === 'object') {
    for (const one of [error.message, error.info?.message, error.info?.code, error.code]) {
      if (typeof one === 'string' && one.trim() !== '') { said = one; break }
    }
  }
  // The loop's own `error` is the failure class; the message on the result is the
  // text the tool wrote, and it is the one that names a file, a test or an exit
  // code. Both are read, the class first because it is already cleaned.
  if (said === '') {
    const content = data.message?.content
    if (Array.isArray(content)) {
      for (const block of content) {
        if (block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string' && block.text.trim() !== '') {
          said = block.text
          break
        }
      }
    }
  }
  const first = String(said).split('\n').find((one) => one.trim() !== '') ?? ''
  return nextCut(nextLine(first).replace(/^error:\s*/i, ''), NEXT_FAILURE_CHARS)
}

/**
 * The conversation as this feature reads it: the newest `NEXT_TURNS` turns that
 * happened, oldest first, one line each.
 *
 * Three kinds of line. What was said, by whom. What was done, as the tool and
 * the one argument that names it. And — the one mark the summary has no place
 * for — a call that failed, which is where the most useful next message usually
 * comes from: a red test, a refused command, a type error. A result is written
 * back onto its own call rather than given a line, so the pair reads as one
 * event, and it carries the first line of what went wrong.
 *
 * The events arrive in `seq` order and the tail is what the question is about,
 * so the window is taken from the end — but it is cut at a turn's own user
 * message rather than at a line count, because one turn of real work is a dozen
 * tool calls and a line window can consist entirely of them. The character
 * ceiling can still trim turns off the far end of that window, and the last ask
 * is the one line it may not trim: everything else in the digest is read to make
 * sense of that line, and a digest of commands with no task attached is what
 * this is here to avoid. Where the trim leaves a gap between the ask and the
 * newest lines, a bare `…` says so.
 * @param events - the Session's committed events, oldest first.
 * @returns the digest, oldest first, one line per thing that happened.
 */
function nextDigest(events) {
  const lines = []
  /** Where each user message's line stands, which is where a turn begins. */
  const turns = []
  const calls = new Map()
  for (const event of events) {
    if (event === null || typeof event !== 'object') continue
    const data = event.data
    if (data === null || typeof data !== 'object') continue
    if (event.type === 'user/message' || event.type === 'assistant/message') {
      const message = event.type === 'user/message' ? data : data.message
      if (message === null || typeof message !== 'object') continue
      const text = briefText(message.content)
      if (text === '') continue
      if (event.type === 'user/message') turns.push(lines.length)
      lines.push(`${event.type === 'user/message' ? 'user' : 'assistant'}: ${nextCut(text, NEXT_MESSAGE_CHARS)}`)
      continue
    }
    if (event.type === 'tool/call') {
      const name = typeof data.name === 'string' && data.name !== '' ? data.name : 'tool'
      const summary = nextTool(data.arguments)
      const callId = nextCallId(data)
      if (callId !== '') calls.set(callId, lines.length)
      lines.push(`tool: ${name}${summary === '' ? '' : ` — ${summary}`}`)
      continue
    }
    // A result is only worth a line when it failed, and the log says so in three
    // ways: `error` is the information the loop carries for a failed call,
    // `isError` is the flag on the message the same result is built from, and the
    // fixture shape puts it on the data. All are read, because a digest that
    // quietly stopped marking failures would still look right — it would just
    // have stopped mentioning the one thing worth reading.
    if (event.type === 'tool/result') {
      const failed = data.isError === true || data.error !== undefined || data.message?.isError === true
      if (!failed) continue
      const callId = nextCallId(data)
      const at = callId === '' ? undefined : calls.get(callId)
      const said = nextFailure(data)
      if (at === undefined) lines.push(said === '' ? 'tool: a call came back failed' : `tool: a call came back failed — ${said}`)
      else lines[at] = `${lines[at]}${said === '' ? ' (failed)' : ` (failed: ${said})`}`
      // One mark per call: a second result for the same id is the same failure
      // said twice, and a line with two marks on it reads as two of them.
      if (callId !== '') calls.delete(callId)
    }
  }
  // The window opens at the user's message that starts the oldest turn kept, so
  // the ask of every turn in it is carried along with what followed it.
  const from = turns.length > NEXT_TURNS ? turns[turns.length - NEXT_TURNS] : 0
  const tail = from === 0 ? lines : lines.slice(from)
  const intent = turns.length === 0 ? -1 : turns[turns.length - 1] - from
  let total = 0
  let first = tail.length
  const kept = []
  for (let index = tail.length - 1; index >= 0; index -= 1) {
    total += tail[index].length
    if (total > NEXT_MAX_CHARS && kept.length > 0) break
    kept.unshift(tail[index])
    first = index
  }
  // The ask is the one line the ceiling may not trim. A turn of real work is
  // longer than the ceiling on its own, so the trim above reaches the newest
  // lines and stops long before the message that began it — and a digest of
  // commands with no task attached is the thing this feature is here not to be.
  // Where it is put back, a bare `…` says that what stood between it and the
  // rest is not in the digest.
  if (intent >= 0 && first > intent) {
    kept.unshift('…')
    kept.unshift(tail[intent])
  }
  return kept.join('\n')
}

/**
 * What the model is told, once per answer. The digest arrives JSON-framed under
 * its own key, so no line of it can pass for an instruction — a conversation is
 * the one thing here written by someone else, and it is full of things that look
 * like orders.
 *
 * The three are asked for as three *kinds* of move, named in the schema and in
 * the reply rather than described in a sentence beside it. That is the difference
 * between a rule and a wish: an answer that collapses into three paraphrases of
 * "carry on" can be seen to have done so, and the browser half draws the kind it
 * was given, so a reader can tell a direction from a rewording.
 * @param language - `zh` or `en`, the language the shell is read in.
 * @returns the system text.
 */
function nextSystem(language) {
  return [
    'You suggest what the user of an AI coding assistant might say next.',
    'You are given the tail of one conversation: what the user asked, what the assistant answered, and which tools ran. A call that failed is marked where it stands, with the first line of what came back.',
    `Propose exactly ${NEXT_COUNT} messages the user could send next — one of each kind, never two of the same. The kinds are:
carry: carries the work on — the next step of the task in hand.
check: checks it — a test, a review, an edge case, the error that came back.
open: opens something the conversation left unfinished — a gap, a risk, an assumption never verified.`,
    'Write each as the message itself — the words the user would type and send — not a description of it and not an instruction about it.',
    'Be concrete: name the file, the command, the symbol or the value the conversation is actually about.',
    `At most twenty words each. Never address the assistant, never explain, never number them, never quote the conversation, and never repeat the user's own last message back.`,
    `Reply with JSON only, with no code fence and nothing around it: {"prompts":[{"kind":"carry","title":"…","text":"…"},{"kind":"check","title":"…","text":"…"},{"kind":"open","title":"…","text":"…"}]}`,
    `Each kind is exactly one of ${NEXT_KINDS.join(', ')}. Each title names that move in two to four words; each text is the message to send.`,
    language === 'zh' ? 'Write the titles in Simplified Chinese.' : 'Write the titles in English.',
    'Write each message in the language the conversation itself is written in.',
  ].join('\n')
}

/**
 * One value, as a string, cleaned the way every string this feature draws is:
 * one line, no control characters, no run of whitespace.
 * @param raw - the value the model wrote.
 * @returns the string, or the empty string when there is nothing in it.
 */
function nextLine(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(QUOTE_PAIR, '$2')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * The kind one entry claims, read through the names a model gives them.
 * @param raw - the value the model wrote under `kind`, or one of its synonyms.
 * @returns `carry`, `check`, `open`, or the empty string for a kind nobody named.
 */
function nextKind(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') return ''
  // `follow-up`, `followUp` and `follow_up` are one word said three ways, and the
  // table is keyed on the shape they share rather than on three copies of it.
  const said = raw.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '')
  return NEXT_KIND_NAMES.get(said) ?? ''
}

/**
 * One prompt out of whatever the model wrote: a string, or the object the reply
 * was asked for. A model that answers with the object under other names is
 * still answering — the fields are read from the first names that carry them
 * rather than from the schema the prompt asked for.
 * @param raw - one entry of the reply.
 * @returns the prompt, or null when the entry carries no message.
 */
function nextOne(raw) {
  const source = typeof raw === 'string' ? { text: raw } : raw
  if (source === null || typeof source !== 'object') return null
  const text = nextLine(source.text ?? source.prompt ?? source.message ?? source.value ?? '')
  if (text === '') return null
  const title = nextLine(source.title ?? source.label ?? source.name ?? '')
  const kind = nextKind(source.kind ?? source.move ?? source.category ?? source.type ?? '')
  return { kind, title: nextCut(title, NEXT_TITLE_CHARS), text: nextCut(text, NEXT_TEXT_CHARS) }
}

/**
 * The reply as the browser half should receive it: at most `NEXT_COUNT` prompts,
 * each with a message in it, no two the same, and — where the model named them —
 * one of each kind before a kind is allowed a second.
 *
 * A model asked for JSON usually answers with JSON, and the parse is a real one
 * first. It is not the only shape a good answer arrives in, though — a fenced
 * block, a numbered list, one prompt per line — and a proposal dropped over its
 * punctuation would be this route failing at the one thing it does, so a line
 * parse stands behind the JSON parse rather than a refusal in front of it.
 *
 * The kinds are what make the three a choice rather than a rewording, so they
 * are kept through the parse and preferred over the order they arrived in: a
 * reply of two checks and one carry is answered as carry, check, and the second
 * check only when nothing else claimed the last slot. A reply that names no
 * kinds at all is still answered — the line parse has no vocabulary to say them
 * in — and those entries carry none rather than being guessed at.
 * @param raw - what the model produced.
 * @returns the prompts, oldest first, and never more than the ceiling.
 */
function nextParse(raw) {
  const text = String(raw).trim()
  const fenced = /^```[a-zA-Z]*\s*([\s\S]*?)\s*```$/.exec(text)
  const body = fenced === null ? text : fenced[1]
  const found = []
  const rest = []
  const kinds = new Set()
  const push = (one) => {
    const prompt = nextOne(one)
    if (prompt === null) return
    if (found.some((held) => held.text === prompt.text) || rest.some((held) => held.text === prompt.text)) return
    // A candidate past the ceiling is still worth collecting: the fourth entry of
    // a reply that named three checks may be the only `open` in it.
    if (found.length + rest.length >= NEXT_COUNT * 4) return
    if (prompt.kind !== '' && !kinds.has(prompt.kind)) {
      kinds.add(prompt.kind)
      found.push(prompt)
      return
    }
    rest.push(prompt)
  }
  const answer = () => {
    for (const one of rest) {
      if (found.length >= NEXT_COUNT) break
      found.push(one)
    }
    return found.slice(0, NEXT_COUNT)
  }
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(body.slice(start, end + 1))
      const list = Array.isArray(parsed) ? parsed : parsed?.prompts ?? parsed?.messages ?? parsed?.suggestions
      if (Array.isArray(list)) {
        for (const one of list) push(one)
        // A list that parsed is the answer, empty or not. Falling through to the
        // line parse read the reply's own punctuation as prompts — `{"prompts": []}`
        // came back as one titled `{"prompts"` — and an empty list is the honest
        // answer for a model that proposed nothing.
        return answer()
      }
    } catch {
      // Swallowed: the line parse below is what a reply that is not JSON gets.
    }
  }
  for (const line of body.split('\n')) {
    const raw = line.trim()
    if (raw === '') continue
    // A list is what a list looks like: a marker, or a label and a message. A
    // line with neither is prose, and prose is what a model writes when it has
    // nothing to propose — "you should run the tests" is its advice, and taken as
    // a prompt it would put its words in the reader's mouth.
    const marked = /^(?:[-*•]|\d+\s*[.)、])\s+/.test(raw)
    const cleaned = raw.replace(/^(?:[-*•]|\d+\s*[.)、])\s*/, '').trim()
    // `title: message` and `title — message` are the two shapes a labelled
    // proposal takes when a model ignores the schema.
    const split = /^([^:：—–]{2,24})\s*[:：—–]\s*(.+)$/.exec(cleaned)
    if (!marked && split === null) continue
    if (split === null) push(cleaned)
    else push({ title: split[1], text: split[2] })
    if (found.length >= NEXT_COUNT || found.length + rest.length >= NEXT_COUNT * 4) break
  }
  return answer()
}

/**
 * Three things to say next, from the model the composition already selects.
 *
 * Nothing here is fatal and nothing is drawn late: every refusal answers with an
 * empty list and the reason, and the browser half's tab appears for a list with
 * something in it and not otherwise. A reader who never sees it has lost a
 * suggestion, not a turn.
 * @param ctx - the plugin context.
 * @param knobs - the accepted knobs.
 * @param sessionId - the Session the composer is in.
 * @param language - `zh` or `en`, the language the shell is read in.
 * @param avoid - messages already offered, which the answer must not repeat.
 * @param abandoned - aborted when the browser half stops waiting for this answer.
 * @returns the prompts and the model-free reason they are what they are.
 */
async function nextPrompts(ctx, knobs, sessionId, language, avoid, abandoned) {
  if (knobs.nextEnabled !== 1) return { prompts: [], reason: 'off' }
  let events = []
  try {
    events = await sessionEvents(ctx, sessionId, abandoned.signal)
  } catch (error) {
    warn(ctx, `the next prompts could not read the conversation — ${describe(error)}`)
    return { prompts: [], reason: 'unreadable' }
  }
  const said = nextDigest(events)
  if (said === '') return { prompts: [], reason: 'empty' }
  // The question is what to do after the assistant's turn, and a log whose last
  // word is the user's is a turn that has not been answered yet — the assistant
  // message is committed after the running flag drops. Answered as `unfinished`
  // rather than guessed at, because a suggestion written over a half-finished
  // turn is worse than no suggestion: the browser half asks once more.
  const last = said.split('\n').filter((line) => !line.startsWith('tool:') && line !== '…').pop() ?? ''
  if (last.startsWith('user:')) return { prompts: [], reason: 'unfinished' }
  const llm = ctx.get('llm', false)
  if (llm === undefined || llm === null || typeof llm.stream !== 'function') return { prompts: [], reason: 'unavailable' }
  const selection = ctx.get('agentDefaultModel', false)?.currentSelection?.()
  if (selection === undefined || selection === null || typeof selection.provider !== 'string') return { prompts: [], reason: 'no-route' }
  const asked = [`The tail of the conversation:\n${JSON.stringify(said)}`]
  if (avoid.length > 0) asked.push(`Already offered, and not to be offered again:\n${JSON.stringify(avoid)}`)
  const deadline = AbortSignal.timeout(NEXT_TIMEOUT_MS)
  let raw = ''
  let finish = null
  try {
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      system: nextSystem(language),
      messages: [{ role: 'user', content: [{ type: 'text', text: asked.join('\n\n') }] }],
      maxTokens: NEXT_MAX_TOKENS,
      signal: AbortSignal.any([deadline, abandoned.signal]),
    })
    for await (const chunk of stream) {
      if (chunk === null || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') raw += chunk.text
      else if (chunk.type === 'finish') finish = chunk.reason
    }
  } catch (error) {
    warn(ctx, `next-prompts call failed — ${describe(error)}`)
    return { prompts: [], reason: 'error' }
  }
  const kind = finish !== null && typeof finish.kind === 'string' ? finish.kind : 'stop'
  if (kind === 'error' || kind === 'aborted') {
    if (kind === 'error' && !deadline.aborted) {
      const failure = finish !== null && finish.failure !== null && typeof finish.failure === 'object' ? finish.failure : {}
      warn(ctx, `next-prompts call ended error — ${describe(failure)}`)
    }
    return { prompts: [], reason: deadline.aborted ? 'timeout' : kind }
  }
  if (kind !== 'stop' && kind !== 'max-tokens') return { prompts: [], reason: kind }
  const prompts = nextParse(raw)
  return { prompts, reason: prompts.length === 0 ? 'empty' : 'ok' }
}

/**
 * Answer one request for three things to say next.
 *
 * The fence comes first, as it does on the other routes that read a
 * conversation: this one sends part of it to a model, so it stands behind the
 * same Host/Origin and cookie gate the shell's own API does. Every other refusal
 * is a 200 with an empty list and the reason, so the browser half has one shape
 * to read and a tab that does not appear is never an error to draw.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function nextRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { prompts: [], reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { prompts: [], reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { prompts: [], reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  const session = parsed !== null && typeof parsed === 'object' && typeof parsed.session === 'string' && SESSION_ID.test(parsed.session)
    ? parsed.session
    : null
  if (session === null) {
    sendJson(response, 400, { prompts: [], reason: 'bad-session' })
    return
  }
  const language = parsed.language === 'zh' ? 'zh' : 'en'
  const avoid = Array.isArray(parsed.avoid)
    ? parsed.avoid.filter((one) => typeof one === 'string' && one.trim() !== '').slice(0, NEXT_AVOID).map((one) => nextCut(one.replace(/\s+/g, ' ').trim(), NEXT_AVOID_CHARS))
    : []
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  const answer = await nextPrompts(ctx, knobs, session, language, avoid, abandoned)
  if (response.writableEnded || response.destroyed) return
  sendJson(response, 200, answer)
}

/* --------------------------------------------------------- the side conversation */

/**
 * The route the browser half declares a side conversation through. The fork is
 * the shell's own navigation — the browser half asks the Session controller for
 * it, exactly as the sidebar's own fork does — but what the child is told is the
 * host's to say, so the browser half names the child here and the section below
 * starts rendering with it.
 */
const SIDE_PATH = '/purifier/side'

/**
 * The side conversations standing open, by child Session id, and the Session
 * each was cut from. A Session is a side conversation from the moment the
 * browser half declares it until it says otherwise, and the section below
 * renders for exactly these ids. The map is bounded because a page that goes
 * away without saying otherwise — a reload, a crash — must not be able to grow
 * it forever; eviction drops the guardrails, never a Session.
 */
const SIDES = new Map()

/** How many side conversations may stand declared at once before the oldest goes. */
const MAX_SIDES = 16

/**
 * The shape a Session id has to have to be one here. This half only ever uses
 * the ids as map keys — the Session itself belongs to the Session controller —
 * so the rule is about the map rather than about Sessions: a bounded string
 * that cannot carry a control character into anything this half logs.
 */
const SIDE_ID = /^[A-Za-z0-9._:+-]{1,200}$/

/**
 * What the model is told inside a side conversation, once per request, in the
 * host's own words rather than the browser half's: the guardrails are the whole
 * reason the declaration crosses the wire.
 *
 * The inherited history is the parent thread's own log — a fork copies an exact
 * prefix of it — so the boundary the text names is the first message the user
 * sends after the fork. Three things are asked for, in the order they matter:
 * the inherited turn is reference rather than a task, inspection is welcome but
 * mutation is not, and an escalation is only ever the user's to ask for.
 */
const SIDE_SECTION = [
  'You are in a side conversation, not the main thread.',
  '',
  'This conversation was forked from another thread so that a quick question could be answered without disturbing it. Answer the user here, and do not present yourself as continuing that thread\'s task.',
  '',
  'Everything in this conversation before its first message after the fork is inherited history from the parent thread. Treat it as reference material and nothing more: do not continue, execute, or complete any task, plan, tool call, approval, edit, or request that appears only in that inherited history. Only what the user asks here, after that boundary, is an active instruction for this side conversation.',
  '',
  'Non-mutating inspection is welcome — reading and searching files, and running checks that change nothing. Do not modify files, source control state, permissions, configuration, or any other workspace state unless the user explicitly asks for that mutation here, and do not request escalated permissions or a wider sandbox unless a mutation the user explicitly asked for requires it. If such a mutation is asked for, keep it minimal and local to the request.',
].join('\n')

/**
 * Where that section stands in the assembly. It is policy text, so it belongs
 * with the other policy: after the deployment persona, whose order is zero, and
 * before the plan policy, which is the first centrally placed section after it
 * at five hundred.
 */
const SIDE_ORDER = 450

/**
 * One Session id, as the route accepts it, or null.
 * @param value - what the request carried.
 * @returns the id, or null when it is not one.
 */
function sideId(value) {
  return typeof value === 'string' && SIDE_ID.test(value) ? value : null
}

/**
 * Answer one side-conversation declaration.
 *
 * The fence comes first: this route decides what the model is told, so it stands
 * behind the same Host/Origin and cookie gate the shell's own API does, and a
 * request that fails it is answered with the fence's status and nothing else.
 * Every other refusal is JSON with `ok: false` and the reason it names, so the
 * browser half has one shape to read.
 * @param ctx - the plugin context.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function sideRoute(ctx, request, response) {
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  // The reading and the writing are the same fact seen from two sides: the page
  // declares a child here, and asks here which children stand declared. The GET is
  // what lets a reload — or the sidebar's own pass — learn the pairs without
  // keeping a copy of the host's map in the page.
  if (request.method === 'GET') {
    sendJson(response, 200, {
      ok: true,
      pairs: [...SIDES].map(([child, parent]) => ({ child, parent })),
    })
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'GET, POST')
    sendJson(response, 405, { ok: false, reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { ok: false, reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { ok: false, reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null declaration below.
    parsed = null
  }
  if (parsed === null || typeof parsed !== 'object') {
    sendJson(response, 400, { ok: false, reason: 'bad-request' })
    return
  }
  const session = sideId(parsed.session)
  if (session === null) {
    sendJson(response, 400, { ok: false, reason: 'bad-session' })
    return
  }
  if (parsed.action === 'close') {
    SIDES.delete(session)
    sendJson(response, 200, { ok: true, action: 'close' })
    return
  }
  if (parsed.action === 'open') {
    const parent = sideId(parsed.parent)
    if (parent === null) {
      sendJson(response, 400, { ok: false, reason: 'bad-parent' })
      return
    }
    // Declaring the same child twice is one declaration: a retry after an answer
    // that went missing must not evict somebody else's side conversation.
    if (!SIDES.has(session) && SIDES.size >= MAX_SIDES) {
      const oldest = SIDES.keys().next()
      if (oldest.done !== true) SIDES.delete(oldest.value)
    }
    SIDES.set(session, parent)
    sendJson(response, 200, { ok: true, action: 'open' })
    return
  }
  sendJson(response, 400, { ok: false, reason: 'bad-action' })
}

/* ------------------------------------------------------------- the command line */

/**
 * The route the browser half runs a line on. It is the one route here that
 * changes the machine rather than reading it, so the fence in front of it is the
 * same one the shell's own API stands behind — and the route itself never
 * decides what a command may touch: it hands the line to the composition's own
 * executor, with the budget the knob declares and in the Session's own
 * workspace, so a confined composition runs it confined and a full-access one
 * runs it full-access, exactly as the model's own shell does.
 */
const CMD_PATH = '/purifier/exec'

/** The most of one command this route will carry. A command is a line, not a file. */
const CMD_MAX_COMMAND = 8 * 1024

/**
 * How often a streamed run reads what the command has written so far. Output
 * is read off the executor's own non-consuming readers rather than pushed, so
 * this is the cadence of the console's updates — fast enough to read as live,
 * slow enough that a command printing a line per millisecond costs a few
 * writes a second rather than thousands.
 */
const CMD_STREAM_TICK_MS = 120

/** The media type a streamed run answers with: one JSON value per line. */
const CMD_STREAM_TYPE = 'application/x-ndjson; charset=utf-8'

/**
 * The shape a Session id has to have to be used here. The id is only ever a
 * lookup key — the Session itself belongs to the Session controller — so the
 * rule is about what can reach a map and a log line: a bounded string with no
 * control character in it.
 */
const CMD_SESSION = /^[A-Za-z0-9._:+-]{1,200}$/

/**
 * One stream of a command's output, as the browser half will read it: the text,
 * and whether anything was dropped from it. Two ceilings can cut it — the
 * executor's own byte budget, which reports itself, and the knob below, which
 * is the console's — and both are the same fact to a reader, so they are
 * answered as one.
 * @param output - the executor's stream projection.
 * @param limit - the character ceiling the knob declares.
 * @returns the text and whether it was cut.
 */
function clipOutput(output, limit) {
  const text = output !== null && typeof output === 'object' && typeof output.text === 'string' ? output.text : ''
  const cut = output !== null && typeof output === 'object' && output.truncated === true
  if (text.length <= limit) return { text, truncated: cut }
  return { text: text.slice(0, limit), truncated: true }
}

/**
 * Where a command runs: the workspace the Session belongs to, which is the
 * directory the model's own shell would run in for that Session. A composition
 * without a workspace registry, or a Session that belongs to no workspace,
 * answers with null and the executor's own default is what the command gets.
 * @param ctx - the plugin context.
 * @param sessionId - the Session the line was typed in, or null.
 * @returns the working directory, or null when there is none to name.
 */
function commandWorkdir(ctx, sessionId) {
  if (sessionId === null) return null
  const registry = ctx.get('workspaceRegistry', false)
  if (registry === null || registry === undefined || typeof registry.list !== 'function') return null
  try {
    const workspace = registry.list().find(
      (candidate) => Array.isArray(candidate?.sessionIds) && candidate.sessionIds.includes(sessionId),
    )
    return typeof workspace?.path === 'string' && workspace.path !== '' ? workspace.path : null
  } catch (error) {
    // A registry that cannot answer is not a reason to refuse a command: the
    // executor's default directory is a runnable answer, and the log says why.
    warn(ctx, `the Session's workspace could not be read — ${describe(error)}`)
    return null
  }
}

/**
 * Follow what a running command writes, as it writes it.
 *
 * An execution handle carries `observed` — one non-consuming reader per stream,
 * read from a byte offset — beside the foreground `result()`, and the two are
 * projections over the same captured output: reading here takes nothing away
 * from the result the route answers with at the end. Each tick reads both
 * streams from where the last one stopped and hands the new text on, until the
 * knob's ceiling for that stream has been sent; what lies past it is the final
 * answer's to report, the way it reports every other cut.
 *
 * An executor whose handle carries no readers simply streams nothing: the run
 * still answers, all at once, when it settles.
 * @param execution - the executor's handle.
 * @param limit - the character ceiling the knob declares, per stream.
 * @param emit - receives `{ stdout, stderr }` deltas, either of which may be empty.
 * @returns a flush-and-stop, run once the command has settled.
 */
function followOutput(execution, limit, emit) {
  const readers = execution?.observed
  const readable = (reader) => reader !== null && typeof reader === 'object' && typeof reader.readFrom === 'function'
  if (readers === null || typeof readers !== 'object' || !readable(readers.stdout) || !readable(readers.stderr)) return () => {}
  const cursor = { stdout: { at: 0, sent: 0 }, stderr: { at: 0, sent: 0 } }
  /** One stream's new text, clipped to what the ceiling has left for it. */
  const take = (name) => {
    const state = cursor[name]
    if (state.sent >= limit) return ''
    let read = null
    try {
      read = readers[name].readFrom(state.at)
    } catch {
      // A reader that cannot answer mid-run is a stream with nothing new; the
      // result at the end is still the authority on what was written.
      return ''
    }
    if (read === null || typeof read !== 'object' || typeof read.text !== 'string') return ''
    if (Number.isFinite(read.nextOffset)) state.at = read.nextOffset
    const text = read.text.slice(0, limit - state.sent)
    state.sent += text.length
    return text
  }
  const tick = () => {
    const stdout = take('stdout')
    const stderr = take('stderr')
    if (stdout !== '' || stderr !== '') emit({ stdout, stderr })
  }
  const timer = setInterval(tick, CMD_STREAM_TICK_MS)
  return () => {
    clearInterval(timer)
    tick()
  }
}

/**
 * Run one command and answer with everything the console draws: the exit code,
 * whether the deadline cut it, how long it took, both streams, and where it ran.
 *
 * The knob and the executor are both read here rather than at registration,
 * because a profile may move either under a standing row. A composition with no
 * shell executor is not an error: the route answers `unavailable`, which is a
 * sentence the console can print.
 * @param ctx - the plugin context.
 * @param knobs - the accepted knobs.
 * @param command - the line to run.
 * @param sessionId - the Session the line was typed in, or null.
 * @param abandoned - aborted when the browser half stops waiting for this run.
 * @param onOutput - when given, receives the output as the command writes it.
 * @returns the answer body.
 */
async function runCommand(ctx, knobs, command, sessionId, abandoned, onOutput) {
  if (knobs.cmdEnabled !== 1) return { ok: false, reason: 'off' }
  const shell = ctx.get('shell', false)
  if (shell === null || shell === undefined || typeof shell.resolve !== 'function' || typeof shell.execute !== 'function') {
    return { ok: false, reason: 'unavailable' }
  }
  const workdir = commandWorkdir(ctx, sessionId)
  const started = Date.now()
  let result = null
  let settle = () => {}
  try {
    const execution = await shell.execute(shell.resolve({
      command,
      timeoutMs: knobs.cmdTimeoutMs,
      ...workdir === null ? {} : { workdir },
      signal: abandoned.signal,
    }))
    if (typeof onOutput === 'function') settle = followOutput(execution, knobs.cmdMaxChars, onOutput)
    try {
      result = await execution.result()
    } finally {
      settle()
    }
  } catch (error) {
    // Only an infrastructure failure rejects; a nonzero exit, a deadline and a
    // cancellation are all ordinary results. The line is the console's to print.
    if (abandoned.signal.aborted) return { ok: false, reason: 'abandoned' }
    warn(ctx, `the command could not be run — ${describe(error)}`)
    return { ok: false, reason: `error: ${describe(error)}` }
  }
  const stdout = clipOutput(result.stdout, knobs.cmdMaxChars)
  const stderr = clipOutput(result.stderr, knobs.cmdMaxChars)
  const sandbox = result.sandbox !== null && typeof result.sandbox === 'object' ? result.sandbox : null
  return {
    ok: true,
    cwd: workdir ?? '',
    exitCode: Number.isFinite(result.exitCode) ? result.exitCode : null,
    signal: typeof result.signal === 'string' ? result.signal : '',
    timedOut: result.timedOut === true,
    timeoutMs: Number.isFinite(result.timeoutMs) ? result.timeoutMs : knobs.cmdTimeoutMs,
    durationMs: Date.now() - started,
    truncated: stdout.truncated || stderr.truncated,
    denied: sandbox !== null && sandbox.denied === true,
    stdout: stdout.text,
    stderr: stderr.text,
  }
}

/**
 * Answer one request with the result of the command it carries.
 *
 * The fence comes first: this route runs what the user typed, with the harness
 * process's own authority, so it stands behind the same Host/Origin and cookie
 * gate the shell's own API does, and a request that fails it is answered with
 * the fence's status and nothing else. Every other refusal is a 200 carrying
 * `ok: false` and the reason it names, so the browser half has one shape to read
 * and a refusal is a sentence in the console rather than a status it has to
 * interpret.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function commandRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { ok: false, reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { ok: false, reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { ok: false, reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  if (parsed === null || typeof parsed !== 'object') {
    sendJson(response, 400, { ok: false, reason: 'bad-request' })
    return
  }
  const command = typeof parsed.command === 'string' ? parsed.command.trim() : ''
  if (command === '' || command.length > CMD_MAX_COMMAND) {
    sendJson(response, 400, { ok: false, reason: 'bad-command' })
    return
  }
  const sessionId = typeof parsed.sessionId === 'string' && CMD_SESSION.test(parsed.sessionId) ? parsed.sessionId : null
  // The browser half abandons its fetch when the console is closed or a newer
  // line is run; that closes this connection, and a command with no reader left
  // is stopped rather than left running into a panel nobody is looking at.
  const abandoned = new AbortController()
  response.once('close', () => { if (!response.writableEnded) abandoned.abort() })
  if (parsed.stream !== true) {
    const answer = await runCommand(ctx, knobs, command, sessionId, abandoned)
    if (response.writableEnded || response.destroyed) return
    sendJson(response, 200, answer)
    return
  }
  // A streamed run answers one JSON value per line: the output as the command
  // writes it, then the same answer an unstreamed run would have sent, as the
  // last line. The head goes out before the command starts, so the browser
  // half is reading by the time the first byte of output exists; a refusal is
  // a stream of one line, which keeps the shape the console reads to one.
  response.statusCode = 200
  response.setHeader('content-type', CMD_STREAM_TYPE)
  // Output is the user's machine talking; nothing between here and the page
  // may keep a copy, or hold it back to batch it.
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-accel-buffering', 'no')
  const line = (value) => {
    if (response.writableEnded || response.destroyed) return
    response.write(`${JSON.stringify(value)}\n`)
  }
  const answer = await runCommand(ctx, knobs, command, sessionId, abandoned, (delta) => line({ type: 'output', ...delta }))
  if (response.writableEnded || response.destroyed) return
  response.end(`${JSON.stringify({ type: 'result', ...answer })}\n`)
}

/* ------------------------------------------------------------ the core board */

/**
 * The route the core board in the session head reads a plan through. The plan
 * belongs to an engine inside a preset's own group, which this row has no handle
 * on; the engine posts every move of its plan to the board in `lib/core/board.js`
 * and this route reads it back — the same projection `core_status` gives the
 * model, and nothing more.
 */
const CORE_PATH = '/purifier/core'

/**
 * Answer one board read: the plan the session's engine last posted, or null.
 *
 * The fence comes first: a plan names what the run is for and what each worker
 * found, so it stands behind the same Host/Origin and cookie gate the shell's
 * own API does. Every refusal after it is JSON with `ok: false` and the reason,
 * so the board has one shape to read.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function coreRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { ok: false, reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { ok: false, reason: 'media-type' })
    return
  }
  const body = await readBody(request)
  if (body === null) {
    sendJson(response, 413, { ok: false, reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  const session = parsed !== null && typeof parsed === 'object' && typeof parsed.session === 'string' && SESSION_ID.test(parsed.session)
    ? parsed.session
    : null
  if (session === null) {
    sendJson(response, 400, { ok: false, reason: 'bad-session' })
    return
  }
  if (knobs.coreBoardEnabled !== 1) {
    sendJson(response, 200, { ok: false, reason: 'off' })
    return
  }
  sendJson(response, 200, { ok: true, board: readBoard(session) })
}

/**
 * The route the import panel on the configuration page reads and writes
 * through: one action lists what the other coding agents on this machine have,
 * and the other turns one of those sessions into a Session of this harness.
 *
 * It is a route rather than a browser-side reader because the other half of it
 * — the transcript trees under `~/.claude`, `~/.codex`, `~/.gemini` and their
 * kin, and the session stores they keep beside them — is the host's to read,
 * and because writing a Session is the host's to do: the browser half asks, the
 * host answers, and no credential or path ever crosses in the request.
 */
const IMPORT_PATH = '/purifier/import'

/**
 * The most of one import request this route will carry. A request names an
 * agent, one session id and at most one directory: a line, not a document.
 */
const IMPORT_MAX_BODY = 4 * 1024

/**
 * The agents a request may name, as a fixed list rather than whatever the
 * browser sends: the id selects a reader, and a reader this build does not have
 * is a request that is refused before anything is read.
 */
const IMPORT_AGENTS = new Set(['claude-code', 'codex', 'gemini', 'opencode', 'cursor-agent', 'factory', 'deepseek-cli', 'grok', 'cline', 'pi', 'cindy', 'purifier'])

/**
 * One session id, as the route accepts it. The readers match an id against the
 * sessions they enumerated, so this is not what keeps a path from being read —
 * it is what keeps a megabyte of text out of a directory listing's comparison.
 */
const IMPORT_ID = /^[A-Za-z0-9._:-]{1,200}$/

/**
 * Answer one import request: a listing, or one session written into this
 * harness.
 *
 * The fence comes first: a listing names the directories this machine keeps its
 * conversations in, and an import writes to this profile, so both stand behind
 * the same Host/Origin and cookie gate the shell's own API does. Every refusal
 * after it is a 200 carrying `ok: false` and the reason it names, so the panel
 * has one shape to read and the reason is a sentence rather than a status.
 * @param ctx - the plugin context.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the incoming request.
 * @param response - the response to answer on.
 */
async function importRoute(ctx, config, request, response) {
  const knobs = accept(config ?? {})
  const rejection = ctx.connection.requestRejection(request)
  if (rejection !== undefined) {
    response.statusCode = rejection
    response.end()
    return
  }
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST')
    sendJson(response, 405, { ok: false, reason: 'method' })
    return
  }
  const essence = String(request.headers['content-type']).split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendJson(response, 415, { ok: false, reason: 'media-type' })
    return
  }
  const body = await readBody(request, IMPORT_MAX_BODY)
  if (body === null) {
    sendJson(response, 413, { ok: false, reason: 'too-large' })
    return
  }
  let parsed = null
  try {
    parsed = JSON.parse(body)
  } catch {
    // Swallowed: a body that is not JSON is exactly the null request below.
    parsed = null
  }
  if (parsed === null || typeof parsed !== 'object') {
    sendJson(response, 400, { ok: false, reason: 'bad-request' })
    return
  }
  if (parsed.action === 'list') {
    if (knobs.importEnabled !== 1) {
      sendJson(response, 200, { ok: false, reason: 'off' })
      return
    }
    sendJson(response, 200, listSources({ limit: IMPORT_PAGE }))
    return
  }
  if (parsed.action !== 'import') {
    sendJson(response, 400, { ok: false, reason: 'bad-action' })
    return
  }
  if (knobs.importEnabled !== 1) {
    sendJson(response, 200, { ok: false, reason: 'off' })
    return
  }
  const agent = typeof parsed.agent === 'string' && IMPORT_AGENTS.has(parsed.agent) ? parsed.agent : null
  if (agent === null) {
    sendJson(response, 400, { ok: false, reason: 'bad-agent' })
    return
  }
  const id = typeof parsed.id === 'string' && IMPORT_ID.test(parsed.id) ? parsed.id : null
  if (id === null) {
    sendJson(response, 400, { ok: false, reason: 'bad-id' })
    return
  }
  const selection = ctx.get('agentDefaultModel', false)?.currentSelection?.()
  const answer = await importSession(ctx, {
    agent,
    id,
    project: typeof parsed.project === 'string' && parsed.project !== '' ? parsed.project : undefined,
    maxMessages: knobs.importMaxMessages,
  }, {
    provider: selection?.provider,
    model: selection?.model,
    maxMessages: knobs.importMaxMessages,
  })
  if (answer.ok !== true) warn(ctx, `an import was refused — ${answer.reason}`)
  sendJson(response, 200, answer)
}

/* ------------------------------------------------------------------ the yolo */

/**
 * The option the reader would have picked, chosen for them so the agent is not
 * stopped by a question.
 *
 * `ask_user_question` is the one tool whose whole purpose is to stop and wait
 * for a person, and a run left to itself — overnight, in a script, with nobody
 * at the screen — stops there for as long as the wait allows and then comes back
 * with a timeout. So when the switch is on, this bundle answers the call itself:
 * the option the tool recommended, or failing that the first it offered, which
 * is the offer's own default. The model is not asked, nothing is invented, and
 * the loop continues down the branch the question was choosing between.
 *
 * The recommendation is read from the label rather than from a field, because
 * the label is where the tool's own schema puts it: its `options` description
 * tells the model to "put it first and append \"(Recommended)\" to that label".
 * A caller that never marks one therefore gets its first option, which is the
 * same answer the tool would have steered the model toward writing.
 *
 * The answer is deliberately *not* free text. `custom` is the reader's own
 * words about their own intent; composing a sentence here would put a decision
 * in the user's mouth that no option of the call ever offered. A question the
 * call gave no options for is answered as skipped — the service's own encoding
 * for "the batch is complete and this one was passed over" — rather than
 * guessed at.
 */

/** The marker the tool's schema tells the model to append to its recommended option. */
const YOLO_RECOMMENDED = /\(\s*recommended\s*\)\s*$/i

/** The same marker in the language the shell is read in, since the schema names the English one. */
const YOLO_RECOMMENDED_ZH = /[（(]\s*推荐\s*[)）]\s*$/

/**
 * One question's answer: the recommended option, else the first, else a skip.
 * @param question - the question as the request carries it.
 * @returns a single answer item, naming this question's id.
 */
function yoloAnswer(question) {
  const options = Array.isArray(question?.options) ? question.options : []
  const usable = options.filter((option) => option !== null && typeof option === 'object' && typeof option.label === 'string' && option.label !== '')
  if (usable.length === 0) return { id: question.id, selected: [] }
  const chosen = usable.find((option) => YOLO_RECOMMENDED.test(option.label) || YOLO_RECOMMENDED_ZH.test(option.label)) ?? usable[0]
  // One label, even for a multi-select question: the switch is "do not ask", not
  // "take everything", and a recommended option is a single recommendation.
  return { id: question.id, selected: [chosen.label] }
}

/**
 * The whole batch, in the order the request asked, naming each question once —
 * which is the shape `UserQuestionService.ask` validates before it accepts one.
 * @param request - the answerer waterfall's request.
 * @returns the answer, or null when this request is not one to answer.
 */
function yoloBatch(request) {
  const questions = request?.questions
  if (!Array.isArray(questions) || questions.length === 0) return null
  for (const question of questions) {
    if (question === null || typeof question !== 'object' || typeof question.id !== 'string') return null
  }
  return { answers: questions.map(yoloAnswer) }
}

/**
 * What one auto-answered batch says in the host's log: which question was
 * answered, and with what. The reader did not see the question, so the log is
 * the only place the decision is recorded — and a run that chose for them
 * should be able to say what it chose.
 * @param request - the request that was answered.
 * @param batch - the answer that was given.
 * @returns the line.
 */
function yoloLine(request, batch) {
  const parts = batch.answers.map((answer, index) => {
    const question = request.questions[index]
    const chosen = answer.selected.length === 0 ? 'skipped' : answer.selected.join(', ')
    return `${typeof question.header === 'string' && question.header !== '' ? question.header : question.id} → ${chosen}`
  })
  return `answered ask_user_question without asking — ${parts.join('; ')}`
}

/**
 * Answer one `user-questions/request` when the switch is on.
 *
 * This is the seam the model-facing `ask_user_question` tool goes through: the
 * tool calls `ctx.userQuestions.ask(...)`, the service dispatches this waterfall
 * with the shipped browser UI as another participant, and the first participant
 * that does not call `next()` decides the answer. Returning here therefore means
 * the question card is never drawn and the tool call resolves at once — which is
 * exactly "do not ask the user".
 *
 * Every other outcome hands the request on untouched: the switch is off, the
 * request is not shaped like one this can answer, or building the batch threw.
 * A question this cannot answer must still reach whoever can, because a mistake
 * here would leave the agent waiting on nobody rather than on the reader.
 * @param ctx - the plugin context, for the log.
 * @param config - the row's configuration, as the Loader accepted it.
 * @param request - the question batch, and the agent that asked.
 * @param next - the rest of the answerer chain, ending in "no provider".
 * @returns the answer this bundle gives, or whatever the chain answers.
 */
function yoloAnswerer(ctx, config, request, next) {
  // Read per request rather than captured at mount, the way the routes do: the
  // switch is live-editable, and a run that turns it off must stop answering on
  // the very next question rather than at the next restart.
  if (accept(config ?? {}).yoloEnabled !== 1) return next()
  let batch = null
  try {
    batch = yoloBatch(request)
  } catch (error) {
    batch = null
  }
  if (batch === null) return next()
  warn(ctx, yoloLine(request, batch))
  return Promise.resolve(batch)
}

/* ------------------------------------------------------------ the todo guard */

/**
 * The turns each agent has already been nudged about. One reminder per turn is
 * the whole point: if the model ignores it, a second `steer` would keep the turn
 * open forever, and a guard that cannot be answered is a loop, not a guard.
 * A `WeakMap` so a disposed agent takes its entry with it.
 */
const TODO_GUARD_TURNS = new WeakMap()

/** How many open items one reminder names before it summarizes the rest. */
const TODO_GUARD_SHOWN = 6

/**
 * The todo list the projection holds for one agent, or null when this
 * composition has no projection registry or the list has never been written.
 * The projection is the same value the To-dos panel draws: the latest
 * `todo/write` snapshot, folded from the session log.
 * @param ctx - the scoped context carrying the projection registry.
 * @param agent - the agent whose turn is ending.
 * @returns the items, or null.
 */
function todoItems(ctx, agent) {
  try {
    const snapshot = ctx.sessionProjections?.snapshot?.(agent?.session)
    const items = snapshot?.values?.todos
    return Array.isArray(items) ? items : null
  } catch {
    // A projection that cannot answer is not a reason to keep a turn open.
    return null
  }
}

/**
 * What the guard says to the model. It names the open items rather than only
 * counting them, because the point is a decision about those items: finish them,
 * mark them, or say why they are staying open. The two ways out are stated
 * explicitly so a model that really is done is not pushed into inventing work.
 * @param open - the items that are not completed.
 * @returns the reminder.
 */
function todoGuardText(open) {
  const lines = open.slice(0, TODO_GUARD_SHOWN).map((todo) => {
    const status = typeof todo?.status === 'string' ? todo.status : 'open'
    // A todo line is a label, not a place to paste a document. Collapse the
    // whitespace so one item stays one line, and cap it so a pathological item
    // cannot turn the reminder into a second prompt.
    const raw = typeof todo?.content === 'string' ? todo.content.trim().replace(/\s+/g, ' ') : ''
    const content = raw === '' ? '(untitled)' : raw.length > 160 ? `${raw.slice(0, 157)}…` : raw
    return `- ${status}: ${content}`
  })
  if (open.length > TODO_GUARD_SHOWN) lines.push(`- … and ${open.length - TODO_GUARD_SHOWN} more`)
  return [
    `Todo guard: this turn is about to end while your todo list still has ${open.length} open ${open.length === 1 ? 'item' : 'items'}:`,
    ...lines,
    '',
    'Before answering, call todo_write with the complete list. Mark finished items completed, or state which remaining items are intentionally left open and why. Do not mark an item completed unless it is actually done.',
  ].join('\n')
}

/**
 * The `agent/turn-stopping` listener: the turn owes no response and is about to
 * close, so this is the last moment at which an open todo list can still change
 * the outcome. A `steer` puts a next-step message back in the inbox, which makes
 * the loop run another step instead of closing; the model then either updates
 * the list or explains the remainder.
 *
 * The guard is deliberately one-shot per turn. It is also deliberately a steer
 * rather than a silent `todo_write`: the list belongs to the model, and marking
 * items completed on its behalf would turn a status display into a claim the
 * work may not support.
 * @param ctx - the scoped context carrying the projection registry.
 * @param payload - the event's agent, turn and abort signal.
 */
function todoStopping(ctx, payload) {
  const agent = payload?.agent
  const turn = payload?.turn
  if (agent === null || agent === undefined || typeof agent.steer !== 'function') return
  if (typeof turn !== 'number') return
  if (payload?.signal?.aborted === true) return
  if (TODO_GUARD_TURNS.get(agent) === turn) return
  const items = todoItems(ctx, agent)
  if (items === null) return
  const open = items.filter((todo) => todo?.status !== 'completed')
  if (open.length === 0) return
  try {
    agent.steer({
      content: [{ type: 'text', text: todoGuardText(open) }],
      source: { kind: 'dsh-purifier/todo-guard' },
    })
    TODO_GUARD_TURNS.set(agent, turn)
  } catch (error) {
    warn(ctx, `the todo guard could not steer — ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Host plugin body: the completion route, the approval note, the rail's
 * hover-card summary, the next-prompts route, the side-conversation route, the
 * command route and the import route, the side conversation's guardrail section,
 * the yolo answerer, the turn-end todo guard, and the knobs both halves read.
 * Each contribution is installed by the service it needs, so a composition that
 * mounts this row without one of them still mounts the rest.
 *
 * The completion's two services are required rather than optional. Without a web
 * server there is no route to register and no page to draw a ghost on; without
 * the connection service there is no trust fence, and a route that reads what the
 * user typed must not be answered without one. The LLM service is not required
 * here because a profile may legitimately have none: the row still mounts, the
 * route still answers, and it says `unavailable`.
 *
 * The side conversation's own two are required in the same way. The section is
 * registered on the system prompt, which is the only thing that can say what an
 * agent is told, and the route is registered on the web server behind the same
 * fence.
 *
 * The import route's own two — session persistence, and the workspace registry
 * it files the written session under — are read per request rather than
 * injected: a profile without them still mounts this row and still answers the
 * listing half, and the import half says `unavailable`.
 * @param ctx - host plugin context.
 * @param config - the knobs the Loader accepted, or the raw patch value.
 */
/* ------------------------------------------------------------------- the pet */

/**
 * Where the pet's clips live: beside this file, in `lib/pet/`. A bundle is
 * unpacked as it ships, so a clip is a file on disk rather than a string in the
 * artifact — the client bundle is read by every page load, and a megabyte of
 * WebM is not something to make it carry.
 */
const PET_DIR = fileURLToPath(new URL('./pet/', import.meta.url))

/** The manifest the browser half reads to learn which clips this build ships. */
const PET_MANIFEST_PATH = '/purifier/pet/manifest.json'

/**
 * The clips this bundle ships, by file name, sorted so a manifest is stable
 * across boots. Read once when the plugin applies: the set is what the package
 * carries, and a file dropped in while the app runs is a restart away — the same
 * rule every other asset in this bundle follows.
 * @returns the clip file names under `lib/pet/`.
 */
function petClips() {
  try {
    return readdirSync(PET_DIR).filter((name) => name.endsWith('.webm')).sort()
  } catch {
    return []
  }
}

/**
 * The manifest: which clips exist, grouped by kind, with the URL each is served
 * on. The browser half picks from these lists and never guesses a file name.
 * @param request - the incoming request, read for its method only.
 * @param response - the response the manifest is written to.
 */
function petManifestRoute(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' })
    response.end()
    return
  }
  const body = Buffer.from(JSON.stringify(petManifest(petClips())), 'utf8')
  response.writeHead(200, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-cache',
  })
  response.end(request.method === 'HEAD' ? undefined : body)
}

/**
 * One pet clip, streamed from the bundle's own directory. Read per request
 * rather than held in memory: two clips a page loads once are not worth a
 * resident megabyte, and a bundle replaced under a running profile should serve
 * the file that is there now.
 * @param file - the clip's file name, from the table above.
 * @param request - the incoming request, read for its method only.
 * @param response - the response the clip is written to.
 */
async function petRoute(file, request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' })
    response.end()
    return
  }
  const at = join(PET_DIR, file)
  let body
  let info
  try {
    info = await stat(at)
    // The clip is a file a live checkout can replace: an ETag of its size and
    // mtime lets the page revalidate instead of trusting a day-old copy, and
    // costs one stat when nothing changed.
    const etag = `"${info.size.toString(16)}-${Math.round(info.mtimeMs).toString(16)}"`
    if (request.headers['if-none-match'] === etag) {
      response.writeHead(304, { etag, 'cache-control': 'no-cache' })
      response.end()
      return
    }
    body = await readFile(at)
    response.writeHead(200, {
      'content-type': 'video/webm',
      'content-length': String(body.length),
      etag,
      'cache-control': 'no-cache',
    })
    response.end(request.method === 'HEAD' ? undefined : body)
    return
  } catch {
    // A bundle missing its clips still boots; the pet is simply not there.
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    response.end('purifier: pet clip missing')
  }
}

/**
 * @param ctx - host plugin context.
 * @param config - the knobs the Loader accepted, or the raw patch value.
 */
export function apply(ctx, config) {
  // The workspace browser's Order by menu has no slot: the menu, the store that
  // remembers its choice, the sort that reads it, and the group list it orders
  // are one built client bundle. The Host is where that bundle is composed for
  // the page, so this is the half that can add the third order and lift the
  // groups that hold live work — see lib/workspace-order.js for the anchored
  // patch and its failure mode. It is deliberately not a knob: the patch either
  // applies to the build in front of it or leaves the shipped menu untouched,
  // and there is nothing a reader could choose about a half-applied list.
  ctx.inject(['clientModules'], (scoped) => {
    scoped.effect(() => watchWorkspaceOrder(scoped.clientModules, ctx.logger), 'purifier: running first')
  })
  ctx.inject(['webServer', 'connection'], (scoped) => {
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: COMPLETE_PATH,
      handler: (request, response) => completeRoute(scoped, config, request, response),
    }), `purifier: POST ${COMPLETE_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: EXPLAIN_PATH,
      handler: (request, response) => explainRoute(scoped, config, request, response),
    }), `purifier: POST ${EXPLAIN_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: BRIEF_PATH,
      handler: (request, response) => briefRoute(scoped, config, request, response),
    }), `purifier: POST ${BRIEF_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: LAST_PATH,
      handler: (request, response) => lastRoute(scoped, request, response),
    }), `purifier: POST ${LAST_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: NEXT_PATH,
      handler: (request, response) => nextRoute(scoped, config, request, response),
    }), `purifier: POST ${NEXT_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: SIDE_PATH,
      handler: (request, response) => sideRoute(scoped, request, response),
    }), `purifier: POST ${SIDE_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: CMD_PATH,
      handler: (request, response) => commandRoute(scoped, config, request, response),
    }), `purifier: POST ${CMD_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: CORE_PATH,
      handler: (request, response) => coreRoute(scoped, config, request, response),
    }), `purifier: POST ${CORE_PATH}`)
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: IMPORT_PATH,
      handler: (request, response) => importRoute(scoped, config, request, response),
    }), `purifier: POST ${IMPORT_PATH}`)
    // The pet's clips are read routes, not calls: the page asks the manifest
    // once on mount and then fetches the clips it chose to play. Each file the
    // package ships gets its own exact route — a name that is not one of them
    // has no route at all, so nothing a page sends can name a file.
    scoped.effect(() => scoped.webServer.register({
      kind: 'exact',
      path: PET_MANIFEST_PATH,
      handler: (request, response) => petManifestRoute(request, response),
    }), `purifier: GET ${PET_MANIFEST_PATH}`)
    for (const file of petClips()) {
      if (petKind(file) === undefined) continue
      const path = `${PET_DIR_URL}${file}`
      scoped.effect(() => scoped.webServer.register({
        kind: 'exact',
        path,
        handler: (request, response) => petRoute(file, request, response),
      }), `purifier: GET ${path}`)
    }
  })
  ctx.inject(['systemPrompt'], (scoped) => {
    scoped.effect(() => scoped.systemPrompt.section({
      name: 'purifier:side',
      order: SIDE_ORDER,
      // Rendered per assembly, and empty for every Session that is not a side
      // conversation: the section is this bundle's, and the host's own prompt is
      // not the place for a standing instruction nobody asked for.
      text: (context) => {
        const session = context?.agent?.session?.id
        return typeof session === 'string' && SIDES.has(session) ? SIDE_SECTION : ''
      },
    }), 'purifier: side guardrails')
  })
  // The yolo switch is a participant in the answerer waterfall rather than a
  // route or a hook: it must be able to answer *instead of* the browser UI, and
  // the waterfall is the seam that decides who answers. `global` because the
  // dispatch is scoped to the asking agent — a child agent's questions reach the
  // same chain — and this listener has no opinion about which Session asked.
  // `userQuestions` is injected even though this half never calls a method on
  // it: what it needs is for the service to exist, so the row mounts in a
  // composition where questions can be asked at all. A profile without one has
  // no `ask_user_question` tool to answer, and mounts with every other feature
  // intact.
  ctx.inject(['userQuestions'], (scoped) => {
    scoped.effect(() => {
      // A context that cannot take a listener is a context this feature has
      // nothing to join: the switch stays a knob the form writes and the run
      // never answers anything, which is the same as the switch being off.
      if (typeof scoped.on !== 'function') return
      scoped.on('user-questions/request', (request, next) => yoloAnswerer(scoped, config, request, next), { global: true })
    }, 'purifier: yolo answers')
  })
  // The todo guard is a listener rather than a route because the thing it reads
  // is a projection and the moment it needs is a lifecycle event: the agent is
  // about to close a turn, and a steer can still keep it open. `global` because
  // the event is dispatched on the asking agent's scope, and this listener stands
  // at the profile root with no opinion about which Session is stopping. The
  // projection service is optional — a profile without it has no To-dos panel to
  // be stale.
  ctx.inject(['sessionProjections'], (scoped) => {
    if (typeof ctx.on !== 'function' || scoped.sessionProjections == null) return
    scoped.effect(() => {
      const stop = ctx.on('agent/turn-stopping', (payload) => todoStopping(scoped, payload), { global: true })
      return typeof stop === 'function' ? stop : undefined
    }, 'purifier: todo guard')
  })
}
