/**
 * Purifier — the sidebar's third order.
 *
 * The workspace browser owns its view options menu, and it owns them as a
 * closure: the menu, the store that remembers the choice, and the sort that
 * reads it are one built client bundle with no slot for a fourth kind of
 * question. So this feature is not a row or a route; it is that bundle, read
 * out of the running Host and served again with one more option in it.
 *
 * The patch is a list of anchored replacements, and every anchor is asserted.
 * A DSH build that moved the menu, the store, or the sort does not get a
 * half-edited bundle — {@link patchWorkspaceClient} throws on the first anchor
 * that is missing or doubled, and {@link installWorkspaceOrder} logs the miss
 * and leaves the shipped menu alone. What the patch adds:
 *
 *   - `orderBy: "running"` as the store's default, and a v6 persist key whose
 *     init reads the v5 snapshot so a reader keeps their group expansion and
 *     manual arrangement; an order this patch did not invent — `manual` — is
 *     kept, and the old default (`updated`) moves to the new one.
 *   - `orderByActivity`: running work first (a turn, a subagent, or a Session
 *     parked on the reader), then Sessions whose last run finished unread, then
 *     the rest by recency.
 *   - `runningFirstGroups`: the groups themselves answer the same question. A
 *     Workspace holding live work leads the ones that do not, each half keeping
 *     the shell's registry order — a partition, not a sort, so two running
 *     groups never trade places while the other keeps writing. It stands down
 *     in the nested workspace tree (a child cannot leave its parent) and while
 *     a Workspace is being dragged (the drop anchors are the registry's sibling
 *     order).
 *   - The menu item, its two labels, and the selection branch that makes it a
 *     real choice rather than a label.
 *
 * Nothing is written to disk. The Host owns the bundle it serves, so the patched
 * bytes live in the client-module record for this run and the graph is
 * recomposed around them; a later start patches the then-current bundle again,
 * and a page that never receives the patch is simply the shell's own list.
 */

import { createHash } from 'node:crypto'

/** The client package whose view options menu this patch extends. */
export const WORKSPACE_CLIENT = '@deepseek-ai/dsh-client-ui-workspace'

/** First line of the inserted block; its presence means the bundle is already patched. */
export const MARKER = '/* dsh-purifier: running first */'

/**
 * The inserted helpers. `orderByActivity` and `orderForMode` are two functions
 * rather than one because the three call sites differ only in which account they
 * order, while the mode dispatch is the same everywhere; a single `orderForMode`
 * keeps `manual`, `running`, and the fallback one decision instead of three
 * copies that could drift. `runningFirstGroups` answers the same question one
 * level up, over the groups instead of the rows inside one.
 *
 * `runningChildCount`, `orderByRecency`, and `reconcileManualOrder` are declared
 * elsewhere in the same closure; function declarations hoist, so all of them are
 * in scope here.
 */
