import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage({ viewport: { width: 1360, height: 850 } });
const errors = [];
p.on("pageerror", (error) => errors.push(error.message));
await p.route("http://localhost/Orbit.html", (r) =>
  r.fulfill({ path: "Orbit.html", contentType: "text/html" }),
);
await p.goto("http://localhost/Orbit.html");
p.setDefaultTimeout(2500);
let click = (a) =>
  p
    .locator('[data-do="' + a + '"]')
    .first()
    .click();
await click("legend");
await click("newcolor");
await click("layers");
await click("add");
await click("paint0");
await click("in");
await click("back");
await click("settings");
await p.locator("summary").first().click();
await p.selectOption('[data-key="rules.0.base"]', "Moon rising °");
await click("close");
await click("location");
await p.selectOption('[data-key="zone"]', "Asia/Tokyo");
await click("close");
await p.reload();
await p.waitForSelector(".layer");
assert.equal(await p.locator(".layer").count(), 6);
await p.setViewportSize({ width: 390, height: 844 });
assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
assert.deepEqual(errors, []);
await b.close();
