# Analytics setup — phase 1
Status: production measurement ID configured (G-5BPRKDMBR2); live consent and GA4 receipt tests pending.
1. Create free GA4 property and web stream for https://voltanlabs.com at https://analytics.google.com/.
2. Copy G- measurement ID; no password or secret needed. Set measurementId in assets/analytics.js.
3. Disable enhanced measurement (to avoid automatic URL/search collection), Google signals and ads personalization in property settings. Review privacy disclosure and consent requirements before activation.
4. Test opt-in, decline, withdrawal, page_view, music_select, youtube_outbound, music_hub_open in GA4 Realtime/DebugView and browser network. Music selection is not playback or a YouTube view. YouTube Studio remains authoritative for views/watch time.
5. Verify Search Console domain property via Porkbun DNS TXT at https://search.google.com/search-console/. Inspect existing sitemap before submitting; do not replace DNS records.
Scope: pages using assets/includes.js, excluding /studio/; audit remaining pages before expanding. No analytics calls before consent. No search terms, account IDs or full query strings intentionally collected. GA4 may collect device/network metadata. No paid services.
