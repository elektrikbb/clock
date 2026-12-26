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
  assert.equal(await p.locator("input[type=color]").count(), 8);
  await click("layers");
  await click("edit3");
  await p.locator("aside [data-do=legend]").last().click();
  await click("newcolor");
  const name = p.locator('[data-key="palette.8.name"]');
  await name.fill("My task");
  await name.blur();
  await click("edit3");
  assert.deepEqual(
    await p.locator("[data-key=brush] option").allTextContents(),
    ["My task"],
  );
  const state = () => record(p, "orbit1");
  await click("fill");
  await p.locator("[data-do=paint0]").click({ button: "right" });
  assert.equal((await state()).rings[3].paint[0], 7);
  const pt = await p.locator("#face").evaluate((svg) => {
    let { x, y } = new DOMPoint(244, 0).matrixTransform(svg.getScreenCTM());
    return { x, y };
  });
  await p.mouse.move(pt.x, pt.y);
  const tip = p.locator("#segmentTip");
  assert.ok(await tip.isVisible());
  assert.match(
    await tip.innerText(),
    /My task[\s\S]*Hourly schedule · 0[56]:00/,
  );
  await p.mouse.move(1, 1);
  assert.ok(await tip.isHidden());
  await p.mouse.click(pt.x, pt.y, { button: "right" });
  assert.equal((await state()).rings[3].paint.filter((v) => v === 7).length, 2);
  await click("legend");
  await click("deleteColor8");
  assert.ok((await state()).rings[3].paint.every((v) => v === 7));
  await click("undo");
  assert.equal((await state()).palette[8].name, "My task");
  {
    let s = await record(p, "orbit1");
    delete s.paletteVersion;
    s.palette.splice(
      7,
      0,
      ...[
        "Rest",
        "Morning",
        "Focus",
        "Break",
        "Exercise",
        "Personal",
        "Reading",
      ].map((name, i) => ({
        name,
        color: [
          "#aebcf6",
          "#ffce80",
          "#81d8c5",
          "#ffe496",
          "#f59e89",
          "#c8acf4",
          "#98c9ff",
        ][i],
      })),
    );
    for (const l of s.rings) l.paint = l.paint.map((v) => v + 7);
    s.rings[3].paint[0] = 7;
    s.rings[3].paint[6] = 8;
    await record(p, "orbit1", s);
  }
  await p.reload();
  await click("legend");
  assert.equal(await p.inputValue('[data-key="palette.9.name"]'), "Rest");
  await click("layers");
  await click("edit0");
  await p.check('[data-key="rings.0.decorations.hours.enabled"]');
  await click("back");
  const hours = () =>
    p
      .locator('#face text[fill="#1c3455"]')
      .evaluateAll((items) =>
        items.map((t) => t.parentNode.getAttribute("transform")),
      );
  const anchored = await hours();
  assert.equal(anchored.length, 24);
  await p.selectOption("[data-key=center]", "Default clock");
  assert.deepEqual(await hours(), anchored);
  assert.deepEqual(
    (await state()).rings[3].paint.slice(0, 7),
    [9, 8, 8, 8, 8, 8, 7],
  );
} finally {
  await b.close();
}
