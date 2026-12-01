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
  const button = document.getElementById('load-featured');
  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/xMqeVr_QbT0?autoplay=1';
      frame.title = 'LowRezSolutions — Human Contradictions';
      frame.className = 'w-full h-full border-0';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      button.replaceWith(frame);
      frame.focus();
    }, { once: true });
  }
})();
