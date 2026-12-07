# Janitor Home — Lumiverse Spindle extension

Replaces the Lumiverse home screen with a JanitorAI-style layout.

## Home

- **Header**: ⇄ (top left) swaps back to the classic Lumiverse home for the rest of the session. 🔍 (top right) opens **Discover**.
- **Continue**: your recent chats as a left-to-right scrollable row. Tap a card to jump back into the chat, or tap the **bot's name** to open its character card.
- **My Bots**: every installed character in a 2-column card grid, with a **Search installed bots** box, sorts (Recent, Favorites, Most chatted, Newest, A–Z, Shuffle), your tags as chips, and page numbers. With **Shuffle** on, tap **🔀 Reshuffle** (or Shuffle again) for a fresh order.

Tapping a bot opens its detail sheet: big portrait, creator, tags, creator notes, **Continue latest chat**, **Start a new chat**, **Character page**.

The home screen sits on its own solid background in your theme's colour, so Lumiverse's own home never shows through, even with a see-through theme.

## Discover

A separate page (Android back and the browser back button return you home). Pick a source at the top: **Datacat**, **JannyAI** or **Chub**. Then choose a tab:

- **For you**: a **Bots you may enjoy** row, then Fresh / Popular / Top rated feeds (scroll to load more).
- **Browse**: search plus **Filters**. As you type, matching tags appear under the search bar; tap one to filter by it. Filters cover sort, minimum score (Datacat), content and length (JannyAI/Chub), and tags you can include (tap once) or exclude (tap twice). Besides each site's own tags, Filters lists the custom **#tags** spotted in your results, with what's on screen ranked first. Active filters show as chips; tap a chip to remove it.
- **Hunt**: one bot at a time. Swipe right (or 🔖) to save it, left (or ✕) to pass, and tap the picture (or 👁) for the full card. ↩ undoes. On a keyboard, use ← and →. The Hunt follows your Browse filters and search.
- **Saved**: everything you saved from every site, each card marked with where it came from (filter by site with the chips). It has its own **Bots you may enjoy** row on top.

In any bot's sheet: **Import to Lumiverse**, then **Start a new chat**; 🔖 Save; **Open on site**; **More from @creator**.

### How it learns your taste

Swipes, saves, peeks and imports feed a small taste profile of tags and creators. It is stored only in your browser:

- Saving or importing a bot boosts its tags and creator.
- Passing lowers them a little.
- Very common tags (female, OC, English…) count for less.
- Old signals slowly fade.
- Your installed bots give it a head start.
- **The bots you chat with most count most.** Their tags weigh extra, and the words their descriptions share (say "lighthouse", "vampire", "teacher") are matched against other bots' descriptions. One pick per refresh also searches for one of those words.

The profile ranks the **Bots you may enjoy** rows and picks what the Hunt shows next. Every fifth Hunt card is a wildcard, so it keeps exploring. The row shows what it's "Tuned to" and whose chats it's learning from, and says why each pick is there ("Because you like …", "Like <your bot>", "More from @…"). Reset it any time from the row or the drawer tab.

## Datacat setup

Datacat gives every app its own approved **Client ID**:

1. Apply at **https://datacat.run/creatortools/api-access** with the scopes `characters:read` and `characters:import`.
2. When it's approved, paste the ID into the Datacat card that Discover shows, or into the **Janitor Home** drawer tab.

The first time you import, Datacat may ask for a quick **security check** in a new tab. Finish it there and the import continues on its own. The short-lived pass it returns is kept on your Lumiverse server (in the extension's encrypted store), never in the browser.

JannyAI and Chub need no setup.

## Install

**Option A — local import (no GitHub needed)**
1. Copy this folder so the manifest ends up at
   `<Lumiverse>/data/extensions/janny_home/repo/spindle.json`
2. In Lumiverse: **Extensions → Import Local**, pick **Janitor Home**, enable it.

**Option B — GitHub**
Push this folder to a repo and update `github`/`homepage` in `spindle.json`. Then go to **Extensions → Add Extension → Install from Source** and paste the repo URL.

### Permission
- **CORS proxy**: **required for Datacat.** Its API calls go through your Lumiverse server, which only allows Datacat's read and import endpoints. For JannyAI and Chub it's a fallback, used only if your browser can't reach them directly.

## Drawer tab

On/off switch, Datacat Client ID, JannyAI search key, plus **Reset taste profile**, **Clear saved bots** and **Forget imported markers**.

## Notes
- Datacat imports post the card to Lumiverse, then upload its portrait. They record the Datacat ID under `extensions.datacat` in the card.
- JannyAI and Chub imports use Lumiverse's own *Import from URL*.
- Chub cards first show the small thumbnail, then swap in the full-size art as they scroll into view.
- Creator notes show the way the creator styled them: colours, fonts, borders, backgrounds and layouts. Markdown mixed into HTML still renders.
  - Styled notes are drawn in a sealed frame with no scripts. Their CSS can't touch Lumiverse, and links open in a new tab.
  - If a page looks wrong, tap **Aa Plain** in the notes header for a clean text view. **✨ Styled** switches back, and your choice is remembered.
- JannyAI downloads are sometimes blocked by Cloudflare. If an import fails, use **Open on site** → Download, and import the PNG normally.
- JannyAI's public search key can rotate. When it does, JannyAI refuses searches (403) and Discover shows a **JannyAI search is locked** card. Paste the current key there (or in the drawer tab). Datacat and Chub keep working meanwhile.
- Settings from v1 carry over. Your JannyAI sort, Limited-only and token filters move into the JannyAI filters.
