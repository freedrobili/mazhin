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
