/* Music hub: progressive enhancement for catalog search and consent-based video loading. */
(() => {
  const search = document.getElementById('track-search');
  const list = document.getElementById('track-list');
  const count = document.getElementById('track-count');
  if (search && list && count) {
    const tracks = Array.from(list.querySelectorAll('li'));
    const filter = () => {
      const query = search.value.trim().toLowerCase();
      let visible = 0;
      for (const track of tracks) {
        const title = track.querySelector('.flex-1').textContent.toLowerCase();
        track.hidden = !title.includes(query);
        if (!track.hidden) visible++;
      }
      count.textContent = visible + ' of ' + tracks.length + ' tracks' + (visible ? '' : ' — try another search.');
    };
    search.addEventListener('input', filter);
    document.getElementById('music-search').hidden = false;
    filter();
  }
  // One player owns playback. Add confirmed video IDs to track links using data-video-id.
  const player = document.getElementById('music-player');
  const frameHost = document.getElementById('player-frame');
  const status = document.getElementById('player-status');
  const link = document.getElementById('player-youtube');
  const close = document.getElementById('player-close');
  let previousControl = null;
  if (!player || !frameHost || !status || !link || !close) return;
  for (const control of document.querySelectorAll('[data-video-id]')) {
    const id = control.dataset.videoId;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) continue;
    control.hidden = false;
    control.addEventListener('click', event => {
      event.preventDefault();
      previousControl = control;
      const title = control.dataset.videoTitle || 'LowRezSolutions';
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id;
      frame.title = title;
      frame.className = 'w-full h-full border-0';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frameHost.className = control.dataset.videoFormat === 'short'
        ? 'mx-auto w-full max-w-[270px] aspect-[9/16] bg-black'
        : 'mx-auto w-full max-w-2xl aspect-video bg-black';
      frameHost.replaceChildren(frame);
      status.textContent = title + ' — press play in the YouTube player.';
      link.href = 'https://www.youtube.com/watch?v=' + id;
      player.hidden = false;
      player.scrollIntoView({block: 'nearest'});
      close.focus({preventScroll: true});
    });
  }
  close.addEventListener('click', () => {
    frameHost.replaceChildren();
    player.hidden = true;
    if (previousControl) previousControl.focus();
  });
})();
