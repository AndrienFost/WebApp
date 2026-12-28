# Decision 0001: Keep the planner in the browser

- **Status:** Accepted
- **Decision:** Store and manage study tasks in browser JavaScript with `localStorage`. Keep `app.js` as a local static-file server only.

## Context

This is a course demo built with HTML, CSS, and JavaScript. The assignment asks for a working app without requiring a production backend or database.

## Consequences

The app is small and can also be hosted as static files. Each browser device has its own data. A user can edit browser code or `localStorage`, so task data and rules are not secure or authoritative. The local Node server is not needed by the hosted site.

For a real product, authentication, shared persistence, server-side validation, and any sensitive rules would move to a backend with a database. Prices, payments, bookings, or other decisions that must not be changed by a user cannot rely on browser-only checks.
