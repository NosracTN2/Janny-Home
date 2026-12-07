# Janitor Home — Lumiverse Spindle extension

Replaces the Lumiverse home screen with a JanitorAI-style layout:

- **Continue** — your recent chats as a left-to-right scrollable row. Tap one to jump back in.
- **My Bots** — every installed character in a 2-column card grid (Janitor-style cards), with search, sorts (Recent, Favorites, Most chatted, Newest, A–Z, Shuffle), your tags as tappable chips, and page numbers.
- **Discover** — search **JannyAI** (JanitorAI's public bot index) or **Chub**, with tag chips, sort, an All / Limited-only toggle and a minimum-token filter. Tap a bot → **Import to Lumiverse** → **Start a new chat**.

Tapping any bot opens a detail sheet: big portrait, creator, tags, creator notes (rendered, sanitized), **Continue latest chat**, **Start a new chat**, **Character page**.

The ⇄ button in the header shows the classic Lumiverse home for the rest of the session. The **Janitor Home** drawer tab has the on/off switch and settings.

## Install

**Option A — local import (no GitHub needed)**
1. Stop nothing; just copy this folder so the manifest ends up at
   `<Lumiverse>/data/extensions/janny_home/repo/spindle.json`
2. In Lumiverse: **Extensions → Import Local**, pick **Janitor Home**, enable it.

**Option B — GitHub**
Push this folder to a repo, update `github`/`homepage` in `spindle.json`, then **Extensions → Add Extension → Install from Source** and paste the repo URL.

### Permission
- **CORS proxy** (optional): only used if your browser can't reach Chub/JannyAI directly; searches then go through your Lumiverse server. Everything else works without it.

## Notes
- Imports use Lumiverse's own *Import from URL* (it already understands Chub and JannyAI links).
- JannyAI downloads occasionally get blocked by Cloudflare. If an import fails, use **Open on JannyAI** → Download, and import the PNG normally.
- JannyAI's public search key can rotate. If Discover says so, paste a new key in the drawer tab.
