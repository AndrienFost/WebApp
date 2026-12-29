# Decision 0003: Store tasks locally and seed examples

- **Status:** Accepted
- **Decision:** Save the task list and any running or paused timer state under `study-grove.tasks.v1` in browser `localStorage`, and show two fictional sample tasks when no saved list exists.

## Context

The demo needs to show what it does on first visit and retain changes after reload without a backend.

## Consequences

Tasks and timer state stay on one browser and device and are not backed up or synchronized. Clearing site data removes them. Users can inspect or change the values in browser tools. The app handles malformed or unavailable storage without crashing and tells the user when saving does not work.
