// app.js: connects what the user does (clicks, typing) to state + ui.
// Pattern for every action: 1) figure out which item, 2) change data, 3) render().

function render() {
  renderItems(getItems());
}

// Which item does this click/change belong to? (via the <li data-id="...">)
function itemIdFromEvent(event) {
  const li = event.target.closest('.item');
  return li ? li.dataset.id : null;
}

// --- Quick-add: pressing Enter inside a <form> fires "submit" ---
els.quickAddForm.addEventListener('submit', event => {
  event.preventDefault(); // stop the browser from reloading the page
  const item = addItem(els.quickAddInput.value);
  if (item) {
    els.quickAddInput.value = '';
    render();
  }
});

// --- Event delegation: ONE listener on the whole list area handles every item ---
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

// --- Edit panel ---
els.editForm.addEventListener('submit', event => {
  event.preventDefault();
  const id = getEditingId();
  const name = els.editName.value.trim();
  if (!id) return;
  if (!name) {               // don't allow a blank name
    els.editName.focus();
    return;
  }
  updateItem(id, { name, notes: els.editNotes.value });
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

// Escape key closes the edit panel
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !els.editPanel.hidden) closeEditPanel();
});

// --- Start the app ---
render();
els.quickAddInput.focus();
