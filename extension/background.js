importScripts('lists.js');

// State (chrome.storage.sync):
//   chatOff:         true = chat widgets blocked + hidden (default)
//   allowlist:       sites where chat is always allowed
//   pauselist:       sites where ALL blocking is paused
//   adsMode:         'on' (default) | 'off'  — ads & trackers
//   annoyMode:       'on' (default) | 'off'  — email/survey/push/video popups
//   cookieMode:      'reject' (default) | 'off'
//   cookielist:      sites where cookie banners are left alone (not auto-rejected or hidden)
//   customSelectors / customDomains: user additions for chat
//
// Rule priorities (higher wins):
//   1  chat block rules          2  "allow chat on this site"
//   3  ads + popup block rules   10 "pause everything on this site"
// So allowing chat on a site does not unblock its ads; pausing a site unblocks everything.
const ALLOW_RULE_ID = 10001;
const CUSTOM_BLOCK_RULE_ID = 10002;
const PAUSE_RULE_ID = 10003;
const RESOURCE_TYPES = ['script', 'sub_frame', 'xmlhttprequest', 'websocket', 'stylesheet', 'image', 'font', 'media', 'other'];

async function getState() {
  const s = await chrome.storage.sync.get(['chatOff', 'allowlist', 'pauselist', 'customDomains', 'adsMode', 'annoyMode', 'cookieMode', 'cookielist']);
  return {
    chatOff: s.chatOff !== false,
    allowlist: s.allowlist || [],
    pauselist: s.pauselist || [],
    cookielist: s.cookielist || [],
    adsOn: s.adsMode !== 'off',
    annoyOn: s.annoyMode !== 'off',
    cookiesOn: s.cookieMode !== 'off',
    customDomains: (s.customDomains || '').split('\n').map(d => d.trim().toLowerCase()).filter(Boolean)
  };
}

function hostOf(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    return u.hostname.replace(/^www\./, '');
  } catch { return null; }
}

function onList(host, list) {
  return !!host && list.some(d => host === d || host.endsWith('.' + d));
}

function withoutHost(list, host) {
  return list.filter(d => !(host === d || host.endsWith('.' + d)));
}

async function syncRules() {
  const st = await getState();
  const enable = [], disable = [];
  (st.chatOff ? enable : disable).push('chat_vendors');
  (st.adsOn ? enable : disable).push('ads');
  // Bundled EasyList/EasyPrivacy are the fallback until downloaded lists are installed.
  ((await bundledListRulesetsWanted(st.adsOn)) ? enable : disable).push('easylist', 'easyprivacy');
  (st.annoyOn ? enable : disable).push('annoyances');
  await chrome.declarativeNetRequest.updateEnabledRulesets({ enableRulesetIds: enable, disableRulesetIds: disable });

  const addRules = [];
  if (st.allowlist.length) {
    addRules.push({
      id: ALLOW_RULE_ID, priority: 2, action: { type: 'allowAllRequests' },
      condition: { requestDomains: st.allowlist, resourceTypes: ['main_frame'] }
    });
  }
  if (st.chatOff && st.customDomains.length) {
    addRules.push({
      id: CUSTOM_BLOCK_RULE_ID, priority: 1, action: { type: 'block' },
      condition: { requestDomains: st.customDomains, domainType: 'thirdParty', resourceTypes: RESOURCE_TYPES }
    });
  }
  if (st.pauselist.length) {
    addRules.push({
      id: PAUSE_RULE_ID, priority: 10, action: { type: 'allowAllRequests' },
      condition: { requestDomains: st.pauselist, resourceTypes: ['main_frame'] }
    });
  }
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [ALLOW_RULE_ID, CUSTOM_BLOCK_RULE_ID, PAUSE_RULE_ID],
    addRules
  });
  try { await applyCachedLists(st.adsOn); } catch (e) { console.warn('Shh-Browsing: list apply failed', e); }
}