const ACTIVITY_HELPERS = `\t\t${MARKER}
\t\t/**
\t\t* Project known account members by live work: Sessions running now (their
\t\t* own turn or a running subagent) lead, then Sessions whose last run
\t\t* finished unread, and only then the remaining Sessions by recency. A
\t\t* pending interaction is work too — the turn is parked on the reader, not
\t\t* finished — so it leads with the running rows.
\t\t* @param sessionIds - authoritative account membership.
\t\t* @param list - current Session list snapshot (summaries and subagent catalogs).
\t\t* @param statuses - unified UI status by Session.
\t\t* @returns running first, then just-finished, then newest first; Session identity breaks ties.
\t\t*/
\t\tfunction orderByActivity(sessionIds, list, statuses) {
\t\t\treturn sessionIds.flatMap((id) => {
\t\t\t\tconst summary = list.byId[id];
\t\t\t\tif (summary === void 0) return [];
\t\t\t\tconst status = statuses.get(id);
\t\t\t\tconst running = (status?.running ?? summary.running) === true || runningChildCount(list, id, statuses) > 0;
\t\t\t\tconst waiting = status?.pendingInteraction != null;
\t\t\t\tconst finished = status?.completionUnread === true;
\t\t\t\treturn [{
\t\t\t\t\tid,
\t\t\t\t\trank: running || waiting ? 0 : finished ? 1 : 2,
\t\t\t\t\tstamp: typeof summary.updatedAt === "number" ? summary.updatedAt : 0
\t\t\t\t}];
\t\t\t}).sort((a, b) => {
\t\t\t\tif (a.rank !== b.rank) return a.rank - b.rank;
\t\t\t\tif (a.stamp !== b.stamp) return b.stamp - a.stamp;
\t\t\t\treturn a.id < b.id ? -1 : 1;
\t\t\t}).map((member) => member.id);
\t\t}
\t\t/**
\t\t* Lift the groups that hold live work above the groups that do not, keeping
\t\t* the shell's order inside each half. A group is live when one of its
\t\t* members is running, is parked on the reader, or has a running subagent —
\t\t* the same account a Session row is drawn by. Membership comes from the
\t\t* Workspaces rather than from the group's own session array, because a
\t\t* folded group leaves that array empty while its Sessions keep running.
\t\t*
\t\t* A partition and not a sort: two running groups never trade places while
\t\t* the other keeps writing, which is what a list a reader reaches for has to
\t\t* be able to promise. The hold flag is the two cases the order must stand
\t\t* still in — the nested workspace tree, where a child cannot leave its
\t\t* parent, and an in-flight Workspace drag, whose drop anchors are the
\t\t* registry's sibling order and would otherwise be handed to the wrong row.
\t\t* @param groups - the browser's group nodes, in registry order.
\t\t* @param workspaces - the shell's Workspaces, each with its membership.
\t\t* @param ungroupedSessionIds - the ungrouped bucket's membership.
\t\t* @param list - current Session list snapshot.
\t\t* @param statuses - unified UI status by Session.
\t\t* @param hold - whether the order must stand still.
\t\t* @returns the groups, live work first, each half in registry order.
\t\t*/
\t\tfunction runningFirstGroups(groups, workspaces, ungroupedSessionIds, list, statuses, hold) {
\t\t\tif (hold || groups.length < 2) return groups;
\t\t\tconst members = new Map(workspaces.map((workspace) => [workspace.workspaceId, workspace.sessionIds]));
\t\t\tmembers.set("", ungroupedSessionIds);
\t\t\tconst live = (group) => (members.get(group.key) ?? []).some((id) => {
\t\t\t\tconst summary = list.byId[id];
\t\t\t\tif (summary === void 0) return false;
\t\t\t\tconst status = statuses.get(id);
\t\t\t\treturn (status?.running ?? summary.running) === true
\t\t\t\t\t|| status?.pendingInteraction != null
\t\t\t\t\t|| runningChildCount(list, id, statuses) > 0;
\t\t\t});
\t\t\tconst running = [];
\t\t\tconst resting = [];
\t\t\tfor (const group of groups) (live(group) ? running : resting).push(group);
\t\t\treturn running.length === 0 || resting.length === 0 ? groups : [...running, ...resting];
\t\t}
\t\t/**
\t\t* The base order for one account: the selected mode, with recency as the
\t\t* fallback that stored modes never name.
\t\t* @param sessionIds - authoritative account membership.
\t\t* @param orderBy - the mode the reader picked.
\t\t* @param list - current Session list snapshot.
\t\t* @param statuses - unified UI status by Session.
\t\t* @param savedOrder - the account's manual order, when one is stored.
\t\t* @param rowState - global pin and archive membership.
\t\t* @returns member ids in the selected order.
\t\t*/
\t\tfunction orderForMode(sessionIds, orderBy, list, statuses, savedOrder, rowState) {
\t\t\tif (orderBy === "running") return orderByActivity(sessionIds, list, statuses);
\t\t\tif (orderBy === "manual") return reconcileManualOrder(sessionIds, savedOrder, list.byId, rowState);
\t\t\treturn orderByRecency(sessionIds, list.byId);
\t\t}
`

/** The store's init, carrying the one-time v5 read and the new default. */
const STATE_INIT = `\t\t\t\t${MARKER}
\t\t\t\tinit: () => {
\t\t\t\t\tconst defaults = {
\t\t\t\t\t\tgroupBy: "workspace",
\t\t\t\t\t\torderBy: "running",
\t\t\t\t\t\tgroupExpansion: {},
\t\t\t\t\t\tsessionOrderByAccount: {},
\t\t\t\t\t\tarchivedFilter: "default"
\t\t\t\t\t};
\t\t\t\t\ttry {
\t\t\t\t\t\tconst previous = typeof localStorage === "undefined" ? null : JSON.parse(localStorage.getItem("dsh.workspace.view.v5") ?? "null");
\t\t\t\t\t\tif (previous !== null && typeof previous === "object" && !Array.isArray(previous)) return {
\t\t\t\t\t\t\t...defaults,
\t\t\t\t\t\t\t...previous,
\t\t\t\t\t\t\torderBy: previous.orderBy === "manual" ? "manual" : "running"
\t\t\t\t\t\t};
\t\t\t\t\t} catch {}
\t\t\t\t\treturn defaults;
\t\t\t\t},`

