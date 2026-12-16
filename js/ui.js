// ui.js: turns data into what you see on the page.
// It reads data but never changes it (that's state.js's job).

// Look up page elements once, up front.
const els = {
  todayLabel: document.getElementById("today-label"),
  menuToggle: document.getElementById("menu-toggle"),
  backdrop: document.getElementById("backdrop"),
  listNav: document.getElementById("list-nav"),
  newListForm: document.getElementById("new-list-form"),
  newListInput: document.getElementById("new-list-input"),
  newListExtras: document.getElementById("new-list-extras"),
  newListPicker: document.getElementById("new-list-picker"),
  listView: document.getElementById("list-view"),
  listTitle: document.getElementById("list-title"),
  listEmoji: document.getElementById("list-emoji"),
  listName: document.getElementById("list-name"),
  listCount: document.getElementById("list-count"),
  renameForm: document.getElementById("rename-form"),
  renameInput: document.getElementById("rename-input"),
  renameButton: document.getElementById("rename-list"),
  styleButton: document.getElementById("style-list"),
  deleteListButton: document.getElementById("delete-list"),
  stylePanel: document.getElementById("style-panel"),
  stylePicker: document.getElementById("style-picker"),
  styleDone: document.getElementById("style-done"),
  quickAddForm: document.getElementById("quick-add"),
  quickAddInput: document.getElementById("quick-add-input"),
  searchInput: document.getElementById("search-input"),
  notesBox: document.getElementById("notes-box"),
  todoList: document.getElementById("todo-list"),
  doneList: document.getElementById("done-list"),
  emptyMessage: document.getElementById("empty-message"),
  completedSection: document.getElementById("completed-section"),
  doneCount: document.getElementById("done-count"),
  editPanel: document.getElementById("edit-panel"),
  editForm: document.getElementById("edit-form"),
  editName: document.getElementById("edit-name"),
  editPriority: document.getElementById("edit-priority"),
  editPriorityChip: document.getElementById("edit-priority-chip"),
  editDate: document.getElementById("edit-date"),
  editTime: document.getElementById("edit-time"),
  editClearDate: document.getElementById("edit-clear-date"),
  editNotes: document.getElementById("edit-notes"),
  editCancel: document.getElementById("edit-cancel"),
  editDelete: document.getElementById("edit-delete"),
  // Milestone 4
  nextNav: document.getElementById("next-nav"),
  nextCount: document.getElementById("next-count"),
  nextGroups: document.getElementById("next-groups"),
  listActions: document.getElementById("list-actions"),
  exportButton: document.getElementById("export-button"),
  importButton: document.getElementById("import-button"),
  importFile: document.getElementById("import-file"),
  editListLabel: document.getElementById("edit-list-label"),
  scoreValue: document.getElementById("score-value"),
  scoreHelpToggle: document.getElementById("score-help-toggle"),
  scoreHelp: document.getElementById("score-help"),
  scorePriority: document.getElementById("score-priority"),
  scoreReason: document.getElementById("score-reason"),
  scoreBonus: document.getElementById("score-bonus"),
  scoreTotal: document.getElementById("score-total"),
  // List groups
  newGroupButton: document.getElementById("new-group"),
  groupMenu: document.getElementById("group-menu"),
  groupMenuRename: document.getElementById("group-menu-rename"),
  groupMenuDelete: document.getElementById("group-menu-delete"),
  styleGroupField: document.getElementById("style-group-field"),
  styleGroup: document.getElementById("style-group"),
  // Detailed add
  addLabel: document.getElementById("add-label"),
  addExtras: document.getElementById("add-extras"),
  addListField: document.getElementById("add-list-field"),
  addList: document.getElementById("add-list"),
  addPriority: document.getElementById("add-priority"),
  addPriorityChip: document.getElementById("add-priority-chip"),
  addDate: document.getElementById("add-date"),
  addTime: document.getElementById("add-time"),
  addNotes: document.getElementById("add-notes"),
  addHint: document.getElementById("add-hint"),
  addStatus: document.getElementById("add-status"),
  // Light / dark mode
  themeButton: document.getElementById("theme-button"),
  themeMenu: document.getElementById("theme-menu"),
  // Sub-tasks (the edit panel's Steps section)
  stepsCount: document.getElementById("steps-count"),
  stepsBar: document.getElementById("steps-bar"),
  stepsFill: document.getElementById("steps-fill"),
  stepEditor: document.getElementById("step-editor"),
  addStep: document.getElementById("add-step"),
};

// To-do next mixes every list, so it uses a neutral "ink" accent instead of a
// list color: the page's own text color (dark ink in light mode, cream in dark mode).
function nextAccent() {
  return isDarkTheme() ? "#EEE4D4" : "#2E2620";
}

