const storageKeys = {
  tasks: "lifeDashboard.tasks",
  links: "lifeDashboard.links",
  name: "lifeDashboard.name",
  theme: "lifeDashboard.theme"
};

const defaultLinks = [
  { id: createId(), name: "Google", url: "https://www.google.com" },
  { id: createId(), name: "Gmail", url: "https://mail.google.com" },
  { id: createId(), name: "Calendar", url: "https://calendar.google.com" }
];

const state = {
  tasks: loadFromStorage(storageKeys.tasks, []),
  links: loadFromStorage(storageKeys.links, defaultLinks),
  name: localStorage.getItem(storageKeys.name) || "",
  theme: localStorage.getItem(storageKeys.theme) || "light",
  timerSeconds: 25 * 60,
  timerId: null
};

const elements = {
  body: document.body,
  time: document.querySelector("#current-time"),
  date: document.querySelector("#current-date"),
  greeting: document.querySelector("#greeting-title"),
  themeToggle: document.querySelector("#theme-toggle"),
  nameForm: document.querySelector("#name-form"),
  nameInput: document.querySelector("#name-input"),
  timerDisplay: document.querySelector("#timer-display"),
  startTimer: document.querySelector("#start-timer"),
  stopTimer: document.querySelector("#stop-timer"),
  resetTimer: document.querySelector("#reset-timer"),
  taskForm: document.querySelector("#task-form"),
  taskInput: document.querySelector("#task-input"),
  taskList: document.querySelector("#task-list"),
  taskMessage: document.querySelector("#task-message"),
  linkForm: document.querySelector("#link-form"),
  linkNameInput: document.querySelector("#link-name-input"),
  linkUrlInput: document.querySelector("#link-url-input"),
  quickLinks: document.querySelector("#quick-links")
};

function loadFromStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch (error) {
    return fallback;
  }
}

function createId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function init() {
  if (!localStorage.getItem(storageKeys.links)) {
    saveToStorage(storageKeys.links, state.links);
  }

  applyTheme();
  elements.nameInput.value = state.name;
  updateClock();
  updateTimerDisplay();
  renderTasks();
  renderLinks();
  bindEvents();
  setInterval(updateClock, 1000);
}

function bindEvents() {
  elements.themeToggle.addEventListener("change", toggleTheme);
  elements.nameForm.addEventListener("submit", saveName);
  elements.startTimer.addEventListener("click", startTimer);
  elements.stopTimer.addEventListener("click", stopTimer);
  elements.resetTimer.addEventListener("click", resetTimer);
  elements.taskForm.addEventListener("submit", addTask);
  elements.taskList.addEventListener("click", handleTaskAction);
  elements.linkForm.addEventListener("submit", addLink);
  elements.quickLinks.addEventListener("click", removeLink);
}

function updateClock() {
  const now = new Date();
  const timeText = now.toLocaleTimeString("en-US", { hour12: false });
  const dateText = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  elements.time.textContent = timeText;
  elements.time.dateTime = now.toISOString();
  elements.date.textContent = dateText;
  elements.greeting.textContent = `${getGreeting(now.getHours())}${state.name ? `, ${state.name}` : ""}`;
}

function getGreeting(hour) {
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  if (hour < 21) return "Good Evening";
  return "Good Night";
}

function applyTheme() {
  elements.body.classList.toggle("dark", state.theme === "dark");
  elements.themeToggle.checked = state.theme === "dark";
}

function toggleTheme() {
  state.theme = elements.themeToggle.checked ? "dark" : "light";
  localStorage.setItem(storageKeys.theme, state.theme);
  applyTheme();
}

function saveName(event) {
  event.preventDefault();
  state.name = elements.nameInput.value.trim();
  localStorage.setItem(storageKeys.name, state.name);
  updateClock();
}

function startTimer() {
  if (state.timerId) return;

  state.timerId = setInterval(() => {
    if (state.timerSeconds <= 0) {
      stopTimer();
      return;
    }

    state.timerSeconds -= 1;
    updateTimerDisplay();
  }, 1000);

  elements.startTimer.disabled = true;
}

function stopTimer() {
  clearInterval(state.timerId);
  state.timerId = null;
  elements.startTimer.disabled = false;
}

