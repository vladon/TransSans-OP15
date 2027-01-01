#!/system/bin/sh
# shellcheck disable=SC2154
[ "$BOOTMODE" = true ] || abort "Install from the Magisk app"
[ "$(getprop ro.product.model)" = CPH2747 ] &&
[ "$(getprop ro.product.device)" = OP611FL1 ] || abort "Requires OnePlus 15 CPH2747 / OP611FL1"
(cd "$MODPATH" && sha256sum -c SHA256SUMS) || abort "TransSans: invalid module files"
# Import data only. Never execute files from shared storage.
font_hash=8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c
dest="$MODPATH/webroot/TransSans-VF.ttf"
if [ ! -f "$dest" ]; then
  for candidate in /data/format_unclear/font/Customized-Regular.ttf \
                   /data/adb/modules/transsans_op15/webroot/TransSans-VF.ttf \
                   /sdcard/Download/TransSans-VF.ttf; do
    [ -f "$candidate" ] && [ ! -L "$candidate" ] || continue
    [ "$(stat -c %s "$candidate")" = 327740 ] || continue
    dd if="$candidate" of="$dest" bs=4096 count=81 2>/dev/null || continue
    actual=$(sha256sum "$dest") || continue
    [ "${actual%% *}" = "$font_hash" ] && break
  done
fi
actual=$(sha256sum "$dest" 2>/dev/null) || actual=""
[ "${actual%% *}" = "$font_hash" ] ||
  abort "Place verified TransSans-VF.ttf in /sdcard/Download/ and retry. See github.com/vladon/TransSans-OP15"
set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/action.sh" 0 0 0755
ui_print "TransSans: no changes to your active font."
ui_print "Reboot, then Action → KsuWebUIStandalone."
ui_print "Use Restore before removing this module."
