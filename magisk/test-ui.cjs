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
    assert.equal(await page.textContent("#pick"), "Choose TTF or ZIP");
    await page.setInputFiles("#file", {
      name: "bad.ttf",
      mimeType: "font/ttf",
      buffer: Buffer.alloc(512),
    });
    await page.getByText(/valid TrueType/).waitFor();
    assert(await page.isHidden("#install"));
    await page.setInputFiles("#file", {
      name: "wrong.zip", mimeType: "application/zip", buffer: Buffer.alloc(512),
    });
    await page.getByText(/original OPPO Sans/).waitFor();
    assert(await page.isHidden("#install"));
    if (process.argv[6]) {
      const zip = require("node:fs").readFileSync(process.argv[6]);
      const input = { name: "renamed.zip", mimeType: "application/zip", buffer: zip };
      zip[500] ^= 1;
      await page.setInputFiles("#file", input);
      await page.waitForSelector("#probe:enabled");
      assert.match(await page.textContent("#note"), /original OPPO Sans/);
      zip[500] ^= 1;
      await page.setInputFiles("#file", input);
      await page.waitForSelector("#reset", { timeout: 12000 });
      assert.equal(await page.textContent("#name"), "OPPO Sans 4.0.ttf");
      assert.equal(await page.getAttribute("#weight", "min"), "100");
      assert.equal(await page.getAttribute("#weight", "max"), "700");
      assert.equal(await page.evaluate(() => selected.bytes.length), 22741096);
      await page.click("#install");
      await page.click("#confirm");
      await page.getByText("Done", { exact: true }).waitFor({ timeout: 20000 });
      assert.equal(await page.evaluate(() => calls.filter(c => c === "chunk").length), Math.ceil(22741096 / 49152));
      assert.equal(await page.evaluate(() => calls.at(-1)), "custom");
      await page.click("#probe");
      console.log("PASS OPPO ZIP digest, extraction, preview and upload");
    }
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
      await page.evaluate(
        ({ id, parts, size }) => {
          window.ksu.exec = (cmd, opts, key) => {
            const [, , action, family, index] = cmd.split(" ");
            if (action !== "catalog" || family !== id) throw Error(cmd);
            window[key](0, size + "\n" + parts[index], "");
          };
        },
        { id, parts, size: data.length },
      );
      await page.click("#fonts");
      await page.click("#" + id);
      await page.waitForSelector("#probe:enabled");
    };
    const families = await page.evaluate(() => Object.entries(catalog));
    assert.deepEqual(
      families.map(([id]) => id),
      [
        "sans",
        "onest",
        "inter",
        "rubik",
        "manrope",
        "exo2",
        "notosans",
        "googlesans",
        "geologica",
        "titilliumweb",
        "misans",
        "golosui",
      ],
    );
    assert.equal(
      await page.locator("#choices button").count(),
      families.length,
    );
    assert.match(await page.textContent("#golosui"), /Golos UI/);
    await page.click("#fonts");
    assert.match(await page.textContent("#golosLicense"), /Reserved Font Name "Golos UI"/);
    await page.click("#brands");
    for (const id of ["oppo", "huawei", "harmonylicense"]) {
      await page.click("#" + id);
      assert.equal(await page.evaluate(() => calls.at(-1)), "site");
    }
    await page.click("#brands");
    await page.click("#fonts");
    await catalogTest("sans", file.buffer);
    assert.match(await page.textContent("#note"), /SHA-256/);
    assert(await page.isHidden("#reset"));
    if (process.argv[5]) {
      for (const [id, entry] of families) {
        const data = require("node:fs").readFileSync(
          require("node:path").join(process.argv[5], id + ".ttf"),
        );
        assert.equal(data.length, entry.size);
        await catalogTest(id, data);
        assert.equal(await page.textContent("#name"), entry.name + ".ttf");
        const slider = page.locator("#weight");
        assert.equal(await slider.getAttribute("min"), String(entry.min));
        assert.equal(await slider.getAttribute("max"), String(entry.max));
        assert.equal(await slider.isDisabled(), entry.min === entry.max);
        assert.equal(await page.textContent("#value"), id === "misans" ? "330" : "400");
        if (entry.min !== entry.max) {
          await slider.press("End");
          assert.equal(await page.textContent("#value"), String(entry.max));
          await slider.press("Home");
          assert.equal(await page.textContent("#value"), String(entry.min));
        } else {
          assert.match(await page.textContent("#note"), /кириллицы|Cyrillic/);
          assert.match(await page.textContent("#sample"), /quick brown/);
        }
        await page.click("#install");
        await page.click("#cancel");
        await page.click("#reset");
        assert.equal(await page.textContent("#name"), "TransSans VF");
        assert.equal(await slider.getAttribute("min"), "100");
        assert.equal(await slider.getAttribute("max"), "900");
        console.log("PASS", entry.name, entry.min, entry.max);
      }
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
        window.progress = [];
        window.originalHash = hash;
        window.response = [
          0,
          "STATE=active\nFILE=custom\nACTIVE_SHA=" +
            hash +
            "\nBACKUP=available",
          "",
        ];
        window.ksu.exec = (cmd, opts, key) => {
          const [, , action, , index, mode] = cmd.split(" ");
          calls.push(action);
          if (action !== "preview") return window[key](...response);
          const large = mode === "large";
          const start = large ? index * 16 : Number(index);
          window.progress.push([!document.querySelector("#loading").hidden,
            document.querySelector("#loading").value, large]);
          const part = large && window.truncate ? "" :
            chunks.slice(start, start + (large ? 16 : 1)).join("");
          window[key](0, size + "\n" + part, "");
        };
      },
      { hash, chunks, size: bytes.length },
    );
    await page.click("#probe");
    await page.waitForSelector(".active-font");
    const progress = await page.evaluate(() => window.progress);
    assert.equal(progress.length, Math.ceil(bytes.length / 3145728));
    assert(progress.every(([visible, percent, large], i) =>
      visible && large && percent === Math.floor(i * 3145728 * 100 / bytes.length)));
    assert(await page.isHidden("#loading"));
    console.log("PASS preview progress", progress.length, "requests");
    const name = await page.textContent("#name");
    assert(name && name !== "Пользовательский TTF");
    if (process.argv[4]) assert.equal(name, process.argv[4]);
    const known = families.find(([, entry]) => entry.sha256 === hash);
    if (known) {
      const [, entry] = known;
      const slider = page.locator("#weight");
      assert.equal(await slider.getAttribute("min"), String(entry.min));
      assert.equal(await slider.getAttribute("max"), String(entry.max));
      assert.equal(await slider.isDisabled(), entry.min === entry.max);
      console.log("PASS active weight", name, entry.min, entry.max);
    }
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
      window.truncate = true;
      window.progress = [];
      window.response[1] = window.response[1].replace("0".repeat(64), window.originalHash);
    });
    await page.click("#probe");
    await page.waitForSelector(".active-font");
    assert.equal(await page.evaluate(() => window.progress.length), 1 + chunks.length);
    assert(await page.isHidden("#loading"));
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
