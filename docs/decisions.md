# Implementation decisions

The build prompt and AGENTS.md define the prototype. Design notes take precedence over earlier imagery. The logo is the original unmodified transparent PNG on warm ivory. The home illustration is an original SVG. All menu entries use text only.

The named SOURCE_REVIEW.md and residences.json were absent. The client document “Latebite residence list and run settings .docx” in Scope and user stories provided 11 off-campus entries followed by 11 campus names. lib/residences.json preserves both Kokgae stops, leaves campus addresses null, and flags incomplete addresses including 21 Streatly. 21 Lothbury Ave serves as both label and address. Every handoff is at the entrance. No timetable was present.

## Demo assumptions

By default opening hours, slots and cutoffs follow the real time in Africa/Johannesburg (requested by Dlamini House on 11 December 2026). An optional test clock, off by default and clearly marked when on, uses the service night beginning 11 December 2026. Events record that simulated instant in UTC. Time advances only when the reviewer changes the preset. SAST is UTC+2. Service runs 22:00 inclusive through 06:00 exclusive. Checkout is immediate-night only. A slot closes at its cutoff. Default half-hour runs span 22:30–05:30 with a 15-minute cutoff, five places including two Priority places. The second branch must be at least one configured position beyond the first eligible ordinary slot. Priority cannot remove that delay. Base delivery changes from R25 to R30 at local slot midnight. Branch two adds R10 and Priority adds R45 for preferential handling within the slot, on top of the base delivery fee. Settings and Slots edit these fictional assumptions. The R25 and R30 delivery bands and the R45 Priority fee (replacing the R15 suggestion in AGENTS.md) were confirmed by Dlamini House on 11 December 2026. The other fees remain assumptions. Profiles and rider records are examples.

## Real menus and accounts (11 December 2026)

KFC Brixton and McDonald's Auckland Park menus come from Late Bite's supplied price lists. Option prices are stored as the item's first price plus an extra, so every listed price is reproduced exactly. Missing or cut-off prices are never invented: they are marked tbc, shown as Price TBC, blocked in the bag and flagged in Admin Menu. Known gaps: both Mighty Bucket items, Wicked Zinger Box LRG Buddy (Zinger), three Colonel Burger meal sizes, the Fully Loaded Box Buddy (Colonel) drink upgrade, the Cheeseburger regular meal and the McFlavour Fries medium. The KFC list is cut off after the Snack Burger and the McDonald's list after McNuggets. Drink choices follow the list; some boxes list no drinks.

Customers sign in with email and password, register with a required residence, and recover access through a simulated inbox link that expires after 30 minutes and works once. Admin users have an owner or staff role. Staff cannot open Settings or Team. The storage key moved to late-bite-v2 so earlier saved demos start fresh. All of this is browser-only simulation and is not authentication.

The owner is Cwenga Sokupa. Only the owner assigns orders. Staff see only orders assigned to them, cannot assign or cancel, and cannot open Drivers, Slots, Settings, Customers or Team. Admin users get linked driver records so the owner and staff can take deliveries. Order numbers are sequential (LB-1041 upward); in this browser-only demo two tabs checking out at the same instant could race, which a server sequence would prevent. Only the assignee can mark an order delivered; the owner does so for drivers without logins (AGENTS.md excludes rider accounts). "Where the rider is" is derived from the stage, because live GPS is outside the signed scope.

## Architecture and limitations

The Next App Router catch-all loads the client shell, customer routes and owner views. lib/domain.ts holds cents-based pricing, clock, fulfilment transitions, simulator and versioned repository. The browser persists one JSON document. A fresh read guards writes against stale state, and storage events refresh other tabs. This is not transactional locking. Truly simultaneous tabs may race. Other devices and origins are independent. Demo access is visible and editable by anyone using the browser.

Each checkout creates a reference with a copied quote. A retry supersedes the customer's pending reference. No place is held before success. Failure or abandonment therefore needs no release. Success checks current availability and snapshot equality, books once and clears the bag. Cancellation releases the booking and preserves the receipt. Refund records move no money. Dashboard alerts work only while open.

## Before live use

Obtain approved service rules, fees, coverage, menus, customer contacts, substitutions, late-payment handling, cancellations, refunds, privacy and legal text. Implement secure authentication, recovery and role checks on every server read and mutation. Use a durable database, trusted time and prices, transactional expiring reservations, idempotent Paystack verification with authenticated webhooks and late-event reconciliation. Add retention controls, backups, monitoring and operational support. Hosting location, compliance and production providers remain undecided.