// Settings used to live in local storage (v3.1 and earlier). Copy them to synced storage once.
const SETTING_KEYS = ['chatOff', 'allowlist', 'pauselist', 'adsMode', 'annoyMode', 'cookieMode', 'customSelectors', 'customDomains'];
async function migrateSettings() {
  const { migratedToSync } = await chrome.storage.local.get('migratedToSync');
  if (migratedToSync) return;
  const old = await chrome.storage.local.get(SETTING_KEYS);
  const synced = await chrome.storage.sync.get(SETTING_KEYS);
  const copy = {};
  for (const k of SETTING_KEYS) if (old[k] !== undefined && synced[k] === undefined) copy[k] = old[k];
  if (Object.keys(copy).length) await chrome.storage.sync.set(copy);
  await chrome.storage.local.remove(SETTING_KEYS);
  await chrome.storage.local.set({ migratedToSync: true });
}

function iconSet(prefix) {
  return { 16: `icons/${prefix}16.png`, 32: `icons/${prefix}32.png`, 48: `icons/${prefix}48.png`, 128: `icons/${prefix}128.png` };
}

// Per-tab badge: OFF (red) = chat hidden, ON (green) = chat showing, II (gray) = everything paused here.
async function updateBadge(tab) {
  try { await updateBadgeInner(tab); } catch (e) { /* tab closed or not ready yet: ignore */ }
}

async function updateBadgeInner(tab) {
  if (!tab || tab.id == null) return;
  const st = await getState();
  const host = hostOf(tab.url || '');
  const paused = onList(host, st.pauselist);
  const allowedHere = onList(host, st.allowlist);
  const hidden = st.chatOff && !allowedHere && !paused;
  await chrome.action.setIcon({ tabId: tab.id, path: iconSet(hidden ? 'off' : 'on') });
  await chrome.action.setBadgeText({ tabId: tab.id, text: paused ? 'II' : hidden ? 'OFF' : 'ON' });
  await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: paused ? '#666666' : hidden ? '#b3261e' : '#1e7e34' });
  const title = paused
    ? `Shh-Browsing: all blocking paused on ${host}`
    : !st.chatOff
      ? 'Shh-Browsing: chat is ON everywhere (click to hide chat)'
      : allowedHere
        ? `Shh-Browsing: chat allowed on ${host} (right-click to change)`
        : 'Shh-Browsing: chat is OFF (click to allow chat)';
  await chrome.action.setTitle({ tabId: tab.id, title });
  if (tab.active) updateMenu(host, st);
}

async function updateAllBadges() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(t => updateBadge(t)));
}

const ignore = () => void chrome.runtime.lastError;

function updateMenu(host, st) {
  chrome.contextMenus.update('toggle-site', {
    title: host ? (onList(host, st.allowlist) ? `Stop allowing chat on ${host}` : `Always allow chat on ${host}`) : 'Always allow chat on this site',
    enabled: !!host
  }, ignore);
  chrome.contextMenus.update('pause-site', {
    title: host ? (onList(host, st.pauselist) ? `Resume blocking on ${host}` : `Pause all blocking on ${host}`) : 'Pause all blocking on this site',
    enabled: !!host
  }, ignore);
  chrome.contextMenus.update('ads', { checked: st.adsOn }, ignore);
  chrome.contextMenus.update('annoy', { checked: st.annoyOn }, ignore);
  chrome.contextMenus.update('cookies', { checked: st.cookiesOn }, ignore);
  chrome.contextMenus.update('cookie-site', {
    title: host ? (onList(host, st.cookielist) ? `Auto-reject cookies on ${host} again` : `Don't auto-reject cookies on ${host}`) : "Don't auto-reject cookies on this site",
    enabled: !!host && st.cookiesOn
  }, ignore);
}

