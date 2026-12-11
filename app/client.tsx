"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import {
  ArrowRight,
  ShoppingBag,
  UserRound,
  MapPin,
  ChevronDown,
  Clock3,
  ClipboardList,
  Bike,
  Building2,
  X,
  Menu as MenuIcon,
  Plus,
  Minus,
  ArrowUpRight,
} from "lucide-react";
import {
  State,
  repository,
  sessionKey,
  authenticate,
  admin as staffAccount,
  customerPassword,
  ownerPassword,
  staffPassword,
  passwordProblem,
  requestReset,
  completeReset,
  resetMinutes,
  stages,
  seed,
  profile,
  evaluate,
  money,
  hm,
  locationName,
  dated,
  add,
  MenuItem,
  drinkChoices,
  Quote,
  whereabouts,
  terminal,
  nextRef,
  begin,
  simulator,
  Order,
  valid,
  CustomerProfile,
  demoHash,
} from "../lib/domain";
import Admin from "./owner";
type Session = {
  s: State;
  path: string;
  save: (fn: (d: State) => void, to?: string, message?: string) => void;
  choose: () => void;
};
export const Context = createContext<Session>(null!);
export const useDemo = () => useContext(Context);
export const go = (path: string) => location.assign(path);
export function Link({
  to,
  children,
  kind = "primary",
}: {
  to: string;
  children: ReactNode;
  kind?: string;
}) {
  return (
    <a className={"btn " + kind} href={to}>
      {children}
      <ArrowRight size={20} />
    </a>
  );
}
export function reset() {
  if (confirm("Discard all demo changes in this browser?")) {
    sessionStorage.removeItem(sessionKey);
    repository.save(seed());
    go("/");
  }
}
export default function App() {
  const [s, set] = useState<State>(),
    [msg, say] = useState(""),
    [bad, fail] = useState(false),
    [nav, toggle] = useState(false),
    [search, find] = useState(""),
    [, tick] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  // Re-check opening hours against the real clock every 30 seconds.
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    function read() {
      try {
        const next = repository.load();
        set(next);
      } catch {
        fail(true);
      }
    }
    read();
    function sync() {
      read();
      if (location.pathname === "/checkout")
        say("Demo updated. Review the latest items, slot and charges.");
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", read);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", read);
    };
  }, []);
  if (bad)
    return <button onClick={reset}>Cannot read demo data. Reset demo</button>;
  if (!s) return <main aria-live="polite">Loading Late Bite…</main>;
  const path = location.pathname,
    p = profile(s),
    { closed } = evaluate(s),
    count = s.cart.reduce((n, x) => n + x.qty, 0);
  function save(fn: (d: State) => void, to?: string, message = "") {
    try {
      const d = repository.load();
      if (JSON.stringify(s) !== JSON.stringify(d)) {
        set(d);
        throw Error("Demo data changed. Review and try again.");
      }
      const old = evaluate(d).quote;
      fn(d);
      if (
        d.cart.length &&
        path.startsWith("/admin") &&
        JSON.stringify(old) !== JSON.stringify(evaluate(d).quote)
      )
        d.changed = true;
      if (!d.cart.length) d.changed = false;
      repository.save(d);
      set(repository.load());
      say(message);
      if (to) go(to);
    } catch (e) {
      say((e as Error).message);
    }
  }
  const owner = !!staffAccount(s),
    admin = path.startsWith("/admin");
  const login =
    path === "/sign-in" ||
    (admin && !owner) ||
    (!p &&
      !admin &&
      !info[path] &&
      !["/", "/register", "/forgot-password", "/reset-password"].includes(
        path,
      ));
  const choose = () => (p ? modal.current?.showModal() : go("/sign-in"));
  const matches = s.residences.filter(
    (r) =>
      r.active && locationName(r).toLowerCase().includes(search.toLowerCase()),
  );
  const links = [
    ["/", "Home"],
    ["/order", "Menu"],
    ["/snacks", "Snacks"],
    ["/account/orders", "My orders"],
    ["/help", "Help"],
  ];
  return (
    <Context.Provider value={{ s, path, save, choose }}>
      <div className="bar">
        <div className="wrap flex items-center justify-between gap-2">
          <span>Beta · Test orders only · No charges</span>
          <div className="flex items-center gap-4">
            <label
              className={
                "flex items-center gap-1" + (s.testClock ? " test-on" : "")
              }
            >
              <Clock3 size={15} />
              <span className="wide">
                {s.testClock ? "Test clock on" : "Time"}
              </span>
              <select
                aria-label="Clock"
                value={s.testClock ? s.clock : "live"}
                onChange={(e) =>
                  save((d) => {
                    d.testClock = e.target.value !== "live";
                    if (d.testClock) d.clock = +e.target.value;
                    if (d.cart.length) d.changed = true;
                  })
                }
              >
                <option value="live">Real time (SAST)</option>
                {[1260, 1320, 1330, 1395, 1440, 1560, 1740, 1799, 1800].map(
                  (n) => (
                    <option key={n} value={n}>
                      Test {hm(n)} SAST
                    </option>
                  ),
                )}
              </select>
            </label>
            <a href="/admin" target="_blank" rel="noopener">
              Owner portal <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
      <header>
        <div className="wrap flex items-center justify-between gap-3">
          <a href="/" className="logo">
            <img src="/logo.png" alt="Late Bite" />
          </a>
          {owner && admin ? (
            <>
              <b>Operations</b>
              <button className="btn dark" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <nav className={nav ? "show" : ""}>
                {links.map(([url, name]) => (
                  <a
                    key={url}
                    href={url}
                    className={path === url ? "active" : ""}
                  >
                    {name}
                  </a>
                ))}
              </nav>
              <div className="flex items-center gap-4">
                <a aria-label="Account" href={p ? "/account" : "/sign-in"}>
                  <UserRound />
                  <span className="wide">
                    {p ? p.name.split(" ")[0] : "Sign in"}
                  </span>
                </a>
                <a className="btn dark" href="/cart">
                  <ShoppingBag size={19} />
                  Bag ({count})
                </a>
                <button
                  className="mobile"
                  aria-label="Navigation"
                  aria-expanded={nav}
                  onClick={() => toggle(!nav)}
                >
                  {nav ? <X /> : <MenuIcon />}
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      {msg && (
        <button role="alert" className="toast" onClick={() => say("")}>
          {msg}
          <X size={18} />
        </button>
      )}
      <dialog ref={modal} aria-label="Choose residence">
        <div className="row">
          <h2>Your residence</h2>
          <button aria-label="Close" onClick={() => modal.current?.close()}>
            <X />
          </button>
        </div>
        <p>Auckland Park · Building entrance only</p>
        <input
          aria-label="Search residences"
          placeholder="Search name or address"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        {!matches.length && (
          <p>No matching residences. Try a shorter search.</p>
        )}
        {[false, true].map((c) => (
          <section key={String(c)}>
            <h3>{c ? "On campus" : "Off campus"}</h3>
            {matches
              .filter((r) => r.campus === c)
              .map((r) => (
                <button
                  className="stop"
                  key={r.id}
                  onClick={() => {
                    save((d) => {
                      profile(d).residence = r.id;
                    });
                    modal.current?.close();
                    find("");
                  }}
                >
                  {locationName(r)}
                </button>
              ))}
          </section>
        ))}
      </dialog>
      {login ? (
        <Login s={s} admin={admin} path={path} />
      ) : path === "/" ? (
        <Home />
      ) : (
        <main className="wrap page">
          {closed && !path.startsWith("/admin") && (
            <p className="notice">
              {closed} · You can still browse and track orders.
            </p>
          )}
          <Routes />
        </main>
      )}
      <footer>
        <div className="wrap flex flex-wrap items-center justify-between gap-4">
          <b>Late Bite © 2026</b>
          <a href="/help">Help</a>
          <a href="/policies/delivery">Delivery</a>
          <a href="/policies/refunds">Refunds</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <button onClick={reset}>Reset demo</button>
        </div>
      </footer>
    </Context.Provider>
  );
}
function ResidenceButton() {
  const { s, choose } = useDemo();
  return (
    <button className="res" onClick={choose}>
      <MapPin size={22} />
      <span>
        {locationName(
          s.residences.find((r) => r.active && r.id === profile(s)?.residence),
        )}
      </span>
      <ChevronDown size={19} />
    </button>
  );
}
function Home() {
  const { s } = useDemo(),
    { closed } = evaluate(s);
  return (
    <main>
      <section className="wrap hero">
        <div className="intro">
          <div className="eyebrow">
            <i className={closed ? "off" : ""} />
            {closed ? "Closed" : "Open now"}
            {s.testClock && " · Test clock"} <em /> 22:00 – 06:00 SAST
          </div>
          <h1>
            Late night.
            <br />
            <span>Big bites.</span>
          </h1>
          <p>
            Meals and snacks delivered to your residence entrance in Auckland
            Park.
          </p>
          <div className="actions">
            <ResidenceButton />
            <Link to="/order">Start order</Link>
          </div>
          {closed && <b>{closed}</b>}
        </div>
        <img
          src="/night.svg"
          className="art"
          alt="A courier riding across the city under a crescent moon"
        />
      </section>
      <section className="how">
        <div className="wrap steps">
          <h2>
            How it <br />
            works<span>.</span>
          </h2>
          {[
            [
              ClipboardList,
              "Pick your bites",
              "Mix up to two restaurants and add snacks.",
            ],
            [
              Bike,
              "Choose a slot",
              "Select an available delivery time for tonight.",
            ],
            [Building2, "Meet outside", "Collect at your residence entrance."],
          ].map(([Icon, title, copy], i) => (
            <div key={i}>
              <Icon size={36} strokeWidth={1.8} />
              <h3>{String(title)}</h3>
              <p>{String(copy)}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
const info: Record<string, string[]> = {
  "/help": [
    "Help",
    "Where do you deliver?",
    "Choose a listed Auckland Park residence. Meet your rider at the entrance.",
    "How does it work?",
    "Late Bite buys and collects your selections. Track progress in My orders. Priority gives preferential handling within your slot without an earlier delivery guarantee.",
    "Need help with an order?",
    "Support contact details are pending client approval. This demo sends no messages.",
  ],
  "/policies/delivery": [
    "Delivery",
    "Tonight only",
    "Order between 22:00 and 06:00 SAST while slots remain. A second restaurant adds a fee and requires a later slot. Drop-off is at the building entrance.",
  ],
  "/policies/refunds": [
    "Refunds",
    "Cancellation and refunds",
    "Cancellation and refund decisions are separate. No automatic refunds or substitutions are promised. No funds move in this demo.",
  ],
  "/privacy": [
    "Privacy",
    "Browser data",
    "Use fictional details only. This browser stores profiles and orders, visible to anyone using this demo. Reset demo to erase changes.",
  ],
  "/terms": [
    "Terms",
    "Prototype use",
    "No restaurant partnerships, live orders or payments. Menus and charges are examples only.",
  ],
};
function Routes() {
  const { path, s } = useDemo();
  if (path.startsWith("/admin")) return <Admin />;
  if (path === "/order" || path === "/snacks") return <Menu />;
  if (path === "/cart" || path === "/checkout") return <Basket />;
  if (path === "/checkout/demo-payment") return <Payment />;
  if (path.startsWith("/orders/")) {
    const o = s.orders.find(
      (x) => x.ref === path.split("/")[2] && x.person.id === s.user,
    );
    return o ? (
      <>
        <Receipt o={o} />
        <Link to="/account/orders">My orders</Link>
      </>
    ) : (
      <Link to="/account/orders">Find my orders</Link>
    );
  }
  if (info[path])
    return (
      <section className="panel">
        {info[path].map((t, i) =>
          i === 0 ? (
            <h1 key={i}>{t}</h1>
          ) : i % 2 ? (
            <h3 key={i}>{t}</h3>
          ) : (
            <p key={i}>{t}</p>
          ),
        )}
        <small>Draft · Final wording pending client approval</small>
        <Link to="/order">Browse menu</Link>
      </section>
    );
  return <Account />;
}

function Menu() {
  const { s, path, save } = useDemo(),
    snacks = path === "/snacks";
  const [query, set] = useState(""),
    [cat, filter] = useState(""),
    [branch, pick] = useState("");
  const outlets = snacks
    ? [{ id: "", name: "Late Bite snacks", active: true }]
    : s.restaurants.filter((b) => !branch || branch === b.id);
  const all = s.items.filter((i) => outlets.some((b) => b.id === i.branch)),
    list = all.filter(
      (i) =>
        (!cat || cat === i.category) &&
        [
          i.name,
          i.description,
          i.category,
          outlets.find((b) => b.id === i.branch)?.name,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const { quote, two } = evaluate(s);
  return (
    <div className={s.simple ? "simple" : ""}>
      <div className="row">
        <h1>{snacks ? "Snacks" : "Tonight’s menu"}</h1>
        <button
          className="btn"
          aria-pressed={s.simple}
          onClick={() =>
            save((d) => {
              d.simple = !d.simple;
            })
          }
        >
          {s.simple ? "Standard view" : "Simplified view"}
        </button>
      </div>
      <p>
        Beta menu · KFC Brixton and McDonald’s prices from Late Bite’s 11 Dec
        lists · Other outlets are samples · Up to two restaurants plus snacks
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        <input
          aria-label="Search menu"
          placeholder="Search menu"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {!snacks && (
          <select
            aria-label="Restaurant"
            value={branch}
            onChange={(e) => {
              pick(e.target.value);
              filter("");
            }}
          >
            <option value="">All restaurants</option>
            {s.restaurants.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Category"
          value={cat}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All categories</option>
          {[...new Set(all.map((i) => i.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {!list.length && <p>No matches. Try a different search or category.</p>}
      {outlets.map(
        (b) =>
          list.some((i) => i.branch === b.id) && (
            <section key={b.id}>
              <h2 className="stripe">
                {b.name} {!b.active && " · Closed"}
              </h2>
              {list
                .filter((i) => i.branch === b.id)
                .map((i) => (
                  <Product key={i.id} i={i} open={b.active} />
                ))}
            </section>
          ),
      )}
      <div className="dock">
        <a href={snacks ? "/order" : "/snacks"}>
          {snacks ? "View menu" : "Add snacks"}
        </a>
        {two && <small>+{money(s.fees.second)} · Later slot</small>}
        <Link to="/cart">View bag · {money(quote.subtotal)}</Link>
      </div>
    </div>
  );
}
function Product({ i, open }: { i: MenuItem; open: boolean }) {
  const { save, s } = useDemo(),
    [option, pick] = useState(i.options[0]?.name || ""),
    [drink, sip] = useState(""),
    [note, set] = useState(""),
    [qty, num] = useState(1);
  const count = s.cart
      .filter((l) => l.id === i.id)
      .reduce((a, l) => a + l.qty, 0),
    chosen = i.options.find((x) => x.name === option),
    drinks = drinkChoices(i, option),
    cup = drinks.find((x) => x.name === drink),
    tbc = !!i.tbc || !!chosen?.tbc || !!cup?.tbc;
  return (
    <article className="product">
      <div>
        <small>{i.category}</small>
        <h3>{i.name}</h3>
        <p>{i.description}</p>
        {open && i.active && (
          <div className="flex gap-3 items-center flex-wrap">
            {i.options.length > 0 && (
              <select
                aria-label={i.name + " size"}
                value={option}
                onChange={(e) => pick(e.target.value)}
              >
                {i.options.map((o) => (
                  <option value={o.name} key={o.name}>
                    {o.name}{" "}
                    {o.tbc
                      ? "· Price TBC"
                      : o.extra
                        ? (o.extra > 0 ? "+" : "−") + money(Math.abs(o.extra))
                        : ""}
                  </option>
                ))}
              </select>
            )}
            {drinks.length > 0 && (
              <select
                aria-label={i.name + " drink"}
                value={drink}
                onChange={(e) => sip(e.target.value)}
              >
                <option value="">Choose drink</option>
                {drinks.map((o) => (
                  <option value={o.name} key={o.name}>
                    {o.name}{" "}
                    {o.tbc
                      ? "· Price TBC"
                      : o.extra
                        ? "+" + money(o.extra)
                        : ""}
                  </option>
                ))}
              </select>
            )}
            <details>
              <summary>Options & notes</summary>
              <input
                aria-label="Item note"
                maxLength={120}
                placeholder="Optional note"
                value={note}
                onChange={(e) => set(e.target.value)}
              />
              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={qty}
                  onChange={(e) => num(+e.target.value)}
                />
              </label>
            </details>
          </div>
        )}
      </div>
      <div className="price">
        <b>
          {tbc
            ? "Price TBC"
            : money((i.price + (chosen?.extra || 0) + (cup?.extra || 0)) * qty)}
        </b>
        <button
          disabled={!i.active || !open || tbc || qty < 1 || qty > 99}
          className="btn primary"
          onClick={() =>
            save((d) =>
              add(d, {
                id: i.id,
                qty,
                note,
                option,
                ...(drinks.length ? { drink } : {}),
              }),
            )
          }
        >
          {!open ? (
            "Closed"
          ) : !i.active ? (
            "Sold out"
          ) : tbc ? (
            "Unavailable"
          ) : (
            <>
              <Plus size={17} /> Add
            </>
          )}
        </button>
        {count > 0 && <small aria-live="polite">{count} in bag</small>}
      </div>
    </article>
  );
}
export function Totals({ q }: { q: Quote }) {
  return (
    <section>
      {[
        ["Subtotal", q.subtotal],
        ["Delivery", q.base],
        ["Second restaurant", q.second],
        ["Priority", q.extra],
        ["Total", q.total],
      ].map(([label, n]) => (
        <div className="row cost" key={label}>
          {label}
          <b>
            {!q.slot && ["Delivery", "Total"].includes(String(label))
              ? "Awaiting slot"
              : money(+n)}
          </b>
        </div>
      ))}
    </section>
  );
}
function Contact() {
  const { s, save } = useDemo(),
    p = profile(s);
  return (
    <div className="stack">
      <small>Fictional details only · Saved in this browser</small>
      {(["name", "email", "phone", "instructions"] as const).map((k) => (
        <label key={k}>
          {
            {
              name: "Full name",
              email: "Email",
              phone: "SA mobile number",
              instructions: "Entrance instructions (optional)",
            }[k]
          }
          <input
            type={k === "email" ? "email" : "text"}
            value={p[k]}
            maxLength={120}
            onChange={(e) =>
              save((d) => {
                if (
                  k === "email" &&
                  d.people.some(
                    (x) =>
                      x.id !== d.user &&
                      x.email.toLowerCase() === e.target.value.toLowerCase(),
                  )
                )
                  throw Error("That demo email belongs to another profile.");
                profile(d)[k] = e.target.value;
              })
            }
          />
        </label>
      ))}
      <ResidenceButton />
    </div>
  );
}
function Basket() {
  const { s, save, path } = useDemo(),
    checkout = path === "/checkout",
    { quote: q, error, slots, two } = evaluate(s);
  if (!s.cart.length)
    return (
      <>
        <h1>Your bag is empty</h1>
        <Link to="/order">Browse menu</Link>
      </>
    );
  if (!profile(s)) return <Link to="/sign-in">Sign in to continue</Link>;
  return (
    <>
      <h1>{checkout ? "Checkout" : "Your bag"}</h1>
      {(s.changed || (s.chosen && q.slot !== s.chosen)) && (
        <p className="notice">
          Your delivery or menu details changed. Review the latest items, slot
          and charges before confirming.
        </p>
      )}
      <div className="columns">
        <section>
          {q.lines.map((l, i) => (
            <div key={i} className="product">
              <div>
                <small>{l.outlet}</small>
                <h3>
                  {l.name} {l.option}
                  {l.drink && " · " + l.drink}
                </h3>
                {l.note}
                {!l.available && <b> · Unavailable</b>}
                <div className="flex gap-3 items-center">
                  <button
                    aria-label="Decrease"
                    className="btn"
                    onClick={() =>
                      save((d) => {
                        if (!--d.cart[i].qty) d.cart.splice(i, 1);
                      })
                    }
                  >
                    <Minus />
                  </button>
                  {l.qty}
                  <button
                    aria-label="Increase"
                    className="btn"
                    disabled={!l.available}
                    onClick={() =>
                      save((d) => add(d, { ...d.cart[i], qty: 1 }))
                    }
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <b>{money(l.qty * l.unit)}</b>
            </div>
          ))}
          <div className="row">
            <a href="/order">Edit menu choices</a>
            <a href="/snacks">Add snacks</a>
          </div>
          {checkout && (
            <>
              <h2>Contact & entrance</h2>
              <Contact />
            </>
          )}
        </section>
        <section className="panel">
          <h2>Delivery</h2>
          {!checkout && <ResidenceButton />}
          {two && (
            <p className="notice">
              Two restaurants add {money(s.fees.second)} and require a later
              slot.
            </p>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={s.priority}
              disabled={!s.fees.enabled && !s.priority}
              onChange={() =>
                save((d) => {
                  d.priority = !d.priority;
                })
              }
            />
            Priority delivery +{money(s.fees.priority)}
          </label>
          <small>
            Preferential handling within your slot. No earlier arrival
            guaranteed.
          </small>
          <label>
            Delivery slot · SAST
            <select
              value={q.slot}
              onChange={(e) =>
                save((d) => {
                  d.chosen = e.target.value;
                })
              }
            >
              {!q.slot && <option value="">No slots available</option>}
              {slots.map((x) => (
                <option key={x.id} disabled={!!x.reason} value={x.id}>
                  {dated(q.night, x.time)} ·{" "}
                  {x.reason || "Cutoff " + hm(x.time - x.cutoff)}
                </option>
              ))}
            </select>
          </label>
          <Totals q={q} />
          {error &&
            (checkout || !q.slot || q.lines.some((l) => !l.available)) && (
              <p role="alert">{error}</p>
            )}
          {checkout ? (
            <button
              className="btn primary"
              disabled={!!error}
              onClick={() => {
                const ref = nextRef(s);
                save((d) => {
                  begin(d, q, ref);
                  d.changed = false;
                }, "/checkout/demo-payment?ref=" + ref);
              }}
            >
              Confirm & review payment <ArrowRight />
            </button>
          ) : (
            <Link to="/checkout">Checkout</Link>
          )}
        </section>
      </div>
    </>
  );
}
function Payment() {
  const { s, save } = useDemo(),
    a = s.attempts.find(
      (x) =>
        x.ref === new URLSearchParams(location.search).get("ref") &&
        x.quote.person.id === s.user,
    );
  if (!a) return <Link to="/checkout">Return to checkout</Link>;
  return (
    <section className="panel">
      <small>Paystack · Simulation only</small>
      <h1>Review payment</h1>
      <b>
        {a.ref} · {a.status}
      </b>
      <p>
        Place a test order to send it to the owner queue. No card details or
        money are required.
      </p>
      <Totals q={a.quote} />
      {a.status === "Pending" &&
        (["Paid", "Failed", "Abandoned"] as const).map((result) => (
          <button
            key={result}
            className={"btn " + (result === "Paid" ? "primary" : "")}
            onClick={(e) => {
              e.currentTarget.disabled = true;
              const button = e.currentTarget;
              setTimeout(() => {
                button.disabled = false;
              }, 800);
              save(
                (d) => simulator.finish(d, a.ref, result),
                result === "Paid" ? "/orders/" + a.ref : undefined,
              );
            }}
          >
            {result === "Paid"
              ? "Place test order · " + money(a.quote.total)
              : result === "Failed"
                ? "Simulate failure"
                : "Cancel payment"}
          </button>
        ))}
      {a.status === "Paid" ? (
        <Link to={"/orders/" + a.ref}>View order</Link>
      ) : (
        <Link kind="dark" to="/checkout">
          Review or retry checkout
        </Link>
      )}
    </section>
  );
}
export function Receipt({ o }: { o: Order }) {
  const { s } = useDemo();
  const rider = s.riders.find((r) => r.id === o.rider);
  const index = stages.findIndex((t) => t === o.status);
  return (
    <section className="panel">
      <small className="ref">Order number</small>
      <h2>
        {o.ref} · {o.status}
      </h2>
      <b>
        Paid · {dated(o.night, o.time)} SAST ·{" "}
        {o.priority ? "Priority" : "Standard"}
      </b>
      <p>
        {locationName(o.stop)} · Entrance
        <br />
        {o.person.instructions}
      </p>
      <div aria-live="polite" className="tracking">
        <b>
          {
            [
              "Order received. Waiting for acceptance.",
              "Your food is being prepared.",
              "Your rider is collecting your order.",
              "Your order is on the way.",
              "Meet your rider at the building entrance.",
              "Delivery complete.",
            ][index]
          }
        </b>
        <p className="where">
          <MapPin size={20} aria-hidden /> {whereabouts(o, rider)}
        </p>
        <dl className="facts">
          {[
            [
              "Assigned to",
              rider ? rider.name + clock(o.assignedAt) : "Not yet",
            ],
            ["Picked up", o.pickedUp ? clock(o.pickedUp).slice(3) : "Not yet"],
            [
              "Delivered",
              o.deliveredAt
                ? clock(o.deliveredAt).slice(3) + " by " + o.deliveredBy
                : "Not yet",
            ],
          ].map(([k, v]) => (
            <div key={k} className="fact">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {index >= 0 && (
          <ol>
            {stages.map((t, i) => (
              <li
                key={t}
                className={i <= index ? "done" : ""}
                aria-current={index === i ? "step" : undefined}
              >
                {i < index ? "✓ " : i + 1 + ". "}
                {t}
              </li>
            ))}
          </ol>
        )}
      </div>
      <h3>Activity</h3>
      {o.events.map((e, i) => (
        <div key={i} className="row cost">
          <b>{e.text}</b>
          {new Date(e.at).toLocaleTimeString("en-GB", {
            timeZone: "Africa/Johannesburg",
          })}
        </div>
      ))}
      <h3>Order details</h3>
      {o.lines.map((l, i) => (
        <div key={i}>
          {l.qty} × {l.name} {l.option}
          {l.drink && " · " + l.drink} · {money(l.unit * l.qty)}
          <small>
            {" "}
            {l.outlet} {l.note}
          </small>
        </div>
      ))}
      <Totals q={o} />
      <b>
        Refund · {o.refund.state} {money(o.refund.amount)}
      </b>
    </section>
  );
}

const clock = (at?: string) =>
  at
    ? " · " +
      new Date(at).toLocaleTimeString("en-GB", {
        timeZone: "Africa/Johannesburg",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
export function History({
  id,
  admin = false,
}: {
  id: string;
  admin?: boolean;
}) {
  const { s } = useDemo(),
    orders = s.orders.filter((o) => o.person.id === id),
    groups: [string, typeof orders][] = [
      ["In progress", orders.filter((o) => !terminal(o))],
      ["Completed", orders.filter((o) => o.status === "Delivered")],
      ["Previous · cancelled", orders.filter((o) => o.status === "Cancelled")],
    ];
  return (
    <section>
      {!orders.length && <p>No orders yet.</p>}
      {groups.map(
        ([title, list]) =>
          orders.length > 0 && (
            <section key={title}>
              <h2 className="stripe">
                {title} ({list.length})
              </h2>
              {!list.length && <p>None.</p>}
              {list.map((o) => (
                <a
                  key={o.ref}
                  className="row product"
                  href={(admin ? "/admin" : "") + "/orders/" + o.ref}
                >
                  <span>
                    <b>
                      {o.ref} · {o.status}
                    </b>
                    <br />
                    <small>
                      {whereabouts(
                        o,
                        s.riders.find((r) => r.id === o.rider),
                      )}
                    </small>
                  </span>
                  <span>
                    {dated(o.night, o.time)} · {money(o.total)}
                  </span>
                  <ArrowRight />
                </a>
              ))}
            </section>
          ),
      )}
    </section>
  );
}
function Account() {
  const { s, save, path } = useDemo(),
    p = profile(s),
    register = path === "/register",
    forgot = path === "/forgot-password",
    resetting = path === "/reset-password",
    [error, warn] = useState(""),
    [inbox, deliver] = useState<string | null>(null);
  if (p && path === "/account/orders")
    return (
      <>
        <h1>My orders</h1>
        <History id={s.user} />
        <Link to="/order">Start order</Link>
      </>
    );
  if (p && path === "/account")
    return (
      <section className="panel">
        <h1>My account</h1>
        <p>Beta profile · Saved in this browser · {p.email}</p>
        <Contact />
        {!valid(p) && <p>Enter valid contact details before checkout.</p>}
        <Link to="/account/orders">My orders</Link>
        <a href="/forgot-password">Change password</a>
        <button className="btn" onClick={signOut}>
          Sign out
        </button>
      </section>
    );
  const token = new URLSearchParams(location.search).get("token") || "";
  if (resetting)
    return (
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            next = String(f.get("password"));
          if (next !== String(f.get("confirm")))
            return warn("Passwords do not match.");
          warn("");
          save((d) => completeReset(d, token, next, Date.now()), "/sign-in");
        }}
      >
        <h1>Choose a new password</h1>
        <p>Links expire after {resetMinutes} minutes and work once.</p>
        <label>
          New password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </label>
        <label>
          Confirm password
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary">Save new password</button>
        <a href="/sign-in">Back to sign in</a>
      </form>
    );
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          get = (k: string) => String(f.get(k) || "").trim(),
          email = get("email").toLowerCase();
        if (forgot) {
          let link = "";
          save((d) => {
            link = requestReset(d, email, Date.now());
          });
          deliver(link);
          return;
        }
        const password = String(f.get("password"));
        const user: CustomerProfile = {
          id: crypto.randomUUID(),
          name: get("name"),
          phone: get("phone"),
          email,
          residence: get("residence"),
          instructions: "",
          password: demoHash(password),
        };
        const problem = !valid(user)
          ? "Check your name, email and SA mobile number."
          : !user.residence
            ? "Select your residence."
            : passwordProblem(password) ||
              (password !== String(f.get("confirm"))
                ? "Passwords do not match."
                : "");
        if (problem) return warn(problem);
        warn("");
        save((d) => {
          if (
            d.people.some((x) => x.email.toLowerCase() === email) ||
            d.admins.some((x) => x.email.toLowerCase() === email)
          )
            throw Error("An account with this email exists. Sign in instead.");
          d.people.push(user);
          d.user = user.id;
          sessionStorage.setItem(sessionKey, user.id);
        }, "/order");
      }}
    >
      <h1>{forgot ? "Reset password" : "Create your account"}</h1>
      <p>
        {forgot
          ? "Enter your account email. In this beta the reset link appears below instead of being emailed."
          : "Use fictional details only. Passwords are stored in this browser for the demo and are not secure."}
      </p>
      {register && (
        <>
          <label>
            Full name
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            SA mobile
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="071 234 5678"
              required
            />
          </label>
        </>
      )}
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      {register && (
        <>
          <label>
            Select residence
            <select name="residence" required defaultValue="">
              <option value="" disabled>
                Choose your residence
              </option>
              {[false, true].map((c) => (
                <optgroup
                  key={String(c)}
                  label={c ? "On campus" : "Off campus"}
                >
                  {s.residences
                    .filter((r) => r.active && r.campus === c)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {locationName(r)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <small>At least 8 characters with letters and a number.</small>
          </label>
          <label>
            Confirm password
            <input
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary">
        {forgot ? "Send reset link" : "Create account"}
      </button>
      {inbox !== null && (
        <section className="notice" role="status">
          <b>Demo inbox</b>
          <p>
            If an account exists for that email, a reset link is sent. No real
            email leaves this browser.
          </p>
          {inbox ? (
            <a href={"/reset-password?token=" + inbox}>
              Late Bite · Reset your password →
            </a>
          ) : (
            <small>No message. That email has no account in this demo.</small>
          )}
        </section>
      )}
      <a href="/sign-in">
        {register ? "Already have an account? Sign in" : "Back to sign in"}
      </a>
    </form>
  );
}

function signOut() {
  sessionStorage.removeItem(sessionKey);
  go("/sign-in");
}
function Login({ s, admin, path }: { s: State; admin: boolean; path: string }) {
  const [owner, role] = useState(admin),
    [email, address] = useState(""),
    [password, code] = useState(""),
    [error, warn] = useState("");
  function change(value: boolean) {
    role(value);
    address("");
    code("");
    warn("");
  }
  return (
    <main className="wrap entry">
      <section>
        <small>Auckland Park · Beta access</small>
        <h1>
          {owner ? "Owner" : "Customer"} <br />
          sign in<span>.</span>
        </h1>
        <p>
          {owner
            ? "Receive orders, assign riders and manage tonight’s deliveries."
            : "Order your favourites and follow your delivery to the entrance."}
        </p>
        <img src="/night.svg" alt="" />
      </section>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const id = authenticate(s, email, password, owner);
            sessionStorage.setItem(sessionKey, id);
            go(
              owner
                ? admin
                  ? path
                  : "/admin"
                : admin || path === "/sign-in"
                  ? "/order"
                  : location.pathname + location.search,
            );
          } catch (e) {
            warn((e as Error).message);
          }
        }}
      >
        <div className="roles">
          {["Customer", "Owner"].map((t, i) => (
            <button
              type="button"
              key={t}
              aria-pressed={owner === !!i}
              onClick={() => change(!!i)}
            >
              {t}
            </button>
          ))}
        </div>
        <label>
          Email address
          <input
            required
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => address(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => code(e.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary">
          Sign in <ArrowRight />
        </button>
        <fieldset>
          <legend>Test accounts</legend>
          {(owner
            ? s.admins
                .filter((a) => a.active)
                .map((a) => ({
                  name: a.name,
                  email: a.email,
                  key: a.role === "owner" ? ownerPassword : staffPassword,
                }))
            : s.people
                .filter((x) => !x.disabled)
                .slice(0, 5)
                .map((x) => ({ ...x, key: customerPassword }))
          ).map((p) => (
            <button
              className="persona"
              type="button"
              key={p.email}
              onClick={() => {
                address(p.email);
                code(p.key);
                warn("");
              }}
            >
              <b>{p.name}</b>
              <span>{p.email}</span>
            </button>
          ))}
        </fieldset>
        <a href="/forgot-password">Forgot password?</a>
        {!owner && <a href="/register">Create an account</a>}
        <p className="hint">
          Select an account to fill in the form. Seeded passwords: customers{" "}
          {customerPassword}, owner {ownerPassword}, staff {staffPassword}.
          Fictional details only. Orders sync between tabs in this browser.
        </p>
      </form>
    </main>
  );
}
