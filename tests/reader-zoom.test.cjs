"use strict";

// Optional browser regression suite. Uses the built site and a disposable Chrome
// context only. Run with XAIT_READER_BROWSER_TEST=1 node --test tests/reader-zoom.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const docs = path.resolve(__dirname, "../docs");
// Use a real fixed edition with a GitHub table, even on days that source is unavailable.
const day = "2026-12-31";
const enabled = process.env.XAIT_READER_BROWSER_TEST === "1";
let browser;

test.before(async () => {
  if (enabled) browser = await require("playwright").chromium.launch({channel:"chrome", headless:true});
});
test.after(async () => { if (browser) await browser.close(); });

async function open(t, touch = false) {
  const page = await browser.newPage({
    viewport: touch ? {width:390, height:844} : {width:1320, height:840},
    hasTouch:touch, isMobile:touch, serviceWorkers:"block"
  });
  t.after(() => page.close());
  page.setDefaultTimeout(3000);
  await page.route(/^https?:/, route => route.abort());
  const file = touch ? "index.html" : "archive/" + day + "/index.html";
  await page.goto(pathToFileURL(path.join(docs, file)).href);
  const session = await page.context().newCDPSession(page);
  const pinch = async scaleFactor => {
    // Both simulated fingertips must fit inside the current visual viewport.
    const center = touch ? await page.evaluate(() => ({
      x: Math.round(visualViewport.width / 2), y: Math.round(visualViewport.height / 2)
    })) : {x: 760, y: 420};
    await session.send("Input.synthesizePinchGesture", {
      ...center, scaleFactor, relativeSpeed:800, gestureSourceType:touch ? "touch" : "mouse"
    });
  };
  return {page, pinch};
}

test("trackpad zoom anchors the article, allows pan and resets", {skip:!enabled}, async t => {
  const {page, pinch} = await open(t);
  const row = page.locator("#github-trending tbody tr").first();
  await row.evaluate(el => el.scrollIntoView({block:"center"}));
  const before = await row.boundingBox();
  await pinch(1.6);
  const reset = page.locator(".zoom-reset");
  await reset.waitFor({state:"visible", timeout:2000});
  const after = await row.boundingBox();
  assert.ok(Math.abs(after.width / before.width - 1.6) < 0.04);
  assert.ok(Math.abs(after.y + after.height / 2 - 420) < 12);
  assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  const oldX = await page.evaluate(() => scrollX);
  await page.mouse.move(760, 420);
  await page.mouse.wheel(80, 0);
  await page.waitForFunction(x => scrollX > x, oldX, {timeout:2000});
  await pinch(0.8);
  assert.ok((await row.boundingBox()).width < after.width);
  await reset.click();
  await reset.waitFor({state:"hidden", timeout:2000});
  assert.equal((await row.boundingBox()).width, before.width);
  assert.equal(await page.evaluate(() => scrollX), 0);
  const oldY = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 90);
  await page.waitForFunction(y => scrollY > y, oldY, {timeout:2000});
  assert.equal(await reset.isVisible(), false);
});

test("WebKit scales are relative to gesture start and controls work in both languages", {skip:!enabled}, async t => {
  const {page} = await open(t);
  await page.locator(".reader-zoom button").first().click();
  const value = page.locator(".reader-zoom button").nth(1);
  await page.waitForFunction(() => document.querySelector(".reader-zoom").textContent.includes("90%"));
  await page.locator("#briefing-view").evaluate(el => {
    for (const [type, scale] of [["gesturestart",1], ["gesturechange",1.2], ["gesturechange",1.5], ["gestureend",1.5]]) {
      const event = new Event(type, {bubbles:true, cancelable:true});
      Object.assign(event, {scale, clientX:560, clientY:190});
      el.dispatchEvent(event);
    }
  });
  await page.locator(".reader-zoom").getByText("135%").waitFor({timeout:2000});
  await page.locator(".zoom-reset").click();
  await page.locator("[data-language=en]").click();
  await page.getByRole("button", {name:"Zoom in", exact:true}).click();
  await page.locator(".reader-zoom").getByText("110%").waitFor({timeout:2000});
  await value.click();
  await page.locator(".zoom-reset").waitFor({state:"hidden", timeout:2000});
});

test("two-finger touch uses native viewport zoom exactly once", {skip:!enabled}, async t => {
  const {page, pinch} = await open(t, true);
  await pinch(1.8);
  assert.ok(await page.evaluate(() => visualViewport.scale > 1.6));
  assert.equal(await page.locator(".zoom-reset").isVisible(), false);
  await pinch(0.5);
  assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  await page.locator("#sidebar-toggle").click();
  await page.locator(".reader-zoom button").last().click();
  await page.locator(".reader-zoom").getByText("110%").waitFor({timeout:2000});
  assert.equal(await page.evaluate(() => scrollX + scrollY), 0);
  assert.ok((await page.locator(".sidebar-shell").boundingBox()).width < 390);
  await page.locator("#sidebar-toggle").click();
  await page.locator(".zoom-reset").click();
  await page.locator(".zoom-reset").waitFor({state:"hidden", timeout:2000});
});
