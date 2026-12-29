import test from "node:test";
import assert from "node:assert/strict";
import { createSampleTasks } from "../src/study-rules.js";
import {
  STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadTasks,
  loadTheme,
  saveTasks,
  saveTheme,
} from "../client/storage.js";

function makeStorage(initial = new Map()) {
  const values = initial;
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, value); },
  };
}

test("first visit returns sample tasks and saves them for later visits", () => {
  const storage = makeStorage();
  const first = loadTasks(storage, new Date(2030, 1, 14));
  assert.equal(first.source, "first-run");
  assert.equal(first.tasks.length, 2);
  assert.equal(saveTasks(storage, first.tasks), true);
  assert.deepEqual(loadTasks(storage).tasks, first.tasks);
});

test("saved tasks survive a reload through the storage adapter", () => {
  const storage = makeStorage();
  const tasks = createSampleTasks("2030-02-14");
  assert.equal(saveTasks(storage, tasks), true);
  assert.equal(storage.getItem(STORAGE_KEY), JSON.stringify(tasks));
  assert.deepEqual(loadTasks(storage).tasks, tasks);
});

test("tasks saved before categories were added receive a default category", () => {
  const storage = makeStorage();
  const [legacyTask] = createSampleTasks("2030-02-14");
  delete legacyTask.category;
  storage.setItem(STORAGE_KEY, JSON.stringify([legacyTask]));

  const loaded = loadTasks(storage);
  assert.equal(loaded.source, "saved");
  assert.equal(loaded.tasks[0].category, "Fractions & Ratios");
});

test("malformed or invalid stored data recovers without crashing", () => {
  const storage = makeStorage(new Map([[STORAGE_KEY, "not-json"]]));
  const result = loadTasks(storage, new Date(2030, 1, 14));
  assert.equal(result.source, "recovered");
  assert.equal(result.tasks.length, 2);
});

test("storage failures return sample data and report that persistence is unavailable", () => {
  const storage = {
    getItem() { throw new Error("storage disabled"); },
    setItem() { throw new Error("storage disabled"); },
  };
  assert.equal(loadTasks(storage).source, "unavailable");
  assert.equal(saveTasks(storage, []), false);
  assert.equal(loadTasks(null).source, "unavailable");
});

test("theme preference is saved and invalid theme values fall back to Base", () => {
  const storage = makeStorage();
  assert.equal(loadTheme(storage), "base");
  assert.equal(saveTheme(storage, "winter"), true);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), "winter");
  assert.equal(loadTheme(storage), "winter");
  assert.equal(saveTheme(storage, "neon"), false);

  storage.setItem(THEME_STORAGE_KEY, "neon");
  assert.equal(loadTheme(storage), "base");
});

test("theme preference handles unavailable browser storage", () => {
  const storage = {
    getItem() { throw new Error("storage disabled"); },
    setItem() { throw new Error("storage disabled"); },
  };
  assert.equal(loadTheme(storage), "base");
  assert.equal(saveTheme(storage, "dark"), false);
  assert.equal(loadTheme(null), "base");
});