// Chrome allows 6 top-level items on the toolbar-button menu; this uses all 6,
// so the two cookie items share a submenu.
function createMenus() {
  chrome.contextMenus.removeAll(() => {
    const c = (o) => chrome.contextMenus.create(Object.assign({ contexts: ['action'] }, o), ignore);
    c({ id: 'toggle-site', title: 'Always allow chat on this site' });
    c({ id: 'pause-site', title: 'Pause all blocking on this site' });
    c({ id: 'ads', title: 'Block ads & trackers', type: 'checkbox', checked: true });
    c({ id: 'annoy', title: 'Block signup / survey / push / video popups', type: 'checkbox', checked: true });
    c({ id: 'cookie-menu', title: 'Cookie banners' });
    c({ id: 'cookies', parentId: 'cookie-menu', title: 'Auto-reject cookie banners', type: 'checkbox', checked: true });
    c({ id: 'cookie-site', parentId: 'cookie-menu', title: "Don't auto-reject cookies on this site" });
    c({ id: 'options', title: 'Options…' });
    getState().then(st => updateMenu(null, st));
  });
}

async function init() {
  try { await migrateSettings(); } catch (e) { console.warn('Shh-Browsing: settings migration failed', e); }
  createMenus();
  scheduleListChecks();
  try { await syncRules(); } catch (e) { console.warn('Shh-Browsing: rule sync failed', e); }
  await updateAllBadges();
}

chrome.runtime.onInstalled.addListener(init);
chrome.runtime.onStartup.addListener(init);

const reload = (tab) => { if (tab && tab.id != null && hostOf(tab.url || '')) chrome.tabs.reload(tab.id).catch(() => {}); };

// Toolbar click = chat on/off everywhere.
chrome.action.onClicked.addListener(async (tab) => {
  const { chatOff } = await getState();
  const next = !chatOff;
  await chrome.storage.sync.set({ chatOff: next });
  await syncRules();
  await updateAllBadges();
  if (!next) reload(tab);   // chat back ON: its scripts were blocked, reload so they can load
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const id = info.menuItemId;
  if (id === 'options') return chrome.runtime.openOptionsPage();

  if (id === 'ads' || id === 'annoy' || id === 'cookies') {
    const key = { ads: 'adsMode', annoy: 'annoyMode', cookies: 'cookieMode' }[id];
    const onVal = id === 'cookies' ? 'reject' : 'on';
    await chrome.storage.sync.set({ [key]: info.checked ? onVal : 'off' });
    await syncRules();
    reload(tab);
    return;
  }

  const host = hostOf(tab && tab.url || '');
  if (!host) return;
  const st = await getState();
  if (id === 'toggle-site') {
    await chrome.storage.sync.set({ allowlist: onList(host, st.allowlist) ? withoutHost(st.allowlist, host) : st.allowlist.concat(host) });
  } else if (id === 'pause-site') {
    await chrome.storage.sync.set({ pauselist: onList(host, st.pauselist) ? withoutHost(st.pauselist, host) : st.pauselist.concat(host) });
  } else if (id === 'cookie-site') {
    await chrome.storage.sync.set({ cookielist: onList(host, st.cookielist) ? withoutHost(st.cookielist, host) : st.cookielist.concat(host) });
    await updateAllBadges();
    reload(tab);
    return;
  } else return;
  await syncRules();
  await updateAllBadges();
  reload(tab);
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync') return;
  if (changes.customDomains || changes.allowlist || changes.pauselist || changes.adsMode || changes.annoyMode || changes.chatOff) {
    try { await syncRules(); } catch (e) { console.warn('Shh-Browsing: rule sync failed', e); }
  }
  await updateAllBadges();
});

chrome.tabs.onActivated.addListener(({ tabId }) => chrome.tabs.get(tabId, t => { if (!chrome.runtime.lastError) updateBadge(t); }));
chrome.tabs.onUpdated.addListener((_id, change, tab) => { if (change.url || change.status === 'loading') updateBadge(tab); });

// Options page: list status and "check now".
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg && msg.cmd === 'listStatus') {
    listState().then(s => reply(Object.assign({ configured: listsConfigured() }, s)));
    return true;
  }
  if (msg && msg.cmd === 'checkLists') {
    checkForListUpdate({ force: !!msg.force }).then(async r => { await syncRules(); reply(r); });
    return true;
  }
});
