# Planner — Roadmap

A browser-based planner built with **only HTML, CSS, and JavaScript**: no frameworks, no server, no build step. It holds any number of to-do lists, from serious ones (homework, chores) to fun ones (bucket list, movies to watch). It ranks items by priority and due date so the most important and urgent tasks get done first and everything gets done on time.

The app is built in **4 milestones**. Each one is a complete, working app that the next milestone extends.

---

## Final feature spec (what the finished app does)

| Area | Behavior |
|---|---|
| **Lists** | User-created containers with a name, emoji, and color. Lists have no priority or date of their own. |
| **Items** | Name (required); priority 0–10 (0 or blank = none, 10 = highest); optional due date; optional due time; optional notes; done/not done. |
| **Adding/editing** | Quick-add: type a name and press Enter. Typing a name also reveals optional priority, due date/time and notes (and, in To-do next, which list). Click an item to open an edit panel with all its fields. |
| **Completing** | A checked item is crossed out and moves to a collapsible **Completed** section. It can be unchecked. |
| **Ranking** | Urgency score = `priority + dateBonus` (table below), shown as a badge on each item. |
| **To-do next** | A combined view of undone items from **all** lists, sorted by score. Items with score 0 (e.g. movies) are hidden here and appear only in their own list. |
| **Saving** | Auto-saves to the browser (`localStorage`). Export/import a `.json` backup file. |
| **Search** | Filter items by name or notes. |
| **Devices** | Desktop and phone. Under 700px wide, the sidebar becomes a ☰ menu. |

### Urgency score

`score = priority + dateBonus`

The bonus is based on **hours left** until the item is due. An item with a date but no time is due at 23:59 that day.

| Time until due | dateBonus |
|---|---|
| Overdue | +6 |
| Within 24 hours | +5 |
| Within 3 days | +3 |
| Within 7 days | +1 |
| Later, or no date | 0 |

Ties are broken by the earliest due date, then by the oldest creation time.

*Example:* a priority-5 item due today scores 5 + 5 = **10**, which ties a priority-10 item due next month (10 + 0 = **10**).

---

## File structure

```
AIProject-planner/
├── index.html        Page skeleton: sidebar, main view, edit panel
├── styles.css        All styling, including the mobile layout
├── ROADMAP.md        This file
└── js/
    ├── theme.js      Light/dark mode; loaded in <head> so dark mode never flashes white
    ├── storage.js    Save/load localStorage, data migration, export/import
    ├── state.js      The data in memory + operations (add, edit, delete, toggle…)
    ├── dates.js      Pure due-date helpers: parsing, labels, sorting (Milestone 2)
    ├── score.js      Pure ranking functions (Milestone 4)
    ├── ui.js         Functions that draw the page from the data
    ├── drag.js       Drag-to-reorder for the sidebar and the edit panel's steps (Pointer Events)
    └── app.js        Startup + connecting clicks/keys to actions
```

**Why plain `<script>` tags instead of `import`/`export` modules?** Browsers block JS modules on pages opened straight from disk (`file://`). With ordinary script tags loaded in order, you can run the app by double-clicking `index.html`.

### Saved data shape (final version)

```js
{
  version: 5,
  lists: [{ id, name, emoji, color, createdAt }],
  groups: [{ id, name, listIds, createdAt }],   // listIds = the lists inside, in order
  order: [id, ...],                              // sidebar top level: loose list ids + group ids, mixed
  items: [{ id, listId, name, priority, dueDate, dueTime, notes, done, doneAt, createdAt,
            subtasks: [{ id, name, done }] }]        // steps, in display order (one level only)
}
```

The `version` number matters. Each milestone changes the data's shape, so `storage.js` has a `migrate()` function that upgrades older saved data step by step (v1 → v2 → v3 → v4 → v5). Upgrading the app never loses your lists.

---

## Milestone 1 — Basic single-list to-do planner

**Goal:** One working to-do list that remembers its contents.

**Features**
- [x] Quick-add: type an item name and press Enter
- [x] Check an item off, and uncheck it
- [x] Completed items move to a collapsible "Completed" section
- [x] Click an item to open an edit panel: change name, add notes, delete
- [x] Auto-save to `localStorage` and reload on startup

**Files created:** `index.html`, `styles.css`, `js/storage.js`, `js/state.js`, `js/ui.js`, `js/app.js`

**Data (v1)**
```js
{ version: 1, items: [{ id, name, notes, done, doneAt, createdAt }] }
```

