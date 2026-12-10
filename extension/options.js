const $ = id => document.getElementById(id);

function renderList(ulId, key, list) {
  const ul = $(ulId);
  ul.innerHTML = '';
  if (!list.length) { ul.innerHTML = '<li><em>None</em></li>'; return; }
  list.forEach(d => {
    const li = document.createElement('li');
    li.textContent = d;
    const b = document.createElement('button');
    b.textContent = 'Remove';
    b.onclick = async () => {
      const cur = (await chrome.storage.sync.get(key))[key] || [];
      const next = cur.filter(x => x !== d);
      await chrome.storage.sync.set({ [key]: next });
      renderList(ulId, key, next);
    };
    li.appendChild(b);
    ul.appendChild(li);
  });
}

chrome.storage.sync.get(['allowlist', 'pauselist', 'customSelectors', 'customDomains', 'cookieMode', 'adsMode', 'annoyMode'], s => {
  $('ads').checked = s.adsMode !== 'off';
  $('annoy').checked = s.annoyMode !== 'off';
  $('cookies').checked = s.cookieMode !== 'off';
  renderList('allow', 'allowlist', s.allowlist || []);
  renderList('pause', 'pauselist', s.pauselist || []);
  $('selectors').value = s.customSelectors || '';
  $('domains').value = s.customDomains || '';
});

$('ads').onchange = e => chrome.storage.sync.set({ adsMode: e.target.checked ? 'on' : 'off' });
$('annoy').onchange = e => chrome.storage.sync.set({ annoyMode: e.target.checked ? 'on' : 'off' });
$('cookies').onchange = e => chrome.storage.sync.set({ cookieMode: e.target.checked ? 'reject' : 'off' });

$('save').onclick = async () => {
  const domains = $('domains').value.split('\n').map(d => d.trim().toLowerCase()
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean);
  await chrome.storage.sync.set({ customSelectors: $('selectors').value, customDomains: domains.join('\n') });
  $('domains').value = domains.join('\n');
  $('status').textContent = 'Saved. Reload open pages to apply.';
  setTimeout(() => $('status').textContent = '', 3000);
};

function showListStatus() {
  chrome.runtime.sendMessage({ cmd: 'listStatus' }, s => {
    if (!s) return;
    const when = d => d ? new Date(d).toLocaleString() : 'never';
    let t;
    if (!s.configured) t = 'Using the lists built into this version (automatic updates not set up yet).';
    else if (s.version) t = `Using downloaded lists from ${when(s.version)} (${s.count.toLocaleString()} rules). Last checked ${when(s.checked)}.`;
    else t = `Using the lists built into this version. Last checked for updates ${when(s.checked)}.`;
    if (s.error) t += ` Last check failed: ${s.error}`;
    $('liststatus').textContent = t;
  });
}
showListStatus();
$('checklists').onclick = () => {
  $('liststatus2').textContent = ' Checking…';
  chrome.runtime.sendMessage({ cmd: 'checkLists' }, r => {
    const msg = !r ? '' : r.status === 'updated' ? ` Updated to ${r.count.toLocaleString()} rules.`
      : r.status === 'current' ? ' Already up to date.'
      : r.status === 'not-configured' ? ' Automatic updates not set up yet.'
      : ` Failed: ${r.error}`;
    $('liststatus2').textContent = msg;
    showListStatus();
  });
};
