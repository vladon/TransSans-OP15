#!/system/bin/sh
if ! pm path --user 0 io.github.a13e300.ksuwebui | grep -q '^package:'; then
  echo 'Требуется KsuWebUIStandalone с доступом root.'
  echo 'https://github.com/KOWX712/KsuWebUIStandalone/releases'
  exit 1
fi
am start --user 0 -n io.github.a13e300.ksuwebui/.WebUIActivity --es id transsans_op15
