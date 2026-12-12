// ---------------------------------------------------------------
// Kanso - Week 4
// The `tasks` array is the single source of truth.
// We never edit cards directly: change the array, save it, then call render().
// Week 3: tasks are saved in localStorage, sample tasks can be imported
// from JSONPlaceholder, and the board can be searched and filtered.
// Week 4: cards can be dragged between columns with the mouse. The move
// buttons stay so keyboard and phone users can still move tasks.
// ---------------------------------------------------------------

// The order of the columns. Moving a task = changing its index here.
const STATUSES = ["todo", "doing", "done"];

// Names shown to people (used in button labels and messages)
const STATUS_NAMES = { todo: "To do", doing: "In progress", done: "Done" };

const STORAGE_KEY = "kanso-tasks";
const SAMPLE_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";

// ---------- Saving and loading (localStorage) ----------

// localStorage can only hold strings, so the array is turned into JSON first
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    // e.g. storage is full or blocked in a private window
    console.warn("Could not save tasks:", error);
  }
}

// Read the saved tasks. If nothing is saved (first visit) or the saved
// text is broken, start with an empty board instead of crashing.
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Could not load saved tasks:", error);
    return [];
  }
}

let tasks = loadTasks();

// Elements we use a lot
const board = document.querySelector(".board");
const form = document.getElementById("add-task-form");
const titleInput = document.getElementById("task-title");
const priorityInput = document.getElementById("task-priority");
const dateInput = document.getElementById("task-date");
const formError = document.getElementById("form-error");
const searchInput = document.getElementById("search");
const priorityFilter = document.getElementById("priority-filter");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const statusMessage = document.getElementById("status-message");

// Which task (if any) is being edited right now
let editingId = null;

// After a move with the keyboard, which button should get focus back
// (render() rebuilds the cards, so the old button no longer exists)
let focusAfterRender = null;

// ---------- Helpers ----------

// Stop user text from being read as HTML.
// Quotes are escaped too, because titles also go inside attributes.
function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// "2026-11-27" -> "Due Fri 27 Nov" (or "Due today" / "Due tomorrow")
function formatDue(task) {
  if (!task.due) return { text: "No due date", soon: false };

  const due = new Date(task.due + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = Math.round((due - today) / 86400000);

  const pretty = due.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

  if (task.status === "done") return { text: "Due " + pretty, soon: false, overdue: false };
  if (daysLeft < 0) return { text: "Overdue " + pretty, soon: true, overdue: true };
  if (daysLeft === 0) return { text: "Due today", soon: true, overdue: false };
  if (daysLeft === 1) return { text: "Due tomorrow", soon: true, overdue: false };
  return { text: "Due " + pretty, soon: false, overdue: false };
}

// ---------- Rendering ----------

function createCardHTML(task) {
  const index = STATUSES.indexOf(task.status);
  const due = formatDue(task);
  const editing = task.id === editingId;
  const safeTitle = escapeHTML(task.title);

  let classes = "task-card";
  if (task.status === "done") classes += " finished";
  if (due.overdue) classes += " overdue"; // stretch goal: warning colour

  const prev = STATUSES[index - 1];
  const next = STATUSES[index + 1];

  const title = editing
    ? `<input class="edit-input" type="text" value="${safeTitle}" maxlength="120" aria-label="Edit task title">`
    : `<h3 class="task-title" title="Double-click to edit">${safeTitle}</h3>`;

  // The card is not draggable while its title is being edited,
  // otherwise selecting text in the input would start a drag
  return `
    <article class="${classes}" data-id="${task.id}" draggable="${editing ? "false" : "true"}">
      <div class="card-top">
        <span class="priority priority-${task.priority}">${capitalize(task.priority)}</span>
        ${task.tag ? `<span class="tag">${escapeHTML(task.tag)}</span>` : ""}
      </div>
      ${title}
      <div class="card-bottom">
        <span class="due-date${due.soon ? " soon" : ""}">${due.text}</span>
        <div class="card-actions">
          <button type="button" class="icon-btn" data-action="left" data-id="${task.id}"
            aria-label="${prev ? `Move &quot;${safeTitle}&quot; to ${STATUS_NAMES[prev]}` : "Already in the first column"}"
            title="${prev ? "Move to " + STATUS_NAMES[prev] : "Move left"}" ${prev ? "" : "disabled"}>&larr;</button>
          <button type="button" class="icon-btn" data-action="right" data-id="${task.id}"
            aria-label="${next ? `Move &quot;${safeTitle}&quot; to ${STATUS_NAMES[next]}` : "Already in the last column"}"
            title="${next ? "Move to " + STATUS_NAMES[next] : "Move right"}" ${next ? "" : "disabled"}>&rarr;</button>
          <button type="button" class="icon-btn delete" data-action="delete" data-id="${task.id}"
            aria-label="Delete &quot;${safeTitle}&quot;" title="Delete">&times;</button>
        </div>
      </div>
    </article>`;
}

// Search and the priority filter only decide what is SHOWN.
// They never change the tasks array or what is saved.
function isVisible(task) {
  const searchText = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;

  const matchesSearch = task.title.toLowerCase().includes(searchText);
  const matchesPriority = priority === "all" || task.priority === priority;
  return matchesSearch && matchesPriority;
}

function isFiltering() {
  return searchInput.value.trim() !== "" || priorityFilter.value !== "all";
}

function render() {
  const counts = {};
  const filtering = isFiltering();

  STATUSES.forEach((status) => {
    const column = board.querySelector(`.column[data-status="${status}"]`);
    const list = column.querySelector(".task-list");
    const columnTasks = tasks.filter((task) => task.status === status);
    const visibleTasks = columnTasks.filter(isVisible);

    // 1. Clear the column, 2. add a card for every matching task
    list.innerHTML = visibleTasks.map(createCardHTML).join("");

    // 3. Update the count so it always matches the data
    column.querySelector(".task-count").textContent = filtering
      ? `(${visibleTasks.length} of ${columnTasks.length})`
      : `(${columnTasks.length})`;
    counts[status] = columnTasks.length;

    // Tell the user why a column looks empty
    column.querySelector(".drop-area").textContent =
      filtering && columnTasks.length > 0 && visibleTasks.length === 0 ? "No matching tasks" : "Drop tasks here";
  });

  renderSummary(counts);
  clearBtn.disabled = tasks.length === 0;

  // If a title is being edited, put the cursor in the box
  const editInput = board.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    editInput.select();
  }

  restoreFocus();
}

