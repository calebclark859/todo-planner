// state.js: the app's data in memory, plus every operation that changes it.
// This file never touches the page (HTML). Each change is saved immediately.

let appData = loadData();

// Unique ID for each item. randomUUID is built into modern browsers;
// the fallback combines the time with a random number.
function makeId() {
  if (window.crypto && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getItems() {
  return appData.items;
}

function findItem(id) {
  return appData.items.find(item => item.id === id) || null;
}

// Returns the new item, or null if the name was blank.
function addItem(name) {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const item = {
    id: makeId(),
    name: trimmed,
    notes: '',
    done: false,
    doneAt: null,
    createdAt: Date.now(),
  };
  appData.items.push(item);
  saveData(appData);
  return item;
}

// `changes` is an object like { name: 'New name', notes: '...' }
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
