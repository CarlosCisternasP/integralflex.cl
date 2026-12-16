// Menú compartido, sin estilos inline ni panel superpuesto.
(() => {
  const header = document.querySelector('.ifx-site-header');
  const toggle = header?.querySelector('.ifx-menu-toggle');
  const nav = header?.querySelector('#ifx-main-nav');
  if (!toggle || !nav) return;
  const mobile = window.matchMedia('(max-width: 760px)');
  function setOpen(open) {
    header.toggleAttribute('data-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => setOpen(!header.hasAttribute('data-menu-open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobile.matches) {
      setOpen(false);
      toggle.focus({preventScroll:true});
    }
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.hasAttribute('data-menu-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
  header.setAttribute('data-menu-ready', '');
})();
