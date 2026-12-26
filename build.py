"""Makes the converter as one HTML file that works offline: dist/Assetto-to-GT4-converter.html
Run: python build.py   (Python 3, nothing to install)"""
import re
from pathlib import Path

root = Path(__file__).resolve().parent
vendor = {"three": root / "vendor/three.min.js", "fflate": root / "vendor/fflate.js"}


def inline(match):
    src = match.group(1)
    file = next((path for name, path in vendor.items() if src.startswith("http") and name in src), root / "src" / src)
    return "<script>" + file.read_text(encoding="utf-8").replace("</script", "<\\/script") + "</script>"


page = (root / "src/index.html").read_text(encoding="utf-8")
page = re.sub(r'<script[^>]*src="([^"]+)"[^>]*></script>', inline, page)
assert 'src="http' not in page
note = "<!-- Includes three.js, fflate, meshoptimizer, parts of GT4 Revisited (all MIT) and the fonts Michroma and Saira (SIL OFL). See the project's licenses folder. -->"
page = re.sub(r"(<!doctype html>)", lambda m: m.group(1) + "\n" + note, page, count=1, flags=re.I)
out = root / "dist/Assetto-to-GT4-converter.html"
out.parent.mkdir(exist_ok=True)
out.write_text(page, encoding="utf-8", newline="\n")
app = root / "desktop/app/index.html"  # the same page for the Windows app
app.parent.mkdir(exist_ok=True)
app.write_text(page, encoding="utf-8", newline="\n")
print(f"{out}  {out.stat().st_size / 1e6:.1f} MB")
