# Bloom

Bloom uses React 19 for the website and the installable Progressive Web App (PWA). Both use the same planner, CSS, artwork and offline storage. The phone version installs from the browser. This project does not produce native App Store or Play Store binaries.

## Hosting

Production uses Netlify for the web app, Google login, email verification and scheduled functions. Supabase manages account sessions, passwords and sync. See the [phone and account guide](../Set%20up%20accounts%20and%20phones.md) to set up a separate installation.

## Run locally

Use Node.js 22.12 or newer. From this directory, run

    npm ci
    npm run build

Open `index.html` or use your existing private launcher. Rebuild after changing the source or Supabase settings. The compiled script lives in `build/bloom.js` so the launcher can still use the original file path.

For development, run `npm run dev` and open [Bloom on localhost](http://127.0.0.1:5173). The server rebuilds changes. Refresh the browser to see them. Stop the server before preparing a production release.

Browsers keep data separate for local files, localhost and hosted sites. Download a backup from Settings before changing addresses. On another device, sign in to a configured account or choose **Open my plan or backup**. On a phone, install first and import inside the installed app.

## Test

Run `npm test` to build and run the Playwright test with a temporary profile and synthetic data. It checks planner creation, form validation, task completion, water tracking, backup and restore, all routes, phone navigation, journal search and offline reopening. On macOS it detects Google Chrome. Elsewhere set `CHROME_PATH` to the browser executable or run `npx playwright install chromium` first.

## Automatic deployment

Every push to `main` triggers the linked Netlify project. The root [netlify.toml](../netlify.toml) uses Node 22, installs the locked dependencies with `npm ci` and runs `npm run test:ci` before it builds. The production build requires a Supabase URL and publishable key. If a check or build fails, the previous deploy stays live.

Only `app/dist` is served as static files. Netlify bundles the handlers in `app/netlify/functions` separately. Database changes in `server/supabase.sql` need to be applied to Supabase separately. Keep private data, backups and service credentials out of Git.

To verify a release, compare the commit under Netlify **Deploys** with `git rev-parse HEAD`. Open the site or reopen the installed app while online to pick up the new version.

## Code map

| Location | Purpose |
|---|---|
| `js/main.jsx`, `js/routes.js` | React entry point, navigation and hash routes |
| `js/views/` | Planner pages and shared rows |
| `js/widgets.jsx`, `js/ui.jsx` | Controls, charts, forms, dialogs and notifications |
| `js/actions.jsx` | Edits, backup, restore and settings |
| `js/store.js` | Local storage, photos, calculations and merging |
| `js/cloud.js`, `js/Account.jsx`, `js/identity.js`, `netlify/functions/session.mjs` | Google and email verification, account sessions and sync |
| `js/sync.js`, `js/Guide.jsx`, `js/water.js` | Health import, setup and water tracking |
| `js/illustrations.jsx`, `js/art.js`, `js/look.js`, `js/motion.js` | Artwork, themes and animation |
| `css/app.css` | Responsive styling |
| `build.mjs`, `sw.js`, `manifest.webmanifest` | Build, offline caching and installation |

## Add dates and set reminders

On Home or College, select **Add assignment**, **Add quiz** or **Add exam**. **Bloom assistant** also accepts one instruction per line and works offline. It uses a local parser, so personal text stays in the app until you save a date to a synced account.

    Algorithms quiz 12 February 2027 at 3 pm
    BCSE206L assignment due tomorrow
    Lab exam 18/03/2027 09:30

Choose **Review dates**. Check the detected titles, dates and times, then save. Numeric dates are day first. If a year is omitted, the next occurrence is used. To move an item, try `Move Algorithms quiz to 15 February 2027`. The title must identify exactly one open item. Use the pencil for multi-day exams.

Choose **Reminders** on Home or in Settings. In-app alerts run while Bloom is open. Device alerts require permission on each device. The [account and phone guide](../Set%20up%20accounts%20and%20phones.md) covers background delivery. Use **Export calendar alerts** for a snapshot that can be imported into your calendar. Changes in Bloom do not update an existing import.

The schedule is shared between `js/schedule.js` and the Netlify worker. `js/Reminders.jsx` handles permission and preferences. `js/dateAssistant.js` handles dates. The three-way merge in `js/merge.js` preserves independent water pours made offline.

## The daily overview

The Home overview links to Study, Focus, Career, Health, Today and Insights. Hide it in Settings if you want a shorter Home page. The four new pages also appear under More on a phone.

- **Study** combines planned grades with estimates for courses that have marks. Attendance starts with a 75% planning threshold that you can change for each course. Enter your existing totals before logging new classes. Grade boundaries and assessment weights are examples. Replace them with course-specific values. When the weighted College assignments cover 100% of the course, Bloom uses those weights. A manual DA total overrides automatic DA marks. Remaining FAT marks are rounded up to whole marks once all the internal components are known.
- **Study planning** proposes 45-minute blocks between 8 am and 9 pm around classes, rest days and timed commitments. Untimed work stays flexible. The weekly plan looks a week beyond the planning window for upcoming deadlines. Exam mode uses a 21-day schedule and includes unrevised modules when the exam carries a matching course code. Look under Deadline clashes to prepare for a busy day further out. Check each proposal before accepting it.
- **Bloom assistant** uses local rules. Ask for a weekly plan, two hours of priorities, exam mode, GPA, clashes, or a missed DSA session. Include a course code when entering a score such as “I scored 42/50 in CAT 1”. The hosted app can read English exam screenshots with Tesseract. It needs the OCR files on first use. Verify the text and use one event per line. For a local file launcher, paste the text.
- **Focus** saves completed sessions with their subject. Return to Bloom after a background session to record it. Automatic rollover is opt-in and removes old times. The Sunday report in Focus and Insights includes the previous week for comparison.
- **Career** tracks problems, revisions, GSoC, applications, companies and resume links. The optional profile summaries require the Netlify function. Opening Career checks them once per day. Changes to public counts do not change personal goal counters.
- **Health** adds daily care, sleep patterns, workouts and routines. The period log stays in browser storage. It is omitted from backups and sync and cleared by logout. Other Health records are part of the planner.
- **Garden** has an album, seasonal backgrounds, dated letters and an annual recap. The dates hide letters in the interface. The saved planner and backups contain the text.

The disposable PostgreSQL test runs separately with `sh tests/database.sh` on macOS with PostgreSQL 16 tools available. It starts a temporary database with a private Unix socket and shuts it down on exit.