// ===== Theme =====

// "#A84A28" + 0.13 → "rgba(168, 74, 40, 0.13)"
function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return (
    "rgba(" +
    ((n >> 16) & 255) +
    ", " +
    ((n >> 8) & 255) +
    ", " +
    (n & 255) +
    ", " +
    alpha +
    ")"
  );
}

// A list's color as it should appear right now. Saved colors are dark (made for
// the light page); in dark mode each one is swapped for its lighter partner.
// A color that isn't one of ours (possible from an imported file) is mixed
// halfway toward white instead, so it's still readable on the dark page.
function shownColor(hex) {
  if (!isDarkTheme()) return hex;
  const match = LIST_COLORS.find(
    (c) => c.value.toLowerCase() === hex.toLowerCase(),
  );
  if (match) return match.dark;
  const n = parseInt(hex.slice(1), 16);
  const lighten = (channel) =>
    Math.round(channel + (255 - channel) * 0.5)
      .toString(16)
      .padStart(2, "0");
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(lighten).join("");
}

// Re-theme the whole page by changing a few CSS variables.
// Every rule in styles.css that uses var(--accent…) updates instantly.
// (Callers pass a color that's already right for the current mode.)
function applyAccent(color) {
  const dark = isDarkTheme();
  const root = document.documentElement.style;
  root.setProperty("--accent", color);
  root.setProperty("--accent-soft", hexToRgba(color, dark ? 0.16 : 0.13)); // a touch stronger on dark
  root.setProperty("--accent-ring", hexToRgba(color, 0.22));
  root.setProperty("--accent-tint", hexToRgba(color, dark ? 0.06 : 0.07));
}

// The sun / moon / half-circle icons (fixed strings, safe for innerHTML).
const THEME_ICONS = {
  auto:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="8"></circle><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"></path></svg>',
  light:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>',
  dark:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path></svg>',
};
const THEME_NAMES = { auto: "Match device", light: "Light", dark: "Dark" };

// The header button shows the current SETTING (so "Match device" looks different
// from a forced Dark), and the menu ticks it.
function renderThemeControl(setting) {
  els.themeButton.innerHTML = THEME_ICONS[setting];
  els.themeButton.setAttribute(
    "aria-label",
    "Appearance: " + THEME_NAMES[setting],
  );
  els.themeButton.title = "Appearance: " + THEME_NAMES[setting];
  els.themeMenu.querySelectorAll("[data-theme-setting]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.themeSetting === setting),
    );
  });
}

function openThemeMenu() {
  placePopup(els.themeMenu, els.themeButton.getBoundingClientRect());
  els.themeButton.setAttribute("aria-expanded", "true");
  // Start keyboard focus on the current choice
  (
    els.themeMenu.querySelector('[aria-pressed="true"]') ||
    els.themeMenu.querySelector("button")
  ).focus();
}

function closeThemeMenu() {
  els.themeMenu.hidden = true;
  els.themeButton.setAttribute("aria-expanded", "false");
}

function isThemeMenuOpen() {
  return !els.themeMenu.hidden;
}

// Show a pop-up menu just below a button, right edges lined up, kept on screen.
function placePopup(menu, buttonRect) {
  menu.hidden = false; // must be visible to measure its width
  menu.style.top = buttonRect.bottom + 4 + "px";
  menu.style.left = Math.max(8, buttonRect.right - menu.offsetWidth) + "px";
}

// Two versions of the date; styles.css shows the short one on phones,
// where the header also has to fit the ☰ and theme buttons.
function renderToday(now) {
  const date = new Date(now);
  const long = document.createElement("span");
  long.className = "today-long";
  long.textContent = date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const short = document.createElement("span");
  short.className = "today-short";
  short.textContent = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  els.todayLabel.replaceChildren(long, short);
}

// ===== Emoji + color picker =====

// Build the picker's buttons once. data-emoji / data-color tell the click
// handler what was picked; aria-pressed marks the current choice.
function buildPicker(container) {
  const emojiRow = document.createElement("div");
  emojiRow.className = "picker-row";
  emojiRow.setAttribute("role", "group");
  emojiRow.setAttribute("aria-label", "Emoji");
  LIST_EMOJIS.forEach((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "emoji-option";
    button.dataset.emoji = emoji;
    button.textContent = emoji;
    button.setAttribute("aria-pressed", "false");
    emojiRow.append(button);
  });

  const colorRow = document.createElement("div");
  colorRow.className = "picker-row";
  colorRow.setAttribute("role", "group");
  colorRow.setAttribute("aria-label", "Color");
  LIST_COLORS.forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "color-option";
    button.dataset.color = color.value; // always the SAVED color (that's what gets stored)
    button.title = color.name;
    button.setAttribute("aria-label", color.name);
    button.setAttribute("aria-pressed", "false");
    colorRow.append(button);
  });

  container.append(emojiRow, colorRow);
  paintSwatches(container);
}

