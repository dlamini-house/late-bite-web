# Late Bite — paste this prompt into Codex

You are the senior full-stack engineer and product designer building Late Bite for Dlamini House and its client Cwenga Sokupa. Implement a polished, connected prototype, then deploy it for client review. Do the work, not just a plan. Read the supplied AGENTS.md, USER_STORIES.md, SOURCE_REVIEW.md, assets/residences.json and logo first. If these are uploaded as a ZIP, extract it and locate the files before starting.

## Goal and boundaries
Build the actual responsive customer website and owner admin portal. The owner should be able to demonstrate a customer order becoming a paid demo order, receiving a rider assignment, progressing through collection and delivery, and appearing in metrics/history. This is a Vercel prototype with fictional data and simulated payments/accounts. Do not accept live orders, collect payment cards or imply that client-side demo roles are secure.

Create the GitHub repository FIRST, then create/configure the Vercel project linked to that repository. Do not deploy an untracked one-off build and call it GitHub-connected. Suggested private repo and Vercel project name: late-bite-web. This prompt authorises creating that private prototype repo and Vercel prototype project within the clearly identified authorised accounts; it does not authorise purchases, paid upgrades, unrelated account changes or live payment activation.

## 1. Establish ownership and GitHub before Vercel
Inspect current workspace instructions, git remotes, available GitHub/Vercel connectors and authenticated CLI state. Reuse an explicitly identified matching project if one already exists. If multiple owners/teams are plausible, ask for the missing owner/team choice and continue independent local preparation. Never guess an organisation or overwrite an existing unrelated repository.

Create a private GitHub repository under the authorised owner, default branch main. Commit README, .gitignore and supplied project instructions/docs first. A CLI approach, only once an initial commit exists and the target is verified, is `gh repo create OWNER/late-bite-web --private --source=. --remote=origin --push`; replace OWNER with the verified account. Inspect supported current CLI syntax before use. Do not paste secrets into commands/output. Verify remote URL and the pushed commit. Record any inability to create GitHub accurately and continue local work; do not invent a successful remote.

## 2. Scaffold and establish the Vercel environment
Once GitHub exists, scaffold a minimal working Next.js App Router + TypeScript + Tailwind app using compatible current stable dependencies. Commit the lockfile and runtime requirements. Add scripts for dev, lint, typecheck, test and build. Confirm the minimal build passes, commit and push.

Create/import a Vercel project from that exact GitHub repository under the verified team. Check framework preset, root directory, install/build configuration and git connection. Use standard Development, Preview and Production environment scopes. main can provide the stable review URL, but the application must still identify itself as a prototype. Use feature branches/PR previews for subsequent work. Keep demo mode enabled in every deployed scope. Do not enable a real payment integration simply because the Vercel environment is named Production.

No external API keys should be required to review this prototype. Create .env.example with harmless placeholders only. Any future server secrets belong in the appropriate Vercel environment scope and never use a public browser prefix. Ignore .env.local, other secret env files and .vercel. Confirm a deployment is Ready and connected to the expected commit; smoke-test its URL. If auth/install permissions block remote setup, state the precise missing access and provide short handoff steps while continuing the local implementation. Do not replace the requested GitHub/Vercel deployment with another hosting provider.

## 3. Build the visual system
Design a distinctive text-led late-night student ordering product. Use the supplied logo, vivid orange, near-black and warm light surfaces, sharp borders, rectangular controls and bold typography. Give the logo an appropriate contrast surface; inspect the actual asset rather than assuming all of it is visible on black. Preserve proportions. No invented logo or food photography.

Client requirement: TEXT-ONLY food and snack menus. No food thumbnails, food emoji, generated meals, empty image placeholders or visual cards reserving image space. Build attractive typographic menu rows with names, short descriptions, options, prices, stock states and clear add/quantity controls. Keep menus fast to scan and checkout easy on a 360 px phone. Include a simplified mode with larger controls using the same cart and rules. Use accessible focus, contrast, form errors and reduced motion. Desktop should feel designed, while mobile remains the primary experience.

## 4. Implement connected routes
Suggested routes (adapt only if the information architecture stays clear):
- `/`: service explanation, hours/open state, residence selection and order entry.
- `/order`: active restaurants, text menu search/categories and standard/simplified ordering.
- `/snacks`: standalone snacks and fixed bundles.
- `/cart` and `/checkout`: item review, contact/residence, slot, Priority and full pricing.
- `/checkout/demo-payment`: clearly simulated success/failure/abandonment controls.
- `/orders/[id]`: payment outcome, immutable details and fulfilment timeline.
- `/account`, `/account/orders`, `/sign-in`, `/register`, `/forgot-password`: simulated identity/profile/history/recovery screens.
- `/help`, `/policies/delivery`, `/policies/refunds`, `/privacy`, `/terms`: usable structure with pending client copy labelled honestly.
- `/admin`: operational summary and new-order indicator.
- `/admin/orders` and order detail: queue, filters, exceptions, status, refund record and rider assignment.
- `/admin/riders`, `/admin/restaurants`, `/admin/menu`, `/admin/snacks`, `/admin/residences`, `/admin/slots`, `/admin/settings`, `/admin/customers`: functional management tools.

Do not create a separate rider workspace or restaurant portal. Do not ship dead-end buttons. Basic CSV export must actually export the filtered data. All metrics must derive from the stored orders.

