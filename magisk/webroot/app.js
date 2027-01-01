"use strict";
const el = (id) => document.getElementById(id);
const modal = document.querySelector("dialog");
let pending,
  busy = false,
  serial = 0;
el("weight").oninput = (event) => {
  el("value").value = event.target.value;
  document.documentElement.style.setProperty("--weight", event.target.value);
};

function execute(action) {
  return new Promise((resolve, reject) => {
    if (!["probe", "install", "repair", "restore"].includes(action))
      throw Error("Недопустимое действие.");
    if (!window.ksu?.exec)
      throw Error("Откройте модуль через KsuWebUIStandalone с доступом root.");
    const key = "transsansCallback" + ++serial;
    const timer = setTimeout(() => {
      delete window[key];
      reject(Error("Нет ответа. Проверьте состояние перед повтором."));
    }, 45000);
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
        "/system/bin/sh /data/adb/modules/transsans_op15/control.sh " + action,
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

const states = {
  ready: ["Готово к установке", "Исходное состояние сохранится для отката."],
  active: ["TransSans активен", "Обе ссылки OPlus и отметка More проверены."],
  repair: [
    "Проверьте More",
    "TransSans уже установлен. Можно вернуть выделение More в настройках.",
  ],
};
async function run(action) {
  if (busy) return;
  busy = true;
  el("probe").disabled = true;
  el("install").hidden = el("restore").hidden = true;
  el("state").textContent = action === "probe" ? "Проверка…" : "Выполнение…";
  el("note").textContent = el("log").textContent = el("build").textContent = "";
  try {
    const result = await execute(action);
    el("log").textContent = result.log;
    if (action !== "probe") {
      if (!result.ok) throw Error(result.log || "Проверьте доступ root.");
      el("state").textContent = "Готово";
      el("note").textContent =
        action === "repair"
          ? "Метка More восстановлена. Откройте настройки шрифта заново."
          : "Перезагрузите телефон вручную, затем нажмите «Проверить».";
      return;
    }
    const lines = result.out.split(/\r?\n/);
    el("build").textContent =
      lines.find((s) => s.startsWith("BUILD="))?.slice(6) || "";
    const build = el("build").textContent;
    el("platform").textContent = build.startsWith("PLK110_")
      ? "ColorOS 17 · эксперимент"
      : build.startsWith("CPH2747_") ? "OxygenOS 17" : "Android 17";
    el("restore").hidden = !lines.includes("BACKUP=available");
    const state = Object.keys(states).find((s) => lines.includes("STATE=" + s));
    if (!result.ok || !state) {
      const reason = result.log.split("\n").pop();
      throw Error(reason || "Проверьте доступ root и журнал.");
    }
    [el("state").textContent, el("note").textContent] = states[state];
    el("install").hidden = state === "active";
    el("install").textContent =
      state === "repair" ? "Вернуть отметку More" : "Применить TransSans";
    el("install").onclick = () => ask(state);
  } catch (error) {
    el("state").textContent = "Нужна проверка";
    el("note").textContent = error.message;
    el("log").textContent ||= error.message;
  } finally {
    busy = el("probe").disabled = false;
  }
}
function ask(mode) {
  pending = mode;
  el("title").textContent =
    mode === "restore"
      ? "Вернуть исходный шрифт?"
      : el("install").textContent + "?";
  el("warning").textContent = {
    ready: "Будет записан Customized-Regular.ttf и выбрана отметка More.",
    repair: "Изменится только отметка More.",
    restore:
      "Будет использована общая с ADB резервная копия. Если исходного файла не было, TransSans будет удалён.",
  }[mode];
  modal.showModal();
}
el("cancel").onclick = () => modal.close();
el("confirm").onclick = () => {
  modal.close();
  run(
    pending === "restore"
      ? "restore"
      : pending === "repair"
        ? "repair"
        : "install",
  );
};
el("restore").onclick = () => ask("restore");
el("probe").onclick = () => run("probe");
run("probe");
