import { validateTask } from "../src/study-rules.js";
import { loadTasks, saveTasks } from "./storage.js";

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const subjectInput = document.querySelector("#task-subject");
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

const fields = {
  title: { input: titleInput, error: document.querySelector("#title-error") },
  subject: { input: subjectInput, error: document.querySelector("#subject-error") },
  dueDate: { input: dateInput, error: document.querySelector("#date-error") },
  minutes: { input: minutesInput, error: document.querySelector("#minutes-error") },
};

let browserStorage;
try {
  browserStorage = window.localStorage;
} catch {
  browserStorage = null;
}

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
  if (message) field.input.setAttribute("aria-invalid", "true");
  else field.input.removeAttribute("aria-invalid");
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

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = task.completed ? "task-card is-complete" : "task-card";

  const top = document.createElement("div");
  top.className = "task-card-top";
  const title = document.createElement("h3");
  title.textContent = task.title;
  const subject = document.createElement("span");
  subject.className = "subject-pill";
  subject.textContent = task.subject;
  top.append(title, subject);

  const meta = document.createElement("div");
  meta.className = "task-meta";
  const due = document.createElement("span");
  due.textContent = `Due ${formatDueDate(task.dueDate)}`;
  const time = document.createElement("span");
  time.textContent = `${task.minutes} min`;
  meta.append(due, time);

  const actions = document.createElement("div");
  actions.className = "task-card-actions";
  actions.append(createButton(
    task.completed ? "Mark to do" : "Mark done",
    "task-action",
    () => toggleTask(task.id),
    task.completed ? `Mark ${task.title} as to do` : `Mark ${task.title} as done`,
  ));
  actions.append(createButton("Edit", "task-action", () => editTask(task.id), `Edit ${task.title}`));
  actions.append(createButton("Delete", "task-action task-action-danger", () => deleteTask(task.id), `Delete ${task.title}`));

  card.append(top, meta, actions);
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

function resetForm() {
  form.reset();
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
  titleInput.value = task.title;
  subjectInput.value = task.subject;
  dateInput.value = task.dueDate;
  minutesInput.value = String(task.minutes);
  clearErrors();
  formHeading.textContent = "Edit your study task";
  submitButton.firstChild.textContent = "Save changes ";
  cancelButton.hidden = false;
  titleInput.focus();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function toggleTask(id) {
  tasks = tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task);
  persist("Study plan updated.");
  render();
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
    fields[Object.keys(result.errors)[0]]?.input.focus();
    return;
  }

  if (editingId) {
    tasks = tasks.map((task) => task.id === editingId
      ? { ...task, ...result.value }
      : task);
    persist("Your study task was updated.");
  } else {
    const id = globalThis.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    tasks = [...tasks, { id, ...result.value, completed: false }];
    persist("A study task was added to your plan.");
  }

  resetForm();
  render();
});

cancelButton.addEventListener("click", resetForm);
for (const [name, field] of Object.entries(fields)) {
  field.input.addEventListener(name === "subject" || name === "dueDate" ? "change" : "input", () => {
    setFieldError(name);
    formMessage.textContent = "";
  });
}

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
