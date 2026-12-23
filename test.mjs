import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage({ viewport: { width: 1360, height: 850 } });
p.on("pageerror", console.log);
await p.goto("http://127.0.0.1:4555/Orbit.html", { waitUntil: "networkidle" });
await p.screenshot({ path: "/tmp/shot.png" });
p.setDefaultTimeout(2500);
let click = (a) =>
  p
    .locator('[data-do="' + a + '"]')
    .first()
    .click();
await click("legend");
await click("newcolor");
await click("layers");
await click("add");
await click("paint0");
await click("in");
await click("back");
await click("settings");
await p.locator("summary").first().click();
await p.selectOption('[data-key="rules.0.base"]', "Moon rising °");
await click("close");
await click("location");
await p.selectOption('[data-key="zone"]', "Asia/Tokyo");
await click("close");
await p.reload();
await p.waitForSelector(".layer");
console.log(
  await p.locator(".layer").count(),
  await p.locator("time").innerText(),
);
await p.setViewportSize({ width: 390, height: 844 });
console.log(await p.evaluate(() => document.body.scrollWidth));
await b.close();
