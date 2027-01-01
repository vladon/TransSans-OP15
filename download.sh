#!/system/bin/sh
# Called under control.sh's lock. Never write to the active font directory.
set -eu
umask 077
mod=${0%/*}
bb=/data/adb/magisk/busybox
dest="$mod/webroot/TransSans-VF.ttf"
fail() { echo "$*" >&2; exit 1; }
if ! command -v curl >/dev/null; then
  fail 'curl is required.'
fi
work=$(mktemp -d "$mod/.ota.XXXXXX") || exit 1
trap 'rm -rf "$work"' EXIT
cd "$work"
url=https://android.googleapis.com/packages/ota-api/package/bf57d8ade1b39223e976ca9e627f816be458f2bf.zip
source=OTA
case "${1:-}" in
  '')
    [ -x "$bb" ] || fail 'Magisk BusyBox is required.'
    set -- --max-filesize 1373592 --range 1188666692-1190040283 ;;
  *)
    source=Catalog
    found=false
    while read -r key size digest url archive_size archive_digest; do
      if [ "$key" = "$1" ]; then found=true; break; fi
    done < "$mod/catalog.txt"
    [ "$found" = true ] || exit 2
    set -- --max-filesize "${archive_size:-$size}" ;;
esac
# Retry transient transport failures and throttling, never bad content or TLS trust errors.
attempt=1
while :; do
  code=0
  status=$(curl -q -fsSL --proto '=https' --proto-redir '=https' --max-redirs 8 \
    --connect-timeout 15 --max-time 45 "$@" -o part -w '%{http_code}' "$url") || code=$?
  [ "$code" != 0 ] || break
  case "$code:$status" in
    5:*|6:*|7:*|16:*|18:*|28:*|35:*|52:*|55:*|56:*|92:*|22:408|22:429|22:5??) ;;
    *) fail "$source download failed (curl $code, HTTP $status)." ;;
  esac
  [ "$attempt" -lt 3 ] || fail "$source download failed after 3 attempts (curl $code, HTTP $status)."
  sleep "$((attempt * 2))"
  attempt=$((attempt + 1))
done
if [ "$source" = Catalog ]; then
  if [ "$key" = misans ]; then
    [ "$status" = 200 ] && [ "$(wc -c < part)" -eq "$archive_size" ] &&
      [ "$(sha256sum part)" = "$archive_digest  part" ] || fail 'MiSans ZIP verification failed.'
    mv part archive.zip
    unzip -p archive.zip 'MiSans Latin/可变字体/MiSansLatinVF.ttf' > part ||
      fail 'MiSans ZIP extraction failed.'
  fi
  # Private staging only. WebUI checks the pinned digest before parsing.
  [ "$status" = 200 ] && [ "$(wc -c < part)" -eq "$size" ] || fail 'Unexpected font response.'
  [ "$(sha256sum part)" = "$digest  part" ] || fail "SHA-256 mismatch."
  [ ! -d "$mod/.catalog" ] && [ ! -L "$mod/.catalog" ] || exit 1
  mv -f part "$mod/.catalog"
  exit 0
fi
[ "$status" = 206 ] && [ "$(wc -c < part)" -eq 1373592 ] &&
  [ "$(sha256sum part)" = '83366948ca1eee4a32c759b2e585f70f784c6aa6159f0ae9fd846faf880ccd10  part' ] ||
  fail 'Сервер вернул неожиданный фрагмент OTA. Загрузка остановлена.'
"$bb" unxz -c part > image && [ "$(wc -c < image)" -eq 2097152 ] ||
  fail 'Ошибка распаковки XZ.'
"$bb" dd if=image of=clusters bs=4096 skip=441 count=52 2>/dev/null
"$bb" od -An -v -tu1 clusters > bytes
"$bb" awk -f "$mod/cluster.awk" bytes > hex &&
  "$bb" xxd -r -p hex > font &&
  [ "$(wc -c < font)" -eq 327740 ] &&
  [ "$(sha256sum font)" = '8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c  font' ] ||
  fail 'Ошибка извлечения или проверки SHA-256 шрифта.'
chmod 0644 font
[ ! -L "$dest" ] && [ ! -d "$dest" ] || fail 'Недопустимый путь к TTF.'
mv -f font "$dest"
echo 'TransSans VF загружен. SHA-256 совпадает.'
