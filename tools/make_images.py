"""Plaatjes maken en klaarzetten voor de app.

Gebruik:
  python tools/make_images.py generate [--limit 10]   # nieuwe plaatjes via de OpenAI API (OPENAI_API_KEY)
  python tools/make_images.py import MAP_MET_PNGS     # eigen plaatjes (bijv. uit ChatGPT) verkleinen

Plaatjes komen als 320x320 WebP in images/, en js/images.js wordt bijgewerkt.
"""
import base64, io, json, os, sys, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "images"
PROMPTS = json.loads((ROOT / "tools/image-prompts.json").read_text(encoding="utf-8"))
STYLE = (ROOT / "tools/style.txt").read_text(encoding="utf-8").strip()
MODEL = os.environ.get("IMAGE_MODEL", "gpt-image-2")
QUALITY = os.environ.get("IMAGE_QUALITY", "medium")


def save(char, data):
    img = Image.open(io.BytesIO(data)).convert("RGB")
    img.thumbnail((320, 320))
    IMAGES.mkdir(exist_ok=True)
    img.save(IMAGES / f"{char}.webp", "WEBP", quality=80)


def update_manifest():
    names = sorted(p.stem for p in IMAGES.glob("*.webp"))
    (ROOT / "js/images.js").write_text(
        "// Karakters/woorden waarvoor een plaatje in images/ staat (bijgewerkt door tools/make_images.py)\n"
        f"const IMAGES = new Set({json.dumps(names, ensure_ascii=False)});\n", encoding="utf-8")
    print(f"{len(names)} plaatjes in images/")


def generate(limit):
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        sys.exit("OPENAI_API_KEY ontbreekt")
    todo = [r for r in PROMPTS if not (IMAGES / f"{r['c']}.webp").exists()][:limit]
    for r in todo:
        body = json.dumps({"model": MODEL, "prompt": f"{STYLE}\n\n{r['prompt']}", "size": "1024x1024",
                           "quality": QUALITY, "n": 1}).encode()
        req = urllib.request.Request("https://api.openai.com/v1/images/generations", data=body,
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=300) as resp:
            out = json.load(resp)
        save(r["c"], base64.b64decode(out["data"][0]["b64_json"]))
        print("klaar:", r["c"], r["nl"])


def import_dir(folder):
    for p in Path(folder).iterdir():
        if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            save(p.stem, p.read_bytes())
            print("klaar:", p.stem)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "generate":
        generate(int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[2] == "--limit" else len(PROMPTS))
    elif cmd == "import":
        import_dir(sys.argv[2])
    elif cmd != "manifest":
        sys.exit(__doc__)
    update_manifest()
