#!/system/bin/sh
set -eu
umask 077
die() { echo "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die 'Нет root для ADB Shell'
model=$(getprop ro.product.model)
case "$model:$(getprop ro.product.device)" in
 CPH2747:OP611FL1) ;;
 PLK110:OP60FFL1) echo 'ColorOS 17 на PLK110 — экспериментальная поддержка.' ;;
 *) die 'Требуется OnePlus 15 CPH2747 / OP611FL1 или PLK110 / OP60FFL1' ;;
esac
[ "$(getprop ro.crypto.type)" = file ] || die 'Другой режим шифрования'
d=/data/format_unclear/font
[ -d "$d" ] && [ ! -L "$d" ] || die 'Нет штатного каталога шрифтов. Изменений нет.'
cd "$d"
f=Customized-Regular.ttf
old=.transsans-original
empty=.transsans-no-original
saved=.transsans-typeface
more=local.transsans.vf
default_face=com.monotype.android.font.system.default.font
get_face() { settings --user 0 get system current_typeface; }
set_face() {
 if [ "$1" = null ]; then
   settings --user 0 delete system current_typeface >/dev/null || return 1
 else
   settings --user 0 put system current_typeface "$1" || return 1
 fi
 actual=$(get_face) && [ "$actual" = "$1" ]
}
select_more() {
 current=$(get_face) && [ "$current" = "$face" ] ||
   die 'current_typeface изменился. Проверьте status перед перезагрузкой.'
 set_face "$more" || die 'Не удалось выбрать More. Проверьте status и используйте restore.'
 echo 'More выбран. current_typeface=local.transsans.vf'
}
hash=8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c
digest() { sum=$(sha256sum "$1") || return 1; echo "${sum%% *}"; }
record=.transsans-sha256
next=.transsans-pending
for x in "$record" "$next" "$f" "$old" "$empty" "$saved" ColorOS-Regular.ttf Customized-Temp.ttf; do
 [ ! -L "$x" ] || die "Символическая ссылка: $x"
 [ ! -e "$x" ] || [ -f "$x" ] || die "Необычный тип файла: $x"
done
# Root-owned receipts bind rollback to the exact font we installed. A pending
# receipt covers interruption between the font rename and the receipt rename.
stock_hash=$hash
current_hash=
if [ -f "$f" ]; then current_hash=$(digest "$f"); fi
for receipt in "$record" "$next"; do
 if [ -f "$receipt" ]; then
   [ "$(stat -c '%u:%a' "$receipt")" = 0:600 ] || die 'Invalid font receipt permissions'
   if [ -n "$current_hash" ] && [ "$(cat "$receipt")" = "$current_hash" ]; then hash=$current_hash; fi
 fi
done
kind=transsans
[ "$hash" = "$stock_hash" ] || kind=custom
target=$stock_hash
if [ "$1" = custom ]; then
 target=$2
 set -- install
fi
switch=false
case "$1" in status|restore|check|install|probe|repair) ;; *) die 'Неизвестная операция' ;; esac
if [ "$1" = probe ]; then
 echo "BUILD=$(getprop ro.build.display.id)"
 if [ "$current_hash" = "$hash" ] || [ ! -f "$f" ]; then
   if [ -f "$f" ]; then
     echo "FILE=$kind"
     echo "ACTIVE_SHA=$hash"
   fi
   if { [ -f "$old" ] && [ ! -e "$empty" ]; } ||
      { [ -f "$empty" ] && [ ! -s "$empty" ] && [ ! -e "$old" ]; }; then
     echo 'BACKUP=available'
   fi
 fi
fi
if [ "$1" = status ]; then
 ls -laZ "$d"
 echo "System.current_typeface=$(get_face)"
 if [ -f "$f" ]; then sha256sum "$f"; fi
 exit 0
