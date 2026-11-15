// ui.js: turns data into what you see on the page.
// It reads data but never changes it (that's state.js's job).

// Look up page elements once, up front.
const els = {
  menuToggle: document.getElementById('menu-toggle'),
  backdrop: document.getElementById('backdrop'),
  listNav: document.getElementById('list-nav'),
  newListForm: document.getElementById('new-list-form'),
  newListInput: document.getElementById('new-list-input'),
  listView: document.getElementById('list-view'),
  listTitle: document.getElementById('list-title'),
  renameForm: document.getElementById('rename-form'),
  renameInput: document.getElementById('rename-input'),
  renameButton: document.getElementById('rename-list'),
  deleteListButton: document.getElementById('delete-list'),
  quickAddForm: document.getElementById('quick-add'),
  quickAddInput: document.getElementById('quick-add-input'),
  todoList: document.getElementById('todo-list'),
  doneList: document.getElementById('done-list'),
  emptyMessage: document.getElementById('empty-message'),
  completedSection: document.getElementById('completed-section'),
  doneCount: document.getElementById('done-count'),
  editPanel: document.getElementById('edit-panel'),
  editForm: document.getElementById('edit-form'),
  editName: document.getElementById('edit-name'),
  editDate: document.getElementById('edit-date'),
  editTime: document.getElementById('edit-time'),
  editClearDate: document.getElementById('edit-clear-date'),
  editNotes: document.getElementById('edit-notes'),
  editCancel: document.getElementById('edit-cancel'),
  editDelete: document.getElementById('edit-delete'),
};

// ===== Sidebar =====

function renderSidebar(lists, activeId, items) {
  const buttons = lists.map(list => {
    const li = document.createElement('li');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-nav-item';
    button.dataset.listId = list.id;
    if (list.id === activeId) button.setAttribute('aria-current', 'true');

    const name = document.createElement('span');
    name.className = 'list-nav-name';
    name.textContent = list.name;

    // Count of unfinished items, calculated fresh on every render (never stored)
    const count = document.createElement('span');
    count.className = 'list-nav-count';
    count.textContent = items.filter(item => item.listId === list.id && !item.done).length;

    button.append(name, count);
    li.append(button);
    return li;
  });
  els.listNav.replaceChildren(...buttons);
}

// ===== List header (title + rename/delete) =====

function renderListHeader(list, canDelete) {
  els.listTitle.textContent = list.name;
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

// ===== Items =====

// Build one <li> for an item. Uses textContent (not innerHTML) so
// whatever the user typed is shown as text, never run as code.
function createItemElement(item, now) {
  const li = document.createElement('li');
  li.className = item.done ? 'item is-done' : 'item';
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
    const flag = document.createElement('span');
    flag.className = 'item-notes-flag';
    flag.textContent = '📝';
    flag.title = 'Has notes';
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
  return li;
}

// Redraw both item lists from scratch.
function renderItems(items, now) {
  const todo = items.filter(item => !item.done).sort(compareByDue); // soonest due first
  const done = items
    .filter(item => item.done)
    .sort((a, b) => b.doneAt - a.doneAt);                           // most recently finished first

  els.todoList.replaceChildren(...todo.map(item => createItemElement(item, now)));
  els.doneList.replaceChildren(...done.map(item => createItemElement(item, now)));

  els.emptyMessage.hidden = todo.length > 0;
  els.emptyMessage.textContent = items.length === 0
    ? 'Nothing here yet. Add your first task above.'
    : 'All done! 🎉';

  els.doneCount.textContent = done.length;
  els.completedSection.hidden = done.length === 0;
}

// ===== Edit panel =====

function openEditPanel(item) {
  els.editPanel.dataset.id = item.id;
  els.editName.value = item.name;
  els.editDate.value = item.dueDate || '';
  els.editTime.value = item.dueTime || '';
  els.editNotes.value = item.notes;
  syncTimeField();
  els.editPanel.hidden = false;
  els.editName.focus();
}

function closeEditPanel() {
  els.editPanel.hidden = true;
  delete els.editPanel.dataset.id;
}

// Which item is the edit panel showing? (null if closed)
function getEditingId() {
  return els.editPanel.dataset.id || null;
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
