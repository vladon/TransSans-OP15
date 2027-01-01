"use strict";
const el = (id) => document.getElementById(id);
const modal = document.querySelector("dialog");
let lang = navigator.language.startsWith("ru") ? "ru" : "en";
try {
  lang = localStorage.getItem("transsans.lang") || lang;
} catch {}
const t = (ru, en) => (lang === "ru" ? ru : en);
let busy = false,
  serial = 0,
  pending,
  selected,
  installed,
  active = "",
  state = "",
  missing = true,
  build = "";
function localize() {
  document.documentElement.lang = lang;
  const labels = {
    lang: t("EN", "RU"),
    weightLabel: t("Насыщенность", "Weight"),
    sample: t(
      "Съешь ещё этих\nмягких булок",
      "The quick brown fox\njumps over the lazy dog",
    ),
    hint: t("Только для предпросмотра", "Preview only"),
    probe: t("Проверить", "Check"),
    download: t("Скачать TransSans · 1,37 МБ", "Download TransSans · 1.37 MB"),
    pick: t("Выбрать TTF", "Choose TTF"),
    reset: t("Отменить выбор", "Cancel selection"),
    restore: t("Восстановить исходный шрифт", "Restore original font"),
    fonts: t("Скачать другие шрифты", "Download more fonts"),
    source: t(
      "GitHub · DNFDEVS/medeo-font v1.1.0 · OFL 1.1. Нажмите для загрузки и предпросмотра. Установка после подтверждения.",
      "GitHub · DNFDEVS/medeo-font v1.1.0 · OFL 1.1. Tap to download and preview. Confirm separately to install.",
    ),
    summary: t("Диагностика", "Diagnostics"),
    footer: t(
      "Перед удалением модуля восстановите исходный шрифт. Отключение в Magisk не отменяет замену в /data.",
      "Restore the original font before removing the module. Disabling it in Magisk leaves the change in /data.",
    ),
    caution: t(
      "Закройте Theme Store. Сохраните доступ к ADB и root для отката. После замены файла потребуется перезагрузка.",
      "Close Theme Store. Keep root and ADB access for recovery. Reboot after changing the font.",
    ),
    confirm: t("Продолжить", "Continue"),
    cancel: t("Отмена", "Cancel"),
  };
  for (const [id, label] of Object.entries(labels)) el(id).textContent = label;
}
el("weight").oninput = () => {
  el("value").value = el("weight").value;
  document.documentElement.style.setProperty("--weight", el("weight").value);
};
function execute(command) {
  return new Promise((resolve, reject) => {
    // Only literal operations, digests, byte offsets and Base64 reach the root bridge.
    if (
      !/^(?:preview [a-f0-9]{64} [0-9]{1,2}|catalog sans [0-2]|probe|download|install|repair|restore|(?:begin|discard|custom) [a-f0-9]{64}|chunk [a-f0-9]{64} [0-9]+ [A-Za-z0-9+/=]{1,65536})$/.test(
        command,
      )
    )
      throw Error("Invalid command");
    if (!window.ksu?.exec)
      throw Error(
        t(
          "Откройте модуль через KsuWebUIStandalone с доступом root.",
          "Open the module in KsuWebUIStandalone with root access.",
        ),
      );
    const key = "transsansCallback" + ++serial;
    const timer = setTimeout(
      () => {
        delete window[key];
        reject(
          Error(
            t(
              "Нет ответа. Проверьте состояние.",
              "Timed out. Check the current state.",
            ),
          ),
        );
      },
      command === "download" || command.startsWith("catalog ") ? 165000 : 45000,
    );
    window[key] = (code, out, err) => {
      clearTimeout(timer);
      delete window[key];
      resolve({
        ok: Number(code) === 0,
        out: out || "",
        log: [out, err].filter(Boolean).join("\n").trim(),
      });
    };
    try {
      window.ksu.exec(
        "/system/bin/sh /data/adb/modules/transsans_op15/control.sh " + command,
        "{}",
        key,
      );
    } catch (error) {
      clearTimeout(timer);
      delete window[key];
      reject(error);
    }
  });
}
function message(title, note = "") {
  el("state").textContent = title;
  el("note").textContent = note;
}
function lock(value) {
  busy = value;
  for (const id of [
    "probe",
    "lang",
    "download",
    "install",
    "pick",
    ...Object.keys(catalog),
    "reset",
    "restore",
  ])
    el(id).disabled = value;
}
function clearSelection() {
  if (selected) document.fonts.delete(selected.face);
  selected = null;
}
function render() {
  const custom = active === "custom";
  const available = state === "ready" || state === "active";
  el("platform").textContent = build.startsWith("PLK110_")
    ? t("ColorOS 17 · эксперимент", "ColorOS 17 · experimental")
    : build.startsWith("CPH2747_")
      ? "OxygenOS 17"
      : "Android 17";
  const current = custom && !selected && installed;
  el("preview").classList.toggle("custom", !!selected);
  el("preview").classList.toggle("active-font", !!current);
  el("name").textContent =
    selected?.name ||
    (custom
      ? current?.name || t("Пользовательский TTF", "Custom TTF")
      : "TransSans VF");
  el("preview").hidden = !selected && (!state || (custom ? !current : missing));
  el("download").hidden = !available || !missing || !!selected;
  el("catalog").hidden = !available;
  el("pick").hidden = !available;
  el("reset").hidden = !selected;
  el("install").hidden =
    !selected &&
    state !== "repair" &&
    (!available || missing || (state === "active" && !custom));
  el("install").textContent = selected
    ? t("Применить TTF", "Apply TTF")
    : state === "repair"
      ? t("Вернуть отметку More", "Repair More selection")
      : t("Применить TransSans", "Apply TransSans");
  if (selected)
    message(
      t("Предпросмотр TTF", "TTF preview"),
      t(
        "Проверьте буквы и цифры. Исходная копия для отката сохранится.",
        "Check the letters and digits. Your original backup will be kept.",
      ),
    );
  else if (state === "repair")
    message(
      t("Проверьте More", "Check More"),
      t(
        "Можно вернуть выделение More в настройках.",
        "You can restore the More selection in Settings.",
      ),
    );
  else if (state === "active")
    message(
      custom
        ? t("Свой TTF активен", "Custom TTF active")
        : t("TransSans активен", "TransSans active"),
      custom
        ? t(
            "Исходная копия сохранена. Можно выбрать другой TTF или TransSans.",
            "Original backup retained. Choose another TTF or switch to TransSans.",
          )
        : t(
            "Обе ссылки OPlus и отметка More проверены.",
            "Both OPlus links and the More selection were verified.",
          ),
    );
  else if (state === "ready" && missing)
    message(
      t("Выберите шрифт", "Choose a font"),
      t(
        "Скачайте фрагмент OTA TECNO с сервера Google или выберите свой TTF. Шрифт изменится только после подтверждения.",
        "Download a TECNO OTA fragment from Google or choose a local TTF. Your font changes only after confirmation.",
      ),
    );
  else if (state === "ready")
    message(
      t("Готово к установке", "Ready to install"),
      t(
        "Исходное состояние сохранится для отката.",
        "Your original font settings will be saved.",
      ),
    );
}
// Keep raw shell output available in Diagnostics.
function englishReason(line) {
  const reasons = [
    [
      /Другой режим|Другая платформа|Неизвестная ветка|Требуется OnePlus/,
      "Unsupported device or firmware.",
    ],
    [/Для PLK110/, "PLK110 requires ColorOS 17.0.2.301(CN01) C.86."],
    [/доступ root|Нет root/, "Grant KsuWebUI root access in Magisk."],
    [
      /основной|загрузки/,
      "Wait for boot to finish and switch to the primary user.",
    ],
    [
      /Нужны curl/,
      "Install Magisk BusyBox and check system curl, or import the verified TTF at module installation.",
    ],
    [
      /OTA|XZ|извлечения/,
      "The OTA fragment or font could not be verified. See Diagnostics.",
    ],
    [/уже установлен/, "This font is already installed."],
    [
      /Активный файл|Активный шрифт|изменился/,
      "The active font or setting changed. Check it before proceeding.",
    ],
    [/Модуль отключён/, "Enable the module and reboot before continuing."],
    [/взять блокировку/, "Another operation may be in progress."],
    [
      /Системные шрифты|Модуль шрифтов/,
      "Check for conflicting font modules and reboot.",
    ],
    [
      /ссылок шрифтов|старый файл/,
      "Select the default font, close Theme Store and check again.",
    ],
    [
      /ссылки не переключены/,
      "Font links have not switched yet. Check the status after reboot.",
    ],
    [
      /Откат|откат|копии|копия|копию/,
      "Check the rollback data and font status before continuing.",
    ],
    [
      /права|SELinux|метка шрифта/,
      "Check font permissions and SELinux labels.",
    ],
    [
      /More|current_typeface/,
      "Check the More selection and current_typeface before rebooting.",
    ],
  ];
  return (
    reasons.find(([pattern]) => pattern.test(line))?.[1] ||
    "Check font status and diagnostics before continuing."
  );
}
function failure(result) {
  el("log").textContent = result.log;
  const reason = result.log.split("\n").pop();
  if (lang === "en" && /[а-я]/i.test(reason))
    return Error(englishReason(reason));
  return Error(
    reason
      ? reason
      : t(
          "Проверьте диагностику и доступ root.",
          "Check compatibility, root access and diagnostics.",
        ),
  );
}
async function sha256(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

// The Android filename is always Customized-Regular.ttf. Prefer the font's
// Unicode full name (ID 4), then family name (16 or 1) for older imports.
function fontName(buffer) {
  const data = new DataView(buffer);
  const u16 = (n) => data.getUint16(n);
  for (let i = 0; i < u16(4); i++) {
    const entry = 12 + 16 * i;
    if (data.getUint32(entry) !== 0x6e616d65) continue;
    const offset = data.getUint32(entry + 8),
      size = data.getUint32(entry + 12);
    if (size < 6 || offset + size > buffer.byteLength) return "";
    const strings = u16(offset + 4),
      count = u16(offset + 2);
    if (6 + count * 12 > strings || strings > size) return "";
    let best = "",
      score = 0;
    for (let j = 0; j < count; j++) {
      const rec = offset + 6 + 12 * j;
      const platform = u16(rec),
        encoding = u16(rec + 2),
        id = u16(rec + 6);
      if (platform !== 0 && !(platform === 3 && [0, 1, 10].includes(encoding)))
        continue;
      const rank = { 4: 6, 16: 4, 1: 2 }[id] || 0;
      const priority = rank + (u16(rec + 4) === 0x0409 ? 1 : 0);
      const start = strings + u16(rec + 10),
        length = u16(rec + 8);
      if (
        !rank ||
        priority <= score ||
        length % 2 ||
        length > 512 ||
        start + length > size
      )
        continue;
      const name = new TextDecoder("utf-16be")
        .decode(new Uint8Array(buffer, offset + start, length))
        .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, "")
        .trim();
      if (name) {
        best = name;
        score = priority;
      }
    }
    return best;
  }
  return "";
}
async function readFont(command, hash) {
  const chunkSize = 196608;
  let bytes;
  for (let offset = 0; !bytes || offset < bytes.length; offset += chunkSize) {
    const result = await execute(command + " " + offset / chunkSize);
    if (!result.ok) throw failure(result);
    const split = result.out.indexOf("\n");
    const size = Number(result.out.slice(0, split));
    if (split < 1 || !Number.isInteger(size) || size < 256 || size > 16777216)
      throw Error("size");
    bytes ??= new Uint8Array(size);
    const part = atob(result.out.slice(split + 1));
    if (
      size !== bytes.length ||
      part.length !== Math.min(chunkSize, size - offset)
    )
      throw Error("chunk");
    for (let i = 0; i < part.length; i++)
      bytes[offset + i] = part.charCodeAt(i);
  }
  if ((await sha256(bytes.buffer)) !== hash) throw Error("SHA-256");
  return bytes.buffer;
}
async function loadActive(hash) {
  if (installed?.hash === hash) return;
  const buffer = await readFont("preview " + hash, hash);
  const name = fontName(buffer);
  const face = new FontFace("Installed", buffer, { weight: "100 900" });
  await face.load();
  document.fonts.add(face);
  installed = { face, hash, name };
}
async function probe() {
  const result = await execute("probe");
  const lines = result.out.split(/\r?\n/);
  const field = (k) =>
    lines.find((l) => l.startsWith(k + "="))?.slice(k.length + 1) || "";
  build = field("BUILD");
  el("build").textContent = build;
  active = field("FILE");
  missing = field("PAYLOAD") === "missing";
  el("restore").hidden = field("BACKUP") !== "available";
  state = result.ok ? field("STATE") : "";
  el("log").textContent = result.log;
  const hash = field("ACTIVE_SHA");
  if (installed && (active !== "custom" || installed.hash !== hash)) {
    document.fonts.delete(installed.face);
    installed = null;
  }
  if (state && active === "custom") {
    try {
      await loadActive(hash);
    } catch {
      el("log").textContent +=
        "\n" +
        t(
          "Не удалось загрузить образец активного TTF.",
          "Could not load the active TTF preview.",
        );
    }
  }
  render();
  if (!state) throw failure(result);
}
const catalog = {
  sans: "44818dcea11c2ca9216cda7728eb981a6afde84f0cb8d8d0e1dc5fa5f481634d",
};
for (const id of Object.keys(catalog)) el(id).onclick = () => choose(id);

