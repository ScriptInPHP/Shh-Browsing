// Element hiding for "Ads & trackers" (adsMode) and "Popups" (annoyMode).
// The network rules stop most of these from loading; this catches what's left.
(() => {
  const ADS_ID = '__chat_toggle_ads__';
  const ANNOY_ID = '__chat_toggle_annoy__';
  const host = location.hostname.replace(/^www\./, '');

  const AD_SELECTORS = [
    // Google AdSense / Ad Manager
    'ins.adsbygoogle', '.adsbygoogle', '[id^="div-gpt-ad"]', '[id^="google_ads_iframe"]', 'iframe[id^="aswift_"]',
    'iframe[src*="doubleclick.net"]', 'iframe[src*="googlesyndication.com"]', 'iframe[src*="amazon-adsystem.com"]',
    // Classic ad-box class names (also what ad-block tests check)
    '.textads', '.banner_ads', '.banner-ads', '.adsbox', '.adbox', '.afs_ads',
    // Taboola / Outbrain "around the web" widgets
    '[id^="taboola-"]', '.trc_related_container', '.OUTBRAIN', '.ob-widget',
    // Raptive (AdThrive), Mediavine, Ezoic slots
    '.adthrive-ad', '.adthrive-footer-message', '[class*="mv-ad-box"]', '.mv-sticky-slot',
    '.ezoic-ad', '[id^="ezoic-pub-ad"]'
  ];

  const ANNOY_SELECTORS = [
    // Email / SMS signup popups
    'div[class*="kl-private-reset-css"][role="dialog"]', '[aria-label="POPUP Form"]',
    '#privy-container', '.privy-popup-container',
    '[id^="om-"][id$="-holder"]',
    '#wisepops-root', '.wisepops-root',
    '.sumo-form-wrapper',
    '#attentive_overlay', 'iframe#attentive_creative',
    '[id^="sleeknote"]', '.poptin-popup',
    // Survey / feedback pop-ins
    '#_hj_feedback_container', '._hj_feedback_container',
    '.QSIPopOver', '.QSISlider', '[id^="QSIFeedbackButton"]', '[class^="QSIWebResponsive"]',
    '#kampyleButtonContainer', '[id^="kampyle"]', '#MDigitalInvitationWrapper',
    '.usabilla_live_button_container', 'iframe[title*="Usabilla" i]',
    '#acsMainInvite', '#survicate-box', '#survicate-fb-box', '.smcx-modal', '.smcx-widget', '#qual_ol',
    // Push-notification pre-prompts
    '#onesignal-slidedown-container', '#onesignal-bell-container', '#onesignal-popover-container',
    '[id^="pushengage"]', '#webpushr-prompt-wrapper', '.pushcrew-chrome-style-notification',
    '.cleverpush-bell', '#iz-optin-main-container',
    // Autoplay / floating video ad players
    '.cnx-main-container', '[class^="cnx-"]', '[id^="primis"]', '.primis-player', '[class*="anyclip"]'
  ];

  const hideCss = list => list.join(',\n') +
    ' { display: none !important; visibility: hidden !important; pointer-events: none !important; }';

  function setStyle(id, on, css) {
    let el = document.getElementById(id);
    if (!on) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      el.textContent = css;
    }
    if (!el.isConnected) (document.head || document.documentElement).appendChild(el);
  }

  const onList = (list) => (list || []).some(d => host === d || host.endsWith('.' + d));
  let state = { ads: true, annoy: true };

  function apply() {
    setStyle(ADS_ID, state.ads, hideCss(AD_SELECTORS));
    setStyle(ANNOY_ID, state.annoy, hideCss(ANNOY_SELECTORS));
  }

  function refresh(s) {
    const paused = onList(s.pauselist);
    state = { ads: !paused && s.adsMode !== 'off', annoy: !paused && s.annoyMode !== 'off' };
    apply();
  }

  apply();
  chrome.storage.sync.get(['adsMode', 'annoyMode', 'pauselist'], refresh);
  chrome.storage.onChanged.addListener((_c, area) => {
    if (area === 'sync') chrome.storage.sync.get(['adsMode', 'annoyMode', 'pauselist'], refresh);
  });
  // Put the styles back if the page rewrites <head>.
  new MutationObserver(() => {
    if ((state.ads && !document.getElementById(ADS_ID)) || (state.annoy && !document.getElementById(ANNOY_ID))) apply();
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
