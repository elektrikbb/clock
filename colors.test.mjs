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
  const outer = () => p.locator('[data-ring="4"]').innerHTML();
  const original = await outer();
  await p.selectOption("[data-key=center]", "None");
  assert.equal(await outer(), original);
  assert.equal(
    await p
      .locator('[data-ring="0"] path')
      .first()
      .getAttribute("stroke-width"),
    "174",
  );
  await click("legend");
  assert.equal(await p.locator('input[data-key$=".name"]').count(), 0);
  assert.equal(await p.locator("input[type=color]").count(), 15);
  await click("layers");
  await click("edit3");
  await p.locator("aside [data-do=legend]").last().click();
  await click("newcolor");
  const name = p.locator('[data-key="palette.15.name"]');
  await name.fill("My task");
  await name.blur();
  await click("edit3");
  assert.deepEqual(
    await p.locator("[data-key=brush] option").allTextContents(),
    ["My task"],
  );
  const state = () => p.evaluate(() => JSON.parse(localStorage.orbit1));
  await click("fill");
  await p.locator("[data-do=paint0]").click({ button: "right" });
  assert.equal((await state()).rings[3].paint[0], 14);
  const pt = await p.locator("#face").evaluate((svg) => {
    let { x, y } = new DOMPoint(244, 0).matrixTransform(svg.getScreenCTM());
    return { x, y };
  });
  await p.mouse.click(pt.x, pt.y, { button: "right" });
  assert.equal(
    (await state()).rings[3].paint.filter((v) => v === 14).length,
    2,
  );
  await click("legend");
  await click("deleteColor15");
  assert.ok((await state()).rings[3].paint.every((v) => v === 14));
  await click("undo");
  assert.equal((await state()).palette[15].name, "My task");
  await p.evaluate(() => {
    let s = JSON.parse(localStorage.orbit1);
    s.palette[7].name = "Rest";
    localStorage.orbit1 = JSON.stringify(s);
  });
  await p.reload();
  await click("legend");
  assert.equal(await p.inputValue('[data-key="palette.16.name"]'), "Rest");
} finally {
  await b.close();
}
