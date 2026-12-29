export const SUBJECTS = ["Mathematics", "Science", "Language", "History", "Other"];
export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 80;
export const MINUTES_MIN = 10;
export const MINUTES_MAX = 120;
export const MINUTES_STEP = 5;
export const MILLISECONDS_PER_MINUTE = 60_000;

export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function addDays(dateKey, amount) {
  const parsed = new Date(`${dateKey}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + amount);
  return parsed.toISOString().slice(0, 10);
}

export function validateTask(draft) {
  const input = draft && typeof draft === "object" ? draft : {};
  const errors = {};
  const title = typeof input.title === "string" ? input.title.trim() : "";

  if (title.length === 0) {
    errors.title = "Add a title for this study task.";
  } else if (title.length < TITLE_MIN_LENGTH) {
    errors.title = `Use at least ${TITLE_MIN_LENGTH} characters for the title.`;
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Keep the title to ${TITLE_MAX_LENGTH} characters or fewer.`;
  }

  const subject = typeof input.subject === "string" ? input.subject : "";
  if (!SUBJECTS.includes(subject)) {
    errors.subject = "Choose one of the subjects in the list.";
  }

  const dueDate = typeof input.dueDate === "string" ? input.dueDate : "";
  if (!isDateKey(dueDate)) {
    errors.dueDate = "Choose a real calendar date.";
  }

  const minutes = input.minutes === "" || input.minutes === null || input.minutes === undefined
    ? Number.NaN
    : Number(input.minutes);
  if (!Number.isInteger(minutes)) {
    errors.minutes = "Enter a whole number of minutes.";
  } else if (minutes < MINUTES_MIN || minutes > MINUTES_MAX) {
    errors.minutes = `Choose between ${MINUTES_MIN} and ${MINUTES_MAX} minutes.`;
  } else if (minutes % MINUTES_STEP !== 0) {
    errors.minutes = `Choose a time in ${MINUTES_STEP}-minute steps.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: {
      title,
      subject,
      dueDate,
      minutes,
    },
  };
}

export function createSampleTasks(today = getDateKey()) {
  return [
    {
      id: "sample-fractions",
      title: "Review fractions and ratios",
      subject: "Mathematics",
      dueDate: addDays(today, 1),
      minutes: 30,
      completed: false,
      timerEndsAt: null,
      timerRemainingMs: null,
    },
    {
      id: "sample-ecosystems",
      title: "Make a short ecosystems recap",
      subject: "Science",
      dueDate: addDays(today, 3),
      minutes: 45,
      completed: false,
      timerEndsAt: null,
      timerRemainingMs: null,
    },
  ];
}

export function getTaskTimerRemainingMs(task, now = Date.now()) {
  if (task.completed) return null;
  if (Number.isFinite(task.timerEndsAt)) return Math.max(0, task.timerEndsAt - now);
  if (Number.isFinite(task.timerRemainingMs)) return Math.max(0, task.timerRemainingMs);
  return null;
}

export function getTaskProgressPercent(task, now = Date.now()) {
  if (task.completed) return 100;
  const remaining = getTaskTimerRemainingMs(task, now);
  if (remaining === null || task.minutes <= 0) return 0;
  const total = task.minutes * MILLISECONDS_PER_MINUTE;
  return Math.min(100, Math.max(0, (1 - remaining / total) * 100));
}

export function startTaskTimer(task, now = Date.now()) {
  const remaining = task.completed
    ? task.minutes * MILLISECONDS_PER_MINUTE
    : Number.isFinite(task.timerRemainingMs)
      ? task.timerRemainingMs
      : task.minutes * MILLISECONDS_PER_MINUTE;

  return {
    ...task,
    completed: false,
    timerEndsAt: now + remaining,
    timerRemainingMs: null,
  };
}

export function completeTaskTimer(task) {
  return {
    ...task,
    completed: true,
    timerEndsAt: null,
    timerRemainingMs: null,
  };
}

export function pauseTaskTimer(task, now = Date.now()) {
  if (!Number.isFinite(task.timerEndsAt)) return task;
  const remaining = getTaskTimerRemainingMs(task, now);
  if (remaining <= 0) return completeTaskTimer(task);

  return {
    ...task,
    timerEndsAt: null,
    timerRemainingMs: remaining,
  };
}

export function isTaskTimerFinished(task, now = Date.now()) {
  return !task.completed && Number.isFinite(task.timerEndsAt) && task.timerEndsAt <= now;
}
