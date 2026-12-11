# Late Bite — comprehensive user stories

Prepared 11 December 2026. Read AGENTS.md for confirmed rules, source precedence, assumptions and scope. Acceptance criteria below define prototype behaviour; criteria explicitly marked production gates must not be claimed complete by a local-storage simulation.

Priority: all stories are MVP coverage. P03/P04 production enforcement, real identity/recovery and real outbound communication are deferred integration gates for the functional beta. Suggested build order: Q03 foundation → C01–C12 → C13–C15 → P01–P02 → O01–O04 → A01–A16 → Q01–Q04 verification.

## Customer discovery

### C01 — Understand the service

As a student, I want to understand coverage, opening hours and entrance drop-off before ordering.

Acceptance criteria: Home shows Late Bite, Auckland Park coverage, 22:00–06:00 SAST, how ordering works and a clear order action. Open/closed status uses the configured service clock. No unsupported claims of restaurant partnerships or instant delivery.

### C02 — Choose a residence

As a customer, I want to select my residence so I can receive an eligible delivery.

Acceptance criteria: Search all 22 supplied stops by name/address and group on/off campus. The two Kokgae locations are distinguishable. Only active entries can be selected. Entrance drop-off is explicit; instructions cannot substitute an unsupported address. Incomplete source addresses remain visibly unverified in admin.

### C03 — Browse text menus

As a customer, I want clear text menus that are easy to use on my phone.

Acceptance criteria: Available restaurants and menu categories show names, descriptions, ZAR prices, options and availability with no food images or placeholders. Search/filter returns a useful no-results state. Closed outlets and sold-out items cannot be added.

### C04 — Use simplified ordering

As a customer, I want a simpler ordering view with large controls.

Acceptance criteria: Toggle to fewer distractions, larger text/controls and the same text-only catalogue. Cart, pricing, fees and eligibility remain identical across views; switching retains selections.

### C05 — Buy snacks

As a customer, I want snacks alone or alongside a meal.

Acceptance criteria: Available single snacks and fixed bundles can be purchased without a restaurant item. A snack does not consume a restaurant branch allowance. Same-drop-off snacks do not create a second delivery charge; exact stock policies beyond availability remain unconfirmed.

## Cart and pricing

### C06 — Configure items

As a customer, I want quantities, permitted options and notes.

Acceptance criteria: Required standard-size options must be selected; price changes are visible before adding. Quantity is a positive whole number; removing the last unit removes the line. Notes have a length limit and cannot set a price or force unavailable options. Identical item/option selections merge predictably.

### C07 — Order one item

As a customer, I want to place a small order without a minimum spend.

Acceptance criteria: A basket with one available low-priced item can proceed if delivery/payment requirements are met. No minimum-spend upsell gate exists. Empty baskets cannot check out.

### C08 — Combine two restaurants

As a customer, I want items from two restaurants with clear tradeoffs.

Acceptance criteria: Adding branch two shows a separate surcharge and later eligible slot before payment. Adding branch three is blocked without changing the cart. Distinct branch IDs determine the count. Removing branch two removes its surcharge and recalculates eligibility. Snacks remain separate.

### C09 — Choose an eligible slot

As a customer, I want delivery choices I can rely on.

Acceptance criteria: List slots with full local date/time, availability and cutoff information. Past, full, closed or cutoff-expired slots are disabled with a reason. Second-restaurant delay uses the deterministic baseline rule in AGENTS.md. If no eligible slot remains, checkout is blocked with useful alternatives.

### C10 — Select Priority Delivery

As a customer, I want an optional paid priority service with honest timing.

Acceptance criteria: Toggle shows the extra fee and the configured handling benefit. Priority consumes both normal slot capacity and a Priority allowance. A full Priority allowance does not remove standard delivery if available. It never bypasses second-restaurant timing or operating hours.

### C11 — Review the total

As a customer, I want every charge shown before paying.

Acceptance criteria: Display food/snack subtotal, base delivery, second-restaurant surcharge, Priority fee and total in cents-derived ZAR. Base fee depends on selected delivery-slot local time, not payment time. Changing cart/slot/Priority updates the breakdown. No hidden fees or fabricated taxes.

