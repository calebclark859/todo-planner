// ui.js: turns data into what you see on the page.
// It reads data but never changes it (that's state.js's job).

// Look up page elements once, up front.
const els = {
  listView: document.getElementById('list-view'),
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
  editNotes: document.getElementById('edit-notes'),
  editCancel: document.getElementById('edit-cancel'),
  editDelete: document.getElementById('edit-delete'),
};

// Build one <li> for an item. Uses textContent (not innerHTML) so
// whatever the user typed is shown as text, never run as code.
function createItemElement(item) {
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
  return li;
}

// Redraw both lists from scratch.
function renderItems(items) {
  const todo = items.filter(item => !item.done); // oldest first (insertion order)
  const done = items
    .filter(item => item.done)
    .sort((a, b) => b.doneAt - a.doneAt);        // most recently finished first

  els.todoList.replaceChildren(...todo.map(createItemElement));
  els.doneList.replaceChildren(...done.map(createItemElement));

  els.emptyMessage.hidden = todo.length > 0;
  els.emptyMessage.textContent = items.length === 0
    ? 'Nothing here yet. Add your first task above.'
    : 'All done! 🎉';

  els.doneCount.textContent = done.length;
  els.completedSection.hidden = done.length === 0;
}

function openEditPanel(item) {
  els.editPanel.dataset.id = item.id;
  els.editName.value = item.name;
  els.editNotes.value = item.notes;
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