// Color the swatches for the current mode (called again when the mode changes).
function paintSwatches(container) {
  container.querySelectorAll("[data-color]").forEach((button) => {
    button.style.background = shownColor(button.dataset.color);
  });
}

// Highlight the chosen emoji and color. `style` is { emoji, color }.
function markPicked(container, style) {
  container.querySelectorAll("[data-emoji]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.emoji === style.emoji),
    );
  });
  container.querySelectorAll("[data-color]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.color === style.color),
    );
  });
}

// ===== Sidebar =====

// Fixed, hard-coded icons (never user text), so innerHTML is safe for them.
const GRIP_ICON =
  '<svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">' +
  '<circle cx="2.5" cy="3" r="1.4"></circle><circle cx="7.5" cy="3" r="1.4"></circle>' +
  '<circle cx="2.5" cy="8" r="1.4"></circle><circle cx="7.5" cy="8" r="1.4"></circle>' +
  '<circle cx="2.5" cy="13" r="1.4"></circle><circle cx="7.5" cy="13" r="1.4"></circle></svg>';
const CHEVRON_ICON =
  '<svg class="group-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
const DOTS_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg>';

// The ⋮⋮ handle. It's a real <button>, so keyboard users can Tab to it
// and press ↑/↓ to move the list or group (see app.js).
function createGrip(kind, id, name) {
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "drag-grip";
  grip.dataset.drag = kind; // 'list' or 'group'
  grip.dataset.id = id;
  grip.title = "Drag to move (or focus and press ↑ ↓)";
  grip.setAttribute("aria-label", "Move " + name + " (up and down arrow keys)");
  grip.innerHTML = GRIP_ICON;
  return grip;
}

// One list row: <li> holding the grip + the button that opens the list.
// (Two sibling buttons, because a button can't contain another button.)
function createListRow(list, activeId, items) {
  const li = document.createElement("li");
  li.className = "nav-row" + (list.id === activeId ? " is-current" : "");
  li.dataset.listId = list.id;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-open";
  button.dataset.listId = list.id;
  if (list.id === activeId) button.setAttribute("aria-current", "true");

  const emoji = document.createElement("span");
  emoji.className = "list-nav-emoji";
  emoji.textContent = list.emoji;
  emoji.setAttribute("aria-hidden", "true");

  const name = document.createElement("span");
  name.className = "list-nav-name";
  name.textContent = list.name;

  // Count of unfinished items, calculated fresh on every render (never stored)
  const count = document.createElement("span");
  count.className = "list-nav-count";
  count.textContent = items.filter(
    (item) => item.listId === list.id && !item.done,
  ).length;

  // Small bar in the list's own color (hidden by CSS for the selected list)
  const bar = document.createElement("span");
  bar.className = "list-nav-bar";
  bar.style.background = shownColor(list.color);
  bar.setAttribute("aria-hidden", "true");

  button.append(emoji, name, count, bar);
  li.append(createGrip("list", list.id, list.name), button);
  return li;
}

// One group: a header (grip, chevron + name + "3 lists", ⋯ menu) and its rows.
// A collapsed group still builds every row but hides them, except the open
// list's row, so you can always see where you are.
function createGroupBlock(node, activeId, items, sidebarUi) {
  const { group, lists } = node;
  const expanded = sidebarUi.expandedGroups.has(group.id);

  const li = document.createElement("li");
  li.className = "nav-group";
  li.dataset.groupId = group.id;

  const head = document.createElement("div");
  head.className = "group-head";
  head.append(createGrip("group", group.id, "group " + group.name));

  if (sidebarUi.renamingGroupId === group.id) {
    // Inline rename box (submit = save, click away or Escape = cancel)
    const form = document.createElement("form");
    form.className = "group-rename-form";
    form.dataset.groupId = group.id;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "group-rename-input";
    input.maxLength = 60;
    input.value = sidebarUi.groupDraft;
    input.setAttribute("aria-label", "Group name");
    form.append(input);
    head.append(form);
  } else {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "group-toggle";
    toggle.dataset.groupId = group.id;
    toggle.setAttribute("aria-expanded", String(expanded));
    const name = document.createElement("span");
    name.className = "group-name";
    name.textContent = group.name;
    const count = document.createElement("span");
    count.className = "group-count";
    count.textContent =
      lists.length + (lists.length === 1 ? " list" : " lists");
    toggle.innerHTML = CHEVRON_ICON;
    toggle.append(name, count);
    head.append(toggle);
  }

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "group-menu-button";
  menuButton.dataset.groupId = group.id;
  menuButton.setAttribute("aria-label", "Options for group " + group.name);
  menuButton.setAttribute("aria-haspopup", "true");
  menuButton.setAttribute(
    "aria-expanded",
    String(isGroupMenuOpenFor(group.id)),
  );
  menuButton.innerHTML = DOTS_ICON;
  head.append(menuButton);

  const ul = document.createElement("ul");
  ul.className = "group-lists";
  ul.dataset.groupId = group.id;
  lists.forEach((list) => {
    const row = createListRow(list, activeId, items);
    row.hidden = !expanded && list.id !== activeId;
    ul.append(row);
  });

  li.append(head, ul);
  return li;
}

