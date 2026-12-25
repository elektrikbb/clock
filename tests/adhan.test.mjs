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
  const setTime = async (t) => {
    await p.clock.setFixedTime(new Date("2027-01-10T" + t + ":00Z"));
    await p.reload();
  };
  await setTime("03:00");
  await click("location");
  await p.selectOption("[data-key=zone]", "UTC");
  await click("close");
  const next = () => p.innerText("#center .pill");
  const original = await next();
  assert.match(original, /Fajr/);
  const time = original.match(/\d\d:\d\d/)[0];
  const point = () =>
    p
      .locator(".prayerPoint")
      .first()
      .evaluate((el) => el.parentElement.getAttribute("transform"));
  const originalPoint = await point();
  await click("settings");
  await p.locator("summary").first().click();
  await p.fill('[data-key="rules.0.offset"]', "120");
  await p.locator('[data-key="rules.0.offset"]').blur();
  assert.ok(!(await p.locator("summary").first().innerText()).includes(time));
  assert.equal(await next(), original);
  await p.fill('[data-key="angles.fajr"]', "15");
  await p.locator('[data-key="angles.fajr"]').blur();
  assert.equal(await next(), original);
  await p.selectOption('[data-key="rules.0.base"]', "Sunset");
  await click("close");
  assert.equal(await next(), original);
  assert.notEqual(await point(), originalPoint);
  await click("edit4");
  await p.selectOption('[data-key="rings.4.prayerTiming"]', "Unadjusted adhan");
  assert.equal(await point(), originalPoint);
  assert.ok((await p.textContent("#face")).includes("Fajr " + time));
  await setTime(time);
  assert.match(await p.innerText('.active[data-layer="4"]'), /Fajr/);
  assert.equal(await point(), originalPoint);
  assert.match(await next(), /Dhuhr/);
  await setTime("22:00");
  assert.match(await next(), /Fajr/);
} finally {
  await b.close();
}
