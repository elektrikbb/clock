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
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  const set = (key, v) => p.selectOption('[data-key="' + key + '"]', v);
  const count = async (q, n) => assert.equal(await p.locator(q).count(), n, q);
  async function number(key, value) {
    const field = p.locator('[data-key="' + key + '"]');
    await field.fill(String(value));
    await field.blur();
  }
  await count(".prayerPoint", 5);
  await count("#face rect", 5);
  await click("edit0");
  await set("rings.0.dayMode", "Advanced");
  await count("#face title", 5);
  const evening = () =>
    p.locator("#face title").filter({ hasText: "Evening" }).textContent();
  const before = await evening();
  await number("rings.0.eveningAngle", 12);
  assert.notEqual(await evening(), before);
  await number("rings.0.decorations.sky.size", 80);
  await click("back");
  await click("edit4");
  await p.uncheck('[data-key="rings.4.decorations.labels.enabled"]');
  await p.check('[data-key="rings.4.decorations.hours.enabled"]');
  await number("rings.4.decorations.hours.size", 75);
  await number("rings.4.decorations.points.size", 150);
  await count('.prayerPoint[r="9"]', 5);
  await count('#face text[font-size="10.5"]', 24);
  await count(".prayerPoint", 5);
  await count("#face rect", 0);
  await count('#face path[d*=" L"]', 0);
  await click("back");
  await click("dial");
  await set("scale", "5 min");
  await set("grid", "30 min");
  await count("#scale line", 288);
  await count("#grid line", 48);
  await set("scale", "Off");
  await set("grid", "5 min");
  await click("close");
  await p.reload();
  await count("#scale", 0);
  await count("#grid line", 288);
  await count("#face title", 5);
  await count(".prayerPoint", 5);
  await p.screenshot({ path: "/tmp/dial.png" });
} finally {
  await b.close();
}