**Concepts you'll learn:** DOM manipulation, event listeners, event delegation, `localStorage` + `JSON.stringify/parse`, separating *data* from *display*.

**Done when**
- [x] Items can be added, checked, unchecked, edited, and deleted
- [x] Refreshing the page keeps everything
- [x] No errors in the browser DevTools console

---

## Milestone 2 — Multiple lists + due dates

**Goal:** Organize items into many lists and track when they're due.

**Features**
- [x] Sidebar showing all lists; click one to view it
- [x] Create, rename, and delete lists (delete asks "Are you sure?")
- [x] Edit panel gains an optional **due date** and **due time**
- [x] Overdue dates are shown in red, and items due today are highlighted
- [x] Within a list, undone items are sorted by soonest due date (no date last)
- [x] Phone layout: the sidebar collapses behind a ☰ button

**Files changed:** all existing files (mostly `state.js`, `ui.js`, `styles.css`)

**Data (v2)**: adds a `lists` array, and `listId`, `dueDate`, `dueTime` on items.
**Migration v1 → v2:** existing items are moved into a new list called "My List".

**Concepts you'll learn:** relating data with IDs (`listId`), working with dates in JS, sorting with comparison functions, CSS media queries, data migration.

**Done when**
- [x] Several lists work independently
- [x] Due dates display, flag overdue items, and sort correctly
- [x] Data saved by Milestone 1 loads correctly into "My List"

---

## Milestone 3 — Priority + list customization

**Goal:** Say how important each item is, and make lists easy to tell apart.

**🎨 Design phase (before any Milestone 3 code)**
- [x] Short design interview: mood/style, colors, fonts, density, how priority should look
- [x] Build **3 distinct mockup designs** of the full app (sidebar, list view, edit panel, priority chips, list emoji/colors)
- [x] You pick one (or mix parts); the chosen design becomes the app's styling from here on

**Chosen design: "Journal + accent"** (picked after a second round of 2 sketches combining A and B)
- Light cream "paper journal" look: Fraunces headings, Source Serif 4 body, Caveat handwriting for list titles and "Edit task"; lined task rows
- The **open list's color themes the page**: buttons, focus rings, the task being edited, "Today" badges, checkboxes, the priority slider, the list title, and a faint tint on the edit panel
- Sidebar: the selected list is lightly tinted in its color; other lists show a small color **bar** at the side
- Priority chips use earthy tones from cool/olive (low) to solid terracotta (9–10)
- List colors are dark enough for white button text (contrast-checked)
- Dark mode is planned for after Milestone 4; colors are CSS variables so it can be added later

**Features**
- [x] Edit panel gains **priority 0–10**, shown on each item as a colored chip (cooler = low, hotter = high)
- [x] Within a list, sort by priority (high to low), then by due date
- [x] Lists get an **emoji** and **color**, chosen when creating or renaming. They show in the sidebar and list header.
- [x] Search box filters the current list by name or notes

**Files changed:** `state.js`, `ui.js`, `styles.css`, `storage.js`, `index.html`

**Data (v3)**: adds `priority` on items, and `emoji`, `color` on lists.
**Migration v2 → v3:** priority defaults to 0 (none), and lists get a default emoji (📋) and color.

**Concepts you'll learn:** multi-key sorting, form inputs (range/number/color), CSS custom properties, filtering arrays.

**Done when**
- [x] Items sort by priority, then due date
- [x] List emoji/color persist after a refresh
- [x] Search narrows the list as you type
- [x] Milestone 2 data migrates correctly

---

## Milestone 4 — Combined ranking + "To-do next" view

**Goal:** One screen that tells you what to work on next, across all lists.

**🎨 Design phase (before any Milestone 4 code)**
- [x] Short design interview focused on the new pieces: the To-do next view, score badges, overdue/urgent emphasis, export/import controls
- [x] Build **3 distinct mockups** of those pieces, consistent with the style chosen in Milestone 3
- [x] You pick one before coding begins

**Chosen design: "F · Ink"** (plus G's target icon and H's "Backup" heading)
- To-do next uses a neutral **ink** accent (lists keep their own colors), with a target icon in the sidebar
- Tasks are **grouped by urgency**, matching the score table: Overdue · Next 24 hours · Next 3 days · This week · Later / no date
- Rows keep showing **priority + due date** (no score on rows), plus the task's list emoji, name, and color bar
- **Overdue** rows get a faint red tint and a ⚠ mark (medium emphasis)
- The **score appears only in the edit panel**, with a **?** button that toggles an explanation; it updates live while editing
- **Backup** heading with Export / Import buttons in the sidebar footer
- Header subtitle: "N tasks from N lists"

