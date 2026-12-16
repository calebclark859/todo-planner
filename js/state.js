// state.js: the app's data in memory, plus every operation that changes it.
// This file never touches the page (HTML). Each change is saved immediately.
// Rule (invariant): there is always at least one list, and activeListId points to one.

let appData = loadData();

// ===== Lists =====

function getLists() {
  return appData.lists;
}

function findList(id) {
  return appData.lists.find(list => list.id === id) || null;
}

function getActiveList() {
  return findList(appData.activeListId) || appData.lists[0];
}

function setActiveList(id) {
  if (!findList(id)) return;
  appData.activeListId = id;
  saveData(appData);
}

// Returns the new list (which becomes active), or null if the name was blank.
// `style` is { emoji, color }; anything missing or invalid falls back to a default.
function addList(name, style = {}) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const emoji = style.emoji || DEFAULT_EMOJI;
  const color = isValidColor(style.color) ? style.color : nextListColor();
  const list = makeList(trimmed, emoji, color);
  appData.lists.push(list);
  appData.order.push(list.id); // new lists start loose, at the bottom of the sidebar
  appData.activeListId = list.id;
  saveData(appData);
  return list;
}

// Change a list's emoji and/or color. Pass only what changes, e.g. { color: '#5E6B2E' }.
function updateListStyle(id, style) {
  const list = findList(id);
  if (!list) return;
  if (style.emoji) list.emoji = style.emoji;
  if (isValidColor(style.color)) list.color = style.color;
  saveData(appData);
}

// Suggest a color no list is using yet (or cycle through them if all are taken).
function nextListColor() {
  const used = new Set(appData.lists.map(list => list.color));
  const unused = LIST_COLORS.find(c => !used.has(c.value));
  return (unused || LIST_COLORS[appData.lists.length % LIST_COLORS.length]).value;
}

function renameList(id, name) {
  const list = findList(id);
  const trimmed = name.trim();
  if (!list || !trimmed) return;
  list.name = trimmed;
  saveData(appData);
}

// Deletes a list AND its items. Refuses to delete the only list. Returns true if deleted.
function deleteList(id) {
  if (appData.lists.length <= 1 || !findList(id)) return false;
  appData.lists = appData.lists.filter(list => list.id !== id);
  appData.items = appData.items.filter(item => item.listId !== id);
  removeFromSidebar(id);
  if (appData.activeListId === id) appData.activeListId = appData.lists[0].id;
  saveData(appData);
  return true;
}

// ===== Sidebar order + groups =====
// appData.order = the top level (loose list ids and group ids, mixed).
// group.listIds = the lists inside a group. A list is in exactly one of these.

function findGroup(id) {
  return appData.groups.find(group => group.id === id) || null;
}

function getGroups() {
  return appData.groups;
}

// The group a list is in, or null if it's loose.
function findGroupOfList(listId) {
  return appData.groups.find(group => group.listIds.includes(listId)) || null;
}

// The sidebar as a tree, ready to draw:
// [{ type: 'group', group, lists: [...] }, { type: 'list', list }, ...]
function getSidebarTree() {
  return appData.order.map(id => {
    const group = findGroup(id);
    if (group) return { type: 'group', group, lists: group.listIds.map(findList).filter(Boolean) };
    const list = findList(id);
    return list ? { type: 'list', list } : null;
  }).filter(Boolean);
}

// Every list, top to bottom as the sidebar shows them (groups' lists in place).
function getListsInSidebarOrder() {
  return getSidebarTree().flatMap(node => node.type === 'group' ? node.lists : [node.list]);
}

// Take an id out of wherever it sits (top level or any group). Every move starts
// with this, so "where is it now?" never needs special cases.
function removeFromSidebar(id) {
  appData.order = appData.order.filter(x => x !== id);
  appData.groups.forEach(group => { group.listIds = group.listIds.filter(x => x !== id); });
}

// Keep an index inside 0..length (anything bigger means "at the end").
function clampIndex(index, length) {
  return Math.min(Math.max(0, index), length);
}

// Move a list to position `index` at the top level (groupId null) or inside a group.
// `index` counts positions AFTER the list has been taken out of its old spot.
function moveList(listId, groupId, index) {
  if (!findList(listId)) return;
  const group = groupId ? findGroup(groupId) : null;
  if (groupId && !group) return;
  removeFromSidebar(listId);
  const target = group ? group.listIds : appData.order;
  target.splice(clampIndex(index, target.length), 0, listId);
  saveData(appData);
}

// Groups only live at the top level.
function moveGroup(groupId, index) {
  if (!findGroup(groupId)) return;
  removeFromSidebar(groupId);
  appData.order.splice(clampIndex(index, appData.order.length), 0, groupId);
  saveData(appData);
}

// Keyboard moves: one step up (-1) or down (+1) inside the current container.
function nudge(id, delta) {
  const container = findGroupOfList(id)?.listIds || appData.order;
  const from = container.indexOf(id);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= container.length) return;
  container.splice(from, 1);
  container.splice(to, 0, id);
  saveData(appData);
}

