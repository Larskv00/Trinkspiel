#!/bin/bash
# Artifacts can't be fetched from where the pictures are looked at, a branch can.
set -e
[ -d shots ] || exit 0
cp /tmp/emulator.log shots/ 2>/dev/null || true
python3 -m pip install -q --break-system-packages pillow 2>/dev/null || true
python3 - <<'P'
from pathlib import Path
from PIL import Image
for f in Path('shots').glob('*.png'):
    try:
        im = Image.open(f).convert('RGB'); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f.with_suffix('.jpg'), quality=82)
    except Exception as e: print(f, e)
    f.unlink()
P
git config user.name Claude; git config user.email noreply@anthropic.com
mv shots /tmp/shots; git checkout -q --orphan "$1"; git rm -rfq --cached .; find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
mv /tmp/shots shots; git add shots; git commit -qm "Bilder vom Emulator"; git push -qf origin "$1"