**Features**
- [x] `js/score.js` with pure functions: `dateBonus(item, now)`, `score(item, now)`, `compareByScore(a, b, now)`, `urgencyGroup(item, now)`
- [x] The edit panel shows the **urgency score** with a "?" explanation; list views sort by score
- [x] **To-do next** at the top of the sidebar, opened by default: all undone items with score > 0 from every list, grouped by urgency and sorted by score, each tagged with its list's emoji and color
- [x] Search works across all lists in To-do next
- [x] **Export** downloads `planner-backup-YYYY-MM-DD.json`
- [x] **Import** reads a backup file, checks it's valid, asks for confirmation, then replaces the data
- [x] Final polish: empty-state messages, keyboard focus styles, small visual touches

**Files created/changed:** new `js/score.js`, plus `ui.js`, `app.js`, `storage.js`, `index.html`, `styles.css`

**Data:** no shape change. The score is *calculated* each time, never stored, so it's always up to date.

**Concepts you'll learn:** pure functions (and why they're easy to test), weighted scoring, combining data from multiple sources, file download/upload with `Blob` and `FileReader`, validating untrusted input.

**Done when**
- [x] Ordering matches the score table (test by calling `score(...)` in the DevTools console)
- [x] Items with score 0 do not appear in To-do next but do appear in their list
- [x] Export → delete a list → import restores everything
- [x] Importing a non-backup file shows an error and changes nothing
- [x] Works at phone width (DevTools device mode)

---

## After Milestone 4: improvements

Each improvement gets the same design phase as Milestones 3–4 (short interview + 3 mockups) and its own branch and pull request.

### 1. List groups + drag to reorder (branch `group-lists`)

**Chosen design: "A · Mixed order"**
- Groups and loose lists sit in **any order** in the sidebar. Groups have a **plain small-caps heading** with a chevron and "N lists".
- A **⋮⋮ grip** appears on hover (always shown on phones); drag it to move a list or a whole group. A line in the page accent shows where it will land; dropping on a group's heading puts the list **into** that group (dashed outline).
- **+ Group** next to the LISTS heading makes a group and opens its name box. The group's **⋯** menu has Rename and Delete; deleting a group never deletes its lists.
- The **Style** panel gains a **Group** menu, so lists can be grouped without dragging.
- Groups start **collapsed** after every refresh (not saved); the **open list stays visible** even inside a collapsed group.
- Keyboard: focus a grip and press ↑ / ↓ to move one step.

**Data (v4)**: adds `groups` and `order` (see the data shape above). Every list is in exactly one place: either `order` (loose) or one group's `listIds`.
**Migration v3 → v4:** no groups; every list becomes loose, in its existing order.

**Concepts you'll learn:** Pointer Events + pointer capture, hit-testing (which row is under the pointer?), trees in data, keeping one source of truth, event delegation for dynamic elements, keeping keyboard focus across re-renders.

- [x] Design interview + 3 mockups; "A" chosen
- [x] Data v4 + migration + repair of damaged data
- [x] Drag lists and groups (mouse and touch), keyboard nudge, Style → Group menu
- [x] Tested in a real browser: migration, drag into/out of groups, group drag, touch drag at phone width

### 2. Dark mode (branch `dark-mode`)

**Chosen design: A's "Night journal" mood + C's header menu**
- Warm dark-brown "leather notebook" page with cream text, the same fonts and layout as light mode.
- A **moon / sun / half-circle button** in the header (top-right) opens an **Appearance** menu: *Match device* (default), *Light*, *Dark*. It uses the same pop-up style as the group ⋯ menu. The choice is remembered on this device.
- *Match device* follows the device's setting live, even if it changes while the app is open.
- The open list's color themes the page exactly as in light mode, using a **lighter partner** of each list color (stored next to it in `LIST_COLORS`). To-do next's ink accent turns cream.
- Priority chips become soft tints on dark; the top chip stays solid terracotta.

**How it works:** `theme.js` runs in `<head>`, before the page is drawn, and sets `<html data-theme="light|dark">`. Every color in `styles.css` is a CSS variable, and one `[data-theme="dark"]` block swaps their values. List colors are painted by JavaScript, so `shownColor()` in `ui.js` picks the right version.

