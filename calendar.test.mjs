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
  await click("calendarToggle");
  assert.equal(await p.locator(".months article").count(), 12);
  assert.equal(await p.locator(".dates button").count(), 365);
  const save = async (date, note) => {
    await click("pin-" + date);
    await p.fill("#pinNote", note);
    await click("savePin");
  };
  await click("nextYear");
  assert.equal(await p.locator(".dates button").count(), 366);
  await save("2028-02-29", "Leap day");
  await click("prevYear");
  await save("2027-01-09", "Past");
  assert.match(await p.innerText(".nextPin"), /Leap day/);
  await save("2027-01-10", "Meeting");
  await save("2027-01-10", "Meeting <lunch>");
  await p.reload();
  await click("calendarToggle");
  assert.match(await p.innerText(".nextPin"), /Meeting <lunch>/);
  await p.screenshot({ path: "/tmp/cal.png" });
  await p.click(".nextPin");
  await click("deletePin");
  assert.match(await p.innerText(".nextPin"), /Leap day/);
  await p.setViewportSize({ width: 375, height: 812 });
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 375);
  await click("calendarToggle");
  assert.ok(await p.locator("#face").isVisible());
} finally {
  await b.close();
}
