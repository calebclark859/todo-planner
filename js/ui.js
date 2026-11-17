// ui.js: turns data into what you see on the page.
// It reads data but never changes it (that's state.js's job).

// Look up page elements once, up front.
const els = {
  todayLabel: document.getElementById('today-label'),
  menuToggle: document.getElementById('menu-toggle'),
  backdrop: document.getElementById('backdrop'),
  listNav: document.getElementById('list-nav'),
  newListForm: document.getElementById('new-list-form'),
  newListInput: document.getElementById('new-list-input'),
  newListExtras: document.getElementById('new-list-extras'),
  newListPicker: document.getElementById('new-list-picker'),
  listView: document.getElementById('list-view'),
  listTitle: document.getElementById('list-title'),
  listEmoji: document.getElementById('list-emoji'),
  listName: document.getElementById('list-name'),
  listCount: document.getElementById('list-count'),
  renameForm: document.getElementById('rename-form'),
  renameInput: document.getElementById('rename-input'),
  renameButton: document.getElementById('rename-list'),
  styleButton: document.getElementById('style-list'),
  deleteListButton: document.getElementById('delete-list'),
  stylePanel: document.getElementById('style-panel'),
  stylePicker: document.getElementById('style-picker'),
  styleDone: document.getElementById('style-done'),
  quickAddForm: document.getElementById('quick-add'),
  quickAddInput: document.getElementById('quick-add-input'),
  searchInput: document.getElementById('search-input'),
  notesBox: document.getElementById('notes-box'),
  todoList: document.getElementById('todo-list'),
  doneList: document.getElementById('done-list'),
  emptyMessage: document.getElementById('empty-message'),
  completedSection: document.getElementById('completed-section'),
  doneCount: document.getElementById('done-count'),
  editPanel: document.getElementById('edit-panel'),
  editForm: document.getElementById('edit-form'),
  editName: document.getElementById('edit-name'),
  editPriority: document.getElementById('edit-priority'),
  editPriorityChip: document.getElementById('edit-priority-chip'),
  editDate: document.getElementById('edit-date'),
  editTime: document.getElementById('edit-time'),
  editClearDate: document.getElementById('edit-clear-date'),
  editNotes: document.getElementById('edit-notes'),
  editCancel: document.getElementById('edit-cancel'),
  editDelete: document.getElementById('edit-delete'),
};

// ===== Theme =====

// "#A84A28" + 0.13 → "rgba(168, 74, 40, 0.13)"
function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + alpha + ')';
}

// Re-theme the whole page by changing a few CSS variables.
// Every rule in styles.css that uses var(--accent…) updates instantly.
function applyAccent(color) {
  const root = document.documentElement.style;
  root.setProperty('--accent', color);
  root.setProperty('--accent-soft', hexToRgba(color, 0.13));
  root.setProperty('--accent-ring', hexToRgba(color, 0.22));
  root.setProperty('--accent-tint', hexToRgba(color, 0.07));
}

function renderToday(now) {
  els.todayLabel.textContent = new Date(now).toLocaleDateString(undefined,
    { weekday: 'long', month: 'long', day: 'numeric' });
}

// ===== Emoji + color picker =====

// Build the picker's buttons once. data-emoji / data-color tell the click
// handler what was picked; aria-pressed marks the current choice.
function buildPicker(container) {
  const emojiRow = document.createElement('div');
  emojiRow.className = 'picker-row';
  emojiRow.setAttribute('role', 'group');
  emojiRow.setAttribute('aria-label', 'Emoji');
  LIST_EMOJIS.forEach(emoji => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'emoji-option';
    button.dataset.emoji = emoji;
    button.textContent = emoji;
    button.setAttribute('aria-pressed', 'false');
    emojiRow.append(button);
  });

  const colorRow = document.createElement('div');
  colorRow.className = 'picker-row';
  colorRow.setAttribute('role', 'group');
  colorRow.setAttribute('aria-label', 'Color');
  LIST_COLORS.forEach(color => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-option';
    button.dataset.color = color.value;
    button.style.background = color.value;
    button.title = color.name;
    button.setAttribute('aria-label', color.name);
    button.setAttribute('aria-pressed', 'false');
    colorRow.append(button);
  });

  container.append(emojiRow, colorRow);
}

// Highlight the chosen emoji and color. `style` is { emoji, color }.
function markPicked(container, style) {
  container.querySelectorAll('[data-emoji]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.emoji === style.emoji));
  });
  container.querySelectorAll('[data-color]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.color === style.color));
  });
}

// ===== Sidebar =====

function renderSidebar(lists, activeId, items) {
  const rows = lists.map(list => {
    const li = document.createElement('li');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-nav-item';
    button.dataset.listId = list.id;
    if (list.id === activeId) button.setAttribute('aria-current', 'true');

    const emoji = document.createElement('span');
    emoji.className = 'list-nav-emoji';
    emoji.textContent = list.emoji;
    emoji.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'list-nav-name';
    name.textContent = list.name;

    // Count of unfinished items, calculated fresh on every render (never stored)
    const count = document.createElement('span');
    count.className = 'list-nav-count';
    count.textContent = items.filter(item => item.listId === list.id && !item.done).length;

    // Small bar in the list's own color (hidden by CSS for the selected list)
    const bar = document.createElement('span');
    bar.className = 'list-nav-bar';
    bar.style.background = list.color;
    bar.setAttribute('aria-hidden', 'true');

    button.append(emoji, name, count, bar);
    li.append(button);
    return li;
  });
  els.listNav.replaceChildren(...rows);
}

