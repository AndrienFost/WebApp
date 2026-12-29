# Study Grove

**GitHub Pages URL (deployment pending):** [Study Grove](https://andrienfost.github.io/WebApp/)

Study Grove is a small study planner demo for students who want to break schoolwork into clear, manageable sessions. Its strong point is a calm, low-friction plan with short countdown timers, six selectable themes, simple filters, and a summary of planned time. The app runs in the browser and keeps tasks on the current device.

## Run it locally

Install Node.js 20.6 or newer. In the project folder, copy `.env.example` to `.env` if `.env` does not already exist. Then run:

```powershell
node --env-file=.env app.js
```

Open <http://localhost:3000>. Keep the terminal open while using the site, and press `Ctrl+C` there to stop the server. `app.js` serves the static files; the planner logic and data stay in the browser.

## Tests

Run the business-rule and storage tests with:

```powershell
node --test
```

## Project map

```text
index.html                   Page structure and form
style.css                    Responsive layout and visual styles
app.js                       Local static-file server
client/main.js               Browser interactions, rendering, and animated counters
client/storage.js            Local storage read and write handling
src/study-rules.js           Business rules and fictional sample tasks
test/                        Rule and storage tests
docs/specification.md        Requirements, rules, and edge cases
docs/decisions/              Architecture decision records
.github/workflows/pages.yml  Test and GitHub Pages deployment workflow
```

## Publishing

The `pages.yml` workflow runs the tests and publishes the static site to GitHub Pages when changes are pushed to `main`. If Pages has not been enabled for the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow publishes only the page, styles, and browser modules; it does not publish `.env` or the local Node server.

## Resources and licenses

- The app uses HTML, CSS, browser APIs, and Node.js built-in modules. It has no installed runtime libraries or external images, fonts, sounds, 3D models, or tutorial-derived code. Typography uses fonts already on the device; small decorative marks, seasonal background motion, and side illustrations are drawn with CSS.
- The GitHub Actions used by the publishing workflow are [checkout](https://github.com/actions/checkout/blob/main/LICENSE), [setup-node](https://github.com/actions/setup-node/blob/main/LICENSE), [configure-pages](https://github.com/actions/configure-pages/blob/main/LICENSE), [upload-pages-artifact](https://github.com/actions/upload-pages-artifact/blob/main/LICENSE), and [deploy-pages](https://github.com/actions/deploy-pages/blob/main/LICENSE). Their published licenses are MIT.
- The project code is released under the MIT License in [LICENSE](LICENSE).

## AI use

AI assistance was used to draft and implement the app, tests, and project documentation. The sample tasks are fictional.
