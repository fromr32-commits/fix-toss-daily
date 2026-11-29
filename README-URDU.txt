FIX TOSS DAILY — Corrected frontend files

IMPORTANT:
1) Keep your existing config.js unchanged. It already contains your Supabase URL and anon/publishable key.
2) In GitHub, replace ONLY index.html, app.js, and style.css with the three files in this package.
3) Commit changes, wait for GitHub Pages to redeploy, then open the website and refresh.
4) Admin login uses the email/password created in Supabase Authentication > Users.
5) This frontend expects public.tosses columns: id, match_date, match_no, team_a, team_b, prediction, odds, result, published.
6) Admin permissions depend on the SQL policies and admin_users row you already created. If login works but save fails, copy the exact error text.
7) This is not a payment integration and does not verify Telegram identity. Do not advertise paid access as automated until payment/subscription backend is implemented.
