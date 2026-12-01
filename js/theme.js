// theme.js: light / dark mode.
//
// Loaded in <head>, unlike the other scripts. Scripts at the end of <body> run
// AFTER the browser may already have painted the page, so a dark-mode user
// would see a white flash first. Running here sets the theme before the first paint.
//
// The SETTING is what you chose: 'auto' (match the device), 'light' or 'dark'.
// The EFFECTIVE theme is what's shown: always 'light' or 'dark'. It goes on
// <html data-theme="...">, so styles.css only needs a [data-theme="dark"] rule.
//
// The setting is a preference for this device, not planner data, so it has its
// own localStorage key and isn't part of backup files.

const THEME_KEY = 'planner-theme';
const THEME_SETTINGS = ['auto', 'light', 'dark'];

// Tracks the device's setting (e.g. Windows/macOS/phone dark mode), live.
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getThemeSetting() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEME_SETTINGS.includes(saved) ? saved : 'auto';
  } catch (_) {
    return 'auto'; // storage blocked: just follow the device
  }
}

function saveThemeSetting(setting) {
  if (!THEME_SETTINGS.includes(setting)) return;
  try {
    localStorage.setItem(THEME_KEY, setting);
  } catch (err) {
    console.error('Could not save the theme setting:', err);
  }
}

function effectiveTheme(setting) {
  if (setting === 'auto') return darkQuery.matches ? 'dark' : 'light';
  return setting;
}

function applyTheme() {
  document.documentElement.dataset.theme = effectiveTheme(getThemeSetting());
}

function isDarkTheme() {
  return document.documentElement.dataset.theme === 'dark';
}

applyTheme(); // right now, before the page is drawn
