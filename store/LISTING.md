# Chrome Web Store submission — Shh-Browsing

Everything to paste into the Chrome Web Store Developer Dashboard, field by field.

## One-time setup (yours)
1. Go to https://chrome.google.com/webstore/devconsole and sign in with the Google account you want as publisher.
2. Pay the one-time **$5** developer registration fee and accept the developer agreement.
3. Fill in publisher name and contact email, and verify the email.

## Upload
1. **New item** → upload `shh-browsing-store.zip` (manifest.json is at the top level of the zip).
2. Fill in the tabs below, then **Submit for review**.
   - **Visibility:** Pick **Unlisted** if only you (and anyone you send the link to) should install it, or **Public** to list it in search.
   - **Review time:** Expect a few days to a couple of weeks. Extensions with "all sites" access and blocking rules get a closer look.

---

## Store listing tab

**Name:** Shh-Browsing

**Summary (132 characters max):**
One-click toggle for live-chat widgets, plus ad & tracker blocking, popup blocking, and auto-reject for cookie banners.

**Description:**
```
Shh-Browsing cleans up the web without breaking it.

CHAT WIDGETS — ONE CLICK
Click the toolbar button to hide every live-chat bubble and AI sales assistant (Intercom, Drift, Zendesk, HubSpot, Tawk.to, LiveChat, Olark, Tidio, Crisp, Walmart Sparky, Breakout and 50+ more), including their invisible hover and click zones. Click again to bring them back. Need chat on one site, like your bank? Right-click → "Always allow chat on this site."

ADS & TRACKERS
Built on EasyList, EasyPrivacy and Peter Lowe's list (the same lists the major ad blockers use), refreshed automatically every week. Blocks ad networks, pop-unders, analytics, session recorders and social tracking pixels, while keeping logins, payments, captchas and video players working.

POPUPS
Stops "Get 10% off — enter your email" boxes, "How was your visit?" surveys, push-notification prompts and floating autoplay video players.

COOKIE BANNERS
Clicks "Reject all" for you on OneTrust, Cookiebot, TrustArc, Didomi, Usercentrics, Osano, CookieYes and 20 other consent platforms, then hides the banner and unlocks scrolling. You can exempt any site and answer its banner yourself.

YOU'RE IN CONTROL
• Each feature has its own on/off switch on the right-click menu.
• "Pause all blocking on this site" if a site ever misbehaves.
• Add your own selectors or domains in Options.
• Settings sync across your computers through Chrome sync.

PRIVATE BY DESIGN
No accounts, no analytics, no data collection. The only thing it downloads is the public block-list file from its GitHub repository.
```

**Category:** Productivity (or "Privacy & Security" if offered)
**Language:** English

**Graphics:**
- Store icon (128×128, artwork padded to 96×96 as Google recommends): `store/store-icon-128.png`
- Screenshot (1280×800, 24-bit PNG): `store/screenshot-options-1280x800.png`
- Small promo tile (440×280, 24-bit PNG): `store/promo-440x280.png`

---

## Privacy tab

**Single purpose:**
```
Removes unwanted page clutter (live-chat widgets, ads and trackers, popups and cookie-consent banners), with a toolbar toggle and per-site controls.
```

**Permission justifications:**

| Permission | Justification to paste |
|---|---|
| declarativeNetRequest | Blocks requests to ad, tracker, chat-widget and popup services using filter rules, without reading the user's traffic. |
| storage | Saves the user's settings (feature switches, per-site exceptions, custom rules) and caches the downloaded block-list rules. |
| unlimitedStorage | The cached block-list rules are about 5 MB, larger than the default local storage quota. |
| contextMenus | Provides the right-click menu on the toolbar button (per-site allow/pause and the feature switches). |
| tabs | Reads the current tab's address to show the per-site badge and to apply "allow chat / pause blocking on this site". |
| alarms | Schedules the once-a-day check for updated block lists. |
| Host permission `<all_urls>` | Content scripts must run on any site the user visits to hide leftover chat widgets and popups and to click "Reject all" on cookie banners. Also used to download the block-list file from raw.githubusercontent.com. |

**Are you using remote code?** → **No, I am not using remote code.**
Justification if asked: "The extension downloads only a JSON file of declarativeNetRequest filter rules (data), validated before use. No JavaScript or other executable code is fetched."

**Data usage:** Leave **every** data-collection box **unchecked**, since the extension collects nothing. Then tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:**
`https://github.com/ScriptInPHP/Shh-Browsing/blob/main/PRIVACY.md`

---

## Updating later
- **Block lists:** Update themselves weekly. There's nothing to resubmit.
- **Code changes:** Bump `"version"` in manifest.json, zip the `extension/` folder contents, then go to Developer Dashboard → your item → **Package → Upload new package** → Submit.
