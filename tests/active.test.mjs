import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(3000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("http://localhost/clock/", (r) =>
    r.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  await p.selectOption("[data-key=center]", "Active now");
  const count = await p.locator("#activeCenter title").count();
  await click("mute0");
  assert.equal(await p.locator("#activeCenter title").count(), count - 1);
  await click("larger1");
  await click("raise1");
  await p.reload();
  assert.equal(
    await p.locator(".active").first().getAttribute("data-layer"),
    "1",
  );
  assert.equal(
    await p
      .locator('#activeCenter text[x="-77"]')
      .first()
      .getAttribute("font-size"),
    "15",
  );
  assert.equal(
    await p.locator("[data-ring]").first().getAttribute("data-ring"),
    "0",
  );
  await click("mute0");
  assert.equal(await p.locator("#activeCenter title").count(), count);
  await click("edit1");
  await p.selectOption('[data-key="rings.1.transition"]', "Hard mix");
  await p.locator('[data-key="rings.1.mixColor"]').evaluate((el) => {
    el.value = "#fa32ad";
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await p.reload();
  assert.ok(await p.locator('[data-ring="1"] [stroke="#fa32ad"]').count());
  await click("edit1");
  await p.selectOption('[data-key="rings.1.transition"]', "Blur");
  assert.ok(await p.locator('[data-ring="1"] [opacity^="0."]').count());
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
