// storage.js: everything about saving and loading data.
// No other file touches localStorage directly; they call these functions.
// (One exception: theme.js saves the light/dark preference itself, because it
// has to run in <head>, before this file has loaded.)

const STORAGE_KEY = 'planner-data';
const CURRENT_VERSION = 5;

// List colors. `value` is what's saved; it's dark enough for white button text
// (contrast ratio of at least 4.5:1), since the open list's color themes the buttons.
// `dark` is the same hue lightened for dark mode, where it's used instead: light
// enough to read as text on the dark page, and for dark text on dark-mode buttons
// (every pair checked at 7:1 or better).
const LIST_COLORS = [
  { name: 'Terracotta', value: '#A84A28', dark: '#E39272' },
  { name: 'Olive',      value: '#5E6B2E', dark: '#B3C27A' },
  { name: 'Ochre',      value: '#8A6418', dark: '#DDB065' },
  { name: 'Slate blue', value: '#4F6F82', dark: '#93B8CE' },
  { name: 'Plum',       value: '#7E4E6E', dark: '#CFA0C0' },
  { name: 'Pine',       value: '#2F6B5E', dark: '#7CC4B0' },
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

// Due dates are "YYYY-MM-DD" (exactly 4 year digits) and times "HH:MM", the
// formats <input type="date"> and <input type="time"> produce. Anything else
// becomes null. (The date inputs also have max="9999-12-31", which stops the
// browser accepting a 5- or 6-digit year in the first place.)
function cleanDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
function cleanTime(value) {
  return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value) ? value : null;
}

// Priority must be a whole number from 0 (none) to 10 (most important).
function cleanPriority(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 0;
}

// Sub-tasks ("steps") are a checklist inside a task: [{ id, name, done }], in display order.
// This cleans any array into that shape: non-objects and blank names are dropped,
// names are trimmed and capped at 200 characters (like task names), and a missing or
// repeated id gets a fresh one. Used when loading/importing AND when the edit panel saves.
function cleanSubtasks(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value
    .filter(sub => sub && typeof sub.name === 'string' && sub.name.trim())
    .map(sub => {
      let id = typeof sub.id === 'string' && sub.id ? sub.id : makeId();
      if (seen.has(id)) id = makeId();
      seen.add(id);
      return { id, name: sub.name.trim().slice(0, 200), done: sub.done === true };
    });
}

function makeList(name, emoji = DEFAULT_EMOJI, color = LIST_COLORS[0].value) {
  return { id: makeId(), name, emoji, color, createdAt: Date.now() };
}

function makeGroup(name) {
  return { id: makeId(), name, listIds: [], createdAt: Date.now() };
}

