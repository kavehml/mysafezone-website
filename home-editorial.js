// Navigation only. Matching and analytics remain in their existing modules.
(() => {
  const menu = document.querySelector('.editorial-mobile-menu');
  if (!menu) return;
  menu.addEventListener('click', event => {
    if (event.target.closest('nav a, nav button')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
})();
