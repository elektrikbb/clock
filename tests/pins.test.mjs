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
  await p.clock.setFixedTime(new Date("2027-01-10T23:30:00Z"));
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  await click("pinsView");
  await click("newPin");
  await p.fill("#pinNote", "Trip");
  await click("savePin");
  assert.equal(await p.locator(".pinCountdown svg:visible").count(), 2);
  for (const task of ["Book hotel", "Pack"]) {
    await p.fill(".taskForm input", task);
    await p.click(".taskForm button");
    assert.equal(await p.locator(".pinCountdown svg:visible").count(), 2);
  }
  assert.match(await p.textContent(".pinCountdown"), /Book hotel/);
  const grips = p.locator(".taskGrip");
  await grips.last().dragTo(grips.first());
  await p.reload();
  await click("pinsView");
  assert.deepEqual(await p.locator(".taskRow span").allTextContents(), [
    "Pack",
    "Book hotel",
  ]);
  assert.match(await p.textContent(".pinCountdown"), /0\/2 done.*Pack/);
  await p.locator(".taskRow input").first().check();
  assert.match(await p.textContent(".pinCountdown"), /Book hotel/);
  await p.locator(".taskRow input").first().uncheck();
  await grips.first().press("ArrowDown");
  await p.locator(".taskRow input").last().check();
  await p.reload();
  assert.match(await p.textContent(".pinCountdown"), /1\/2 done.*Book hotel/);
  await click("pinsView");
  assert.ok(await p.locator(".taskRow input").last().isChecked());
  await p.locator(".taskRow input").first().check();
  assert.match(await p.textContent(".pinCountdown"), /2\/2 done.*All complete/);
  const title = p.locator(".taskText").first();
  await title.dblclick();
  await p.fill(".taskEditor", "Reserve room");
  await p.press(".taskEditor", "Enter");
  await title.dblclick();
  await p.fill(".taskEditor", "Cancel me");
  await p.press(".taskEditor", "Escape");
  assert.equal(await title.innerText(), "Reserve room");
  await p.locator(".taskRow input").first().uncheck();
  await title.dblclick();
  await p.fill(".taskEditor", "Reserve suite");
  await p.locator(".taskEditor").blur();
  await p.reload();
  assert.match(await p.textContent(".pinCountdown"), /Reserve suite/);
  await click("pinsView");
  assert.deepEqual(await p.locator(".taskText").allTextContents(), [
    "Reserve suite",
    "Pack",
  ]);
  assert.ok(await p.locator(".taskRow input").last().isChecked());
  await click("calendarToggle");
  await p.waitForSelector(".dates");
} finally {
  await b.close();
}
