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
  assert.equal(await p.locator(".nextQuarter").count(), 0);
  const schedule = await record(p, "orbit1");
  schedule.palette.push({ name: "Study", color: "#bb99ff" });
  schedule.rings[4].paint[90] = 8;
  await record(p, "orbit1", schedule);
  await p.reload();
  assert.match(await p.textContent(".nextQuarter"), /Study.*22:30 · 30m/);
  await click("mute4");
  assert.equal(await p.locator(".nextQuarter").count(), 0);
  await click("mute4");
  await setTime("22:30");
  assert.match(await p.textContent(".nextQuarter"), /Unplanned.*22:45/);
  await click("edit0");
  await p.selectOption('[data-key="rings.0.nightLines"]', "Both");
  assert.equal(await p.locator(".nightLine").count(), 3);
  const midpoint = await p.locator(".nightLine title").nth(1).textContent();
  await p.selectOption('[data-key="rings.0.nightEnd"]', "Fajr");
  await p.selectOption('[data-key="rings.0.nightLines"]', "Half");
  assert.notEqual(await p.textContent(".nightLine title"), midpoint);
  await p.selectOption('[data-key="rings.0.dayMode"]', "Advanced");
  await p.selectOption('[data-key="rings.0.nightLines"]', "Thirds");
  await p.reload();
  await p.waitForSelector(".nightLine");
  assert.equal(await p.locator(".nightLine").count(), 2);
  const multi = await record(p, "orbit1");
  const extra = structuredClone(multi.rings[4]);
  extra.name = "Second";
  extra.paint.fill(7);
  extra.paint[89] = 8;
  multi.rings.push(extra);
  await record(p, "orbit1", multi);
  await p.reload();
  await p.waitForSelector(".nextQuarter");
  assert.equal(await p.locator(".nextQuarter").count(), 2);
  assert.match(
    await p.locator(".nextQuarter").last().textContent(),
    /Second.*22:15/,
  );
  assert.ok(
    await p.locator(".nextQuarter").evaluateAll((nodes) =>
      nodes.every((node) => {
        const [a, b] = node.querySelectorAll("text");
        return a.getBoundingClientRect().right < b.getBoundingClientRect().left;
      }),
    ),
  );
} finally {
  await b.close();
}