/** One menu item, drawn with the play glyph the primitives already ship. */
const MENU_ITEM = `\t\t\t\t\t{
\t\t\t\t\t\tid: "running",
\t\t\t\t\t\tlabel: t("orderBy.running"),
\t\t\t\t\t\ticon: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, {})
\t\t\t\t\t},`

/**
 * The anchored edits, in the order they must be applied. `count` is asserted
 * before any bytes are written: a missing anchor is an old build, a doubled one
 * is a bundle this patch no longer understands, and either one is a reason to
 * leave the shell alone rather than guess. An entry whose `find` and `replace`
 * are the same text asserts a name the patch relies on without editing the
 * bundle.
 */
const EDITS = [
  {
    label: 'activity helpers',
    count: 1,
    find: '\t\t/**\n\t\t* Reconcile a browser-local manual order',
    replace: `${ACTIVITY_HELPERS}\t\t/**\n\t\t* Reconcile a browser-local manual order`,
  },
  {
    label: 'store init',
    count: 1,
    find: '\t\t\t\tinit: () => ({\n\t\t\t\t\tgroupBy: "workspace",\n\t\t\t\t\torderBy: "updated",\n\t\t\t\t\tgroupExpansion: {},\n\t\t\t\t\tsessionOrderByAccount: {},\n\t\t\t\t\tarchivedFilter: "default"\n\t\t\t\t}),',
    replace: STATE_INIT,
  },
  {
    label: 'persist key',
    count: 1,
    find: '\t\t\t\tpersist: "dsh.workspace.view.v5",',
    replace: '\t\t\t\tpersist: "dsh.workspace.view.v6",',
  },
  {
    label: 'status snapshot',
    count: 1,
    find: '\t\t\tconst list = useSessions((state) => state);',
    replace: '\t\t\tconst list = useSessions((state) => state);\n\t\t\tconst statuses = useSessionStatus((state) => state);',
  },
  // The lift reads three names that are not in the memo it replaces — the
  // subagent counter it counts with, the tree flag that keeps the nested order,
  // and the drag state that keeps the drop anchors. They are asserted rather
  // than edited: a build that renamed one refuses the patch instead of serving
  // a list that throws on its first render.
  {
    label: 'group lift counter',
    count: 1,
    find: 'function runningChildCount(list, parentId, statuses)',
    replace: 'function runningChildCount(list, parentId, statuses)',
  },
  {
    label: 'group lift tree flag',
    count: 1,
    find: 'insertWorkspaceBefore, nestWorkspaces, groupExpansion',
    replace: 'insertWorkspaceBefore, nestWorkspaces, groupExpansion',
  },
  {
    label: 'group lift drag state',
    count: 1,
    find: 'const [workspaceDrag, setWorkspaceDrag] = (0, react.useState)(null);',
    replace: 'const [workspaceDrag, setWorkspaceDrag] = (0, react.useState)(null);',
  },
  {
    // The groups answer the same question one level up. The call site is the
    // tree's own derivation memo, where the membership, the statuses, the mode
    // and the drag state are all in scope; the two added dependencies are what
    // makes a Workspace starting work (or a drag beginning) re-derive the order.
    label: 'group order',
    count: 1,
    find: '\t\t\tconst groups = (0, react.useMemo)(() => deriveGroups(list, workspaces, rowState, statuses, {\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedOrder: ungroupedSessionIds\n\t\t\t}), [\n\t\t\t\tlist,\n\t\t\t\tworkspaces,\n\t\t\t\trowState,\n\t\t\t\tstatuses,\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedSessionIds\n\t\t\t]);',
    replace: '\t\t\tconst groups = (0, react.useMemo)(() => runningFirstGroups(deriveGroups(list, workspaces, rowState, statuses, {\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedOrder: ungroupedSessionIds\n\t\t\t}), workspaces, ungroupedSessionIds, list, statuses, nestWorkspaces || workspaceDrag !== null), [\n\t\t\t\tlist,\n\t\t\t\tworkspaces,\n\t\t\t\trowState,\n\t\t\t\tstatuses,\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedSessionIds,\n\t\t\t\tnestWorkspaces,\n\t\t\t\tworkspaceDrag\n\t\t\t]);',
  },
  {
    label: 'workspace order',
    count: 1,
    find: 'const baseOrder = orderBy === "updated" ? orderByRecency(memberIds, list.byId) : reconcileManualOrder(memberIds, sessionOrderByAccount[workspace.workspaceId], list.byId, orderState);',
    replace: 'const baseOrder = orderForMode(memberIds, orderBy, list, statuses, sessionOrderByAccount[workspace.workspaceId], orderState);',
  },
  {
    label: 'ungrouped order',
    count: 1,
    find: 'return pinCurrentBlank(orderBy === "updated" ? orderByRecency(ungroupedMemberIds, list.byId) : reconcileManualOrder(ungroupedMemberIds, sessionOrderByAccount[""], list.byId, orderState),',
    replace: 'return pinCurrentBlank(orderForMode(ungroupedMemberIds, orderBy, list, statuses, sessionOrderByAccount[""], orderState),',
  },
  {
    label: 'flat order',
    count: 1,
    find: 'return pinCurrentBlank(orderBy === "updated" ? orderByRecency(flatMemberIds, list.byId) : reconcileManualOrder(flatMemberIds, sessionOrderByAccount[FLAT_SESSION_ORDER_KEY], list.byId, orderState),',
    replace: 'return pinCurrentBlank(orderForMode(flatMemberIds, orderBy, list, statuses, sessionOrderByAccount[FLAT_SESSION_ORDER_KEY], orderState),',
  },
  {
    label: 'order memo dependencies',
    count: 3,
    find: '\t\t\t\tlist.byId,\n\t\t\t\torderBy,',
    replace: '\t\t\t\tlist.byId,\n\t\t\t\tlist.projectionsBySession,\n\t\t\t\tstatuses,\n\t\t\t\torderBy,',
  },
  {
    label: 'menu item',
    count: 1,
    find: '\t\t\t\t\t{\n\t\t\t\t\t\tid: "manual",\n\t\t\t\t\t\tlabel: t("orderBy.manual"),',
    replace: `${MENU_ITEM}\n\t\t\t\t\t{\n\t\t\t\t\t\tid: "manual",\n\t\t\t\t\t\tlabel: t("orderBy.manual"),`,
  },
  {
    label: 'menu selection',
    count: 1,
    find: 'else if (id === "manual" || id === "updated") onOrderPick(id);',
    replace: 'else if (id === "running" || id === "manual" || id === "updated") onOrderPick(id);',
  },
  {
    label: 'Chinese label',
    count: 1,
    find: '\t\t\t"orderBy.updated": "最近更新",',
    replace: '\t\t\t"orderBy.running": "运行中 / 刚运行完",\n\t\t\t"orderBy.updated": "最近更新",',
  },
  {
    label: 'English label',
    count: 1,
    find: '\t\t\t"orderBy.updated": "Last updated",',
    replace: '\t\t\t"orderBy.running": "Running / just finished",\n\t\t\t"orderBy.updated": "Last updated",',
  },
]

