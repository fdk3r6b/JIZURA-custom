"""Prepare the built custom editions for GitHub Pages."""
from pathlib import Path
import os
import shutil

root = Path(__file__).resolve().parents[1]
site = root / "_site"
base = os.environ.get("PAGES_BASE_URL", "https://fdk3r6b.github.io/JIZURA-custom/").rstrip("/") + "/"
site.mkdir(exist_ok=True)
for folder in ("", "en", "zh-hant", "zh-hans", "ko", "id", "vi"):
    source = root / folder / "index.html"
    target = site / folder / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(source.read_text(encoding="utf-8").replace(
        "https://852wa.github.io/JIZURA/", base), encoding="utf-8")
for name in ("sitemap.xml", "JIZURA_AE.jsx", "JIZURA_AE_en.jsx", "JIZURA_CEP.zip", "JIZURA_CEP_en.zip"):
    source = root / name
    if name == "sitemap.xml":
        (site / name).write_text(source.read_text(encoding="utf-8").replace(
            "https://852wa.github.io/JIZURA/", base), encoding="utf-8")
    else:
        shutil.copy2(source, site / name)
(site / ".nojekyll").touch()