// `tree` comes from getSidebarTree(). `sidebarUi` is the unsaved screen state:
// { expandedGroups: Set, renamingGroupId, groupDraft }.
function renderSidebar(tree, activeId, items, sidebarUi) {
  const rows = tree.map((node) =>
    node.type === "group"
      ? createGroupBlock(node, activeId, items, sidebarUi)
      : createListRow(node.list, activeId, items),
  );
  els.listNav.replaceChildren(...rows);
}

// Put the cursor in a group's rename box and select its text.
function focusGroupRename() {
  const input = els.listNav.querySelector(".group-rename-input");
  if (!input) return;
  input.focus();
  input.select();
}

// After a keyboard move, the sidebar is redrawn; put focus back on the same grip.
// Works for sidebar grips and the edit panel's step grips alike (kind + id is unique).
function focusGrip(kind, id) {
  const grip = [...document.querySelectorAll(".drag-grip")].find(
    (el) => el.dataset.drag === kind && el.dataset.id === id,
  );
  if (grip) grip.focus();
}

// Same idea for a group's expand/collapse button.
function focusGroupToggle(groupId) {
  const toggle = [...els.listNav.querySelectorAll(".group-toggle")].find(
    (el) => el.dataset.groupId === groupId,
  );
  if (toggle) toggle.focus();
}

// ===== Group ⋯ menu =====

function openGroupMenu(groupId, buttonRect) {
  els.groupMenu.dataset.groupId = groupId;
  placePopup(els.groupMenu, buttonRect);
  els.groupMenuRename.focus();
}

function closeGroupMenu() {
  els.groupMenu.hidden = true;
  delete els.groupMenu.dataset.groupId;
  els.listNav
    .querySelectorAll('.group-menu-button[aria-expanded="true"]')
    .forEach((button) => button.setAttribute("aria-expanded", "false"));
}

function isGroupMenuOpenFor(groupId) {
  return !els.groupMenu.hidden && els.groupMenu.dataset.groupId === groupId;
}

function isGroupMenuOpen() {
  return !els.groupMenu.hidden;
}

function renderNextNav(count, isActive) {
  els.nextCount.textContent = count;
  if (isActive) els.nextNav.setAttribute("aria-current", "true");
  else els.nextNav.removeAttribute("aria-current");
}

// ===== Switching between "To-do next" and a single list =====

// Show only the pieces that belong to the current view.
function setViewMode(mode) {
  const isNext = mode === "next";
  els.listActions.hidden = isNext; // no Rename / Style / Delete
  els.addListField.hidden = !isNext; // To-do next isn't a list, so ask which list the task goes in
  els.listEmoji.hidden = isNext;
  els.todoList.hidden = isNext;
  els.nextGroups.hidden = !isNext;
  if (isNext) els.completedSection.hidden = true;
  els.searchInput.placeholder = isNext ? "Search all lists" : "Search";
  els.searchInput.setAttribute(
    "aria-label",
    isNext ? "Search all lists" : "Search this list",
  );
}

function renderNextHeader(taskCount, listCount) {
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  els.listName.textContent = "To-do next";
  els.listCount.textContent =
    plural(taskCount, "task") + " from " + plural(listCount, "list");
}

// ===== List header =====

function renderListHeader(list, canDelete, items) {
  const todo = items.filter((item) => !item.done).length;
  els.listEmoji.textContent = list.emoji;
  els.listName.textContent = list.name;
  els.listCount.textContent =
    todo + " to do · " + (items.length - todo) + " done";
  els.deleteListButton.disabled = !canDelete;
  els.deleteListButton.title = canDelete
    ? ""
    : "You can't delete your only list";
}

function startRename(list) {
  els.renameInput.value = list.name;
  els.listTitle.hidden = true;
  els.renameForm.hidden = false;
  els.renameInput.focus();
  els.renameInput.select();
}

function endRename() {
  els.renameForm.hidden = true;
  els.listTitle.hidden = false;
}

function isRenaming() {
  return !els.renameForm.hidden;
}

