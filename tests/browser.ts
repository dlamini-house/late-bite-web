import { chromium } from "playwright-core";
import assert from "node:assert/strict";
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({
      baseURL: "http://127.0.0.1:3101",
      acceptDownloads: true,
    });
    p.setDefaultTimeout(6500);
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
    for (const width of [1440, 768, 390, 360]) {
      await p.setViewportSize({ width, height: 900 });
      for (const url of ["/", "/order", "/admin"]) {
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
    await click("Select residence");
    await p.keyboard.press("Tab");
    assert(
      await p
        .locator("dialog")
        .evaluate((el) => el.contains(document.activeElement)),
    );
    await p.keyboard.press("Escape");
    await click("Select residence");
    await p.getByText(/Twickenham · 35/).click();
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
    await click("Simulate success");
    await p.waitForURL("**/orders/*");
    const url = p.url();
    await visit("/admin/orders/" + url.split("/").pop());
    await p.getByLabel("Assign rider").selectOption("d0");
    for (const stage of [
      "Preparing",
      "Collecting",
      "On the way",
      "Outside",
      "Delivered",
    ])
      await click("Move to " + stage);
    await visit(url);
    await p.getByText("Delivered", { exact: true }).waitFor();
    await visit("/admin");
    const dl = p.waitForEvent("download");
    await click("Export CSV");
    assert.equal((await dl).suggestedFilename(), "late-bite.csv");
    p.on("dialog", (d) => d.accept());
    await click("Reset demo");
    await p.waitForURL("http://127.0.0.1:3101/");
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

