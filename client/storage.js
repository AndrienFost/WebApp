import { createSampleTasks, getDateKey, isDateKey, SUBJECTS } from "../src/study-rules.js";

export const STORAGE_KEY = "study-grove.tasks.v1";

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
    && isDateKey(task.dueDate)
    && Number.isInteger(task.minutes)
    && task.minutes >= 10
    && task.minutes <= 120
    && task.minutes % 5 === 0
    && typeof task.completed === "boolean";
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
  const validTasks = parsed.filter(isStoredTask);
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
