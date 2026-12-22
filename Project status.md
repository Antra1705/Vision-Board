# Bloom project status

The React planner runs in a browser and as an installable progressive web app. GitHub pushes to `main` trigger Netlify production builds.

## Included

- Home and Insights with live progress, water tracking and scrollable upcoming dates
- Goals, habits, calendar, college dates, study sessions and grade planning
- Vision board, focus sessions, career tracking, health, journal and activity history
- Offline storage, backup and restore, optional Supabase accounts and two-way sync
- Scheduled notifications, shared lists and a Scriptable widget

## Release checks

Netlify runs the non-browser tests before each build. Run `npm test` from `app` for the full browser suite. See [development and deployment](app/README.md) and [account and phone setup](Set%20up%20accounts%20and%20phones.md).

After an update, check that the production deploy references the expected commit and that the installed app can sync and reopen offline. Notification permissions and delivery need verification on each device.
