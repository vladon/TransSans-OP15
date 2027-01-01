#!/system/bin/sh
# Run with Android sh, not the standalone BusyBox applets (ls -Z, stat).
set -eu
umask 077
export PATH=/system/bin:/system/xbin
mod=/data/adb/modules/transsans_op15
[ "$(id -u)" = 0 ] || { echo 'Предоставьте WebUI доступ root.'; exit 1; }
case "${1:-}" in
  site|probe|preview|catalog|download|install|repair|restore|begin|chunk|custom|discard) ;;
  *) exit 2 ;;
esac
[ "$(am get-current-user)" = 0 ] && [ "$(getprop sys.boot_completed)" = 1 ] ||
  { echo 'Дождитесь загрузки и откройте основной профиль.'; exit 1; }
# These publishers have their own download terms.
if [ "$1" = site ]; then
  case "${2:-}" in
    oppo) page=https://www.coloros.com/article/A00000074/ ;;
    huawei) page=https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/fonts/HarmonyOS_Sans.ttf ;;
    harmonylicense) page=https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/LICENSE_Fonts ;;
    *) exit 2 ;;
  esac
  exec am start --user 0 -a android.intent.action.VIEW -d "$page"
fi
lock=/dev/.transsans_op15.lock
mkdir "$lock" 2>/dev/null || { echo 'Не удалось взять блокировку. Проверьте, не идёт ли другая операция.'; exit 1; }
trap 'rmdir "$lock"' EXIT
# Read the managed font in bounded chunks without staging a webroot copy.
# 32 MiB at 196608 bytes per response, indexed from zero.
max_bytes=33554432
case "$1" in
  preview|catalog)
    case "${3:-}" in 0|[1-9]|[1-9][0-9]|1[0-6][0-9]|170) ;; *) exit 2 ;; esac ;;
esac
if [ "$1" = preview ]; then
  case "${2:-}" in ''|*[!a-f0-9]*) exit 2 ;; esac
  [ "${#2}" = 64 ] || exit 2
  dir=/data/format_unclear/font
  font="$dir/Customized-Regular.ttf"
  [ "$(readlink -f "$font")" = "$font" ] && [ -f "$font" ] || exit 1
  managed=false
  for receipt in "$dir/.transsans-sha256" "$dir/.transsans-pending"; do
    if [ -f "$receipt" ] && [ ! -L "$receipt" ] &&
       [ "$(stat -c '%u:%a' "$receipt")" = 0:600 ] && [ "$(cat "$receipt")" = "$2" ]; then
      managed=true
    fi
  done
  [ "$managed" = true ] || exit 1
fi
if [ "$1" = catalog ]; then
  case "${2:-}" in ''|*[!a-z0-9]*) exit 2 ;; esac
  expected=
  while read -r key bytes _; do
    if [ "$key" = "$2" ]; then expected=$bytes; break; fi
  done < "$mod/catalog.txt"
  [ -n "$expected" ] && [ "$(( $3 * 196608 ))" -lt "$expected" ] || exit 2
  font="$mod/.catalog"
fi
send_part() {
  block=196608
  if [ "$1" = preview ] && [ "${4:-}" = large ]; then
    block=3145728
  fi
  size=$(stat -c %s "$font")
  [ "$size" -gt 0 ] && [ "$size" -le "$max_bytes" ] || exit 1
  [ "$(( $3 * block ))" -lt "$size" ] || exit 1
  echo "$size"
  dd if="$font" bs="$block" skip="$3" count=1 2>/dev/null | {
    if [ -x /data/adb/magisk/busybox ]; then
      /data/adb/magisk/busybox base64 -w 0
    else
      base64 | tr -d '\n'
    fi
  }
}
if [ "$1" = preview ]; then send_part "$@"; exit 0; fi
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
      [ "$size" -eq "$3" ] && [ "$size" -lt "$max_bytes" ] && [ "${#4}" -le 65536 ] || exit 2
      # Bound the decoded last chunk too, including Base64 padding.
      case "$4" in *==) pad=2 ;; *=) pad=1 ;; *) pad=0 ;; esac
      [ "$(( ${#4} % 4 ))" -eq 0 ] &&
        [ "$(( size + ${#4} * 3 / 4 - pad ))" -le "$max_bytes" ] || exit 2
      printf '%s' "$4" | base64 -d >> "$upload"
      exit 0
    fi
    [ "$size" -ge 256 ] && [ "$size" -le "$max_bytes" ] || exit 1
    actual=$(sha256sum "$upload")
    [ "${actual%% *}" = "$2" ] || exit 1
    [ "$(od -An -tx1 -N4 "$upload" | tr -d ' \n')" = 00010000 ] || exit 1
    payload=$upload
    trap 'rm -f "$upload" "$upload.id"; rmdir "$lock"' EXIT ;;
  probe) valid_font || echo 'PAYLOAD=missing' ;;
  catalog|download)
    # Run the same read-only compatibility checks as the WebUI before networking.
    if [ "$1" = download ] || [ "$3" = 0 ]; then
      (
        set -- probe
        # shellcheck disable=SC1091
        . "$mod/device.sh"
      ) >/dev/null || exit 1
    fi
    if [ "$1" = catalog ]; then
      if [ "$3" = 0 ]; then sh "$mod/download.sh" "$2"; fi
      [ -f "$font" ] && [ ! -L "$font" ] || exit 1
      [ "$(wc -c < "$font")" -eq "$expected" ] || exit 1
      send_part "$@"
      if [ "$(( ($3 + 1) * 196608 ))" -ge "$size" ]; then rm -f "$font"; fi
      exit 0
    fi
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