// Used by the Style panel's "Group" menu. Joining a group puts the list at its end;
// leaving one puts it right below that group, so it stays where you were looking.
function setListGroup(listId, groupId) {
  const current = findGroupOfList(listId);
  if ((current ? current.id : null) === groupId) return;
  if (groupId) {
    moveList(listId, groupId, Infinity);
  } else {
    moveList(listId, null, appData.order.indexOf(current.id) + 1);
  }
}

// New groups start empty, at the bottom of the sidebar. Returns the group (or null if blank).
function addGroup(name) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const group = makeGroup(trimmed);
  appData.groups.push(group);
  appData.order.push(group.id);
  saveData(appData);
  return group;
}

function renameGroup(id, name) {
  const group = findGroup(id);
  const trimmed = name.trim();
  if (!group || !trimmed) return;
  group.name = trimmed;
  saveData(appData);
}

// Deleting a group never deletes lists: they drop out to the top level,
// in the same spot the group was.
function deleteGroup(id) {
  const group = findGroup(id);
  if (!group) return;
  const at = appData.order.indexOf(id);
  appData.order.splice(at, 1, ...group.listIds);
  appData.groups = appData.groups.filter(g => g.id !== id);
  saveData(appData);
}

// ===== Items =====

function getItemsForList(listId) {
  return appData.items.filter(item => item.listId === listId);
}

function findItem(id) {
  return appData.items.find(item => item.id === id) || null;
}

// Returns the new item, or null if the name was blank.
// `details` is optional, and so is everything in it:
//   { listId, priority, dueDate, dueTime, notes }
// Missing or invalid values fall back to the defaults (active list, no priority, no date, no notes).
function addItem(name, details = {}) {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const dueDate = cleanDate(details.dueDate);
  const item = {
    id: makeId(),
    listId: findList(details.listId) ? details.listId : getActiveList().id,
    name: trimmed,
    notes: typeof details.notes === 'string' ? details.notes : '',
    priority: cleanPriority(details.priority || 0),  // 0 = none, 1–10 (10 = most important)
    dueDate,                                          // "YYYY-MM-DD" or null
    dueTime: dueDate ? cleanTime(details.dueTime) : null, // "HH:MM" or null (needs a date)
    done: false,
    doneAt: null,
    createdAt: Date.now(),
    subtasks: [],                                     // [{ id, name, done }], see cleanSubtasks()
  };
  appData.items.push(item);
  saveData(appData);
  return item;
}

// `changes` is an object like { name: 'New name', dueDate: '2026-11-20' }
function updateItem(id, changes) {
  const item = findItem(id);
  if (!item) return;
  Object.assign(item, changes);
  item.priority = cleanPriority(item.priority);
  item.subtasks = cleanSubtasks(item.subtasks); // e.g. drops steps left blank in the edit panel
  saveData(appData);
}

// ===== Sub-tasks (steps) =====
// One level only: a task has steps, steps don't have steps.
// Finishing every step does NOT finish the task; the progress bar just fills up.

// Add a step to the end of a task's checklist. Returns it, or null if the name was blank.
function addSubtask(itemId, name) {
  const item = findItem(itemId);
  const trimmed = name.trim();
  if (!item || !trimmed) return null;
  const sub = { id: makeId(), name: trimmed.slice(0, 200), done: false };
  item.subtasks.push(sub);
  saveData(appData);
  return sub;
}

function toggleSubtask(itemId, subId) {
  const sub = findItem(itemId)?.subtasks.find(s => s.id === subId);
  if (!sub) return;
  sub.done = !sub.done;
  saveData(appData);
}

// { done, total } for a task's steps, e.g. { done: 2, total: 4 }.
function getSubtaskProgress(item) {
  return { done: item.subtasks.filter(s => s.done).length, total: item.subtasks.length };
}

// Every unfinished task, from every list, that has a score above 0
// (a priority and/or an upcoming due date). Movies with no date or
// priority stay out. score() lives in score.js; it's only *called* after
// every script has loaded, so the load order doesn't matter here.
function getNextItems(now) {
  return appData.items.filter(item => !item.done && score(item, now) > 0);
}

// Every unfinished task from every list, urgent or not (used when searching To-do next,
// so "Search all lists" really finds a movie with no date or priority).
function getUnfinishedItems() {
  return appData.items.filter(item => !item.done);
}

// Swap in a whole new data set (used by Import). The caller must pass
// data that already went through migrate(), so it's known to be valid.
function replaceAllData(data) {
  appData = data;
  saveData(appData);
}

function toggleDone(id) {
  const item = findItem(id);
  if (!item) return;
  item.done = !item.done;
  item.doneAt = item.done ? Date.now() : null;
  saveData(appData);
}

function deleteItem(id) {
  appData.items = appData.items.filter(item => item.id !== id);
  saveData(appData);
}
