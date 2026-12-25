import { record } from "./test-storage.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(2500);
  p.on("pageerror", console.error);
  await p.route("http://localhost/clock/", (r) =>
    r.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  await p.clock.setFixedTime(new Date("2027-01-10T12:00:00Z"));
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  const ring = (i) => p.locator('[data-ring="' + i + '"]').innerHTML();
  const before = await Promise.all([0, 1, 2].map(ring));
  await click("edit1");
  await p.fill("input[type=date]", "2027-07-14");
  assert.notEqual(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  await p.fill("input[type=date]", "2027-01-10");
  await click("back");
  await click("edit2");
  await p.fill("input[type=date]", "2027-01-10");
  await p.clock.setFixedTime(new Date("2027-06-21T12:00:00Z"));
  await p.reload();
  assert.notEqual(await ring(0), before[0]);
  assert.equal(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  const set = async (key, value) => {
    const field = p.locator('[data-key="' + key + '"]');
    await field.fill(value);
    await field.blur();
  };
  await click("settings");
  await set("days", "7");
  const short = [null, await ring(1), await ring(2)];
  assert.notEqual(short[1], before[1]);
  assert.notEqual(short[2], before[2]);
  await p.locator("summary").first().click();
  await set("rules.0.offset", "30");
  assert.notEqual(await ring(2), short[2]);
  assert.equal(await ring(1), short[1]);
  await set("rules.0.offset", "0");
  await set("days", "90");
  await click("close");
  await p.reload();
  assert.equal(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  await click("edit1");
  await click("rolling");
  await click("back");
  assert.notEqual(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  await click("edit2");
  await click("rolling");
  await click("back");
  assert.notEqual(await ring(2), before[2]);
  {
    const data = await record(p, "orbit1");
    data.rings[2].snapshot = { date: "2027-01-10", days: [] };
    await record(p, "orbit1", data);
  }
  await p.reload();
  assert.equal(await ring(2), before[2]);
  await click("location");
  await p.selectOption("[data-key=zone]", "Asia/Tokyo");
  assert.notEqual(await ring(2), before[2]);
} finally {
  await b.close();
}
