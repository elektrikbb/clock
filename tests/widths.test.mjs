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
  await p.goto("http://localhost/clock/");
  const width = (i) =>
    p
      .locator('[data-ring="' + i + '"] path')
      .first()
      .getAttribute("stroke-width");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  assert.equal(await width(1), "18");
  await click("edit0");
  const input = p.locator('input[type=number][data-key="rings.0.w"]');
  await input.fill("145");
  await input.blur();
  assert.equal(await width(0), "145");
  assert.equal(await width(1), "18");
  await click("fit");
  assert.notEqual(await p.innerText("#zoomValue"), "100%");
  await click("back");
  await click("hide0");
  assert.equal(await width(1), "18");
  await click("add");
  assert.equal(await width(1), "18");
  await p.reload();
  assert.equal(await width(1), "18");
  assert.equal(await p.locator('#face [r="NaN"]').count(), 0);
} finally {
  await b.close();
}
