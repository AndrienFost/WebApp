import {
  completeTaskTimer,
  getTaskProgressPercent,
  getTaskTimerRemainingMs,
  isTaskTimerFinished,
  pauseTaskTimer,
  SUBJECT_CATEGORIES,
  startTaskTimer,
  validateTask,
} from "../src/study-rules.js";
import { THEMES, loadTasks, loadTheme, saveTasks, saveTheme } from "./storage.js";

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const subjectInput = document.querySelector("#task-subject");
const categoryGroup = document.querySelector("#category-group");
const categoryLabel = document.querySelector("#category-label");
const categorySelect = document.querySelector("#task-category");
const customCategoryInput = document.querySelector("#task-custom-category");
const dateInput = document.querySelector("#task-date");
const minutesInput = document.querySelector("#task-minutes");
const formHeading = document.querySelector("#form-heading");
const submitButton = document.querySelector("#submit-button");
const cancelButton = document.querySelector("#cancel-edit");
const formMessage = document.querySelector("#form-message");
const appMessage = document.querySelector("#app-message");
const list = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const plannedCount = document.querySelector("#planned-count");
const plannedMinutes = document.querySelector("#planned-minutes");
const completedCount = document.querySelector("#completed-count");
const plannedCountText = document.querySelector("#planned-count-text");
const plannedMinutesText = document.querySelector("#planned-minutes-text");
const completedCountText = document.querySelector("#completed-count-text");
const themeSelect = document.querySelector("#theme-select");

const fields = {
  title: { input: titleInput, error: document.querySelector("#title-error") },
  subject: { input: subjectInput, error: document.querySelector("#subject-error") },
  category: { input: categorySelect, error: document.querySelector("#category-error") },
  dueDate: { input: dateInput, error: document.querySelector("#date-error") },
  minutes: { input: minutesInput, error: document.querySelector("#minutes-error") },
};

let browserStorage;
try {
  browserStorage = window.localStorage;
} catch {
  browserStorage = null;
}

const savedTheme = loadTheme(browserStorage);
themeSelect.value = savedTheme;
applyTheme(savedTheme);

const loaded = loadTasks(browserStorage);
let tasks = loaded.tasks;
let filter = "all";
let editingId = null;

if (loaded.source === "first-run" || loaded.source === "recovered") {
  if (saveTasks(browserStorage, tasks)) {
    appMessage.textContent = loaded.source === "first-run"
      ? "A couple of sample tasks are ready. Your plan is saved in this browser."
      : "We couldn't read the old saved plan, so sample tasks are ready.";
  } else {
    appMessage.textContent = "Sample tasks are ready, but this browser did not allow saving changes.";
  }
} else if (loaded.source === "unavailable") {
  appMessage.textContent = "Sample tasks are ready. Browser storage is unavailable, so changes may not stay after reload.";
}

