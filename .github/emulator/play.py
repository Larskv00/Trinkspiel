"""Plays through the app on the emulator and keeps a picture of every screen."""
import re, subprocess, sys, time, xml.etree.ElementTree as ET
from pathlib import Path

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
APP = "com.chilligtrinken.app"
log = open(OUT / "log.txt", "w")
began = time.time()

def say(*a):
    line = " ".join(map(str, a)); print(line, flush=True); log.write(line + "\n"); log.flush()

def adb(*args, binary=False, timeout=60):
    try:
        r = subprocess.run(["adb", *args], capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        say("  timeout:", *args); return b"" if binary else ""
    return r.stdout if binary else r.stdout.decode(errors="replace")

def sh(*args): return adb("shell", *args)

def motion(on):
    """Without the endless animations the phone can tell what is on the screen."""
    sh("settings", "put", "global", "transition_animation_scale", "1" if on else "0"); time.sleep(0.4)

def nodes():
    for _ in range(3):
        text = adb("exec-out", "uiautomator", "dump", "/dev/tty", timeout=40)
        start = text.find("<?xml"); end = text.rfind("</hierarchy>")
        if start >= 0 and end > 0:
            found = []
            for n in ET.fromstring(text[start:end + 12]).iter("node"):
                box = tuple(map(int, re.findall(r"-?\d+", n.get("bounds"))))
                found.append(((n.get("content-desc") or n.get("text") or "").replace("\n", " "), n.get("class").split(".")[-1], box))
            return found
        say("  no dump:", text.strip()[:120]); time.sleep(0.5)
    return []

count = 0
scale = 3
def shot(name, dump=True):
    global count
    count += 1
    (OUT / f"{count:02d}-{name}.png").write_bytes(adb("exec-out", "screencap", "-p", binary=True))
    say(f"== {count:02d}-{name} ({time.time() - began:.0f}s)")
    if dump:
        for label, kind, (x1, y1, x2, y2) in nodes():
            if label: say(f"   {label[:60]!r} {kind} x{x1 / scale:.0f} y{y1 / scale:.0f} w{(x2 - x1) / scale:.0f} h{(y2 - y1) / scale:.0f}")

def tap(label, wait=1.2, exact=False, must=True):
    found = [b for l, _, b in nodes() if (l == label if exact else l.startswith(label))]
    if not found:
        say("  not found:", label)
        if must: shot("fehlt-" + re.sub(r"\W+", "", label))
        return False
    x1, y1, x2, y2 = found[-1]
    sh("input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(wait)
    return True

def names(*people, keyboard=None):
    for i, name in enumerate(people):
        field = [b for _, k, b in nodes() if k == "EditText"]
        if not field: say("  no field"); return
        x1, y1, x2, y2 = field[0]
        if i == 0: sh("input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(1.5)
        sh("input", "text", name); time.sleep(0.4)
        if keyboard and i == 1: shot(keyboard)
        sh("input", "keyevent", "66"); time.sleep(0.5)
    sh("input", "keyevent", "111"); time.sleep(0.8)

def launch(wait=7):
    sh("am", "force-stop", APP); sh("am", "start", "-n", f"{APP}/.MainActivity"); time.sleep(wait)

def moving(name):
    """The picture as people see it, with everything moving."""
    motion(True); time.sleep(1.2); shot(name, dump=False); motion(False)

def random_numbers():
    """The translation of ARM code on the emulator spoils random numbers, this tells whether they are fine."""
    return [l for l, _, _ in nodes() if re.search(r"\d{6,}", l)]

def cards(prefix, amount):
    for i in range(1, amount + 1):
        shot(f"{prefix}karte-{i}"); say("   huge numbers:", random_numbers() or "none")
        if i == 1 and not prefix: moving("karte-1-bewegt")
        if tap("Skip (", 1.0, must=False) and tap("Niemand trinkt", 0.6, must=False): pass
        time.sleep(2.2)

motion(False)
launch(12); shot("start"); moving("start-bewegt")
tap("Spielmodus", 2); shot("modi"); moving("modi-bewegt")
tap("Spiel starten", 2); shot("spieler-leer")
names("Max", "Anna", "Ben", "Lisa", "Tim", "Tom", "Kathi", "Jan", keyboard="tastatur"); shot("spieler-voll")
tap("Weiter", 3); cards("", 9)
tap("Bierdeckel", 1.8); shot("bierdeckel"); tap("Max:", 1.5); shot("deckel-aendern"); tap("Fertig", 1.2); tap("Spiel beenden", 2); shot("nach-dem-spiel")

launch(); tap("Spielmodus", 2); tap("Vorheriger Modus", 1.5); shot("modus-drinkopoly"); tap("Spiel starten", 2)
names("Max", "Anna", "Ben"); tap("Weiter", 3); shot("brett-intro"); tap("Los geht", 2); shot("brett"); moving("brett-bewegt")
tap("Einstellungen", 1.8); shot("einstellungen"); tap("Weiter spielen", 1.5)
tap("Auswertung", 1.8, must=False); shot("auswertung"); tap("Weiter spielen", 1.5)
for i in range(1, 4):
    tap("Würfeln", 9); shot(f"feld-{i}")
    if not tap("Ich setze aus", 3, must=False): break

sh("settings", "put", "system", "font_scale", "1.3"); time.sleep(2)
launch(); shot("gross-start"); tap("Spielmodus", 2); shot("gross-modi"); tap("Spiel starten", 2); names("Max", "Anna", "Ben", "Lisa"); shot("gross-spieler"); tap("Weiter", 3); cards("gross-", 3)
sh("settings", "put", "system", "font_scale", "1.0")

scale = 540 / 160
sh("wm", "density", "540"); time.sleep(3)
launch(); shot("schmal-start"); tap("Spielmodus", 2); shot("schmal-modi"); tap("Spiel starten", 2); names("Max", "Anna", "Ben", "Lisa"); shot("schmal-spieler"); tap("Weiter", 3); cards("schmal-", 3)
sh("wm", "density", "480")
say("crashes:", adb("logcat", "-d", "-b", "crash")[-3000:] or "none")
say("js errors:", "\n".join(adb("logcat", "-d", "-s", "ReactNativeJS:W", "AndroidRuntime:E").splitlines()[-20:]))
