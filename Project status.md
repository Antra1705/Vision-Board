# Bloom: what is done and what is left

Last updated: 21 December 2026

**In short:** the app is built and works on this laptop. Accounts, syncing between devices and the phone apps are built too, but they start working only after the set-up below.

## Left to do

### 1. Switch on accounts and phones

Do these in order. Each step is explained in `Set up accounts and phones.md`.

- [ ] Create a free Supabase project
- [ ] Run `server/supabase.sql` in its SQL Editor
- [ ] Turn off **Confirm email**
- [ ] Paste the project URL and publishable key into `app/js/config.js`
- [ ] Open Bloom on this laptop and create your account, so your progress is saved to it
- [ ] Check that the menu says **Saved to your account**
- [ ] Put the `app` folder on Netlify (only that folder)
- [ ] Install it on the iPhone from Safari and log in
- [ ] Tick something on the phone and check that it appears on the laptop
- [ ] Ask your friend to install it on Android from Chrome and create his own account
- [ ] Tell him that whoever owns the database can technically open the saved data
- [ ] Turn off new sign-ups once you have both joined

### 2. Steps from the iPhone

- [ ] Make the Shortcut, following **Health > How to set it up**
- [ ] Set it to run by itself every evening
- [ ] Connect the steps file on the laptop
- [ ] Enter your Move goal

### 3. Fill in your planner

- [ ] Add quiz dates when they are announced
- [ ] Add the date of each exam paper and lab exam when the timetable is out
- [ ] Add submissions for the courses listed under **College > No dates yet**
- [ ] Decide whether to move the GSoC target of 4 merged pull requests from 14 March to 5 March, before the second exams
- [ ] Add your own photos to the vision board
- [ ] Download a first backup

### 4. Not tested yet

These passed only with simulated phones or a stand-in, so watch them the first time.

- [ ] Logging in with the real Supabase
- [ ] A real iPhone and Safari
- [ ] A real Android phone
- [ ] The iPhone Shortcut
- [ ] The website once it is online

### 5. Optional, for later

- [ ] "Forgot password" emails. These need your own email sender in Supabase, then `emails: true` in `config.js`
- [ ] Listing Bloom in the App Store and Play Store. This would be a separate project with paid developer accounts
- [ ] Reading steps automatically on Android. This needs a store-style app, because websites are not allowed to
- [ ] Saving the automatic tests in this folder. They were run from a temporary folder and are not included here

## Done

### Planner

- [x] Home, Vision board, Goals, College, Habits, Today, Week, Month, Money, Health, Bucket list, Journal, Achievements, Insights and Settings
- [x] A "Hard day" page for low days
- [x] Goals that move forward when you tick habits, tasks and steps. Progress is never made up
- [x] Small versions of habits, rest days, and one missed day never breaking your rhythm
- [x] Your goals, habits, timetable, assignments and academic calendar loaded into your own copy
- [x] Backup and restore

### Health

- [x] A glass of water that fills as you drink, with your own goal and glass size
- [x] Steps, distance and Move ring from an iPhone steps file
- [x] The walking habit ticks itself at 3 km
- [x] Steps typed in by hand for Android
- [x] Charts for the last 30 days, and a photo diary

### Look and movement

- [x] Sakura design in light and dark
- [x] Moving sky, clouds and hills, with drifting petals
- [x] A swaying tree that follows the time of day, and a branch where each goal is a blossom
- [x] Vision board pictures that open to show real progress
- [x] Animations that pause when the page is idle, and turn off for people who prefer less movement

### Accounts and syncing (built, waiting for set-up)

- [x] Sign up, log in, log out, change password, delete account
- [x] Syncing between devices, including changes made offline on both
- [x] Database rules that keep each person's planner separate
- [x] A fresh, empty start for new people

### Customising

- [x] Colours, headings and what drifts past
- [x] Page names, order and which pages show
- [x] Home cards, health trackers, journal questions, goal areas and currency

### App and safety

- [x] Can be installed on iPhone, Android and computers
- [x] Works offline after the first visit
- [x] No personal details inside the `app` folder
- [x] A `.gitignore` that keeps private files out of Git
- [x] 1,032 automatic checks passed in Chrome on 21 December 2026

## What each file is for

| File or folder | What it is | Share it? |
|---|---|---|
| `app/` | The website and app | Yes, this is what goes online |
| `server/supabase.sql` | The database set-up | Yes |
| `Set up accounts and phones.md` | Set-up steps | Yes |
| `Project status.md` | This list | Yes |
| `.gitignore` | Tells Git what to leave out | Yes |
| `private/` | Your plan, your dates and `Open my Bloom.html` | **No** |
| `My 2027 Plan.md` | Your written plan | **No** |
| `previews/` | An early design preview | No need |
