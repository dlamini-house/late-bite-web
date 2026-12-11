import test from "node:test";
import assert from "node:assert/strict";
import {
  seed as liveSeed,
  add,
  evaluate,
  profile,
  calendar,
  begin,
  simulator,
  operation,
  csv,
} from "../lib/domain";
// Domain tests run on the fixed 11 Dec 2026 test clock (22:10 SAST).
const seed = () => Object.assign(liveSeed(), { testClock: true });
const line = (i: number) => ({ id: "i" + i, qty: 1, note: "", option: "" });
function ready() {
  const s = seed();
  profile(s).residence = "r0";
  add(s, line(13));
  return s;
}
test("SAST overnight boundaries and new year", () => {
  for (const [minute, open] of [
    [1319, false],
    [1320, true],
    [1439, true],
    [1440, true],
    [1799, true],
    [1800, false],
  ] as const) {
    const c = calendar(new Date(Date.UTC(2026, 11, 31, -2, minute)));
    assert.equal(c.open, open);
    if (open) assert.equal(c.night, "2026-12-31");
  }
});
test("22 stops, distinct Kokgae, missing addresses preserved", () => {
  const s = seed();
  assert.equal(s.residences.length, 22);
  assert.equal(s.residences.filter((x) => x.campus && !x.address).length, 11);
  assert.equal(
    s.residences.filter((r) => r.name.startsWith("Kokgae")).length,
    2,
  );
});
test("single inexpensive snack, two branches, priority, rejection and removal", () => {
  const s = ready(),
    q = () => evaluate(s).quote;
  assert.equal(q().total, 3500);
  add(s, line(1));
  add(s, line(6));
  s.priority = true;
  assert.equal(q().total, 18800);
  assert.equal(q().time, 1380);
  const before = structuredClone(s.cart);
  assert.throws(() => add(s, line(7)));
  assert.deepEqual(s.cart, before);
  s.cart.pop();
  assert.equal(q().time, 1350);
  assert.equal(q().second, 0);
  s.chosen = "t3";
  assert.equal(q().base, 3000);
});
test("cutoff, full, priority exhausted and last slot", () => {
  const s = ready();
  s.clock = 1335;
  assert.equal(evaluate(s).quote.time, 1380);
  s.clock = 1330;
  s.slots[0].limit = 0;
  s.priority = true;
  assert.equal(evaluate(s).quote.time, 1380);
  s.priority = false;
  assert.equal(evaluate(s).quote.time, 1350);
  s.slots[0].capacity = 0;
  assert.equal(evaluate(s).quote.time, 1380);
  s.clock = 1740;
  add(s, line(1));
  add(s, line(6));
  assert.ok(evaluate(s).error);
});
test("capture once, assignment, reassignment, terminal state and snapshots", () => {
  const s = ready(),
    q = evaluate(s).quote;
  begin(s, q, "ref");
  const n = s.orders.length;
  simulator.finish(s, "ref", "Paid");
  simulator.finish(s, "ref", "Paid");
  assert.equal(s.orders.length, n + 1);
  assert.equal(evaluate(s).slots[0].count, 1);
  const o = s.orders[0];
  s.user = "owner";
  operation(s, o, "assign", "d0");
  s.riders[0].active = false;
  assert.throws(() => operation(s, o, "assign", "d0"));
  operation(s, o, "assign", "d1");
  for (let i = 0; i < 5; i++) operation(s, o, "advance");
  assert.throws(() => operation(s, o, "advance"));
  assert.equal(o.events.at(-1)?.text, "Delivered by Thabo N.");
  s.items[13].price = 0;
  s.fees.early = 0;
  s.residences[0].name = "Changed";
  assert.equal(o.lines[0].unit, 1000);
  assert.equal(o.total, 3500);
  assert.equal(o.stop?.name, "Twickenham");
});
test("failure and abandonment release, changed quotes, unavailable, paused and closed", () => {
  for (const result of ["Failed", "Abandoned"] as const) {
    const s = ready();
    begin(s, evaluate(s).quote, "ref");
    simulator.finish(s, "ref", result);
    simulator.finish(s, "ref", "Paid");
    assert.equal(evaluate(s).slots[0].count, 0);
  }
  for (const mutate of [
    (s: ReturnType<typeof seed>) => (s.fees.paused = true),
    (s) => (s.items[13].active = false),
    (s) => (s.clock = 1800),
    (s) => (s.residences[0].active = false),
    (s) => (s.slots[0].active = false),
    (s) => s.fees.early++,
  ] as ((s: ReturnType<typeof seed>) => unknown)[]) {
    const s = ready();
    begin(s, evaluate(s).quote, "ref");
    mutate(s);
    assert.throws(() => simulator.finish(s, "ref", "Paid"));
  }
});
test("CSV escapes quotes, commas and spreadsheet formulas", () =>
  assert.equal(csv([[" =1", 'a,"b"']]), '"\' =1","a,""b"""'));

