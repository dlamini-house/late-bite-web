# Late Bite

Auckland Park overnight ordering and owner demo. Use fictional details. This project never accepts live orders, collects cards, authenticates users or sends messages. Each browser origin has its own dataset.

## Run on Node 24

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No keys required. The optional NEXT_TELEMETRY_DISABLED flag in .env.example disables Next.js telemetry. Demo mode is built in for every environment.

## Beta walkthrough

Open /sign-in and choose Lwazi Mokoena (lwazi@example.com, password student2027). The other sample customers use the same password. Each customer keeps a separate bag. New customers can create an account at /register, which asks for a residence, and reset a password at /forgot-password. The reset link appears in an on-screen demo inbox and works once within 30 minutes. No email is sent.

Choose the Owner portal link to open /admin in another tab of this browser. Sign in as the owner, Cwenga Sokupa (owner@example.com, password owner2027) or the staff user Sipho Ops (ops@example.com, password staff2027). Staff see only orders assigned to them and the catalogue tabs. They cannot assign or cancel orders, or open Drivers, Slots, Settings, Customers or Team. The owner can add admin users under Team, switch customers off under Customers, and add or edit stores, drivers, menu items, prices and drink choices.

## Delivery flow

Only the owner assigns orders, to any driver or team member, or to himself with Assign to me. Each admin user has a linked driver record. Every order gets a short sequential number (LB-1041, LB-1042, ...) shown to the customer, on tickets, receipts and in the CSV. The order moves Received → Preparing → Collecting → On the way (recorded as the pickup time) → Outside → Delivered. Only the person assigned can mark it delivered. The owner marks it delivered for drivers who have no login. Completed lists delivered orders with who delivered them and when. Customers see who has their order, when it was picked up, a stage-based location (for example "collecting at KFC Brixton" or "on the way to your residence") and their in-progress, completed and cancelled orders. Live GPS tracking is out of scope for the MVP. The demo clock does not tick, so every event in one session shows the same time.

Passwords are stored in the browser as a non-cryptographic demo hash. These publicly displayed test credentials simulate accounts and roles. They provide no security.

## Menus

KFC Brixton and McDonald's Auckland Park use the price lists Late Bite supplied on 11 December 2026 (lib/menus.ts). Prices are copied exactly. Where a price is missing or cut off on the list, the item or option shows Price TBC and cannot be ordered until the owner enters a price. Admin Menu has a Missing prices filter. KFC meals ask for a drink: Coke Zero is free and Coke, Fanta or Sprite adds R3,50. Stack House, Slice Society, Braai Corner and Wok After Dark remain fictional sample outlets. Partner status and brand-use permission are not confirmed.

Delivery is R25 for slots before midnight and R30 from midnight. Priority Delivery adds R45 on top.

The site follows the real Africa/Johannesburg time by default, so it shows Closed and blocks checkout outside 22:00–06:00 SAST. To demo night ordering during the day, pick a "Test" time such as Test 22:10 SAST in the clock menu at the top. The bar turns orange and the home page says Test clock while it is on. Choose Real time (SAST) to switch it off. The choice is saved in this browser only. Pick menu items and a residence, confirm checkout, then choose Place test order. Paystack is disconnected. The owner sees a new ticket, accepts it, assigns a rider and moves it through delivery. Keep the customer receipt open to see the updates. The owner can manage exceptions, stock, timing, fees, riders and CSV exports. Reset demo restores sample data.

Tabs on the same origin share localStorage. Session identity lives in sessionStorage. Other browsers and devices do not share orders. Never enter real personal details. Real deployment requires a server database, authorization, trusted pricing and time, atomic bookings and verified Paystack transactions.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3102
```

With the server running and Google Chrome installed, run `npm run smoke` in another terminal. This uses an isolated headless profile, resets only that profile and puts screenshots in test-results. CI runs the first four checks.

## Deployment

The public dlamini-house/late-bite-web repository connects main to the DH Vercel project late-bite-web. Run npm run smoke with BETA_URL set to the HTTPS origin to verify a deployment using isolated test profiles.
