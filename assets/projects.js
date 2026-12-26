(() => {
  const gallery = document.querySelector('.projects-gallery');
  if (!gallery) return;
  const track = gallery.querySelector('.project-track');
  const cards = [...track.children];
  const controls = gallery.querySelector('.project-controls');
  const count = controls.querySelector('.project-count');
  const playback = controls.querySelector('.project-playback');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = window.gsap;
  let position = 0;
  let visibleCards = 1;
  let stride = 1;
  let timer;
  let tween;
  let visible = false;
  let paused = false;
  let touching = false;

  function schedule() {
    clearTimeout(timer);
    if (visible && !paused && !touching && !reduce.matches && !document.hidden) {
      timer = setTimeout(() => move(1, false), 3000);
    }
  }

  function updateCount() {
    const start = Math.round(track.scrollLeft / stride);
    const last = Math.min(start + visibleCards, cards.length);
    const range = visibleCards > 1 ? (start + 1) + '–' + last : String(last);
    count.textContent = range + ' / ' + cards.length;
    if (!tween) position = start;
  }

  function stopMoving() {
    tween?.kill();
    tween = null;
    track.classList.remove('is-moving');
    updateCount();
  }

  function move(step, manual = true) {
    clearTimeout(timer);
    const last = cards.length - visibleCards;
    const next = (position + step + last + 1) % (last + 1);
    stopMoving();
    position = next;
    count.setAttribute('aria-live', manual ? 'polite' : 'off');
    const target = Math.min(next * stride, track.scrollWidth - track.clientWidth);
    if (motion && !reduce.matches) {
      track.classList.add('is-moving');
      tween = motion.to(track, {
        scrollLeft: target, duration: .45, ease: 'power2.inOut',
        onComplete() { tween = null; track.classList.remove('is-moving'); updateCount(); schedule(); }
      });
    } else {
      track.scrollLeft = target;
      updateCount();
      schedule();
    }
  }

  function measure() {
    stopMoving();
    stride = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    visibleCards = Math.max(1, Math.round((track.clientWidth + parseFloat(getComputedStyle(track).gap)) / stride));
    updateCount();
  }

  function updatePlayback() {
    playback.hidden = reduce.matches;
    const label = paused ? 'Продолжить автопоказ' : 'Приостановить автопоказ';
    playback.textContent = paused ? '▷' : 'Ⅱ';
    playback.setAttribute('aria-label', label);
    playback.title = label;
    schedule();
  }

  if (cards.length < 2) return;
  track.classList.add('project-track--ready');
  controls.hidden = false;
  measure();
  updatePlayback();
  playback.addEventListener('click', () => { paused = !paused; updatePlayback(); });
  controls.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => move(Number(button.dataset.step)));
  });
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('scroll', () => {
    if (!tween) { updateCount(); schedule(); }
  }, {passive: true});
  track.addEventListener('pointerdown', () => { touching = true; stopMoving(); schedule(); });
  function release() { if (touching) { touching = false; schedule(); } }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  track.addEventListener('wheel', () => { if (tween) stopMoving(); }, {passive: true});
  new ResizeObserver(measure).observe(track);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold: .3}).observe(track);
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', () => { stopMoving(); updatePlayback(); });

  if (motion && window.ScrollTrigger) {
    motion.registerPlugin(window.ScrollTrigger);
    motion.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      motion.from([gallery.querySelector('.projects-heading'), track], {
        opacity: 0, y: 14, stagger: .1, duration: .5, ease: 'power2.out', clearProps: 'transform,opacity',
        scrollTrigger: {trigger: gallery, start: 'clamp(top 90%)', once: true}
      });
    });
    document.fonts.ready.then(() => window.ScrollTrigger.refresh());
    document.addEventListener('toggle', () => window.ScrollTrigger.refresh(), true);
  }
})();
