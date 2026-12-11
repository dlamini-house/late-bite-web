import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  add,
  evaluate,
  profile,
  calendar,
  begin,
  simulator,
  operation,
  csv,
} from "../lib/domain";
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
  assert.equal(q().total, 15800);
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
  operation(s, o, "assign", "d0");
  s.riders[0].active = false;
  assert.throws(() => operation(s, o, "assign", "d0"));
  operation(s, o, "assign", "d1");
  for (let i = 0; i < 5; i++) operation(s, o, "advance");
  assert.throws(() => operation(s, o, "advance"));
  assert.equal(o.events.at(-1)?.text, "Delivered");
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

import { authenticate } from "../lib/domain";
test("beta sign-in separates roles and rejects invalid codes", () => {
  const s = seed();
  assert.equal(authenticate(s, "lwazi@example.com", "2210", false), "u0");
  assert.equal(authenticate(s, "owner@example.com", "0600", true), "owner");
  assert.throws(() => authenticate(s, "owner@example.com", "0600", false));
  assert.throws(() => authenticate(s, "lwazi@example.com", "2210", true));
  assert.throws(() => authenticate(s, "lwazi@example.com", "1111", false));
});
