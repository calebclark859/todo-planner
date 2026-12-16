// app.js: connects what the user does (clicks, typing) to state + ui.
// Pattern for every action: 1) figure out which item/list, 2) change data, 3) render().

// Temporary screen state: NOT saved, because it isn't the user's data.
const uiState = {
  view: 'next',   // 'next' = To-do next (opens by default), 'list' = the active list
  search: '',
  newListStyle: { emoji: DEFAULT_EMOJI, color: nextListColor() },
  // Sidebar groups. Not saved, so every group starts collapsed after a refresh.
  expandedGroups: new Set(),
  renamingGroupId: null, // the group whose name box is open
  groupDraft: '',        // what's typed in that box so far
  // Tasks whose steps are showing. Not saved either: every task starts collapsed.
  expandedItems: new Set(),
};

function render() {
  const now = Date.now();
  const lists = getLists();
  const nextItems = getNextItems(now);
  renderToday(now);
  renderNextNav(nextItems.length, uiState.view === 'next');
  setViewMode(uiState.view);

  if (uiState.view === 'next') {
    applyAccent(nextAccent());                   // neutral ink: To-do next mixes every list
    renderSidebar(getSidebarTree(), null, appData.items, uiState); // null = no list is selected
    // Not searching: only urgent tasks. Searching: every unfinished task, so the
    // search really covers all lists (non-urgent matches land in "Later / no date").
    const pool = uiState.search.trim() ? getUnfinishedItems() : nextItems;
    renderNextView(pool, lists, now, getEditingId(), uiState.search, uiState.expandedItems);
  } else {
    const active = getActiveList();
    const items = getItemsForList(active.id);
    applyAccent(shownColor(active.color));       // the open list's color themes the page
    renderSidebar(getSidebarTree(), active.id, appData.items, uiState);
    renderListHeader(active, lists.length > 1, items);
    if (isStylePanelOpen()) {          // keep its Group menu in step with renamed/new groups
      const group = findGroupOfList(active.id);
      fillGroupSelect(getGroups(), group ? group.id : null);
    }
    renderItems(items, now, getEditingId(), uiState.search, uiState.expandedItems);
  }
}

