(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Apariciones al hacer scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .line-mask').forEach((el) => io.observe(el));
  // las imágenes recortadas se observan a través de su contenedor
  $$('.img-reveal').forEach((el) => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: 0.15 });
    o.observe(el.parentElement);
  });
  // cabecera visible al cargar
  requestAnimationFrame(() => $$('#top > section:first-child .reveal, #top > section:first-child .line-mask').forEach((el) => el.classList.add('in')));

  // Navegación, botón flotante y parallax
  const nav = $('#nav'), fab = $('#floatCta'), form = $('#estimation');
  if (form) fab.setAttribute('href', '#estimation');
  $$('.nav-link').forEach((a) => { if (a.getAttribute('href') === location.pathname.replace(/\/$/, '') || (a.getAttribute('href') === '/' && location.pathname === '/')) a.setAttribute('aria-current', 'page'); });
  const par = $$('[data-parallax]');
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('bg-ink-950/80', y > 40);
    nav.classList.toggle('backdrop-blur-md', y > 40);
    const fr = form ? form.getBoundingClientRect() : null;
    const ft = $('footer');
    const show = y > innerHeight * 0.7 && !(ft && ft.getBoundingClientRect().top < innerHeight - 40) && !(fr && fr.top < innerHeight * 0.6 && fr.bottom > innerHeight * 0.3);
    fab.classList.toggle('opacity-0', !show);
    fab.classList.toggle('translate-y-6', !show);
    fab.classList.toggle('pointer-events-none', !show);
    if (!reduce) par.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.transform = `translate3d(0, ${(r.top + r.height / 2 - innerHeight / 2) * -Number(el.dataset.parallax)}px, 0)`;
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Inclinación de las tarjetas
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('[data-tilt]').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = `perspective(1100px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 6}deg)`;
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  // Menú móvil
  const btn = $('#menuBtn'), menu = $('#mobileMenu');
  const setMenu = (open) => {
    btn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
    menu.classList.toggle('opacity-0', !open); menu.classList.toggle('invisible', !open); menu.classList.toggle('pointer-events-none', !open);
    menu.classList.toggle('translate-y-[-4%]', !open); document.body.style.overflow = open ? 'hidden' : '';
    $$('main, footer').forEach((el) => { el.inert = open; });
    btn.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
  $$('.marquee-toggle').forEach((b) => b.addEventListener('click', () => {
    const paused = b.parentElement.classList.toggle('paused');
    b.setAttribute('aria-pressed', paused);
    b.firstElementChild.textContent = paused ? '▶' : '❚❚';
  }));
  if (form) $$('a[data-cta="mobile-form"], #mobileMenu a.btn-gold').forEach((a) => a.setAttribute('href', '#estimation'));

  // Consentimiento de cookies (Google Consent Mode v2)
  const banner = $('#cookieBanner'), bar = $('#callBar');
  const showBanner = (show) => { banner.classList.toggle('hidden', !show); };
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('cm_consent')); } catch (e) {}
  if (!saved || Date.now() - saved.t > 31536e6) showBanner(true);
  $$('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => showBanner(true)));
  $$('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.consent;
    try { localStorage.setItem('cm_consent', JSON.stringify({ v, t: Date.now() })); } catch (e) {}
    gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    if (v === 'denied') document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_(gcl|ga)/.test(n)).forEach((n) => {
      document.cookie = `${n}=; Max-Age=0; path=/`;
      // Google puede fijar la cookie en cualquier nivel del dominio
      const parts = location.hostname.split('.');
      for (let i = 0; i < parts.length - 1; i++) document.cookie = `${n}=; Max-Age=0; path=/; domain=.${parts.slice(i).join('.')}`;
    });
    showBanner(false);
  }));

  // Formulario enviado: redirección a /gracias (página de conversión)
  addEventListener('message', (e) => {
    if (e.origin === 'https://tally.so' && typeof e.data === 'string' && e.data.includes('Tally.FormSubmitted')) location.href = '/gracias';
  });

  // Inserción de Tally
  const tallyFrames = $$('iframe[data-tally-src]');
  if (tallyFrames.length) {
    const w = 'https://tally.so/widgets/embed.js';
    const v = () => {
      if (typeof Tally !== 'undefined') Tally.loadEmbeds();
      else tallyFrames.forEach((f) => { if (!f.src) f.src = f.dataset.tallySrc; });
    };
    if (typeof Tally !== 'undefined') v();
    else {
      const s = document.createElement('script');
      s.src = w; s.onload = v; s.onerror = v; document.body.appendChild(s);
    }
  }
  $$('details').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) $$('details').forEach((o) => { if (o !== d) o.open = false; });
  }));

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();