import {
  authenticate,
  requestReset,
  completeReset,
  passwordProblem,
  priceMissing,
  drinkChoices,
} from "../lib/domain";
test("beta sign-in separates roles and rejects wrong passwords", () => {
  const s = seed();
  assert.equal(
    authenticate(s, "lwazi@example.com", "student2027", false),
    "u0",
  );
  assert.equal(
    authenticate(s, "owner@example.com", "owner2027", true),
    "owner",
  );
  assert.equal(authenticate(s, "ops@example.com", "staff2027", true), "a1");
  assert.throws(() => authenticate(s, "owner@example.com", "owner2027", false));
  assert.throws(() =>
    authenticate(s, "lwazi@example.com", "student2027", true),
  );
  assert.throws(() => authenticate(s, "lwazi@example.com", "2210", false));
  s.people[0].disabled = true;
  assert.throws(() =>
    authenticate(s, "lwazi@example.com", "student2027", false),
  );
  s.admins[1].active = false;
  assert.throws(() => authenticate(s, "ops@example.com", "staff2027", true));
  assert.ok(!JSON.stringify(s).includes("student2027"));
});
test("password reset works once, expires and checks strength", () => {
  const s = seed(),
    t = requestReset(s, "Anele@example.com", 0);
  assert.equal(requestReset(s, "nobody@example.com", 0), "");
  assert.throws(() => completeReset(s, t, "short1", 1000));
  assert.throws(() => completeReset(s, t, "newpass99", 31 * 60000));
  completeReset(s, t, "newpass99", 60000);
  assert.equal(authenticate(s, "anele@example.com", "newpass99", false), "u1");
  assert.throws(() =>
    authenticate(s, "anele@example.com", "student2027", false),
  );
  assert.throws(() => completeReset(s, t, "another99", 60000));
  assert.equal(
    passwordProblem("abcdefgh"),
    "Use letters and at least one number.",
  );
  assert.equal(passwordProblem("abcdefg1"), "");
});
test("real menus keep exact prices, drink choices and missing prices", () => {
  const s = ready(),
    find = (id: string) => s.items.find((i) => i.id === id)!;
  const mac = find("mcd-big-mac");
  assert.deepEqual(
    mac.options.map((o) => mac.price + o.extra),
    [5690, 7290, 8790, 10290],
  );
  assert.equal(evaluate(s).quote.base, 2500);
  // A KFC meal needs a drink; Coke adds R3,50.
  const zinger = { id: "kfc-zinger", qty: 1, note: "", option: "Meal small" };
  assert.throws(() => add(s, zinger), /Choose a drink/);
  add(s, { ...zinger, drink: "Small Coke, Fanta or Sprite" });
  assert.equal(evaluate(s).quote.lines.at(-1)!.unit, 7440);
  // Burger only takes no drink.
  assert.equal(drinkChoices(find("kfc-zinger"), "Burger only").length, 0);
  // Missing prices are flagged and cannot be ordered.
  assert.ok(priceMissing(find("kfc-mighty")));
  assert.ok(priceMissing(find("kfc-colonel")));
  assert.ok(!priceMissing(mac));
  assert.throws(
    () => add(s, { id: "kfc-mighty", qty: 1, note: "", option: "" }),
    /to be confirmed/,
  );
  assert.throws(
    () =>
      add(s, {
        id: "kfc-colonel",
        qty: 1,
        note: "",
        option: "Meal large (SF)",
        drink: "Small Coke Zero",
      }),
    /to be confirmed/,
  );
  // Snacks plus KFC plus McDonald’s is two restaurants; a third is refused.
  add(s, { id: "mcd-fries", qty: 1, note: "", option: "Large" });
  assert.equal(evaluate(s).quote.second, 1000);
  assert.throws(() => add(s, line(1)));
  // After midnight the delivery fee is R30.
  s.chosen = "t3";
  assert.equal(evaluate(s).quote.base, 3000);
});

