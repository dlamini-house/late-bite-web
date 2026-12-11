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
    const owner = await p.context().newPage();
    await owner.goto(baseURL + "/admin");
    await owner.getByText("Late Bite Owner", { exact: true }).click();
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
    await owner.getByText("Accept & prepare").click();
    await p.getByText("Your food is being prepared.").waitFor();
    await owner.getByLabel("Assign rider").selectOption("d0");
    for (const stage of ["Collecting", "On the way", "Outside", "Delivered"])
      await owner.getByText("Move to " + stage).click();
    await p.getByText("Delivery complete.").waitFor();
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
