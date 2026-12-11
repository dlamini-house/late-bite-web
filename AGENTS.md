# Late Bite — project instructions

## Purpose and authority
Build Late Bite, a mobile-first overnight food and snack ordering website for Cwenga Sokupa, delivered by Dlamini House. The initial operating area is Auckland Park student residences, South Africa. Late Bite purchases, collects and delivers orders itself; restaurants do not receive integrated orders.

These instructions govern the prototype and preserve the agreed MVP boundaries. Follow current user instructions first, then the latest attached design/residence notes, then the dated proposal and retrieved history. Document conflicts and assumptions in docs/decisions.md. Do not silently convert suggestions into client decisions. The current task is a reviewable prototype on Vercel, with GitHub created first. Production infrastructure is a later decision.

## Confirmed product rules
- Use the name “Late Bite”, never “Late Bites”. Customer currency is ZAR, formatted en-ZA. Store money as integer cents.
- Operating hours: 22:00–06:00, Africa/Johannesburg. Treat each night as one service date spanning midnight. Do not use browser or server local timezone for business rules.
- No minimum order value or minimum quantity beyond a valid nonempty basket. One available item may be purchased.
- Maximum two distinct restaurant branches per order. Reject a third without altering the existing cart. Late Bite snacks can be bought alone or added to the same delivery; model them separately from restaurant branches.
- Adding a second restaurant adds a surcharge and moves the delivery to a later eligible slot. Show both changes before payment. Removing that restaurant recalculates both. Priority does not bypass this rule.
- Priority Delivery is optional, paid and capacity dependent. Never promise instant delivery or an exact delivery time unsupported by operations.
- Coverage is an owner-managed residence list, with drop-off at the building entrance. Seed all 22 attached entries; preserve the two Kokgae addresses as separate stops. Missing addresses stay missing, with a verification flag. Do not guess coordinates or expand “21 Streatly”.
- Owner can maintain restaurant/menu/snack availability, prices, residences, delivery slots/cutoffs/capacity, fees, order progress and riders, including manual assignment/reassignment.
- Order progress: received → preparing → collecting → on the way → outside → delivered. Cancellation is a separate terminal branch with a recorded reason. Payment and refund states are separate from fulfilment.
- Rider management means records, active status and manual assignments. It does not include rider accounts or an app.
- Customers have account screens, saved contact/residence details, history, confirmation and order status. Implement simulated identities for the prototype only.

## Visual direction — latest notes override older imagery requirements
Mobile first. Sharp lines, bold typography, boxy composition, rectangular buttons, strong borders and a confident editorial hierarchy. Use near-black, warm light surfaces and the supplied vivid orange logo accent; choose accessible foreground/background pairs. Avoid rounded pill-heavy generic delivery-app styling.

Menus are TEXT ONLY: names, descriptions, options, prices and availability. No food photos, generated food images, burger/ice-cream thumbnails, decorative food emoji or image placeholders in food/snack listings. Text density and hierarchy must carry the design. Apply this to the simplified ordering view too.

Use the supplied logo as an asset, preserve its proportions and inspect legibility on its intended background. The black lettering can disappear against dark surfaces: use an appropriate light logo surface or another supplied approved variant. Do not redraw, recolour or invent a logo. Provide accessible alt text. Keep layouts functional at 360 px; touch targets at least 44 px; visible keyboard focus, labelled inputs, inline errors and semantic controls. Never rely on colour alone. Respect reduced motion.

## Prototype architecture — implementation choices, not signed client decisions
Use a current stable Next.js App Router + TypeScript application and Tailwind CSS with a committed lockfile. Use compatible stable packages and the runtime supported by Vercel; verify current official documentation when configuring deployment. Keep dependencies modest.

Organise domain logic independently from React: catalog, pricing, service calendar, slot eligibility, orders, payments and rider assignment. Use typed repository interfaces with a deterministic demo implementation. Local browser persistence is acceptable for this prototype only; explain that it cannot synchronise different devices or enforce concurrency. Avoid writing mutable application data to Vercel filesystem or relying on process memory for shared persistence.

Use explicit demo mode and a persistent “Prototype — no real orders or payments” notice. Simulate customer/admin roles, checkout outcomes and operational time. Never label role switching or localStorage as secure authentication. Keep all demo data fictional. Do not collect real card data, send messages, charge money or activate live gateway keys. Provide a reset-demo control and a demo clock so daytime reviewers can exercise overnight flows. Keep demo clock isolated from the real clock used by a future production adapter.