fi
if [ "$1" = restore ]; then
 if [ -f "$f" ]; then
   [ "$(digest "$f")" = "$hash" ] || die 'Активный файл уже другой. Откат остановлен.'
 fi
 if [ -f "$saved" ]; then
   [ "$(stat -c '%u:%a' "$saved")" = 0:600 ] || die 'Проверьте права копии current_typeface.'
   IFS= read -r previous < "$saved" || die 'Ошибка чтения копии current_typeface.'
 else
   # Older installations predate the settings backup.
   previous=$default_face
 fi
 if [ -f "$old" ] && [ ! -e "$empty" ]; then
   mv -f "$old" "$f"
 elif [ -f "$empty" ] && [ ! -e "$old" ]; then
   rm -f "$f"
   rm "$empty"
 else
   die 'Не найдена однозначная резервная копия.'
 fi
 sync
 echo 'Исходное состояние файла восстановлено.'
 current=$(get_face) || die 'Файл восстановлен, но не удалось прочитать current_typeface.'
 if [ "$current" = "$more" ]; then
   set_face "$previous" || die 'Файл восстановлен, но не удалось вернуть current_typeface.'
 fi
 rm -f "$saved" "$record" "$next"
 exit 0
fi
# Keep status and restore available after an OTA.
[ "$(getprop ro.build.version.sdk)" = 37 ] &&
[ "$(getprop ro.build.version.release)" = 17 ] || die 'Другая платформа. Требуется проверка совместимости.'
case "$model" in
 CPH2747)
   case "$(getprop ro.build.display.id)" in
     CPH2747_17.*'(EX01)') ;;
     *) die 'Неизвестная ветка OxygenOS' ;;
   esac
   case "$(getprop ro.build.version.ota)" in
     CPH2747_11.C.*) ;;
     *) die 'Неизвестная ветка OTA' ;;
   esac ;;
 PLK110)
   [ "$(getprop ro.build.display.id)" = 'PLK110_17.0.2.301(CN01)' ] &&
   [ "$(getprop ro.build.version.ota)" = PLK110_11.C.86_1860_202611250553 ] ||
     die 'Для PLK110 поддерживается только ColorOS 17.0.2.301(CN01) C.86.' ;;
esac
# Android toybox ls -Zd prints the SELinux label first.
# shellcheck disable=SC2012
label() { ls -Zd "$1" | awk '{print $1}'; }
font_label=u:object_r:oem_font_data_file:s0
[ "$(getenforce)" = Enforcing ] &&
[ "$(readlink -f "$d")" = "$d" ] &&
[ "$(stat -c '%u:%g' "$d")" = 1000:1000 ] &&
[ "$(label "$d")" = "$font_label" ] || die 'Проверьте каталог шрифтов и SELinux'
[ "$(am get-current-user)" = 0 ] || die 'Требуется основной пользователь'
[ "$(getprop sys.boot_completed)" = 1 ] || die 'Дождитесь завершения загрузки'
for m in /data/adb/modules/* /data/adb/modules_update/*; do
 [ -d "$m" ] || continue
 [ -f "$m/disable" ] && continue
 if [ -d "$m/system/fonts" ] || [ -e "$m/system/etc/font_fallback.xml" ]; then die "Модуль шрифтов: ${m##*/}"; fi
done
[ "$(digest /system/fonts/Roboto-Regular.ttf)" = d5633ff957d2ecb1ce7716e86e11057091c3526042efe16fe1f65dfc06a65551 ] &&
[ "$(digest /system/etc/font_fallback.xml)" = cf20495587a08ed16f35304a899df416d67b44c67adc163379e230f9e18fa293 ] || die 'Системные шрифты изменены. Проверьте модули и перезагрузите телефон.'
[ ! -e Customized-Temp.ttf ] && [ ! -e ColorOS-Regular.ttf ] || die 'Обнаружен временный или старый файл шрифта.'
regular=$(readlink OplusOSUI-Regular.ttf) || die 'Нет ссылки Regular'
static=$(readlink OplusOSUI-Static-Regular.ttf) || die 'Нет ссылки Static-Regular'
face=$(get_face) || die 'Не удалось прочитать System.current_typeface'
echo "System.current_typeface=$face"
if [ -f "$f" ] && [ "$(digest "$f")" = "$hash" ]; then
 [ "$regular" = "$d/$f" ] && [ "$static" = "$d/$f" ] || die 'Файл есть, но ссылки не переключены. Проверьте status.'
 [ "$(stat -c '%u:%g:%a' "$f")" = 1000:1000:644 ] &&
 [ "$(label "$f")" = "$font_label" ] || die 'Изменились права или метка шрифта'
 if [ -f "$old" ] && [ ! -e "$empty" ]; then
   echo 'Сохранён исходный шрифт.'
 elif [ -f "$empty" ] && [ ! -s "$empty" ] && [ ! -e "$old" ]; then
   echo 'Сохранён маркер отсутствия исходного шрифта.'
 else
   die 'Проверьте резервную копию через status'
 fi
 if [ "$face" != "$more" ]; then
   if [ "$1" = probe ]; then echo 'STATE=repair'; exit 0; fi
   [ "$1" = install ] || [ "$1" = repair ] || die 'Шрифт активен, но для More ожидается local.transsans.vf. Запустите install для восстановления метки.'
   select_more
   exit 0
 fi
 echo "Обе ссылки проверены ($kind). Метка More проверена."
 if [ "$1" = probe ]; then echo 'STATE=active'; exit 0; fi
 [ "$1" = check ] && exit 0
 [ "$1" = install ] && [ "$target" != "$hash" ] || die 'Этот шрифт уже установлен.'
 switch=true