/**
 * Count a non-overlapping needle in a haystack.
 * @param haystack - text to search.
 * @param needle - text to find.
 * @returns the number of occurrences.
 */
function occurrences(haystack, needle) {
  let count = 0
  let at = haystack.indexOf(needle)
  while (at !== -1) {
    count += 1
    at = haystack.indexOf(needle, at + needle.length)
  }
  return count
}

/**
 * Rewrite the shipped workspace bundle into one that carries the activity
 * order. Every anchor is checked before a single replacement is applied, so a
 * failure leaves the caller's source untouched.
 * @param source - the bundle as the Host would serve it.
 * @returns the same bundle with the order menu, default, sort, and group lift.
 * @throws when an anchor is missing or no longer unique to one site.
 */
export function patchWorkspaceClient(source) {
  if (typeof source !== 'string' || source === '') throw new Error('workspace-order: the bundle is empty')
  if (source.includes(MARKER)) return source
  if (source.includes('"orderBy.running"')) throw new Error('workspace-order: this DSH build already carries a running order')
  for (const edit of EDITS) {
    const found = occurrences(source, edit.find)
    if (found !== edit.count) {
      throw new Error(`workspace-order: anchor "${edit.label}" appears ${found} time(s), expected ${edit.count} — this DSH build has moved it`)
    }
  }
  let patched = source
  for (const edit of EDITS) patched = patched.split(edit.find).join(edit.replace)
  return patched
}

