import { chromium } from "playwright-core";
import assert from "node:assert/strict";
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const baseURL = process.env.BETA_URL || "http://127.0.0.1:3102";
    const context = await browser.newContext({
      baseURL,
      acceptDownloads: true,
    });
    const p = await context.newPage();
    p.setDefaultTimeout(20000);
    const errors: string[] = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const visit = async (url: string) => {
      await p.goto(url);
      await p.locator("header").waitFor();
      await p.evaluate(() => document.fonts.ready);
    };
    const click = async (name: string) =>
      p.getByText(name, { exact: true }).first().click();
    await visit("/sign-in");
    await p.setViewportSize({ width: 360, height: 850 });
    await p.screenshot({ path: "test-results/login.png", fullPage: true });
    await click("Lwazi Mokoena");
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.waitForURL("**/order");
    // By default the site follows real SAST time.
    await visit("/");
    const local = (new Date().getUTCHours() + 2) % 24;
    const openNow = local >= 22 || local < 6;
    await p
      .locator(".eyebrow", { hasText: openNow ? "Open now" : "Closed" })
      .waitFor();
    await p.screenshot({ path: "test-results/home-real-time.png" });
    // The journey below uses the 22:10 test clock so it runs at any hour.
    await p.getByLabel("Clock").selectOption("1330");
    await p.locator(".test-on").waitFor();
    await p.locator(".eyebrow", { hasText: "Open now" }).waitFor();
    await p.screenshot({ path: "test-results/home-test-clock.png" });
    const owner = await p.context().newPage();
    await owner.goto(baseURL + "/admin");
    await owner.getByText("Cwenga Sokupa", { exact: true }).click();
    await owner.getByRole("button", { name: "Sign in", exact: true }).click();
    await owner.getByText("Order desk").waitFor();
    for (const width of [1440, 768, 390, 360]) {
      await p.setViewportSize({ width, height: 900 });
      for (const url of ["/", "/order", "/admin"]) {
        if (url === "/admin") {
          await owner.setViewportSize({ width, height: 900 });
          assert.equal(
            await owner.evaluate(
              () => document.documentElement.scrollWidth - innerWidth,
            ),
            0,
          );
          await owner.screenshot({
            path: "test-results/owner" + width + ".png",
          });
        }
        await visit(url);
        await p.screenshot({
          path: "test-results/" + (url.slice(1) || "home") + width + ".png",
        });
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        console.log(width, url, overflow);
        assert.equal(overflow, 0);
      }
    }
    await visit("/");
    await p.locator(".res").click();
    await p.keyboard.press("Tab");
    assert(
      await p
        .locator("dialog")
        .evaluate((el) => el.contains(document.activeElement)),
    );
    await p.keyboard.press("Escape");
    await p.locator(".res").click();
    await p
      .locator("dialog")
      .getByText(/Twickenham · 35/)
      .click();
    await click("Start order");
    await p.getByText("Add", { exact: true }).first().click();
    await p.getByText("1 in bag").waitFor();
    await p.reload();
    await p.getByText("1 in bag").waitFor();
    await click("Simplified view");
    await click("Add snacks");
    await p.getByText("Add", { exact: true }).first().click();
    await p.getByText("1 in bag").waitFor();
    await visit("/checkout");
    await p.screenshot({ path: "test-results/checkout.png", fullPage: true });
    await click("Confirm & review payment");
    await click("Simulate failure");
    await click("Review or retry checkout");
    await click("Confirm & review payment");
    await p.getByText(/Place test order/).click();
    await p.waitForURL("**/orders/*");
    const url = p.url();

    const ref = url.split("/").pop()!;
    await owner.getByRole("status").filter({ hasText: ref }).click();
    const shot = (page: typeof p, name: string) =>
      page.screenshot({
        path: "test-results/flow-" + name + ".png",
        fullPage: true,
      });
    await p.setViewportSize({ width: 390, height: 900 });
    await shot(p, "1-customer-received");
    await owner.setViewportSize({ width: 1280, height: 900 });
    await owner.getByText("Accept & prepare").click();
    await p.getByText("Your food is being prepared.").waitFor();
    // Cwenga Sokupa (owner) assigns the order to Sipho (staff).
    await owner.getByLabel("Assign rider").selectOption("d4");
    await owner.getByText(/Assigned to Sipho Ops · \d\d:\d\d/).waitFor();
    await shot(owner, "2-owner-assigns-staff");
    await p.getByText(/Sipho Ops · \d\d:\d\d/).waitFor();
    // Sipho signs in and sees only his own deliveries, with no assign controls.
    const sipho = await context.newPage();
    sipho.setDefaultTimeout(20000);
    await sipho.setViewportSize({ width: 390, height: 900 });
    await sipho.goto(baseURL + "/admin");
    await sipho.getByText("Sipho Ops", { exact: true }).click();
    await sipho.getByRole("button", { name: "Sign in", exact: true }).click();
    await sipho.getByText("Assigned to me orders").waitFor();
    assert.equal(await sipho.locator("article.ticket").count(), 1);
    await shot(sipho, "3-staff-sees-only-his-orders");
    await sipho.goto(baseURL + "/admin/orders/LB-1042");
    await sipho.getByText("This order is not assigned to you.").waitFor();
    await sipho.goto(baseURL + "/admin/orders/" + ref);
    assert.equal(await sipho.getByLabel("Assign rider").count(), 0);
    assert.equal(await sipho.getByText("Cancel order").count(), 0);
    await sipho.getByText("Move to Collecting").click();
    await p.getByText(/Sipho Ops is collecting at/).waitFor();
    await shot(p, "4-customer-collecting");
    await sipho.getByText("Picked up · Move to On the way").click();
    await p.getByText(/picked up your order and is on the way to/).waitFor();
    await shot(sipho, "5-staff-picked-up");
    await shot(p, "6-customer-on-the-way");
    await sipho.getByText("Move to Outside").click();
    await p.getByText(/is outside the/).waitFor();
    // Cwenga cannot complete Sipho's delivery.
    await owner.reload();
    await owner
      .getByText("Waiting for Sipho Ops to mark this order delivered.")
      .waitFor();
    await shot(owner, "7-owner-waits-for-assignee");
    await sipho.getByText("Mark delivered · Complete").click();
    await p.getByText("Delivery complete.").waitFor();
    await p
      .getByText(/by Sipho Ops/)
      .first()
      .waitFor();
    await shot(p, "8-customer-delivered");
    await owner.goto(baseURL + "/admin/completed");
    await owner.getByText(ref).first().waitFor();
    await shot(owner, "9-owner-completed-orders");
    await visit("/account/orders");
    await p.getByText(/Completed \(\d+\)/).waitFor();
    await shot(p, "10-customer-my-orders");
    await sipho.close();
    await owner.goto(baseURL + "/admin/orders");
    const dl = owner.waitForEvent("download");
    await owner.getByText("Export CSV").click();
    assert.equal((await dl).suggestedFilename(), "late-bite.csv");
    await visit("/order");
    await p.getByText("Add", { exact: true }).first().click();
    await p.getByText("1 in bag").waitFor();
    await visit("/sign-in");
    await click("Anele Dube");
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.waitForURL("**/order");
    await p.getByText("Bag (0)").waitFor();
    await visit("/sign-in");
    await click("Lwazi Mokoena");
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.waitForURL("**/order");
    await p.getByText("1 in bag").waitFor();
    // Beta accounts: sign up with residence, KFC drink choice, reset password, staff role.
    await p.evaluate(() => sessionStorage.clear());
    await visit("/register");
    await p.getByLabel("Full name").fill("Test Student");
    await p.getByLabel("SA mobile").fill("0712345678");
    await p.getByLabel("Email").fill("test.student@example.com");
    await p.getByLabel("Select residence").selectOption({ index: 1 });
    await p.getByLabel(/^Password/).fill("latebite1");
    await p.getByLabel("Confirm password").fill("latebite1");
    await click("Create account");
    await p.waitForURL("**/order");
    await p.getByLabel("Restaurant").selectOption("kfc");
    const box = p.locator("article").filter({
      has: p.getByRole("heading", { name: "Zinger Burger", exact: true }),
    });
    await box.getByLabel("Zinger Burger size").selectOption("Meal small");
    await box.getByText("Add", { exact: true }).click();
    await p.getByText("Choose a drink.").waitFor();
    await box
      .getByLabel("Zinger Burger drink")
      .selectOption("Small Coke, Fanta or Sprite");
    await box.getByText(/R\s?74,40/).waitFor();
    await box.getByText("Add", { exact: true }).click();
    await box.getByText("1 in bag").waitFor();
    await p
      .locator("article")
      .filter({
        has: p.getByRole("heading", {
          name: "Mighty Bucket 2 Piece + 4 Wings Buddy",
        }),
      })
      .getByText("Price TBC")
      .waitFor();
    await p.screenshot({ path: "test-results/kfc.png", fullPage: false });
    await visit("/forgot-password");
    await p.getByLabel("Email").fill("test.student@example.com");
    await click("Send reset link");
    await p.getByText("Late Bite · Reset your password →").click();
    await p.getByLabel("New password").fill("latebite2");
    await p.getByLabel("Confirm password").fill("latebite2");
    await click("Save new password");
    await p.waitForURL("**/sign-in");
    await p.getByLabel("Email address").fill("test.student@example.com");
    await p.getByLabel("Password").fill("latebite1");
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.getByText("Check your role, email and password.").waitFor();
    await p.getByLabel("Password").fill("latebite2");
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await p.waitForURL("**/order");
    await owner.goto(baseURL + "/admin/menu");
    await owner.getByText(/Missing prices \(\d+\)/).click();
    await owner
      .getByText("Mighty Bucket 2 Piece + 4 Wings", { exact: true })
      .waitFor();
    await owner.goto(baseURL + "/admin/team");
    await owner.getByText("Sipho Ops").waitFor();
    const staff = await context.newPage();
    await staff.goto(baseURL + "/admin");
    await staff.evaluate(() => sessionStorage.clear());
    await staff.goto(baseURL + "/admin");
    await staff.getByText("Owner", { exact: true }).click();
    await staff.getByText("Sipho Ops", { exact: true }).click();
    await staff.getByRole("button", { name: "Sign in", exact: true }).click();
    await staff.getByText("Order desk").waitFor();
    await staff.goto(baseURL + "/admin/settings");
    await staff.getByText("Only the owner can open settings.").waitFor();
    await staff.close();
    p.on("dialog", (d) => d.accept());
    await click("Reset demo");
    await p.waitForURL(baseURL + "/");
    assert.deepEqual(errors, []);
    console.log("Browser journey passed");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