async function choose(file) {
  if (!file || busy) return;
  lock(true);
  try {
    if (typeof file === "string") {
      const id = file;
      clearSelection();
      render();
      el("catalog").open = false;
      message(t("Загрузка…", "Downloading…"), el(id).textContent);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const data = await readFont("catalog " + id, catalog[id]);
      file = new File([data], fontName(data) + ".ttf");
    }
    if (!/\.ttf$/i.test(file.name) || file.size < 256 || file.size > 16777216)
      throw Error(t("Выберите TTF до 16 МиБ.", "Choose a TTF up to 16 MiB."));
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    const count = view.getUint16(4),
      tags = new Set();
    const bad = t(
      "Нужен корректный TrueType с контурами glyf.",
      "Choose a valid TrueType font with glyf outlines.",
    );
    if (view.getUint32(0) !== 65536 || 12 + 16 * count > buffer.byteLength)
      throw Error(bad);
    for (let i = 12; i < 12 + 16 * count; i += 16) {
      if (view.getUint32(i + 8) + view.getUint32(i + 12) > buffer.byteLength)
        throw Error(bad);
      tags.add(String.fromCharCode(...new Uint8Array(buffer, i, 4)));
    }
    if (
      !["head", "cmap", "glyf", "loca", "maxp", "hhea", "hmtx", "name"].every(
        (k) => tags.has(k),
      )
    )
      throw Error(bad);
    const face = new FontFace("Selected", buffer, { weight: "100 900" });
    await face.load().catch(() => {
      throw Error(bad);
    });
    const hash = await sha256(buffer);
    clearSelection();
    selected = { face, hash, name: file.name, bytes: new Uint8Array(buffer) };
    document.fonts.add(face);

    render();
    window.scrollTo(0, 0);
  } catch (error) {
    clearSelection();
    render();
    el("note").textContent = error.message === "SHA-256"
      ? t("SHA-256 не совпадает. Шрифт отклонён.", "SHA-256 mismatch. Font rejected.")
      : error.message;
  } finally {
    lock(false);
  }
}
async function upload() {
  const { hash, bytes } = selected;
  async function send(cmd) {
    const result = await execute(cmd);
    if (!result.ok) throw failure(result);
  }
  await send("begin " + hash);
  try {
    for (let offset = 0; offset < bytes.length; offset += 49152) {
      const data = btoa(
        String.fromCharCode(...bytes.subarray(offset, offset + 49152)),
      );
      el("note").textContent = Math.floor((100 * offset) / bytes.length) + "%";
      await send("chunk " + hash + " " + offset + " " + data);
    }
    await send("custom " + hash);
  } catch (error) {
    await execute("discard " + hash).catch(() => {});
    throw error;
  }
}
async function run(action) {
  if (busy) return;
  lock(true);
  message(t("Проверка…", "Checking…"));
  try {
    if (action === "download") {
      message(
        t("Загрузка TransSans…", "Downloading TransSans…"),
        t(
          "До трёх попыток при сбое сети. Оставьте WebUI открытым.",
          "Up to three attempts on network errors. Keep WebUI open.",
        ),
      );
      // Some KsuWebUI versions block rendering inside exec.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const result = await execute("download");
      if (!result.ok) throw failure(result);
      action = "probe";
    }
    if (action === "probe") {
      clearSelection();
      state = "";
      render();
      await probe();
      return;
    }
    message(t("Выполнение…", "Working…"));
    if (action === "custom") await upload();
    else {
      const result = await execute(action);
      if (!result.ok) throw failure(result);
      el("log").textContent = result.log;
    }
    clearSelection();
    state = "";
    render();
    el("restore").hidden = true;
    message(
      t("Готово", "Done"),
      action === "repair"
        ? t("Откройте настройки шрифта заново.", "Reopen Font settings.")
        : t(
            "Перезагрузите телефон вручную, затем нажмите «Проверить».",
            "Reboot the phone, then tap Check.",
          ),
    );
  } catch (error) {
    if (action !== "download") {
      state = "";
      clearSelection();
      render();
    }
    message(t("Нужна проверка", "Check required"), error.message);
  } finally {
    lock(false);
  }
}
function ask(action) {
  pending = action;
  el("title").textContent =
    (action === "restore" ? el("restore") : el("install")).textContent + "?";
  el("warning").textContent = {
    install: t(
      "Будет записан TransSans VF и выбрана отметка More.",
      "Apply TransSans VF and select More.",
    ),
    repair: t(
      "Изменится только отметка More.",
      "Only the More selection will change.",
    ),
    restore: t(
      "Вернётся исходный шрифт из общей с ADB резервной копии.",
      "Restore the original font using the backup shared with ADB.",
    ),
    custom:
      t(
        "Используйте только доверенные шрифты. Повреждённый файл может помешать загрузке телефона. ",
        "Use only trusted fonts. A damaged font may prevent the phone from booting. ",
      ) + (selected?.name || ""),
  }[action];
  modal.showModal();
}
el("lang").onclick = () => {
  lang = t("en", "ru");
  try {
    localStorage.setItem("transsans.lang", lang);
  } catch {}
  localize();
  if (selected) render();
  else run("probe");
};
el("pick").onclick = () => el("file").click();
el("file").onchange = (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  choose(file);
};
el("reset").onclick = () => {
  clearSelection();
  render();
};
el("install").onclick = () =>
  ask(selected ? "custom" : state === "repair" ? "repair" : "install");
el("restore").onclick = () => ask("restore");
el("cancel").onclick = () => modal.close();
el("confirm").onclick = () => {
  modal.close();
  run(pending);
};
el("download").onclick = () => run("download");
el("probe").onclick = () => run("probe");
localize();
run("probe");
