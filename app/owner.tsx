import { useState } from "react";
import { useDemo, Receipt, History, reset, Context } from "./client";
import {
  Order,
  State,
  operation,
  terminal,
  stages,
  money,
  dated,
  locationName,
  csv,
  evaluate,
  hm,
  MenuItem,
  Residence,
  Rider,
  RestaurantBranch,
  DeliverySlot,
  AdminUser,
  admin,
  isOwner,
  demoHash,
  passwordProblem,
  priceMissing,
  canComplete,
  scope,
} from "../lib/domain";
const pages = [
  "orders",
  "completed",
  "riders",
  "restaurants",
  "menu",
  "snacks",
  "residences",
  "slots",
  "settings",
  "customers",
  "team",
];
// Staff see only their own deliveries and the catalogue; everything else is owner only.
const ownerOnly = ["riders", "slots", "settings", "customers", "team"];
const label = (page: string) =>
  ({ riders: "drivers", restaurants: "stores" })[page] || page;
export default function Admin() {
  const session = useDemo();
  return (
    <Context.Provider value={{ ...session, s: scope(session.s) }}>
      <Desktop />
    </Context.Provider>
  );
}
function Desktop() {
  const { s, path, save } = useDemo(),
    [, , page, ref] = path.split("/"),
    order = s.orders.find((o) => o.ref === ref);
  return (
    <>
      <div className="row">
        <h1>Order desk</h1>
        {isOwner(s) && (
          <button
            className="btn dark"
            onClick={() =>
              save((d) => {
                d.fees.paused = !d.fees.paused;
              })
            }
          >
            {s.fees.paused ? "Resume orders" : "Pause orders"}
          </button>
        )}
      </div>
      <p>
        Beta · Orders update across tabs in this browser. Settings are
        provisional.
      </p>
      <div className="tabs">
        <a href="/admin">Overview</a>
        {pages
          .filter((x) => isOwner(s) || !ownerOnly.includes(x))
          .map((x) => (
            <a
              className={x === page ? "selected" : ""}
              href={"/admin/" + x}
              key={x}
            >
              {label(x)}
            </a>
          ))}
      </div>
      {isOwner(s) && s.orders[0] && s.orders[0].ref !== s.seen && (
        <a
          href={"/admin/orders/" + s.orders[0].ref}
          role="status"
          className="btn primary"
          onClick={() =>
            save((d) => {
              d.seen = d.orders[0].ref;
            })
          }
        >
          New order · {s.orders[0].ref} · Review order →
        </a>
      )}
      <p>
        Signed in as {admin(s)?.name} · {admin(s)?.role}
        {!isOwner(s) &&
          " · You see only orders assigned to you. The owner assigns orders."}
      </p>
      {ownerOnly.includes(page) && !isOwner(s) ? (
        <p role="alert">Only the owner can open {label(page)}.</p>
      ) : ref && !order ? (
        <p role="alert">
          {isOwner(s)
            ? "Order not found."
            : "This order is not assigned to you."}
        </p>
      ) : order ? (
        <Detail o={order} />
      ) : page === "completed" ? (
        <Desk only="Completed" />
      ) : !page || page === "orders" ? (
        page ? (
          <Queue />
        ) : (
          <Desk />
        )
      ) : page === "settings" ? (
        <Settings />
      ) : page === "customers" ? (
        <Customers />
      ) : page === "team" ? (
        <Team />
      ) : (
        <Manage key={page} page={page} />
      )}
    </>
  );
}
function Customers() {
  const { s, save } = useDemo(),
    [q, set] = useState("");
  return (
    <>
      <input
        aria-label="Find customer"
        placeholder="Find by name, email or phone"
        onChange={(e) => set(e.target.value)}
      />
      {s.people
        .filter((x) =>
          [x.name, x.email, x.phone]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
        .map((p) => (
          <details key={p.id}>
            <summary>{p.name}</summary>
            {p.email} · {p.phone} ·{" "}
            {locationName(s.residences.find((r) => r.id === p.residence))}
            {p.disabled && <strong> · Switched off</strong>}{" "}
            <button
              className="btn"
              onClick={() =>
                save(
                  (d) => {
                    const x = d.people.find((y) => y.id === p.id)!;
                    x.disabled = !x.disabled;
                  },
                  undefined,
                  p.disabled ? "Account switched on" : "Account switched off",
                )
              }
            >
              {p.disabled ? "Switch on" : "Switch off"}
            </button>
            <History admin id={p.id} />
          </details>
        ))}
    </>
  );
}
function Queue() {
  const { s } = useDemo(),
    [filters, set] = useState<Record<string, string>>({});
  const entries = s.attempts.map((a) => {
    const o = s.orders.find((x) => x.ref === a.ref),
      q = a.quote;
    return {
      a,
      o,
      q,
      fields: {
        Night: [q.night],
        Slot: [hm(q.time)],
        Status: [o?.status || "Unpaid"],
        Payment: [a.status],
        Restaurant: q.lines.map((l) => l.outlet),
        Residence: [locationName(q.stop)],
        Rider: [s.riders.find((r) => r.id === o?.rider)?.name || "Unassigned"],
        Delivery: [q.priority ? "Priority" : "Standard"],
      } as Record<string, string[]>,
    };
  });
  const list = entries.filter((e) =>
    Object.entries(filters).every(([k, v]) => !v || e.fields[k].includes(v)),
  );
  const sum = (fn: (o: Order) => number) =>
    list.reduce((n, e) => n + (e.o ? fn(e.o) : 0), 0);
  function download() {
    const rows = list.map(({ a, o, q, fields }) => [
      a.ref,
      o?.events[0].at,
      q.night,
      dated(q.night, q.time),
      a.status,
      o?.status,
      o?.refund.state,
      o?.refund.amount,
      q.total,
      fields.Rider[0],
      q.person.name,
      locationName(q.stop),
    ]);
    const url = URL.createObjectURL(
        new Blob(
          [
            csv([
              [
                "Reference",
                "Created UTC",
                "Night",
                "Slot SAST",
                "Payment",
                "Status",
                "Refund",
                "Refund cents",
                "Total cents",
                "Rider",
                "Customer",
                "Residence",
              ],
              ...rows,
            ]),
          ],
          { type: "text/csv" },
        ),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "late-bite.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.keys(entries[0]?.fields || {}).map((k) => (
          <label key={k}>
            {k}
            <select
              value={filters[k] || ""}
              onChange={(e) => set({ ...filters, [k]: e.target.value })}
            >
              <option value="">All</option>
              {[...new Set(entries.flatMap((e) => e.fields[k]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="stripe row">
        <b>
          {sum(() => 1)} paid · Gross {money(sum((o) => o.total))}
        </b>
        <span>
          {sum((o) => +(o.status === "Cancelled"))} cancelled · Refunded{" "}
          {money(
            sum((o) => (o.refund.state === "Completed" ? o.refund.amount : 0)),
          )}
        </span>
        <button className="btn primary" onClick={download}>
          Export CSV
        </button>
      </div>
      {!list.length && <p>No matches. Change filters.</p>}
      {list.map(({ a, o, q, fields }) => (
        <article className="product" key={a.ref}>
          <div>
            <h3>
              {a.ref} · {a.status} · {o?.status || "No booking"}
            </h3>
            <b>
              {dated(q.night, q.time)} · {fields.Delivery} · {money(q.total)}
            </b>
            <p>
              {q.person.name} · {q.person.phone} · {fields.Residence}
            </p>
            {q.lines.map((l, i) => (
              <div key={i}>
                {l.outlet} · {l.qty} × {l.name} {l.option}
                {l.drink && " · " + l.drink}
              </div>
            ))}
            <b>
              {fields.Rider}{" "}
              {o?.rider &&
                !terminal(o) &&
                !s.riders.find((r) => r.id === o.rider)?.active &&
                " · Reassign inactive rider"}{" "}
              {o?.issue}
            </b>
          </div>
          {o && (
            <a className="btn" href={"/admin/orders/" + o.ref}>
              Manage
            </a>
          )}
        </article>
      ))}
    </>
  );
}
function Detail({ o }: { o: Order }) {
  const { s, save } = useDemo(),
    [note, set] = useState(""),
    holder = s.riders.find((r) => r.id === o.rider),
    owner = isOwner(s),
    next = stages[stages.findIndex((t) => t === o.status) + 1];
  function change(fn: (d: State, x: Order) => void) {
    save((d) =>
      fn(
        d,
        d.orders.find((x) => x.ref === o.ref)!,
      ),
    );
  }
  return (
    <div className="columns">
      <Receipt o={o} />
      <section className="panel">
        <h2>Fulfilment</h2>
        <b>
          {o.person.name} · {o.person.phone}
        </b>
        {!terminal(o) && (
          <>
            {owner && (
              <label>
                Assign rider
                <select
                  value={o.rider}
                  onChange={(e) =>
                    change((d, x) => operation(d, x, "assign", e.target.value))
                  }
                >
                  <option disabled value="">
                    Select rider
                  </option>
                  {[true, false].map((team) => (
                    <optgroup
                      key={String(team)}
                      label={team ? "Late Bite team" : "Drivers"}
                    >
                      {s.riders
                        .filter((r) => !!r.admin === team)
                        .map((r) => (
                          <option key={r.id} value={r.id} disabled={!r.active}>
                            {r.name}
                            {r.admin === s.user ? " (me)" : ""}
                            {!r.active ? " · Inactive" : ""}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}
            {owner && holder?.admin !== s.user && (
              <button
                className="btn dark"
                onClick={() =>
                  change((d, x) => operation(d, x, "assign", "me"))
                }
              >
                Assign to me
              </button>
            )}
            <p>
              Assigned to {holder?.name || "nobody yet"}
              {o.assignedAt &&
                " · " +
                  new Date(o.assignedAt).toLocaleTimeString("en-GB", {
                    timeZone: "Africa/Johannesburg",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
            </p>
            {next === "Delivered" && !canComplete(s, o) ? (
              <p role="status">
                Waiting for {holder?.name} to mark this order delivered.
              </p>
            ) : (
              <button
                className="btn primary"
                onClick={() => change((d, x) => operation(d, x, "advance"))}
              >
                {o.status === "Received"
                  ? "Accept & prepare"
                  : next === "On the way"
                    ? "Picked up · Move to On the way"
                    : next === "Delivered"
                      ? "Mark delivered · Complete"
                      : "Move to " + next}
              </button>
            )}
            {next !== "Delivered" && canComplete(s, o) && (
              <button
                className="btn"
                onClick={() => change((d, x) => operation(d, x, "complete"))}
              >
                Mark delivered now
              </button>
            )}
            <label>
              {owner ? "Issue or cancellation reason" : "Issue note"}
              <input
                maxLength={180}
                value={note}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <small>
              Contact and substitution policy pending. Original order stays
              unchanged.
            </small>
            <button
              className="btn"
              onClick={() => change((d, x) => operation(d, x, "issue", note))}
            >
              Record issue
            </button>
            {owner && (
              <button
                className="btn"
                onClick={() => {
                  if (confirm("Cancel this order?"))
                    change((d, x) => operation(d, x, "cancel", note));
                }}
              >
                Cancel order
              </button>
            )}
          </>
        )}
        {owner && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              change((d, x) => {
                const amount = Math.round(+String(f.get("amount")) * 100),
                  state = f.get("state") as Order["refund"]["state"];
                if (
                  amount > x.total ||
                  amount < 0 ||
                  (state !== "None" && !amount)
                )
                  throw Error("Check refund amount.");
                x.refund = { amount: state === "None" ? 0 : amount, state };
              });
            }}
          >
            <label>
              Refund record
              <select name="state" defaultValue={o.refund.state}>
                {["None", "Pending", "Completed", "Failed"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Amount (R)
              <input
                type="number"
                step=".01"
                min="0"
                max={o.total / 100}
                name="amount"
                defaultValue={o.refund.amount / 100}
              />
            </label>
            <button className="btn">Record only · No transfer</button>
          </form>
        )}
      </section>
    </div>
  );
}
function Settings() {
  const { s, save } = useDemo();
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save(
          (d) => {
            for (const k of [
              "early",
              "late",
              "second",
              "priority",
              "delay",
            ] as const)
              d.fees[k] = Math.round(
                Number(f.get(k)) * (k === "delay" ? 1 : 100),
              );
            d.fees.enabled = f.has("enabled");
          },
          undefined,
          "Settings saved",
        );
      }}
    >
      <h2>Demo assumptions</h2>
      {(["early", "late", "second", "priority", "delay"] as const).map(
        (k, i) => (
          <label key={k}>
            {
              [
                "Before midnight (R)",
                "From midnight (R)",
                "Second restaurant (R)",
                "Priority (R)",
                "Minimum slot delay",
              ][i]
            }
            <input
              name={k}
              type="number"
              min={i === 4 ? 1 : 0}
              max={i === 4 ? 14 : 10000}
              required
              step={i === 4 ? 1 : 0.01}
              defaultValue={s.fees[k] / (i === 4 ? 1 : 100)}
            />
          </label>
        ),
      )}
      <label>
        <input name="enabled" type="checkbox" defaultChecked={s.fees.enabled} />{" "}
        Offer Priority
      </label>
      <button className="btn primary">Save settings</button>
      <button type="button" className="btn" onClick={reset}>
        Reset demo
      </button>
    </form>
  );
}

type RecordType =
  RestaurantBranch | Residence | Rider | MenuItem | DeliverySlot;
function Manage({ page }: { page: string }) {
  const { s, save } = useDemo(),
    [edit, set] = useState(""),
    [missing, only] = useState(false),
    [outlet, show] = useState(""),
    { slots, quote } = evaluate(s);
  const catalog = page === "menu" || page === "snacks",
    slot = page === "slots",
    rider = page === "riders",
    res = page === "residences";
  const rows: RecordType[] = catalog
    ? s.items.filter(
        (i) =>
          !!i.branch === (page === "menu") &&
          (!outlet || i.branch === outlet) &&
          (!missing || priceMissing(i)),
      )
    : slot
      ? slots
      : rider
        ? s.riders
        : res
          ? s.residences
          : s.restaurants;
  function editor(row?: RecordType) {
    const i = row as (MenuItem & Residence & Rider & DeliverySlot) | undefined;
    return (
      <form
        className="panel"
        key={edit}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            get = (k: string) => String(f.get(k) || "").trim();
          save(
            (d) => {
              const id = i?.id || crypto.randomUUID(),
                active = f.has("active"),
                name = get("name");
              if (!slot && !name) throw Error("Enter a name.");
              function upsert<T extends { id: string }>(arr: T[], item: T) {
                const idx = arr.findIndex((x) => x.id === id);
                if (idx === -1) arr.push(item);
                else arr[idx] = item;
              }
              if (slot) {
                const [h, m] = get("time").split(":").map(Number),
                  time = (h < 6 ? h + 24 : h) * 60 + m,
                  capacity = +get("capacity"),
                  limit = +get("limit"),
                  cutoff = +get("cutoff");
                const bookings = slots.find((x) => x.id === id);
                if (
                  time < 1320 ||
                  time >= 1800 ||
                  time - cutoff < 1320 ||
                  limit > capacity ||
                  slots.some((x) => x.id !== id && x.time === time)
                )
                  throw Error(
                    "Check overnight time, duplicate slots, cutoff and Priority limit.",
                  );
                if (
                  bookings &&
                  (bookings.count > capacity ||
                    bookings.priorityCount > limit ||
                    (bookings.count && time !== i?.time))
                )
                  throw Error(
                    "Preserve the time and capacity of booked orders.",
                  );
                upsert(d.slots, { id, active, time, capacity, limit, cutoff });
              } else if (rider)
                upsert(d.riders, {
                  id,
                  active,
                  name,
                  phone: get("phone"),
                  ...(i?.admin ? { admin: i.admin } : {}),
                });
              else if (res)
                upsert(d.residences, {
                  id,
                  name,
                  active,
                  address: get("address") || null,
                  campus: f.has("campus"),
                  verify:
                    !get("address") ||
                    get("address") === "21 Streatly" ||
                    f.has("verify"),
                });
              else if (catalog) {
                const parse = (field: string) => {
                  const list = get(field)
                    ? get(field)
                        .split(",")
                        .map((pair) => {
                          const cut = pair.lastIndexOf(":"),
                            label = pair.slice(0, cut).trim(),
                            price = pair.slice(cut + 1).trim();
                          if (/^tbc$/i.test(price) && label)
                            return { name: label, extra: 0, tbc: true };
                          if (
                            cut < 1 ||
                            !label ||
                            !/^-?\d+(\.\d{1,2})?$/.test(price)
                          )
                            throw Error(
                              "Use name and extra rand amount, e.g. Large:15 or Large:TBC",
                            );
                          return {
                            name: label,
                            extra: Math.round(+price * 100),
                          };
                        })
                    : [];
                  if (new Set(list.map((o) => o.name)).size !== list.length)
                    throw Error("Use distinct option names.");
                  return list;
                };
                const options = parse("options"),
                  drinks = parse("drinks"),
                  rand = get("price"),
                  tbc = rand === "";
                const drinksFor = get("drinksFor")
                  ? get("drinksFor")
                      .split(",")
                      .map((x) => x.trim())
                  : undefined;
                if (drinksFor?.some((x) => !options.some((o) => o.name === x)))
                  throw Error("Drinks can only apply to options listed above.");
                const old = d.items.find((x) => x.id === id);
                upsert(d.items, {
                  id,
                  name,
                  active,
                  options,
                  branch: get("branch"),
                  description: get("description"),
                  category: get("category"),
                  price: tbc ? 0 : Math.round(+rand * 100),
                  ...(tbc ? { tbc } : {}),
                  ...(drinks.length ? { drinks } : {}),
                  ...(drinks.length && drinksFor ? { drinksFor } : {}),
                  ...(old?.source ? { source: old.source } : {}),
                });
              } else upsert(d.restaurants, { id, active, name });
              set("");
            },
            undefined,
            "Saved",
          );
        }}
      >
        {!slot && (
          <label>
            Name
            <input required name="name" defaultValue={i?.name} />
          </label>
        )}
        {rider && (
          <label>
            Mobile
            <input
              required
              pattern="(0|[+]27)[6-8][0-9]{8}"
              name="phone"
              defaultValue={i?.phone}
            />
          </label>
        )}
        {res && (
          <>
            <label>
              Address
              <input name="address" defaultValue={i?.address || ""} />
            </label>
            <label>
              <input type="checkbox" name="campus" defaultChecked={i?.campus} />{" "}
              On campus
            </label>
            <label>
              <input type="checkbox" name="verify" defaultChecked={i?.verify} />{" "}
              Needs verification
            </label>
          </>
        )}
        {catalog && (
          <>
            {page === "menu" && (
              <label>
                Restaurant
                <select name="branch" required defaultValue={i?.branch}>
                  {s.restaurants.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Category
              <input required name="category" defaultValue={i?.category} />
            </label>
            <label>
              Description or bundle contents
              <input
                required
                name="description"
                defaultValue={i?.description}
              />
            </label>
            {i?.source && <p className="notice">Source note: {i.source}</p>}
            <label>
              Price (R) · leave blank if to be confirmed
              <input
                type="number"
                name="price"
                min="0"
                max="10000"
                step=".01"
                defaultValue={i?.tbc ? "" : (i?.price || 0) / 100}
              />
            </label>
            <label>
              Options and extra rand (Regular:0, Large:15, Medium:TBC)
              <input
                name="options"
                defaultValue={i?.options
                  .map((x) => x.name + ":" + (x.tbc ? "TBC" : x.extra / 100))
                  .join(", ")}
              />
            </label>
            <label>
              Drink choices and extra rand (Coke Zero:0, Coke:3.5)
              <input
                name="drinks"
                defaultValue={i?.drinks
                  ?.map((x) => x.name + ":" + (x.tbc ? "TBC" : x.extra / 100))
                  .join(", ")}
              />
            </label>
            <label>
              Drinks only with these options (blank for all)
              <input name="drinksFor" defaultValue={i?.drinksFor?.join(", ")} />
            </label>
          </>
        )}
        {slot && (
          <>
            <label>
              Time SAST
              <input
                required
                name="time"
                type="time"
                defaultValue={hm(i?.time ?? 1350)}
              />
            </label>
            {(["capacity", "limit", "cutoff"] as const).map((k, n) => (
              <label key={k}>
                {["Total places", "Priority places", "Cutoff minutes"][n]}
                <input
                  name={k}
                  type="number"
                  required
                  min={n ? 0 : 1}
                  max={n === 2 ? 180 : 500}
                  defaultValue={i?.[k] ?? [5, 2, 15][n]}
                />
              </label>
            ))}
          </>
        )}
        <label>
          <input
            type="checkbox"
            defaultChecked={i?.active ?? true}
            name="active"
          />{" "}
          Active
        </label>
        <div className="row">
          <button className="btn primary">Save</button>
          <button type="button" className="btn" onClick={() => set("")}>
            Cancel
          </button>
        </div>
      </form>
    );
  }
  return (
    <>
      <div className="row">
        <h2>
          {label(page)} {slot && quote.night}
        </h2>
        <button className="btn primary" onClick={() => set("new")}>
          Add new
        </button>
      </div>
      {page === "menu" && (
        <div className="row">
          <select
            aria-label="Filter by store"
            value={outlet}
            onChange={(e) => show(e.target.value)}
          >
            <option value="">All stores</option>
            {s.restaurants.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            className="btn"
            aria-pressed={missing}
            onClick={() => only(!missing)}
          >
            Missing prices ({s.items.filter(priceMissing).length})
          </button>
        </div>
      )}
      {edit === "new" && editor()}
      {rows.map((x) => (
        <section key={x.id}>
          <div className="product">
            <div>
              <b>
                {"time" in x
                  ? dated(quote.night, x.time) +
                    " · " +
                    slots.find((t) => t.id === x.id)?.count +
                    "/" +
                    x.capacity +
                    " booked · " +
                    x.limit +
                    " Priority · " +
                    x.cutoff +
                    " min cutoff"
                  : "address" in x
                    ? locationName(x) + (x.verify ? " · Verify address" : "")
                    : x.name}
              </b>
              {"price" in x &&
                " · " +
                  (x.tbc
                    ? "Price TBC"
                    : money(x.price) +
                      (x.options.length > 1
                        ? " · " +
                          x.options
                            .map((o) =>
                              o.tbc
                                ? o.name + " TBC"
                                : o.name + " " + money(x.price + o.extra),
                            )
                            .join(" · ")
                        : ""))}
              {"price" in x && !!x.drinks?.length && (
                <small className="block">
                  Drinks:{" "}
                  {x.drinks
                    ?.map(
                      (o) =>
                        o.name +
                        (o.tbc ? " TBC" : o.extra ? " +" + money(o.extra) : ""),
                    )
                    .join(" · ")}
                </small>
              )}
              {"price" in x && priceMissing(x) && (
                <strong className="block">Missing price · not orderable</strong>
              )}
              {"phone" in x && " · " + x.phone}
              {!x.active && (
                <strong>
                  {" "}
                  · Inactive{" "}
                  {slot && slots.find((t) => t.id === x.id)?.count
                    ? "· Check existing bookings"
                    : ""}
                </strong>
              )}
              {rider &&
                s.orders
                  .filter((o) => !terminal(o) && o.rider === x.id)
                  .sort((a, b) => a.time - b.time)
                  .map((o) => (
                    <a
                      className="block"
                      key={o.ref}
                      href={"/admin/orders/" + o.ref}
                    >
                      {!x.active && "Reassign · "}
                      {hm(o.time)} ·{" "}
                      {o.lines
                        .map(
                          (l) =>
                            l.outlet +
                            " " +
                            l.qty +
                            " × " +
                            l.name +
                            " " +
                            l.option +
                            (l.drink ? " · " + l.drink : "") +
                            " " +
                            l.note,
                        )
                        .join(", ")}{" "}
                      → {locationName(o.stop)} entrance · {o.person.name}{" "}
                      {o.person.phone}
                    </a>
                  ))}
            </div>
            <button className="btn" onClick={() => set(x.id)}>
              Edit
            </button>
          </div>
          {edit === x.id && editor(x)}
        </section>
      ))}
    </>
  );
}

function Desk({ only }: { only?: string }) {
  const { s } = useDemo(),
    [filter, set] = useState(only || "Active"),
    mine = s.riders.find((r) => r.admin && r.admin === s.user)?.id;
  const active = s.orders.filter((o) => !terminal(o));
  const all: Record<string, Order[]> = {
    Active: active,
    New: active.filter((o) => o.status === "Received"),
    Unassigned: active.filter(
      (o) => !s.riders.some((r) => r.active && r.id === o.rider),
    ),
    "Assigned to me": active.filter((o) => !!mine && o.rider === mine),
    Completed: s.orders
      .filter((o) => o.status === "Delivered")
      .sort((a, b) =>
        String(b.deliveredAt).localeCompare(String(a.deliveredAt)),
      ),
  };
  // Staff work only on their own deliveries.
  const groups = isOwner(s)
    ? all
    : { "Assigned to me": all["Assigned to me"], Completed: all.Completed };
  const shown = groups[filter as keyof typeof groups]
    ? filter
    : "Assigned to me";
  return (
    <section>
      <div className="counts">
        {Object.entries(groups).map(([name, rows]) => (
          <button
            key={name}
            aria-pressed={shown === name}
            onClick={() => set(name)}
          >
            <span>{name}</span>
            <strong>{rows.length}</strong>
          </button>
        ))}
      </div>
      <div className="row stripe">
        <h2>{shown} orders</h2>
        {isOwner(s) && <a href="/admin/orders">All orders & CSV →</a>}
      </div>
      {!groups[shown].length && (
        <p>
          No {shown.toLowerCase()} orders. New orders appear here automatically.
        </p>
      )}
      {groups[shown].map((o) => (
        <article className="ticket" key={o.ref}>
          <div>
            <b className="ref">Order {o.ref}</b>
            <small>
              {hm(o.time)} SAST {o.priority && " · Priority"}
            </small>
            <h3>{o.person.name}</h3>
            <p>{locationName(o.stop)} · Entrance</p>
            {o.lines.map((l, i) => (
              <div key={i}>
                {l.qty} × {l.name} {l.option}
                {l.drink && " · " + l.drink} · {l.outlet}
              </div>
            ))}
          </div>
          <div>
            <b>
              {o.status} · {money(o.total)}
            </b>
            <span>
              {s.riders.find((r) => r.id === o.rider)?.name || "Unassigned"}
              {o.deliveredAt &&
                " · Delivered " +
                  new Date(o.deliveredAt).toLocaleTimeString("en-GB", {
                    timeZone: "Africa/Johannesburg",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
            </span>
            <a className="btn primary" href={"/admin/orders/" + o.ref}>
              {o.status === "Received" ? "Review order" : "View order"} →
            </a>
          </div>
        </article>
      ))}
    </section>
  );
}

function Team() {
  const { s, save } = useDemo(),
    [adding, open] = useState(false),
    me = admin(s);
  return (
    <>
      <div className="row">
        <h2>Team</h2>
        <button className="btn primary" onClick={() => open(!adding)}>
          Add admin user
        </button>
      </div>
      <p>
        Owners manage everything. Staff run orders, drivers, stores, menus and
        residences but cannot open settings or team.
      </p>
      {adding && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              get = (k: string) => String(f.get(k) || "").trim(),
              email = get("email").toLowerCase(),
              password = String(f.get("password"));
            save(
              (d) => {
                if (get("name").length < 2) throw Error("Enter a name.");
                if (!/^[^ @]+@[^ @]+\.[^ @]+$/.test(email))
                  throw Error("Enter a valid email.");
                if (
                  d.admins.some((x) => x.email.toLowerCase() === email) ||
                  d.people.some((x) => x.email.toLowerCase() === email)
                )
                  throw Error("That email is already used.");
                const problem = passwordProblem(password);
                if (problem) throw Error(problem);
                const id = crypto.randomUUID();
                d.riders.push({
                  id: "d-" + id,
                  name: get("name"),
                  phone: "",
                  active: true,
                  admin: id,
                });
                d.admins.push({
                  id,
                  name: get("name"),
                  email,
                  role: get("role") as AdminUser["role"],
                  password: demoHash(password),
                  active: true,
                });
                open(false);
              },
              undefined,
              "Admin user added",
            );
          }}
        >
          <label>
            Name
            <input name="name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          <label>
            Role
            <select name="role" defaultValue="staff">
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <label>
            Temporary password
            <input name="password" type="text" required minLength={8} />
          </label>
          <div className="row">
            <button className="btn primary">Save</button>
            <button type="button" className="btn" onClick={() => open(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {s.admins.map((a) => (
        <div className="product" key={a.id}>
          <div>
            <b>{a.name}</b> · {a.email} · {a.role}
            {!a.active && <strong> · Switched off</strong>}
          </div>
          {a.id !== me?.id && (
            <div className="row">
              <button
                className="btn"
                onClick={() =>
                  save((d) => {
                    const x = d.admins.find((y) => y.id === a.id)!;
                    x.role = x.role === "owner" ? "staff" : "owner";
                  })
                }
              >
                Make {a.role === "owner" ? "staff" : "owner"}
              </button>
              <button
                className="btn"
                onClick={() =>
                  save((d) => {
                    const x = d.admins.find((y) => y.id === a.id)!;
                    x.active = !x.active;
                    const r = d.riders.find((y) => y.admin === a.id);
                    if (r) r.active = x.active;
                  })
                }
              >
                {a.active ? "Switch off" : "Switch on"}
              </button>
            </div>
          )}
        </div>
      ))}
    </>
  );
}
