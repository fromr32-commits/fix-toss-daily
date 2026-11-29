# FIX TOSS DAILY — Mini App frontend starter

Mobile-first Black & Gold frontend preview.

## Included
- Two daily match cards with team names, prediction placeholder and 1.95 display odds
- Results placeholder
- $20 / 30-day membership information
- Responsive Android-friendly layout

## Important
This is a frontend preview only. It does NOT yet authenticate Telegram users, process payments, store toss records, or grant membership. Sample teams are placeholders, not real fixtures or predictions. Do not collect payments using this preview.

## Upload from Android
1. Open https://github.com/fromr32-commits/fix-toss-daily
2. Tap Add file → Upload files.
3. Upload index.html, style.css, app.js and README.md.
4. Commit to the main branch.

## Production work still required
- HTTPS hosting and Telegram Mini Apps integration
- Backend verification of Telegram initData
- Database for matches, predictions, results, payments and expiry
- Telegram Stars checkout for digital memberships sold inside Telegram
- Separate compliant external payment workflow; get provider approval for the business category
- Server-side admin authorization (never trust a client-side ID check)
- Public channels cannot restrict joining; keep paid-only information behind authenticated membership checks inside the app

Bot: @Fixtoss
Public channel: verify exact public username before publishing
Admin Telegram ID supplied: 8369907030
Membership target: $20 / 30 days
