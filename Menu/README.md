# Cafe Menu — Customer Menu and Owner PWA

## Routes
- Customer menu: `/` (redirects to `customer.html`) or `/customer.html`
- Owner dashboard: `/owner.html`

## Deploy on Vercel
Upload/commit the contents of this folder to the root of the existing GitHub repository connected to Vercel. Keep the existing project settings and deploy from the same branch.

## Install the owner dashboard on Android
1. Open `https://YOUR-DOMAIN/owner.html` in Chrome.
2. Use Chrome menu → Install app (or Add to Home screen).

## Important limitation
The current customer and owner pages store data in browser `localStorage`. That storage is local to each browser/device; it is not a shared online database. Customer orders or owner changes will not automatically synchronize between different phones until a shared backend/database is added.

## Waiter requests and payments
Customer **Call a waiter** requests appear under **Live Orders** in the owner dashboard and can be marked handled. Payment buttons record the selected payment method in the local order ledger; they do not process or verify a real payment. Verify payment separately and add a payment provider before using this as a live payment system.

## Owner sign-in
The first visit to `owner.html` asks you to create an owner username and password. Use **Create another account** on the sign-in screen to add more owners; each username has its own menu, orders, tables, bills, reset PIN, and finance records. The username and salted password hash are saved in that browser. The active owner stays signed in across reloads and browser restarts until **Logout** is selected; the last username is filled in for the next sign-in. Existing single-owner credentials and cafe data are kept as the default account when upgrading.

These accounts are local to this browser, not online accounts. They are a convenience gate, not strong authentication, and they do not synchronize between devices. Do not reuse an important password.

## Tables and QR codes
On the owner dashboard, open **Tables & QR** and select **Add Table** to create the next table number. A QR code and downloadable PNG are generated for each table. Each QR link identifies both the active owner account and table. QR creation uses a library loaded from CDNJS, so the owner dashboard needs an internet connection when generating codes.

The QR code identifies the business and table, but does not sync menu items or orders between phones. Those remain in browser-local storage and need a shared backend to work across devices.

## Reset the owner dashboard
Use **Reset Dashboard** on `owner.html` to remove the menu, orders, bills, alerts, and finance records stored in that browser. The first reset attempt asks you to create a numeric PIN; later attempts require that PIN and a separate confirmation. The PIN remains configured after a reset. It is stored as a salted hash, but this static browser-only app does not provide strong authentication against someone who can inspect or edit the page or browser storage.

## Demo menu
The first time an account opens with no saved menu, the owner dashboard automatically loads 20 sample dishes in each category: Starters, Mains, Drinks, and Desserts. Each sample dish uses a matching photo stored locally in `assets/demo-menu/`. Most photos are from Unsplash under its [license](https://unsplash.com/license). The Rasmalai photo, “Rasmalai Secretlondon 09,” is by Secretlondon under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) ([source](https://commons.wikimedia.org/w/index.php?curid=7162666)); its credit is also shown with the dish in both dashboards. The Fruit Custard photo by Bigul Malayi and Coconut Pudding photo by Swetha B Chandran are [CC0](https://creativecommons.org/publicdomain/zero/1.0/). After a reset, the menu stays empty and items can be added from the Menu tab. Existing menu items are never overwritten.

## Customer greetings
Customer greetings follow the device's local time and use an offline schedule in `customer.html` for recurring occasions such as New Year, Valentine's Day, Maghe Sankranti, Nepali New Year, and Christmas. This schedule does not sync with Google; dates for festivals that move each year should be updated in the schedule when confirmed.
