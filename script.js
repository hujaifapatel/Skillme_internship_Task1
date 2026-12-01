// ---------------------------------------------------------------
// Kanso - Week 3
// The `tasks` array is the single source of truth.
// We never edit cards directly: change the array, then call render().
// Week 3: every change is saved to localStorage with saveTasks().
// ---------------------------------------------------------------

// The order of the columns. Moving a task = changing its index here.
const STATUSES = ["todo", "doing", "done"];

// Key used in localStorage
const STORAGE_KEY = "kanso-tasks";

// Sample tasks come from this public API
const API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";

// Load saved tasks (or an empty board the first time)
let tasks = loadTasks();

// ---------- Saving and loading ----------

// localStorage only stores strings, so turn the array into JSON first
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    // e.g. private mode or storage full - the board still works, it just won't be saved
    console.warn("Could not save tasks:", error);
  }
}

// Read the saved JSON and turn it back into an array.
// If nothing is saved (or the data is broken) we start with an empty array.
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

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

// ---------- Helpers ----------

// Stop user text from being read as HTML
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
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

  if (task.status === "done") return { text: "Due " + pretty, soon: false };
  if (daysLeft < 0) return { text: "Overdue " + pretty, soon: true };
  if (daysLeft === 0) return { text: "Due today", soon: true };
  if (daysLeft === 1) return { text: "Due tomorrow", soon: true };
  return { text: "Due " + pretty, soon: false };
}

// ---------- Rendering ----------

function createCardHTML(task) {
  const index = STATUSES.indexOf(task.status);
  const due = formatDue(task);
  const finished = task.status === "done" ? " finished" : "";

  const title =
    task.id === editingId
      ? `<input class="edit-input" type="text" value="${escapeHTML(task.title)}" maxlength="120" aria-label="Edit task title">`
      : `<h3 class="task-title" title="Double-click to edit">${escapeHTML(task.title)}</h3>`;

  return `
    <div class="task-card${finished}" data-id="${task.id}">
      <div class="card-top">
        <span class="priority priority-${task.priority}">${capitalize(task.priority)}</span>
        ${task.tag ? `<span class="tag">${escapeHTML(task.tag)}</span>` : ""}
      </div>
      ${title}
      <div class="card-bottom">
        <span class="due-date${due.soon ? " soon" : ""}">${due.text}</span>
        <div class="card-actions">
          <button type="button" class="icon-btn" data-action="left" data-id="${task.id}"
            aria-label="Move left" title="Move left" ${index === 0 ? "disabled" : ""}>&larr;</button>
          <button type="button" class="icon-btn" data-action="right" data-id="${task.id}"
            aria-label="Move right" title="Move right" ${index === STATUSES.length - 1 ? "disabled" : ""}>&rarr;</button>
          <button type="button" class="icon-btn delete" data-action="delete" data-id="${task.id}"
            aria-label="Delete task" title="Delete">&times;</button>
        </div>
      </div>
    </div>`;
}

// Search and the priority filter only decide what is SHOWN.
// They never change the `tasks` array, so nothing is lost or saved differently.
function matchesFilters(task) {
  const search = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;

  const titleMatches = task.title.toLowerCase().includes(search);
  const priorityMatches = priority === "all" || task.priority === priority;
  return titleMatches && priorityMatches;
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
    const visibleTasks = columnTasks.filter(matchesFilters);

    // 1. Clear the column, 2. add a card for every matching task
    list.innerHTML = visibleTasks.map(createCardHTML).join("");

    // 3. Update the count so it always matches the data
    //    While searching it shows "(shown / total)"
    column.querySelector(".task-count").textContent = filtering
      ? `(${visibleTasks.length}/${columnTasks.length})`
      : `(${columnTasks.length})`;
    counts[status] = columnTasks.length;
  });

  renderSummary(counts);
  renderEmptyMessage(filtering);

  // If a title is being edited, put the cursor in the box
  const editInput = board.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

function renderSummary(counts) {
  document.getElementById("done-summary").textContent = `${counts.done} of ${tasks.length}`;
  document.getElementById("sum-todo").textContent = counts.todo;
  document.getElementById("sum-doing").textContent = counts.doing;
  document.getElementById("sum-done").textContent = counts.done;

  document.querySelector(".bar-todo").style.flex = counts.todo;
  document.querySelector(".bar-progress").style.flex = counts.doing;
  document.querySelector(".bar-done").style.flex = counts.done;
}

// A friendly hint when the board is empty, or when the search finds nothing
function renderEmptyMessage(filtering) {
  if (tasks.length === 0) {
    showStatus("Your board is empty. Add a task or click \"Import sample tasks\" to get started.", "info");
  } else if (filtering && !tasks.some(matchesFilters)) {
    showStatus("No tasks match your search.", "info");
  } else if (statusMessage.dataset.type === "info") {
    showStatus("");
  }
}

// One place for "Importing...", errors and success messages
function showStatus(text, type = "") {
  statusMessage.textContent = text;
  statusMessage.dataset.type = text ? type : "";
}

// Change the array, save it, then redraw. Used after every change.
function update() {
  saveTasks();
  render();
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

  form.reset();
  update();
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
      task.status = STATUSES[newIndex];
      update();
    }
  }

  if (action === "delete") {
    if (confirm(`Delete "${task.title}"?`)) {
      tasks = tasks.filter((t) => t.id !== id);
      update();
    }
  }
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
  if (save && task && newTitle !== "") {
    task.title = newTitle;
  }

  editingId = null;
  update();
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

// ---------- Week 3: import sample tasks from an API ----------

// Turn one API todo into the same shape as our own tasks
function convertTodo(todo, index) {
  return {
    id: Date.now() + index, // unique, and a number like our other ids
    title: todo.title,
    priority: "medium",
    status: todo.completed ? "done" : "todo",
    tag: "Imported",
    due: "",
  };
}

async function importSampleTasks() {
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showStatus("Importing sample tasks...", "loading");

  try {
    const response = await fetch(API_URL);

    // fetch only fails on network errors, so check the HTTP status too
    if (!response.ok) {
      throw new Error(`Server answered with status ${response.status}`);
    }

    const todos = await response.json();
    if (!Array.isArray(todos)) {
      throw new Error("Unexpected data from the server");
    }

    tasks = tasks.concat(todos.map(convertTodo));
    update();
    showStatus(`Imported ${todos.length} sample tasks.`, "success");
  } catch (error) {
    console.error("Import failed:", error);
    showStatus("Sorry, we couldn't import the sample tasks. Check your internet connection and try again.", "error");
  } finally {
    // Runs after success AND after an error
    importBtn.disabled = false;
    importBtn.textContent = "Import sample tasks";
  }
}

importBtn.addEventListener("click", importSampleTasks);

// ---------- Week 3: live search ----------

// "input" fires on every key press, so the cards filter as you type
searchInput.addEventListener("input", render);

// ---------- Stretch goal: priority filter and clear board ----------

priorityFilter.addEventListener("change", render);

clearBtn.addEventListener("click", () => {
  if (tasks.length === 0) return;
  if (confirm(`Delete all ${tasks.length} tasks? This cannot be undone.`)) {
    tasks = [];
    editingId = null;
    update();
  }
});

// Draw the board for the first time
render();
