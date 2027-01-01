#!/system/bin/sh
# shellcheck disable=SC2154
[ "$BOOTMODE" = true ] || abort "Install from the Magisk app"
case "$(getprop ro.product.model):$(getprop ro.product.device)" in
  CPH2747:OP611FL1) ;;
  PLK110:OP60FFL1)
    [ "$(getprop ro.build.display.id)" = 'PLK110_17.0.2.301(CN01)' ] &&
    [ "$(getprop ro.build.version.ota)" = PLK110_11.C.86_1860_202611250553 ] ||
      abort "PLK110 requires ColorOS 17.0.2.301(CN01) C.86"
    ui_print "Experimental support for PLK110 (ColorOS 17)" ;;
  *) abort "Requires OnePlus 15 CPH2747 / OP611FL1 or PLK110 / OP60FFL1" ;;
esac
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
if [ "${actual%% *}" != "$font_hash" ]; then
  rm -f "$dest" || abort "Failed to discard invalid font"
  ui_print "Download TransSans VF in WebUI after reboot (1.37 MB)."
fi
set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/action.sh" 0 0 0755
ui_print "TransSans: no changes to your active font."
ui_print "Reboot, then Action → KsuWebUIStandalone."
ui_print "Use Restore before removing this module."
