// app.js: connects what the user does (clicks, typing) to state + ui.
// Pattern for every action: 1) figure out which item/list, 2) change data, 3) render().

// Temporary screen state: NOT saved, because it isn't the user's data.
const uiState = {
  search: '',
  newListStyle: { emoji: DEFAULT_EMOJI, color: nextListColor() },
};

function render() {
  const now = Date.now();
  const active = getActiveList();
  const items = getItemsForList(active.id);
  applyAccent(active.color);                     // the open list's color themes the page
  renderToday(now);
  renderSidebar(getLists(), active.id, appData.items);
  renderListHeader(active, getLists().length > 1, items);
  renderItems(items, now, getEditingId(), uiState.search);
}

// Which item does this click/change belong to? (via the <li data-id="...">)
function itemIdFromEvent(event) {
  const li = event.target.closest('.item');
  return li ? li.dataset.id : null;
}

function closePanel() {
  closeEditPanel();
  render(); // removes the "being edited" highlight
}

function clearSearch() {
  els.searchInput.value = '';
  uiState.search = '';
}

// ===== Sidebar: switching lists =====

els.listNav.addEventListener('click', event => {
  const button = event.target.closest('.list-nav-item');
  if (!button) return;
  closeEditPanel();
  closeStylePanel();
  endRename();
  clearSearch();
  setActiveList(button.dataset.listId);
  setSidebarOpen(false); // on phones, close the menu after picking a list
  render();
  els.quickAddInput.focus();
});

// ===== Sidebar: creating a list (name + emoji + color) =====

// Show the emoji/color picker once a name is being typed.
els.newListInput.addEventListener('input', () => {
  els.newListExtras.hidden = !els.newListInput.value.trim();
});

els.newListPicker.addEventListener('click', event => {
  const button = event.target.closest('[data-emoji], [data-color]');
  if (!button) return;
  if (button.dataset.emoji) uiState.newListStyle.emoji = button.dataset.emoji;
  if (button.dataset.color) uiState.newListStyle.color = button.dataset.color;
  markPicked(els.newListPicker, uiState.newListStyle);
});

els.newListForm.addEventListener('submit', event => {
  event.preventDefault();
  const list = addList(els.newListInput.value, uiState.newListStyle);
  if (!list) return;
  els.newListInput.value = '';
  els.newListExtras.hidden = true;
  uiState.newListStyle = { emoji: DEFAULT_EMOJI, color: nextListColor() }; // fresh suggestion
  markPicked(els.newListPicker, uiState.newListStyle);
  closeEditPanel();
  closeStylePanel();
  clearSearch();
  setSidebarOpen(false);
  render();
  els.quickAddInput.focus();
});

// ===== List header: rename, style, delete =====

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

els.styleButton.addEventListener('click', () => {
  if (isStylePanelOpen()) closeStylePanel();
  else openStylePanel(getActiveList());
});

// Picking applies immediately, so you can preview the new color on the whole page.
els.stylePicker.addEventListener('click', event => {
  const button = event.target.closest('[data-emoji], [data-color]');
  if (!button) return;
  const active = getActiveList();
  updateListStyle(active.id, { emoji: button.dataset.emoji, color: button.dataset.color });
  markPicked(els.stylePicker, active);
  render();
});

els.styleDone.addEventListener('click', closeStylePanel);

els.deleteListButton.addEventListener('click', () => {
  const list = getActiveList();
  const count = getItemsForList(list.id).length;
  const message = 'Delete the list "' + list.name + '"' +
    (count ? ' and its ' + count + ' item' + (count === 1 ? '' : 's') : '') +
    "? This can't be undone.";
  if (!confirm(message)) return;
  closeEditPanel();
  closeStylePanel();
  clearSearch();
  deleteList(list.id);
  render();
});

// ===== Quick-add and search =====

els.quickAddForm.addEventListener('submit', event => {
  event.preventDefault(); // stop the browser from reloading the page
  const item = addItem(els.quickAddInput.value);
  if (item) {
    els.quickAddInput.value = '';
    render();
  }
});

els.searchInput.addEventListener('input', () => {
  uiState.search = els.searchInput.value;
  render();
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
  const itemName = event.target.closest('.item-name');
  const notesFlag = event.target.closest('.item-notes-flag');
  if (!itemName && !notesFlag) return;

  const item = findItem(itemIdFromEvent(event));
  if (!item) return;

  if (notesFlag && !isEditPanelOpen()) {
    openNotesBox(item, notesFlag.getBoundingClientRect());
    return;
  }
  openEditPanel(item);
  render(); // highlight the task being edited
});

// ===== Edit panel =====

els.editPriority.addEventListener('input', syncPriorityChip);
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
    priority: Number(els.editPriority.value),
    dueDate,
    dueTime: dueDate ? (els.editTime.value || null) : null,
  });
  closePanel();
});

els.editCancel.addEventListener('click', closePanel);

els.editDelete.addEventListener('click', () => {
  const item = findItem(getEditingId());
  if (!item) return;
  if (!confirm('Delete "' + item.name + '"? This can\'t be undone.')) return;
  deleteItem(item.id);
  closePanel();
});

// ===== Mobile menu =====

els.menuToggle.addEventListener('click', () => {
  setSidebarOpen(!document.body.classList.contains('sidebar-open'));
});
els.backdrop.addEventListener('click', () => setSidebarOpen(false));

// ===== Escape key: close whatever is "on top" =====

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (isRenaming()) endRename();
  else if (isNotesBoxOpen()) closeNotesBox();
  else if (isStylePanelOpen()) closeStylePanel();
  else if (isEditPanelOpen()) closePanel();
  else setSidebarOpen(false);
});

// Checks if white space is clicked anywhere on the page

document.addEventListener('click', (event) => {
  if (!event.target.closest('.item-notes-flag') && !event.target.closest('.notes-box')) {
    closeNotesBox();
  }
});

// ===== Start the app =====

buildPicker(els.newListPicker);
buildPicker(els.stylePicker);
markPicked(els.newListPicker, uiState.newListStyle);
render();
els.quickAddInput.focus();

// Re-draw every minute so "Today" / "Overdue" labels stay correct while the page is open.
setInterval(render, 60 * 1000);
