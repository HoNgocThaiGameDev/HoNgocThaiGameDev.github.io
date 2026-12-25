// Screenshot slider. Swipe and keyboard scrolling are native; this adds buttons, dots, mouse drag and a large view.
const zoom = document.createElement('dialog');
zoom.className = 'zoom';
zoom.setAttribute('aria-label', 'Large screenshot');
zoom.innerHTML = '<img alt=""><button aria-label="Close">&times;</button>';
zoom.onclick = () => zoom.close();
document.body.append(zoom);

for (const box of document.querySelectorAll('.slider')) {
  const track = box.querySelector('.track');
  const slides = [...track.children];
  const dots = [...box.querySelectorAll('.dots button')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const offset = s => s.offsetLeft + s.offsetWidth / 2 - track.clientWidth / 2;
  const nearest = () => slides.reduce((best, s, i) =>
    Math.abs(offset(s) - track.scrollLeft) < Math.abs(offset(slides[best]) - track.scrollLeft) ? i : best, 0);
  const go = (i, jump) => track.scrollTo({
    left: offset(slides[(i + slides.length) % slides.length]),
    behavior: jump || calm.matches ? 'instant' : 'smooth'
  });

  let now = Math.floor((slides.length - 1) / 2);
  const mark = () => {
    now = nearest();
    slides.forEach((s, i) => s.classList.toggle('on', i === now));
    dots.forEach((d, i) => i === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
  };
  box.querySelectorAll('[hidden]').forEach(el => el.hidden = false);
  box.querySelector('.prev').onclick = () => go(now - 1);
  box.querySelector('.after').onclick = () => go(now + 1);
  dots.forEach((d, i) => d.onclick = () => go(i));
  track.addEventListener('scroll', mark, { passive: true });
  new ResizeObserver(() => go(now, true)).observe(track);

  const show = () => {
    const pic = slides[now].querySelector('img');
    Object.assign(zoom.firstChild, { src: pic.src, alt: pic.alt });
    zoom.showModal();
  };
  let dragged = false;
  track.addEventListener('click', ev => {
    if (dragged) return;
    const i = slides.findIndex(s => { const r = s.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right; });
    if (i === now) show(); else if (i >= 0) go(i);
  });
  track.addEventListener('keydown', ev => { if (ev.key === 'Enter') show(); });

  let from = null, start = 0;
  track.addEventListener('pointerdown', ev => {
    if (ev.pointerType !== 'mouse' || ev.button) return;
    from = ev.clientX; start = track.scrollLeft; dragged = false;
    track.setPointerCapture(ev.pointerId);
    track.classList.add('drag');
  });
  track.addEventListener('pointermove', ev => { if (from !== null) track.scrollLeft = start + from - ev.clientX; });
  const drop = ev => {
    if (from === null) return;
    const moved = from - ev.clientX, first = slides.reduce((b, s, i) =>
      Math.abs(offset(s) - start) < Math.abs(offset(slides[b]) - start) ? i : b, 0);
    from = null;
    dragged = Math.abs(moved) > 6;
    if (!dragged) { track.classList.remove('drag'); return; }
    let to = nearest();
    if (to === first && Math.abs(moved) > 40) to = Math.max(0, Math.min(slides.length - 1, first + Math.sign(moved)));
    go(to);
    // Snapping comes back once the glide is over, otherwise it would cut the glide short.
    setTimeout(() => track.classList.remove('drag'), 500);
  };
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);
}
