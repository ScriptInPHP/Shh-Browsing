"""Convert Adblock Plus–syntax network filters (EasyList, EasyPrivacy, Peter Lowe)
into Chrome declarativeNetRequest static rules.

Usage: convert_lists.py OUT.json LIST.txt [LIST.txt ...]
   or: from convert_lists import convert_files; rules = convert_files([paths])

Priorities (must fit the extension's scheme):
  3  block            4  @@ exception (allow)        5  $important block
  (chat 1, chat-site-allow 2, pause-site 10 live elsewhere)
Pure "||domain^" rules are merged into a few big requestDomains rules to save rule count.
Anything DNR can't express (cosmetic, regex, csp, redirect, removeparam, ...) is skipped.
"""
import json, re, sys

TYPE_MAP = {
    'script': ['script'], 'image': ['image'], 'stylesheet': ['stylesheet'], 'css': ['stylesheet'],
    'xmlhttprequest': ['xmlhttprequest'], 'xhr': ['xmlhttprequest'], 'subdocument': ['sub_frame'],
    'frame': ['sub_frame'], 'media': ['media'], 'font': ['font'], 'websocket': ['websocket'],
    'ping': ['ping'], 'beacon': ['ping'], 'other': ['other'], 'object': ['object'],
    'object-subrequest': ['object'],
}
ALL_SUB = ['script', 'image', 'stylesheet', 'xmlhttprequest', 'sub_frame', 'media', 'font',
           'websocket', 'ping', 'other', 'object']
IGNORABLE = {'important', 'match-case', 'third-party', '3p', '~third-party', '1p', 'first-party',
             '~first-party', 'popup', 'document', 'doc', 'all'}
DOMAIN_RE = re.compile(r'^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$')
PURE_DOMAIN = re.compile(r'^\|\|([a-z0-9.-]+)\^?$')

stats = {'skipped': 0, 'merged': 0, 'rules': 0}


def parse_domains(val):
    inc, exc = [], []
    for d in val.split('|'):
        d = d.strip().lower()
        neg = d.startswith('~')
        d = d.lstrip('~')
        if not DOMAIN_RE.match(d):          # skips "example.*" entities and regex domains
            continue
        (exc if neg else inc).append(d)
    return inc, exc


def convert(line):
    """Return ('merge', domain, thirdparty) | ('rule', dict, important) | None"""
    allow = line.startswith('@@')
    if allow:
        line = line[2:]
    pattern, opts = line, []
    if line.startswith('/') and re.search(r'[\\()\[\]{}?+]', line):
        return None                          # regex-looking rule: skip
    if '$' in line:
        pattern, _, optstr = line.rpartition('$')
        opts = [o.strip() for o in optstr.split(',') if o.strip()]
    if pattern.startswith('/') and pattern.endswith('/') and len(pattern) > 2:
        return None                          # regex rules: skip
    cond = {}
    types, excl_types = [], []
    third = None
    important = popup = document = False
    for o in opts:
        neg = o.startswith('~')
        key, _, val = o.lstrip('~').partition('=')
        key = key.lower()
        if key in TYPE_MAP:
            (excl_types if neg else types).extend(TYPE_MAP[key])
        elif key in ('third-party', '3p'):
            third = not neg
        elif key in ('first-party', '1p'):
            third = neg
        elif key == 'domain' or key == 'from':
            inc, exc = parse_domains(val)
            if not inc and not exc:
                return None
            if inc: cond['initiatorDomains'] = inc
            if exc: cond['excludedInitiatorDomains'] = exc
        elif key == 'match-case':
            cond['isUrlFilterCaseSensitive'] = True
        elif key == 'important':
            important = True
        elif key == 'popup':
            popup = True
        elif key in ('document', 'doc'):
            document = True
        elif key == 'all':
            pass
        else:
            return None                      # csp, redirect, removeparam, elemhide, etc.
    # Pure domain block with no options -> merge
    if not allow and not opts or (not allow and opts and set(o.lower() for o in opts) <= {'third-party', '3p'}):
        m = PURE_DOMAIN.match(pattern.lower())
        if m and DOMAIN_RE.match(m.group(1)):
            return ('merge', m.group(1), bool(opts))
    # urlFilter validity
    if not pattern or pattern in ('*', '|', '||'):
        if 'initiatorDomains' not in cond:
            return None
        pattern = '*'
    if pattern.startswith('||*'):
        pattern = pattern[2:]
    if not pattern.isascii() or '|' in pattern.strip('|'):
        return None
    if pattern != '*':
        cond['urlFilter'] = pattern
    if third is True: cond['domainType'] = 'thirdParty'
    if third is False: cond['domainType'] = 'firstParty'

    if allow and document:
        action = {'type': 'allowAllRequests'}
        cond['resourceTypes'] = ['main_frame', 'sub_frame']
        cond.pop('excludedResourceTypes', None)
    else:
        if document or popup:
            # Never block page loads (main_frame). Chrome can't tell an ad pop-up from a page
            # the user opened themselves (bookmark, typed URL, restored tab), so these rules
            # blocked real sites like ads.google.com. Pop-unders are still stopped because the
            # scripts that open them are blocked by the ordinary network rules.
            return None
        if types:
            cond['resourceTypes'] = sorted(set(types))
        elif excl_types:
            cond['excludedResourceTypes'] = sorted(set(excl_types) | {'main_frame'})
        else:
            cond['resourceTypes'] = ALL_SUB
        action = {'type': 'allow' if allow else 'block'}
    if 'urlFilter' not in cond and 'initiatorDomains' not in cond:
        return None                          # would match everything
    prio = 4 if allow else (5 if important else 3)
    return ('rule', {'priority': prio, 'action': action, 'condition': cond}, important)


def convert_files(paths):
    stats.update(skipped=0, merged=0, rules=0)
    merged_any, merged_3p = set(), set()
    rules, seen = [], set()
    for path in paths:
        for raw in open(path, encoding='utf-8', errors='ignore'):
            line = raw.strip()
            if not line or line.startswith(('!', '[')):
                continue
            if '#' in line and re.search(r'#[@?$%]?#|#\+js', line):
                continue                     # cosmetic / scriptlet rules
            r = convert(line)
            if r is None:
                stats['skipped'] += 1
                continue
            if r[0] == 'merge':
                (merged_3p if r[2] else merged_any).add(r[1])
                stats['merged'] += 1
                continue
            key = json.dumps(r[1], sort_keys=True)
            if key in seen:
                continue
            seen.add(key)
            rules.append(r[1])
    merged_3p -= merged_any
    final = []
    def chunks(s, n=2000):
        s = sorted(s)
        for i in range(0, len(s), n):
            yield s[i:i + n]
    for c in chunks(merged_any):
        final.append({'priority': 3, 'action': {'type': 'block'},
                      'condition': {'requestDomains': c, 'resourceTypes': ALL_SUB}})
    for c in chunks(merged_3p):
        final.append({'priority': 3, 'action': {'type': 'block'},
                      'condition': {'requestDomains': c, 'domainType': 'thirdParty', 'resourceTypes': ALL_SUB}})
    final.extend(rules)
    print(f"{len(final)} rules ({len(merged_any)+len(merged_3p)} merged domains, "
          f"{len(rules)} pattern rules), {stats['skipped']} lines skipped")
    return final


if __name__ == '__main__':
    out = convert_files(sys.argv[2:])
    for i, r in enumerate(out, 1):
        r['id'] = i
    json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
