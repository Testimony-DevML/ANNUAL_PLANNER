# Annual Year Planner

A vanilla HTML, CSS, and JavaScript annual planner. User data is kept in this browser's `localStorage`; there is no account or cross-device sync.

## Run locally

Serve this folder over HTTP so the browser can load JavaScript modules. For example, from this directory run `python -m http.server 8000`, then open `http://localhost:8000`.

Chart.js is loaded from its jsDelivr CDN for the dashboard charts. The rest of the app runs without a build step.

## Structure

- `index.html`  application shell and navigation
- `css/styles.css`  responsive styles and light/dark themes
- `js/app.js`  page rendering, interactions, settings, import/export
- `js/store.js`  versioned localStorage data and backup validation
- `js/planner.js`  categories, plans, and flexible plan components
- `js/calendar.js`  calendar event projection and due-date helpers
- `js/dashboard.js`  statistics and chart data derived from saved plans
- `js/utils.js`  shared rendering, date, modal, and notification helpers

Categories contain plans. Plans contain their own checklist, notes, date, schedule, progress, selection, or short response components. Calendar events are projected from plan dates and schedule components, so editing or deleting a plan updates calendar views automatically.

