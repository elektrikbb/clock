import { chromium } from "playwright";
import Sun from "suncalc";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  await p.route("http://localhost/clock/", (route) =>
    route.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  for (const month of [1, 7]) {
    const noon = Date.UTC(2026, month - 1, 15, 12);
    await p.clock.setFixedTime(new Date(noon));
    await p.goto("http://localhost/clock/");
    await p.click("[data-do=settings]");
    const sun = (i) =>
      Sun.getTimes(new Date(noon + i * 86400000), 33.5613, -7.6664);
    for (const [j, base, start, end] of [
      [0, "Nighttime %", sun(-1).sunset, sun(0).sunrise],
      [1, "Daytime %", sun(0).sunrise, sun(0).sunset],
      [4, "Nighttime %", sun(0).sunset, sun(1).sunrise],
    ]) {
      const summary = p.locator("summary").nth(j);
      await summary.click();
      await p.selectOption('[data-key="rules.' + j + '.base"]', base);
      const input = p.locator('[data-key="rules.' + j + '.percent"]');
      for (const n of [0, 33.33, 50, 100]) {
        await input.fill(String(n));
        await input.blur();
        const expected = new Date(
          +start + ((end - start) * n) / 100,
        ).toLocaleTimeString("en-GB", {
          timeZone: "Africa/Casablanca",
          hour: "2-digit",
          minute: "2-digit",
        });
        assert.ok((await summary.innerText()).includes(expected), expected);
      }
    }
  }
} finally {
  await b.close();
}
