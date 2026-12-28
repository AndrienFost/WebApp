import test from "node:test";
import assert from "node:assert/strict";
import {
  SUBJECTS,
  addDays,
  createSampleTasks,
  isDateKey,
  validateTask,
} from "../src/study-rules.js";

const validDraft = {
  title: "  Practice fractions  ",
  subject: "Mathematics",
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
