/**
 * The Protoss row: the shipped agent-preset plugin, named through this bundle.
 *
 * A Loader row's display identity is its module specifier's, not its id's. The
 * shell reads `<specifier>/icon` and `<specifier>/locale/<language>.json` for a
 * subpath — and the owning package's manifest for a bare package name — so
 * three rows naming `@deepseek-ai/dsh-agent-preset` are three rows wearing that
 * package's one icon and one description, which is exactly what the Plugins
 * page showed before this file existed.
 *
 * Naming a subpath of this bundle instead gives each core its own mark and its
 * own sentence, and nothing else changes: the default export is the shipped
 * class itself, so its `Config`, its `inject` and its loader group marker are
 * the same objects, and a preset row mounts exactly the composition it did.
 */

export { default } from '@deepseek-ai/dsh-agent-preset'
