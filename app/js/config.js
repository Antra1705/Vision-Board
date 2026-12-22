/* Accounts and syncing. Fill in both values from your Supabase project (Settings > API Keys).
   The publishable key is meant to be public. Never put the secret key here.
   Set emails to true only after adding your own email sender in Supabase, so "Forgot password" can work. */
const CLOUD = {
  url: process.env.BLOOM_SUPABASE_URL || '', // https://yourproject.supabase.co
  key: process.env.BLOOM_PUBLISHABLE_KEY || '', // sb_publishable_...
  pushKey: process.env.BLOOM_PUSH_PUBLIC || '', // Public VAPID key, or set BLOOM_PUSH_PUBLIC at build time.
  emails: false,
};

export { CLOUD };