function setFieldError(name, message = "") {
  const field = fields[name];
  field.error.textContent = message;
  const inputs = name === "category" ? [categorySelect, customCategoryInput] : [field.input];
  const activeInput = getFieldInput(name);
  for (const input of inputs) {
    if (message && input === activeInput) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
}

function getFieldInput(name) {
  if (name === "category" && subjectInput.value === "Other") return customCategoryInput;
  return fields[name].input;
}

function updateCategoryField(category = "") {
  const subject = subjectInput.value;
  const categories = SUBJECT_CATEGORIES[subject];
  const hasSubject = Array.isArray(categories) || subject === "Other";
  const isCustom = subject === "Other";

  categoryGroup.hidden = !hasSubject;
  titleInput.disabled = !hasSubject;
  dateInput.disabled = !hasSubject;
  minutesInput.disabled = !hasSubject;
  categorySelect.hidden = !hasSubject || isCustom;
  categorySelect.disabled = !hasSubject || isCustom;
  categorySelect.required = hasSubject && !isCustom;
  customCategoryInput.hidden = !isCustom;
  customCategoryInput.disabled = !isCustom;
  customCategoryInput.required = isCustom;
  categoryLabel.htmlFor = isCustom ? customCategoryInput.id : categorySelect.id;

  if (isCustom) {
    categorySelect.value = "";
    customCategoryInput.value = category;
    document.querySelector("#category-hint").textContent = "Write 2 to 40 characters for your category.";
  } else {
    customCategoryInput.value = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a category";
    categorySelect.replaceChildren(placeholder, ...(categories || []).map((item) => {
      const option = document.createElement("option");
      option.value = item;
      option.textContent = item;
      return option;
    }));
    categorySelect.value = categories?.includes(category) ? category : "";
    document.querySelector("#category-hint").textContent = "Choose a category for this subject.";
  }
  setFieldError("category");
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const pageColor = getComputedStyle(document.documentElement).getPropertyValue("--page-bg").trim();
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (pageColor && themeColor) themeColor.setAttribute("content", pageColor);
}

function clearErrors() {
  for (const name of Object.keys(fields)) setFieldError(name);
  formMessage.textContent = "";
}

function visibleTasks() {
  const matching = tasks.filter((task) => {
    if (filter === "planned") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });
  return [...matching].sort((first, second) => first.dueDate.localeCompare(second.dueDate));
}

function updateOdometer(element, value) {
  const next = String(Math.max(0, Math.trunc(Number(value) || 0)));
  const current = element.dataset.value;

  if (current === undefined || current === next) {
    element.textContent = next;
    element.dataset.value = next;
    return;
  }

  const reducedMotion = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.dataset.value = next;

  if (reducedMotion) {
    element.className = "odometer";
    element.textContent = next;
    return;
  }

  const direction = Number(next) > Number(current) ? "up" : "down";
  const outgoing = document.createElement("span");
  outgoing.className = "odometer-digit odometer-outgoing";
  outgoing.textContent = current;
  outgoing.setAttribute("aria-hidden", "true");

  const incoming = document.createElement("span");
  incoming.className = "odometer-digit odometer-incoming";
  incoming.textContent = next;
  incoming.setAttribute("aria-hidden", "true");

  element.className = `odometer odometer--${direction}`;
  element.replaceChildren(outgoing, incoming);
  incoming.addEventListener("animationend", () => {
    if (element.dataset.value === next) {
      element.className = "odometer";
      element.textContent = next;
    }
  }, { once: true });
}

function fadeCardsOut(taskIds, onComplete) {
  const ids = new Set(taskIds);
  const cards = [...list.querySelectorAll("[data-task-id]")]
    .filter((card) => ids.has(card.dataset.taskId));
  const reducedMotion = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (cards.length === 0 || reducedMotion) {
    onComplete();
    return;
  }

  let remaining = cards.length;
  let finished = false;
  let timeoutId;
  const listeners = new Map();
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timeoutId);
    for (const [card, listener] of listeners) card.removeEventListener("transitionend", listener);
    onComplete();
  };

  timeoutId = window.setTimeout(finish, 400);
  for (const card of cards) {
    const handleTransition = (event) => {
      if (event.target !== card || event.propertyName !== "opacity") return;
      remaining -= 1;
      if (remaining === 0) finish();
    };
    listeners.set(card, handleTransition);
    card.addEventListener("transitionend", handleTransition);
    card.classList.add("is-leaving");
  }
}

function formatDueDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(year, month - 1, day));
}

function createButton(label, className, action, ariaLabel = label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", action);
  return button;
}