### C12 — Recover my basket

As a customer, I want to resume an unfinished order.

Acceptance criteria: Refresh retains the demo basket in the same browser. Revalidate active residence, items, prices and slots before checkout. Explain changes and require review rather than silently accepting a new total. Corrupt/stale demo storage has a safe reset path.

## Accounts

### C13 — Register and sign in

As a customer, I want an account for my details and history.

Acceptance criteria: Prototype provides labelled simulated registration/sign-in/sign-out, validation and a clear demo identity. Production requires secure server sessions and verified ownership; no claim of security is made for the simulator. Do not store real passwords in demo persistence.

### C14 — Recover account access

As a customer, I want password recovery.

Acceptance criteria: Show email validation and a generic acknowledgement. Prototype labels the simulated outcome and sends no email. Production recovery must use expiring one-use provider tokens and avoid account enumeration.

### C15 — Save contact and residence

As a customer, I want to reuse my contact and delivery details.

Acceptance criteria: Allow validated name, email, South African contact number, active residence and delivery instructions. Checkout shows saved values for confirmation. Deactivated residences cannot be reused; changing a profile does not rewrite past order snapshots.

## Checkout and payments

### P01 — Submit a reviewed order

As a customer, I want one order from one payment attempt.

Acceptance criteria: Require nonempty available basket, valid contact/residence, open service, eligible slot and reviewed total. Disable duplicate clicks while processing. Create an order attempt/reference and immutable priced snapshot. Production revalidates authoritatively and reserves capacity transactionally.

### P02 — Complete simulated payment

As a reviewer, I want realistic successful, failed and abandoned payment paths.

Acceptance criteria: Provide explicit demo choices with no card fields or live payment calls. Success creates one paid order and confirmation; failure/abandonment does not create a paid order. Retry follows a defined attempt/reference strategy and cannot duplicate a paid order. Payment status stays distinct from order progress.

### P03 — Verify production payment

As an operator, I want payment confirmation to be trustworthy.

Acceptance criteria: Production gate: Paystack hosted checkout; verify transaction amount, ZAR currency, reference and status server-side; validate webhook authenticity; make events idempotent. Browser redirects alone never mark paid. Forged, repeated, delayed or out-of-order events cannot create duplicate paid orders.

### P04 — Protect slot capacity

As an operator, I want bookings to stay within delivery capacity.

Acceptance criteria: Demo prevents overbooking within its own stored dataset and discloses its cross-device limit. Production gate: atomic expiring reservations shared across instances; simultaneous last-place attempts allow only one reservation; failures/expiry release it once. Define late-success reconciliation and do not promise a now-full slot.

## Order follow-up

### O01 — See confirmation

As a customer, I want a reliable receipt of my selection.

Acceptance criteria: Show reference, payment status, item/option quantities, fee breakdown, entrance drop-off, dated adjusted slot, Priority selection and prototype notice. Failed/pending payments never use a paid-success screen.

### O02 — Follow progress

As a customer, I want to know where my order is in the process.

Acceptance criteria: Show timestamped received/preparing/collecting/on the way/outside/delivered events from the same order data admin updates. Cancellation shows a reason and separate refund state. No GPS, rider-location animation or unsupported ETA promise.

### O03 — Review history

As a customer, I want to review past purchases.

Acceptance criteria: List own demo identity orders with dated slot, total and states; open full details. Changing identity changes history. Later menu edits leave historic prices intact. Production authorisation must prevent access to another customer order even by direct URL.

### O04 — Find help and policies

As a customer, I want clear delivery, contact and refund information.

Acceptance criteria: Provide help/FAQ, delivery/refund policy, privacy and terms routes. Unknown contacts and legal wording are labelled pending, not invented. Explain entrance drop-off and operational hours. No unapproved automated cancellation/refund promise.

## Owner operations

### A01 — Access owner workspace

As the owner, I want a central operations dashboard.

Acceptance criteria: Prototype clearly labels its simulated admin entry and contains only synthetic data. Customer navigation does not present operational tools as ordinary customer actions. Production gate: server-side owner role protection on every relevant read/mutation, including direct URLs and APIs.

