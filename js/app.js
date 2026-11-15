// app.js: connects what the user does (clicks, typing) to state + ui.
// Pattern for every action: 1) figure out which item/list, 2) change data, 3) render().

function render() {
  const now = Date.now();
  const active = getActiveList();
  renderSidebar(getLists(), active.id, appData.items);
  renderListHeader(active, getLists().length > 1);
  renderItems(getItemsForList(active.id), now);
}

// Which item does this click/change belong to? (via the <li data-id="...">)
function itemIdFromEvent(event) {
  const li = event.target.closest('.item');
  return li ? li.dataset.id : null;
}

// ===== Sidebar: switching and creating lists =====

els.listNav.addEventListener('click', event => {
  const button = event.target.closest('.list-nav-item');
  if (!button) return;
  closeEditPanel();
  endRename();
  setActiveList(button.dataset.listId);
  setSidebarOpen(false); // on phones, close the menu after picking a list
  render();
  els.quickAddInput.focus();
});

els.newListForm.addEventListener('submit', event => {
  event.preventDefault();
  const list = addList(els.newListInput.value);
  if (!list) return;
  els.newListInput.value = '';
  closeEditPanel();
  setSidebarOpen(false);
  render();
  els.quickAddInput.focus();
});

// ===== List header: rename and delete =====

els.renameButton.addEventListener('click', () => startRename(getActiveList()));

els.renameForm.addEventListener('submit', event => {
  event.preventDefault();
  renameList(getActiveList().id, els.renameInput.value); // blank names are ignored
  endRename();
  render();
});

// Clicking away from the rename box cancels it.
// (Pressing Enter submits first, so this doesn't undo a rename.)
els.renameInput.addEventListener('blur', endRename);

els.deleteListButton.addEventListener('click', () => {
  const list = getActiveList();
  const count = getItemsForList(list.id).length;
  const message = 'Delete the list "' + list.name + '"' +
    (count ? ' and its ' + count + ' item' + (count === 1 ? '' : 's') : '') +
    "? This can't be undone.";
  if (!confirm(message)) return;
  closeEditPanel();
  deleteList(list.id);
  render();
});

// ===== Quick-add: pressing Enter inside a <form> fires "submit" =====

els.quickAddForm.addEventListener('submit', event => {
  event.preventDefault(); // stop the browser from reloading the page
  const item = addItem(els.quickAddInput.value);
  if (item) {
    els.quickAddInput.value = '';
    render();
  }
});

// ===== Event delegation: ONE listener on the whole list area handles every item =====

els.listView.addEventListener('change', event => {
  if (!event.target.matches('.item-check')) return;
  const id = itemIdFromEvent(event);
  if (!id) return;
  toggleDone(id);
  render();
});

els.listView.addEventListener('click', event => {
  if (!event.target.closest('.item-name')) return;
  const item = findItem(itemIdFromEvent(event));
  if (item) openEditPanel(item);
});

// ===== Edit panel =====

els.editDate.addEventListener('input', syncTimeField);

els.editClearDate.addEventListener('click', () => {
  els.editDate.value = '';
  syncTimeField();
});

els.editForm.addEventListener('submit', event => {
  event.preventDefault();
  const id = getEditingId();
  const name = els.editName.value.trim();
  if (!id) return;
  if (!name) {               // don't allow a blank name
    els.editName.focus();
    return;
  }
  const dueDate = els.editDate.value || null;
  updateItem(id, {
    name,
    notes: els.editNotes.value,
    dueDate,
    dueTime: dueDate ? (els.editTime.value || null) : null,
  });
  closeEditPanel();
  render();
});

els.editCancel.addEventListener('click', closeEditPanel);

els.editDelete.addEventListener('click', () => {
  const item = findItem(getEditingId());
  if (!item) return;
  if (!confirm('Delete "' + item.name + '"? This can\'t be undone.')) return;
  deleteItem(item.id);
  closeEditPanel();
  render();
});

// ===== Mobile menu =====

els.menuToggle.addEventListener('click', () => {
  setSidebarOpen(!document.body.classList.contains('sidebar-open'));
});
els.backdrop.addEventListener('click', () => setSidebarOpen(false));

// ===== Escape key: cancel rename, close edit panel, or close the menu =====

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (isRenaming()) endRename();
  else if (!els.editPanel.hidden) closeEditPanel();
  else setSidebarOpen(false);
});

// ===== Start the app =====

render();
els.quickAddInput.focus();

// Re-draw every minute so "Today" / "Overdue" labels stay correct while the page is open.
setInterval(render, 60 * 1000);
