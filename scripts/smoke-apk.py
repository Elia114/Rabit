"""Instala un APK en el emulador, entra con una cuenta y comprueba que la app no se cierra.

Uso: python3 scripts/smoke-apk.py archivo.apk pe.rabit.cliente
Funciona con el APK de demostración, que acepta cualquier correo y contraseña.
"""
import pathlib
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

apk, package = sys.argv[1:]
out = pathlib.Path("smoke")
out.mkdir(exist_ok=True)


def adb(*args, check=True):
    return subprocess.run(["adb", *args], check=check, capture_output=True).stdout


def nodes():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml", check=False)
    try:
        return list(ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml", check=False)).iter("node"))
    except ET.ParseError:
        return []


def find(text):
    """Espera un elemento por su texto o etiqueta y devuelve su centro."""
    for _ in range(40):
        for node in nodes():
            if text in (node.get("text"), node.get("content-desc")):
                x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
                return (x1 + x2) // 2, (y1 + y2) // 2
        time.sleep(1.5)
    raise SystemExit(f"No apareció: {text}")


def tap(text):
    x, y = find(text)
    adb("shell", "input", "tap", str(x), str(y))
    time.sleep(1)


def field(index):
    """Toca el campo de texto número `index` de la pantalla."""
    inputs = [n for n in nodes() if n.get("class") == "android.widget.EditText"]
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", inputs[index].get("bounds")))
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(1)


def shot(name):
    (out / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p"))


try:
    adb("install", "-r", apk)
    adb("logcat", "-c")
    adb("shell", "monkey", "-p", package, "-c", "android.intent.category.LAUNCHER", "1")
    find("Perfil" if package.endswith("cliente") else "Ingresar")
    time.sleep(2)
    shot("1-inicio")
    if package.endswith("cliente"):
        tap("Perfil")
        find("Ingresar")
    field(0)
    adb("shell", "input", "text", "demo@rabit.test")
    field(1)
    adb("shell", "input", "text", "Demo12345")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    time.sleep(1)
    tap("Ingresar")
    if package.endswith("repartidor"):
        tap("Perfil")
    find("demo@rabit.test")
    time.sleep(1)
    shot("2-perfil")
finally:
    shot("final")
    log = adb("logcat", "-d", check=False).decode(errors="replace")
    (out / "logcat.txt").write_text(log)
if "FATAL EXCEPTION" in log or not adb("shell", "pidof", package, check=False).strip():
    raise SystemExit("La app se cerró durante la prueba")
print("APK verificado")
