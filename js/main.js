/* =========================================================
   Gym 300 Prijedor — interakcije i GSAP animacije
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const settings = window.G300 ? G300.getSettings() : null;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- podaci iz "admin panela" (localStorage) ---------- */
  function applySettings() {
    if (!settings) return;
    $$('[data-price="monthly"]').forEach((el) => (el.textContent = settings.prices.monthly));
    $$('[data-price="daily"]').forEach((el) => (el.textContent = settings.prices.daily));

    const short = (t) => (t.endsWith(':00') ? t.slice(0, 2) : t);
    const today = G300.dayIndex();
    $$('#hoursList li').forEach((li) => {
      const i = Number(li.dataset.day);
      const h = settings.hours[i];
      li.textContent = `${G300.DAYS[i]} ${short(h.open)}–${short(h.close)}${i === 6 ? '.' : ','}`;
      li.classList.toggle('is-today', i === today);
      if (i === today) li.setAttribute('aria-current', 'date');
    });
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  }

  function updateStatus() {
    if (!window.G300) return;
    const s = G300.openStatus();
    const text = s.open
      ? `Otvoreno sada, zatvaramo za ${G300.formatLeft(s.minutesLeft).trim()}`
      : `Trenutno zatvoreno, otvaramo ${s.opensDay} u ${s.opens}`;
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', s.open);
      $('[data-status-text]', el).textContent = text;
    });
  }

  applySettings();
  updateStatus();
  setInterval(updateStatus, 30000);

  /* ---------- kalkulator cijene ---------- */
  const range = $('#visits');
  const out = $('#visitsOut');
  const result = $('#calcResult');
  const word = (n) => {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'dolazak';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'dolaska';
    return 'dolazaka';
  };
  function calc() {
    const n = Number(range.value);
    const monthly = settings ? settings.prices.monthly : 50;
    const daily = settings ? settings.prices.daily : 7;
    const total = n * daily;
    out.textContent = n;
    const pw = document.getElementById('putaWord');
    if (pw) pw.textContent = n % 10 === 1 && n % 100 !== 11 ? 'put' : 'puta';
    const pct = ((n - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty('--fill', pct + '%');
    if (total > monthly) {
      result.innerHTML = `${n} ${word(n)} po ${daily} KM je ${total} KM. Mjesečna članarina ti štedi <strong>${total - monthly} KM</strong>.`;
    } else if (total === monthly) {
      result.innerHTML = `${n} ${word(n)} po ${daily} KM je tačno ${total} KM. Uzmi mjesečnu, svaki dolazak preko toga je gratis.`;
    } else {
      result.innerHTML = `Za ${n} ${word(n)} plaćaj dnevno: <strong>${total} KM</strong>. Mjesečna se isplati od ${Math.floor(monthly / daily) + 1}. dolaska.`;
    }
  }
  if (range) {
    range.addEventListener('input', calc);
    calc();
  }

  /* ---------- kontakt forma ---------- */
  const form = $('#contactForm');
  const success = $('#formSuccess');
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  function setError(input, msg) {
    const field = input.closest('.field');
    field.classList.toggle('is-invalid', !!msg);
    $('.field__error', field).textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.name;
      const email = form.email;
      const message = form.message;
      let ok = true;
      if (name.value.trim().length < 2) { setError(name, 'Upiši ime i prezime.'); ok = false; } else setError(name, '');
      if (!emailOk(email.value.trim())) { setError(email, 'Provjeri e-mail adresu.'); ok = false; } else setError(email, '');
      if (message.value.trim().length < 10) { setError(message, 'Poruka treba imati bar 10 znakova.'); ok = false; } else setError(message, '');
      if (!ok) {
        const first = $('.is-invalid input, .is-invalid textarea', form);
        if (first) first.focus();
        if (window.gsap && !reduce) gsap.fromTo(form, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1, .3)' });
        return;
      }
      const btn = $('button[type="submit"]', form);
      const label = $('.btn__label', btn);
      btn.disabled = true;
      label.textContent = 'Šaljem…';
      setTimeout(() => {
        if (window.G300) {
          G300.addMessage({
            name: name.value.trim(),
            email: email.value.trim(),
            phone: form.phone.value.trim(),
            interest: (form.querySelector('input[name="interest"]:checked') || {}).value || '',
            message: message.value.trim(),
          });
        }
        success.hidden = false;
        if (window.gsap && !reduce) {
          gsap.fromTo(success, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .8, ease: 'expo.out' });
          gsap.from($$('*', success), { y: 24, opacity: 0, stagger: .08, duration: .6, delay: .2, ease: 'power3.out' });
        }
        btn.disabled = false;
        label.textContent = 'Pošalji poruku';
        form.reset();
      }, 700);
    });
    $('#formAgain').addEventListener('click', () => {
      success.hidden = true;
      form.name.focus();
    });
  }

  // linkovi koji unaprijed biraju "Zanima me"
  $$('[data-interest]').forEach((a) =>
    a.addEventListener('click', () => {
      const r = form && form.querySelector(`input[name="interest"][value="${a.dataset.interest}"]`);
      if (r) r.checked = true;
    })
  );

  /* ---------- mobilni meni ---------- */
  const menuBtn = $('#menuBtn');
  const menu = $('#mobileMenu');
  function toggleMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Zatvori' : 'Meni';
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
    if (open && window.gsap && !reduce) {
      gsap.from($$('nav a', menu), { yPercent: 100, opacity: 0, stagger: .06, duration: .6, ease: 'expo.out' });
    }
  }
  menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => toggleMenu(false)));

  /* =========================================================
     GSAP
     ========================================================= */
  const loader = $('#loader');
  if (!window.gsap) {
    loader.remove();
    document.documentElement.classList.remove('is-loading');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  if (window.Draggable) gsap.registerPlugin(Draggable);

  /* ---------- glatko skrolovanje (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const unlock = () => document.documentElement.classList.remove('is-loading');

  // sidra
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === '#top' ? 0 : -72, duration: 1.4 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- navigacija ---------- */
  const nav = $('#nav');
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    nav.classList.toggle('is-solid', y > 40);
    if (Math.abs(y - lastY) > 4) {
      nav.classList.toggle('is-hidden', y > lastY && y > 480 && menu.hidden);
      lastY = y;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (lenis) lenis.on('scroll', onScroll);
  onScroll();
  $$('.nav__links a').forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => a.classList.toggle('is-active', self.isActive),
    });
  });

  const mm = gsap.matchMedia();

  /* ---------- LOADER + HERO ULAZ ---------- */
  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    let words = $$('.hero__word');
    let split = null;
    if (window.SplitText) {
      split = SplitText.create('.hero__word', { type: 'chars', mask: 'chars' });
      words = split.chars;
    }
    // nakon ulaza vrati običan tekst (Safari zna ne iscrtati maskirana slova dok se ne skroluje)
    tl.eventCallback('onComplete', () => {
      if (split) split.revert();
      gsap.set('.hero__slot, .hero__slot img', { clearProps: 'transform,clipPath' });
    });
    tl.from(words, { yPercent: 115, duration: 1.2, stagger: .035 })
      .fromTo('.hero__slot', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.3, ease: 'expo.inOut' }, .15)
      .from('.hero__slot img', { scale: 1.5, duration: 1.6 }, .15)
      .from('.hero__lead, .hero__actions > *', { y: 28, opacity: 0, duration: 1, stagger: .08 }, .55)
      // potpisni pokret: zastor otkriva fotografiju
      .fromTo('.hero__media', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'expo.inOut' }, .35)
      .from('.hero__media img', { scale: 1.12, duration: 1.8 }, .35)
      .from('.nav > *', { y: -20, opacity: 0, duration: .8, stagger: .06 }, .5);
    return tl;
  }

  function runLoader() {
    const countEl = $('#loaderCount');
    const bar = $('#loaderBar');
    const counter = { v: 0 };

    const tl = gsap.timeline();
    tl.from('.loader__logo', { scale: .6, opacity: 0, rotate: -30, duration: .6, ease: 'back.out(1.7)' })
      .from('.loader__count span', { yPercent: 100, duration: .45, ease: 'expo.out' }, 0)
      .to(counter, {
        v: 300,
        duration: .85,
        ease: 'power2.inOut',
        onUpdate() {
          countEl.textContent = String(Math.round(counter.v)).padStart(3, '0');
          gsap.set(bar, { scaleX: counter.v / 300 });
        },
      }, .05)
      .to('.loader__count span', { yPercent: -100, duration: .35, ease: 'expo.in' }, '+=.05')
      .to('.loader__logo, .loader__bar, .loader__word', { opacity: 0, y: -16, duration: .3, stagger: .03, ease: 'power2.in' }, '<')
      .to('.loader__panel--top', { yPercent: -100, duration: .8, ease: 'expo.inOut' }, '-=.1')
      .to('.loader__panel--bottom', { yPercent: 100, duration: .8, ease: 'expo.inOut' }, '<')
      .add(unlock, '<')
      .add(heroIntro(), '-=.6')
      .add(() => {
        loader.remove();
        ScrollTrigger.refresh();
      }, '-=1.2');
  }

  mm.add('(prefers-reduced-motion: reduce)', () => {
    loader.remove();
    unlock();
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    window.scrollTo(0, 0);
    runLoader();

    /* hero fotografija se pomjera pri skrolu */
    gsap.to('.hero__media-inner', {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: { trigger: '.hero__media', start: 'top bottom', end: 'bottom top', scrub: true },
    });

    /* naslovi: linije izranjaju */
    if (window.SplitText) {
      $$('[data-split-lines]').forEach((el) => {
        SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.1,
              stagger: .09,
              ease: 'expo.out',
              scrollTrigger: { trigger: el, start: 'top 85%', once: true },
            });
          },
        });
      });

      /* izjave: riječi se pale dok skroluješ */
      $$('[data-split]').forEach((el) => {
        const split = SplitText.create(el, { type: 'words' });
        gsap.fromTo(split.words, { opacity: .18 }, {
          opacity: 1,
          stagger: .05,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 55%', scrub: true },
        });
      });
    }

    /* opšti ulaz elemenata */
    $$('[data-reveal]').forEach((el) => {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    /* portret u tekstu o nama */
    gsap.from('.about__portrait', {
      clipPath: 'inset(0 100% 0 0)',
      duration: 1.2,
      ease: 'expo.inOut',
      scrollTrigger: { trigger: '.about', start: 'top 75%', once: true },
    });
    gsap.from('.about__facts dl > div', {
      y: 24, opacity: 0, stagger: .08, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: '.about', start: 'top 75%', once: true },
    });

    /* nivoi */
    $$('.level').forEach((row) => {
      const photo = $('.level__photo', row);
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 80%', once: true } });
      tl.from($('.level__title', row), { y: 32, opacity: 0, duration: .9, ease: 'power3.out' })
        .from($('p', row), { y: 24, opacity: 0, duration: .9, ease: 'power3.out' }, '-=.75')
        .fromTo(photo, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'expo.inOut' }, '-=.9')
        .from($('img', photo), { scale: 1.25, duration: 1.4, ease: 'expo.out' }, '<');

      gsap.fromTo($('img', photo), { yPercent: -6 }, {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    /* pokazivač sprata */
    const indicator = $('.levels__indicator');
    const floorLabel = $('[data-floor-label]');
    const thumb = $('[data-floor-thumb]');
    const rows = $$('.level');
    ScrollTrigger.create({
      trigger: rows[0],
      endTrigger: rows[rows.length - 1],
      start: 'top 70%',
      end: 'bottom 40%',
      onToggle: (self) => indicator.classList.toggle('is-visible', self.isActive),
    });
    rows.forEach((row, i) => {
      ScrollTrigger.create({
        trigger: row,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle(self) {
          if (!self.isActive) return;
          floorLabel.textContent = row.dataset.level;
          rows.forEach((r) => r.classList.toggle('is-current', r === row));
          gsap.to(thumb, { xPercent: i * 100, duration: .6, ease: 'expo.out' });
          gsap.fromTo(floorLabel, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'expo.out' });
        },
      });
    });

    /* cjenovnik: cijena se broji, crni blok se otvara */
    const priceEl = $('.pricing__price [data-price="monthly"]');
    const priceTarget = Number(priceEl.textContent);
    const pTl = gsap.timeline({ scrollTrigger: { trigger: '.pricing', start: 'top 65%', once: true } });
    pTl.from('.pricing__line:nth-child(2)', { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out' }, .1)
      .fromTo('.pricing__price', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'expo.inOut' }, .3)
      .to({}, {
        duration: 1.2,
        ease: 'power3.out',
        onUpdate() { priceEl.textContent = Math.round(this.progress() * priceTarget); },
      }, .35);

    /* galerija: otisci padaju na naslov */
    const prints = $$('.print');
    const rot = [-8, 6, -4];
    gsap.set(prints, { rotation: (i) => rot[i] });
    gsap.from('.gallery__title span', {
      yPercent: 30, opacity: 0, duration: 1.2, stagger: .12, ease: 'expo.out',
      scrollTrigger: { trigger: '.gallery', start: 'top 70%', once: true },
    });
    gsap.from(prints, {
      y: () => -window.innerHeight * .9,
      rotation: (i) => rot[i] * 3,
      opacity: 0,
      duration: 1.3,
      stagger: .18,
      ease: 'back.out(1.1)',
      scrollTrigger: { trigger: '.gallery', start: 'top 55%', once: true },
    });

    let zTop = 6;
    prints.forEach((p, i) => {
      const straighten = () => gsap.to(p, { rotation: 0, scale: 1.03, duration: .25, ease: 'power2.out' });
      const tilt = () => gsap.to(p, { rotation: rot[i], scale: 1, duration: .4, ease: 'power2.out' });
      p.addEventListener('mouseenter', () => { p.style.zIndex = ++zTop; straighten(); });
      p.addEventListener('mouseleave', tilt);
      p.addEventListener('focus', () => { p.style.zIndex = ++zTop; straighten(); });
      p.addEventListener('blur', tilt);
    });
    // prevlačenje samo mišem; na dodir bi blokiralo skrolovanje stranice
    if (window.Draggable && window.matchMedia('(pointer: fine)').matches) {
      Draggable.create(prints, {
        bounds: '.gallery',
        edgeResistance: .7,
        onPress() { this.target.style.zIndex = ++zTop; this.target.style.cursor = 'grabbing'; },
        onRelease() { this.target.style.cursor = 'grab'; },
      });
    }

    /* radno vrijeme: dani se nižu */
    gsap.from('#hoursList li', {
      y: 40, opacity: 0, duration: .9, stagger: .06, ease: 'expo.out',
      scrollTrigger: { trigger: '#hoursList', start: 'top 80%', once: true },
    });

    /* mapa: zastor */
    gsap.fromTo('.map iframe', { clipPath: 'inset(0 0 100% 0)' }, {
      clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: '.map', start: 'top 80%', once: true },
    });

    /* footer: ime izranja iz dna */
    gsap.from('.footer__mark span', {
      yPercent: 60,
      ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
    });
    gsap.from('.footer__invite > *, .footer__links li', {
      y: 30, opacity: 0, duration: .9, stagger: .07, ease: 'power3.out',
      scrollTrigger: { trigger: '.footer', start: 'top 70%', once: true },
    });

  });

  // osvježi nakon fontova
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
