# Decision 0002: Use small, explicit study-task rules

- **Status:** Accepted
- **Decision:** Require a trimmed title of 3–80 characters, one of five listed subjects, a real calendar due date, and an integer session estimate from 10–120 minutes in 5-minute steps.

## Context

The app needs testable business logic and clear form feedback while staying small enough to understand as a course project.

## Consequences

The allowed values are easy to explain and test in `src/study-rules.js`. Past dates are allowed so overdue tasks can still be edited. The subject list is intentionally fixed; adding custom subjects would need a specification change and its own validation rule.
