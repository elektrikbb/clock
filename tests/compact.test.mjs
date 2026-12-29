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
  await setTime("22:00");
  await click("location");
  await p.selectOption("[data-key=zone]", "UTC");
  await click("close");
  const next = (await p.innerText("#center .pill")).match(/\d\d:\d\d/)[0];
  await p.selectOption("[data-key=center]", "Advanced compact");
  const check = async (seconds) => {
    const text = await p.textContent("#activeCenter");
    assert.ok(text.startsWith("22:00:" + seconds + "Active now"));
    assert.ok(text.includes("Next · Fajr " + next));
    return text.slice(-8);
  };
  const before = await check("00");
  assert.ok(await p.locator("#activeCenter title").count());
  await p.clock.setFixedTime(new Date("2027-01-10T22:00:01Z"));
  await p.waitForFunction(() =>
    document.querySelector("#activeCenter").textContent.startsWith("22:00:01"),
  );
  const after = await check("01");
  const duration = (t) => t.split(":").reduce((a, b) => 60 * a + Number(b), 0);
  assert.equal(duration(before) - duration(after), 1);
  await p.reload();
  await p.waitForSelector("#compactNext");
  assert.equal(await check("01"), after);
} finally {
  await b.close();
}
