// Every page: the year in the foot sets itself, and test copies say so.
for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

const testCopy = /\.nextblock-labs-site\.pages\.dev$/.test(location.hostname);
if (testCopy) {
  const strip = document.createElement('div');
  strip.className = 'test-strip';
  strip.setAttribute('role', 'region');
  strip.setAttribute('aria-label', 'Test version');
  strip.textContent = 'TEST VERSION';
  strip.style.cssText = 'position:fixed;z-index:999;top:0;left:0;right:0;height:26px;background:#ffd21f;color:#111;font:700 15px/26px system-ui,sans-serif;letter-spacing:.08em;text-align:center';
  document.body.style.paddingTop = '26px';
  document.body.prepend(strip);
  document.documentElement.classList.add('is-test');
}

// The menu on a phone: closes on Escape, on a press outside it and when a link is chosen.
const menu = document.querySelector('.menu');
if (menu) {
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  addEventListener('click', e => {
    if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false;
  });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });
}
