/* Native scrolling; no automatic rotation. */
(() => {
 for (const button of document.querySelectorAll('[data-rail]')) {
  const rail = document.getElementById(button.dataset.rail);
  if (!rail) continue;
  button.addEventListener('click', () => {
   const card = rail.firstElementChild;
   if (!card) return;
   rail.scrollBy({left: Number(button.dataset.direction) * (card.getBoundingClientRect().width + 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  });
 }
})();