// The Style panel's "Group" menu: "No group" plus every group.
// Hidden when there are no groups, since there'd be nothing to choose.
function fillGroupSelect(groups, currentGroupId) {
  els.styleGroupField.hidden = groups.length === 0;
  const none = new Option("No group", "");
  // Group names are drawn in capitals everywhere. The sidebar does it with CSS
  // (text-transform), but dropdown options mostly ignore CSS, so uppercase the text here.
  // Only the displayed text changes: the saved name stays as typed.
  const options = groups.map(
    (group) => new Option(group.name.toUpperCase(), group.id), // Option() sets text safely
  );
  els.styleGroup.replaceChildren(none, ...options);
  els.styleGroup.value = currentGroupId || "";
}

function openStylePanel(list, groups, currentGroupId) {
  markPicked(els.stylePicker, list);
  fillGroupSelect(groups, currentGroupId);
  els.stylePanel.hidden = false;
  els.styleButton.setAttribute("aria-expanded", "true");
}

function closeStylePanel() {
  els.stylePanel.hidden = true;
  els.styleButton.setAttribute("aria-expanded", "false");
}

function isStylePanelOpen() {
  return !els.stylePanel.hidden;
}

// ===== Items =====

// 1–10 → chip color class. 0 means "no priority" (no chip on the row).
function priorityTier(priority) {
  if (priority >= 9) return "p-top";
  if (priority >= 7) return "p-high";
  if (priority >= 4) return "p-mid";
  if (priority >= 1) return "p-low";
  return "p-none";
}

// A fixed, hard-coded icon. Using innerHTML is safe here because the string
// never contains anything the user typed.
const NOTES_ICON =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
  '<path d="M5 4h10l4 4v12H5z"></path><path d="M9 12h6M9 16h4"></path></svg>';

// Same idea as NOTES_ICON: a fixed warning triangle, safe to insert with innerHTML.
const WARNING_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3l9 16H3z"></path><path d="M12 10v4M12 17h.01"></path></svg>';

// Build one <li> for an item. Uses textContent (not innerHTML) for user text,
// so whatever the user typed is shown as text, never run as code.
// Options (all optional):
//   isEditing  - the task is open in the edit panel (highlight it)
//   isExpanded - its steps are showing
//   list       - when given (To-do next), the row shows which list it's from
function createItemElement(
  item,
  now,
  { isEditing = false, isExpanded = false, list = null } = {},
) {
  const status = dueStatus(item, now); // 'overdue', 'today', or null
  const progress = getSubtaskProgress(item);
  const hasSteps = progress.total > 0;
  const li = document.createElement("li");
  li.className =
    "item" +
    (item.done ? " is-done" : "") +
    (status === "overdue" ? " is-overdue" : "") +
    (isEditing ? " is-editing" : "");
  li.dataset.id = item.id; // lets event handlers know which item was clicked

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "item-check";
  checkbox.checked = item.done;
  checkbox.setAttribute(
    "aria-label",
    (item.done ? "Mark not done: " : "Mark done: ") + item.name,
  );
  li.append(checkbox);

  // ▸ / ▾ right beside the checkbox. Tasks with no steps get an empty spacer the
  // same width instead, so every task name still starts at the same place.
  if (hasSteps) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "item-toggle";
    toggle.setAttribute("aria-expanded", String(isExpanded));
    toggle.setAttribute(
      "aria-label",
      (isExpanded ? "Hide steps for " : "Show steps for ") + item.name,
    );
    toggle.innerHTML = CHEVRON_ICON; // fixed icon, rotated by CSS when expanded
    li.append(toggle);
  } else {
    const spacer = document.createElement("span");
    spacer.className = "item-toggle-spacer";
    li.append(spacer);
  }

  if (status === "overdue") {
    const mark = document.createElement("span");
    mark.className = "overdue-mark";
    mark.title = "Overdue";
    mark.innerHTML = WARNING_ICON;
    li.append(mark);
  }

  // The name, with the progress bar under it when the task has steps.
  const main = document.createElement("div");
  main.className = "item-main";
  const nameButton = document.createElement("button");
  nameButton.type = "button";
  nameButton.className = "item-name";
  nameButton.textContent = item.name;
  main.append(nameButton);
  if (hasSteps) main.append(createProgress(progress));
  li.append(main);

  if (item.notes.trim()) {
    const flag = document.createElement("button");
    flag.type = "button";
    flag.className = "item-notes-flag";
    flag.title = "Has notes";
    flag.innerHTML = NOTES_ICON;
    li.append(flag);
  }

  if (list) {
    const tag = document.createElement("span");
    tag.className = "item-list-tag";
    const bar = document.createElement("span");
    bar.className = "item-list-bar";
    bar.style.background = shownColor(list.color);
    const name = document.createElement("span");
    name.className = "item-list-tag-name";
    name.textContent = list.name;
    tag.append(bar, list.emoji + " ", name);
    li.append(tag);
  }

  const dueLabel = formatDue(item, now);
  if (dueLabel) {
    const due = document.createElement("span");
    due.className = "item-due" + (status ? " is-" + status : "");
    due.textContent = status === "overdue" ? "Overdue · " + dueLabel : dueLabel;
    li.append(due);
  }

  if (item.priority > 0 && !item.done) {
    const chip = document.createElement("span");
    chip.className = "chip " + priorityTier(item.priority);
    chip.textContent = item.priority;
    chip.title = "Priority " + item.priority;
    chip.setAttribute("aria-label", "Priority " + item.priority);
    li.append(chip);
  }

  if (hasSteps && isExpanded) li.append(createStepsTray(item));
  return li;
}

