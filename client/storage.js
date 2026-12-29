import {
  createSampleTasks,
  getDateKey,
  getDefaultCategory,
  isDateKey,
  SUBJECTS,
  validateCategory,
} from "../src/study-rules.js";

export const STORAGE_KEY = "study-grove.tasks.v1";
export const THEME_STORAGE_KEY = "study-grove.theme.v1";
export const THEMES = ["base", "spring", "summer", "autumn", "winter", "dark"];

export function loadTheme(storage) {
  if (!storage) return "base";
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY);
    return THEMES.includes(saved) ? saved : "base";
  } catch {
    return "base";
  }
}

export function saveTheme(storage, theme) {
  if (!storage || !THEMES.includes(theme)) return false;
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

function isStoredTask(task) {
  return task !== null
    && typeof task === "object"
    && typeof task.id === "string"
    && task.id.length > 0
    && task.id.length <= 120
    && typeof task.title === "string"
    && task.title.trim().length >= 3
    && task.title.trim().length <= 80
    && SUBJECTS.includes(task.subject)
    && (task.category === undefined || !validateCategory(task.subject, task.category))
    && isDateKey(task.dueDate)
    && Number.isInteger(task.minutes)
    && task.minutes >= 10
    && task.minutes <= 120
    && task.minutes % 5 === 0
    && typeof task.completed === "boolean"
    && (task.timerEndsAt == null || Number.isFinite(task.timerEndsAt))
    && (task.timerRemainingMs == null
      || (Number.isFinite(task.timerRemainingMs)
        && task.timerRemainingMs > 0
        && task.timerRemainingMs <= task.minutes * 60_000))
    && !(Number.isFinite(task.timerEndsAt) && Number.isFinite(task.timerRemainingMs));
}

export function loadTasks(storage, now = new Date()) {
  const samples = createSampleTasks(getDateKey(now));
  if (!storage) return { tasks: samples, source: "unavailable" };

  let saved;
  try {
    saved = storage.getItem(STORAGE_KEY);
  } catch {
    return { tasks: samples, source: "unavailable" };
  }

  if (saved === null) return { tasks: samples, source: "first-run" };

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch {
    return { tasks: samples, source: "recovered" };
  }

  if (!Array.isArray(parsed)) return { tasks: samples, source: "recovered" };
  const validTasks = parsed.filter(isStoredTask).map((task) => ({
    ...task,
    category: typeof task.category === "string" ? task.category.trim() : getDefaultCategory(task.subject),
    timerEndsAt: Number.isFinite(task.timerEndsAt) ? task.timerEndsAt : null,
    timerRemainingMs: Number.isFinite(task.timerRemainingMs) ? task.timerRemainingMs : null,
  }));
  if (validTasks.length !== parsed.length) {
    return { tasks: validTasks.length > 0 ? validTasks : samples, source: "recovered" };
  }
  return { tasks: validTasks, source: "saved" };
}

export function saveTasks(storage, tasks) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}
