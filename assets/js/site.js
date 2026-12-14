/* Menu toggle, Escape-to-close with focus return, header hairline on scroll. No dependencies. */

/* Preview builds only: add ?slots to any address to label every image slot (?slots=off turns it off). */
(function () {
  var root = document.documentElement;
  if (!root.hasAttribute('data-slots-enabled')) return;
  try {
    var q = location.search;
    if (/[?&]slots=off/.test(q)) sessionStorage.removeItem('ff-slots');
    else if (/[?&]slots/.test(q)) sessionStorage.setItem('ff-slots', '1');
    if (sessionStorage.getItem('ff-slots') === '1') root.classList.add('show-slots');
  } catch (err) {}
})();

(function () {
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!header) return;

  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (!toggle || !nav) return;
  var desktop = window.matchMedia('(min-width: 1200px)');

  function setOpen(open, returnFocus) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    if (!open && returnFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true', false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
  });
  document.addEventListener('click', function (e) {
    if (toggle.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) setOpen(false, false);
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false, false);
  });
  var reset = function () { if (desktop.matches) setOpen(false, false); };
  if (desktop.addEventListener) desktop.addEventListener('change', reset); else desktop.addListener(reset);
})();
