# Kanso - Kanban Board

My Kanban board for the SkillMe internship. Week 1 was the layout in HTML and CSS. In Week 2 I added JavaScript so you can add tasks, move them between columns, delete them and edit their titles. In Week 3 the board remembers your tasks after a refresh, can import sample tasks from an API, and has search. In Week 4 you can drag cards between columns, the board works with only a keyboard and on phones, and it is deployed on GitHub Pages.

**Live demo:** https://hujaifapatel.github.io/Skillme_internship_Task1/

Made by Hujaifa Patel.

![Kanso board on desktop](screenshots/board.png)

## Features

- Three columns: To do, In progress and Done, with live task counts
- Add tasks with a title, priority (High, Medium, Low) and due date
- **Drag and drop** cards between columns with the mouse, with the target column highlighted
- Move tasks with the ← → buttons too, which work with the keyboard and on phones
- Delete a task (asks first) and double-click a title to edit it
- Tasks are saved in `localStorage`, so they are still there after a refresh
- Import 5 sample tasks from the JSONPlaceholder API
- Search by title and filter by priority
- Overdue cards get a warning colour, and a progress bar shows the % of tasks done
- Works on phones (columns stack at 700px and below), has clear keyboard focus styles and a dark mode

## How to run

No install or build step. It's plain HTML, CSS and JavaScript.

1. Clone the repo:
   ```
   git clone https://github.com/hujaifapatel/Skillme_internship_task1.git
   ```
2. Open `index.html` in your browser.

Or run a small local server from the project folder and go to http://localhost:5500:

```
python -m http.server 5500
```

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

## Week 4 - Drag and drop, responsive, accessible and deployed

### What I had to do

1. Add `draggable="true"` to each card and store the task id in `event.dataTransfer` on `dragstart`
2. Call `event.preventDefault()` in `dragover` on each column so dropping is allowed, and highlight the column
3. On `drop`, read the id, update that task's `status`, save and re-render
4. Keep the Week 2 move buttons for keyboard users and add clear `:focus` styles
5. Add a media query so the columns stack on phones and check the board at 375px
6. Write this README with a screenshot, the live link, the features and how to run it
7. Deploy to GitHub Pages or Netlify and test it on a phone

Stretch goal: a warning colour on overdue cards and a progress bar showing the % of tasks in Done.

### What I did

- Every card is rendered with `draggable="true"`. On `dragstart` the card's id goes into `event.dataTransfer.setData("text/plain", id)` and the card fades with a `.dragging` class
- The drag listeners (`dragstart`, `dragover`, `dragleave`, `drop`, `dragend`) are all on `.board`, the same event delegation idea as the Week 2 click listener, so they keep working after `render()` rebuilds the cards
- `dragover` calls `event.preventDefault()` (without it `drop` never fires) and adds a `.drag-over` class, which turns the column border and background green
- `dragleave` also fires when you move over a card inside the same column, so I only remove the highlight if `event.relatedTarget` is really outside the column. The highlight is also removed on `drop` and `dragend`, so it never gets stuck, even if you press Escape halfway through a drag
- On `drop` I read the id, find the task and call `moveTask()`. The arrow buttons use the same function, so both ways save to `localStorage`, re-render and show a "Moved ... to Done" message
- A card isn't draggable while you are editing its title, so selecting text in the input doesn't start a drag

**Keyboard and screen readers**

- The ← → buttons are still on every card. Their labels say where the task will go, like `Move "Write the release notes" to In progress`
- After you move a task with the keyboard, focus goes back to the same card in its new column, so you can press Enter again to keep moving it
- `:focus-visible` gives buttons, inputs and links a thick outline that only shows for keyboard users, not on mouse clicks
- The dark mode checkbox used to be `display: none`, which meant you couldn't reach it with Tab. It's now visually hidden instead, and its label shows the focus outline
- A "Skip to board" link appears when you press Tab on a fresh page
- The "Moved..." message is in a `role="status"` area, so screen readers announce it
- Animations are turned off for people who have "reduce motion" set on their device

**Phones**

- Below 700px the columns stack into one, and below 420px the form fields each take a full row
- Native drag and drop doesn't work on most phones, so on small screens the move buttons get bigger (40 × 40px) so they are easy to tap
- I checked it at 375px wide and nothing scrolls sideways

**Stretch goal**

- Cards that are past their due date (and not done) get a thick orange left border, a light orange background and a ⚠ before "Overdue"
- Above the old stacked bar there is now a progress bar with the % of tasks in Done. It uses `role="progressbar"` and `aria-valuenow` so screen readers can read it too

**Deploying**

The site is hosted for free on GitHub Pages from the `main` branch, so every push updates the live version: https://hujaifapatel.github.io/Skillme_internship_Task1/
