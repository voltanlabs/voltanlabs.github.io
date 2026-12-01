/* VoltanLabs analytics: opt-in, disabled until configured. */
(() => {
  'use strict';
  const measurementId = 'G-5BPRKDMBR2'; // Set to the owner's GA4 web stream ID.
  if (!/^G-[A-Z0-9]+$/.test(measurementId) || !['voltanlabs.com','www.voltanlabs.com'].includes(location.hostname) || location.pathname.startsWith('/studio/')) return;
  const privacyBlocked = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const key = 'vl_analytics_consent_v1';
  let enabled = false;
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = value => { try { localStorage.setItem(key,value); } catch {} };
  function enable() {
    if (enabled || privacyBlocked) return;
    enabled = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false});
    window.gtag('event','page_view',{page_location:location.origin+location.pathname,page_referrer:document.referrer ? new URL(document.referrer).origin : '',page_title:document.title});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId;
    document.head.append(script);
  }
  function event(name, params) { if (enabled) window.gtag('event',name,params); }
  document.addEventListener('click', e => {
    const target = e.target.closest?.('[data-video-id],a[href]');
    if (!target) return;
    if (target.dataset.videoId && /^[A-Za-z0-9_-]{11}$/.test(target.dataset.videoId)) {
      event('music_select',{video_id:target.dataset.videoId,video_format:target.dataset.videoFormat==='short'?'short':'full'});
      return;
    }
    if (!target.href) return;
    const url = new URL(target.href,location.href);
    if (['youtube.com','www.youtube.com','youtu.be'].includes(url.hostname)) event('youtube_outbound',{source_page:location.pathname});
    else if (url.origin===location.origin && url.pathname==='/music.html' && location.pathname!==url.pathname) event('music_hub_open',{source_page:location.pathname});
  });
  const mount = document.createElement('div');
  mount.style.cssText='padding:12px;text-align:center;font:14px system-ui;color:inherit';
  const settings = document.createElement('button');
  settings.textContent='Analytics preferences';
  settings.style.cssText='text-decoration:underline;cursor:pointer';
  const panel = document.createElement('div');
  panel.hidden = read() !== null && !privacyBlocked;
  const description = document.createElement('p');
  description.textContent='Allow optional Google Analytics to help us understand website usage? Declining does not affect website features.';
  panel.append(description);
  if (privacyBlocked) description.textContent = 'Analytics disabled by your browser privacy preferences.';
  for (const [label,value] of [['Allow analytics','yes'],['Decline analytics','no']]) {
    const button = document.createElement('button');
    button.textContent=label;
    if (privacyBlocked && value==='yes') button.disabled=true;
    button.style.cssText='margin:8px;padding:8px;border:1px solid currentColor;border-radius:6px;cursor:pointer';
    button.addEventListener('click',()=>{save(value);if(value==='no'&&enabled){window['ga-disable-'+measurementId]=true;location.reload();return;}if(value==='yes')enable();panel.hidden=true;});
    panel.append(button);
  }
  settings.addEventListener('click',()=>{panel.hidden=!panel.hidden;});
  mount.append(settings,panel);
  mount.id = 'vl-analytics-preferences';
  document.body.append(mount);
  if(read()==='yes')enable();
})();