/**
 * The revision a served bundle is addressed by: twelve hex characters, the
 * length the Host's own artifact revisions use. The patch changes the bytes, so
 * it must also change the revision; reusing the old one would leave a browser
 * that already has the module on screen with the old factory.
 * @param source - the patched bundle.
 * @returns its revision.
 */
function revisionOf(source) {
  return createHash('sha1').update(source).digest('hex').slice(0, 12)
}

/**
 * Install the patched bundle into the live client-module registry.
 *
 * The registry keeps one record per package: the parsed entry (id, revision,
 * URL and dependency edges), the bytes it serves, and the filesystem baseline
 * HMR compares against. This replaces the bytes and the revision, then rebuilds
 * the composed graph and publishes it, which is the same path a rebuilt client
 * bundle takes. A page opened afterwards receives the new graph in its boot
 * manifest; a page already open receives the change through the HMR graph
 * frame and reloads that one module.
 * @param clientModules - the Host's client-module registry.
 * @param logger - where a refusal is reported; the table is left alone either way.
 * @returns whether this call patched the bundle.
 */
export function installWorkspaceOrder(clientModules, logger = console) {
  const record = clientModules?.table?.get?.(WORKSPACE_CLIENT)
  if (record === undefined || record === null) return false
  const source = record.bundle?.toString('utf8')
  if (typeof source !== 'string' || source === '') return false
  if (source.includes(MARKER)) return false
  let patched
  try {
    patched = patchWorkspaceClient(source)
  } catch (error) {
    logger?.warn?.(`[purifier] the workspace order menu was left as shipped: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
  const rev = revisionOf(patched)
  const previousBundle = record.bundle
  const previousEntry = record.entry
  record.bundle = Buffer.from(patched, 'utf8')
  record.entry = {
    ...record.entry,
    rev,
    url: `plugins/??${WORKSPACE_CLIENT}/client.js&rev=${rev}`,
  }
  try {
    if (typeof clientModules.compose === 'function') clientModules.composed = clientModules.compose()
  } catch (error) {
    record.bundle = previousBundle
    record.entry = previousEntry
    logger?.warn?.(`[purifier] the workspace order menu was left as shipped: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
  clientModules.notifyGraphChanged?.()
  return true
}

/**
 * Keep the patch on the registry as the graph fills and changes.
 *
 * The registry composes its first graph before every plugin row has necessarily
 * reported its client half, so a single install can run one flush too early and
 * find no workspace record. This watches the graph the way HMR does: the first
 * attempt covers the usual case, and a record that arrives later — or a bundle
 * rebuilt from disk — is patched on the next graph. The attempt is deferred to a
 * microtask because the notification can itself come from this patch's compose,
 * and a nested publish would be the same graph twice.
 * @param clientModules - the Host's client-module registry.
 * @param logger - where a refusal is reported.
 * @returns a disposer that stops watching.
 */
export function watchWorkspaceOrder(clientModules, logger = console) {
  let disposed = false
  /** The bytes and entry the last successful patch replaced, for the disposer. */
  let replaced = null
  const attempt = () => {
    if (disposed) return
    const record = clientModules?.table?.get?.(WORKSPACE_CLIENT)
    if (record === undefined || record === null) return
    const source = record.bundle?.toString('utf8')
    if (typeof source === 'string' && !source.includes(MARKER)) {
      const before = { record, bundle: record.bundle, entry: record.entry }
      if (installWorkspaceOrder(clientModules, logger)) replaced = before
      return
    }
    installWorkspaceOrder(clientModules, logger)
  }
  const off = typeof clientModules?.onGraphChanged === 'function'
    ? clientModules.onGraphChanged(() => queueMicrotask(attempt))
    : () => {}
  attempt()
  return () => {
    disposed = true
    if (typeof off === 'function') off()
    // A plugin that is stood down puts the menu back: the record is restored
    // only while it still carries this patch, so a bundle rebuilt underneath
    // the plugin is never replaced with bytes older than the build.
    const current = clientModules?.table?.get?.(WORKSPACE_CLIENT)
    if (replaced === null || current !== replaced.record || replaced.record.bundle?.toString('utf8').includes(MARKER) !== true) return
    replaced.record.bundle = replaced.bundle
    replaced.record.entry = replaced.entry
    try {
      if (typeof clientModules.compose === 'function') clientModules.composed = clientModules.compose()
    } catch (error) {
      logger?.warn?.(`[purifier] the workspace bundle could not be restored: ${error instanceof Error ? error.message : String(error)}`)
      return
    }
    clientModules.notifyGraphChanged?.()
  }
}