else
 [ ! -e "$record" ] && [ ! -e "$next" ] || die 'Проверьте данные отката.'
 [ ! -e "$old" ] && [ ! -e "$empty" ] && [ ! -e "$saved" ] || die 'Уже есть копия. Используйте status или restore.'
 if [ "$regular" = /system/fonts/Roboto-Regular.ttf ] && [ "$static" = /system/fonts/RobotoStatic-Regular.ttf ]; then
  [ -f "$static" ] || die 'Нет RobotoStatic-Regular.ttf'
 elif [ -f "$f" ] && [ "$regular" = "$d/$f" ] && [ "$static" = "$d/$f" ]; then
  echo 'Обнаружен пользовательский шрифт. Сохраните локальную копию перед заменой.'
 else
  die 'Неизвестная конфигурация ссылок шрифтов'
 fi
 if [ -f "$f" ]; then
  [ "$(stat -c '%u:%g' "$f")" = 1000:1000 ] && [ "$(label "$f")" = "$font_label" ] ||
    die 'Select Default font in Theme Store before installation.'
 fi
 if [ "$1" = probe ]; then echo 'STATE=ready'; exit 0; fi
 if [ "$1" = check ]; then
  echo 'Проверки пройдены. TransSans VF можно установить.'
  exit 0
 fi
 [ "$1" = install ] || die 'Неизвестная операция'
fi
tmp=$(mktemp "$d/.transsans.XXXXXX") || die 'Не удалось создать временный файл'
trap 'rm -f "$tmp"' EXIT
send_font >"$tmp"
[ "$(digest "$tmp")" = "$target" ] || die 'Неверная контрольная сумма'
owner=1000:1000
if [ -f "$f" ]; then
 [ "$(digest "$f")" = "$current_hash" ] || die 'Шрифт изменился во время установки.'
 [ "$(stat -c '%u:%g' "$f")" = "$owner" ] || die 'Select Default font in Theme Store before installation.'
fi
chown "$owner" "$tmp"
chmod 0644 "$tmp"
restorecon "$tmp"
[ "$(label "$tmp")" = "$font_label" ] || die 'Неверная метка SELinux'
if [ "$switch" = true ]; then
 [ -f "$f" ] && [ "$(digest "$f")" = "$hash" ] || die 'Активный шрифт изменился.'
else
 if [ -f "$f" ]; then
  [ "$(label "$tmp")" = "$(label "$f")" ] || die 'Различаются метки SELinux'
  ln "$f" "$old" || die 'Не удалось сохранить исходный файл'
 else
  (set -C; : > "$empty")
 fi
 (set -C; printf '%s\n' "$face" > "$saved") || die 'Ошибка сохранения current_typeface. Используйте restore.'
fi
if [ "$target" != "$stock_hash" ]; then
 (set -C; printf '%s\n' "$target" > "$next") || die 'Проверьте данные отката.'
fi
sync
mv -f "$tmp" "$f"
if [ "$target" = "$stock_hash" ]; then
 rm -f "$record" "$next"
else
 mv -f "$next" "$record"
fi
sync
[ "$(digest "$f")" = "$target" ] || die 'Ошибка проверки, используйте restore'
echo 'Шрифт записан. SHA-256 совпадает.'
select_more