// After a keyboard move the card is drawn again in its new column.
// Put focus back on the same card so keyboard users don't lose their place.
function restoreFocus() {
  if (!focusAfterRender) return;
  const { id, action } = focusAfterRender;
  focusAfterRender = null;

  const card = board.querySelector(`.task-card[data-id="${id}"]`);
  if (!card) return;

  // Prefer the same arrow; if it is now disabled (end of the board), use the other one
  const same = card.querySelector(`[data-action="${action}"]`);
  const other = card.querySelector(`[data-action="${action === "left" ? "right" : "left"}"]`);
  (same && !same.disabled ? same : other).focus();
}

function renderSummary(counts) {
  document.getElementById("done-summary").textContent = `${counts.done} of ${tasks.length}`;

  // Stretch goal: percentage of tasks in Done
  const percent = tasks.length === 0 ? 0 : Math.round((counts.done / tasks.length) * 100);
  const progress = document.getElementById("done-progress");
  progress.setAttribute("aria-valuenow", percent);
  progress.querySelector(".progress-fill").style.width = percent + "%";
  document.getElementById("done-percent").textContent = percent + "%";
  document.getElementById("sum-todo").textContent = counts.todo;
  document.getElementById("sum-doing").textContent = counts.doing;
  document.getElementById("sum-done").textContent = counts.done;

  document.querySelector(".bar-todo").style.flex = counts.todo;
  document.querySelector(".bar-progress").style.flex = counts.doing;
  document.querySelector(".bar-done").style.flex = counts.done;
}

// ---------- Adding a task ----------

form.addEventListener("submit", (event) => {
  event.preventDefault(); // no page reload

  const title = titleInput.value.trim();
  if (title === "") {
    formError.textContent = "Please enter a task title.";
    titleInput.classList.add("invalid");
    titleInput.focus();
    return;
  }

  tasks.push({
    id: Date.now(),
    title: title,
    priority: priorityInput.value,
    status: "todo",
    due: dateInput.value,
  });

  saveTasks();
  form.reset();
  showStatus("", "");
  render();
  titleInput.focus();
});

// Clear the error as soon as the user starts typing
titleInput.addEventListener("input", () => {
  formError.textContent = "";
  titleInput.classList.remove("invalid");
});

// ---------- Moving and deleting (event delegation) ----------

// One listener on the whole board handles every card button,
// even the ones that are created later by render().
board.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const action = button.dataset.action;

  if (action === "left" || action === "right") {
    const index = STATUSES.indexOf(task.status);
    const newIndex = action === "left" ? index - 1 : index + 1;
    if (newIndex >= 0 && newIndex < STATUSES.length) {
      focusAfterRender = { id, action };
      moveTask(task, STATUSES[newIndex]);
    }
  }

  if (action === "delete") {
    if (confirm(`Delete "${task.title}"?`)) {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks();
      render();
    }
  }
});

// Both the arrow buttons and drag-and-drop use this, so they behave the same
function moveTask(task, newStatus) {
  if (!STATUSES.includes(newStatus) || task.status === newStatus) return;

  task.status = newStatus;
  saveTasks();
  render();
  // role="status" reads this out for screen reader users
  showStatus(`Moved "${task.title}" to ${STATUS_NAMES[newStatus]}.`, "");
}

