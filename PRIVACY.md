# Shh-Browsing — Privacy Policy

_Last updated: December 10, 2026_

Shh-Browsing is a browser extension that hides live-chat widgets, blocks ads and trackers,
blocks signup/survey/push/video popups, and rejects cookie-consent banners.

## What it collects

**Nothing.** Shh-Browsing does not collect, store, sell, or send any personal information,
browsing history, or usage data to its developer or to anyone else. There are no analytics,
no accounts, and no servers of its own.

## What stays on your device

- **Your settings** (which features are on, sites where chat is allowed or blocking is paused,
  and any custom rules you add) are saved with Chrome's `storage.sync` feature. If you are
  signed in to Chrome with sync turned on, Google syncs these settings between your own
  devices under your Google account, as it does for any extension. The developer can't see them.
- **Block-list rules** downloaded from this project's public GitHub repository are cached on
  your device.

## Network requests the extension makes

- Once a day it downloads the public file `lists/meta.json` (and, when it has changed,
  `lists/rules.json`) from this project's GitHub repository. These are plain block-list rule
  files. The request sends nothing about you beyond what any web request includes (such as
  your IP address, which GitHub receives under
  [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)).
- It makes no other requests of its own. Everything else it does is *blocking* requests
  that web pages try to make.

## What it does on web pages

To hide chat boxes and popups and to click "Reject all" on cookie banners, the extension runs
a small script on the pages you visit. That script only looks for known widget and banner
elements on the page; it does not read, record, or transmit page content, form data, or
anything you type.

## Changes

If this policy changes, the new version will be published at this same address with a new date.

## Contact

Questions: open an issue in this project's GitHub repository.