// "▬▬▬▭▭ 2 of 4 steps". The bar is decoration (aria-hidden); the words say the same thing
// for screen readers. style.width is set from a number we computed, never from user text.
function createProgress({ done, total }) {
  const wrap = document.createElement("div");
  wrap.className = "item-progress";
  const bar = document.createElement("span");
  bar.className = "progress-bar";
  bar.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  fill.className = "progress-fill";
  fill.style.width = Math.round((done / total) * 100) + "%";
  bar.append(fill);
  const text = document.createElement("span");
  text.className = "progress-text";
  text.textContent = done + " of " + total + (total === 1 ? " step" : " steps");
  wrap.append(bar, text);
  return wrap;
}

// The tinted tray under an expanded task: one checkbox per step, then a
// "New step" box with an Add button. Clicks and submits are handled in app.js
// by the same delegated listeners as the rest of the row (they find the task
// through the <li data-id>, and the step through data-sub-id).
function createStepsTray(item) {
  const tray = document.createElement("div");
  tray.className = "item-steps";

  const ul = document.createElement("ul");
  ul.className = "step-list";
  item.subtasks.forEach((sub) => {
    const li = document.createElement("li");
    li.className = "step" + (sub.done ? " is-done" : "");
    const label = document.createElement("label"); // clicking the words ticks the box too
    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "sub-check";
    check.checked = sub.done;
    check.dataset.subId = sub.id;
    const name = document.createElement("span");
    name.textContent = sub.name;
    label.append(check, name);
    li.append(label);
    ul.append(li);
  });

  const form = document.createElement("form");
  form.className = "step-add";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "step-add-input";
  input.maxLength = 200;
  input.placeholder = "New step";
  input.setAttribute("aria-label", "New step for " + item.name);
  const add = document.createElement("button");
  add.type = "submit";
  add.className = "btn-accent step-add-button";
  add.textContent = "Add";
  form.append(input, add);

  tray.append(ul, form);
  return tray;
}

// After a redraw, put keyboard focus back on something inside a task's row
// (the redraw replaced the old elements, so the old focus is gone).
function focusInItem(itemId, selector) {
  const el = els.listView.querySelector(
    '.item[data-id="' + CSS.escape(itemId) + '"] ' + selector,
  );
  if (el) el.focus();
}

// Does this item match the search text? (case-insensitive: name, notes or any step's name)
function matchesSearch(item, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.name.toLowerCase().includes(q) ||
    item.notes.toLowerCase().includes(q) ||
    item.subtasks.some((sub) => sub.name.toLowerCase().includes(q))
  );
}

// Redraw both item lists from scratch. `expandedIds` = a Set of tasks whose steps are showing.
function renderItems(items, now, editingId, query, expandedIds) {
  const shown = items.filter((item) => matchesSearch(item, query));
  const todo = shown
    .filter((item) => !item.done)
    .sort((a, b) => compareByScore(a, b, now)); // most urgent first
  const done = shown
    .filter((item) => item.done)
    .sort((a, b) => b.doneAt - a.doneAt); // most recently finished first

  const build = (item) =>
    createItemElement(item, now, {
      isEditing: item.id === editingId,
      isExpanded: expandedIds.has(item.id),
    });
  els.todoList.replaceChildren(...todo.map(build));
  els.doneList.replaceChildren(...done.map(build));

  els.emptyMessage.hidden = todo.length > 0;
  if (query.trim() && shown.length === 0) {
    els.emptyMessage.textContent = 'No tasks match "' + query.trim() + '".';
  } else if (items.length === 0) {
    els.emptyMessage.textContent =
      "Nothing here yet. Add your first task above.";
  } else {
    els.emptyMessage.textContent = "All done! 🎉";
  }

  els.doneCount.textContent = done.length;
  els.completedSection.hidden = done.length === 0;
}

