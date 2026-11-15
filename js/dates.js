// dates.js: pure date helpers. No page access, no saving.
// Functions take `now` (a timestamp in ms) as a parameter instead of reading
// the clock themselves, so tests can use a fixed "now".

// Turn an item's dueDate ("YYYY-MM-DD") + optional dueTime ("HH:MM") into a
// timestamp in ms, or null if there's no date.
// Why not `new Date("2026-11-20")`? JavaScript reads a date-only string as
// midnight in UTC, which is the previous evening in US time zones. Building
// the date from its parts uses the user's LOCAL time instead.
function dueTimestamp(item) {
  if (!item.dueDate) return null;
  const [year, month, day] = item.dueDate.split('-').map(Number);
  let hour = 23, minute = 59;                  // date only = end of that day
  if (item.dueTime) [hour, minute] = item.dueTime.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute).getTime(); // months are 0-based
}

// Local "YYYY-MM-DD" for a timestamp (same format as <input type="date">).
function dateString(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

// Same calendar day, shifted by `days` (handles month/year boundaries).
function addDays(ms, days) {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

// 'overdue', 'today', or null. Done items are never overdue.
function dueStatus(item, now) {
  const due = dueTimestamp(item);
  if (item.done || due === null) return null;
  if (due < now) return 'overdue';
  if (item.dueDate === dateString(now)) return 'today';
  return null;
}

// Friendly label: "Today", "Tomorrow", "Yesterday", "Nov 20", or "Nov 20, 2027",
// plus " 3:00 PM" when a time is set. Returns '' when there's no date.
function formatDue(item, now) {
  const due = dueTimestamp(item);
  if (due === null) return '';

  let label;
  if (item.dueDate === dateString(now)) label = 'Today';
  else if (item.dueDate === dateString(addDays(now, 1))) label = 'Tomorrow';
  else if (item.dueDate === dateString(addDays(now, -1))) label = 'Yesterday';
  else {
    const sameYear = new Date(due).getFullYear() === new Date(now).getFullYear();
    label = new Date(due).toLocaleDateString(undefined,
      sameYear ? { month: 'short', day: 'numeric' }
               : { month: 'short', day: 'numeric', year: 'numeric' });
  }

  if (item.dueTime) {
    label += ' ' + new Date(due).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  return label;
}

// Sort helper: earliest due first, items without a date last,
// ties broken by creation time (older first).
function compareByDue(a, b) {
  const da = dueTimestamp(a), db = dueTimestamp(b);
  if (da !== db) {
    if (da === null) return 1;
    if (db === null) return -1;
    return da - db;
  }
  return a.createdAt - b.createdAt;
}
