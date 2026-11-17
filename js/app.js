// app.js: connects what the user does (clicks, typing) to state + ui.
// Pattern for every action: 1) figure out which item/list, 2) change data, 3) render().

// Temporary screen state: NOT saved, because it isn't the user's data.
const uiState = {
  view: 'next',   // 'next' = To-do next (opens by default), 'list' = the active list
  search: '',
  newListStyle: { emoji: DEFAULT_EMOJI, color: nextListColor() },
};

function render() {
  const now = Date.now();
  const lists = getLists();
  const nextItems = getNextItems(now);
  renderToday(now);
  renderNextNav(nextItems.length, uiState.view === 'next');
  setViewMode(uiState.view);

  if (uiState.view === 'next') {
    applyAccent(NEXT_ACCENT);                    // neutral ink: To-do next mixes every list
    renderSidebar(lists, null, appData.items);   // null = no list is selected
    // Not searching: only urgent tasks. Searching: every unfinished task, so the
    // search really covers all lists (non-urgent matches land in "Later / no date").
    const pool = uiState.search.trim() ? getUnfinishedItems() : nextItems;
    renderNextView(pool, lists, now, getEditingId(), uiState.search);
  } else {
    const active = getActiveList();
    const items = getItemsForList(active.id);
    applyAccent(active.color);                   // the open list's color themes the page
    renderSidebar(lists, active.id, appData.items);
    renderListHeader(active, lists.length > 1, items);
    renderItems(items, now, getEditingId(), uiState.search);
  }
}

// Close anything that belongs to the current view before switching views.
function resetPanels() {
  closeEditPanel();
  closeStylePanel();
  closeNotesBox();
  endRename();
  clearSearch();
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

// ===== Sidebar: switching views =====

els.nextNav.addEventListener('click', () => {
  resetPanels();
  uiState.view = 'next';
  setSidebarOpen(false);
  render();
});

els.listNav.addEventListener('click', event => {
  const button = event.target.closest('.list-nav-item');
  if (!button) return;
  resetPanels();
  uiState.view = 'list';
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
  resetPanels();
  uiState.view = 'list'; // show the new (empty) list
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
  openEditPanel(item, findList(item.listId));
  render(); // highlight the task being edited
});

// ===== Edit panel =====

// Any change to priority or due date updates the live score.
els.editPriority.addEventListener('input', () => { syncPriorityChip(); syncScore(); });
els.editDate.addEventListener('input', () => { syncTimeField(); syncScore(); });
els.editTime.addEventListener('input', syncScore);

els.editClearDate.addEventListener('click', () => {
  els.editDate.value = '';
  syncTimeField();
  syncScore();
});

// The "?" button shows/hides the score explanation.
els.scoreHelpToggle.addEventListener('click', () => {
  setScoreHelpOpen(els.scoreHelp.hidden);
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

// ===== Backup: export and import =====

// Export: build the file in memory (a Blob), give it a temporary URL,
// and "click" a hidden download link pointing at it.
els.exportButton.addEventListener('click', () => {
  const now = Date.now();
  const blob = new Blob([makeBackup(appData, now)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'planner-backup-' + dateString(now) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // free the memory once the download has started
});

// Import: the visible button opens the hidden file picker.
els.importButton.addEventListener('click', () => els.importFile.click());

els.importFile.addEventListener('change', async () => {
  const file = els.importFile.files[0];
  els.importFile.value = ''; // so choosing the same file again still fires "change"
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    alert("That file is too large to be a Planner backup.");
    return;
  }

  let data;
  try {
    data = parseBackup(await file.text()); // checks everything BEFORE we change anything
  } catch (err) {
    alert('Import failed. ' + err.message + ' Your current lists were not changed.');
    return;
  }

  const summary = data.lists.length + ' list' + (data.lists.length === 1 ? '' : 's') + ' and ' +
    data.items.length + ' task' + (data.items.length === 1 ? '' : 's');
  if (!confirm('Replace ALL your current lists and tasks with this backup (' + summary + ')? ' +
               "This can't be undone. Tip: export first if you want to keep what you have now.")) return;

  replaceAllData(data);
  resetPanels();
  uiState.view = 'next';
  uiState.newListStyle = { emoji: DEFAULT_EMOJI, color: nextListColor() };
  markPicked(els.newListPicker, uiState.newListStyle);
  render();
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
render(); // opens on To-do next

// Re-draw every minute so "Today" / "Overdue" labels stay correct while the page is open.
setInterval(render, 60 * 1000);
