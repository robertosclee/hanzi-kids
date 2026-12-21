"""Overzicht van plaatjes: wat is klaar, wat nog niet, en de volgende batch als ChatGPT-prompt.

Gebruik: python tools/picture_status.py [BATCHGROOTTE]  -> schrijft tools/picture-status.md
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
rows = json.loads((ROOT / "tools/image-prompts.json").read_text(encoding="utf-8"))
style = (ROOT / "tools/style.txt").read_text(encoding="utf-8").strip()
done = {p.stem for p in (ROOT / "images").glob("*.webp")}
size = int(sys.argv[1]) if len(sys.argv) > 1 else 10
todo = [r for r in rows if r["c"] not in done]
batch = todo[:size]
hint = lambda r: r["prompt"].split("Hint: ")[-1]

md = [f"# Pictures: {len(rows) - len(todo)} of {len(rows)} done\n"]
if batch:
    cards = "\n".join(f"{i + 1}. \"{r['nl']}\" ({hint(r)})" for i, r in enumerate(batch))
    md += ["## Next batch: paste this into ChatGPT\n", "```",
           "(Keep the character prompt and reference image in your ChatGPT chat.)\n\n"
           f"Make one sheet with {len(batch)} separate cards in 2 rows of {(len(batch) + 1) // 2}. "
           "Each card has a big picture and the Dutch word as a small title at the top. Keep the same style and the same boy on every card. The only text allowed is the small Dutch title on each card.\n",
           cards, "```\n",
           "If a card shows the wrong number or thing, Claude leaves it out and puts it in the next batch.\n\nCharacters in this batch: " + " ".join(f"{r['c']} ({r['nl']})" for r in batch) + "\n"]
md.append("## Status\n\n| | Char | Dutch |\n|---|---|---|")
md += [f"| {'✅' if r['c'] in done else '⬜'} | {r['c']} | {r['nl']} |" for r in rows]
(ROOT / "tools/picture-status.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(f"{len(rows) - len(todo)}/{len(rows)} done; next batch: {' '.join(r['c'] for r in batch)}")
