/* Fill these in from Supabase → Project Settings → API.
   The "anon public" key is meant to be in web pages; your data stays private
   because the database only lets your signed-in account read or write. */
window.OUR_DIARY = {
  supabaseUrl: 'YOUR-PROJECT-URL',          // e.g. https://abcdefgh.supabase.co
  supabaseKey: 'YOUR-ANON-PUBLIC-KEY',      // the long "anon public" key
  email: '',                                // optional: pre-fills the sign-in email
  site: 'https://poddarmanan.github.io/our-little-world-updates',                                 // optional: your website link, so the Android app can find updates
  setup: true                               // if left blank, the app asks for these on first open
};