// `order` is the sidebar's top level: loose list ids and group ids, mixed, in display order.
// Lists inside a group are in that group's `listIds` instead. Every list is in exactly ONE place.
function emptyData() {
  const list = makeList('My List');
  return { version: CURRENT_VERSION, activeListId: list.id, lists: [list], groups: [], order: [list.id], items: [] };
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

  // v3 → v4: list groups. No groups yet, and every list is loose, in the order it was created
  // (the same order the sidebar already showed), so nothing moves after the upgrade.
  if (data.version === 3) {
    const lists = Array.isArray(data.lists) ? data.lists : [];
    data = {
      ...data,
      version: 4,
      groups: [],
      order: lists.filter(list => list && typeof list.id === 'string').map(list => list.id),
    };
  }

  // v4 → v5: sub-tasks. Every existing task starts with an empty checklist.
  if (data.version === 4) {
    data = { ...data, version: 5, items: data.items.map(item => ({ ...item, subtasks: [] })) };
  }

  if (data.version !== CURRENT_VERSION || !Array.isArray(data.lists)) {
    throw new Error('Unknown data version: ' + data.version);
  }

  // Repairs: never trust stored data blindly, even data this app wrote
  // (and especially an imported file, which could contain anything).
  data.lists = data.lists.filter(list => list && typeof list.id === 'string');
  if (data.lists.length === 0) data.lists.push(makeList('My List'));
  data.lists.forEach(list => {
    if (typeof list.name !== 'string' || !list.name.trim()) list.name = 'Untitled list';
    if (typeof list.emoji !== 'string' || !list.emoji) list.emoji = DEFAULT_EMOJI;
    if (!isValidColor(list.color)) list.color = LIST_COLORS[0].value;
    if (typeof list.createdAt !== 'number') list.createdAt = Date.now();
  });

  const listIds = new Set(data.lists.map(list => list.id));
  data.items = data.items.filter(item =>
    item && typeof item.id === 'string' && typeof item.name === 'string' && listIds.has(item.listId));
  data.items.forEach(item => {
    if (typeof item.notes !== 'string') item.notes = '';
    item.priority = cleanPriority(item.priority);
    item.dueDate = cleanDate(item.dueDate);
    item.dueTime = item.dueDate ? cleanTime(item.dueTime) : null; // a time needs a date
    item.done = item.done === true;
    if (!item.done || typeof item.doneAt !== 'number') item.doneAt = item.done ? Date.now() : null;
    if (typeof item.createdAt !== 'number') item.createdAt = Date.now();
    item.subtasks = cleanSubtasks(item.subtasks);
  });

  repairSidebar(data, listIds);

  if (!listIds.has(data.activeListId)) data.activeListId = data.lists[0].id;
  return data;
}

// Make groups + order obey the rule "every list is in exactly one place".
// Bad entries are dropped, duplicates are removed, and any list that ended up
// nowhere is added to the end of the sidebar, so a list can never go missing.
function repairSidebar(data, listIds) {
  const placed = new Set();   // lists already found inside a group
  const groupIds = new Set();

  data.groups = (Array.isArray(data.groups) ? data.groups : []).filter(group => {
    const ok = group && typeof group.id === 'string' && !groupIds.has(group.id) && !listIds.has(group.id);
    if (ok) groupIds.add(group.id);
    return ok;
  });
  data.groups.forEach(group => {
    if (typeof group.name !== 'string' || !group.name.trim()) group.name = 'Untitled group';
    if (typeof group.createdAt !== 'number') group.createdAt = Date.now();
    const ids = Array.isArray(group.listIds) ? group.listIds : [];
    group.listIds = ids.filter(id => {
      const ok = listIds.has(id) && !placed.has(id); // a list can only be in one group
      if (ok) placed.add(id);
      return ok;
    });
  });

  const seen = new Set();     // ids already in the top-level order
  data.order = (Array.isArray(data.order) ? data.order : []).filter(id => {
    const ok = !seen.has(id) && (groupIds.has(id) || (listIds.has(id) && !placed.has(id)));
    if (ok) seen.add(id);
    return ok;
  });
  data.groups.forEach(group => { if (!seen.has(group.id)) data.order.push(group.id); });
  data.lists.forEach(list => {
    if (!placed.has(list.id) && !seen.has(list.id)) data.order.push(list.id);
  });
}

// ===== Backup files (export / import) =====

const BACKUP_APP_ID = 'todo-planner';

// The text that goes into a downloaded backup file.
// The "app" field is a fingerprint, so import can tell our files from any other JSON.
function makeBackup(data, now) {
  return JSON.stringify({ app: BACKUP_APP_ID, exportedAt: new Date(now).toISOString(), data }, null, 2);
}

// Turn a backup file's text back into app data. Throws an Error with a
// friendly message if the file isn't a valid Planner backup. Nothing is
// changed here; the caller decides whether to use the result.
function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (_) {
    throw new Error("This file isn't a Planner backup (it isn't valid JSON).");
  }
  if (!parsed || parsed.app !== BACKUP_APP_ID || !parsed.data) {
    throw new Error("This file isn't a Planner backup.");
  }
  try {
    return migrate(parsed.data); // same checks and upgrades as normal loading
  } catch (_) {
    throw new Error('This backup is damaged or from a newer version of the app.');
  }
}
