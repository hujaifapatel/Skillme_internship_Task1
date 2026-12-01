# Kanso - Kanban Board

My Kanban board for the SkillMe internship. Week 1 was the layout in HTML and CSS. In Week 2 I added JavaScript so you can add tasks, move them between columns, delete them and edit their titles. In Week 3 the board remembers your tasks after a refresh, can import sample tasks from an API, and has search.

**Live demo:** https://hujaifapatel.github.io/Skillme_internship_Task1/

Made by Hujaifa Patel.

## Week 1 - Layout

### What I had to do

1. Create `index.html`, `style.css` and `script.js`, then `git init` and commit
2. Add a header with the app name and an "Add task" form (text input, priority select and a button)
3. Make three columns: To Do, In Progress and Done, each with a heading and a task count like (3)
4. Add 5-6 sample task cards with a title, priority and due date
5. Put the columns side by side using CSS Grid or Flexbox
6. Give the priority labels different colours using CSS variables
7. Check the layout in the browser and commit

Stretch goal: stack the columns on screens smaller than 700px.

### What I did

- The board uses `grid-template-columns: repeat(3, 1fr)` so the three columns sit side by side
- There are 7 task cards and all of them use the same `.task-card` class
- Priority colours come from `--priority-high`, `--priority-medium` and `--priority-low`. High is a filled label, Medium is a light background and Low is just an outline, so they look different even without colour
- Each column has a `min-height` and a "Drop tasks here" box, so it still looks like a drop area when it's empty
- No inline styles
- Below 700px the columns stack into one and the form fits the phone screen
- Extra: a dark mode button that works without JavaScript (a hidden checkbox and the CSS `:has()` selector)
- Extra: a small sprint summary showing 2 of 7 tasks done

## Week 2 - Making it work with JavaScript

### What I had to do

1. Remove the hard-coded cards and keep the tasks in a `tasks` array in `script.js`
2. Write a `render()` function that clears each column and draws a card for every task with that status
3. Update the column counts inside `render()`
4. Handle the add-task form: no page reload, ignore empty titles, add the task to To Do
5. Add buttons on each card to move it left or right, and a delete button that asks `confirm()` first
6. Use one click listener on the board with `event.target` and `data-id` (event delegation)
7. Test everything and commit

Stretch goal: edit a task title by double-clicking it.

### What I did

- The `tasks` array (objects like `{ id, title, priority, status }`) is the only source of truth. Buttons never touch the cards directly - they change the array and call `render()`
- The column order lives in `const STATUSES = ["todo", "doing", "done"]`, so moving a task is just changing its index by 1
- New tasks get `Date.now()` as their id and always start in To Do
- Empty or spaces-only titles are rejected with a small error message under the form
- The left arrow is disabled in To Do and the right arrow is disabled in Done
- Delete asks for confirmation with `confirm()`
- One `click` listener on `.board` handles every card button using `event.target.closest()` and `button.dataset.id`
- Column counts and the sprint summary (done count, bar and totals) are all calculated in `render()` so they always match the board
- Titles are escaped before they go into the HTML, so typing `<b>` shows as text
- Stretch goal: double-click a title to edit it. Enter or clicking away saves, Escape cancels
- Due dates show "Due today", "Due tomorrow" or "Overdue" when it makes sense

## Week 3 - Saving, importing and search

### What I had to do

1. Write `saveTasks()` to store the `tasks` array in `localStorage` and call it after every change
2. On page load, read the saved tasks with `JSON.parse`, or start with an empty array
3. Add an "Import sample tasks" button that fetches `https://jsonplaceholder.typicode.com/todos?_limit=5`
4. Turn each API item into my task shape (`completed: true` goes to Done, the rest to To Do)
5. Show "Importing..." while loading and a friendly error if it fails, using `try`/`catch`
6. Add a search box that filters cards by title while typing, without changing the saved data
7. Test by refreshing, importing and turning off Wi-Fi

Stretch goal: a "Clear board" button and a dropdown to show only one priority.

### What I did

- `saveTasks()` runs `JSON.stringify(tasks)` and saves it under the key `kanso-tasks`. It is called after adding, moving, deleting, editing, importing and clearing
- `loadTasks()` uses `JSON.parse` inside `try`/`catch`. If nothing is saved, or the saved text is broken, the board just starts empty instead of crashing
- The import uses `fetch` with `async`/`await`. The button changes to "Importing..." and is disabled so you can't click it twice
- `fetch` doesn't throw on a 404 or 500, so I also check `response.ok` and throw my own error
- If the import fails (no Wi-Fi or a server error) a red message says "Could not import sample tasks. Check your internet connection and try again." The `finally` block always resets the button
- Imported tasks get an "Imported" tag and Medium priority, because the API doesn't have priorities
- Search uses `.toLowerCase().includes()` so it isn't case-sensitive. It only changes what `render()` shows - the `tasks` array and `localStorage` stay the same
- While searching, the column counts show things like `(1 of 3)` and an empty column says "No matching tasks"
- Stretch goal: "Clear board" asks with `confirm()` first, and a "Show priority" dropdown shows only High, Medium or Low tasks. It works together with search
- First-time visitors with an empty board see a hint to add a task or import samples

You can see the saved data in DevTools under Application > Local Storage.

## How to run

Download or clone the repo and open `index.html` in your browser.

```
git clone https://github.com/hujaifapatel/Skillme_internship_task1.git
```
