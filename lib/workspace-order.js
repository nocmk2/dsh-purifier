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
 *   - `recentFirstGroups`: the groups answer the same question one level up. A
 *     Workspace's activity is the newest updatedAt among its members, and the
 *     groups are ordered by it newest-first, with registry order breaking ties.
 *     It stands down in the nested workspace tree (a child cannot leave its
 *     parent) and while a Workspace is being dragged (the drop anchors are the
 *     registry's sibling order).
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
 * copies that could drift. `recentFirstGroups` answers the same question one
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
\t\t* Order the groups by the newest thing that happened in each, newest first:
\t\t* the question a Session row answers, asked one level up.
\t\t*
\t\t* A Workspace is a folder of Sessions, so "when was this active" is the newest
\t\t* updatedAt among its members; the ungrouped bucket answers with its own
\t\t* membership. Ties keep the registry order, and the index is carried into the
\t\t* comparison rather than left to the sort breaking them: two Workspaces quiet
\t\t* for the same minute must not trade places between two passes of one list.
\t\t*
\t\t* Membership comes from the Workspaces rather than from the group's own session
\t\t* array, because a folded group leaves that array empty while its Sessions keep
\t\t* writing. The hold flag is the two cases the order must stand still in — the
\t\t* nested workspace tree, where a child cannot leave its parent, and an in-flight
\t\t* Workspace drag, whose drop anchors are the registry's sibling order.
\t\t* @param groups - the browser's group nodes, in registry order.
\t\t* @param workspaces - the shell's Workspaces, each with its membership.
\t\t* @param ungroupedSessionIds - the ungrouped bucket's membership.
\t\t* @param list - current Session list snapshot.
\t\t* @param hold - whether the order must stand still.
\t\t* @returns the groups, most recently active first, or the same array when the
\t\t* registry already is that order.
\t\t*/
\t\tfunction recentFirstGroups(groups, workspaces, ungroupedSessionIds, list, hold) {
\t\t\tif (hold || groups.length < 2) return groups;
\t\t\tconst members = new Map(workspaces.map((workspace) => [workspace.workspaceId, workspace.sessionIds]));
\t\t\tmembers.set("", ungroupedSessionIds);
\t\t\tconst newest = (group) => {
\t\t\t\tlet at = -1;
\t\t\t\tfor (const id of members.get(group.key) ?? []) {
\t\t\t\t\tconst summary = list.byId[id];
\t\t\t\t\tif (summary === void 0) continue;
\t\t\t\t\tconst stamp = Number(summary.updatedAt);
\t\t\t\t\tif (Number.isFinite(stamp) && stamp > at) at = stamp;
\t\t\t\t}
\t\t\t\treturn at;
\t\t\t};
\t\t\tconst ordered = groups
\t\t\t\t.map((group, index) => ({ group, index, at: newest(group) }))
\t\t\t\t.sort((left, right) => (right.at - left.at) || (left.index - right.index))
\t\t\t\t.map((entry) => entry.group);
\t\t\tconst same = ordered.every((group, index) => group === groups[index]);
\t\t\treturn same ? groups : ordered;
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

/**
 * The placeholder for the primitives module binding inside inserted code. A
 * bundle's binding is not a constant: the 0.2 build imported
 * `@deepseek-ai/dsh-client-ui-primitives` into
 * `_deepseek_ai_dsh_client_ui_primitives`, while 0.3.0-rc.2 imports the
 * `/client` entry into `_deepseek_ai_dsh_client_ui_primitives_client`. Hard
 * coding either name builds a menu item that throws on its first render in the
 * other build — and a throw inside the workspace slot takes the whole Session
 * list down with it. {@link primitiveAlias} reads the binding the bundle
 * actually declares and {@link patchWorkspaceClient} writes it into the code.
 */
const PRIMITIVES = '__PURIFIER_UI_PRIMITIVES__'

/** The require that binds the primitives module, whose local name varies by build. */
const PRIMITIVES_REQUIRE = /\b(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*["'`]@deepseek-ai\/dsh-client-ui-primitives(?:\/client)?["'`]\s*\)/

/** One menu item, drawn with the play glyph the primitives already ship. */
const MENU_ITEM = `\t\t\t\t\t{
\t\t\t\t\t\tid: "running",
\t\t\t\t\t\tlabel: t("orderBy.running"),
\t\t\t\t\t\ticon: (0, react_jsx_runtime.jsx)(${PRIMITIVES}.IconPlayOutlineRegular, {})
\t\t\t\t\t},`

/**
 * The identifier a bundle binds `@deepseek-ai/dsh-client-ui-primitives` to.
 * The bundle is a classic script whose factory receives a module-table
 * `require`; the generated identifier is the package name with non-word
 * characters flattened, plus the entry suffix when the build imports the
 * `/client` export. Reading the declaration instead of predicting it is what
 * keeps the inserted menu item from naming a binding the factory never made.
 * @param source - the bundle as the Host would serve it.
 * @returns the local identifier to call through.
 * @throws when the bundle does not require the primitives module as expected.
 */
function primitiveAlias(source) {
  const match = PRIMITIVES_REQUIRE.exec(source)
  if (match === null) {
    throw new Error('workspace-order: the primitives import moved — this build does not bind @deepseek-ai/dsh-client-ui-primitives')
  }
  return match[1]
}

/**
 * The anchored edits for the readable build, in the order they must be applied.
 * `count` is asserted before any bytes are written: a missing anchor is an old
 * build, a doubled one is a bundle this patch no longer understands, and either
 * one is a reason to leave the shell alone rather than guess. An entry whose
 * `find` and `replace` are the same text asserts a name the patch relies on
 * without editing the bundle.
 */
const EDITS_READABLE = [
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
    replace: '\t\t\tconst groups = (0, react.useMemo)(() => recentFirstGroups(deriveGroups(list, workspaces, rowState, statuses, {\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedOrder: ungroupedSessionIds\n\t\t\t}), workspaces, ungroupedSessionIds, list, nestWorkspaces || workspaceDrag !== null), [\n\t\t\t\tlist,\n\t\t\t\tworkspaces,\n\t\t\t\trowState,\n\t\t\t\tstatuses,\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedSessionIds,\n\t\t\t\tnestWorkspaces,\n\t\t\t\tworkspaceDrag\n\t\t\t]);',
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
 * The same sixteen edits against the bundle the current app ships, which is
 * minified: no indentation to anchor on, template literals where the readable
 * build had quoted strings, and one-line object literals.
 *
 * Every anchor here is a token sequence that survives minification — the
 * property names, the array the menu is built from, the labels' own keys — so a
 * build that renames one of those is refused rather than guessed at. The
 * replacement text keeps this patch's own spelling (double quotes, spaces,
 * indented dependency lists) because JavaScript does not care which quote a
 * literal uses, and a reader diffing the result does.
 */
const EDITS_MINIFIED = [
  {
    label: 'activity helpers',
    count: 1,
    find: 'function reconcileManualOrder(',
    replace: `${ACTIVITY_HELPERS}function reconcileManualOrder(`,
  },
  {
    label: 'store init',
    count: 1,
    find: 'init:()=>({groupBy:`workspace`,orderBy:`updated`,groupExpansion:{},sessionOrderByAccount:{},archivedFilter:`default`}),',
    replace: STATE_INIT,
  },
  {
    label: 'persist key',
    count: 1,
    find: 'persist:`dsh.workspace.view.v5`,',
    replace: 'persist: "dsh.workspace.view.v6",',
  },
  {
    // The three sorts read the status board and this component declares only the
    // Session list, so the patch declares the other. Its parameter is `state`
    // here where the other two components that declare one call it `s`, which is
    // what makes this anchor unique.
    label: 'status snapshot',
    count: 1,
    find: 'const list=useSessions(state=>state);',
    replace: 'const list=useSessions(state=>state);const statuses=useSessionStatus(state=>state);',
  },
  {
    label: 'group lift counter',
    count: 1,
    find: 'function runningChildCount(list,parentId,statuses)',
    replace: 'function runningChildCount(list,parentId,statuses)',
  },
  {
    label: 'group lift tree flag',
    count: 1,
    find: 'insertWorkspaceBefore,nestWorkspaces,groupExpansion',
    replace: 'insertWorkspaceBefore,nestWorkspaces,groupExpansion',
  },
  {
    label: 'group lift drag state',
    count: 1,
    find: 'const[workspaceDrag,setWorkspaceDrag]=(0,react.useState)(null);',
    replace: 'const[workspaceDrag,setWorkspaceDrag]=(0,react.useState)(null);',
  },
  {
    label: 'group order',
    count: 1,
    find: 'const groups=(0,react.useMemo)(()=>deriveGroups(list,workspaces,rowState,statuses,{expandedGroups,ungroupedOrder:ungroupedSessionIds}),[list,workspaces,rowState,statuses,expandedGroups,ungroupedSessionIds]);',
    replace: 'const groups=(0,react.useMemo)(()=>recentFirstGroups(deriveGroups(list,workspaces,rowState,statuses,{expandedGroups,ungroupedOrder:ungroupedSessionIds}),workspaces,ungroupedSessionIds,list,nestWorkspaces || workspaceDrag !== null),[\n\t\t\t\tlist,\n\t\t\t\tworkspaces,\n\t\t\t\trowState,\n\t\t\t\tstatuses,\n\t\t\t\texpandedGroups,\n\t\t\t\tungroupedSessionIds,\n\t\t\t\tnestWorkspaces,\n\t\t\t\tworkspaceDrag\n\t\t\t]);',
  },
  {
    label: 'workspace order',
    count: 1,
    find: 'const baseOrder=orderBy===`updated`?orderByRecency(memberIds,list.byId):reconcileManualOrder(memberIds,sessionOrderByAccount[workspace.workspaceId],list.byId,orderState);',
    replace: 'const baseOrder = orderForMode(memberIds, orderBy, list, statuses, sessionOrderByAccount[workspace.workspaceId], orderState);',
  },
  {
    label: 'ungrouped order',
    count: 1,
    find: 'return pinCurrentBlank(orderBy===`updated`?orderByRecency(ungroupedMemberIds,list.byId):reconcileManualOrder(ungroupedMemberIds,sessionOrderByAccount[``],list.byId,orderState),',
    replace: 'return pinCurrentBlank(orderForMode(ungroupedMemberIds, orderBy, list, statuses, sessionOrderByAccount[""], orderState),',
  },
  {
    label: 'flat order',
    count: 1,
    find: 'return pinCurrentBlank(orderBy===`updated`?orderByRecency(flatMemberIds,list.byId):reconcileManualOrder(flatMemberIds,sessionOrderByAccount[FLAT_SESSION_ORDER_KEY],list.byId,orderState),',
    replace: 'return pinCurrentBlank(orderForMode(flatMemberIds, orderBy, list, statuses, sessionOrderByAccount[FLAT_SESSION_ORDER_KEY], orderState),',
  },
  {
    label: 'order memo dependencies',
    count: 3,
    find: 'list.byId,orderBy,',
    replace: 'list.byId,list.projectionsBySession,\n\t\t\t\tstatuses,orderBy,',
  },
  {
    label: 'menu item',
    count: 1,
    find: '{id:`manual`,label:t(`orderBy.manual`),',
    replace: `${MENU_ITEM}{id:\`manual\`,label:t(\`orderBy.manual\`),`,
  },
  {
    label: 'menu selection',
    count: 1,
    find: 'else if(id===`manual`||id===`updated`)onOrderPick(id);',
    replace: 'else if (id === "running" || id === "manual" || id === "updated") onOrderPick(id);',
  },
  {
    label: 'Chinese label',
    count: 1,
    find: '"orderBy.updated":`最近更新`,',
    replace: '"orderBy.running": "运行中 / 刚运行完",\n\t\t\t"orderBy.updated":`最近更新`,',
  },
  {
    label: 'English label',
    count: 1,
    find: '"orderBy.updated":`Last updated`,',
    replace: '"orderBy.running": "Running / just finished",\n\t\t\t"orderBy.updated":`Last updated`,',
  },
]

/**
 * The bundle shapes this patch knows, newest anchor set last. A build answers to
 * the shape whose every anchor is present exactly as often as declared; the two
 * sets are disjoint (one indents its literals, the other has no indentation at
 * all), so a bundle cannot accidentally satisfy both.
 */
const SHAPES = [
  { name: 'readable', edits: EDITS_READABLE },
  { name: 'minified', edits: EDITS_MINIFIED },
]

/**
 * The anchor sets, for the tests that keep each of them honest: a shape nothing
 * on this machine exercises is a shape that rots, and only one of the two can be
 * the bundle the installed app ships.
 */
export const ANCHOR_SHAPES = SHAPES

/**
 * The anchor set a bundle answers to.
 *
 * The nearest shape is the one that matched the most anchors; when none match
 * every anchor, its first miss is the one reported, because that is the anchor a
 * maintainer has to read first. The error is the whole of what the caller sees
 * on a refusal, so it names the label, the count and the shape.
 * @param source - the bundle to classify.
 * @returns the matching shape.
 * @throws when no shape matches every anchor.
 */
export function shapeOf(source) {
  let closest = null
  for (const shape of SHAPES) {
    let seen = 0
    let missed = null
    for (const edit of shape.edits) {
      const found = occurrences(source, edit.find)
      if (found !== edit.count) {
        missed = { edit, found }
        break
      }
      seen += 1
    }
    if (missed === null) return shape
    if (closest === null || seen > closest.seen) closest = { shape, seen, missed }
  }
  const { edit, found } = closest.missed
  throw new Error(`workspace-order: anchor "${edit.label}" appears ${found} time(s), expected ${edit.count} — this DSH build has moved it (closest shape: ${closest.shape.name}, ${closest.seen}/${closest.shape.edits.length} anchors)`)
}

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
 * order. Every anchor of the matching shape is checked before a single
 * replacement is applied, so a failure leaves the caller's source untouched.
 * @param source - the bundle as the Host would serve it.
 * @returns the same bundle with the order menu, default, sort, and group lift.
 * @throws when no known shape matches, or an anchor is missing or doubled.
 */
export function patchWorkspaceClient(source) {
  if (typeof source !== 'string' || source === '') throw new Error('workspace-order: the bundle is empty')
  if (source.includes(MARKER)) return source
  if (source.includes('"orderBy.running"')) throw new Error('workspace-order: this DSH build already carries a running order')
  const shape = shapeOf(source)
  const primitives = primitiveAlias(source)
  let patched = source
  for (const edit of shape.edits) {
    const replacement = edit.replace.split(PRIMITIVES).join(primitives)
    patched = patched.split(edit.find).join(replacement)
  }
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

/** One live fallback wrapper per registry, and how many watchers own it. */
const BUNDLE_FALLBACKS = new WeakMap()

/**
 * Whether a request is the single-resource client bundle fallback for one
 * package. The module system first requests a batch; when that batch fails it
 * retries each row at `<id>/client.js&rev=<revision>`.
 * @param url - the URL handed to the registry's bundle reader.
 * @param id - the package id the fallback is scoped to.
 * @returns whether this URL names exactly that package's solo client bundle.
 */
function isSoloClientBundle(url, id) {
  if (typeof url !== 'string') return false
  let parsed
  try {
    parsed = new URL(url, 'http://dsh.invalid')
  } catch {
    return false
  }
  if (parsed.pathname !== '/plugins/') return false
  const prefix = `??${id}/client.js&rev=`
  if (!parsed.search.startsWith(prefix)) return false
  return /^[^&#]*$/.test(parsed.search.slice(prefix.length))
}

/**
 * Serve the patched workspace bundle when a page asks for a revision of its
 * solo URL that the registry can no longer answer.
 *
 * The graph and the page's boot manifest are produced at different moments.
 * A Host that restarted under an open window, or one whose HMR moved the
 * workspace revision while a batch was in flight, leaves the page asking for
 * the older revision. The batch request is remembered by the registry for one
 * generation, but the per-package fallback the client uses after a failed batch
 * is not: a 404 there makes the workspace module — and every module that
 * injects it — fail to activate.
 *
 * The record still holds this patch's bytes, so answer that one package's solo
 * URL with them. A live registry response always wins; only a 404 reaches here,
 * and the result is `no-store` because the old URL no longer identifies the
 * bytes it serves. Scope the fallback to the package this plugin rewrites.
 * @param clientModules - the Host's client-module registry.
 * @returns a disposer that removes the fallback when its last watcher stops.
 */
function installWorkspaceBundleFallback(clientModules) {
  const original = clientModules?.bundleResource
  if (typeof original !== 'function') return () => {}
  const existing = BUNDLE_FALLBACKS.get(clientModules)
  if (existing !== undefined) {
    existing.refs += 1
    return () => releaseWorkspaceBundleFallback(clientModules, existing)
  }
  /** @param method - HTTP method. @param url - plugin resource URL. */
  const fallback = async function (method, url) {
    const response = await original.call(this, method, url)
    if (response?.status !== 404 || !isSoloClientBundle(url, WORKSPACE_CLIENT)) return response
    const bundle = this.table?.get?.(WORKSPACE_CLIENT)?.bundle?.toString?.('utf8')
    if (typeof bundle !== 'string' || !bundle.includes(MARKER)) return response
    return {
      status: 200,
      headers: {
        'content-type': 'text/javascript; charset=utf-8',
        'cache-control': 'no-store',
      },
      ...(method === 'HEAD' ? {} : { body: Buffer.from(bundle, 'utf8') }),
    }
  }
  const entry = { refs: 1, original, fallback }
  BUNDLE_FALLBACKS.set(clientModules, entry)
  clientModules.bundleResource = fallback
  return () => releaseWorkspaceBundleFallback(clientModules, entry)
}

/**
 * Drop one ownership of the bundle fallback, restoring the registry's own
 * reader once the last watcher has gone.
 * @param clientModules - the Host's client-module registry.
 * @param entry - the wrapper that ownership was taken for.
 */
function releaseWorkspaceBundleFallback(clientModules, entry) {
  entry.refs -= 1
  if (entry.refs > 0) return
  BUNDLE_FALLBACKS.delete(clientModules)
  if (clientModules.bundleResource === entry.fallback) clientModules.bundleResource = entry.original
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
  const stopFallback = installWorkspaceBundleFallback(clientModules)
  const off = typeof clientModules?.onGraphChanged === 'function'
    ? clientModules.onGraphChanged(() => queueMicrotask(attempt))
    : () => {}
  attempt()
  return () => {
    disposed = true
    if (typeof off === 'function') off()
    try {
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
    } finally {
      stopFallback()
    }
  }
}
