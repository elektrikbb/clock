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
  const box = () => p.locator("#stage").boundingBox();
  const initial = await box();
  await p.mouse.move(300, 300);
  await p.mouse.down({ button: "middle" });
  await p.mouse.move(380, 340, { steps: 5 });
  await p.mouse.up({ button: "middle" });
  const moved = await box();
  assert.equal(moved.x - initial.x, 80);
  assert.equal(moved.y - initial.y, 40);
  await p.mouse.wheel(0, -120);
  await p.waitForFunction(
    () => document.querySelector("#zoomValue").textContent !== "100%",
  );
  const zoomed = await box();
  assert.ok(zoomed.width > initial.width);
  assert.ok(
    Math.abs((380 - moved.x) / moved.width - (380 - zoomed.x) / zoomed.width) <
      0.0001,
  );
  const point = await p.locator("#face").evaluate((svg) => {
    const { x, y } = new DOMPoint(-244, 10).matrixTransform(svg.getScreenCTM());
    return { x, y };
  });
  await p.mouse.move(point.x, point.y);
  assert.match(
    await p.innerText("#segmentTip"),
    /Hourly schedule · 17:00 – 18:00/,
  );
  await p.mouse.move(380, 340);
  await p.mouse.wheel(0, 120);
  await p.waitForFunction(
    () => document.querySelector("#zoomValue").textContent === "100%",
  );
  await p.click("[data-do=fit]");
  assert.deepEqual(await box(), initial);
} finally {
  await b.close();
}
