#!/system/bin/sh
# Run with Android sh, not the standalone BusyBox applets (ls -Z, stat).
set -eu
umask 077
export PATH=/system/bin:/system/xbin
mod=/data/adb/modules/transsans_op15
[ "$(id -u)" = 0 ] || { echo 'Предоставьте WebUI доступ root.'; exit 1; }
case "${1:-}" in
  probe|download|install|repair|restore|begin|chunk|custom|discard) ;;
  *) exit 2 ;;
esac
[ "$(am get-current-user)" = 0 ] && [ "$(getprop sys.boot_completed)" = 1 ] ||
  { echo 'Дождитесь загрузки и откройте основной профиль.'; exit 1; }
lock=/dev/.transsans_op15.lock
mkdir "$lock" 2>/dev/null || { echo 'Не удалось взять блокировку. Проверьте, не идёт ли другая операция.'; exit 1; }
trap 'rmdir "$lock"' EXIT
if [ "$1" != probe ] && [ "$1" != restore ] && [ "$1" != discard ]; then
  [ ! -e "$mod/disable" ] && [ ! -e "$mod/remove" ] && [ ! -d /data/adb/modules_update/transsans_op15 ] ||
    { echo 'Модуль отключён или ожидает перезагрузки.'; exit 1; }
fi
payload="$mod/webroot/TransSans-VF.ttf"
valid_font() {
  [ -f "$payload" ] && [ ! -L "$payload" ] || return 1
  actual=$(sha256sum "$payload") || return 1
  [ "${actual%% *}" = 8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c ]
}
# The picker never passes filenames or paths to root. Each transfer is bound
# to its SHA-256. Check offsets to reject partial or interleaved transfers.
upload="$mod/.upload"
case "$1" in
  begin|chunk|custom|discard)
    case "${2:-}" in ''|*[!0-9a-f]*) exit 2 ;; esac
    [ "${#2}" -eq 64 ] || exit 2
    [ ! -L "$upload" ] && [ ! -L "$upload.id" ] || exit 1
    if [ "$1" = begin ]; then
      printf '%s\n' "$2" > "$upload.id"
      : > "$upload"
      exit 0
    fi
    [ "$(cat "$upload.id")" = "$2" ] || exit 1
    if [ "$1" = discard ]; then rm -f "$upload" "$upload.id"; exit 0; fi
    size=$(wc -c < "$upload")
    if [ "$1" = chunk ]; then
      case "${4:-}" in ''|*[!a-zA-Z0-9+/=]*) exit 2 ;; esac
      [ "$size" -eq "$3" ] && [ "$size" -lt 16777216 ] && [ "${#4}" -le 65536 ] || exit 2
      printf '%s' "$4" | base64 -d >> "$upload"
      exit 0
    fi
    [ "$size" -ge 256 ] && [ "$size" -le 16777216 ] || exit 1
    actual=$(sha256sum "$upload")
    [ "${actual%% *}" = "$2" ] || exit 1
    [ "$(od -An -tx1 -N4 "$upload" | tr -d ' \n')" = 00010000 ] || exit 1
    payload=$upload
    trap 'rm -f "$upload" "$upload.id"; rmdir "$lock"' EXIT ;;
  probe) valid_font || echo 'PAYLOAD=missing' ;;
  download)
    # Run the same read-only compatibility checks as the WebUI before networking.
    (
      set -- probe
      # shellcheck disable=SC1091
      . "$mod/device.sh"
    ) || exit 1
    if valid_font; then echo 'TransSans VF уже загружен.'; exit 0; fi
    sh "$mod/download.sh"
    exit 0 ;;
  install) valid_font || { echo 'Сначала скачайте TransSans VF.'; exit 1; } ;;
esac
send_font() { cat "$payload"; }
# Keep device.sh traps and exit inside the subshell.
(
  # shellcheck disable=SC1091
  . "$mod/device.sh"
)
