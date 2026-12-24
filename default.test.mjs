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
  await click("schedules");
  await click("addSchedule");
  await p.fill("#scheduleName", "Regular");
  await click("createSchedule");
  await click("calendarToggle");
  await click("pin-2027-01-11");
  await p.selectOption("#assignment", "base");
  await click("assignDay");
  await click("clockView");
  await click("schedules");
  await p.selectOption("#defaultSchedule", { label: "Regular" });
  await p.reload();
  assert.equal(await p.innerText("[data-do=rename]"), "Regular");
  await p.clock.setFixedTime(new Date("2027-01-11T12:00:00Z"));
  await p.reload();
  assert.equal(await p.innerText("[data-do=rename]"), "My schedule");
  await click("schedules");
  await p.selectOption("#defaultSchedule", "base");
  await p.clock.setFixedTime(new Date("2027-01-12T12:00:00Z"));
  await p.reload();
  assert.equal(await p.innerText("[data-do=rename]"), "My schedule");
} finally {
  await b.close();
}
