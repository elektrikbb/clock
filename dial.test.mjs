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
  await click("edit0");
  await set("rings.0.dayMode", "Advanced");
  await count("#face title", 4);
  await click("back");
  await click("edit4");
  await set("rings.4.marks", "Prayer points");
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
  await count("#face title", 4);
  await count(".prayerPoint", 5);
  await p.screenshot({ path: "/tmp/dial.png" });
} finally {
  await b.close();
}