// To-do next: sort every urgent task by score, then drop each into its
// urgency group. Groups with no tasks are skipped.
function renderNextView(items, lists, now, editingId, query, expandedIds) {
  const listById = new Map(lists.map((list) => [list.id, list]));
  const shown = items
    .filter((item) => matchesSearch(item, query))
    .sort((a, b) => compareByScore(a, b, now));

  const sections = URGENCY_GROUPS.map((group) => {
    const groupItems = shown.filter(
      (item) => urgencyGroup(item, now).key === group.key,
    );
    if (groupItems.length === 0) return null;

    const section = document.createElement("section");
    section.className =
      "urgency-group" + (group.key === "overdue" ? " is-overdue" : "");

    const title = document.createElement("h3");
    title.className = "urgency-title";
    const label = document.createElement("span");
    label.textContent = group.label;
    const count = document.createElement("span");
    count.className = "urgency-count";
    count.textContent = groupItems.length;
    title.append(label, count);

    const ul = document.createElement("ul");
    ul.className = "item-list";
    ul.append(
      ...groupItems.map((item) =>
        createItemElement(item, now, {
          isEditing: item.id === editingId,
          isExpanded: expandedIds.has(item.id),
          list: listById.get(item.listId),
        }),
      ),
    );

    section.append(title, ul);
    return section;
  }).filter(Boolean); // drop the empty groups (the nulls)

  els.nextGroups.replaceChildren(...sections);

  els.emptyMessage.hidden = shown.length > 0;
  els.emptyMessage.textContent = query.trim()
    ? 'No tasks match "' + query.trim() + '".'
    : "Nothing urgent right now. Tasks show up here once they have a priority or a due date.";

  // Header subtitle counts what's actually on screen
  renderNextHeader(
    shown.length,
    new Set(shown.map((item) => item.listId)).size,
  );
}

// ===== Notes Box =====
function openNotesBox(item, rect) {
  els.notesBox.style.top = `${rect.bottom + 5 + window.scrollY}px`;
  els.notesBox.style.left = `${Math.min(Math.max(8, rect.left - 125), window.innerWidth - 258) + window.scrollX}px`;
  els.notesBox.textContent = item.notes;
  els.notesBox.hidden = false;
}

function closeNotesBox() {
  els.notesBox.hidden = true;
}

function isNotesBoxOpen() {
  return !els.notesBox.hidden;
}

// ===== Edit panel =====

// The Steps section's working copy: [{ id, name, done }]. Edits change this copy,
// not the saved task; Save hands it to updateItem(), Cancel just forgets it.
// The copy is made step by step ({ ...sub }) so changing a draft step can't
// change the saved one by accident (they'd otherwise be the same object).
let stepDraft = [];

function getStepDraft() {
  return stepDraft;
}

// `list` is the task's list, shown as "in 📚 School".
function openEditPanel(item, list) {
  stepDraft = item.subtasks.map((sub) => ({ ...sub }));
  renderStepEditor();
  els.editPanel.dataset.id = item.id;
  els.editListLabel.textContent = list
    ? "in " + list.emoji + " " + list.name
    : "";
  els.editName.value = item.name;
  els.editPriority.value = item.priority;
  els.editDate.value = item.dueDate || "";
  els.editTime.value = item.dueTime || "";
  els.editNotes.value = item.notes;
  syncPriorityChip();
  syncTimeField();
  setScoreHelpOpen(false); // the explanation starts closed every time
  syncScore();
  els.editPanel.hidden = false;
  els.editName.focus();
}

// Recalculate the score from what's currently in the form (not what's saved),
// so it updates live as you drag the slider or change the date.
function syncScore() {
  const dueDate = els.editDate.value || null;
  const draft = {
    priority: Number(els.editPriority.value),
    dueDate,
    dueTime: dueDate ? els.editTime.value || null : null,
    done: false,
  };
  const now = Date.now();
  const bonus = dateBonus(draft, now);
  const total = score(draft, now);
  els.scoreValue.textContent = total;
  els.scoreValue.setAttribute(
    "aria-label",
    "Urgency score " + total + " out of " + MAX_SCORE,
  );
  els.scorePriority.textContent = draft.priority;
  els.scoreReason.textContent = scoreReason(draft, now);
  els.scoreBonus.textContent = "+" + bonus;
  els.scoreTotal.textContent = total;
}

