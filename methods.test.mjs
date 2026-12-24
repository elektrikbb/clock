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
  const ring = (i) => p.locator('[data-ring="' + i + '"]').innerHTML();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const times = () => p.locator("summary").allTextContents();
  await click("settings");
  const original = await times();
  const base = await ring(2);
  const method = p.locator('[data-key="method"]');
  assert.equal(await method.inputValue(), "Moroccan Habous");
  for (const name of (await method.locator("option").allTextContents()).slice(
    1,
  )) {
    await method.selectOption(name);
    const current = await times();
    assert.equal(current.length, 5);
    assert.ok(current.every((t) => /\d\d:\d\d/.test(t)));
    assert.notEqual(await ring(2), base);
  }
  await method.selectOption("Muslim World League");
  const standard = await times();
  await p.selectOption("[data-key=asrMethod]", { index: 1 });
  assert.notEqual((await times())[2], standard[2]);
  await p.reload();
  await click("settings");
  assert.equal(await method.inputValue(), "Muslim World League");
  assert.notEqual((await times())[2], standard[2]);
  await method.selectOption("Moroccan Habous");
  assert.deepEqual(await times(), original);
  assert.equal(await ring(2), base);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
