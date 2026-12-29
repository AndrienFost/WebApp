export const SUBJECTS = ["Mathematics", "Science", "Language", "History", "Other"];
export const SUBJECT_CATEGORIES = {
  Mathematics: ["Algebra", "Geometry", "Fractions & Ratios", "Statistics", "Calculus"],
  Science: ["Biology", "Chemistry", "Physics", "Earth Science"],
  Language: ["Reading", "Writing", "Grammar", "Vocabulary", "Speaking & Listening"],
  History: ["Ancient History", "World History", "Local History", "Civics"],
  Other: [],
};
export const OTHER_CATEGORY_MIN_LENGTH = 2;
export const OTHER_CATEGORY_MAX_LENGTH = 40;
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

export function getDefaultCategory(subject) {
  const defaults = {
    Mathematics: "Fractions & Ratios",
    Science: "Biology",
    Language: "Reading",
    History: "World History",
    Other: "General",
  };
  return defaults[subject] || "";
}

export function validateCategory(subject, rawCategory) {
  const category = typeof rawCategory === "string" ? rawCategory.trim() : "";
  if (!SUBJECTS.includes(subject)) return "Choose a subject before choosing a category.";

  if (subject === "Other") {
    if (category.length === 0) return "Write a category for this subject.";
    if (category.length < OTHER_CATEGORY_MIN_LENGTH) return `Use at least ${OTHER_CATEGORY_MIN_LENGTH} characters for the category.`;
    if (category.length > OTHER_CATEGORY_MAX_LENGTH) return `Keep the category to ${OTHER_CATEGORY_MAX_LENGTH} characters or fewer.`;
    return "";
  }

  if (!category) return "Choose a category for this subject.";
  return SUBJECT_CATEGORIES[subject].includes(category)
    ? ""
    : "Choose a category from the list for this subject.";
}

export function validateTask(draft) {
  const input = draft && typeof draft === "object" ? draft : {};
  const errors = {};
  const subject = typeof input.subject === "string" ? input.subject : "";
  if (!SUBJECTS.includes(subject)) {
    errors.subject = "Choose one of the subjects in the list.";
  }

  const category = typeof input.category === "string" ? input.category.trim() : "";
  const categoryError = validateCategory(subject, category);
  if (SUBJECTS.includes(subject) && categoryError) errors.category = categoryError;

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length === 0) {
    errors.title = "Add a title for this study task.";
  } else if (title.length < TITLE_MIN_LENGTH) {
    errors.title = `Use at least ${TITLE_MIN_LENGTH} characters for the title.`;
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Keep the title to ${TITLE_MAX_LENGTH} characters or fewer.`;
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
      category,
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
      category: "Fractions & Ratios",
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
      category: "Biology",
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
