const { chromium } = require("playwright"),
  assert = require("node:assert");
const directory = require("node:path").resolve(process.argv[2]);
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      locale: "ru-RU",
    });
    page.setDefaultTimeout(3000);
    page.on("pageerror", (e) => console.log(e));
    await page.addInitScript(() => {
      window.calls = [];
      window.response = [0, "BUILD=CPH2747_17.0.2.301(EX01)\nSTATE=ready", ""];
      window.ksu = {
        exec(cmd, opts, key) {
          calls.push(cmd.split(" ")[2]);
          window[key](...response);
        },
      };
    });
    await page.goto("file://" + directory + "/webroot/index.html");
    await page.waitForSelector("#preview");
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(() => [...document.fonts][0].status === "loaded"),
    );
    assert.equal(await page.textContent("#platform"), "OxygenOS 17");
    await page.evaluate(() => {
      window.response = [0, "BUILD=PLK110_17.0.2.301(CN01)\nSTATE=ready", ""];
    });
    await page.click("#probe");
    assert.match(
      await page.textContent("#platform"),
      /ColorOS 17.*эксперимент/,
    );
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
    await page.evaluate(() => {
      window.response = [0, "PAYLOAD=missing\nSTATE=ready", ""];
    });
    await page.click("#lang");
    assert.equal(await page.textContent("#pick"), "Choose TTF");
    await page.setInputFiles("#file", {
      name: "bad.ttf",
      mimeType: "font/ttf",
      buffer: Buffer.alloc(512),
    });
    await page.getByText(/valid TrueType/).waitFor();
    assert(await page.isHidden("#install"));
    const file = {
      name: "font ' $(test).ttf",
      mimeType: "font/ttf",
      buffer: require("node:fs").readFileSync(
        directory + "/webroot/TransSans-VF.ttf",
      ),
    };
    await page.setInputFiles("#file", file);
    await page.waitForSelector("#reset");
    assert.equal(await page.textContent("#name"), file.name);
    await page.click("#reset");
    assert(await page.isHidden("#install"));
    await page.setInputFiles("#file", file);
    await page.click("#install");
    await page.click("#confirm");
    await page.getByText("Done", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => calls.at(-1)), "custom");
    assert(await page.evaluate(() => calls.includes("chunk")));
    await page.click("#lang");
    console.log("PASS language switch, invalid TTF, cancel, custom import");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => {
      window.response = [0, "PAYLOAD=missing\nSTATE=ready", ""];
    });
    await page.click("#probe");
    assert(await page.isHidden("#preview"));
    assert(await page.isHidden("#install"));
    await page.evaluate(() => {
      window.response = [1, "", "Ошибка сети"];
    });
    await page.click("#download");
    await page.waitForSelector("#probe:enabled");
    assert.equal(await page.textContent("#note"), "Ошибка сети");
    assert(await page.isHidden("#install"));
    await page.evaluate(() => {
      window.response = [0, "STATE=ready", ""];
    });
    await page.click("#download");
    await page.waitForSelector("#probe:enabled");
    assert.deepEqual(await page.evaluate(() => calls.slice(-4)), [
      "probe",
      "download",
      "download",
      "probe",
    ]);
    assert(await page.isVisible("#preview"));
    assert(await page.isVisible("#install"));
    assert(await page.isHidden("#download"));
    console.log("PASS download, retry and preview");
    // A valid but unexpected font must fail before preview or installation.
    const catalogTest = async (id, data) => {
      const parts = [];
      for (let i = 0; i < data.length; i += 196608)
        parts.push(data.subarray(i, i + 196608).toString("base64"));
      await page.evaluate(({ id, parts, size }) => {
        window.ksu.exec = (cmd, opts, key) => {
          const [, , action, family, index] = cmd.split(" ");
          if (action !== "catalog" || family !== id) throw Error(cmd);
          window[key](0, size + "\n" + parts[index], "");
        };
      }, { id, parts, size: data.length });
      await page.click("#fonts");
      await page.click("#" + id);
      await page.waitForSelector("#probe:enabled");
    };
    assert.deepEqual(await page.locator("#catalog button").allTextContents(), [
      "Medeo Sans · 425 KB",
    ]);
    await catalogTest("sans", file.buffer);
    assert.match(await page.textContent("#note"), /SHA-256/);
    assert(await page.isHidden("#reset"));
    if (process.argv[5]) {
      const data = require("node:fs").readFileSync(
        require("node:path").join(process.argv[5], "MedeoSans.ttf"),
      );
      await catalogTest("sans", data);
      assert((await page.textContent("#name")).startsWith("Medeo Sans"));
      await page.click("#install");
      await page.click("#cancel");
      await page.click("#reset");
      assert.equal(await page.textContent("#name"), "TransSans VF");
      console.log("PASS catalog preview and cancel Medeo Sans");
    }
    // Use a real local TTF and emulate the Android root bridge, including
    // multi-chunk transfer, a stale receipt and no bundled TransSans file.
    const bytes = require("node:fs").readFileSync(
      process.argv[3] || directory + "/webroot/TransSans-VF.ttf",
    );
    const hash = require("node:crypto")
      .createHash("sha256")
      .update(bytes)
      .digest("hex");
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 196608)
      chunks.push(bytes.subarray(i, i + 196608).toString("base64"));
    await page.evaluate(
      ({ hash, chunks, size }) => {
        window.response = [
          0,
          "STATE=active\nFILE=custom\nACTIVE_SHA=" +
            hash +
            "\nBACKUP=available",
          "",
        ];
        window.ksu.exec = (cmd, opts, key) => {
          const [, , action, , index] = cmd.split(" ");
          calls.push(action);
          if (action === "preview")
            window[key](0, size + "\n" + chunks[index], "");
          else window[key](...response);
        };
      },
      { hash, chunks, size: bytes.length },
    );
    await page.click("#probe");
    await page.waitForSelector(".active-font");
    const name = await page.textContent("#name");
    assert(name && name !== "Пользовательский TTF");
    if (process.argv[4]) assert.equal(name, process.argv[4]);
    assert(
      await page.evaluate(
        () =>
          document.fonts.check("400 16px Installed") &&
          getComputedStyle(
            document.querySelector("#sample"),
          ).fontFamily.startsWith("Installed"),
      ),
    );
    assert(await page.isVisible("#install"));
    assert(!(await page.textContent("#log")).includes(chunks[0]));
    await page.setInputFiles("#file", file);
    await page.waitForSelector("#reset");
    assert.equal(await page.textContent("#name"), file.name);
    await page.click("#reset");
    assert.equal(await page.textContent("#name"), name);
    await page.evaluate(() => {
      window.response[1] += "\nPAYLOAD=missing";
    });
    await page.click("#lang");
    assert.equal(await page.textContent("#name"), name);
    assert(
      (await page.isVisible("#preview")) && (await page.isVisible("#download")),
    );
    await page.evaluate(() => {
      window.response[1] =
        "STATE=active\nFILE=custom\nBACKUP=available\nACTIVE_SHA=" +
        "0".repeat(64);
    });
    await page.click("#probe");
    assert(
      (await page.isHidden("#preview")) && (await page.isVisible("#restore")),
    );
    await page.evaluate(() => {
      window.response[1] = "STATE=active\nFILE=transsans";
    });
    await page.click("#probe");
    assert.equal(await page.textContent("#name"), "TransSans VF");
    assert(await page.isVisible("#preview"));
    console.log(
      "PASS active preview, cancel, language, digest mismatch, reset",
      name,
    );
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
