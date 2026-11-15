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
function addList(name) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const list = makeList(trimmed);
  appData.lists.push(list);
  appData.activeListId = list.id;
  saveData(appData);
  return list;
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
