"""Builds ads.json (ads & trackers) and annoyances.json (popups) DNR rulesets.
Priorities: chat block 1 < chat site-allow 2 < ads/annoyance blocks 3 < pause-site 10.
"""
import json, sys

TYPES = ["script", "sub_frame", "xmlhttprequest", "websocket", "stylesheet", "image",
         "font", "media", "ping", "other"]

test_hosts = [l.strip() for l in open(sys.argv[1]) if l.strip()]

# Real-world ad networks and trackers beyond the test list (third-party only).
extra_ad_domains = [
    # Google ads (not Google Tag Manager: too many sites depend on it working)
    "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com",
    # Exchanges / SSPs / DSPs
    "adnxs.com", "criteo.com", "criteo.net", "amazon-adsystem.com", "adsrvr.org", "rubiconproject.com",
    "pubmatic.com", "openx.net", "casalemedia.com", "indexww.com", "3lift.com", "sharethrough.com",
    "smartadserver.com", "teads.tv", "adform.net", "bidswitch.net", "contextweb.com", "lijit.com",
    "gumgum.com", "yieldmo.com", "media.net", "adcolony.com", "unityads.unity3d.com", "applovin.com",
    "moatads.com", "adsafeprotected.com", "doubleverify.com", "33across.com", "onetag-sys.com",
    "sonobi.com", "triplelift.com", "smaato.net", "inmobi.com", "adkernel.com", "districtm.io",
    # Content-recommendation ad widgets
    "taboola.com", "outbrain.com", "revcontent.com", "mgid.com", "zergnet.com",
    # Recipe/blog ad managers (sticky ads + autoplay video)
    "mediavine.com", "adthrive.com", "ezoic.net", "ezojs.com", "ezodn.com", "freestar.io",
    "pub.network", "monumetric.com", "adsupply.com",
    # Pop-under networks
    "popads.net", "popcash.net", "propellerads.com", "adsterra.com", "exoclick.com", "hilltopads.net",
    # Data brokers / ID syncs
    "demdex.net", "everesttech.net", "krxd.net", "bluekai.com", "exelator.com", "rlcdn.com",
    "agkn.com", "mathtag.com", "crwdcntrl.net", "tapad.com", "adsymptotic.com", "id5-sync.com",
    "liadm.com", "omtrdc.net", "2o7.net", "quantserve.com", "quantcount.com", "scorecardresearch.com",
    # Session-recording / heatmap analytics
    "hotjar.com", "hotjar.io", "mouseflow.com", "luckyorange.com", "luckyorange.net", "fullstory.com",
    "clarity.ms", "crazyegg.com", "inspectlet.com", "smartlook.com", "heapanalytics.com",
    "freshmarketer.com", "contentsquare.net", "quantummetric.com", "logrocket.io", "logrocket.com",
    # Analytics / error / perf trackers
    "google-analytics.com", "googleanalytics.com", "bugsnag.com", "sentry-cdn.com", "getsentry.com",
    "nr-data.net", "stats.wp.com",
    # Social trackers (pixels only, not the social sites themselves)
    "ads-twitter.com", "ads.linkedin.com", "ads.pinterest.com", "ct.pinterest.com", "trk.pinterest.com",
    "log.pinterest.com", "events.reddit.com", "events.redditmedia.com", "alb.reddit.com",
    "analytics.tiktok.com", "ads.tiktok.com", "tr.snapchat.com", "sc-static.net",
    "pixel.facebook.com", "an.facebook.com", "bat.bing.com", "q.quora.com",
    # Gaps found with the 482-host test (2026-12-10)
    "advertising-api-eu.amazon.com", "advertising-api.amazon.com", "ads.microsoft.com", "c.bing.com",
    "liftoff.io", "api.fyber.com", "ironsource.mobi", "pangleglobal.com", "pangle.io",
    "advertising.yandex.ru", "udc.yahoo.com", "advertising.yahoo.com",
    "posthog.com", "rudderstack.com", "snowplowanalytics.com", "fingerprintjs.com", "bnc.lt",
    "kochava.com", "braze.com", "a.klaviyo.com", "cdn.dynamicyield.com", "fwmrm.net",
    "tr.facebook.com", "ads-api.x.com", "ads.x.com", "analytics.x.com", "analytics.twitter.com",
    "pixel.quora.com", "qevents.quora.com", "d.reddit.com", "ads.vk.com", "mon.tiktokv.com",
    "widgets.pinterest.com", "advertising.apple.com", "xp.apple.com", "ads.huawei.com",
    "ngfts.lge.com", "smartclip.com", "settings-win.data.microsoft.com",
    "vortex-win.data.microsoft.com", "watson.telemetry.microsoft.com",
    "browser.events.data.msn.com", "browser.events.data.microsoft.com",
    "device-metrics-us.amazon.com", "device-metrics-us-2.amazon.com", "mads-eu.amazon.com",
    "mads.amazon.com", "ads.roku.com",
]

