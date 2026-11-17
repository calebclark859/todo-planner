// score.js: the urgency score. Pure functions: no page access, no saving.
//
//   score = priority (0–10) + date bonus (0–6)
//
// The date bonus depends on how many HOURS are left until the task is due.
// This one table drives both the score and the To-do next groups, so the
// group headings and the ranking can never disagree.

const URGENCY_GROUPS = [
  { key: 'overdue', label: 'Overdue',         bonus: 6, reason: 'Overdue' },
  { key: 'day',     label: 'Next 24 hours',   bonus: 5, reason: 'Due within 24 hours' },
  { key: 'days3',   label: 'Next 3 days',     bonus: 3, reason: 'Due within 3 days' },
  { key: 'week',    label: 'This week',       bonus: 1, reason: 'Due within 7 days' },
  { key: 'later',   label: 'Later / no date', bonus: 0, reason: 'Due later' },
];

const MAX_SCORE = 10 + URGENCY_GROUPS[0].bonus; // 16
const HOUR_MS = 60 * 60 * 1000;

// Which urgency group does an item fall into right now?
function urgencyGroup(item, now) {
  const due = dueTimestamp(item);           // from dates.js (null if no date)
  if (due === null) return URGENCY_GROUPS[4];
  const hoursLeft = (due - now) / HOUR_MS;
  if (hoursLeft < 0)    return URGENCY_GROUPS[0];
  if (hoursLeft <= 24)  return URGENCY_GROUPS[1];
  if (hoursLeft <= 72)  return URGENCY_GROUPS[2];
  if (hoursLeft <= 168) return URGENCY_GROUPS[3];
  return URGENCY_GROUPS[4];
}

function dateBonus(item, now) {
  return urgencyGroup(item, now).bonus;
}

function score(item, now) {
  return item.priority + dateBonus(item, now);
}

// Sort helper: highest score first; ties go to the earlier due date,
// then the older task (compareByDue in dates.js handles both).
function compareByScore(a, b, now) {
  const diff = score(b, now) - score(a, now);
  return diff !== 0 ? diff : compareByDue(a, b);
}

// Short explanation of the bonus, e.g. "Due within 24 hours" or "No due date".
function scoreReason(item, now) {
  return item.dueDate ? urgencyGroup(item, now).reason : 'No due date';
}
