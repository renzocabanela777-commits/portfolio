// Entrada del hero: arranca cuando cargan las fuentes (o a los 1,2 s como máximo)
const start = () => requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));
Promise.race([
  document.fonts ? document.fonts.ready : Promise.resolve(),
  new Promise((r) => setTimeout(r, 1200)),
]).then(start);

// Botón "Copiar" del email
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copiado';
      btn.classList.add('is-done');
    } catch {
      btn.textContent = 'No se pudo copiar';
    }
    setTimeout(() => { btn.textContent = 'Copiar'; btn.classList.remove('is-done'); }, 2000);
  });
});

// Desplazamiento animado al tocar un link interno (menú, "Ver proyectos", "Volver arriba")
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let scrollAnim = null;

function scrollToY(targetY) {
  const startY = window.scrollY;
  const distance = targetY - startY;
  // más lejos, un poco más de tiempo (entre 0,6 y 1,2 s)
  const duration = Math.min(1200, Math.max(600, Math.abs(distance) * 0.35));
  const startTime = performance.now();
  cancelAnimationFrame(scrollAnim);

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, startY + distance * easeInOutCubic(t));
    if (t < 1) scrollAnim = requestAnimationFrame(step);
    else window.dispatchEvent(new Event('scroll')); // asegura que el menú marque la sección final
  };
  scrollAnim = requestAnimationFrame(step);
}

// Si la persona usa la rueda o toca la pantalla, se corta la animación
['wheel', 'touchstart', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, () => cancelAnimationFrame(scrollAnim), { passive: true })
);

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    const target = id === '#top' ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();

    // se descuenta el alto del menú fijo
    const navH = document.querySelector('.topbar').offsetHeight;
    const y = id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - navH + 1;
    if (reduceMotion.matches) window.scrollTo(0, y);
    else scrollToY(y);

    history.pushState(null, '', id);
    // lleva el foco a la sección para quien navega con teclado
    if (id !== '#top') {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
});

// Menú fijo: línea inferior al bajar y sección actual marcada
const topbar = document.querySelector('.topbar');
const onScroll = () => topbar.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navLinks = [...document.querySelectorAll('.nav__links a')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const markCurrent = () => {
  const line = window.innerHeight * 0.35;
  let current = null;
  sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s; });
  // al final de la página, la última sección
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections.at(-1);
  navLinks.forEach((a) => {
    if (current && a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
};
window.addEventListener('scroll', markCurrent, { passive: true });
markCurrent();

// Vista previa de proyectos sin publicar (ventana con la página completa)
document.querySelectorAll('[data-preview]').forEach((btn) => {
  const dialog = document.getElementById(btn.dataset.preview);
  if (!dialog) return;
  btn.addEventListener('click', () => {
    dialog.showModal();
    dialog.querySelector('.preview__body').scrollTop = 0;
    document.body.style.overflow = 'hidden';
  });
});
document.querySelectorAll('dialog.preview').forEach((dialog) => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  // tocar afuera de la ventana también la cierra
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
});
