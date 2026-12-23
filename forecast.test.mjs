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
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  const ring = (i) => p.locator('[data-ring="' + i + '"]').innerHTML();
  const before = await Promise.all([0, 1, 2].map(ring));
  await click("freeze1");
  await click("edit2");
  await click("freeze2");
  await p.clock.setFixedTime(new Date("2027-06-21T12:00:00Z"));
  await p.reload();
  await click("location");
  await p.selectOption("[data-key=zone]", "Asia/Tokyo");
  await click("close");
  await click("settings");
  await p.fill("[data-key=days]", "7");
  await p.locator("[data-key=days]").blur();
  await click("close");
  await p.reload();
  assert.notEqual(await ring(0), before[0]);
  assert.equal(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  await click("freeze1");
  assert.notEqual(await ring(1), before[1]);
  assert.equal(await ring(2), before[2]);
  await click("freeze2");
  assert.notEqual(await ring(2), before[2]);
} finally {
  await b.close();
}
