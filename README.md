# Janitor Home — Lumiverse Spindle extension

Replaces the Lumiverse home screen with a JanitorAI-style layout.

## Home

- **Header**: ⇄ (top left) swaps back to the classic Lumiverse home for the rest of the session. 🔍 (top right) opens **Discover**.
- **Continue**: your recent chats as a left-to-right scrollable row. Tap a card to jump back into the chat, or tap the **bot's name** to open its character card.
- **My Bots**: every installed character in a 2-column card grid, with a **Search installed bots** box, sorts (Recent, Favorites, Most chatted, Newest, A–Z, Shuffle), your tags as chips, and page numbers. With **Shuffle** on, tap **🔀 Reshuffle** (or Shuffle again) for a fresh order.
- **♡ Favorites**: tap the heart on any card to add the bot to your Lumiverse favorites (tap again to remove it). It's the same list Lumiverse's own character browser uses, and that browser picks the change up straight away.

Tapping a bot opens its detail sheet: big portrait, creator, tags, creator notes, **Continue latest chat**, **Start a new chat**, **Character page**.

The home screen sits on its own solid background in your theme's colour, so Lumiverse's own home never shows through, even with a see-through theme.

### Look

Janitor Home borrows JanitorAI's look: card titles, headings and counts in JanitorAI's **Jura** lettering, glowing card borders, art running edge to edge, the chats/tokens ribbon folding round the card's edge, and raised pill buttons. It keeps your Lumiverse theme's colours.

A bot's sheet is laid out like a JanitorAI character page: the title, the portrait (no border) with its chats and tokens on a ribbon, the creator in a gold-framed box with a ♥, the creator's notes, then the details in boxes (published, added, updated…), the tags and the buttons. The main button (Import, or Continue/Start a chat) stays pinned at the bottom, so long notes don't push it out of reach. On a Discover sheet the ♥ saves the bot to your shelf; on one of your own bots it's Lumiverse's favourite, the same as on Home. Bots imported from Datacat, whose cards give the creator as a JanitorAI profile link, show the creator's name when JanitorAI still has the bot.

In the drawer tab, under **Look**, you can switch **Colours** to JanitorAI's own purple and grey, or **Style** back to **Classic**, the plainer original. The Jura font comes from Google Fonts; with Classic, nothing is fetched.

### Tag themes

As on JanitorAI, certain tags re-theme a bot's card. The built-in themes follow a JanitorAI creator's list of those tags:

| Theme | Tags | Look |
|---|---|---|
| Christmas | #xmas, #christmas, #christmas2024, #merrychristmas | Red border and text fading to very dark red, with a string of Christmas lights above the tags |
| 2025 | #2025 | Green border and text fading to very dark green, with a pixel "2025" box in the corner |
| Halloween | #halloween, #kinktober, #halloween2024, #spooktober | Orange border and text fading to black, with a 🎃 in the corner |
| Valentine | #TheValentine | Red text, a dark maroon-to-pink border on maroon, and a red sparkle |
| Tropical | #passporttopages | A teal-to-sand beach, a teal → white → sandy border, and a faint palm tree and shell |
| Snow | #holidays2025 | Grey with an off-white, blue-tinged border, serif lettering and a ❄️; opening the bot's sheet sets snow falling |
| Spring Fever | #springfever | Soft brown tinted with the border's white → pink → green, white text, a pink sparkle and a 🌸 |

Themes show on Home's cards, Discover's cards and the Hunt, in the Janitor style. Open a themed bot and its whole sheet takes the theme, the way its JanitorAI page does: the background, the border, the title's lettering and colour, and the ribbon. If a bot has tags from more than one theme, the theme highest in the list wins.

The list is in the drawer tab under **Look → Tag themes**:

- **▲ / ▼** change a theme's place in the priority order. The checkbox turns a theme off.
- **Tap a theme** to edit it: its name, its tags, and every colour: the border's three (top left, middle, bottom right), the background's two, the title, the sparkle and tags, and the ribbon. It can also have a corner emoji, a title font (Jura, serif, typewriter or rounded), and something falling when its sheet opens (snow, petals, hearts, leaves or stars). A card shows the result as you go.
- **＋ New theme** makes a theme of your own. New themes go to the top of the list.
- **Restore JanitorAI's** (in a built-in theme's editor) puts that theme back as it came. **Reset built-in themes** does all of them and leaves your own.

