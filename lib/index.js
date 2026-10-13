/**
 * Purifier — node half.
 *
 * Declares the knobs the browser half reads through the settings projection, so
 * they are edited in the app (Plugins → this bundle → Configure, and the
 * automatic settings page) instead of in `lib/client.js`.
 *
 * The Config here is a hand-written Standard Schema, not a schemastery schema:
 * an out-of-tree bundle cannot resolve `@deepseek-ai/schemastery`, and the two
 * things the Loader and the settings projection need from a Config are
 * structural. The Loader calls `Config['~standard'].validate`, and the settings
 * service rehydrates the form from `Config.toJSON()` — schemastery's own
 * descriptor format — with its own copy of schemastery. `meta.volatile` on each
 * field is what marks it live-editable: the form is built from the volatile
 * fields alone, and the browser half reads the accepted values back out.
 */

/**
 * Every knob: name, starting value, the bounds its form enforces, and the label
 * that form shows. The browser half falls back to the same defaults when no
 * settings provider is mounted.
 */
const FIELDS = [
  ['orbSpin', 2.2, 0, 8, 'Orb yaw rate in radians per second; one turn takes 2*pi / orbSpin seconds'],
  ['orbParticles', 48, 12, 200, 'Particles on the orb sphere'],
  ['glowBreath', 2.6, 0.4, 12, 'Seconds per breath of the running row glow'],
  ['glowDrift', 7, 0, 60, 'Seconds for the glow gradient to travel its edge, or 0 to hold it still'],
  ['botYaw', 16, 0, 60, 'Degrees the bot gaze turns toward the pointer, horizontally'],
  ['botPitch', 13, 0, 60, 'Degrees the bot gaze turns toward the pointer, vertically'],
  ['vimEnabled', 1, 0, 1, 'Vim keys over the whole shell; 1 on, 0 off'],
  ['vimAutoInsert', 1, 0, 1, 'Typing mode when the shell focuses a text field other than the composer'],
  ['vimSequenceMs', 900, 200, 3000, 'Milliseconds a two-key command such as gg waits for its second key'],
]

/**
 * One knob, in the shape the settings projection reads. It duck-types every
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
 * @param value - starting value.
 * @param min - lower bound the form enforces.
 * @param max - upper bound the form enforces.
 * @param description - the form's label for the field.
 * @returns the field.
 */
function field(value, min, max, description) {
  const meta = { min, max, default: value, description, volatile: true }
  return { meta, type: 'number', toJSON: () => ({ type: 'number', meta: { ...meta } }) }
}

/**
 * schemastery's descriptor for the whole object: one ref per field, then the
 * object that names them. Field order is the form's row order.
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
  refs[String(FIELDS.length + 1)] = { type: 'object', meta: { default: {} }, dict }
  return { uid: FIELDS.length + 1, refs }
}

/**
 * Accept configured values, clamped to the declared bounds. A value that is
 * missing or unusable falls back to its default rather than failing the plugin:
 * a mistyped knob should not take the sidebar's styling down with it.
 * @param value - raw config from the profile patch.
 * @returns every knob, accepted.
 */
function accept(value) {
  const input = value !== null && typeof value === 'object' ? value : {}
  const accepted = {}
  for (const [name, fallback, min, max] of FIELDS) {
    const raw = input[name]
    const number = typeof raw === 'number' ? raw : Number(raw)
    accepted[name] = Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
  }
  return accepted
}

/** Config for the Loader and the settings form. */
export const Config = {
  /** Read by `volatileForm` before it looks at the type. */
  meta: {},
  type: 'object',
  /** One entry per knob; every one is live-editable. */
  dict: Object.fromEntries(FIELDS.map(([name, value, min, max, description]) => [
    name,
    field(value, min, max, description),
  ])),
  toJSON: descriptor,
  '~standard': {
    version: 1,
    vendor: 'dsh-purifier',
    validate: (value) => ({ value: accept(value) }),
  },
}

/** Host plugin body — this package contributes browser presentation only. */
export function apply() {}
