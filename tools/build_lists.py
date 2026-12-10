"""Download EasyList, EasyPrivacy and Peter Lowe's list, convert them to Chrome
declarativeNetRequest rules, and publish lists/rules.json + lists/meta.json.
Also refreshes the fallback copies bundled in the extension (extension/easylist.json,
extension/easyprivacy.json) so a fresh install starts with recent lists.

Run by .github/workflows/update-lists.yml every week. The extension checks meta.json daily.
Refuses to publish if the result looks broken, so a bad upstream day can't ship empty lists.
"""
import datetime, hashlib, json, os, sys, tempfile, urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from convert_lists import convert_files

SOURCES = {
    'easylist.txt': 'https://easylist.to/easylist/easylist.txt',
    'easyprivacy.txt': 'https://easylist.to/easylist/easyprivacy.txt',
    'peterlowe.txt': 'https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&showintro=0&mimetype=plaintext',
}
MIN_RULES, MAX_RULES = 5000, 29000
ROOT = os.path.join(os.path.dirname(__file__), '..', 'lists')
EXT = os.path.join(os.path.dirname(__file__), '..', 'extension')

def main():
    tmp = tempfile.mkdtemp()
    paths = []
    for name, url in SOURCES.items():
        path = os.path.join(tmp, name)
        req = urllib.request.Request(url, headers={'User-Agent': 'chat-toggle-list-builder'})
        with urllib.request.urlopen(req, timeout=60) as r, open(path, 'wb') as f:
            f.write(r.read())
        size = os.path.getsize(path)
        print(f'{name}: {size:,} bytes')
        if size < 20000:
            sys.exit(f'{name} is suspiciously small; not publishing')
        paths.append(path)

    # Bundled fallback rulesets (static, need ids). EasyList alone; EasyPrivacy + Peter Lowe.
    for name, srcs in (('easylist.json', paths[:1]), ('easyprivacy.json', paths[1:])):
        bundled = convert_files(srcs)
        for i, r in enumerate(bundled, 1):
            r['id'] = i
        with open(os.path.join(EXT, name), 'w') as f:
            json.dump(bundled, f, separators=(',', ':'))

    rules = convert_files(paths)
    if not (MIN_RULES <= len(rules) <= MAX_RULES):
        sys.exit(f'{len(rules)} rules is outside {MIN_RULES}-{MAX_RULES}; not publishing')
    for r in rules:
        r.pop('id', None)
    body = json.dumps(rules, separators=(',', ':'))

    os.makedirs(ROOT, exist_ok=True)
    rules_path, meta_path = os.path.join(ROOT, 'rules.json'), os.path.join(ROOT, 'meta.json')
    new_hash = hashlib.sha256(body.encode()).hexdigest()
    if os.path.exists(rules_path) and hashlib.sha256(open(rules_path, 'rb').read()).hexdigest() == new_hash:
        print('No changes since last build.')
        return
    with open(rules_path, 'w') as f:
        f.write(body)
    version = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    with open(meta_path, 'w') as f:
        json.dump({'version': version, 'rules': len(rules), 'file': 'rules.json', 'sha256': new_hash}, f, indent=1)
    print(f'Published {len(rules):,} rules, version {version}')

if __name__ == '__main__':
    main()