function formatCountdown(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getTimerLabel(task, now = Date.now()) {
  if (task.completed) return `${task.minutes} min session`;
  if (Number.isFinite(task.timerEndsAt)) return `Time left ${formatCountdown(getTaskTimerRemainingMs(task, now))}`;
  if (Number.isFinite(task.timerRemainingMs)) return `Paused - ${formatCountdown(task.timerRemainingMs)} left`;
  return `Session ${task.minutes} min`;
}

function updateTaskProgress(progress, task, now = Date.now()) {
  const percent = getTaskProgressPercent(task, now);
  const rounded = Math.round(percent);
  progress.style.setProperty("--progress", `${percent}%`);
  progress.setAttribute("aria-valuenow", String(rounded));
  progress.setAttribute("aria-valuetext", task.completed
    ? "Completed"
    : percent === 0
      ? "Not started"
      : `${rounded}% complete`);
}

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = task.completed ? "task-card is-complete" : "task-card";
  card.dataset.taskId = task.id;

  const top = document.createElement("div");
  top.className = "task-card-top";
  const title = document.createElement("h3");
  title.textContent = task.title;
  const subject = document.createElement("span");
  subject.className = "subject-pill";
  subject.textContent = task.subject;
  const category = document.createElement("span");
  category.className = "category-pill";
  category.textContent = task.category;
  const labels = document.createElement("div");
  labels.className = "task-card-labels";
  labels.append(subject, category);
  top.append(title, labels);

  const meta = document.createElement("div");
  meta.className = "task-meta";
  const due = document.createElement("span");
  due.textContent = `Due ${formatDueDate(task.dueDate)}`;
  const time = document.createElement("span");
  time.dataset.timerDisplay = task.id;
  time.textContent = getTimerLabel(task);
  meta.append(due, time);

  const progress = document.createElement("div");
  progress.className = "task-progress-fill";
  progress.dataset.taskProgress = task.id;
  progress.setAttribute("role", "progressbar");
  progress.setAttribute("aria-label", `Study progress for ${task.title}`);
  progress.setAttribute("aria-valuemin", "0");
  progress.setAttribute("aria-valuemax", "100");
  updateTaskProgress(progress, task);

  const actions = document.createElement("div");
  actions.className = "task-card-actions";
  if (Number.isFinite(task.timerEndsAt) && !task.completed) {
    actions.append(createButton("Pause", "task-action", () => pauseTimer(task.id), `Pause timer for ${task.title}`));
    actions.append(createButton("Complete", "task-action", () => completeTask(task.id), `Complete ${task.title} now`));
  } else {
    const startLabel = task.completed ? "Start again" : Number.isFinite(task.timerRemainingMs) ? "Resume" : "Start";
    actions.append(createButton(startLabel, "task-action", () => startTimer(task.id), `Start timer for ${task.title}`));
    if (Number.isFinite(task.timerRemainingMs)) {
      actions.append(createButton("Complete", "task-action", () => completeTask(task.id), `Complete ${task.title} now`));
    }
  }
  actions.append(createButton("Edit", "task-action", () => editTask(task.id), `Edit ${task.title}`));
  actions.append(createButton("Delete", "task-action task-action-danger", () => deleteTask(task.id), `Delete ${task.title}`));

  card.append(top, meta, progress, actions);
  return card;
}

function render() {
  const displayed = visibleTasks();
  list.replaceChildren(...displayed.map(createTaskCard));
  emptyState.hidden = displayed.length > 0;
  if (displayed.length === 0) {
    emptyState.textContent = tasks.length === 0
      ? "Your plan is clear. Add a task when you're ready."
      : "There are no tasks in this view yet.";
  }

  const count = tasks.length;
  const minutes = tasks.filter((task) => !task.completed).reduce((sum, task) => sum + task.minutes, 0);
  const completed = tasks.filter((task) => task.completed).length;
  updateOdometer(plannedCount, count);
  updateOdometer(plannedMinutes, minutes);
  updateOdometer(completedCount, completed);
  plannedCountText.textContent = String(count);
  plannedMinutesText.textContent = String(minutes);
  completedCountText.textContent = String(completed);
}

function persist(message) {
  const saved = saveTasks(browserStorage, tasks);
  appMessage.textContent = saved
    ? message
    : "The change is visible for now, but this browser did not allow saving it.";
}

function persistAndRender(message, cardsToFade = []) {
  persist(message);
  if (cardsToFade.length > 0) fadeCardsOut(cardsToFade, render);
  else render();
}

function resetForm() {
  form.reset();
  updateCategoryField();
  editingId = null;
  clearErrors();
  formHeading.textContent = "Plan a study task";
  submitButton.firstChild.textContent = "Add to my plan ";
  cancelButton.hidden = true;
}

function editTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  editingId = id;
  subjectInput.value = task.subject;
  updateCategoryField(task.category);
  titleInput.value = task.title;
  dateInput.value = task.dueDate;
  minutesInput.value = String(task.minutes);
  clearErrors();
  formHeading.textContent = "Edit your study task";
  submitButton.firstChild.textContent = "Save changes ";
  cancelButton.hidden = false;
  titleInput.focus();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function startTimer(id) {
  const selected = tasks.find((task) => task.id === id);
  if (!selected) return;
  tasks = tasks.map((task) => task.id === id
    ? startTaskTimer(task)
    : task);
  const shouldFade = selected.completed && filter === "completed";
  persistAndRender(
    Number.isFinite(selected.timerRemainingMs) ? "Study timer resumed." : "Study timer started.",
    shouldFade ? [id] : [],
  );
}