// ===== List header =====

function renderListHeader(list, canDelete, items) {
  const todo = items.filter(item => !item.done).length;
  els.listEmoji.textContent = list.emoji;
  els.listName.textContent = list.name;
  els.listCount.textContent = todo + ' to do · ' + (items.length - todo) + ' done';
  els.deleteListButton.disabled = !canDelete;
  els.deleteListButton.title = canDelete ? '' : "You can't delete your only list";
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

function openStylePanel(list) {
  markPicked(els.stylePicker, list);
  els.stylePanel.hidden = false;
  els.styleButton.setAttribute('aria-expanded', 'true');
}

function closeStylePanel() {
  els.stylePanel.hidden = true;
  els.styleButton.setAttribute('aria-expanded', 'false');
}

function isStylePanelOpen() {
  return !els.stylePanel.hidden;
}

// ===== Items =====

// 1–10 → chip color class. 0 means "no priority" (no chip on the row).
function priorityTier(priority) {
  if (priority >= 9) return 'p-top';
  if (priority >= 7) return 'p-high';
  if (priority >= 4) return 'p-mid';
  if (priority >= 1) return 'p-low';
  return 'p-none';
}

// A fixed, hard-coded icon. Using innerHTML is safe here because the string
// never contains anything the user typed.
const NOTES_ICON =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
  '<path d="M5 4h10l4 4v12H5z"></path><path d="M9 12h6M9 16h4"></path></svg>';

// Build one <li> for an item. Uses textContent (not innerHTML) for user text,
// so whatever the user typed is shown as text, never run as code.
function createItemElement(item, now, isEditing) {
  const li = document.createElement('li');
  li.className = 'item' + (item.done ? ' is-done' : '') + (isEditing ? ' is-editing' : '');
  li.dataset.id = item.id; // lets event handlers know which item was clicked

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'item-check';
  checkbox.checked = item.done;
  checkbox.setAttribute('aria-label', (item.done ? 'Mark not done: ' : 'Mark done: ') + item.name);

  const nameButton = document.createElement('button');
  nameButton.type = 'button';
  nameButton.className = 'item-name';
  nameButton.textContent = item.name;

  li.append(checkbox, nameButton);

  if (item.notes.trim()) {
    const flag = document.createElement('button');
    flag.type = 'button';
    flag.className = 'item-notes-flag';
    flag.title = 'Has notes';
    flag.innerHTML = NOTES_ICON;
    li.append(flag);
  }

  const dueLabel = formatDue(item, now);
  if (dueLabel) {
    const due = document.createElement('span');
    const status = dueStatus(item, now); // 'overdue', 'today', or null
    due.className = 'item-due' + (status ? ' is-' + status : '');
    due.textContent = status === 'overdue' ? 'Overdue · ' + dueLabel : dueLabel;
    li.append(due);
  }

  if (item.priority > 0 && !item.done) {
    const chip = document.createElement('span');
    chip.className = 'chip ' + priorityTier(item.priority);
    chip.textContent = item.priority;
    chip.title = 'Priority ' + item.priority;
    chip.setAttribute('aria-label', 'Priority ' + item.priority);
    li.append(chip);
  }
  return li;
}

// Does this item match the search text? (case-insensitive, name or notes)
function matchesSearch(item, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return item.name.toLowerCase().includes(q) || item.notes.toLowerCase().includes(q);
}

// Redraw both item lists from scratch.
function renderItems(items, now, editingId, query) {
  const shown = items.filter(item => matchesSearch(item, query));
  const todo = shown.filter(item => !item.done).sort(compareByPriority); // priority, then due date
  const done = shown
    .filter(item => item.done)
    .sort((a, b) => b.doneAt - a.doneAt);                               // most recently finished first

  const build = item => createItemElement(item, now, item.id === editingId);
  els.todoList.replaceChildren(...todo.map(build));
  els.doneList.replaceChildren(...done.map(build));

  els.emptyMessage.hidden = todo.length > 0;
  if (query.trim() && shown.length === 0) {
    els.emptyMessage.textContent = 'No tasks match "' + query.trim() + '".';
  } else if (items.length === 0) {
    els.emptyMessage.textContent = 'Nothing here yet. Add your first task above.';
  } else {
    els.emptyMessage.textContent = 'All done! 🎉';
  }

  els.doneCount.textContent = done.length;
  els.completedSection.hidden = done.length === 0;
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

function openEditPanel(item) {
  els.editPanel.dataset.id = item.id;
  els.editName.value = item.name;
  els.editPriority.value = item.priority;
  els.editDate.value = item.dueDate || '';
  els.editTime.value = item.dueTime || '';
  els.editNotes.value = item.notes;
  syncPriorityChip();
  syncTimeField();
  els.editPanel.hidden = false;
  els.editName.focus();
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
  els.editPriorityChip.textContent = value === 0 ? 'None' : value;
  els.editPriorityChip.className = 'chip ' + priorityTier(value);
}

// A time only makes sense with a date, so disable (and clear) it without one.
function syncTimeField() {
  const hasDate = Boolean(els.editDate.value);
  els.editTime.disabled = !hasDate;
  if (!hasDate) els.editTime.value = '';
}

// ===== Mobile sidebar =====

function setSidebarOpen(open) {
  document.body.classList.toggle('sidebar-open', open);
  els.menuToggle.setAttribute('aria-expanded', String(open));
}
