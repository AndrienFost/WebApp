# Study Grove specification

## Purpose

Study Grove is a browser-based demo for students who want to organize schoolwork into short study sessions. It helps someone choose a next task, estimate the time, and see what is complete. The app uses fictional sample tasks and does not ask for account or contact information.

## Study task data

Each task has:

- `id`: a generated local identifier
- `title`: the task description
- `subject`: one of Mathematics, Science, Language, History, or Other
- `dueDate`: a real calendar date in `YYYY-MM-DD` form
- `minutes`: the planned study time
- `completed`: whether the task is done

## Business rules

1. Trim whitespace from a title. After trimming, it must contain 3–80 characters.
2. The subject must match one of the five choices shown in the form.
3. Study time must be a whole number from 10 through 120, in 5-minute steps.
4. The due date must be a real calendar date. Past dates are allowed so overdue work can still be edited and completed.

Each rule is implemented in `src/study-rules.js` and covered by tests in `test/study-rules.test.js`.

## User behavior

- The user can add, view, edit, and delete study tasks.
- The user can mark a task done and reopen it.
- The task list can show all tasks, tasks to do, or completed tasks.
- The summary shows the number of tasks, the planned minutes for tasks not yet done, and the number completed.
- On first visit, two fictional tasks are shown so the app has something to demonstrate.
- Task changes are stored in browser `localStorage` and remain after reload on the same browser and device.
- User-entered text is inserted with `textContent` and is never interpreted as HTML.

## Input and error behavior

- Empty, too short, and too long titles show clear field messages.
- A missing or unlisted subject is rejected.
- A missing, non-numeric, out-of-range, or non-step duration is rejected.
- Empty or impossible dates such as February 30 are rejected. Valid past dates are allowed.
- Invalid input keeps the form and existing task list usable. Errors are shown beside the relevant field.
- Malformed stored JSON or invalid stored entries recover to valid tasks or sample tasks. If local storage is unavailable, the page still works in memory and explains that changes may not survive reload.

## Layout and boundaries

- The page adapts to narrow mobile screens and larger screens.
- The local Node server only serves static files. App logic runs in the browser; no API keys, personal customer data, or server database are used.
- This is a class demo. Local data and browser-side rules can be changed by a user, and the data is not synchronized to another device.

## Example and edge cases

- Initial sample task: “Review fractions and ratios”, Mathematics, 30 minutes.
- A title made of spaces is empty after trimming.
- `2028-02-29` is a real date; `2027-02-29` is not.
- 10 and 120 minutes are valid; 9, 125, and 17 minutes are invalid.
- A past due date remains valid, because the task may be overdue.
- Deleting the last task shows the empty state. A filter with no matching tasks shows a separate empty state.
- Reloading restores saved tasks; clearing browser storage returns the app to its fictional samples.