import { canComplete, whereabouts, scope, admin } from "../lib/domain";
test("only the owner assigns, staff see and complete only their own orders", () => {
  const s = ready();
  begin(s, evaluate(s).quote, "ref");
  simulator.finish(s, "ref", "Paid");
  const o = s.orders[0];
  s.user = "a1"; // Sipho Ops, staff
  assert.throws(() => operation(s, o, "assign", "me"), /Only the owner/);
  assert.throws(() => operation(s, o, "advance"), /not assigned to you/);
  assert.equal(scope(s).orders.length, 0);
  s.user = "owner"; // Cwenga Sokupa
  assert.equal(admin(s)?.name, "Cwenga Sokupa");
  operation(s, o, "advance");
  operation(s, o, "assign", "d4");
  assert.match(o.events.at(-1)!.text, /Assigned to Sipho Ops by Cwenga Sokupa/);
  s.user = "a1";
  assert.deepEqual(
    scope(s).orders.map((x) => x.ref),
    ["ref"],
  );
  assert.throws(() => operation(s, o, "cancel", "no"), /Only the owner/);
  operation(s, o, "advance");
  assert.match(whereabouts(o, s.riders[4]), /collecting at Late Bite snacks/);
  operation(s, o, "advance");
  assert.ok(o.pickedUp);
  assert.match(whereabouts(o, s.riders[4]), /on the way to Twickenham/);
  // The owner cannot complete a delivery held by Sipho.
  s.user = "owner";
  assert.equal(canComplete(s, o), false);
  assert.throws(() => operation(s, o, "complete"), /Only the person assigned/);
  s.user = "a1";
  operation(s, o, "complete");
  assert.equal(o.status, "Delivered");
  assert.equal(o.deliveredBy, "Sipho Ops");
  assert.ok(o.deliveredAt);
  // A customer is never an admin and cannot complete.
  s.user = "u0";
  assert.equal(canComplete(s, o), false);
});

import { nextRef } from "../lib/domain";
test("order numbers are short, sequential and unique", () => {
  const s = ready();
  const first = nextRef(s);
  assert.match(first, /^LB-\d{4}$/);
  begin(s, evaluate(s).quote, first);
  const second = nextRef(s);
  assert.equal(+second.slice(3), +first.slice(3) + 1);
  assert.equal(new Set(s.attempts.map((a) => a.ref)).size, s.attempts.length);
});

import { realClock, clockFor, calendar as cal } from "../lib/domain";
test("the live app follows real SAST time unless the test clock is on", () => {
  const s = liveSeed();
  assert.equal(s.testClock, false);
  assert.equal(clockFor(s), realClock);
  const expected = cal(new Date()).open;
  assert.equal(!evaluate(s).closed, expected);
  s.testClock = true;
  s.clock = 1330;
  assert.equal(evaluate(s).closed, "");
  s.clock = 1260; // 21:00
  assert.match(evaluate(s).closed, /22:00/);
  // 12:57 SAST on 11 Dec is closed.
  assert.equal(cal(new Date("2026-12-11T10:57:00Z")).open, false);
  assert.equal(cal(new Date("2026-12-11T20:10:00Z")).open, true);
});
