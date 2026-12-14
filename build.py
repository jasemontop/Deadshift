"""Rebuild Deadshift as a standalone page with no third-party Python modules."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
ORDER = (
    "art", "city", "ui", "roster", "vault", "style", "collection", "unlocks", "world", "biomes", "foes", "horde", "night", "spirits",
    "waves", "rush", "arcade", "fire", "shop", "catalog", "workshop", "play", "audio", "music", "effects", "pickups", "menu", "hud",
    "modes", "tutorial", "input", "motion", "party", "admin", "plaza", "town", "events", "daily", "league", "main",
)


def build():
    page = (SRC / "base.html").read_text(encoding="utf-8")
    scripts = "\n".join((SRC / (name + ".js")).read_text(encoding="utf-8") for name in ORDER)
    daily = json.loads((ROOT / 'daily.json').read_text(encoding='utf-8'))
    scripts = scripts.replace("'DAILY_AMOUNTS'", json.dumps(daily))
    voice_bank = [base64.b64encode((SRC / "voices" / f"{i:02}.mp3").read_bytes()).decode("ascii") for i in range(24)]
    scripts = scripts.replace("'VOICE_BANK'", json.dumps(voice_bank))
    if "VOICE_BANK" in scripts:
        raise ValueError("Missing voice bank marker")
    font = base64.b64encode((SRC / "jersey.ttf").read_bytes()).decode("ascii")
    page = page.replace("ICONDATA",base64.b64encode((ROOT / "favicon.png").read_bytes()).decode("ascii"))
    page = page.replace("FONTDATA", font)
    page = page.replace("FONTLICENSE", (SRC / "OFL.txt").read_text(encoding="utf-8"))
    page = page.replace("/*MORESTYLE*/", (SRC / "game.css").read_text(encoding="utf-8"))
    page = page.replace("/*SCRIPTS*/", scripts)
    (ROOT / "index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
