# Project guidance

This repository is a small website assignment. Keep the app's behavior in the browser; `app.js` may serve the static files locally. The current local start command is `node --env-file=.env app.js` and the site is at `http://localhost:3000`.

## App requirements

- The finished app needs at least three business rules. Keep those rules in their own file, separate from screen rendering, and provide a test for each rule.
- Let users add, view, edit, and delete an item. Persist changes across reloads, such as with `localStorage`, and show sample data on first visit.
- Validate every browser input. Give clear messages for empty or invalid input and keep the app usable after errors.
- Render user-entered text as text (`textContent` in plain JavaScript; normal interpolation in a framework), never as HTML.
- Make the page adapt to mobile and desktop. Before submission, check it in at least two browsers and on a real mobile phone.
- Use fictional data only. Do not include personal data or API keys.
- The app is a demo. Browser-side rules and stored data can be changed by users; do not treat them as secure for real payments, prices, bookings, or other sensitive decisions.

## Repository expectations

- Keep one task per code file and business logic separate from presentation.
- Maintain `README.md` with the project purpose and standout feature, online link at the top, startup and test instructions, project map, resource links and licenses, and an AI-use section.
- Before using an external library or asset (including images, fonts, sounds, and 3D models), check that its license permits use and document its source and license in the README. Disclose assets made with AI.
- Maintain `docs/specification.md` with behavior, rules, examples, and edge cases; update it when requirements change.
- Keep at least three records in `docs/decisions/`. Include one explaining browser-only architecture, its tradeoffs, and what would move to a backend in a real app.
- Include a `LICENSE` for project code and a `.gitignore` that excludes at least `node_modules/` and `.env`.