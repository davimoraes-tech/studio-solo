(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  requestAnimationFrame(() => document.body.classList.add('is-loaded'));
  $('#year').textContent = new Date().getFullYear();

  /* Nav: fundo ao rolar, esconde ao descer, mostra ao subir */
  const nav = $('.nav'), bar = $('.progress');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 20);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    hscroll();
  };
  addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile */
  const burger = $('.nav__burger'), menu = $('.menu');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.setAttribute('aria-hidden', !open);
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* Revelação ao rolar */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const sibs = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains('reveal')) : [];
      el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 5) * 90}ms`;
      el.classList.add('is-in');
      setTimeout(() => (el.style.transitionDelay = ''), 1400);
      if (el.dataset.count !== undefined) countUp(el);
      $$('[data-count]', el).forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, .steps').forEach(el => io.observe(el));

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.count, t0 = performance.now(), d = 1600;
    const tick = t => {
      const p = Math.min((t - t0) / d, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* Tilt 3D nas imagens/cards */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(el => {
      const max = +el.dataset.tilt || 10;
      let raf = 0;
      el.addEventListener('pointerenter', () => el.classList.add('is-tilting'));
      el.addEventListener('pointermove', e => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          el.style.setProperty('--ry', `${(x - .5) * max * 2}deg`);
          el.style.setProperty('--rx', `${(.5 - y) * max * 2}deg`);
          el.style.setProperty('--gx', `${x * 100}%`);
          el.style.setProperty('--gy', `${y * 100}%`);
          el.style.setProperty('--s', 1.025);
        });
      });
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        ['--rx', '--ry', '--s'].forEach(p => el.style.removeProperty(p));
      });
    });
  }

  /* Cursor personalizado */
  if (fine && !reduce) {
    const c = $('.cursor');
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
    (function loop() {
      cx += (tx - cx) * .2; cy += (ty - cy) * .2;
      c.style.transform = `translate(${cx}px,${cy}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerover', e => {
      c.classList.toggle('is-hover', !!e.target.closest('a,button,[data-tilt],label,#scene'));
    });
  }

  /* Atributos (Venn) */
  const desc = $('#attrDesc');
  const defaultDesc = desc.textContent;
  $$('.venn__c').forEach(b => {
    const show = () => {
      $$('.venn__c').forEach(o => o.classList.toggle('is-active', o === b));
      desc.style.opacity = 0;
      setTimeout(() => { desc.textContent = b.dataset.desc; desc.style.opacity = 1; }, 180);
    };
    b.addEventListener('mouseenter', show);
    b.addEventListener('focus', show);
    b.addEventListener('click', show);
  });
  $('.venn').addEventListener('mouseleave', () => {
    $$('.venn__c').forEach(o => o.classList.remove('is-active'));
    desc.style.opacity = 0;
    setTimeout(() => { desc.textContent = defaultDesc; desc.style.opacity = 1; }, 180);
  });

  /* Scroll horizontal fixado */
  const hs = $('.hscroll'), track = $('.hscroll__track'), hsView = $('.hscroll__viewport');
  const hsCount = $('.hscroll__count'), hsTotal = track.children.length;
  let hsDist = 0;
  function sizeH() {
    hsDist = Math.max(0, track.scrollWidth - hsView.clientWidth);
    hs.style.setProperty('--hs-h', `${innerHeight + hsDist}px`);
    hscroll();
  }
  function hscroll() {
    if (!hs) return;
    const top = hs.getBoundingClientRect().top;
    const p = Math.min(Math.max(-top / (hs.offsetHeight - innerHeight || 1), 0), 1);
    track.style.transform = `translate3d(${-p * hsDist}px,0,0)`;
    hs.style.setProperty('--hs-p', p.toFixed(4));
    const n = Math.round(p * (hsTotal - 1)) + 1;
    hsCount.textContent = `${String(n).padStart(2, '0')} / ${String(hsTotal).padStart(2, '0')}`;
  }
  addEventListener('resize', sizeH);
  addEventListener('load', sizeH);
  sizeH();

  /* Formulário → Instagram Direct */
  const form = $('#form'), note = $('#formNote');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = new FormData(form);
    const nome = (d.get('nome') || '').trim();
    const field = form.nome.closest('.field');
    if (!nome) { field.classList.add('is-error'); form.nome.focus(); note.textContent = 'Por favor, informe seu nome.'; return; }
    field.classList.remove('is-error');
    const msg = `Olá, Soraia! Sou ${nome}${d.get('cidade') ? ', de ' + d.get('cidade').trim() : ''}. ` +
      `Tenho interesse em: ${d.get('tipo')}.${d.get('msg') ? ' ' + d.get('msg').trim() : ''}`;
    try { await navigator.clipboard.writeText(msg); note.textContent = 'Mensagem copiada! É só colar no Direct que acabou de abrir.'; }
    catch { note.textContent = 'Abrindo o Direct… copie sua mensagem: ' + msg; }
    window.open('https://ig.me/m/soraialopes.interiores', '_blank', 'noopener');
  });

  onScroll();
})();