### A02 — Manage the order queue

As the owner, I want to prioritise tonight’s workload.

Acceptance criteria: Filter by service night, slot, status, payment, restaurant, residence, rider and Priority. Each order shows reference, payment state, up to two branches, items, residence/contact, adjusted slot, fee total and rider. New orders created through customer flow appear in the queue.

### A03 — Advance order progress

As the owner, I want customers to see operational updates.

Acceptance criteria: Allow valid forward transitions and timestamp each event; block delivered-to-preparing and edits to terminal fulfilment without a future explicit correction policy. Unpaid attempts cannot enter normal fulfilment. Customer status changes in the same demo dataset after refresh/reactive update.

### A04 — Record cancellation and refunds

As the owner, I want to record exceptions accurately.

Acceptance criteria: Require a cancellation reason and retain original financial snapshot. Record refund not-required/pending/completed/failed separately from cancellation and payment. Refund amount cannot exceed captured amount. Production actual refunds remain manual in Paystack; do not claim that recording completed triggers a transfer.

### A05 — Handle unavailable items

As the owner, I want to identify an order that cannot be fulfilled as placed.

Acceptance criteria: Flag an operational exception and record notes; retain the original purchase. Show the unconfirmed customer-contact/substitution/cancellation policy. Do not silently substitute, change a paid price or invent an automatic credit workflow.

### A06 — Manage riders

As the owner, I want to add and maintain delivery riders.

Acceptance criteria: Create/edit name and contact, activate/deactivate and list riders. Deactivation stops new assignments without erasing historic assignments. Existing active work is flagged for manual reassignment; no automatic dispatch or rider login is created.

### A07 — Assign and reassign deliveries

As the owner, I want to allocate work manually.

Acceptance criteria: Assign an active rider or owner-as-rider to an eligible paid order and reassign with history. Show per-rider pickups, item lists, residence/drop-off and contact details ordered by slot. Deactivated riders cannot receive new work. No custom batch naming is required.

### A08 — Manage restaurants and menus

As the owner, I want to control what is orderable.

Acceptance criteria: Create/edit branches, menu text, categories, selling prices, standard options and availability. Deactivating a branch/product blocks new purchase and triggers cart revalidation. Keep menu display text-only and preserve order history. Seed restaurants are explicitly fictional, not confirmed partners.

### A09 — Manage snack products

As the owner, I want to maintain snacks and fixed bundles.

Acceptance criteria: Create/edit text descriptions, price, bundle contents and availability. Snack-only ordering works; out-of-stock prevents new orders. Do not add a warehouse/inventory system beyond the agreed availability controls.

### A10 — Manage coverage

As the owner, I want to maintain the residence list.

Acceptance criteria: Seed 22 entries from assets/residences.json; add/edit/deactivate with stable IDs. Keep both Kokgae stops distinct and preserve names as supplied. Missing campus addresses and ambiguous source details are visible for verification. Historic delivery snapshots remain unchanged.

### A11 — Manage runs and slots

As the owner, I want capacity and cutoff controls for each service night.

Acceptance criteria: Configure local slot times, total capacity, Priority allowance, cutoff and closure. Slots crossing midnight belong to the correct service date. Capacity cannot be reduced below committed/reserved work without an explicit exception; closing a slot stops new bookings and flags existing commitments instead of silently cancelling them.

### A12 — Configure fees and Priority

As the owner, I want pricing and timing rules I can adjust.

Acceptance criteria: Edit base fee bands, second-restaurant fee/minimum slot delay and Priority fee/availability/allocation. Validate nonnegative cent amounts and sensible time ranges. Changes apply to new quotes and trigger cart review; paid orders retain snapshots. Unconfirmed defaults are labelled demo assumptions.

### A13 — Pause new orders

As the owner, I want to stop intake when operations are overloaded.

Acceptance criteria: Pause/resume immediately changes customer checkout availability with a clear message. Browsing and existing order tracking remain usable. A paused state is rechecked before payment initiation; production also checks it server-side.

### A14 — See basic metrics and export

As the owner, I want basic demand and revenue visibility.

