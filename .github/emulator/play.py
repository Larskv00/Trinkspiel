"""Plays through the app on the emulator and keeps a picture of every screen."""
import re, subprocess, sys, time, xml.etree.ElementTree as ET
from pathlib import Path

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
APP = "com.chilligtrinken.app"
log = open(OUT / "log.txt", "w")

def say(*a):
    line = " ".join(map(str, a)); print(line, flush=True); log.write(line + "\n"); log.flush()

def adb(*args, binary=False, timeout=60):
    r = subprocess.run(["adb", *args], capture_output=True, timeout=timeout)
    return r.stdout if binary else r.stdout.decode(errors="replace")

def tree():
    for _ in range(3):
        text = adb("exec-out", "uiautomator", "dump", "/dev/tty", timeout=90)
        start = text.find("<?xml"); end = text.rfind("</hierarchy>")
        if start >= 0 and end > 0:
            return ET.fromstring(text[start:end + 12])
        say("  no dump:", text.strip()[:120]); time.sleep(1)
    return None

def nodes(root):
    for n in root.iter("node"):
        x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", n.get("bounds")))
        yield (n.get("content-desc") or n.get("text") or "").replace("\n", " "), n.get("class").split(".")[-1], (x1, y1, x2, y2)

count = 0
def shot(name, dump=True):
    global count
    count += 1
    (OUT / f"{count:02d}-{name}.png").write_bytes(adb("exec-out", "screencap", "-p", binary=True))
    say(f"== {count:02d}-{name}")
    if dump:
        root = tree()
        if root is not None:
            for label, kind, (x1, y1, x2, y2) in nodes(root):
                if label: say(f"   {label[:60]!r} {kind} x{x1 / 3:.0f} y{y1 / 3:.0f} w{(x2 - x1) / 3:.0f} h{(y2 - y1) / 3:.0f}")

def tap(label, wait=1.2, exact=False, must=True):
    root = tree()
    found = [b for l, _, b in nodes(root) if (l == label if exact else l.startswith(label))] if root is not None else []
    if not found:
        say("  not found:", label)
        if must: shot("missing-" + re.sub(r"\W+", "", label))
        return False
    x1, y1, x2, y2 = found[-1]
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(wait)
    return True

adb("shell", "am", "start", "-n", f"{APP}/.MainActivity"); time.sleep(12)
shot("start")
tap("Spielmodus", 2); shot("modi")
tap("Spiel starten", 2); shot("spieler-leer")
root = tree()
for name in ["Max", "Anna", "Ben", "Lisa", "Tim", "Tom", "Kathi"]:
    root = tree()
    field = [b for l, k, b in nodes(root) if k == "EditText"]
    if field:
        x1, y1, x2, y2 = field[0]
        adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(0.5)
        adb("shell", "input", "text", name); time.sleep(0.4)
        if name == "Anna": shot("tastatur")
        adb("shell", "input", "keyevent", "66"); time.sleep(0.6)
    else:
        say("  no field")
shot("spieler-voll")
adb("shell", "input", "keyevent", "111"); time.sleep(0.8)
tap("Weiter", 4); shot("karte-1")
for i in range(2, 8):
    if tap("Skip (", 1.2, must=False):
        if i == 2: shot("wer-trinkt")
        tap("Niemand trinkt", 2.2, must=False)
    shot(f"karte-{i}")
tap("Skip (", 1.2, must=False)
tap("Alle", 1.0, exact=True, must=False); shot("welle", dump=False); time.sleep(3)
tap("Bierdeckel", 2); shot("bierdeckel")
tap("Spiel beenden", 2.5); shot("nach-dem-spiel")
adb("shell", "am", "force-stop", APP); adb("shell", "am", "start", "-n", f"{APP}/.MainActivity"); time.sleep(6)
tap("Spielmodus", 2); tap("Vorheriger Modus", 1.5); shot("modus-drinkopoly")
tap("Spiel starten", 2); shot("spieler-drinkopoly")
root = tree()
if not any(l.startswith("Max") for l, _, _ in nodes(root)):
    for name in ["Max", "Anna", "Ben"]:
        field = [b for l, k, b in nodes(tree()) if k == "EditText"]
        if field:
            x1, y1, x2, y2 = field[0]
            adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(0.5)
            adb("shell", "input", "text", name); time.sleep(0.4); adb("shell", "input", "keyevent", "66"); time.sleep(0.6)
    adb("shell", "input", "keyevent", "111"); time.sleep(0.8)
tap("Weiter", 4); shot("intro")
tap("Los geht", 2.5); shot("brett")
tap("Würfeln", 9); shot("feld-karte")
tap("Auswertung", 2, must=False); shot("auswertung")
say("crashes:", adb("logcat", "-d", "-b", "crash")[-3000:] or "none")
say("js errors:", "\n".join([l for l in adb("logcat", "-d", "-s", "ReactNativeJS:E", "AndroidRuntime:E").splitlines()][-20:]))
