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
  await click("settings");
  const buffer = Buffer.alloc(844);
  buffer.write("RIFF");
  buffer.writeUInt32LE(836, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(16000, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(800, 40);
  await p.setInputFiles("#chimes input[type=file]", {
    name: "silent.wav",
    mimeType: "audio/wav",
    buffer,
  });
  await p.waitForSelector("#chimes input:checked");
  await p.reload();
  await click("settings");
  assert.ok(await p.isChecked("#chimes input[type=checkbox]"));
  await p.setViewportSize({ width: 360, height: 800 });
  const heading = await p.locator("dialog[open] > .row").first().boundingBox();
  const panel = await p.locator("#chimes").boundingBox();
  assert.ok(panel.y >= heading.y + heading.height);
  assert.equal(
    await p
      .locator("#chimes")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  );
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.evaluate(() => {
    window.starts = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => window.starts++, { once: true });
      return play.call(this);
    };
  });
  await p.click("#chimes button.box");
  await p.waitForFunction(() => window.starts === 1);
  await click("close");
  await click("pinsView");
  for (const [time, count] of [
    ["12:15", 2],
    ["12:30", 4],
    ["12:45", 7],
    ["13:00", 11],
  ]) {
    await p.clock.setFixedTime(new Date("2027-01-10T" + time + ":00Z"));
    await p.waitForFunction((n) => window.starts === n, count, {
      timeout: 4500,
    });
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => window.starts), count);
  }
  await click("clockView");
  await click("settings");
  await p.uncheck("#chimes input[type=checkbox]");
  await p.clock.setFixedTime(new Date("2027-01-10T13:15:00Z"));
  await p.waitForTimeout(1300);
  assert.equal(await p.evaluate(() => window.starts), 11);
} finally {
  await b.close();
}
