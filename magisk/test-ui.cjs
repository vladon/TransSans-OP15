const { chromium } = require("playwright"),
  assert = require("node:assert");
const directory = require("node:path").resolve(process.argv[2]);
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
    });
    page.setDefaultTimeout(3000);
    page.on("pageerror", (e) => console.log(e));
    await page.addInitScript(() => {
      window.calls = [];
      window.response = [0, "BUILD=CPH2747_17.0.2.301(EX01)\nSTATE=ready", ""];
      window.ksu = {
        exec(cmd, opts, key) {
          calls.push(cmd.split(" ").pop());
          window[key](...response);
        },
      };
    });
    await page.goto("file://" + directory + "/webroot/index.html");
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(() => [...document.fonts][0].status === "loaded"),
    );
    assert.equal(await page.textContent("#platform"), "OxygenOS 17");
    await page.evaluate(() => {
      window.response = [0, "BUILD=PLK110_17.0.2.301(CN01)\nSTATE=ready", ""];
    });
    await page.click("#probe");
    assert.match(await page.textContent("#platform"), /ColorOS 17.*эксперимент/);
    await page.screenshot({ path: directory + "/preview.png", fullPage: true });
    for (const [state, button, expected] of [
      ["ready", "install", "install"],
      ["repair", "install", "repair"],
      ["active", "restore", "restore"],
      ["blocked", "restore", "restore"],
    ]) {
      await page.evaluate(
        (s) =>
          (window.response = [
            s === "blocked" ? 1 : 0,
            "BACKUP=available\nSTATE=" + s,
            "",
          ]),
        state,
      );
      await page.click("#probe");
      await page.click("#" + button);
      await page.click("#cancel");
      assert.equal(await page.evaluate(() => calls.at(-1)), "probe");
      await page.click("#" + button);
      await page.click("#confirm");
      assert.equal(await page.evaluate(() => calls.at(-1)), expected);
      console.log("PASS", state);
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => {
      delete window.ksu;
    });
    await page.click("#probe");
    assert(
      (await page.isHidden("#install")) && (await page.isHidden("#restore")),
    );
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= 320),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
