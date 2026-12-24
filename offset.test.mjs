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
  await click("location");
  await p.selectOption("[data-key=zone]", "UTC");
  await click("close");
  for (const [value, time, date] of [
    ["+1 hour", "00:30", "Jan 11"],
    ["−1 hour", "22:30", "Jan 10"],
    ["Automatic", "23:30", "Jan 10"],
  ]) {
    await click("location");
    await p.selectOption("[data-key=hourAdjustment]", value);
    await click("close");
    await p.reload();
    assert.equal(await p.textContent("#center time"), time);
    assert.ok((await p.textContent("#center")).includes(date));
  }
  await p.evaluate(
    () =>
      (localStorage.orbitPins = JSON.stringify({
        "2028-01-01": "New Year",
        "2027-01-09": "Past",
        "2027-01-11": "Tomorrow",
      })),
  );
  await p.reload();
  await p.click(".pinCountdown");
  assert.deepEqual(await p.locator(".pinMenu button span").allTextContents(), [
    "Tomorrow",
    "New Year",
  ]);
  await click("jump-2028-01-01");
  assert.equal(await p.inputValue("#pinNote"), "New Year");
} finally {
  await b.close();
}
