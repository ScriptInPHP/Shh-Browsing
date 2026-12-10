import json
# Whole-domain blocks (only when loaded as a third party, so the vendors' own sites still work)
domains = ["intercom.io","intercomcdn.com","intercomassets.com","drift.com","driftt.com","driftcdn.com",
 "zopim.com","zopim.io","tawk.to","livechatinc.com","crisp.chat","tidio.co","tidiochat.com","olark.com",
 "freshchat.com","usemessages.com","smartsupp.com","smartsuppchat.com","smartsuppcdn.com","jivosite.com",
 "jivochat.com","lpsnmedia.net","liveperson.net","chatra.io","purechat.com","ada.support","qualified.com",
 "gorgias.chat","kustomerapp.com","userlike.com","userlike-cdn-widgets.s3-eu-west-1.amazonaws.com",
 "chaport.com","getbreakout.ai","reamaze.com","reamaze.io","comm100.com","comm100.io","kommunicate.io","helpcrunch.com",
 "getgist.com","landbot.io","trengo.eu","zohopublic.com"]
# Narrower URL patterns for vendors whose domains also serve non-chat content
filters = ["||static.zdassets.com/ekr/","||ekr.zdassets.com^","||widget-mediator.zopim.com^",
 "||api.hubspot.com/livechat-public","||app.hubspot.com/conversations-visitor",
 "||widget.freshworks.com^","||salesiq.zoho.com^","||salesiq.zoho.eu^","||beacon-v2.helpscout.net^",
 "xfbml.customerchat.js","||service.force.com/embeddedservice","||connect.podium.com^",
 "||cdn.gladly.com/chat-sdk","||chat-assets.frontapp.com^","||cdn.botpress.cloud^","||cdn.voiceflow.com/widget",
 "||www.chatbase.co/embed","||static.widget.trengo.eu^","||js.hubspot.com/web-interactives-embed.js","hs-web-interactive-"]
types = ["script","sub_frame","xmlhttprequest","websocket","stylesheet","image","font","media","other"]
rules=[{"id":1,"priority":1,"action":{"type":"block"},
        "condition":{"requestDomains":domains,"domainType":"thirdParty","resourceTypes":types}}]
for i,f in enumerate(filters, start=2):
    rules.append({"id":i,"priority":1,"action":{"type":"block"},"condition":{"urlFilter":f,"resourceTypes":types}})
json.dump(rules, open("rules.json","w"), indent=2)
print(len(rules),"rules")