Acceptance criteria: Counts and gross paid-order totals derive from filtered orders and selected service night. Distinguish cancelled/refunded amounts; do not label gross receipts as profit. Export matching CSV with references, timestamps, payment/fulfilment/refund states, totals and slot/rider fields. Escape CSV and neutralise formula-leading customer strings.

### A15 — Notice new orders

As the owner, I want a visible alert while the dashboard is open.

Acceptance criteria: Newly paid orders show an on-screen indicator without duplicate alerts for repeated payment events. Sound is optional and best effort after user interaction/permission. No claim of guaranteed push, SMS, WhatsApp or background delivery.

### A16 — Review customer information

As the owner, I want contact details needed to fulfil orders.

Acceptance criteria: Show relevant customer contact/residence and order history in owner context only; offer basic search. Do not expose this information in public navigation, demo exports beyond test data or application logs. Production access and retention policies need sign-off.

## Quality and handover

### Q01 — Use overnight boundaries correctly

As an operator, I want dates and fees to remain correct across midnight.

Acceptance criteria: Test 21:59 closed, 22:00 open, 23:59 pre-midnight, 00:00 post-midnight, 05:59 open only if eligible slots remain, and 06:00 closed in Africa/Johannesburg. January/year rollover keeps correct service date. Device timezone changes do not change business eligibility.

### Q02 — Use a dependable mobile interface

As a customer, I want the site usable on my phone and keyboard.

Acceptance criteria: Check 360/390/768/1440 px with no unwanted horizontal scroll; sticky cart never hides content or focused inputs. Label forms, show focus/errors, use accessible contrast and 44 px touch targets. Menus have no food imagery. Loading/empty/error/full/closed states have clear next actions.

### Q03 — Review a reproducible demo

As a client reviewer, I want to explore the whole product at any time.

Acceptance criteria: Demo clock can jump across a service night; seeded orders cover paid/pending/failed, one/two restaurants, snack-only, Priority and cancellation/refund examples. Reset restores deterministic data and confirms before discarding demo changes. Customer and admin use the same browser dataset; cross-device limitations are documented.

### Q04 — Trace the implementation

As Dlamini House, I want a reviewable, maintainable handover.

Acceptance criteria: Repository has setup/deployment instructions, env example, source/assumptions record, tested story mapping and CI for lint/typecheck/tests/build. Report GitHub/Vercel URLs and deployed commit only when verified. List simulated capabilities and production gates explicitly.

## Required scenario matrix

| Scenario | Expected result |
| --- | --- |
| One inexpensive item | Allowed with valid slot/contact; no minimum threshold |
| Two branches + snacks | Allowed, one second-restaurant fee, later slot, same drop-off |
| Third branch | Blocked before mutation; original cart retained |
| Second branch added then removed | Fee/delay recalculate without cumulative drift |
| Second branch with no later slot | Payment blocked with explanation |
| Priority + two branches | Both fees, second-branch delay still applies |
| Priority exhausted, ordinary space available | Standard checkout remains possible |
| Midnight slot | After-midnight fee and correct dated service night |
| Closed/paused/full/cutoff expired | Checkout blocked; current orders remain viewable |
| Item/fee/residence changes before payment | Revalidate and request review |
| Double submit or repeated payment event | One paid order, one capacity consumption |
| Failed/abandoned payment | No paid order; retry/release follows declared reservation model |
| Admin status update | Customer sees same order event and timestamp |
| Rider deactivated mid-shift | No new assignments; existing work flagged for reassignment |
| Menu/fee/residence edited after payment | Existing order snapshot unchanged |
| Final-slot simultaneous purchase | Real beta allows at most remaining capacity; demo limitation stated |
| Direct access to another identity’s order | Real beta rejects; demo is not a security implementation |

## Decisions needed before real orders

Confirm actual run timetable, capacities and cutoffs; final fees; second-restaurant delay; precise Priority promise; whether future-night preorders are wanted; actual branches/menu content; addresses and permission to service on-campus stops; unavailable-item/customer-contact rules; refund/cancellation and late-payment reconciliation; support contacts and approved policies; payment/hosting account owners and production data platform. These do not prevent a fictional-data prototype.
