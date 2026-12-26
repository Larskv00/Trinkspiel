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


def film(name, label):
    """Films what happens after a tap, with everything moving."""
    found = [b for l, _, b in nodes() if l.startswith(label)]
    if not found: say("  nothing to film:", label); return False
    x1, y1, x2, y2 = found[-1]
    motion(True); time.sleep(0.8)
    camera = subprocess.Popen(["adb", "shell", "screenrecord", "--time-limit", "5", "--bit-rate", "8000000", "/sdcard/film.mp4"])
    time.sleep(1.3); sh("input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); camera.wait(20); time.sleep(0.5)
    adb("pull", "/sdcard/film.mp4", str(OUT / f"{name}.mp4")); say("  film:", name); motion(False); time.sleep(1.5)
    return True

CARDS = ["themenspiel-34", "einzel-38", "vote-17", "vote-1", "vote-0", "vote-7"]
FRIENDS = ["Max", "Anna", "Ben", "Lisa", "Tim", "Tom", "Kathi", "Jan", "Sophie", "Lukas", "Marie", "Felix"]

def play(prefix, people, amount, films=False):
    launch(); tap("Spielmodus", 2); tap("Spiel starten", 2); names(*FRIENDS[:people])
    if films: film(f"{prefix}-0-auf-{CARDS[0]}", "Weiter")
    else: tap("Weiter", 3)
    for i, card in enumerate(CARDS[:amount]):
        shot(f"{prefix}-{card}")
        if i + 1 == amount: break
        if card.startswith("einzel"):
            if not (films and film(f"{prefix}-{i + 1}-auf-{CARDS[i + 1]}", "Skip (")): tap("Skip (", 3)
            continue
        tap("Skip (", 1.4)
        if not (films and film(f"{prefix}-{i + 1}-auf-{CARDS[i + 1]}", "Niemand trinkt")): tap("Niemand trinkt", 3)

def half(on):
    """The same phone with a quarter of the pixels, so the slow graphics of the emulator get more pictures into a film."""
    global scale
    sh("wm", "size", "540x1170" if on else "1080x2340"); sh("wm", "density", "240" if on else "480"); scale = 1.5 if on else 3; time.sleep(3)

motion(False)
launch(12); shot("start")
play("12", 12, 3)
half(True)
play("film", 8, 6, films=True)
film("film-zurueck", "‹ Vorherige Karte"); shot("film-zurueck")
launch(); tap("Spielmodus", 2); tap("Vorheriger Modus", 1.5); tap("Spiel starten", 2); names("Max", "Anna", "Ben"); tap("Weiter", 3); tap("Los geht", 2)
film("film-wuerfeln", "Würfeln"); time.sleep(4); shot("feld")
for label in ("Ich setze aus", "Gemacht", "Weiter"):
    if film("film-feld-weg", label): break
shot("brett-danach")
half(False)
say("crashes:", adb("logcat", "-d", "-b", "crash")[-3000:] or "none")
say("js errors:", "\n".join(adb("logcat", "-d", "-s", "ReactNativeJS:W", "AndroidRuntime:E").splitlines()[-20:]))
