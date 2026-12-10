// Runs at document_start. Hides chat widgets immediately (so there is no flash),
// then removes the style if chat is turned on or this site is allowed.
(() => {
  const STYLE_ID = '__chat_toggle_hide__';
  const host = location.hostname.replace(/^www\./, '');
  let wanted = true;          // assume hidden until storage says otherwise
  let extraSelectors = [];
  let guard = null;

  function isValidSelector(s) {
    try { document.createDocumentFragment().querySelector(s); return true; } catch { return false; }
  }

  const MARK = 'data-chat-toggle-orig-style';
  let selectorList = '';
  let pending = false;

  // Inline "!important" styles beat any stylesheet, so for matched elements we
  // also force display:none inline, remembering the original style to restore later.
  function enforceInline() {
    pending = false;
    if (!wanted || !selectorList) return;
    let nodes;
    try { nodes = document.querySelectorAll(selectorList); } catch { return; }
    nodes.forEach(n => {
      if (n.style.getPropertyValue('display') === 'none' && n.style.getPropertyPriority('display') === 'important') return;
      if (!n.hasAttribute(MARK)) n.setAttribute(MARK, n.getAttribute('style') || '');
      n.style.setProperty('display', 'none', 'important');
      n.style.setProperty('pointer-events', 'none', 'important');
    });
  }

  function restoreInline() {
    document.querySelectorAll('[' + MARK + ']').forEach(n => {
      const orig = n.getAttribute(MARK);
      if (orig) n.setAttribute('style', orig); else n.removeAttribute('style');
      n.removeAttribute(MARK);
    });
  }

  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(enforceInline, 50);
  }

  function apply() {
    let el = document.getElementById(STYLE_ID);
    if (!wanted) {
      if (el) el.remove();
      if (guard) { guard.disconnect(); guard = null; }
      restoreInline();
      return;
    }
    selectorList = CHAT_SELECTORS.concat(extraSelectors.filter(isValidSelector)).join(',');
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
    }
    el.textContent = buildChatCss(extraSelectors.filter(isValidSelector));
    if (!el.isConnected) (document.head || document.documentElement).appendChild(el);
    // Some pages/frameworks rewrite <head>; put the style back if it gets removed.
    if (!guard) {
      guard = new MutationObserver(() => {
        if (!wanted) return;
        if (!document.getElementById(STYLE_ID)) apply();
        schedule();
      });
      guard.observe(document.documentElement, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'id']
      });
    }
    schedule();
  }

  function siteAllowed(allowlist) {
    return (allowlist || []).some(d => host === d || host.endsWith('.' + d));
  }

  function refresh(state) {
    wanted = state.chatOff !== false && !siteAllowed(state.allowlist) && !siteAllowed(state.pauselist);
    extraSelectors = (state.customSelectors || '').split('\n').map(s => s.trim()).filter(Boolean);
    apply();
  }

  apply();
  chrome.storage.sync.get(['chatOff', 'allowlist', 'pauselist', 'customSelectors'], refresh);
  chrome.storage.onChanged.addListener((_c, area) => {
    if (area === 'sync') chrome.storage.sync.get(['chatOff', 'allowlist', 'pauselist', 'customSelectors'], refresh);
  });
})();
