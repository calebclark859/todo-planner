// storage.js: everything about saving and loading data.
// No other file touches localStorage directly; they call these functions.

const STORAGE_KEY = 'planner-data';
const CURRENT_VERSION = 3;

// List colors. Each is dark enough for white button text to stay readable
// (contrast ratio of at least 4.5:1), since the open list's color themes the buttons.
const LIST_COLORS = [
  { name: 'Terracotta', value: '#A84A28' },
  { name: 'Olive',      value: '#5E6B2E' },
  { name: 'Ochre',      value: '#8A6418' },
  { name: 'Slate blue', value: '#4F6F82' },
  { name: 'Plum',       value: '#7E4E6E' },
  { name: 'Pine',       value: '#2F6B5E' },
];
const LIST_EMOJIS = ['📋', '📚', '🏠', '🎬', '🌍', '🛒', '💪', '🎵', '✈️', '🍳', '💼', '🎮'];
const DEFAULT_EMOJI = LIST_EMOJIS[0];

// Unique IDs. randomUUID is built into modern browsers;
// the fallback combines the time with a random number.
function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// A color must look exactly like "#A84A28" before it goes anywhere near the CSS.
function isValidColor(color) {
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
}

// Priority must be a whole number from 0 (none) to 10 (most important).
function cleanPriority(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 0;
}

function makeList(name, emoji = DEFAULT_EMOJI, color = LIST_COLORS[0].value) {
  return { id: makeId(), name, emoji, color, createdAt: Date.now() };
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

  // v2 → v3: lists get an emoji + color (colors handed out in turn); items get priority 0.
  if (data.version === 2) {
    data = {
      ...data,
      version: 3,
      lists: data.lists.map((list, i) => ({
        ...list,
        emoji: DEFAULT_EMOJI,
        color: LIST_COLORS[i % LIST_COLORS.length].value,
      })),
      items: data.items.map(item => ({ ...item, priority: 0 })),
    };
  }

  if (data.version !== CURRENT_VERSION || !Array.isArray(data.lists)) {
    throw new Error('Unknown data version: ' + data.version);
  }

  // Repairs: never trust stored data blindly, even data this app wrote.
  if (data.lists.length === 0) data.lists.push(makeList('My List'));
  data.lists.forEach(list => {
    if (typeof list.emoji !== 'string' || !list.emoji) list.emoji = DEFAULT_EMOJI;
    if (!isValidColor(list.color)) list.color = LIST_COLORS[0].value;
  });
  data.items.forEach(item => { item.priority = cleanPriority(item.priority); });
  if (!data.lists.some(list => list.id === data.activeListId)) {
    data.activeListId = data.lists[0].id;
  }
  return data;
}