function resetTimer() {
  stopTimer();
  state.timerSeconds = 25 * 60;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const minutes = Math.floor(state.timerSeconds / 60).toString().padStart(2, "0");
  const seconds = (state.timerSeconds % 60).toString().padStart(2, "0");
  elements.timerDisplay.textContent = `${minutes}:${seconds}`;
}

function addTask(event) {
  event.preventDefault();
  const title = elements.taskInput.value.trim();

  if (!title) return;

  const isDuplicate = state.tasks.some((task) => task.title.toLowerCase() === title.toLowerCase());
  if (isDuplicate) {
    showTaskMessage("This task already exists.");
    return;
  }

  state.tasks.push({
    id: createId(),
    title,
    done: false
  });

  elements.taskInput.value = "";
  saveTasks();
  showTaskMessage("Task added.", true);
}

function handleTaskAction(event) {
  const taskItem = event.target.closest("[data-task-id]");
  if (!taskItem) return;

  const taskId = taskItem.dataset.taskId;
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  if (event.target.matches("[data-action='toggle']")) {
    task.done = event.target.checked;
    saveTasks();
  }

  if (event.target.matches("[data-action='edit']")) {
    editTask(task);
  }

  if (event.target.matches("[data-action='delete']")) {
    state.tasks = state.tasks.filter((item) => item.id !== taskId);
    saveTasks();
  }
}

function editTask(task) {
  const updatedTitle = prompt("Edit task", task.title);
  if (updatedTitle === null) return;

  const title = updatedTitle.trim();
  if (!title) return;

  const isDuplicate = state.tasks.some((item) => (
    item.id !== task.id && item.title.toLowerCase() === title.toLowerCase()
  ));

  if (isDuplicate) {
    showTaskMessage("Another task already uses that name.");
    return;
  }

  task.title = title;
  saveTasks();
  showTaskMessage("Task updated.", true);
}

function saveTasks() {
  saveToStorage(storageKeys.tasks, state.tasks);
  renderTasks();
}

function renderTasks() {
  elements.taskList.innerHTML = "";

  if (!state.tasks.length) {
    elements.taskList.innerHTML = '<li class="empty-state">No tasks yet. Add one to start your day.</li>';
    return;
  }

  state.tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.done ? " done" : ""}`;
    item.dataset.taskId = task.id;
    item.innerHTML = `
      <input type="checkbox" data-action="toggle" ${task.done ? "checked" : ""} aria-label="Mark ${escapeHtml(task.title)} as done">
      <span class="task-title">${escapeHtml(task.title)}</span>
      <button type="button" class="small-button" data-action="edit">Edit</button>
      <button type="button" class="small-button danger-button" data-action="delete">Delete</button>
    `;
    elements.taskList.appendChild(item);
  });
}

function showTaskMessage(message, success = false) {
  elements.taskMessage.textContent = message;
  elements.taskMessage.classList.toggle("success", success);

  setTimeout(() => {
    elements.taskMessage.textContent = "";
    elements.taskMessage.classList.remove("success");
  }, 2400);
}

function addLink(event) {
  event.preventDefault();

  const name = elements.linkNameInput.value.trim();
  const url = normalizeUrl(elements.linkUrlInput.value.trim());

  if (!name || !url) return;

  state.links.push({ id: createId(), name, url });
  elements.linkForm.reset();
  saveLinks();
}

function normalizeUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function removeLink(event) {
  if (!event.target.matches("[data-action='remove-link']")) return;
  event.preventDefault();

  const linkId = event.target.closest("[data-link-id]").dataset.linkId;
  state.links = state.links.filter((link) => link.id !== linkId);
  saveLinks();
}

function saveLinks() {
  saveToStorage(storageKeys.links, state.links);
  renderLinks();
}

function renderLinks() {
  elements.quickLinks.innerHTML = "";

  if (!state.links.length) {
    elements.quickLinks.innerHTML = '<p class="empty-state">No quick links saved yet.</p>';
    return;
  }

  state.links.forEach((link) => {
    const item = document.createElement("span");
    item.className = "quick-link-item";
    item.dataset.linkId = link.id;
    item.innerHTML = `
      <a href="${escapeHtml(link.url)}" class="quick-link" target="_blank" rel="noopener noreferrer">${escapeHtml(link.name)}</a>
      <button type="button" class="remove-link" data-action="remove-link" aria-label="Remove ${escapeHtml(link.name)}">x</button>
    `;
    elements.quickLinks.appendChild(item);
  });
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

init();
