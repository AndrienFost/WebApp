import test from "node:test";
import assert from "node:assert/strict";
import {
  SUBJECTS,
  SUBJECT_CATEGORIES,
  addDays,
  createSampleTasks,
  completeTaskTimer,
  getTaskProgressPercent,
  getTaskTimerRemainingMs,
  isDateKey,
  isTaskTimerFinished,
  pauseTaskTimer,
  startTaskTimer,
  validateTask,
  validateCategory,
} from "../src/study-rules.js";

const validDraft = {
  title: "  Practice fractions  ",
  subject: "Mathematics",
  category: "Algebra",
  dueDate: "2030-02-14",
  minutes: "30",
};

test("titles are trimmed and must contain 3 to 80 characters", () => {
  const result = validateTask(validDraft);
  assert.equal(result.valid, true);
  assert.equal(result.value.title, "Practice fractions");
  assert.match(validateTask({ ...validDraft, title: "  no " }).errors.title, /at least 3/);
  assert.match(validateTask({ ...validDraft, title: "x".repeat(81) }).errors.title, /80 characters/);
  assert.match(validateTask({ ...validDraft, title: "   " }).errors.title, /Add a title/);
});

test("subject must be one of the listed choices", () => {
  assert.equal(validateTask({ ...validDraft, subject: SUBJECTS[0] }).errors.subject, undefined);
  assert.match(validateTask({ ...validDraft, subject: "Made up subject" }).errors.subject, /Choose one/);
});

test("categories must match the subject and Other accepts a trimmed custom category", () => {
  assert.equal(validateCategory("Mathematics", "Algebra"), "");
  assert.ok(SUBJECT_CATEGORIES.Science.includes("Biology"));
  assert.match(validateCategory("Mathematics", "Biology"), /from the list/);
  assert.match(validateTask({ ...validDraft, category: "" }).errors.category, /Choose a category/);
  assert.equal(validateCategory("Other", "  Robotics Club  "), "");
  assert.equal(validateTask({ ...validDraft, subject: "Other", category: " Robotics Club " }).value.category, "Robotics Club");
  assert.match(validateCategory("Other", " "), /Write a category/);
  assert.match(validateCategory("Other", "x"), /at least 2/);
  assert.match(validateCategory("Other", "x".repeat(41)), /40 characters/);
  assert.match(validateCategory("Not a subject", "Algebra"), /Choose a subject/);
});

test("due date must be a real calendar date; past due tasks remain editable", () => {
  assert.equal(isDateKey("2030-02-14"), true);
  assert.equal(isDateKey("2030-02-30"), false);
  assert.match(validateTask({ ...validDraft, dueDate: "2030-02-30" }).errors.dueDate, /real calendar date/);
  assert.equal(validateTask({ ...validDraft, dueDate: "2020-01-01" }).errors.dueDate, undefined);
});

test("study time must be a whole number from 10 to 120 in 5-minute steps", () => {
  assert.equal(validateTask({ ...validDraft, minutes: "10" }).errors.minutes, undefined);
  assert.match(validateTask({ ...validDraft, minutes: "9" }).errors.minutes, /between 10 and 120/);
  assert.match(validateTask({ ...validDraft, minutes: "125" }).errors.minutes, /between 10 and 120/);
  assert.match(validateTask({ ...validDraft, minutes: "17" }).errors.minutes, /5-minute steps/);
  assert.match(validateTask({ ...validDraft, minutes: "twenty" }).errors.minutes, /whole number/);
});

test("sample tasks use valid dates and durations", () => {
  const samples = createSampleTasks("2030-02-14");
  assert.equal(samples.length, 2);
  assert.equal(samples[0].dueDate, "2030-02-15");
  assert.equal(samples[1].dueDate, "2030-02-17");
  assert.equal(addDays("2030-12-31", 1), "2031-01-01");
  for (const sample of samples) {
    assert.equal(validateTask(sample).valid, true);
  }
});

test("starting a task uses its planned minutes for the countdown", () => {
  const task = createSampleTasks("2030-02-14")[0];
  const started = startTaskTimer(task, 1000);
  assert.equal(started.timerEndsAt, 30 * 60_000 + 1000);
  assert.equal(started.timerRemainingMs, null);
  assert.equal(getTaskTimerRemainingMs(started, 61_000), 29 * 60_000);
  assert.equal(isTaskTimerFinished(started, 30 * 60_000 + 1000), true);
});

test("paused timers keep their remaining time and resume from there", () => {
  const task = createSampleTasks("2030-02-14")[0];
  const started = startTaskTimer(task, 1000);
  const paused = pauseTaskTimer(started, 61_000);
  assert.equal(paused.timerEndsAt, null);
  assert.equal(paused.timerRemainingMs, 29 * 60_000);

  const resumed = startTaskTimer(paused, 70_000);
  assert.equal(resumed.timerEndsAt, 70_000 + 29 * 60_000);
  assert.equal(resumed.timerRemainingMs, null);
});

test("a finished timer completes the task and clears timer state", () => {
  const task = startTaskTimer(createSampleTasks("2030-02-14")[0], 1000);
  const finished = pauseTaskTimer(task, 30 * 60_000 + 1000);
  assert.equal(finished.completed, true);
  assert.equal(finished.timerEndsAt, null);
  assert.equal(finished.timerRemainingMs, null);

  const manuallyCompleted = completeTaskTimer(task);
  assert.equal(manuallyCompleted.completed, true);
  assert.equal(manuallyCompleted.timerEndsAt, null);
});

test("task progress fills with timer time and stays full when completed", () => {
  const task = createSampleTasks("2030-02-14")[0];
  assert.equal(getTaskProgressPercent(task, 1000), 0);

  const started = startTaskTimer(task, 1000);
  assert.equal(getTaskProgressPercent(started, 15 * 60_000 + 1000), 50);
  const paused = pauseTaskTimer(started, 15 * 60_000 + 1000);
  assert.equal(getTaskProgressPercent(paused, 100_000_000), 50);
  assert.equal(getTaskProgressPercent(completeTaskTimer(paused), 100_000_000), 100);
});
