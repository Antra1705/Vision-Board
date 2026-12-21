# Set up accounts and phones

You do this once. It takes two free websites: Supabase stores the accounts, and Netlify puts Bloom online.

## 1. Make the account database (Supabase)

1. Go to supabase.com, sign up, and choose **New project**. Pick the region closest to you, and save the database password it gives you.
2. Open **SQL Editor**, paste everything from `server/supabase.sql`, and press **Run**.
3. Open **Authentication > Sign In / Providers > Email** and turn off **Confirm email**. Supabase's free email sender only writes to people on your own project, so a friend would never get the confirmation.
4. Open **Settings > API Keys**. You need two things: the **Project URL** (it ends in `.supabase.co`) and the **publishable key** (it starts with `sb_publishable_`).
5. Open `app/js/config.js` and paste them between the quotes:

       url: 'https://yourproject.supabase.co',
       key: 'sb_publishable_...',

The publishable key is safe to be public. Never use the **secret** key here.

## 2. Save your progress to your account

1. On your laptop, open Bloom the way you do now.
2. Go to **Settings > Create account**. Everything you already have is saved to it.
3. Wait until the menu says **Saved to your account**.

## 3. Put Bloom online (Netlify)

1. Go to app.netlify.com/drop and sign up.
2. Drag the `app` folder onto the page. **Only the `app` folder**, because `private` holds your own plan.
3. You get a web address. You can change its name in the site settings.

When something in `app` changes later, open the site in Netlify, go to **Deploys**, and drag the folder there again.

## 4. Phones

- **iPhone:** open the address in Safari, tap **Share > Add to Home Screen**, open Bloom from the new icon and log in there.
- **Android:** open the address in Chrome, tap the three dots, then **Install app**. Open it and choose **Create account** to start fresh.

After you have both joined, go back to **Authentication > Sign In / Providers** and turn off **Allow new users to sign up**, so strangers cannot use your database.

## Good to know

- **Passwords:** there is no "Forgot password" until you add your own email sender in Supabase and set `emails: true` in `config.js`. Save your passwords.
- **Privacy:** in Bloom, each person sees only their own planner. Whoever owns the Supabase project can technically open the stored data, so tell your friend that.
- **Offline:** Bloom works without internet and catches up when it is back.
- **Long breaks:** Supabase pauses free projects that nobody uses for about a week. Your data stays, and you restart it from the Supabase website.
- **Steps:** on iPhone they come from the Shortcut in **Health > How to set it up**. On Android they are typed in, because Android does not let websites read them.
