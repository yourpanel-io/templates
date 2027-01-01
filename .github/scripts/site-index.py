#!/usr/bin/env python3
"""Writes catalogue.json and the logos next to catalogue.tar.gz.

The website reads catalogue.json to list the templates, with the same name,
description, tags, links and logo as here, so a merged template appears on
yourpanel.io without anyone editing the website.

    python3 .github/scripts/site-index.py site
"""
import json, pathlib, re, shutil, sys

import yaml

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIELDS = ("slug", "name", "description", "about", "version", "tags", "license", "links", "needs", "notes")


def main(out):
    out = pathlib.Path(out)
    (out / "logos").mkdir(parents=True, exist_ok=True)
    items = []
    for meta in sorted(ROOT.glob("*/meta.yaml")):
        folder = meta.parent
        m = yaml.safe_load(meta.read_text()) or {}
        t = {k: m[k] for k in FIELDS if k in m}
        t["slug"] = t.get("slug") or folder.name
        logo = next((p for p in (folder / "logo.svg", folder / "logo.png") if p.exists()), None)
        if logo:
            name = f"{t['slug']}{logo.suffix}"
            shutil.copy(logo, out / "logos" / name)
            t["logo"] = f"logos/{name}"
        js = (folder / "template.js").read_text() if (folder / "template.js").exists() else ""
        t["helm"] = bool(re.search(r"""type\s*:\s*["']chart["']""", js))
        t["source"] = f"https://github.com/yourpanel-io/templates/tree/main/{folder.name}"
        items.append(t)
    doc = {"count": len(items), "templates": items}
    (out / "catalogue.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
    print(f"catalogue.json: {len(items)} templates, {sum(1 for t in items if 'logo' in t)} logos")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "site")
