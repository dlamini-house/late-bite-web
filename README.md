# Late Bite

Auckland Park overnight ordering and owner demo. Use fictional details. This project never accepts live orders, collects cards, authenticates users or sends messages. Each browser origin has its own dataset.

## Run on Node 24

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No keys required. The optional NEXT_TELEMETRY_DISABLED flag in .env.example disables Next.js telemetry. Demo mode is built in for every environment.

## Beta walkthrough

Open /sign-in and choose Lwazi Mokoena (lwazi@example.com, PIN 2210). The other sample customers use the same test PIN. Each customer keeps a separate bag. Choose the Owner portal link to open /admin in another tab of this browser. Choose Late Bite Owner (owner@example.com, PIN 0600). These publicly displayed test credentials simulate role selection. They provide no security.

Keep the test clock at 22:10 SAST. Pick menu items and a residence, confirm checkout, then choose Place test order. Paystack is disconnected. The owner sees a new ticket, accepts it, assigns a rider and moves it through delivery. Keep the customer receipt open to see the updates. The owner can manage exceptions, stock, timing, fees, riders and CSV exports. Reset demo restores sample data.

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