// Close anything that belongs to the current view before switching views.
function resetPanels() {
  clearAddForm();               // a half-written task belongs to the view you're leaving
  els.addStatus.textContent = '';
  closeGroupMenu();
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

// One listener for the whole sidebar tree (event delegation): open a list,
// expand/collapse a group, or open a group's ⋯ menu.
els.listNav.addEventListener('click', event => {
  const openButton = event.target.closest('.nav-open');
  const toggle = event.target.closest('.group-toggle');
  const menuButton = event.target.closest('.group-menu-button');

  if (openButton) {
    resetPanels();
    uiState.view = 'list';
    setActiveList(openButton.dataset.listId);
    setSidebarOpen(false); // on phones, close the menu after picking a list
    render();
    els.quickAddInput.focus();
  } else if (toggle) {
    const id = toggle.dataset.groupId;
    if (uiState.expandedGroups.has(id)) uiState.expandedGroups.delete(id);
    else uiState.expandedGroups.add(id);
    render();
    focusGroupToggle(id); // render() replaced the button; keep keyboard focus on it
  } else if (menuButton) {
    const id = menuButton.dataset.groupId;
    if (isGroupMenuOpenFor(id)) {
      closeGroupMenu();
    } else {
      openGroupMenu(id, menuButton.getBoundingClientRect());
      menuButton.setAttribute('aria-expanded', 'true');
    }
  }
});

// ===== Sidebar: groups =====

els.newGroupButton.addEventListener('click', () => {
  const group = addGroup('New group');
  uiState.expandedGroups.add(group.id);
  startGroupRename(group.id); // name it right away
});

function startGroupRename(groupId) {
  const group = findGroup(groupId);
  if (!group) return;
  closeGroupMenu();
  uiState.renamingGroupId = groupId;
  uiState.groupDraft = group.name;
  render();
  focusGroupRename();
}

// save: keep the typed name? refocus: put focus back on the group (keyboard finish).
function endGroupRename(save, refocus) {
  const id = uiState.renamingGroupId;
  if (!id) return;
  if (save) renameGroup(id, uiState.groupDraft); // a blank name is ignored
  uiState.renamingGroupId = null;
  render();
  if (refocus) focusGroupToggle(id);
}

// The rename box is redrawn by render(), so remember what's typed as you type.
els.listNav.addEventListener('input', event => {
  if (event.target.matches('.group-rename-input')) uiState.groupDraft = event.target.value;
});

els.listNav.addEventListener('submit', event => {
  if (!event.target.matches('.group-rename-form')) return;
  event.preventDefault();
  endGroupRename(true, true);
});

// Clicking away cancels, like renaming a list. ("focusout" is the version of
// "blur" that bubbles, so this one sidebar listener can hear it.)
els.listNav.addEventListener('focusout', event => {
  if (event.target.matches('.group-rename-input') && event.target.isConnected) {
    endGroupRename(false, false);
  }
});

els.groupMenuRename.addEventListener('click', () => {
  startGroupRename(els.groupMenu.dataset.groupId);
});

els.groupMenuDelete.addEventListener('click', () => {
  const group = findGroup(els.groupMenu.dataset.groupId);
  closeGroupMenu();
  if (!group) return;
  const n = group.listIds.length;
  const message = 'Delete the group "' + group.name + '"?' +
    (n ? ' Its ' + n + ' list' + (n === 1 ? '' : 's') + ' will stay, just not in a group.' : '');
  if (!confirm(message)) return;
  deleteGroup(group.id);
  uiState.expandedGroups.delete(group.id);
  render();
});

// ===== Sidebar: reordering =====

// Dragging (drag.js works out where; we just apply it).
initDragList(els.listNav, ({ kind, id, groupId, index }) => {
  if (kind === 'group') moveGroup(id, index);
  else moveList(id, groupId, index);
  render();
});

// Keyboard: focus a ⋮⋮ grip and press ↑ / ↓ to move one step.
// (To move a list into or out of a group without a mouse, use Style → Group.)
els.listNav.addEventListener('keydown', event => {
  const grip = event.target.closest('.drag-grip');
  if (!grip || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
  event.preventDefault(); // don't scroll the page
  nudge(grip.dataset.id, event.key === 'ArrowUp' ? -1 : 1);
  render();
  focusGrip(grip.dataset.drag, grip.dataset.id);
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
  if (isStylePanelOpen()) {
    closeStylePanel();
  } else {
    const active = getActiveList();
    const group = findGroupOfList(active.id);
    openStylePanel(active, getGroups(), group ? group.id : null);
  }
});

// Style → Group: move the open list into a group, or out of one ('' = No group).
els.styleGroup.addEventListener('change', () => {
  setListGroup(getActiveList().id, els.styleGroup.value || null);
  render();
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

// Typing a name reveals the details card; clearing the name hides it again.
// (Hiding keeps whatever you set, so retyping a name doesn't lose it.)
els.quickAddInput.addEventListener('input', () => {
  const hasName = els.quickAddInput.value.trim() !== '';
  if (hasName && !isAddExtrasOpen()) {
    // Fill the List menu fresh each time (lists may have changed); start on the open list.
    fillAddListSelect(getListsInSidebarOrder(), getActiveList().id);
    setAddExtrasOpen(true);
  } else if (!hasName && isAddExtrasOpen()) {
    setAddExtrasOpen(false);
  }
});

els.addPriority.addEventListener('input', syncAddPriorityChip);
els.addDate.addEventListener('input', syncAddTimeField);

// Enter in the name box (or the date/time/priority fields) or the Add button.
// Name only → a plain task; anything filled in on the card comes along too.
els.quickAddForm.addEventListener('submit', event => {
  event.preventDefault(); // stop the browser from reloading the page
  const inNextView = uiState.view === 'next';
  const item = addItem(els.quickAddInput.value, readAddDetails(inNextView));
  if (!item) {             // blank name: nothing to add
    els.quickAddInput.focus();
    return;
  }
  clearAddForm();
  if (inNextView) {
    // In To-do next the new task might not show up (score 0 = not urgent), so say where it went.
    const list = findList(item.listId);
    showAddStatus('Added "' + item.name + '" to ' + list.emoji + ' ' + list.name + '.' +
      (score(item, Date.now()) === 0 ? " It has no priority or due date, so it isn't listed here." : ''));
  }
  render();
  els.quickAddInput.focus(); // ready for the next one (even if the Add button was clicked)
});

// Empty the name, reset the card, and hide it.
function clearAddForm() {
  els.quickAddInput.value = '';
  resetAddExtras();
  setAddExtrasOpen(false);
}

els.searchInput.addEventListener('input', () => {
  uiState.search = els.searchInput.value;
  render();
});

// ===== Event delegation: ONE listener on the whole list area handles every item =====

els.listView.addEventListener('change', event => {
  const id = itemIdFromEvent(event);
  if (!id) return;
  if (event.target.matches('.item-check')) {        // the task's own checkbox
    toggleDone(id);
    render();
  } else if (event.target.matches('.sub-check')) {  // a step's checkbox in the tray
    const subId = event.target.dataset.subId;
    toggleSubtask(id, subId);
    syncDraftStep(id, draft => {               // same task open in the edit panel? tick it there too
      const sub = draft.find(s => s.id === subId);
      if (sub) sub.done = event.target.checked;
    });
    render();
    focusInItem(id, '.sub-check[data-sub-id="' + CSS.escape(subId) + '"]');
  }
});

// The "New step" box + Add button in an expanded task's tray.
els.listView.addEventListener('submit', event => {
  if (!event.target.matches('.step-add')) return;
  event.preventDefault();                       // a form submit would otherwise reload the page
  const id = itemIdFromEvent(event);
  const input = event.target.querySelector('.step-add-input');
  const sub = addSubtask(id, input.value);
  if (sub) syncDraftStep(id, draft => draft.push({ ...sub }));
  render();
  focusInItem(id, '.step-add-input');           // ready to type the next step
});

// If the edit panel has this task open, apply the same change to its draft,
// or pressing Save there would undo what was just done in the list.
function syncDraftStep(itemId, change) {
  if (getEditingId() !== itemId) return;
  change(getStepDraft());
  renderStepEditor();
}

els.listView.addEventListener('click', event => {
  // ▸ / ▾: show or hide a task's steps.
  const toggle = event.target.closest('.item-toggle');
  if (toggle) {
    const id = itemIdFromEvent(event);
    if (uiState.expandedItems.has(id)) uiState.expandedItems.delete(id);
    else uiState.expandedItems.add(id);
    render();
    focusInItem(id, '.item-toggle');             // keyboard users stay on the button
    return;
  }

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

// ----- Steps (a draft until Save; see stepDraft in ui.js) -----

// Index of a step row's draft entry, from any element inside the row.
function draftIndexFromEvent(event) {
  const row = event.target.closest('.step-edit-row');
  return row ? getStepDraft().findIndex(sub => sub.id === row.dataset.subId) : -1;
}

// Add an empty step at `index` and put the cursor in it. Blank steps are
// dropped on Save (cleanSubtasks), so adding one by accident is harmless.
function insertDraftStep(index) {
  const sub = { id: makeId(), name: '', done: false };
  getStepDraft().splice(index, 0, sub);
  renderStepEditor();
  focusStepName(sub.id);
}

els.addStep.addEventListener('click', () => insertDraftStep(getStepDraft().length));

// Typing a name: update the draft only. No redraw, so the cursor stays put.
els.stepEditor.addEventListener('input', event => {
  if (!event.target.matches('.step-edit-name')) return;
  const i = draftIndexFromEvent(event);
  if (i !== -1) getStepDraft()[i].name = event.target.value;
});

// Ticking a step: update the draft and redraw (the 2/4 count and the bar change).
els.stepEditor.addEventListener('change', event => {
  if (!event.target.matches('.step-edit-check')) return;
  const i = draftIndexFromEvent(event);
  if (i === -1) return;
  getStepDraft()[i].done = event.target.checked;
  renderStepEditor();
});

// × deletes a step from the draft (Cancel would bring it back).
els.stepEditor.addEventListener('click', event => {
  if (!event.target.closest('.step-delete')) return;
  const i = draftIndexFromEvent(event);
  if (i === -1) return;
  getStepDraft().splice(i, 1);
  renderStepEditor();
  els.addStep.focus(); // the button pressed is gone; land somewhere sensible
});

els.stepEditor.addEventListener('keydown', event => {
  // Enter in a step's name box starts a new step right below it, like a checklist app.
  // preventDefault stops Enter's usual job inside a form: pressing Save.
  if (event.key === 'Enter' && event.target.matches('.step-edit-name')) {
    event.preventDefault();
    insertDraftStep(draftIndexFromEvent(event) + 1);
    return;
  }
  // ↑ / ↓ on a focused ⋮⋮ grip moves the step one place (the keyboard way to drag).
  const grip = event.target.closest('.drag-grip');
  if (!grip || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
  event.preventDefault();
  const draft = getStepDraft();
  const from = draftIndexFromEvent(event);
  const to = from + (event.key === 'ArrowUp' ? -1 : 1);
  if (to < 0 || to >= draft.length) return;
  draft.splice(to, 0, draft.splice(from, 1)[0]); // take it out, put it back one place over
  renderStepEditor();
  focusGrip('step', grip.dataset.id);
});

// Dragging a ⋮⋮ grip: drag.js works out the new index (counted with the step
// already taken out), exactly what splice needs to put it back in.
initDragList(els.stepEditor, ({ id, index }) => {
  const draft = getStepDraft();
  const from = draft.findIndex(sub => sub.id === id);
  if (from === -1) return;
  const [moved] = draft.splice(from, 1);
  draft.splice(index, 0, moved);
  renderStepEditor();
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
    subtasks: getStepDraft(), // updateItem cleans it (blank steps dropped)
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
  uiState.expandedGroups.clear();
  uiState.renamingGroupId = null;
  uiState.newListStyle = { emoji: DEFAULT_EMOJI, color: nextListColor() };
  markPicked(els.newListPicker, uiState.newListStyle);
  render();
});

// ===== Light / dark mode =====

// Everything that depends on the mode, refreshed in one place.
// (CSS handles most of it through variables; list colors are set by JS, so redraw.)
function onThemeChanged() {
  applyTheme();
  renderThemeControl(getThemeSetting());
  paintSwatches(els.newListPicker);
  paintSwatches(els.stylePicker);
  render();
}

els.themeButton.addEventListener('click', () => {
  if (isThemeMenuOpen()) closeThemeMenu();
  else openThemeMenu();
});

els.themeMenu.addEventListener('click', event => {
  const choice = event.target.closest('[data-theme-setting]');
  if (!choice) return;
  saveThemeSetting(choice.dataset.themeSetting);
  closeThemeMenu();
  onThemeChanged();
  els.themeButton.focus();
});

// "Match device": follow the device live if it switches (e.g. at sunset).
darkQuery.addEventListener('change', () => {
  if (getThemeSetting() === 'auto') onThemeChanged();
});

// ===== Mobile menu =====

els.menuToggle.addEventListener('click', () => {
  setSidebarOpen(!document.body.classList.contains('sidebar-open'));
});
els.backdrop.addEventListener('click', () => setSidebarOpen(false));

// ===== Escape key: close whatever is "on top" =====

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (isDragging()) cancelDrag();
  else if (isThemeMenuOpen()) { closeThemeMenu(); els.themeButton.focus(); }
  else if (uiState.renamingGroupId) endGroupRename(false, true);
  else if (isGroupMenuOpen()) closeGroupMenu();
  else if (isAddExtrasOpen() && els.quickAddForm.contains(document.activeElement)) {
    clearAddForm();             // cancel this task
    els.quickAddInput.focus();
  }
  else if (isRenaming()) endRename();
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
  // Same for the group ⋯ menu (its own ⋯ button toggles it instead).
  if (!event.target.closest('#group-menu') && !event.target.closest('.group-menu-button')) {
    closeGroupMenu();
  }
  if (!event.target.closest('#theme-menu') && !event.target.closest('#theme-button')) {
    closeThemeMenu();
  }
});

// ===== Start the app =====

renderThemeControl(getThemeSetting());
resetAddExtras(); // shows "None" on the priority chip, disables time until a date is picked
buildPicker(els.newListPicker);
buildPicker(els.stylePicker);
markPicked(els.newListPicker, uiState.newListStyle);
render(); // opens on To-do next

// Re-draw every minute so "Today" / "Overdue" labels stay correct while the page is open.
// Skipped mid-drag, mid-rename or while typing a new step in a task's tray:
// redrawing would throw away the row being dragged, or the box being typed in.
setInterval(() => {
  const typingStep = document.activeElement?.matches('.step-add-input');
  if (!isDragging() && !uiState.renamingGroupId && !typingStep) render();
}, 60 * 1000);
