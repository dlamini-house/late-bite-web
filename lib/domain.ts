import stops from "./residences.json";
import { realItems, realRestaurants } from "./menus";
export type RestaurantBranch = { id: string; name: string; active: boolean };
export type Residence = RestaurantBranch & {
  address: string | null;
  campus: boolean;
  verify: boolean;
};
// A rider linked to an admin user (admin = that user's id) can mark their own deliveries complete.
export type Rider = RestaurantBranch & { phone: string; admin?: string };
export type MenuCategory = string;
// tbc marks a price missing from the source list: shown, never orderable until the owner sets it.
export type ItemOption = { name: string; extra: number; tbc?: boolean };
export type MenuItem = RestaurantBranch & {
  branch: string;
  category: MenuCategory;
  description: string;
  price: number;
  options: ItemOption[];
  tbc?: boolean;
  drinks?: ItemOption[];
  drinksFor?: string[];
  source?: string;
};
export type SnackProduct = MenuItem & { branch: "" };
export type CustomerProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  residence: string;
  instructions: string;
  password?: string;
  disabled?: boolean;
};
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "staff";
  password: string;
  active: boolean;
};
export type ResetRequest = {
  token: string;
  email: string;
  at: number;
  used: boolean;
};
export type ServiceNight = string;
export type DeliverySlot = {
  id: string;
  time: number;
  capacity: number;
  limit: number;
  cutoff: number;
  active: boolean;
};
export type FeeSettings = {
  early: number;
  late: number;
  second: number;
  delay: number;
  priority: number;
  enabled: boolean;
  paused: boolean;
};
export type Line = {
  id: string;
  option: string;
  note: string;
  qty: number;
  drink?: string;
};
export type Cart = Line[];
export type OrderLineSnapshot = Line & {
  name: string;
  unit: number;
  branch: string;
  outlet: string;
  available: boolean;
};
export type Quote = {
  lines: OrderLineSnapshot[];
  night: ServiceNight;
  slot: string;
  time: number;
  priority: boolean;
  subtotal: number;
  base: number;
  second: number;
  extra: number;
  total: number;
  person: CustomerProfile;
  stop: Residence | undefined;
};
export const stages = [
  "Received",
  "Preparing",
  "Collecting",
  "On the way",
  "Outside",
  "Delivered",
] as const;
export type OrderEvent = { at: string; text: string };
export type RefundRecord = {
  state: "None" | "Pending" | "Completed" | "Failed";
  amount: number;
};
export type Order = Quote & {
  ref: string;
  status: (typeof stages)[number] | "Cancelled";
  payment: "Paid";
  reservation: "Booked" | "Released";
  rider: string;
  events: OrderEvent[];
  refund: RefundRecord;
  reason: string;
  issue: string;
  assignedAt?: string;
  pickedUp?: string;
  deliveredAt?: string;
  deliveredBy?: string;
};
export type PaymentAttempt = {
  ref: string;
  quote: Quote;
  status: "Pending" | "Paid" | "Failed" | "Abandoned";
};
export type State = {
  bags?: Record<
    string,
    Pick<State, "cart" | "chosen" | "priority" | "changed">
  >;
  changed?: boolean;
  clock: number;
  // Off by default: business rules follow the real Africa/Johannesburg time.
  // When on, the reviewer-selected preset (clock, minutes from 11 Dec 2026 00:00 SAST) is used.
  testClock?: boolean;
  people: CustomerProfile[];
  admins: AdminUser[];
  resets: ResetRequest[];
  user: string;
  restaurants: RestaurantBranch[];
  items: MenuItem[];
  residences: Residence[];
  riders: Rider[];
  slots: DeliverySlot[];
  fees: FeeSettings;
  cart: Cart;
  chosen: string;
  priority: boolean;
  orders: Order[];
  attempts: PaymentAttempt[];
  simple: boolean;
  seen: string;
};
export const money = (n: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export const hm = (n: number) =>
  [Math.floor(n / 60) % 24, n % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
export interface Clock {
  now(): Date;
}
export const demoClock = (minutes: number): Clock => ({
  now: () => new Date(Date.UTC(2026, 11, 11, -2, minutes)),
});
export function calendar(date: Date) {
  const local = new Date(date.getTime() + 7200000);
  const m = local.getUTCHours() * 60 + local.getUTCMinutes();
  if (m < 360) local.setUTCDate(local.getUTCDate() - 1);
  return {
    night: local.toISOString().slice(0, 10),
    minute: m < 360 ? m + 1440 : m,
    open: m >= 1320 || m < 360,
  };
}
export const realClock: Clock = { now: () => new Date() };
export const clockFor = (s: State): Clock =>
  s.testClock ? demoClock(s.clock) : realClock;
export const now = (s: State) => clockFor(s).now().toISOString();
export const dated = (night: string, time: number) =>
  new Date(Date.parse(night + "T00:00:00+02:00") + time * 60000).toLocaleString(
    "en-GB",
    {
      timeZone: "Africa/Johannesburg",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  );
export const locationName = (r?: Residence) =>
  r
    ? r.name + (r.address && r.name !== r.address ? " · " + r.address : "")
    : "Select residence";
export const profile = (s: State) => s.people.find((p) => p.id === s.user)!;
export const valid = (p: CustomerProfile) =>
  p.name.trim().length >= 2 &&
  /^[^ @]+@[^ @]+\.[^ @]+$/.test(p.email) &&
  /^(0|\+27)[6-8]\d{8}$/.test(p.phone.replace(/\s/g, ""));
export function snapshot(s: State): OrderLineSnapshot[] {
  return s.cart.map((l) => {
    const i = s.items.find((x) => x.id === l.id)!;
    const b = s.restaurants.find((x) => x.id === i.branch);
    const o = i.options.find((x) => x.name === l.option);
    const d = drinkChoices(i, l.option).find((x) => x.name === l.drink);
    return {
      ...l,
      name: i.name,
      branch: i.branch,
      outlet: b?.name || "Late Bite snacks",
      unit: i.price + (o?.extra || 0) + (d?.extra || 0),
      available:
        i.active &&
        !i.tbc &&
        !o?.tbc &&
        !d?.tbc &&
        (!i.branch || !!b?.active) &&
        (i.options.length ? !!o : !l.option) &&
        (drinkChoices(i, l.option).length ? !!d : !l.drink) &&
        Number.isInteger(l.qty) &&
        l.qty > 0,
    };
  });
}
// Drink choices apply to the whole item, or only to the listed meal options.
export const drinkChoices = (i: MenuItem, option: string) =>
  i.drinks && (!i.drinksFor || i.drinksFor.includes(option)) ? i.drinks : [];
export const priceMissing = (i: MenuItem) =>
  !!i.tbc || i.options.some((o) => o.tbc) || !!i.drinks?.some((o) => o.tbc);
const branches = (ls: OrderLineSnapshot[]) =>
  new Set(ls.map((l) => l.branch).filter(Boolean)).size;
export function add(s: State, line: Line) {
  const next = { ...s, cart: [...s.cart, line] };
  const item = s.items.find((x) => x.id === line.id);
  if (item) {
    const drinks = drinkChoices(item, line.option);
    if (
      item.tbc ||
      item.options.find((o) => o.name === line.option)?.tbc ||
      drinks.find((o) => o.name === line.drink)?.tbc
    )
      throw Error("Price to be confirmed. Choose another option for now.");
    if (drinks.length && !line.drink) throw Error("Choose a drink.");
  }
  if (!snapshot(next).at(-1)?.available || line.note.length > 120)
    throw Error("Check availability, quantity and options.");
  if (branches(snapshot(next)) > 2)
    throw Error(
      "Two restaurants per delivery. Remove one in your bag before adding another.",
    );
  const match = s.cart.find(
    (l) =>
      l.id === line.id &&
      l.option === line.option &&
      (l.drink || "") === (line.drink || "") &&
      l.note === line.note,
  );
  if (match) match.qty += line.qty;
  else s.cart.push(line);
}
export function evaluate(s: State) {
  const { minute, open } = calendar(clockFor(s).now()),
    night = s.testClock
      ? calendar(demoClock(Math.min(s.clock, 1799)).now()).night
      : calendar(realClock.now()).night,
    f = s.fees,
    lines = snapshot(s),
    two = branches(lines) === 2;
  const person = profile(s) || {
    id: "",
    name: "",
    email: "",
    phone: "",
    instructions: "",
    residence: "",
  };
  const stop = s.residences.find((r) => r.id === person.residence && r.active);
  const closed = f.paused
    ? "Orders paused"
    : !open
      ? "Checkout opens at 22:00 SAST"
      : "";
  const slots = [...s.slots]
    .sort((a, b) => a.time - b.time)
    .map((x) => {
      const booked = s.orders.filter(
        (o) =>
          o.night === night && o.slot === x.id && o.reservation === "Booked",
      );

      return {
        ...x,
        count: booked.length,
        priorityCount: booked.filter((o) => o.priority).length,
        reason:
          closed ||
          (!x.active
            ? "Closed"
            : minute >= x.time - x.cutoff
              ? "Cutoff passed"
              : booked.length >= x.capacity
                ? "Full"
                : ""),
      };
    });
  const baseline = slots.findIndex((x) => !x.reason);
  slots.forEach((x, i) => {
    if (!x.reason && two && i < baseline + f.delay)
      x.reason = "Two restaurants need more time";
    if (!x.reason && s.priority && (!f.enabled || x.priorityCount >= x.limit))
      x.reason = "Priority unavailable";
  });
  const slot =
    slots.find((x) => !x.reason && x.id === s.chosen) ||
    slots.find((x) => !x.reason);
  const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0),
    base = slot ? (slot.time >= 1440 ? f.late : f.early) : 0,
    second = two ? f.second : 0,
    extra = s.priority ? f.priority : 0;
  const quote: Quote = {
    lines,
    night,
    slot: slot?.id || "",
    time: slot?.time || 0,
    priority: s.priority,
    subtotal,
    base,
    second,
    extra,
    total: subtotal + base + second + extra,
    person,
    stop,
  };
  const error =
    closed ||
    (!lines.length
      ? "Your bag is empty."
      : lines.some((l) => !l.available)
        ? "Remove unavailable items and check your options."
        : !slot
          ? "No eligible slot. Try standard delivery, one restaurant or another night."
          : !stop
            ? "Choose an active residence."
            : !valid(person)
              ? "Check your name, email and South African mobile number."
              : "");
  return { quote, error, closed, slots, two };
}
// Order numbers are short, sequential and never reused: LB-1041, LB-1042, ...
export function nextRef(s: State) {
  const used = s.attempts.map((a) => +a.ref.replace(/^LB-/, "") || 0);
  return "LB-" + (Math.max(1040, ...used) + 1);
}
export function begin(s: State, reviewed: Quote, ref: string) {
  const { quote, error } = evaluate(s);
  if (error || JSON.stringify(quote) !== JSON.stringify(reviewed))
    throw Error(error || "Your order changed. Review the updated details.");
  if (s.attempts.some((a) => a.ref === ref)) return;
  for (const a of s.attempts)
    if (a.status === "Pending" && a.quote.person.id === s.user)
      a.status = "Abandoned";
  s.attempts.unshift({ ref, quote: structuredClone(quote), status: "Pending" });
}
export interface PaymentAdapter {
  finish(
    s: State,
    ref: string,
    result: Exclude<PaymentAttempt["status"], "Pending">,
  ): void;
}
export const simulator: PaymentAdapter = {
  finish(s, ref, result) {
    const a = s.attempts.find((x) => x.ref === ref);
    if (!a || a.status !== "Pending") return;
    if (result === "Paid") {
      const { quote, error } = evaluate(s);
      if (error || JSON.stringify(quote) !== JSON.stringify(a.quote))
        throw Error(
          "Order details or availability changed. Return to checkout to review.",
        );
      s.orders.unshift({
        ...structuredClone(quote),
        ref,
        payment: "Paid",
        reservation: "Booked",
        status: "Received",
        events: [{ at: now(s), text: "Received" }],
        rider: "",
        refund: { state: "None", amount: 0 },
        reason: "",
        issue: "",
      });
      s.cart = [];
      s.chosen = "";
      s.priority = false;
    }
    a.status = result;
  },
};
export const terminal = (o: Order) =>
  ["Delivered", "Cancelled"].includes(o.status);
// The person who holds a delivery completes it. The owner completes for drivers who have no login.
export function canComplete(s: State, o: Order) {
  const me = admin(s),
    rider = s.riders.find((r) => r.id === o.rider);
  if (!me || !rider || terminal(o)) return false;
  if (!["Collecting", "On the way", "Outside"].includes(o.status)) return false;
  return rider.admin ? rider.admin === me.id : me.role === "owner";
}
// Where the order is, from its stage. Live GPS is out of scope for the MVP.
export function whereabouts(o: Order, rider?: Rider) {
  const who = rider?.name || "Your rider",
    outlets = [...new Set(o.lines.map((l) => l.outlet))].join(" and "),
    stop = locationName(o.stop);
  return (
    {
      Received: "Waiting for Late Bite to accept your order.",
      Preparing: "Late Bite is placing your order at " + outlets + ".",
      Collecting: who + " is collecting at " + outlets + ".",
      "On the way":
        who + " has picked up your order and is on the way to " + stop + ".",
      Outside: who + " is outside the " + stop + " entrance.",
      Delivered: "Delivered to the " + stop + " entrance.",
      Cancelled: "Cancelled · " + o.reason,
    } as Record<Order["status"], string>
  )[o.status];
}
export const isMine = (s: State, o: Order) =>
  !!s.user && s.riders.find((r) => r.id === o.rider)?.admin === s.user;
// What an admin user may see: the owner sees everything, staff only their own deliveries.
export function scope(s: State): State {
  if (admin(s)?.role !== "staff") return s;
  const orders = s.orders.filter((o) => isMine(s, o));
  return {
    ...s,
    orders,
    attempts: s.attempts.filter((a) => orders.some((o) => o.ref === a.ref)),
    people: s.people.filter((p) => orders.some((o) => o.person.id === p.id)),
  };
}
export function riderFor(s: State, adminId: string) {
  let rider = s.riders.find((r) => r.admin === adminId);
  const a = s.admins.find((x) => x.id === adminId);
  if (!a) throw Error("Choose an admin user.");
  if (!rider) {
    rider = {
      id: "d-" + adminId,
      name: a.name,
      phone: "",
      active: true,
      admin: adminId,
    };
    s.riders.push(rider);
  }
  if (!rider.active) throw Error(a.name + " is switched off as a driver.");
  return rider;
}
export function operation(
  s: State,
  o: Order,
  action: "assign" | "advance" | "complete" | "cancel" | "issue",
  value = "",
) {
  if (terminal(o) || o.payment !== "Paid") throw Error("Order is closed.");
  const me = admin(s),
    by = me?.name;
  // Staff only work on orders assigned to them, and never assign or cancel.
  if (me?.role === "staff") {
    if (action === "assign" || action === "cancel")
      throw Error("Only the owner can assign or cancel orders.");
    if (!isMine(s, o)) throw Error("This order is not assigned to you.");
  }
  let text = "";
  if (action === "assign") {
    const rider =
      value === "me"
        ? riderFor(s, s.user)
        : s.riders.find((r) => r.active && r.id === value);
    if (!rider) throw Error("Choose an active rider.");
    o.rider = rider.id;
    o.assignedAt = now(s);
    text =
      "Assigned to " +
      rider.name +
      (by && by !== rider.name ? " by " + by : "");
  }
  if (action === "advance" || action === "complete") {
    const next =
      action === "complete"
        ? "Delivered"
        : stages[stages.findIndex((x) => x === o.status) + 1];
    if (
      next !== "Preparing" &&
      !s.riders.some((r) => r.active && r.id === o.rider)
    )
      throw Error("Assign an active rider first.");
    if (next === "Delivered" && !canComplete(s, o))
      throw Error("Only the person assigned can mark this order delivered.");
    o.status = next;
    text = next;
    if (next === "On the way") {
      o.pickedUp = now(s);
      text = "Picked up · On the way";
    }
    if (next === "Delivered") {
      o.deliveredAt = now(s);
      o.deliveredBy = s.riders.find((r) => r.id === o.rider)?.name;
      text = "Delivered" + (o.deliveredBy ? " by " + o.deliveredBy : "");
    }
  }
  if (action === "cancel" || action === "issue") {
    if (!value.trim()) throw Error("Enter a reason.");
    if (action === "cancel") {
      o.status = "Cancelled";
      o.reservation = "Released";
      o.reason = value;
      text = "Cancelled · " + value;
    } else {
      o.issue = value;
      text = "Issue · " + value;
    }
  }
  o.events.push({ at: now(s), text });
}
export function csv(rows: unknown[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const v = String(cell ?? "");
          return (
            '"' +
            (/^\s*[=+@-]|^[\t\r\n]/.test(v) ? "'" : "") +
            v.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}

export function seed(): State {
  const people = [
    "Lwazi Mokoena",
    "Anele Dube",
    "Neo Khumalo",
    "Karabo Maseko",
    "Zinhle Ndlovu",
  ].map((name, i) => ({
    id: "u" + i,
    name,
    email: name.split(" ")[0].toLowerCase() + "@example.com",
    phone: "071000000" + i,
    residence: i ? "r" + i : "",
    instructions: "",
    password: demoHash(customerPassword),
  }));
  const s: State = {
    clock: 1330,
    testClock: true,
    people,
    admins: [
      ["owner", "Cwenga Sokupa", ownerEmail, "owner", ownerPassword],
      ["a1", "Sipho Ops", "ops@example.com", "staff", staffPassword],
    ].map(([id, name, email, role, password]) => ({
      id,
      name,
      email,
      role: role as AdminUser["role"],
      password: demoHash(password),
      active: true,
    })),
    resets: [],
    user: "u0",
    restaurants: [
      "Stack House",
      "Slice Society",
      "Braai Corner",
      "Wok After Dark",
    ]
      .map((name, i) => ({ id: "b" + i, name, active: true }))
      .concat(structuredClone(realRestaurants)),
    items: [],
    residences: structuredClone(stops),
    riders: ["Zola M.", "Thabo N.", "Kim S.", "Cwenga Sokupa", "Sipho Ops"].map(
      (name, i) => ({
        name,
        id: "d" + i,
        phone: "082000001" + i,
        active: i !== 2,
        ...(i === 3 ? { admin: "owner" } : i === 4 ? { admin: "a1" } : {}),
      }),
    ),
    slots: Array.from({ length: 15 }, (_, i) => ({
      id: "t" + i,
      time: 1350 + i * 30,
      capacity: 5,
      limit: 2,
      cutoff: 15,
      active: true,
    })),
    fees: {
      early: 2500,
      late: 3000,
      second: 1000,
      delay: 1,
      priority: 4500,
      enabled: true,
      paused: false,
    },
    cart: [],
    chosen: "",
    priority: false,
    orders: [],
    attempts: [],
    simple: false,
    seen: "",
  };
  const menu: [string, string, string, string, number, number?][] = [
    [
      "b0",
      "Burgers",
      "The Double Stack",
      "Two beef patties, cheddar, house sauce and pickles",
      79,
      25,
    ],
    [
      "b0",
      "Burgers",
      "Hot Honey Chicken",
      "Crispy chicken, chilli honey and crunchy slaw",
      69,
    ],
    [
      "b0",
      "Sides",
      "Loaded Chips",
      "Hand-cut chips, cheese sauce and jalapeños",
      42,
    ],
    [
      "b0",
      "Burgers",
      "Bean Smash",
      "Black bean patty, tomato and garlic mayo",
      59,
    ],
    [
      "b1",
      "Pizza",
      "Pepperoni Club",
      "Mozzarella, pepperoni and fresh oregano",
      89,
      35,
    ],
    [
      "b1",
      "Pizza",
      "Classic Margherita",
      "Tomato, basil and mozzarella",
      72,
      28,
    ],
    ["b1", "Sides", "Garlic Bread", "Toasted ciabatta with parsley butter", 29],
    [
      "b2",
      "Grill",
      "Chicken & Pap",
      "Flame-grilled chicken, pap and chakalaka",
      65,
    ],
    [
      "b2",
      "Grill",
      "Boerie Roll",
      "Grilled wors, onions and tomato relish",
      44,
    ],
    [
      "b3",
      "Noodles",
      "Sesame Noodles",
      "Egg noodles, stir-fried vegetables and sesame",
      58,
    ],
    [
      "b3",
      "Rice",
      "Chilli Chicken Rice",
      "Ginger chicken, spring onion and chilli crisp",
      70,
    ],
    ["", "Snacks", "Salted Crisps", "Lightly salted potato chips · 36 g", 12],
    ["", "Snacks", "Chocolate Bar", "Milk chocolate · 45 g", 15],
    ["", "Drinks", "Still Water", "500 ml bottle", 10],
    [
      "",
      "Bundles",
      "Study Break",
      "Crisps, chocolate bar and a 330 ml cola",
      39,
    ],
    [
      "",
      "Bundles",
      "All-Nighter",
      "Two colas, two chocolates and two packs of crisps",
      75,
    ],
  ];
  s.items = menu.map(
    ([branch, category, name, description, rand, plus], i) => ({
      branch,
      category,
      name,
      description,
      price: rand * 100,
      id: "i" + i,
      active: i !== 3,
      options: plus
        ? [
            { name: "Regular", extra: 0 },
            { name: "Large", extra: plus * 100 },
          ]
        : [],
    }),
  );
  s.items.push(...realItems());
  for (const [i, ids] of [[11], [1, 5], [7], [9], [12], [2]].entries()) {
    // Lwazi gets a delivered, an in-progress and a cancelled order to show every list.
    s.user = i < 3 ? "u0" : i % 2 ? "u1" : "u2";
    profile(s).residence = "r" + i;
    s.priority = i === 1;
    s.chosen = "t" + (i + 2);
    s.cart = ids.map((n) => ({
      id: "i" + n,
      option: n === 5 ? "Regular" : "",
      qty: 1,
      note: "",
    }));
    const ref = "LB-" + (1041 + i);
    begin(s, evaluate(s).quote, ref);
    if (i === 5) continue;
    simulator.finish(s, ref, i === 4 ? "Failed" : "Paid");
    const o = s.orders[0],
      customer = s.user;
    s.user = "owner";
    if (i === 0 || i === 1) {
      operation(s, o, "assign", "d0");
      for (let j = 0; j < (i ? 2 : 5); j++) operation(s, o, "advance");
    }
    if (i === 2) {
      operation(s, o, "cancel", "Outlet closed");
      o.refund = { state: "Completed", amount: o.total };
    }
    s.user = customer;
  }
  s.user = "u0";
  profile(s).residence = "r0";
  s.cart = [];
  s.chosen = "";
  s.seen = s.orders[0].ref;
  // Sample orders are built on the 11 Dec test night; the live app then follows real time.
  s.testClock = false;
  return s;
}
export interface Repository {
  load(): State;
  save(s: State): void;
}

// v2 adds real menus, passwords and admin users, so older saved demos start fresh.
export const key = "late-bite-v2";
export const sessionKey = "late-bite-session";
export const ownerEmail = "owner@example.com";
// Public demo passwords. These simulate sign-in only and provide no security.
export const customerPassword = "student2027";
export const ownerPassword = "owner2027";
export const staffPassword = "staff2027";
// cyrb53: a fast, non-cryptographic hash so plain demo passwords are not stored. Not for production.
export function demoHash(text: string) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a =
    Math.imul(a ^ (a >>> 16), 2246822507) ^
    Math.imul(b ^ (b >>> 13), 3266489909);
  b =
    Math.imul(b ^ (b >>> 16), 2246822507) ^
    Math.imul(a ^ (a >>> 13), 3266489909);
  return "demo$" + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export function passwordProblem(password: string) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[a-z]/i.test(password) || !/\d/.test(password))
    return "Use letters and at least one number.";
  return "";
}
export const admin = (s: State) =>
  s.admins.find((a) => a.id === s.user && a.active);
export const isOwner = (s: State) => admin(s)?.role === "owner";
export const findEmail = (s: State, email: string) => {
  const address = email.toLowerCase().trim();
  return (
    s.people.find((p) => p.email.toLowerCase() === address) ||
    s.admins.find((a) => a.email.toLowerCase() === address)
  );
};
export function authenticate(
  s: State,
  email: string,
  password: string,
  owner: boolean,
) {
  const address = email.toLowerCase().trim(),
    hash = demoHash(password);
  if (owner) {
    const a = s.admins.find((x) => x.email.toLowerCase() === address);
    if (a && a.password === hash) {
      if (!a.active) throw Error("This admin account is switched off.");
      return a.id;
    }
  } else {
    const customer = s.people.find((p) => p.email.toLowerCase() === address);
    if (customer && customer.password === hash) {
      if (customer.disabled)
        throw Error("This account is switched off. Contact Late Bite.");
      return customer.id;
    }
  }
  throw Error("Check your role, email and password.");
}
// Simulated recovery: the link is shown in an on-screen demo inbox. No email is sent.
export const resetMinutes = 30;
export function requestReset(s: State, email: string, now: number) {
  const who = findEmail(s, email);
  if (!who) return "";
  const token = crypto.randomUUID();
  s.resets = s.resets
    .filter((r) => r.email !== who.email)
    .concat({ token, email: who.email, at: now, used: false });
  return token;
}
export function completeReset(
  s: State,
  token: string,
  password: string,
  now: number,
) {
  const r = s.resets.find((x) => x.token === token);
  if (!r || r.used || now - r.at > resetMinutes * 60000)
    throw Error("This reset link has expired or was already used.");
  const problem = passwordProblem(password);
  if (problem) throw Error(problem);
  const who = findEmail(s, r.email);
  if (!who) throw Error("Account not found.");
  who.password = demoHash(password);
  r.used = true;
}
// A tab holds only its current identity. Operations and per-customer bags persist together.
export const repository: Repository = {
  load() {
    const raw = localStorage.getItem(key);
    const s: State = raw ? JSON.parse(raw) : seed();
    if (!s.bags)
      s.bags = s.user
        ? {
            [s.user]: {
              cart: s.cart,
              chosen: s.chosen,
              priority: s.priority,
              changed: s.changed,
            },
          }
        : {};
    const id = sessionStorage.getItem(sessionKey) || "";
    s.user =
      s.admins.some((a) => a.id === id && a.active) ||
      s.people.some((p) => p.id === id && !p.disabled)
        ? id
        : "";
    const bag = s.bags[s.user];
    s.cart = bag?.cart || [];
    s.chosen = bag?.chosen || "";
    s.priority = bag?.priority || false;
    s.changed = bag?.changed || false;
    evaluate(s);
    if (!Array.isArray(s.orders) || !s.riders || !s.attempts || !s.admins)
      throw Error("Invalid data");
    return s;
  },
  save(s) {
    const bags = { ...s.bags };
    if (profile(s))
      bags[s.user] = {
        cart: s.cart,
        chosen: s.chosen,
        priority: s.priority,
        changed: s.changed,
      };
    localStorage.setItem(
      key,
      JSON.stringify({
        ...s,
        bags,
        user: "",
        cart: [],
        chosen: "",
        priority: false,
        changed: false,
      }),
    );
  },
};
