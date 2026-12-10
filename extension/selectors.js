// Known chat-widget containers. Kept vendor-specific on purpose so real chat
// apps (Slack, Discord, Gmail chat, etc.) are never caught by a generic "chat" match.
const CHAT_SELECTORS = [
  // Intercom
  '#intercom-container', '#intercom-frame', '.intercom-lightweight-app', '.intercom-launcher',
  '.intercom-messenger-frame', 'iframe[name^="intercom"]',
  // Drift
  '#drift-widget', '#drift-frame-controller', '#drift-frame-chat', '#drift-widget-container',
  // Zendesk / Zopim
  'iframe[data-product="web_widget"]', 'div[data-product="web_widget"]', '#webWidget',
  'iframe[title="Messaging window"]', 'iframe[title="Button to launch messaging window"]',
  'iframe[title*="messaging window" i]', '.zopim', '[id^="zopim"]',
  // Tawk.to
  'iframe[title="chat widget"]', 'div[id^="tawk-"]', '[class^="tawk-"]', '.widget-visible > iframe[title*="chat" i]',
  // LiveChat
  '#chat-widget-container', '#chat-widget', '#livechat-compact-container', '#livechat-full', '#livechat-eye-catcher',
  // Crisp
  '.crisp-client', '#crisp-chatbox',
  // Tidio
  '#tidio-chat', '#tidio-chat-iframe', '#tidio-chat-code',
  // Olark
  '#olark', '#olark-wrapper', '#olark-container', '.olark-launch-button',
  // Freshchat / Freshdesk
  '#fc_frame', '#fc_widget', '#freshworks-container', '#freshworks-frame', '#launcher-frame',
  // HubSpot
  '#hubspot-messages-iframe-container', '#hubspot-conversations-iframe',
  // Smartsupp
  '#chat-application', '#smartsupp-widget-container', '#chat-application-iframe',
  // JivoChat
  'jdiv', '#jivo-iframe-container', '#jcont', '.jivo-iframe-container', '#jivo_custom_widget',
  // LivePerson
  '[id^="LPMcontainer"]', '.LPMcontainer', '[id^="lpChat"]', '.lp_maximized', '.lp_minimized',
  // Chatra
  '#chatra', '#chatra__iframe-wrapper', '.chatra--webkit',
  // Pure Chat
  '#PureChatWidget', '.purechat',
  // Zoho SalesIQ
  '#zsiq_float', '.zsiq_floatmain', '#zsiqwidget', '[id^="zsiq"]', '.siqembed',
  // Ada
  '#ada-button-frame', '#ada-chat-frame', '#ada-entry', 'iframe[id^="ada-"]',
  // Qualified
  '#q-messenger-frame', 'iframe[id^="q-messenger"]', 'iframe[name="qualified-messenger"]',
  // Gorgias
  '#gorgias-chat-container',
  // Kustomer / Gladly
  '[id^="kustomer-ui"]', '[id^="gladlyChat"]',
  // Help Scout Beacon
  '#beacon-container', '.BeaconContainer', '.BeaconFabButtonFrame', '#HSBeaconFabButton',
  // Facebook Messenger customer chat
  '.fb-customerchat', '.fb_customer_chat_bounce_in_v2', '.fb_customer_chat_bubble_animated_no_badge',
  'iframe[title*="Customer Chat" i]',
  // Userlike
  '#userlike', '[id^="userlike"]', 'iframe[title^="Userlike" i]',
  // Podium
  '#podium-website-widget', '#podium-bubble', '#podium-modal', '#podium-prompt',
  // Salesforce Embedded Service / Messaging
  '.embeddedServiceHelpButton', '.embeddedServiceSidebar', '#embedded-messaging',
  '.embeddedMessagingConversationButton', '.embeddedMessagingFrame', 'iframe[id^="embeddedMessaging"]',
  // Trengo, Gist, Botpress, Landbot, Front, HelpCrunch, Comm100, Kommunicate, Chatbase, Voiceflow, Re:amaze, Chaport
  '#trengo-web-widget', '.trengo-vue-iframe', '#gist-app', '.gist-messenger-iframe', 'iframe[id^="gist-"]',
  '[id^="bp-web-widget"]', '.bpw-widget-btn', '.LandbotLivechat', '.LandbotPopup',
  '#front-chat-container', '#front-chat-iframe', '.helpcrunch-iframe-wrapper', '#helpcrunch-container',
  '[id^="comm100"]', '[id^="kommunicate"]', '#chatbase-bubble-button', '#chatbase-bubble-window',
  '[id^="voiceflow-chat"]', '#reamaze-widget', '.reamaze-widget', '#reamaze-wrapper',
  '.chaport-container', '#chaport-container',
  // ---- Site-built assistants and popups (not third-party chat services) ----
  // Walmart "Sparky" AI assistant: floating button, bubble, chat window, guest panel.
  // (Deliberately NOT sparky-layout-wrapper: that one wraps the whole page.)
  '[data-testid^="sparky-fab"]', '[id^="sparky-fab"]', '[data-automation-id^="sparky-fab"]',
  '[data-testid="sparky-chat-window"]', '[id="sparky-chat-window"]',
  '[data-testid="sparky-guest-panel-wrapper"]', '[data-testid^="sparky-unavailable"]',
  '[data-testid="hw-sparky-entry-point"]', '[id="hw-sparky-entry-point"]',
  // Breakout AI sales assistant (custom element with its own shadow DOM)
  'breakout-command-bar', '#breakout-command-bar',
  // HubSpot marketing popups ("web interactives" / Popup CTAs) — separate from HubSpot chat
  '#hs-web-interactives-top-anchor', '#hs-web-interactives-bottom-anchor', '#hs-interactives-modal-overlay',
  '[id^="hs-overlay-cta-"]', '[id^="hs-web-interactive"]', 'iframe[src*="hs-web-interactive"]', '.leadinModal',
  // AliExpress / Alibaba "poplayer" popups: full-screen promo modals and the draggable corner floater
  '[class*="poplayer-modal"]',
  // Any iframe pointed at a known chat vendor
  'iframe[src*="intercom.io"]', 'iframe[src*="drift.com"]', 'iframe[src*="driftt.com"]', 'iframe[src*="tawk.to"]',
  'iframe[src*="livechatinc.com"]', 'iframe[src*="crisp.chat"]', 'iframe[src*="tidio"]', 'iframe[src*="olark"]',
  'iframe[src*="freshchat"]', 'iframe[src*="usemessages.com"]', 'iframe[src*="smartsupp"]', 'iframe[src*="jivo"]',
  'iframe[src*="liveperson"]', 'iframe[src*="chatra.io"]', 'iframe[src*="purechat"]', 'iframe[src*="salesiq"]',
  'iframe[src*="ada.support"]', 'iframe[src*="gorgias.chat"]', 'iframe[src*="helpscout.net"]',
  'iframe[src*="podium.com"]', 'iframe[src*="landbot.io"]', 'iframe[src*="chatbase.co"]', 'iframe[src*="zopim"]'
];

// display:none removes the element AND its invisible hover/click hit-areas.
// pointer-events/size are belt-and-braces for widgets that fight back with inline styles.
function buildChatCss(extra) {
  const all = CHAT_SELECTORS.concat(extra || []).filter(Boolean);
  return all.join(',\n') + ` {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  width: 0 !important;
  height: 0 !important;
  max-width: 0 !important;
  max-height: 0 !important;
}`;
}