// Redraw the Steps section from the draft: "2/4", the bar, and one row per step:
// [⋮⋮ grip][checkbox][name box][×]. The grip reuses the sidebar's createGrip(),
// so dragging it (and ↑/↓ on the keyboard) works through drag.js.
function renderStepEditor() {
  const done = stepDraft.filter((sub) => sub.done).length;
  const total = stepDraft.length;
  els.stepsCount.textContent = total ? done + "/" + total : "";
  els.stepsBar.hidden = total === 0;
  els.stepsFill.style.width = total
    ? Math.round((done / total) * 100) + "%"
    : "0%";

  els.stepEditor.replaceChildren(
    ...stepDraft.map((sub) => {
      const li = document.createElement("li");
      li.className = "step-edit-row";
      li.dataset.subId = sub.id;

      const check = document.createElement("input");
      check.type = "checkbox";
      check.className = "step-edit-check";
      check.checked = sub.done;
      check.setAttribute("aria-label", "Done: " + (sub.name || "new step"));

      const name = document.createElement("input");
      name.type = "text";
      name.className = "step-edit-name";
      name.maxLength = 200;
      name.value = sub.name;
      name.placeholder = "Step";
      name.setAttribute("aria-label", "Step name");

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "step-delete";
      remove.textContent = "×";
      remove.setAttribute(
        "aria-label",
        "Delete step: " + (sub.name || "new step"),
      );

      li.append(
        createGrip("step", sub.id, sub.name || "step"),
        check,
        name,
        remove,
      );
      return li;
    }),
  );
}

// Put the cursor in one step's name box (after adding a step, or after a redraw).
function focusStepName(subId) {
  const row = [...els.stepEditor.children].find(
    (li) => li.dataset.subId === subId,
  );
  if (row) row.querySelector(".step-edit-name").focus();
}

function setScoreHelpOpen(open) {
  els.scoreHelp.hidden = !open;
  els.scoreHelpToggle.setAttribute("aria-expanded", String(open));
}

function closeEditPanel() {
  els.editPanel.hidden = true;
  delete els.editPanel.dataset.id;
}

function isEditPanelOpen() {
  return !els.editPanel.hidden;
}

// Which item is the edit panel showing? (null if closed)
function getEditingId() {
  return els.editPanel.dataset.id || null;
}

// Keep the chip next to the slider in sync with its value.
function syncPriorityChip() {
  const value = Number(els.editPriority.value);
  els.editPriorityChip.textContent = value === 0 ? "None" : value;
  els.editPriorityChip.className = "chip " + priorityTier(value);
}

// A time only makes sense with a date, so disable (and clear) it without one.
function syncTimeField() {
  const hasDate = Boolean(els.editDate.value);
  els.editTime.disabled = !hasDate;
  if (!hasDate) els.editTime.value = "";
}

// ===== Detailed add (the card that opens under the task-name box) =====

function isAddExtrasOpen() {
  return !els.addExtras.hidden;
}

// Show or hide the card, plus the "Task name *" label and the hint that go with it.
function setAddExtrasOpen(open) {
  els.addExtras.hidden = !open;
  els.addLabel.hidden = !open;
  els.addHint.hidden = !open;
  els.quickAddForm.classList.toggle("is-open", open);
}

// Fill the List menu (used in To-do next). `lists` is in sidebar order.
function fillAddListSelect(lists, selectedId) {
  const options = lists.map(
    (list) => new Option(list.emoji + " " + list.name, list.id),
  );
  els.addList.replaceChildren(...options);
  els.addList.value = selectedId;
}

// Back to blank: no priority, no date, no notes.
function resetAddExtras() {
  els.addPriority.value = 0;
  els.addDate.value = "";
  els.addNotes.value = "";
  syncAddPriorityChip();
  syncAddTimeField();
}

function syncAddPriorityChip() {
  const value = Number(els.addPriority.value);
  els.addPriorityChip.textContent = value === 0 ? "None" : value;
  els.addPriorityChip.className = "chip " + priorityTier(value);
}

// Same rule as the edit panel: no time without a date.
function syncAddTimeField() {
  const hasDate = Boolean(els.addDate.value);
  els.addTime.disabled = !hasDate;
  if (!hasDate) els.addTime.value = "";
}

// What's filled in, ready for addItem(name, details).
// `listId` is only read in To-do next; inside a list, addItem uses the open list.
function readAddDetails(inNextView) {
  const dueDate = els.addDate.value || null;
  return {
    listId: inNextView ? els.addList.value : null,
    priority: Number(els.addPriority.value),
    dueDate,
    dueTime: dueDate ? els.addTime.value || null : null,
    notes: els.addNotes.value,
  };
}

// "Added … to …" message. It clears itself after a few seconds.
let addStatusTimer = null;
function showAddStatus(text) {
  els.addStatus.textContent = text;
  clearTimeout(addStatusTimer);
  addStatusTimer = setTimeout(() => {
    els.addStatus.textContent = "";
  }, 4000);
}

// ===== Mobile sidebar =====

function setSidebarOpen(open) {
  document.body.classList.toggle("sidebar-open", open);
  els.menuToggle.setAttribute("aria-expanded", String(open));
}
