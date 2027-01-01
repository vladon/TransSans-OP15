#!/system/bin/sh
# Run with Android sh, not the standalone BusyBox applets (ls -Z, stat).
set -eu
umask 077
export PATH=/system/bin:/system/xbin
mod=/data/adb/modules/transsans_op15
[ "$(id -u)" = 0 ] || { echo 'Предоставьте WebUI доступ root.'; exit 1; }
case "${1:-}" in
  probe|install|repair|restore) ;;
  *) exit 2 ;;
esac
[ "$(am get-current-user)" = 0 ] && [ "$(getprop sys.boot_completed)" = 1 ] ||
  { echo 'Дождитесь загрузки и откройте основной профиль.'; exit 1; }
lock=/dev/.transsans_op15.lock
mkdir "$lock" 2>/dev/null || { echo 'Не удалось взять блокировку. Проверьте, не идёт ли другая операция.'; exit 1; }
trap 'rmdir "$lock"' EXIT
if [ "$1" = install ] || [ "$1" = repair ]; then
  [ ! -e "$mod/disable" ] && [ ! -e "$mod/remove" ] && [ ! -d /data/adb/modules_update/transsans_op15 ] ||
    { echo 'Модуль отключён или ожидает перезагрузки.'; exit 1; }
fi
send_font() { cat "$mod/webroot/TransSans-VF.ttf"; }
# Keep device.sh traps and exit inside the subshell.
(
  # shellcheck disable=SC1091
  . "$mod/device.sh"
)
