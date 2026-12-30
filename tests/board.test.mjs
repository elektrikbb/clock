import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(2500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("http://localhost/clock/", (r) =>
    r.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  await p.clock.setFixedTime(new Date("2027-01-10T23:30:00Z"));
  await p.goto("http://localhost/clock/");
  const click = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click();
  await click("boardView");
  await p.click(".boardBar .primary");
  await p.fill(".sticky textarea", "Plan");
  const start = await p.locator(".noteGrip").boundingBox();
  await p.mouse.move(start.x + 60, start.y + 14);
  await p.mouse.down();
  await p.mouse.move(start.x - 220, start.y - 70, { steps: 5 });
  await p.mouse.up();
  assert.ok((await p.locator(".noteGrip").boundingBox()).x < start.x - 200);
  await p.evaluate(async () => {
    const dt = new DataTransfer();
    const blob = await new Promise((resolve) =>
      document.createElement("canvas").toBlob(resolve),
    );
    dt.items.add(new File([blob], "note.png", { type: "image/png" }));
    document.body.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }),
    );
  });
  await p.waitForSelector(".sticky img");
  assert.equal(await p.locator(".extent").count(), 0);
  await p.mouse.move(100, 150);
  await p.mouse.down({ button: "middle" });
  await p.mouse.move(150, 150, { steps: 4 });
  await p.mouse.up({ button: "middle" });
  const selectionPaste = () =>
    p.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/plain", "Selection");
      return document.body.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  assert.equal(await selectionPaste(), false);
  assert.equal(await p.locator(".sticky").count(), 2);
  await p.mouse.click(150, 150, { button: "middle" });
  await selectionPaste();
  assert.equal(await p.locator(".sticky").count(), 3);
  const remove = p.locator(".noteGrip button").last();
  await remove.click();
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".sticky").count(), 3);
  await remove.click();
  await p.click(".deleteNote [value=delete]");
  await p.waitForFunction(
    () => document.querySelectorAll(".sticky").length === 2,
  );
  await p.mouse.wheel(0, -100);
  await p.waitForFunction(
    () => document.querySelector(".boardBar output").value !== "100%",
  );
  await p.reload();
  await click("boardView");
  await p.waitForFunction(
    () => document.querySelector(".sticky img")?.naturalWidth > 0,
  );
  assert.equal(
    await p.locator(".sticky textarea").first().inputValue(),
    "Plan",
  );
  await click("pinsView");
  await click("boardView");
  await p.click('[title="Fit all notes"]');
  const area = await p.locator(".board").boundingBox();
  for (const note of await p.locator(".sticky").all()) {
    const rect = await note.boundingBox();
    assert.ok(
      rect.x >= area.x &&
        rect.y >= area.y &&
        rect.x + rect.width <= area.x + area.width &&
        rect.y + rect.height <= area.y + area.height,
    );
  }
  await p.setInputFiles(".boardBar input", "tests/fixtures/blue.webm");
  await p.fill(".sticky:has(video) textarea", "Playback");
  await p.reload();
  await click("boardView");
  const video = p.locator(".sticky video");
  assert.equal(await p.inputValue(".sticky:has(video) textarea"), "Playback");
  const playing = () =>
    p.waitForFunction(() => {
      const v = document.querySelector(".movie video");
      return v && !v.paused && v.videoWidth === 160;
    });
  await playing();
  assert.ok(await video.evaluate((v) => v.muted && !v.controls));
  await p.click(".movieSound");
  assert.ok(await video.evaluate((v) => !v.muted && !v.paused));
  await video.click();
  assert.ok(await video.evaluate((v) => v.paused));
  await click("clockView");
  await click("boardView");
  assert.ok(await video.evaluate((v) => v.paused));
  await video.click();
  await playing();
  await click("clockView");
  assert.ok(await video.evaluate((el) => el.paused));
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
