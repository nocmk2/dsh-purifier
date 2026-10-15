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
 * an out-of-tree bundle cannot resolve `@deepseek-ai/schemastery`, and the two
 * things the Loader and the settings projection need from a Config are
 * structural. The Loader calls `Config['~standard'].validate`, and the settings
 * service rehydrates the form from `Config.toJSON()` — schemastery's own
 * descriptor format — with its own copy of schemastery. `meta.volatile` on each
 * field is what marks it live-editable: the form is built from the volatile
 * fields alone, and the browser half reads the accepted values back out.
 *
 * The import panel's other half lives beside this file rather than in it: the
 * formats are `lib/import/readers.js`, the log an import writes is
 * `lib/import/session.js`, and `lib/import/index.js` is the seam between them
 * and the one route below that the panel calls.
 */

import { read as readBoard } from './core/board.js'
import { importSession, listSources } from './import/index.js'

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
  ['glowEnabled', 1, 0, 1, 'The light this bundle draws around running work, and the breath it takes; 1 draws it, 0 leaves only still marks: the shell’s state dot, the rail tile’s fill, a group glyph’s accent'],
  ['glowBreath', 4.6, 0.4, 12, 'Seconds per breath of the running row glow'],
  ['glowDrift', 29.8, 0, 60, 'Seconds for the glow gradient to travel its edge, or 0 to hold it still'],
  ['botRestYaw', 28.49, -60, 60, 'Degrees the bot gaze rests at before the pointer moves it, horizontally'],
  ['botRestPitch', 28.62, -60, 60, 'Degrees the bot gaze rests at before the pointer moves it, vertically'],
  ['botYaw', 26, 0, 60, 'Degrees the bot gaze turns toward the pointer, horizontally'],
  ['botPitch', 32, 0, 60, 'Degrees the bot gaze turns toward the pointer, vertically'],
  ['railWidth', 40, 32, 56, 'Width of the collapsed sidebar icon rail in pixels; the row box and its glyph grow with it, from the brand mark box at 32 to the shipped rail box at 48'],
  ['railMarks', 1, 0, 2, 'The character under each rail icon: 0 draws none, 1 only names that are one character already (CJK), 2 the initials of every label as well'],
  ['caretEnabled', 1, 0, 1, 'The caret this bundle draws in the composer, in its Plugins-page box and in the wordmark editor; 1 draws it, 0 leaves the caret the browser ships'],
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
  ['sideEnabled', 1, 0, 1, 'The /side command: cut a side conversation from this one, ask a question there under guardrails that keep it to inspection, and press Esc to return and put it away; 1 on, 0 off'],
  ['cmdEnabled', 1, 0, 1, 'The ! command line in the composer: a draft whose first character is ! is run in the Session’s own workspace instead of being sent to the model; 1 on, 0 off'],
  ['cmdTimeoutMs', 20000, 1000, 120000, 'Deadline for one ! command, in milliseconds; the command is stopped when it is reached, and the console says so'],
  ['cmdMaxChars', 8000, 500, 60000, 'Longest output one ! command may show, in characters per stream; the console says when the knob cut it'],
  ['viewRail', 1, 0, 2, 'Where the session head’s view switcher stands: 0 leaves it in the shell’s own second row, 1 hangs it as a rail on the conversation column’s leading edge, 2 the same rail on its trailing edge'],
  ['notifyEnabled', 1, 0, 1, 'System notifications while this window is not in front: a Session that finished, or one waiting on an approval or a question; click one to open its Session; 1 on, 0 off'],
  ['explainEnabled', 1, 0, 1, 'One sentence under a command waiting for approval, saying what it will do and what it changes, asked of the model the composition already selects; 1 on, 0 off'],
  ['coreBoardEnabled', 1, 0, 1, 'The purifier core board in the session head: the plan a core run is executing, each node’s state, and the verifier’s verdict; 1 shows it, 0 takes it away'],
  ['importEnabled', 1, 0, 1, 'The import panel at the foot of this bundle’s configuration page: read a session another coding agent kept on this machine and open it here as a Session of this harness; 1 shows the panel, 0 takes it away'],
  ['importMaxMessages', 60, 4, 400, 'How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused'],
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

/** The shape a Session id has to have to be looked up. */
const CORE_SESSION = /^[A-Za-z0-9._:+-]{1,200}$/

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
  const session = parsed !== null && typeof parsed === 'object' && typeof parsed.session === 'string' && CORE_SESSION.test(parsed.session)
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
 * kin — is the host's to read, and because writing a Session is the host's to
 * do: the browser half asks, the host answers, and no credential or path ever
 * crosses in the request.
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
const IMPORT_AGENTS = new Set(['claude-code', 'codex', 'gemini', 'opencode', 'cursor-agent', 'factory', 'deepseek-cli', 'grok', 'cline'])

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

/**
 * Host plugin body: the completion route, the side-conversation route, the
 * command route and the import route, the side conversation's guardrail
 * section, and the knobs both halves read. Each contribution is installed by
 * the service it needs, so a composition that mounts this row without one of
 * them still mounts the rest.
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
export function apply(ctx, config) {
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
}