For a later functional beta, implement server-side authorisation, durable storage, server-authoritative prices/eligibility, transactional expiring slot reservations, idempotent order/payment processing and verified Paystack payments. These are release gates, not claims about the local prototype. No production database provider or data location is approved by this pack. Google Cloud was previously preferred; Vercel is currently for prototyping.

## Rules that remain unconfirmed
The residence attachment has no run timetable, capacities or cutoffs. Restaurant partners, real menus, final fees, second-restaurant delay, Priority timing/capacity, late-payment policy, unavailable-item policy, cancellations/refunds, client contacts and legal wording are unconfirmed.

Use clearly labelled editable demo values, recorded centrally. Suggested demo-only choices: 30-minute slots from 22:30 through 05:30, 15-minute cutoff, 5 orders per slot, one-slot minimum second-restaurant delay, R25 base before midnight/R30 from midnight, R10 second-restaurant fee, R15 Priority fee, 2 Priority places within the 5 total places. Priority flags handling within the selected eligible slot and makes no earlier-slot guarantee. These values are assumptions, not extracted run settings or approved tariffs. Fees use selected delivery-slot local time. At 00:00 the after-midnight fee applies.

Define the second-restaurant delay relative to the earliest eligible single-restaurant slot at the same evaluation time. Require at least one configured slot position later, then find an open eligible slot. If none exists, block payment and explain alternatives. Do not repeatedly add a delay on rerenders or cart edits. Preserve a customer's later chosen slot if it remains eligible. Revalidate at checkout; never silently charge for a changed slot or price.

The prototype treats orders as immediate-night orders: browsing remains available while closed but checkout is closed outside [22:00,06:00). Last demo slot 05:30. Future-night preorders are not approved. Record this as an assumption. At 06:00 checkout closes; an existing order can still be viewed/managed.

## Scope boundaries
Include customer site, owner portal, snacks, simplified ordering, basic gross-order metrics and CSV export. Do not introduce native apps, live GPS/maps, automated route optimisation/dispatch, restaurant portals/integrations, rider logins, payroll, commissions, custom batch names, multi-town support, accounting/profitability reports, loyalty or AI features.

Paystack hosted checkout is the proposed production gateway; prototype uses a payment adapter simulator. Cancellation/refund status can be recorded by the owner; actual refunds are initiated in the payment-provider dashboard in the MVP. Do not implement automatic refunds as an assumed requirement. Browser dashboard alerts are best effort while open, never guaranteed background messaging.

## Engineering and acceptance
Read USER_STORIES.md and BUILD_PROMPT.md before implementation. Build working connected flows; avoid dead buttons, fabricated metrics and static admin screens. Derive dashboard counts from demo orders. Snapshot ordered names/prices/fees/slot/residence so later settings changes do not rewrite history. Persist timestamps in UTC with service-date metadata and display in Africa/Johannesburg.

Validate inputs and handle empty/loading/error/closed/sold-out/full-slot/failed-payment states. Never trust browser totals in a later server implementation. No secrets in code, browser bundles, logs or commits; commit .env.example names with harmless placeholders only. Ignore local env files and .vercel. Sanitize spreadsheet formula prefixes in CSV exports.

Add meaningful unit tests for time boundaries, pricing, branch limits and slot eligibility; integration or browser tests for the full purchase/admin journey and failures. Run lint, typecheck, tests and production build. Inspect mobile and desktop in a browser. Document what passed, what is simulated and what is blocked. Use npm scripts and CI so reviewers can reproduce checks.

## GitHub then Vercel
Create a private repository named late-bite-web under the authenticated authorised owner (or reuse an explicitly identified matching repository). Never overwrite an unrelated repository. Establish main, README, .gitignore and an initial commit; push and verify remote URL before creating/linking the Vercel project. Then scaffold a minimal app, push it and import that GitHub repository into Vercel, verifying the actual Git integration. Work on feature branches with preview deployments; main's Vercel Production environment still hosts a prototype, not a live operational service. Use standard Development/Preview/Production environments; no paid custom environments required.

Check available GitHub/Vercel tools and authenticated CLI access. If identity/team is ambiguous, ask only for that missing choice. If credentials or permissions block remote setup, finish all independent local work, report the exact blocked step and supply concise handoff instructions. Never invent repo/deployment URLs or claim success for a local scaffold. Avoid paid upgrades, domain purchases and live production activation without explicit authorisation.