**Data:** no change. The setting is a device preference (`localStorage` key `planner-theme`), not planner data, so it isn't in backups.

**Concepts you'll learn:** CSS custom properties as a theme switch, `prefers-color-scheme` and `matchMedia`, `color-scheme`, avoiding a flash of the wrong theme, contrast ratios (including see-through colors blended over the page), regression testing.

- [x] Design interview + 3 mockups; Night journal + C's menu chosen
- [x] Every hard-coded color turned into a variable; dark values contrast-checked (all text ≥ 4.5:1)
- [x] Regression test: every element's colors in light mode are identical to before
- [x] Tested: device switching, saved choice after reload, menu keyboard/Escape, phone width

### 3. Detailed add + year fix (branch `detailed-add`)

**Chosen design: "A · Stacked card + slider"**
- Typing a task name reveals a **details card** under it (the same way "+ New list" reveals its picker). Name + Enter alone still adds a plain task.
- The card matches the edit panel: **Priority** slider + chip, **Due** date + optional time, **Notes**. A **"Task name \*"** label (red asterisk) and the hint "Only the name is required. Press Enter to add." make clear nothing else is needed.
- **To-do next** now has the add box too, with a **List** menu (starts on the last list you opened). A short message says where the task went, since a task with no priority or date doesn't appear in To-do next.
- Clearing the name hides the card but keeps its values; adding a task, switching views or pressing Escape resets it.

**Year fix:** date inputs had no `max`, so Chrome accepted years up to 275760 (e.g. `202026-12-01`). Worse, `migrate()` only accepts 4-digit years, so such a date was **silently erased on the next reload**. Now every date input has `max="9999-12-31"`, and new tasks go through the same `cleanDate()` check that loading uses.

**Data:** no shape change. `addItem(name, details)` takes an optional `details` object.

**Concepts you'll learn:** progressive disclosure (show options only when they're useful), default parameters, reproducing a bug before trusting the fix, `role="status"` announcements, reusing CSS helper classes.

- [x] Design interview + 3 mockups; "A" chosen
- [x] Year capped at 4 digits (bug reproduced without `max`, fixed with it)
- [x] Detailed add in lists and To-do next, light and dark mode
- [x] Regression test: light-mode colors of every existing element unchanged

### 4. Sub-tasks / steps (branch `sub-tasks`)

**Chosen design: "B · Progress bar", mixed with A**
- A task with steps shows a **▸ / ▾ toggle right beside its checkbox** (from A) and a **slim progress bar** under its name: "2 of 4 steps" (from B). Every task has the toggle (fainter until it has steps), so a first step can be added inline; the bar only appears once there are steps.
- Expanding opens a **tinted tray** under the task: a checkbox per step, then a "New step" box with an **Add** button. Ticking or adding here saves immediately.
- The **edit panel** has a **Steps** section: a **2/4** counter, the progress bar, and rows of ⋮⋮ grip, checkbox, name and ×. **Drag the grip** to reorder (or focus it and press ↑ / ↓). A dashed **+ Add step** button (from A) adds a row; Enter in a step's name adds the next one. Panel changes are a draft, kept by **Save** and thrown away by **Cancel**, like the other fields.
- Finishing every step does **not** finish the task: the bar just fills up. One level only (steps don't have steps).
- Search also matches step names. Which tasks are expanded isn't saved; everything starts collapsed.

**Data:** version 5. Each item gains `subtasks: [{ id, name, done }]`. `migrate()` gives old tasks an empty list, and `cleanSubtasks()` repairs anything odd on load, import and Save (blank names dropped, missing or repeated ids replaced).

**Concepts you'll learn:** a draft copy vs. saved data (and keeping the two in sync), generalizing existing code (`drag.js` now drags any flat list via a lookup table), options objects instead of long argument lists, why `cloneNode` doesn't copy typed text, flexbox main-axis gotchas.

- [x] Design interview + 3 mockups; "B" chosen with A's toggle position and add button, and drag to reorder
- [x] Automated browser test: v4 → v5 migration, panel add/Enter/Save/Cancel, drag + keyboard reorder, inline tick/add, panel stays in sync with inline changes, search by step
- [x] Checked in light and dark mode and at phone width

## Deferred ideas

- Tags (e.g. `#school`) that work across lists
- Recurring tasks ("every Monday")
- Browser notifications for upcoming due dates