Tags have colours too. A themed tag takes its theme's sparkle colour, and other custom # tags get one of JanitorAI's spread of colours, so the same tag always has the same colour. Site tags stay gold.

On tablets such as an iPad, where Lumiverse uses its desktop layout, Home sizes itself to what's actually on screen, so 🔍 and the last column of cards don't get cut off at the edge. It also steps ⇄ and the title out from under Lumiverse's floating buttons (like the quick toolbar) wherever you've parked them. It checks again when you rotate the device or change Lumiverse's UI scale.

## Discover

A separate page (Android back and the browser back button return you home). Pick one of the four sources at the top: **Datacat**, **JannyAI**, **Chub** or **JanitorAI**. Then choose one of the four tabs:

- **For you**: a **Bots you may enjoy** row, then Fresh / Popular / Top rated feeds (scroll to load more).
- **Browse**: laid out like JanitorAI's search page.
  - **Search box**: as you type, matching tags appear under it; tap one to filter by it. **Reset** clears the search, tags and filters.
  - **Tag row**: the tags you've chosen come first: the site's own tags, a divider, then custom # tags. The rest of the site's tags follow, then custom # tags spotted in your results. Tap a tag once to include it, again to exclude it (struck through), and again to let it go. The ⌄ button opens the full list.
  - **Count and sort**: how many bots match ("3,621 characters", or "40+" when Janitor Home is sifting results itself), and the sort as a dropdown.
  - **Filters** (the sliders button): minimum score (Datacat), content and length (JannyAI/Chub/JanitorAI), and the full tag picker with its own search. Its badge counts the filters that aren't on show. Active ones show as chips; tap a chip to remove it.
- **Hunt**: one bot at a time. Swipe right (or 🔖) to save it, left (or ✕) to pass, and tap the picture (or 👁) for the full card. ↩ undoes. On a keyboard, use ← and →. The Hunt follows your Browse filters and search.
- **Saved**: everything you saved from every site, each card marked with where it came from (filter by site with the chips). It has its own **Bots you may enjoy** row on top.

In any bot's sheet: **Import to Lumiverse**, then **Start a new chat**; 🔖 Save; **Open on site**; **More from @creator** (on a JannyAI bot, that opens the creator's JanitorAI page in Discover).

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

JannyAI, Chub and JanitorAI need no setup.

## JanitorAI

JanitorAI's own catalogue, searched straight from your browser, the way janitorai.com asks for it. Sorts: Popular, Trending (24h), Trending (week), Hidden gems, Newcomers, Latest, Random, Relevance (used automatically when you search). Filters: SFW only, length, JanitorAI's tags (include or exclude), and custom #tags. Included #tags are filtered by JanitorAI itself, and the tag row offers the #tags JanitorAI says are popular in your results. Card titles are the bot's title as JanitorAI shows it; an imported card is named the way the bot goes by in chat. For big lists JanitorAI stops counting at 10,000, so the count reads "10,000+".

