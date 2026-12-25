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
  await p.fill("#scheduleName", "Work");
  await click("createSchedule");
  await click("rename");
  await p.fill("#scheduleName", "Workweek");
  await p.locator("#scheduleColor").evaluate((el) => (el.value = "#ff0099"));
  await click("saveSchedule");
  await click("calendarToggle");
  await click("pin-2027-01-10");
  const id = await p.locator("#assignment option").nth(2).getAttribute("value");
  await p.selectOption("#assignment", id);
  await click("assignDay");
  assert.equal(
    await p.locator(".clockLine").evaluate((el) => el.style.background),
    "rgb(255, 0, 153)",
  );
  await click("schedules");
  await click("removeSchedule-" + id);
  assert.match(await p.innerText(".usedDates"), /2027-01-10/);
  await p.locator("dialog button").last().click();
  assert.equal(await p.locator(".clockLine").count(), 0);
  await click("clockView");
  await click("settings");
  const fajr = (await p.locator("summary").first().innerText()).match(
    /\d\d:\d\d/,
  )[0];
  await click("close");
  await p.clock.setFixedTime(new Date("2027-01-10T" + fajr + ":00Z"));
  await p.reload();
  assert.match(await p.innerText('.active[data-layer="4"]'), /Fajr/);
  await click("edit2");
  await p.fill('[data-key="rings.2.tolerance"]', "0");
  await p.locator('[data-key="rings.2.tolerance"]').blur();
  assert.equal(await p.locator('[data-ring="2"] line').count(), 455);
} finally {
  await b.close();
}
