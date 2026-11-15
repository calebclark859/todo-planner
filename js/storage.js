// storage.js: everything about saving and loading data.
// No other file touches localStorage directly; they call these functions.

const STORAGE_KEY = 'planner-data';
const CURRENT_VERSION = 2;

// Unique IDs. randomUUID is built into modern browsers;
// the fallback combines the time with a random number.
function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function makeList(name) {
  return { id: makeId(), name, createdAt: Date.now() };
}

function emptyData() {
  const list = makeList('My List');
  return { version: CURRENT_VERSION, activeListId: list.id, lists: [list], items: [] };
}

// Read saved data from the browser. Always returns a valid data object.
function loadData() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    console.error('localStorage is not available:', err);
    return emptyData();
  }

  if (raw === null) return emptyData(); // first time the app is opened

  try {
    const data = migrate(JSON.parse(raw));
    saveData(data); // store the upgraded shape right away
    return data;
  } catch (err) {
    // Saved text is corrupted. Keep a copy so it isn't lost, then start fresh.
    console.error('Saved data could not be read; a copy was kept under "' +
                  STORAGE_KEY + '-corrupt".', err);
    try { localStorage.setItem(STORAGE_KEY + '-corrupt', raw); } catch (_) { /* ignore */ }
    return emptyData();
  }
}

// Write the whole data object to the browser.
function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Could not save data:', err);
  }
}

// Upgrade older saved data to the current shape, one version at a time.
// Each "if" block converts version N into version N+1, so very old data
// passes through every step in order.
function migrate(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
    throw new Error('Saved data has an unexpected shape');
  }

  // v1 → v2: items had no lists or dates. Put them all in "My List".
  if (data.version === 1) {
    const list = makeList('My List');
    data = {
      version: 2,
      activeListId: list.id,
      lists: [list],
      items: data.items.map(item => ({ ...item, listId: list.id, dueDate: null, dueTime: null })),
    };
  }

  if (data.version !== CURRENT_VERSION || !Array.isArray(data.lists)) {
    throw new Error('Unknown data version: ' + data.version);
  }

  // Repairs: there must be at least one list, and the active list must exist.
  if (data.lists.length === 0) data.lists.push(makeList('My List'));
  if (!data.lists.some(list => list.id === data.activeListId)) {
    data.activeListId = data.lists[0].id;
  }
  return data;
}
