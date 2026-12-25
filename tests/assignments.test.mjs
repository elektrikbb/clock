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
  await click("pin-2027-01-12");
  await p.fill("#pinNote", "Dentist");
  await click("savePin");
  assert.match(await p.innerText("#headerPin"), /2 days left/);
  await click("pin-2027-01-10");
  await p.selectOption("#assignment", "new");
  await p.fill("#clockName", "Holiday");
  await click("assignDay");
  async function copy(start, end) {
    await click("pin-2027-01-10");
    await p.click(".copyPanel summary");
    await p.fill("#copyFrom", start);
    if (end) await p.fill("#copyTo", end);
    await click("copyDays");
  }
  await copy("2027-01-12");
  await copy("2027-12-29", "2028-01-03");
  assert.equal(await p.locator(".clockLine").count(), 5);
  assert.match(await p.innerText(".nextPin"), /Dentist/);
  await click("nextYear");
  assert.equal(await p.locator(".clockLine").count(), 3);
  await click("clockView");
  const title = () => p.innerText("[data-do=rename]");
  assert.equal(await title(), "Holiday");
  await click("add");
  await p.reload();
  assert.equal(await p.locator(".layer").count(), 6);
  await p.clock.setFixedTime(new Date("2027-01-11T12:00:00Z"));
  await p.reload();
  assert.equal(await title(), "My schedule");
  assert.equal(await p.locator(".layer").count(), 5);
  await p.clock.setFixedTime(new Date("2027-01-12T12:00:00Z"));
  await p.reload();
  assert.equal(await title(), "Holiday");
  assert.equal(await p.locator(".layer").count(), 6);
} finally {
  await b.close();
}
