// Cookie / tracking-consent banners: click "Reject all" when the consent
// platform offers it, hide the banner either way, and undo any scroll lock.
// Controlled by storage key cookieMode: 'reject' (default) or 'off'. Sites in cookielist are
// left alone: the banner shows normally and the visitor answers it.
(() => {
  const STYLE_ID = '__chat_toggle_cookies__';

  // "Reject / decline / necessary only" buttons for known consent platforms.
  // Clicking works even while the banner is hidden by our CSS.
  const REJECT_BUTTONS = [
    '#onetrust-reject-all-handler', '.ot-pc-refuse-all-handler',                  // OneTrust (second one: see NEEDS_BANNER)
    '#CybotCookiebotDialogBodyButtonDecline',                                    // Cookiebot
    '#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll',
    '#truste-consent-required', '.truste-consent-required',                      // TrustArc
    '#didomi-notice-disagree-button',                                            // Didomi
    '.osano-cm-denyAll',                                                         // Osano
    '.cky-btn-reject',                                                           // CookieYes
    '[data-tid="banner-decline"]',                                               // Termly
    '.iubenda-cs-reject-btn',                                                    // iubenda
    '.cmplz-btn.cmplz-deny', '.cmplz-deny',                                      // Complianz
    '.klaro .cm-btn-decline', '.klaro .cn-decline',                              // Klaro
    '#cn-refuse-cookie',                                                         // Cookie Notice
    '#axeptio_btn_dismiss',                                                      // Axeptio
    '.fc-cta-do-not-consent',                                                    // Google consent (Funding Choices)
    '#hs-eu-decline-button',                                                     // HubSpot banner
    '#shopify-pc__banner__btn-decline',                                          // Shopify
    '[data-cookiefirst-action="reject"]',                                        // CookieFirst
    '#cookiescript_reject',                                                      // Cookie-Script
    '#cookie_action_close_header_reject', '.cky-btn.cky-btn-reject',             // CookieLawInfo / WP
    '#moove_gdpr_cookie_modal .mgbutton.moove-gdpr-infobar-reject-btn', '.moove-gdpr-infobar-reject-btn',
    '.cc-window .cc-deny'                                                        // Osano open-source cookieconsent
  ];

  // Buttons that sit in a hidden preferences panel on EVERY page, even after the visitor has
  // already chosen. Only click them while the platform's banner is actually on the page.
  // (ups.com reloads itself on each click, so clicking every time caused an endless reload.)
  const NEEDS_BANNER = { '.ot-pc-refuse-all-handler': '#onetrust-banner-sdk' };

  // Banners that live inside an open shadow root: [host, button inside it]
  const SHADOW_REJECT = [
    ['#usercentrics-root', '[data-testid="uc-deny-all-button"]'],                // Usercentrics
    ['#usercentrics-cmp-ui', '#deny, [data-action-type="deny"]'],
    ['aside#usercentrics-cmp-ui', 'button.deny']
  ];

  // Banner containers and their dark overlays.
  const BANNERS = [
    '#onetrust-consent-sdk', '#onetrust-banner-sdk', '.onetrust-pc-dark-filter',
    '#CybotCookiebotDialog', '#CybotCookiebotDialogBodyUnderlay',
    '#truste-consent-track', '#consent_blackbar', '.truste_box_overlay', '.truste_overlay', '[id^="pop-div"][class*="truste"]',
    '.qc-cmp2-container', '#qc-cmp2-container', '#qc-cmp2-ui',
    '#didomi-host', '.didomi-popup-backdrop',
    '#usercentrics-root', '#usercentrics-cmp-ui',
    '.osano-cm-window', '.osano-cm-dialog',
    '.cky-consent-container', '.cky-overlay', '.cky-modal',
    '#termly-code-snippet-support', '[class*="termly-styles-root"]',
    '#iubenda-cs-banner', '.iubenda-cs-container',
    '#cmplz-cookiebanner-container', '.cmplz-cookiebanner',
    '.klaro .cookie-notice', '.klaro .cookie-modal',
    '#cookie-notice',
    '#BorlabsCookieBox',
    '.axeptio_mount', '#axeptio_overlay',
    '[id^="sp_message_container"]',
    '.fc-consent-root',
    '#hs-eu-cookie-confirmation',
    '#shopify-pc__banner', '#shopify-pc__prefs',
    '.cookiefirst-root',
    '#cookiescript_injected', '#cookiescript_injected_wrapper',
    '#cookie-law-info-bar', '.cli-modal-backdrop', '#cliSettingsPopup',
    '#moove_gdpr_cookie_info_bar', '#gdpr-cookie-consent-bar',
    '.cc-window.cc-banner', '.cc-window.cc-floating', '.cc-grower',
    '#ketch-consent-banner', '#lanyard_root',
    '#tarteaucitronRoot',
    '#cookiebanner', '#cookie-banner[class*="consent"]'
  ];

  // Scroll locks some platforms put on <html>/<body> while their banner is up.
  const UNLOCK = [
    'html.sp-message-open', 'body.didomi-popup-open', 'body.qc-cmp-ui-showing', 'html.qc-cmp-ui-showing',
    'body.ot-overflow-hidden', 'body.cmplz-cookiebanner-visible', 'html.cmplz-cookiebanner-visible',
    'body.axeptio-visible', 'body.tarteaucitron-modal-open', 'body.cli-barmodal-open', 'body.uc-overflow-hidden'
  ];

  const css =
    BANNERS.join(',\n') + ' { display: none !important; visibility: hidden !important; pointer-events: none !important; }\n' +
    UNLOCK.join(',\n') + ' { overflow: auto !important; position: static !important; }';

  let active = true;           // assume on until storage says otherwise
  let observer = null;
  let stopAt = 0;
  const clicked = new WeakSet();

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  function removeStyle() {
    const s = document.getElementById(STYLE_ID);
    if (s) s.remove();
  }

  // Safety net for any site that reloads after a reject click: at most 2 clicks per site
  // per tab session. The banner stays hidden by CSS either way.
  const COUNT_KEY = '__shh_cookie_rejects__';
  const MAX_CLICKS = 2;
  let clicksHere = 0;           // fallback when sessionStorage is unavailable
  function underClickLimit() {
    let n = clicksHere;
    try { n = Math.max(n, Number(sessionStorage.getItem(COUNT_KEY)) || 0); } catch { /* storage blocked */ }
    if (n >= MAX_CLICKS) return false;
    clicksHere = n + 1;
    try { sessionStorage.setItem(COUNT_KEY, String(n + 1)); } catch { /* storage blocked */ }
    return true;
  }

  function clickOnce(el) {
    if (!el || clicked.has(el) || !underClickLimit()) return false;
    clicked.add(el);
    try { el.click(); return true; } catch { return false; }
  }

  function tryReject() {
    if (!active) return;
    for (const sel of REJECT_BUTTONS) {
      if (NEEDS_BANNER[sel] && !document.querySelector(NEEDS_BANNER[sel])) continue;
      let el;
      try { el = document.querySelector(sel); } catch { continue; }
      if (el && clickOnce(el)) return;            // one platform per page is enough
    }
    for (const [hostSel, btnSel] of SHADOW_REJECT) {
      const host = document.querySelector(hostSel);
      const root = host && host.shadowRoot;
      if (!root) continue;
      let el;
      try { el = root.querySelector(btnSel); } catch { continue; }
      if (el && clickOnce(el)) return;
    }
  }

  function start() {
    active = true;
    addStyle();
    stopAt = Date.now() + 20000;                  // consent platforms often load late; watch for 20s
    tryReject();
    if (!observer) {
      let pending = false;
      observer = new MutationObserver(() => {
        if (!document.getElementById(STYLE_ID)) addStyle();
        if (Date.now() > stopAt) return;
        if (pending) return;
        pending = true;
        setTimeout(() => { pending = false; tryReject(); }, 150);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    // A couple of timed retries for platforms that render without many DOM changes.
    [1000, 3000, 6000].forEach(t => setTimeout(tryReject, t));
  }

  function stop() {
    active = false;
    removeStyle();
    if (observer) { observer.disconnect(); observer = null; }
  }

  addStyle();                                     // hide instantly, before storage answers
  const host = location.hostname.replace(/^www\./, '');
  const listed = l => (l || []).some(d => host === d || host.endsWith('.' + d));
  const decide = s => (s.cookieMode === 'off' || listed(s.pauselist) || listed(s.cookielist) ? stop() : start());
  const KEYS = ['cookieMode', 'pauselist', 'cookielist'];
  chrome.storage.sync.get(KEYS, decide);
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === 'sync' && KEYS.some(k => c[k])) chrome.storage.sync.get(KEYS, decide);
  });
})();