// ---------- Week 4: drag and drop ----------

// 1. Start dragging a card: remember its id in dataTransfer
board.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) return;

  event.dataTransfer.setData("text/plain", card.dataset.id);
  event.dataTransfer.effectAllowed = "move";
  card.classList.add("dragging");
});

// Whatever happens (dropped or cancelled with Escape), clean up
board.addEventListener("dragend", (event) => {
  const card = event.target.closest(".task-card");
  if (card) card.classList.remove("dragging");
  clearHighlights();
});

function clearHighlights() {
  board.querySelectorAll(".column.drag-over").forEach((column) => column.classList.remove("drag-over"));
}

// 2. Dragging over a column: preventDefault() allows dropping there
board.addEventListener("dragover", (event) => {
  const column = event.target.closest(".column");
  if (!column) return;

  event.preventDefault();
  event.dataTransfer.dropEffect = "move";

  if (!column.classList.contains("drag-over")) {
    clearHighlights();
    column.classList.add("drag-over");
  }
});

// dragleave also fires when moving onto a card inside the same column,
// so only remove the highlight when the pointer really left the column
board.addEventListener("dragleave", (event) => {
  const column = event.target.closest(".column");
  if (column && !column.contains(event.relatedTarget)) {
    column.classList.remove("drag-over");
  }
});

// 3. Drop: read the id, change the task's status, save and render
board.addEventListener("drop", (event) => {
  const column = event.target.closest(".column");
  if (!column) return;

  event.preventDefault();
  clearHighlights();

  const id = Number(event.dataTransfer.getData("text/plain"));
  const task = tasks.find((t) => t.id === id);
  if (task) moveTask(task, column.dataset.status);
});

// ---------- Stretch goal: double-click a title to edit it ----------

board.addEventListener("dblclick", (event) => {
  const titleEl = event.target.closest(".task-title");
  if (!titleEl) return;

  editingId = Number(titleEl.closest(".task-card").dataset.id);
  render();
});

function finishEditing(save) {
  if (editingId === null) return;

  const input = board.querySelector(".edit-input");
  const task = tasks.find((t) => t.id === editingId);
  const newTitle = input ? input.value.trim() : "";

  // An empty title is not allowed, so we just keep the old one
  if (save && task && newTitle !== "" && newTitle !== task.title) {
    task.title = newTitle;
    saveTasks();
  }

  editingId = null;
  render();
}

board.addEventListener("keydown", (event) => {
  if (!event.target.classList.contains("edit-input")) return;
  if (event.key === "Enter") finishEditing(true);
  if (event.key === "Escape") finishEditing(false);
});

// Clicking somewhere else also saves
board.addEventListener("focusout", (event) => {
  if (event.target.classList.contains("edit-input")) finishEditing(true);
});

// ---------- Importing sample tasks from an API ----------

// Turn one JSONPlaceholder todo into the same shape as our own tasks
function toTask(todo, index) {
  return {
    id: Date.now() + index, // + index so the 5 ids are all different
    title: todo.title,
    priority: "medium", // the API has no priority, so use a sensible default
    status: todo.completed ? "done" : "todo",
    tag: "Imported",
    due: "",
  };
}

function showStatus(text, type) {
  statusMessage.textContent = text;
  statusMessage.className = "status-message " + (type || "");
}

async function importSampleTasks() {
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showStatus("Importing sample tasks...", "");

  try {
    const response = await fetch(SAMPLE_URL);

    // fetch only fails on network errors, so check the HTTP status too
    if (!response.ok) {
      throw new Error("Server answered with status " + response.status);
    }

    const todos = await response.json();
    const newTasks = todos.map(toTask);

    tasks = tasks.concat(newTasks);
    saveTasks();
    render();
    showStatus(`Imported ${newTasks.length} sample tasks.`, "success");
  } catch (error) {
    console.error("Import failed:", error);
    showStatus("Could not import sample tasks. Check your internet connection and try again.", "error");
  } finally {
    // Always give the button back, whether it worked or not
    importBtn.disabled = false;
    importBtn.textContent = "Import sample tasks";
  }
}

importBtn.addEventListener("click", importSampleTasks);

// ---------- Search and priority filter ----------

// "input" fires on every key press, so the board updates while typing
searchInput.addEventListener("input", render);
priorityFilter.addEventListener("change", render);

// ---------- Stretch goal: clear the whole board ----------

clearBtn.addEventListener("click", () => {
  if (tasks.length === 0) return;
  if (!confirm(`Delete all ${tasks.length} tasks? This cannot be undone.`)) return;

  tasks = [];
  saveTasks();
  render();
  showStatus("Board cleared.", "");
});

// Draw the board for the first time
render();

// A friendly hint for first-time visitors with an empty board
if (tasks.length === 0) {
  showStatus("Your board is empty. Add a task above or import some sample tasks.", "");
}
