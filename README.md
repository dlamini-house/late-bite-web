# Late Bite

Auckland Park overnight ordering and owner demo. Use fictional details. This project never accepts live orders, collects cards, authenticates users or sends messages. Each browser origin has its own dataset.

## Run on Node 24

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No keys required. The optional NEXT_TELEMETRY_DISABLED flag in .env.example disables Next.js telemetry. Demo mode is built in for every environment.

## Review the connected journey

1. Keep the demo clock at 22:10 SAST. Select a residence and start an order. A fictional customer is already signed in.
2. Add something from Stack House and Slice Society. Try a third restaurant, then add a snack. Compare the bag with and without Priority. Check the later slot, fee breakdown and entrance.
3. Confirm checkout. Simulate failure and retry, or choose success. Copy the receipt link.
4. Open Owner demo in another tab of the same browser and origin. Manage the new paid order, assign an active rider and advance through Delivered. The original receipt and My orders share these updates.
5. Try filters and CSV, edit stock and fees, or pause intake. Use the clock to review midnight and closed checkout. Reset demo in the footer restores the original data after confirmation.
6. Sign out under Account to explore simulated registration or sign back in as lwazi@example.com. Use test data only. Signing out clears the bag.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3101
```

With the server running and Google Chrome installed, run `npm run smoke` in another terminal. This uses an isolated headless profile, resets only that profile and puts screenshots in test-results. CI runs the first four checks.

## GitHub and Vercel handoff

There is no verified remote deployment. Confirm the authorised GitHub owner and Vercel team. Create a private late-bite-web repository from local main, push main and codex/ordering and verify their SHAs. Import that GitHub repository into Vercel with Next.js, root directory ., Node 24, npm ci and npm run build. Keep the standard Development, Preview and Production scopes. No secrets or paid upgrades required. Open a PR from codex/ordering to main and check the Ready preview commit against git rev-parse HEAD. Test the walkthrough on that preview before merging and checking the stable deployment. A different preview hostname starts with fresh data.

See [decisions and release gates](docs/decisions.md) and [story coverage](docs/coverage.md).
