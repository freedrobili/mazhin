const menu = document.querySelector('.nav-small');
menu?.addEventListener('click', event => {
  if (event.target.closest('a')) menu.open = false;
});
menu?.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

if (location.protocol === 'file:' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('m-enter-done');
  const heading = document.querySelector('.hero[data-enter] h1');
  heading?.animate(
    [{ opacity: 0.4, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' }
  );
}

const partners = document.querySelector('.partners');
if (partners) {
  const playback = partners.querySelector('.partners-playback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = [...partners.querySelectorAll('.partners-strip')].map(strip => {
    const list = strip.querySelector('.partners-logos');
    const reverse = strip.closest('.partners-category--suppliers') !== null;
    const logos = [...list.children];
    // Two equal runs make the loop seamless. Only the original is read aloud.
    for (const logo of logos) {
      const copy = logo.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      list.append(copy);
    }

    let motion;
    function stop() {
      if (!motion) return;
      const offset = strip.getBoundingClientRect().left - list.getBoundingClientRect().left;
      motion.cancel();
      motion = null;
      strip.scrollLeft = offset;
    }

    function start() {
      const distance = list.offsetWidth / 2;
      const offset = strip.scrollLeft % distance;
      strip.scrollLeft = 0;
      const duration = logos.length * 6000;
      motion = list.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
        { duration, iterations: Infinity, direction: reverse ? 'reverse' : 'normal' }
      );
      motion.currentTime = (reverse ? 1 - offset / distance : offset / distance) * duration;
    }

    return { strip, start, stop };
  });

  let paused = false;
  function syncPlayback() {
    const stopped = paused || reducedMotion.matches;
    playback.hidden = reducedMotion.matches;
    playback.classList.toggle('is-paused', stopped);
    const label = stopped ? 'Продолжить движение логотипов' : 'Приостановить движение логотипов';
    playback.setAttribute('aria-label', label);
    playback.title = label;
    for (const row of rows) {
      if (stopped) row.stop();
      else row.start();
    }
  }

  function pause() {
    if (paused || reducedMotion.matches) return;
    paused = true;
    syncPlayback();
  }

  for (const { strip } of rows) {
    strip.addEventListener('pointerdown', pause);
    strip.addEventListener('focus', pause);
    strip.addEventListener('wheel', event => { if (event.deltaX) pause(); }, { passive: true });
  }
  playback.addEventListener('click', () => {
    paused = !paused;
    syncPlayback();
  });
  reducedMotion.addEventListener('change', syncPlayback);
  syncPlayback();
}

// Open the requested partnership before scrolling below the fixed header.
function showPartnerProgram() {
  const program = document.getElementById(location.hash.slice(1));
  if (!program?.matches('.coop-list details')) return;
  program.open = true;
  program.scrollIntoView({ block: 'start' });
}

window.addEventListener('hashchange', showPartnerProgram);
showPartnerProgram();
