// drag.js: drag-to-reorder for the sidebar, using Pointer Events.
// Why Pointer Events and not the built-in HTML drag-and-drop API? The built-in
// API doesn't work with touchscreens; pointer events handle mouse, touch and pen
// with the same code.
//
// This file only works out WHERE something was dropped. It never changes data:
// it calls onDrop({ kind, id, groupId, index }) and app.js does the rest.

const DRAG_THRESHOLD = 4; // px the pointer must move before a press becomes a drag
const EDGE_SCROLL = 40;   // px from the sidebar's top/bottom edge where it auto-scrolls

let drag = null; // the drag in progress (or a press that might become one), else null

function isDragging() {
  return drag !== null && drag.started;
}

function initSidebarDrag(navEl, onDrop) {
  navEl.addEventListener('pointerdown', event => {
    const grip = event.target.closest('.drag-grip');
    if (!grip || event.button !== 0) return; // main mouse button, or any touch/pen
    event.preventDefault();                  // no text selection while dragging
    grip.setPointerCapture(event.pointerId); // keep getting moves even off the grip
    drag = {
      navEl, onDrop, grip,
      kind: grip.dataset.drag,               // 'list' or 'group'
      id: grip.dataset.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      started: false,
    };
  });

  // While the grip has pointer capture, its events bubble up to navEl as usual.
  navEl.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.started) {
      const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (moved < DRAG_THRESHOLD) return;
      startDrag();
    }
    drag.float.style.top = (event.clientY - drag.offsetY) + 'px';
    autoScroll(event.clientY);
    drag.target = findDropTarget(event.clientY);
    showDropTarget(drag.target);
  });

  navEl.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const finished = drag.started ? drag : null;
    cancelDrag();
    if (finished && finished.target) {
      const { groupId, index } = finished.target;
      finished.onDrop({ kind: finished.kind, id: finished.id, groupId, index });
    }
  });

  // The browser took the pointer away (e.g. a phone call, or the touch became a scroll).
  navEl.addEventListener('pointercancel', cancelDrag);
}

// Turn a press into a real drag: dim the original, and make a floating copy.
function startDrag() {
  drag.started = true;
  drag.source = drag.grip.closest(drag.kind === 'group' ? '.nav-group' : '.nav-row');
  // For a group, only its header floats (the whole block could be very tall).
  const shown = drag.kind === 'group' ? drag.source.querySelector('.group-head') : drag.source;
  const rect = shown.getBoundingClientRect();

  drag.offsetY = drag.startY - rect.top; // keep the row under the finger where it was grabbed
  drag.float = shown.cloneNode(true);
  drag.float.classList.add('drag-float');
  drag.float.removeAttribute('hidden');
  drag.float.style.left = rect.left + 'px';
  drag.float.style.width = rect.width + 'px';
  drag.float.style.top = rect.top + 'px';
  document.body.append(drag.float);

  drag.line = document.createElement('div');
  drag.line.className = 'drop-line';
  drag.line.hidden = true;
  document.body.append(drag.line);

  drag.source.classList.add('is-drag-source');
  document.body.classList.add('is-dragging');
}

// Stop and clean up, without dropping (also used by Escape in app.js).
function cancelDrag() {
  if (!drag) return;
  if (drag.started) {
    drag.float.remove();
    drag.line.remove();
    drag.source.classList.remove('is-drag-source');
    clearDropInto();
    document.body.classList.remove('is-dragging');
  }
  if (drag.grip.hasPointerCapture(drag.pointerId)) drag.grip.releasePointerCapture(drag.pointerId);
  drag = null;
}

// Is this element actually on screen? (hidden rows have no boxes)
function isShown(el) {
  return el.getClientRects().length > 0;
}

// Where would the item land if dropped at height y?
// Returns { groupId, index, lineEl, lineAt: 'top'|'bottom' } or { groupId, index, into: headEl }.
// `index` counts positions with the dragged item already taken out, which is
// exactly what moveList() / moveGroup() in state.js expect.
function findDropTarget(y) {
  return drag.kind === 'group' ? findGroupDropTarget(y) : findListDropTarget(y);
}

