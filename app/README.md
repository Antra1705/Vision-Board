# Bloom

A private yearly planner that works as a website and as an app on iPhone, Android and computers. Plain HTML, CSS and JavaScript, with no build step. Accounts and syncing are optional and use Supabase.

## Run it

Open `index.html`, or serve the folder:

    npx serve .

## Deploy it

**Publish this `app` folder only.** Your plan and backup files hold personal details, so never add them here or commit them.

- **Vercel:** run `npx vercel` inside this folder. Choose "Other" as the framework and leave the build command empty.
- **GitHub Pages:** push the contents of this folder to a repository, then turn on Pages for the main branch.

Then open the site, choose **Open my plan or backup**, and pick your plan file. On a phone, use **Add to Home Screen** first and load the file from inside the installed app.

## Accounts and syncing

Run `server/supabase.sql` in a Supabase project, then put its URL and publishable key in `js/config.js`. With those empty, Bloom works on one device without accounts.

- The planner is always saved on the device first (localStorage, photos in IndexedDB), so it works offline.
- When logged in, changes are merged item by item with the copy in the account (`merge3` in `js/store.js`).
- Row level security means each account can reach only its own rows.
- `connect-src` in `index.html` allows only `*.supabase.co`. Change it if you use another address.

## Where things live

| File | What it does |
|---|---|
| `js/store.js` | Saved data and every calculated number |
| `js/config.js` | Address and public key of the account database |
| `js/cloud.js` | Accounts and syncing |
| `js/look.js` | Each person's own colours |
| `js/pages.js` | One function per page |
| `js/actions.js` | What each button does |
| `js/art.js` | Illustrations and icons |
| `js/water.js` | The glass of water |
| `js/motion.js` | Drifting petals, tilting pictures, counting numbers |
| `js/sync.js` | Steps, distance and Move from an iPhone Shortcut |
| `js/ui.js` | Forms, charts, messages, petals |
| `css/app.css` | Colours at the top, then layout |

After changing files, raise the number in `CACHE` in `sw.js`.