function pauseTimer(id) {
  const selected = tasks.find((task) => task.id === id);
  if (!selected || !Number.isFinite(selected.timerEndsAt)) return;
  const paused = pauseTaskTimer(selected);
  tasks = tasks.map((task) => task.id === id
    ? paused
    : task);
  persistAndRender(paused.completed ? "Timer finished. Study task completed." : "Study timer paused.");
}

function completeTask(id) {
  tasks = tasks.map((task) => task.id === id
    ? completeTaskTimer(task)
    : task);
  persistAndRender("Study task completed.", filter === "planned" ? [id] : []);
}

function updateTimerDisplays() {
  const now = Date.now();
  const finished = tasks.filter((task) => isTaskTimerFinished(task, now));

  if (finished.length > 0) {
    const finishedIds = new Set(finished.map((task) => task.id));
    tasks = tasks.map((task) => finishedIds.has(task.id)
      ? completeTaskTimer(task)
      : task);
    persistAndRender(
      finished.length === 1 ? "Timer finished. Study task completed." : "Timers finished. Study tasks completed.",
      filter === "planned" ? [...finishedIds] : [],
    );
    return;
  }

  for (const display of list.querySelectorAll("[data-timer-display]")) {
    const task = tasks.find((item) => item.id === display.dataset.timerDisplay);
    if (task) display.textContent = getTimerLabel(task, now);
  }
  for (const progress of list.querySelectorAll("[data-task-progress]")) {
    const task = tasks.find((item) => item.id === progress.dataset.taskProgress);
    if (task) updateTaskProgress(progress, task, now);
  }
}

function deleteTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task || !window.confirm(`Delete \"${task.title}\" from your plan?`)) return;
  tasks = tasks.filter((item) => item.id !== id);
  if (editingId === id) resetForm();
  persist("Task deleted.");
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();
  const draft = Object.fromEntries(new FormData(form).entries());
  const result = validateTask(draft);

  for (const [name, message] of Object.entries(result.errors)) setFieldError(name, message);
  if (!result.valid) {
    formMessage.textContent = "Please check the highlighted fields and try again.";
    const firstInvalidField = Object.keys(result.errors)[0];
    getFieldInput(firstInvalidField)?.focus();
    return;
  }

  if (editingId) {
    const previous = tasks.find((task) => task.id === editingId);
    const durationChanged = previous?.minutes !== result.value.minutes;
    const timerWasActive = Number.isFinite(previous?.timerEndsAt) || Number.isFinite(previous?.timerRemainingMs);
    tasks = tasks.map((task) => task.id === editingId
      ? {
        ...task,
        ...result.value,
        ...(durationChanged ? { timerEndsAt: null, timerRemainingMs: null } : {}),
      }
      : task);
    persist(durationChanged && timerWasActive
      ? "Study time changed. Start the timer again."
      : "Your study task was updated.");
  } else {
    const id = globalThis.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    tasks = [...tasks, { id, ...result.value, completed: false }];
    persist("A study task was added to your plan.");
  }

  resetForm();
  render();
});

cancelButton.addEventListener("click", resetForm);
themeSelect.addEventListener("change", () => {
  const theme = themeSelect.value;
  if (!THEMES.includes(theme)) {
    themeSelect.value = loadTheme(browserStorage);
    return;
  }

  applyTheme(theme);
  const label = themeSelect.selectedOptions[0]?.textContent || "Theme";
  appMessage.textContent = saveTheme(browserStorage, theme)
    ? `${label} theme selected.`
    : `${label} theme selected, but this browser did not save the choice.`;
});

subjectInput.addEventListener("change", () => {
  updateCategoryField();
  setFieldError("subject");
  formMessage.textContent = "";
});

for (const [name, field] of Object.entries(fields)) {
  if (name === "subject") continue;
  field.input.addEventListener(name === "dueDate" || name === "category" ? "change" : "input", () => {
    setFieldError(name);
    formMessage.textContent = "";
  });
}

customCategoryInput.addEventListener("input", () => {
  setFieldError("category");
  formMessage.textContent = "";
});

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    render();
  });
});

render();
updateTimerDisplays();
window.setInterval(updateTimerDisplays, 1000);
