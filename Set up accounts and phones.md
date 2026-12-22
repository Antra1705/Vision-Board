# Set up Bloom on the web and phone

Bloom can run entirely on one device or sync a planner across devices using Supabase. Each installation has its own database and site address.

## Set up a deployment

1. Create a Supabase project and run [the schema](server/supabase.sql) in the SQL editor. Keep email confirmation enabled and set the Auth site URL and allowed redirects to your own HTTPS address. Configure an email provider if people outside your project team will sign up.
2. Connect Netlify to your repository with `main` as the production branch. Keep the repository root as the base directory. The [Netlify configuration](netlify.toml) defines the build, publish and function paths.
3. Configure the production environment in Netlify. The browser receives `BLOOM_SUPABASE_URL`, `BLOOM_PUBLISHABLE_KEY` and `BLOOM_PUSH_PUBLIC`. The publishable key must begin with `sb_publishable_`.
4. For background reminders, generate a VAPID key pair using the installed web-push library. Keep the key pair stable. Add `BLOOM_PUSH_CONTACT` and store `BLOOM_PUSH_PRIVATE` and `BLOOM_SERVICE_KEY` as Netlify production secrets. These last two values must stay out of the browser and repository.
5. Push to `main` and check the resulting production deployment. Confirm that Netlify lists the reminder function with its five-minute schedule. Rebuild after changing production settings.

## Move your planner

In the browser with the latest data, choose **Settings → Download backup**. Open the new address, select **open a plan file**, and choose the backup. Then select **Settings → Create account**, confirm your email and check for **Saved to your account**. Sign in to that account on the other device. Keep your backup private.

A restore replaces the current plan across connected devices. Save a backup before restoring. Period logs remain on the original device. The password reset feature requires an email provider and is disabled by default.

## Install on your phone

- On iPhone, open the Netlify address in Safari, sign in to Netlify if prompted, then tap **Share → Add to Home Screen**. Open the new icon and **Log in** with your Bloom account.
- On Android, open the Netlify address in Chrome, choose **Install app** or **Add to Home screen**, then sign in to the same account.
- Check that your planner appears. Add a glass of water and confirm it reaches the other device using **Settings → Sync now**. Keep the original backup until you verify your data. An old Home Screen icon still opens the old address.
- Offline edits sync after reconnecting. The iPhone steps Shortcut is described under **Health → How to set it up**.

## Reminders

In **Reminders**, choose **Enable device alerts** on each phone and allow notifications. On iPhone use the installed app. See [WebKit’s guide](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). The scheduled function checks every five minutes. To test a one-hour warning, add a quiz 65 minutes ahead, wait for sync and close the app. Check for the reminder in about 5–10 minutes. Remove the test entry. Re-enable alerts after changing time zones.

## Shared bucket list, public profiles and widget

The shared list and widget need an active account and an internet connection. Your private backup covers your planner. The shared list is separate.

1. In **Bucket list → Our shared bucket list**, create a single-use invitation. Give the code privately to the other person. It expires in 24 hours. They sign into their own account and select **Join with code**. Refresh to see changes. Either person can delete the shared list for both accounts. Deleting either account removes the shared list.
2. On the Netlify deployment, open **Career → Connect or refresh**. Enter only the public usernames you wish to check. The function retrieves public merged PRs and LeetCode totals. Service restrictions or rate limits can interrupt refresh. Manual records remain available. A static ZIP upload has no server functions.
3. For the iPhone widget, install Scriptable. Download **Bloom.js** in **Settings → iPhone Home Screen widget**, then add its contents as a script called **Bloom**. Create the widget key in Bloom on the HTTPS site. Run the script once in Scriptable and paste the private setup text. Add a medium Scriptable widget to the Home Screen, then edit it and choose **Bloom**. iOS decides the actual refresh time.
4. Keep the setup text private. It grants read access to water, daily totals and two upcoming deadline titles and dates. Use **Revoke widget access** in Settings to disable it. Replacing a key also invalidates its predecessor. The widget uses the time zone at pairing.
