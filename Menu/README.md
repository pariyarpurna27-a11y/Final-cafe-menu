# Cafe Menu — Customer Menu and Owner PWA

## Routes
- Customer menu: `/` (redirects to `customer.html`) or `/customer.html`
- Owner dashboard: `/owner.html`

## Deploy on Vercel
Upload/commit the contents of this folder to the root of the existing GitHub repository connected to Vercel. Keep the existing project settings and deploy from the same branch.

## Install the owner dashboard on Android
1. Open `https://YOUR-DOMAIN/owner.html` in Chrome.
2. Use Chrome menu → Install app (or Add to Home screen).

## Database (Supabase)
Menu, tables, orders, waiter calls and finance records are stored in Supabase, so they are shared between devices.

1. Run `cafe-schema.sql` once in the Supabase SQL Editor.
2. Add the owner under Authentication > Users, then insert that user into `public.owners`.
3. Put your Project URL and publishable (anon) key in `supabase.js`. Never put the secret or service_role key there.

Payment buttons only tell the owner how the customer wants to pay. The owner checks the money and presses **Mark Paid**.

On a new database, open the **Menu** tab and press **load the demo menu**, or add your own dishes. Demo photos are in `assets/demo-menu/`.

## Customer greetings
Customer greetings follow the device's local time and use an offline schedule in `customer.html` for recurring occasions such as New Year, Valentine's Day, Maghe Sankranti, Nepali New Year, and Christmas. This schedule does not sync with Google; dates for festivals that move each year should be updated in the schedule when confirmed.
update