- **Imports** build the card from JanitorAI's data: definition, scenario, first message, alternate greetings, example dialogue, creator notes, tags, and any public lorebook as the card's lorebook. The portrait is uploaded afterwards.
- **Hidden definitions**: if the creator hid the definition, there's no full card on JanitorAI. Import then looks for an archived copy on JannyAI. If you run **JAR** on your PC, it can read the definition instead (see below).
- **Login (optional)**: signed out, JanitorAI serves one page (34 bots) per search or sort. The list tells you when you've hit that wall. The Hunt digs through the other sorts instead, so it still finds plenty. To scroll further, sign in from the drawer tab with the PC helper, the sign-in bookmark, or your session cookie (all below). Either way you only sign in once: the login is kept in the extension's encrypted store on your Lumiverse server, which renews it by itself and shares it with every device. The page only ever holds a short-lived pass.
- **Where searches run:** JanitorAI's firewall now answers only a real browser on janitorai.com itself. Requests from servers, and from other sites' pages like Lumiverse, get "Access Restricted". So each read tries, in turn: your browser, your Lumiverse server, then the **PC helper** (below), which runs it in a JanitorAI window of its own. Whichever got through is tried first for the next 6 hours. In practice that means **the PC helper has to be running for JanitorAI to work.** If JanitorAI turns down one of its newer search options, Janitor Home falls back to a simpler search and remembers that for a day. If nothing gets through, Discover says who was turned away and why (JanitorAI's waiting room, Cloudflare's check, or JanitorAI's firewall, which also blocks VPNs and some networks) and what to do about it.

### PC helper

A small app for the PC that runs Lumiverse. Leave it running. It does two things:

- **Searching JanitorAI.** JanitorAI's firewall only answers a real browser on janitorai.com, so the helper keeps a JanitorAI window of its own open, minimised, and runs Janitor Home's searches inside it, the way JanitorAI's own page does. Only JanitorAI's catalogue can be read this way (searches, bots, public lorebooks, tags), nothing else.
- **Signing in.** A web page can't read another site's login, so something has to pick it up on janitorai.com itself. The helper opens JanitorAI in a separate window, you log in there (captcha and all), and it hands the login to Janitor Home. You can tap the button from any device, your phone included.

It's one file, `pc-helper/Janitor Home helper.cmd`. It needs Node.js 22 or newer, which JAR's `start.bat` already installs (otherwise get it from nodejs.org), and Chrome, Edge or Brave (or the Chromium JAR uses).

Once: on the PC, open Lumiverse in a browser and tap **Download the PC helper** in the Janitor Home drawer tab, under **JanitorAI**. Your browser may warn about the file type; choose **Keep**. Older copies of the helper can't search: download it again if yours came from 2.11 or earlier.

Whenever the PC starts: double-click **Janitor Home helper** and leave its window open. If Windows asks whether to run it, choose **Run** (or **More info → Run anyway**). To have it start with Windows, put a shortcut to it in your Startup folder (Win+R, `shell:startup`). The first JanitorAI search opens its JanitorAI window, which minimises itself once JanitorAI has loaded. If JanitorAI wants to check you're a person, the window pops up instead: pass the check there and search again.

To sign in:

1. Tap **Sign in on my PC** in the drawer tab, on any device. A JanitorAI window opens on the PC. While Janitor Home waits, the button reads **Stop**.
2. Log in to JanitorAI in that window. It closes by itself once you're in, and Janitor Home signs in.

Things to know:

- The sign-in window uses a fresh profile of its own, deleted once the helper has the login. The search window has its own profile too, kept between runs (in `%LOCALAPPDATA%\Janitor Home helper`) so JanitorAI's checks are remembered, and it's never signed in: Janitor Home's login goes along with each search and isn't kept. Your normal browser and its logins aren't touched, and nothing else shares Janitor Home's login, so nothing signs it out.
- The helper only listens at the PC's own address (`127.0.0.1:4646`) and only answers requests carrying Janitor Home's header, which web pages can't send to it. It talks to nothing but JanitorAI, never prints or saves the login, and forgets an uncollected login after 15 minutes.
- Janitor Home renews the login by itself, so you only need to sign in again if JanitorAI ends that login (for example, if you change your password).
- On a Mac or Linux PC, run it with `node "Janitor Home helper.cmd"`. `--browser "path"` picks the browser and `--port` the port (Janitor Home expects 4646).

### Sign-in bookmark

No download needed. A web page can't read another site's login, and Lumiverse can't look inside a window it opens, so the login has to be picked up on janitorai.com itself. The sign-in bookmark does that in any browser, phone or iPad included, with no developer tools.

You only need to do it on one device. The login is kept on your Lumiverse server, so every device you use Lumiverse on shares it.

Once:

1. In the Janitor Home drawer tab, under **JanitorAI**, tap **Copy sign-in bookmark**. If it won't copy, the bookmark appears in a box to copy by hand. On a computer, just drag the **Janitor Home sign-in** link from there onto your bookmarks bar instead.
2. In your browser (Chrome, Safari…), bookmark any page, then edit the bookmark: name it **Janitor Home sign-in** and replace its address with what you copied.

Each time:

1. Open janitorai.com in that browser and log in. If Lumiverse is open in that same browser, **Open JanitorAI** opens it for you.
2. Run the bookmark there. In Safari, open Bookmarks and tap it. In Chrome on Android, type **Janitor Home sign-in** in the address bar and tap the bookmark in the list (tapping it in the bookmarks menu doesn't run it). While it runs, a note at the top of the page says "Janitor Home: reading your JanitorAI login…". If that never appears, the browser didn't run it. If something goes wrong, it says what.
3. Hand the login over:
   - If **Open JanitorAI** opened that tab, it goes straight back to Janitor Home, and JanitorAI's tab closes.
   - Otherwise the bookmark shows **Copy sign-in code**. Copy it, go back to Janitor Home, paste it in the box under **JanitorAI** and tap **Save** within 15 minutes. That's the way to go when Lumiverse runs in an app: an app's pop-up windows have no bookmarks, so Janitor Home hides **Open JanitorAI** there and says so. The panel can also **Open Lumiverse in this browser instead**, if you're signed in to Lumiverse in that browser.

Things to know:

- JanitorAI's tab forgets the login once the bookmark has it, without logging out (logging out would end the login for Janitor Home too). That way the site and Janitor Home never take turns refreshing one session and sign each other out. To use janitorai.com in that browser again, log in again: that makes a separate login.
- The bookmark is locked to your Lumiverse account. It carries a key kept on your Lumiverse server and encrypts the login with it, so only your Janitor Home can open it. A code or link that's older than 15 minutes, or already used, is ignored.

## JAR (hidden definitions and closed lorebooks)

[JAR](https://github.com/alpha-omicron/JAR) (Janitor AI Ripper) is a separate app you run on your PC. Janitor Home can use it to import JanitorAI bots whose creator hid the definition or closed their lorebooks.

1. Install JAR on the **same PC as Lumiverse** and start it (`start.bat` on Windows, or `npm start`). Keep its window open.
2. In JAR, sign in to JanitorAI (JAR's JanitorAI session panel → **Log in**).
3. In Janitor Home's drawer tab, under **JAR**, tap **Check**. It should say JAR is running and signed in. Leave the address blank unless you moved JAR off its usual `http://localhost:4577`.

A hidden bot's sheet then shows **🔓 Import with JAR**. JAR opens a short chat with the bot on your JanitorAI account, reads the prompt JanitorAI builds for it, and deletes the chat. That usually takes about a minute; the button counts the time. The card gets the definition, scenario, greetings and example dialogue from JAR, and the creator notes, tags and portrait from JanitorAI. `extensions.janitorai.definitionFrom` records `"JAR"`.

- Your phone or tablet never talks to JAR: your Lumiverse server does, on the same PC. Only JAR's lookup, extraction, lorebook-rebuild and status routes are used, and only at an address on that PC or your own network.
- If the creator turned off proxy use for a bot, JAR can't read it, and the sheet says so.
- If JAR fails part-way, tap **Try JAR again**. It carries on with the same JAR record instead of starting over. **Use JannyAI's archive instead** is always there too.

### Closed lorebooks

A lorebook is closed when its creator made it private or hid its entries. JanitorAI never hands those out, but it does put the entries a chat brings up into the prompt it builds, and that's what JAR reads.

- A bot with closed lorebooks also gets **🔓 Import with JAR**, and the sheet names the books. JAR's chat reads the definition too if it's hidden, so it's one chat either way. **Import without them** imports the bot the usual way.
- JAR's own AI turns what the chat showed back into lorebook entries and guesses their keywords. Set it up in JAR's **⚙ Settings** first (any model it supports). This adds a minute or two.
- The entries become a lorebook of their own, “*Bot name* — closed lorebooks”, attached to the bot alongside its public lorebooks. `extensions.janitorai.closedBooks` records it.
- It's partial by nature: only entries that JAR's chat brings up can be recovered, and the keywords are the AI's best guess. Check the lorebook in Lumiverse before relying on it.
- If the lorebook step fails, the bot is still imported and the sheet offers **📚 Add its closed lorebooks with JAR**. Bots you already have get the same button on their Janitor Home sheet, as long as JAR is running and the bot came from JanitorAI (directly, or through JannyAI or Datacat). JAR's chat is reused, so a retry only reruns the AI step.

## Install

**Option A — local import (no GitHub needed)**
1. Copy this folder so the manifest ends up at
   `<Lumiverse>/data/extensions/janny_home/repo/spindle.json`
2. In Lumiverse: **Extensions → Import Local**, pick **Janitor Home**, enable it.

**Option B — GitHub**
Push this folder to a repo and update `github`/`homepage` in `spindle.json`. Then go to **Extensions → Add Extension → Install from Source** and paste the repo URL.

### Permission
- **CORS proxy**: **required for Datacat**, the **JanitorAI login** and **JAR**. Datacat's API calls go through your Lumiverse server, which only allows Datacat's read and import endpoints. For JannyAI and Chub it's a fallback, used only if your browser can't reach them directly. Imports also use it to download a portrait when the image host won't hand it to the browser.

## Drawer tab

On/off switch, Look (style, colours and tag themes), Datacat Client ID, JanitorAI login (PC helper, sign-in bookmark or cookie), JAR address and check, JannyAI search key, plus **Reset taste profile**, **Clear saved bots** and **Forget imported markers**.

## Notes
- Datacat imports post the card to Lumiverse, then upload its portrait. They record the Datacat ID under `extensions.datacat` in the card.
  - Datacat runs creator notes through a clean-up that strips much of their CSS (layout directions, spacing, positioning, clipping, animations, fonts), so a styled page falls apart. Its cards also keep the creator's original page, and imports now use that instead.
  - Bots that came through Datacat earlier get the original the first time you open their sheet in Janitor Home. That covers bots imported by an older version and cards downloaded from datacat.run and imported into Lumiverse. The original comes from JanitorAI, which needs no key, or from Datacat if JanitorAI no longer has the bot and you've set up a Client ID. It's saved to the bot, so it only happens once, and a message tells you when it does. Notes you've rewritten are left alone.
- Chub imports use Lumiverse's own *Import from URL*.
- JanitorAI imports post the card to Lumiverse, then upload its portrait. They record the JanitorAI ID under `extensions.janitorai`.
- Chub cards first show the small thumbnail, then swap in the full-size art as they scroll into view.
- Creator notes show the way the creator styled them: colours, fonts, borders, backgrounds and layouts. Markdown mixed into HTML still renders.
  - Styled notes are drawn in a sealed frame with no scripts. Their CSS can't touch Lumiverse, and links open in a new tab. Tabs, fold-outs and pop-ups that creators build from CSS alone (checkboxes, radio buttons, `<details>`, popover buttons) still work. Text boxes and forms are left out.
  - They're laid out the way JanitorAI's own page lays them out: a box's padding and border count inside its width. On a phone they use the sheet's full width. A layout that's still a little too wide is scaled down to fit, the way a phone browser fits a wide page, instead of running off the sides. A picture squeezed into a sliver beside text gets its width back.
  - Fonts a page names but never loads (JanitorAI's site supplies some itself) are fetched from Google Fonts. Fonts that come with your device are left alone.
  - JanitorAI shows notes inside its own page, so creators also borrow that page's animations and pop-ups without defining them: a CCTV feed that pans and keeps time with the site's `shine` animation, blinking lights (`custom-light-off`), typing dots (`dot`), film grain (`plus-shiny-username`), and floor plans or links whose pop-ups use JanitorAI's tooltip classes. Notes from JanitorAI (directly, or archived by JannyAI or Datacat) get these too, and tapping a pop-up's room or link opens it on phones. JanitorAI won't hand its stylesheet to the cloud, so they're rebuilt from how cards use them, not copied. A card's own definitions still win, and notes from other sites are left as they are.
  - If a page looks wrong, tap **Aa Plain** in the notes header for a clean text view. **✨ Styled** switches back, and your choice is remembered.
- **JannyAI imports** no longer depend on jannyai.com, whose Cloudflare wall caused the 403 errors. JannyAI archives JanitorAI bots under the same IDs, so the card is taken from JanitorAI first. Only when JanitorAI no longer shows the definition (hidden or taken down) does it fall back to JannyAI's archived copy through *Import from URL*. If Cloudflare blocks that too, the import button turns into **🛡 Pass JannyAI's Cloudflare check**, much like Datacat's security check:
  1. Tap it. The bot's JannyAI page opens in a new window or tab.
  2. Pass the check there and tap **Download**.
  3. Come back and tap **📥 Pick the card you downloaded**, then choose the PNG it saved (usually in Downloads). It imports straight into Lumiverse, portrait included, and the sheet offers **Start a new chat**.

  Unlike Datacat's check, JannyAI's only unlocks jannyai.com inside your own browser and hands nothing back to apps, which is why the file takes the trip through Downloads. The sheet checks the file is the right bot and asks before importing a different one. If you close the sheet, it remembers the step for that browser tab. A card saved as JSON works too; its portrait is then fetched from JannyAI.
- JannyAI's public search key can rotate. When it does, JannyAI refuses searches (403) and Discover shows a **JannyAI search is locked** card. Paste the current key there (or in the drawer tab). The other sources keep working meanwhile.
- Settings from v1 carry over. Your JannyAI sort, Limited-only and token filters move into the JannyAI filters.
