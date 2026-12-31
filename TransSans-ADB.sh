#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$PATH:$HOME/Library/Android/sdk/platform-tools:$HOME/Android/Sdk/platform-tools:/opt/homebrew/bin:/usr/local/bin"
mode=${1:-check}
case "$mode" in install|restore|check|status) ;; *) echo 'Use install, restore, check or status'; exit 2;; esac
if [ "$mode" = install ]; then
  if [ ! -f TransSans-VF.ttf ]; then
    echo 'Run python3 download-font.py first.' >&2
    exit 1
  fi
  if command -v sha256sum >/dev/null; then
    sum=$(sha256sum TransSans-VF.ttf)
  else
    sum=$(shasum -a 256 TransSans-VF.ttf)
  fi
  [ "${sum%% *}" = 8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c ] ||
    { echo 'TransSans-VF.ttf SHA-256 mismatch.' >&2; exit 1; }
fi
command -v adb >/dev/null || { echo 'ADB не найден. На Mac с Homebrew выполните brew install --cask android-platform-tools'; exit 1; }
[ "$(adb devices -l | awk 'NR>1 && NF {n++; if ($2=="device" && / usb:/) usb++} END {print n ":" usb}')" = 1:1 ] || { echo 'Нужен один авторизованный телефон по USB.'; exit 1; }
[ "$(adb get-state)" = device ] || { echo 'Нужен один подключённый и авторизованный телефон.'; exit 1; }
serial=$(adb get-serialno)
phone() { adb -s "$serial" "$@"; }
phone shell -n -T 'getprop ro.product.model; getprop ro.build.display.id; su -c id'
if [ "$mode" = install ] || [ "$mode" = restore ]; then
  echo 'Закройте Theme Store. Не меняйте шрифт до завершения операции.'
  read -r -p "Для подтверждения введите $mode и нажмите Enter: " answer
  [ "$answer" = "$mode" ] || exit 1
fi
# Send the font as data, never as a local path or an unquoted shell argument.
{
  if [ "$mode" = install ]; then
    echo "send_font() { base64 -d <<'TTFDATA'"
    base64 < TransSans-VF.ttf | fold -w 76
    printf '\nTTFDATA\n}\n'
  fi
  cat device.sh
} | phone shell -T "su -c 'sh -s $mode'"
if [ "$mode" = install ] || [ "$mode" = restore ]; then
 read -r -p 'Перезагрузить телефон? Для подтверждения введите reboot: ' answer
 if [ "$answer" = reboot ]; then phone reboot; fi
fi
