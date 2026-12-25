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
  await p.route("http://localhost/clock/", (r) =>
    r.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  await p.clock.setFixedTime(new Date("2027-01-10T12:00:00Z"));
  await p.addInitScript(() => {
    if (!sessionStorage.enableDB)
      Object.defineProperty(window, "indexedDB", { value: undefined });
  });
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  await click("location");
  await p.selectOption("[data-key=zone]", "UTC");
  await click("close");
  await click("calendarToggle");
  await click("pin-2027-01-12");
  await p.fill("#pinNote", "Dentist");
  await click("savePin");
  assert.match(await p.innerText("#headerPin"), /2 days left/);
  await click("pin-2027-01-10");
  await p.selectOption("#assignment", "new");
  await p.fill("#clockName", "Holiday");
  await click("assignDay");
  await click("pinsView");
  await p.fill(".taskForm input", "Bring insurance card");
  await p.click(".taskForm button");
  const backup = await p.evaluate(() => {
    sessionStorage.enableDB = "yes";
    return Object.fromEntries(
      ["orbit1", "orbitCalendar", "orbitTasks", "orbitPins"].map((k) => [
        k,
        localStorage.getItem(k),
      ]),
    );
  });
  await p.reload();
  await click("pinsView");
  for (const [key, value] of Object.entries(backup)) {
    assert.ok(value, key);
    assert.deepEqual(await record(p, key), JSON.parse(value));
  }
  await p.check(".taskRow input");
  await p.reload();
  await click("pinsView");
  assert.ok(await p.isChecked(".taskRow input"));
  await p.evaluate(() => sessionStorage.removeItem("enableDB"));
  await p.reload();
  await p.waitForSelector("#storageNotice");
  assert.match(await p.textContent("#storageNotice"), /Could not open/);
  for (const [key, value] of Object.entries(backup))
    assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), value);
} finally {
  await b.close();
}
