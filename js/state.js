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
  if (appData.activeListId === id) appData.activeListId = appData.lists[0].id;
  saveData(appData);
  return true;
}

// ===== Items =====

function getItemsForList(listId) {
  return appData.items.filter(item => item.listId === listId);
}

function findItem(id) {
  return appData.items.find(item => item.id === id) || null;
}

// Adds to the active list. Returns the new item, or null if the name was blank.
function addItem(name) {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const item = {
    id: makeId(),
    listId: getActiveList().id,
    name: trimmed,
    notes: '',
    priority: 0,     // 0 = none, 1–10 (10 = most important)
    dueDate: null,   // "YYYY-MM-DD" or null
    dueTime: null,   // "HH:MM" or null
    done: false,
    doneAt: null,
    createdAt: Date.now(),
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
  saveData(appData);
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
