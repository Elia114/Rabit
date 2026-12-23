#!/usr/bin/env bash
# Instala un APK en el emulador, lo abre y comprueba que dibuja la interfaz sin cerrarse.
set -euo pipefail
apk=$1
package=$2
mkdir -p smoke
adb install -r "$apk"
adb logcat -c
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1
found=
for _ in $(seq 30); do
  sleep 3
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || continue
  adb pull /sdcard/ui.xml smoke/ui.xml >/dev/null
  # Textos de la primera pantalla, con o sin servidor configurado.
  if grep -qE 'Falta conectar el servidor|Negocios disponibles|Ingresa a tu cuenta' smoke/ui.xml; then
    found=yes
    break
  fi
done
adb exec-out screencap -p > smoke/pantalla.png
adb logcat -d > smoke/logcat.txt
adb shell pidof "$package"
if grep -q "FATAL EXCEPTION" smoke/logcat.txt; then
  grep -A20 "FATAL EXCEPTION" smoke/logcat.txt
  exit 1
fi
[[ -n $found ]] || { echo 'La app no mostró su primera pantalla'; exit 1; }
