// storage.js: everything about saving and loading data.
// No other file touches localStorage directly; they call these functions.

const STORAGE_KEY = 'planner-data';
const CURRENT_VERSION = 1;

function emptyData() {
  return { version: CURRENT_VERSION, items: [] };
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
    return migrate(JSON.parse(raw));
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

// Upgrade older saved data to the current shape.
// Later milestones add steps here, e.g. "if (data.version === 1) { ...convert to v2... }".
function migrate(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
    throw new Error('Saved data has an unexpected shape');
  }
  return data;
}
