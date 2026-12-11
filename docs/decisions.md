# Implementation decisions

The build prompt and AGENTS.md define the prototype. Design notes take precedence over earlier imagery. The logo is the original unmodified transparent PNG on warm ivory. The home illustration is an original SVG. All menu entries use text only.

The named SOURCE_REVIEW.md and residences.json were absent. The client document “Latebite residence list and run settings .docx” in Scope and user stories provided 11 off-campus entries followed by 11 campus names. lib/residences.json preserves both Kokgae stops, leaves campus addresses null, and flags incomplete addresses including 21 Streatly. 21 Lothbury Ave serves as both label and address. Every handoff is at the entrance. No timetable was present.

## Demo assumptions

The preset clock uses the service night beginning 11 December 2026. Events record that simulated instant in UTC. Time advances only when the reviewer changes the preset. SAST is UTC+2. Service runs 22:00 inclusive through 06:00 exclusive. Checkout is immediate-night only. A slot closes at its cutoff. Default half-hour runs span 22:30–05:30 with a 15-minute cutoff, five places including two Priority places. The second branch must be at least one configured position beyond the first eligible ordinary slot. Priority cannot remove that delay. Base delivery changes from R25 to R30 at local slot midnight. Branch two adds R10 and Priority adds R15 for preferential handling within the slot. Settings and Slots edit these fictional assumptions. Partners, menu, profiles and rider records are examples.

## Architecture and limitations

The Next App Router catch-all loads the client shell, customer routes and owner views. lib/domain.ts holds cents-based pricing, clock, fulfilment transitions, simulator and versioned repository. The browser persists one JSON document. A fresh read guards writes against stale state, and storage events refresh other tabs. This is not transactional locking. Truly simultaneous tabs may race. Other devices and origins are independent. Demo access is visible and editable by anyone using the browser.

Each checkout creates a reference with a copied quote. A retry supersedes the customer's pending reference. No place is held before success. Failure or abandonment therefore needs no release. Success checks current availability and snapshot equality, books once and clears the bag. Cancellation releases the booking and preserves the receipt. Refund records move no money. Dashboard alerts work only while open.

## Before live use

Obtain approved service rules, fees, coverage, menus, customer contacts, substitutions, late-payment handling, cancellations, refunds, privacy and legal text. Implement secure authentication, recovery and role checks on every server read and mutation. Use a durable database, trusted time and prices, transactional expiring reservations, idempotent Paystack verification with authenticated webhooks and late-event reconciliation. Add retention controls, backups, monitoring and operational support. Hosting location, compliance and production providers remain undecided.