ad_url_filters = [
    "||connect.facebook.net^*/fbevents.js",          # Facebook pixel (keeps FB login/embeds working)
    "||connect.facebook.net/signals/",
    "||snap.licdn.com/li.lms-analytics/",            # LinkedIn Insight tag
    "||www.redditstatic.com/ads/",                   # Reddit pixel
    "||googletagmanager.com/gtag/js",                # gtag loader for GA/Ads (GTM container itself left alone)
    "||www.google.com/pagead/",
    "||www.google.com/adsense/",
    "||youtube.com/pagead/",
    "||ads.youtube.com^",
    "/pagead.js",                                    # classic ad-script names (and the test's decoys)
    "/widget/ads.",
    # Pop-under scripts (often self-hosted WordPress plugins, so domain lists miss them)
    "/wp-content/plugins/ultimate-popunder/",
    "/wp-content/plugins/popunder",
    "/wp-content/plugins/wp-popunder",
    "/popunder.js",
    "/popunder.min.js",
    "/pop-under.js",
    "/popunder/",
]

annoy_domains = [
    # Email / SMS signup popups
    "privy.com", "justuno.com", "omappapi.com", "optinmonster.com", "wisepops.com", "wisepops.net",
    "sumo.com", "attn.tv", "attentivemobile.com", "sleeknote.com", "poptin.com", "popt.in",
    "mailmunch.co", "getsitecontrol.com", "optimonk.com", "hellobar.com", "convertflow.co",
    "hsleadflows.net", "wheelio-app.com", "spin-a-sale.com",
    # Survey / feedback pop-ins
    "siteintercept.qualtrics.com", "kampyle.com", "usabilla.com", "foresee.com", "survicate.com",
    "surveymonkey.com", "qualaroo.com", "hotjar.com", "hotjar.io", "feedbackify.com", "iperceptions.com",
    # Push-notification prompts
    "onesignal.com", "pushengage.com", "aimtell.com", "izooto.com", "webpushr.com", "subscribers.com",
    "pushowl.com", "pushcrew.com", "cleverpush.com", "notix.io", "sendpulse.com", "truepush.com",
    "gravitec.net", "pushalert.co",
    # Autoplay / floating video ad players
    "connatix.com", "primis.tech", "anyclip.com", "ex.co", "aniview.com", "vidazoo.com",
    "playbuzz.com", "springserve.com", "jwpltx.com", "vidoomy.com", "vi.ai", "spotxchange.com",
]
annoy_url_filters = [
    "||static.klaviyo.com/onsite/js/",               # Klaviyo popup forms
    "||chimpstatic.com/mcjs-connected/",             # Mailchimp site popups
    "||widget.surveymonkey.com^",
]

def domain_rule(rid, domains):
    return {"id": rid, "priority": 3, "action": {"type": "block"},
            "condition": {"requestDomains": sorted(set(domains)), "domainType": "thirdParty",
                          "resourceTypes": TYPES}}

def filter_rules(start, filters):
    return [{"id": start + i, "priority": 3, "action": {"type": "block"},
             "condition": {"urlFilter": f, "resourceTypes": TYPES}} for i, f in enumerate(filters)]

ads = [domain_rule(1, test_hosts + extra_ad_domains)] + filter_rules(2, ad_url_filters)
ann = [domain_rule(1, annoy_domains)] + filter_rules(2, annoy_url_filters)
json.dump(ads, open("ads.json", "w"), indent=1)
json.dump(ann, open("annoyances.json", "w"), indent=1)
print(len(ads[0]["condition"]["requestDomains"]), "ad domains,", len(ads) - 1, "ad url rules;",
      len(ann[0]["condition"]["requestDomains"]), "popup domains,", len(ann) - 1, "popup url rules")
