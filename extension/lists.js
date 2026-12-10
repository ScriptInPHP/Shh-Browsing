// Self-updating ad/tracker lists.
// A GitHub Action rebuilds EasyList + EasyPrivacy + Peter Lowe weekly and publishes:
//   <LIST_BASE>meta.json   {"version": "2026-12-17T06:00:00Z", "rules": 15119, "file": "rules.json"}
//   <LIST_BASE>rules.json  [ {priority, action, condition}, ... ]   (no ids)
// This file checks meta.json once a day, and when there's a newer version it downloads the
// rules, validates them, and installs them as dynamic rules in ONE atomic call. If anything
// fails, whatever was working before keeps working. The rules bundled in the extension
// (easylist.json / easyprivacy.json) are the fallback until the first successful update.
//
// Only filter DATA is downloaded — never code — which is what Chrome Web Store policy allows.

const LIST_BASE = 'https://raw.githubusercontent.com/ScriptInPHP/Shh-Browsing/main/lists/';
const LIST_ID_START = 100000;          // dynamic rule ids for downloaded lists: 100000+
const LIST_MAX_RULES = 29000;          // Chrome allows 30,000 dynamic rules; leave room for ours
const LIST_CHECK_MINUTES = 24 * 60;
const BUNDLED_LIST_RULESETS = ['easylist', 'easyprivacy'];
const ALLOWED_ACTIONS = new Set(['block', 'allow', 'allowAllRequests']);
const ALLOWED_PRIORITIES = new Set([3, 4, 5]);   // must stay below "pause site" (10)

function listsConfigured() {
  return !LIST_BASE.includes('/__UNSET__/');
}

async function listState() {
  const s = await chrome.storage.local.get(['listVersion', 'listCount', 'listChecked', 'listError']);
  return { version: s.listVersion || null, count: s.listCount || 0, checked: s.listChecked || null, error: s.listError || null };
}

// Validate downloaded rules strictly; reject the whole download on any problem.
function validateRules(rules) {
  if (!Array.isArray(rules)) throw new Error('rules.json is not a list');
  if (rules.length === 0) throw new Error('rules.json is empty');
  if (rules.length > LIST_MAX_RULES) throw new Error(`too many rules (${rules.length})`);
  return rules.map((r, i) => {
    if (!r || typeof r !== 'object' || !r.action || !r.condition) throw new Error(`bad rule #${i}`);
    if (!ALLOWED_ACTIONS.has(r.action.type)) throw new Error(`rule #${i} has action ${r.action.type}`);
    if (!ALLOWED_PRIORITIES.has(r.priority)) throw new Error(`rule #${i} has priority ${r.priority}`);
    return { id: LIST_ID_START + i, priority: r.priority, action: { type: r.action.type }, condition: r.condition };
  });
}

async function currentListRuleIds() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  return rules.filter(r => r.id >= LIST_ID_START).map(r => r.id);
}

// Install (or remove) the cached downloaded rules to match the ads switch.
// Returns true if downloaded lists are active.
async function applyCachedLists(adsOn) {
  const { listRules } = await chrome.storage.local.get('listRules');
  const removeRuleIds = await currentListRuleIds();
  if (!adsOn || !Array.isArray(listRules) || !listRules.length) {
    if (removeRuleIds.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds });
    return false;
  }
  if (removeRuleIds.length === listRules.length) return true;   // already installed
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules: listRules });
  return true;
}

// Which bundled rulesets should be on: they're the fallback when no downloaded lists are active.
async function bundledListRulesetsWanted(adsOn) {
  if (!adsOn) return false;
  const { listRules } = await chrome.storage.local.get('listRules');
  return !(Array.isArray(listRules) && listRules.length);
}

async function checkForListUpdate({ force = false } = {}) {
  if (!listsConfigured()) return { status: 'not-configured' };
  const now = new Date().toISOString();
  try {
    const metaResp = await fetch(LIST_BASE + 'meta.json', { cache: 'no-store' });
    if (!metaResp.ok) throw new Error(`meta.json: HTTP ${metaResp.status}`);
    const meta = await metaResp.json();
    const st = await listState();
    if (!force && st.version && meta.version <= st.version) {
      await chrome.storage.local.set({ listChecked: now, listError: null });
      return { status: 'current', version: st.version };
    }
    const file = typeof meta.file === 'string' && /^[\w.-]+\.json$/.test(meta.file) ? meta.file : 'rules.json';
    const rulesResp = await fetch(LIST_BASE + file, { cache: 'no-store' });
    if (!rulesResp.ok) throw new Error(`${file}: HTTP ${rulesResp.status}`);
    const rules = validateRules(await rulesResp.json());

    const { adsMode } = await chrome.storage.sync.get('adsMode');
    const adsOn = adsMode !== 'off';
    if (adsOn) {
      // One atomic call: if Chrome rejects any rule, nothing changes.
      const removeRuleIds = await currentListRuleIds();
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules: rules });
      await chrome.declarativeNetRequest.updateEnabledRulesets({ disableRulesetIds: BUNDLED_LIST_RULESETS });
    }
    await chrome.storage.local.set({
      listRules: rules, listVersion: meta.version, listCount: rules.length, listChecked: now, listError: null
    });
    return { status: 'updated', version: meta.version, count: rules.length };
  } catch (e) {
    await chrome.storage.local.set({ listChecked: now, listError: String(e && e.message || e) });
    return { status: 'error', error: String(e && e.message || e) };
  }
}

function scheduleListChecks() {
  chrome.alarms.get('list-update', a => {
    if (!a) chrome.alarms.create('list-update', { delayInMinutes: 1, periodInMinutes: LIST_CHECK_MINUTES });
  });
}

chrome.alarms.onAlarm.addListener(a => { if (a.name === 'list-update') checkForListUpdate(); });