// Groups only move along the top level: before or after another top-level entry.
function findGroupDropTarget(y) {
  const entries = [...drag.navEl.children].filter(el => el !== drag.source && isShown(el));
  for (let i = 0; i < entries.length; i++) {
    const rect = entries[i].getBoundingClientRect();
    if (y < rect.top + rect.height / 2) {
      return { groupId: null, index: i, lineEl: entries[i], lineAt: 'top' };
    }
  }
  const last = entries[entries.length - 1];
  return { groupId: null, index: entries.length, lineEl: last || null, lineAt: 'bottom' };
}

// Lists can go before/after any list row (loose or in a group), or into a group via its header.
function findListDropTarget(y) {
  const targets = [...drag.navEl.querySelectorAll('.nav-row, .group-head')]
    .filter(el => el !== drag.source && isShown(el));

  // The first target whose bottom edge is below the pointer is the one we're over
  // (or, in a small gap between rows, the next one down).
  const el = targets.find(t => y < t.getBoundingClientRect().bottom);
  if (!el) return topLevelEnd(targets[targets.length - 1]);
  const rect = el.getBoundingClientRect();

  if (el.classList.contains('group-head')) {
    const groupLi = el.parentElement;
    if (y < rect.top + rect.height / 3) {
      // Top third of a header: put the list ABOVE the group, at the top level.
      return { groupId: null, index: topLevelIndexOf(groupLi), lineEl: el, lineAt: 'top' };
    }
    // Rest of the header: drop INTO the group (at its end).
    return { groupId: groupLi.dataset.groupId, index: Infinity, into: el };
  }

  // A list row: before it (top half) or after it (bottom half), in the same container.
  const container = el.parentElement;                       // #list-nav or a .group-lists <ul>
  const siblings = [...container.children].filter(c => c !== drag.source);
  const before = y < rect.top + rect.height / 2;
  return {
    groupId: container.dataset.groupId || null,
    index: siblings.indexOf(el) + (before ? 0 : 1),
    lineEl: el,
    lineAt: before ? 'top' : 'bottom',
  };
}

function topLevelIndexOf(li) {
  return [...drag.navEl.children].filter(c => c !== drag.source).indexOf(li);
}

// Below every row: the very end of the top level.
function topLevelEnd(lastTarget) {
  const count = [...drag.navEl.children].filter(c => c !== drag.source).length;
  return { groupId: null, index: count, lineEl: lastTarget || null, lineAt: 'bottom', fullWidth: true };
}

// Draw the line (or highlight the group header) for the current target.
function showDropTarget(target) {
  clearDropInto();
  if (target.into) {
    drag.line.hidden = true;
    target.into.classList.add('is-drop-into');
    return;
  }
  if (!target.lineEl) { drag.line.hidden = true; return; }
  const rect = target.lineEl.getBoundingClientRect();
  const box = target.fullWidth ? drag.navEl.getBoundingClientRect() : rect;
  drag.line.style.left = box.left + 'px';
  drag.line.style.width = box.width + 'px';
  drag.line.style.top = ((target.lineAt === 'top' ? rect.top : rect.bottom) - 1) + 'px';
  drag.line.hidden = false;
}

function clearDropInto() {
  document.querySelectorAll('.is-drop-into').forEach(el => el.classList.remove('is-drop-into'));
}

// Near the top/bottom edge of a scrollable sidebar, scroll it a little on each move.
function autoScroll(y) {
  const scroller = drag.navEl.closest('.sidebar');
  if (!scroller) return;
  const rect = scroller.getBoundingClientRect();
  if (y < rect.top + EDGE_SCROLL) scroller.scrollTop -= 10;
  else if (y > rect.bottom - EDGE_SCROLL) scroller.scrollTop += 10;
}