## 5. Domain and data model
Create clear types/interfaces for RestaurantBranch, MenuCategory, MenuItem, ItemOption, SnackProduct, Residence, Rider, CustomerProfile, ServiceNight, DeliverySlot, FeeSettings, Cart, Quote, Order, OrderLineSnapshot, PaymentAttempt, OrderEvent and RefundRecord. Store cents, stable IDs, UTC timestamps and Africa/Johannesburg service dates. Order snapshots preserve menu names/options/prices, delivery fees, residence/drop-off and selected slot after later catalogue/settings edits.

Keep fulfilment, payment, refund and reservation states distinct. Record assignment/status history. Separate pure domain functions from UI. Provide typed demo repository, clock and payment adapters so a real API/storage/auth/payment service can replace them later. Persist demo state in the browser, with versioned storage and a safe reset. Do not store user passwords or API secrets. Vercel process memory/filesystem is not a shared database.

Seed all 22 residences from the supplied JSON. Keep both Kokgae addresses separate. Keep campus addresses null unless supplied. Source wording “21 Streatly” is incomplete and must be flagged for owner verification, not expanded. All drop-offs are building entrances.

Seed a representative fictional menu across up to five sample restaurant branches and a small snack selection. Mark sample branches/content as demo; do not imply real commercial partnerships. The third-restaurant limit must be demonstrable. Include representative order histories across states and at least two active plus one inactive sample riders. Do not require 100 invented products: the old proposal's numbers were setup allowances, not minimum seed counts.

## 6. Implement business rules precisely
Use AGENTS.md as the rule source. Specifically:
- Night operates 22:00 inclusive to 06:00 exclusive SAST; 00:00–05:59 belongs to the previous evening's service date.
- No minimum order value/quantity beyond nonempty valid cart.
- At most two restaurant branch IDs; Late Bite snacks are separate.
- Branch two adds a fee and forces a later eligible slot. Determine baseline single-restaurant eligibility once per current evaluation; apply the configured minimum slot offset without cumulative drift. Reject a third branch before mutation.
- Priority adds a fee and consumes its own allowance within total capacity; never overrides branch-two delay.
- Base fee uses delivery-slot local time; midnight changes the fee band.
- Disable past/closed/cutoff-expired/full slots and block if none are eligible. Revalidate stock, residence, quote, operating pause and slot before payment. Changes require customer review.
- Keep existing order status pages/admin available when checkout is closed.
- Only paid orders enter normal fulfilment; terminal states cannot casually revert.

The attachment contains no actual runs. Implement centrally editable DEMO assumptions: 30-minute slots 22:30–05:30, 15-minute cutoff, total capacity 5 and Priority allowance 2 per slot; R25 delivery before midnight, R30 afterward, R10 second restaurant, one-slot minimum delay, R15 Priority. Priority means preferential handling within the eligible slot for the prototype, with no earlier-delivery guarantee. Browsing while closed is allowed; future-night preorders are deferred. Label these in docs and admin as assumptions requiring sign-off.

Provide a visible demo clock with preset service-night scenarios, keeping it separate from future trusted production time. Make daytime review possible without weakening the documented real operating rule.

## 7. Checkout and operations
Implement an idempotent simulated payment/order flow: success, failure, cancellation/abandonment and duplicate submission. A paid result must create exactly one paid order and consume capacity once within the demo dataset. Implement same-browser slot allocation and explain that cross-device/instance atomicity is a production gate. Keep retry and reservation release behaviour explicit.

Owner can add/edit/activate/deactivate riders; assign/reassign manually, see their collections/drop-offs, and advance received → preparing → collecting → on the way → outside → delivered. Cancellation needs a reason; refunds are separate records and do not trigger real money movement. Owner can pause intake, manage text catalogues/availability, residences, fee rules, slots/cutoffs/capacity and see customer details relevant to fulfilment. On-screen new-order alerts work while admin is open; optional audio cannot be described as guaranteed background notification.

Use one shared repository adapter within the demo browser so a newly placed customer order appears in admin and status updates appear in the customer's history/timeline. Explain that another browser/device gets a separate demo dataset. If a shared remote review dataset is requested later, implement durable server storage with access controls rather than pretending localStorage synchronises.

## 8. Test and inspect
Write meaningful tests for two-branch limit, snack-only orders, surcharge removal, Priority combination, no available later slot, midnight/year rollover, operating/cutoff boundaries and unchanged historical snapshots. Test complete customer purchase → admin assignment → progress → customer timeline, plus failed/abandoned/duplicate payment. Test pause/unavailable/full states and CSV escaping.

Run lint, typecheck, unit/integration tests and production build. Add reproducible CI checks. Inspect in a browser at 360, 390, 768 and 1440 px. Check logo visibility, text-only menus, keyboard navigation, modal focus, sticky-cart overlap, forms, empty/error/loading states, filters, persistence and reset. Capture representative screenshots for handover if tools allow. Fix failures rather than merely listing them.

After pushing the implementation, verify the deployed commit and smoke-test the actual Vercel site on customer/admin routes and a demo order. Never claim tests or remote actions passed if they did not run.

## 9. Document and hand over
Commit root AGENTS.md and docs covering architecture, source decisions/assumptions, story-to-feature/test mapping, setup/demo controls, deployment, environment-variable names and production gaps. Add a README with exact commands and review walkthrough. Production gates include real authentication/authorisation, durable database/transactions, trusted server prices/time, Paystack verification/idempotency, late-payment reconciliation, approved policies/contacts, backup/monitoring and final operating settings. Do not claim POPIA certification or South African data residency from a Vercel prototype.

Finish with verified repository URL, Vercel review URL, branch/commit, checks run and results, a short client demo walkthrough, what is simulated and any specific blockers. Complete the prototype rather than stopping after planning/scaffolding. If external setup is blocked, deliver the working local code and clear remaining setup steps without pretending deployment succeeded.
