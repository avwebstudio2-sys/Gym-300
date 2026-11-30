/* =========================================================
   Gym 300 — admin panel (demo, podaci u localStorage)
   ========================================================= */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const hasGsap = !!window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SESSION = 'g300_admin_session';

  const TITLES = {
    pregled: 'Pregled',
    clanovi: 'Članovi',
    poruke: 'Poruke',
    postavke: 'Cijene i radno vrijeme',
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'];
  const WEEK = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (iso) => { const d = new Date(iso); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`; };
  const fmtLong = (d) => `${WEEK[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}.`;
  const fmtStamp = (iso) => { const d = new Date(iso); return `${d.getDate()}. ${MONTHS[d.getMonth()]} u ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const daysUntil = (iso) => Math.round((startOfDay(iso) - startOfDay(new Date())) / 86400000);
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'upravo';
    if (m < 60) return `prije ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `prije ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? 'juče' : `prije ${d} dana`;
  };
  const status = (m) => {
    const d = daysUntil(m.expires);
    if (d < 0) return 'expired';
    if (d <= 7) return 'soon';
    return 'active';
  };
  const STATUS_LABEL = { active: 'Aktivan', soon: 'Ističe uskoro', expired: 'Istekao' };

  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    if (hasGsap) {
      gsap.killTweensOf(t);
      gsap.timeline()
        .fromTo(t, { xPercent: -50, yPercent: 260 }, { xPercent: -50, yPercent: 0, duration: .45, ease: 'expo.out' })
        .to(t, { yPercent: 260, duration: .4, ease: 'power2.in' }, '+=1.8');
    } else {
      t.style.transform = 'translate(-50%, 0)';
      setTimeout(() => (t.style.transform = ''), 2200);
    }
  }

  /* ---------- prijava ---------- */
  const login = $('#login');
  const app = $('#app');

  function enterApp(animate) {
    login.hidden = true;
    app.hidden = false;
    const user = sessionStorage.getItem(SESSION) || 'R';
    $('#avatar').textContent = user.charAt(0);
    route(animate);
    if (animate && hasGsap) {
      // bočni meni animiramo samo na desktopu; na telefonu je skriven van ekrana preko CSS-a
      if (window.matchMedia('(min-width: 901px)').matches) {
        gsap.from('.side', { x: -40, opacity: 0, duration: .7, ease: 'expo.out', clearProps: 'transform,opacity' });
      }
      gsap.from('.top', { y: -16, opacity: 0, duration: .6, ease: 'expo.out', delay: .1, clearProps: 'transform,opacity' });
    }
  }

  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = e.target.user.value.trim() || 'recepcija';
    sessionStorage.setItem(SESSION, user);
    if (hasGsap) {
      gsap.to('.login', { opacity: 0, duration: .35, ease: 'power2.in', onComplete: () => { gsap.set('.login', { clearProps: 'opacity' }); enterApp(true); } });
    } else enterApp(false);
  });

  $('#logout').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION);
    app.hidden = true;
    login.hidden = false;
    if (hasGsap) gsap.from('.login__form > *', { y: 16, opacity: 0, stagger: .05, duration: .5, ease: 'expo.out' });
  });

  if (hasGsap && !sessionStorage.getItem(SESSION)) {
    gsap.from('.login__brand', { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: 'expo.inOut' });
    gsap.from('.login__mark', { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out', delay: .5 });
    gsap.from('.login__form > *', { y: 20, opacity: 0, stagger: .06, duration: .7, ease: 'expo.out', delay: .3 });
  }

  /* ---------- rute ---------- */
  function route(animate = true) {
    const view = (location.hash || '#pregled').slice(1);
    const name = TITLES[view] ? view : 'pregled';
    $$('.view').forEach((v) => (v.hidden = v.id !== 'view-' + name));
    $$('.side__nav a').forEach((a) => a.classList.toggle('is-active', a.dataset.view === name));
    $('#viewTitle').textContent = TITLES[name];
    closeSide();
    render[name]();
    updateBadge();
    if (animate && hasGsap) {
      const v = $('#view-' + name);
      gsap.fromTo(v.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .06, ease: 'expo.out', clearProps: 'transform,opacity' });
    }
  }
  window.addEventListener('hashchange', () => route(true));

  /* ---------- zaglavlje ---------- */
  $('#today').textContent = fmtLong(new Date());
  function updatePill() {
    const s = G300.openStatus();
    const pill = $('#openPill');
    pill.classList.toggle('is-open', s.open);
    $('span', pill).textContent = s.open ? `Otvoreno do ${s.closes}` : `Zatvoreno, otvara ${s.opensDay} u ${s.opens}`;
  }
  updatePill();
  setInterval(updatePill, 30000);

  function updateBadge() {
    const n = G300.getMessages().filter((m) => !m.read).length;
    const b = $('#msgBadge');
    b.hidden = n === 0;
    b.textContent = n;
  }

  /* ---------- mobilni meni ---------- */
  const side = $('#side');
  const sideToggle = $('#sideToggle');
  const backdrop = $('#sideBackdrop');
  function setSide(open) {
    side.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    sideToggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('side-locked', open);
  }
  function closeSide() { setSide(false); }
  sideToggle.addEventListener('click', () => setSide(!side.classList.contains('is-open')));
  backdrop.addEventListener('click', closeSide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSide(); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', closeSide);

  /* ---------- podaci za grafikon (demo, stabilni po danu) ---------- */
  function seeded(n) {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  }
  function visitsFor(date) {
    const d = startOfDay(date);
    const key = Math.floor(d.getTime() / 86400000);
    const dow = (d.getDay() + 6) % 7;
    const base = dow === 6 ? 38 : dow === 5 ? 64 : 82;
    return Math.round(base + seeded(key) * 34 - (dow === 4 ? 10 : 0));
  }
  function visitsToday() {
    const s = G300.getSettings();
    const h = s.hours[G300.dayIndex()];
    const now = new Date();
    const open = Number(h.open.slice(0, 2));
    const close = Number(h.close.slice(0, 2));
    const p = Math.min(1, Math.max(0, (now.getHours() + now.getMinutes() / 60 - open) / (close - open)));
    return Math.round(visitsFor(now) * p);
  }

  function countUp(el, to) {
    if (!hasGsap) { el.textContent = to; return; }
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.1, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) });
  }

  /* =========================================================
     PRIKAZI
     ========================================================= */
  const render = {
    pregled() {
      const s = G300.getSettings();
      const members = G300.getMembers();
      const active = members.filter((m) => status(m) !== 'expired');
      const msgs = G300.getMessages();
      const today = visitsToday();
      const daily = Math.round(today * 0.28);

      countUp($('[data-kpi="active"]'), active.length);
      countUp($('[data-kpi="revenue"]'), active.length * s.prices.monthly);
      countUp($('[data-kpi="visits"]'), today);
      countUp($('[data-kpi="unread"]'), msgs.filter((m) => !m.read).length);
      $('#kpiActiveHint').textContent = `od ukupno ${members.length} u evidenciji`;
      $('#kpiRevenueHint').textContent = `${active.length} aktivnih × ${s.prices.monthly} KM`;
      $('#kpiVisitsHint').textContent = `od toga dnevnih karata: ${daily} (${daily * s.prices.daily} KM)`;

      // grafikon
      const days = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push({ d, v: i === 0 ? today : visitsFor(d), today: i === 0 });
      }
      const max = Math.max(...days.map((x) => x.v));
      const past = days.slice(0, 13);
      const avg = Math.round(past.reduce((a, x) => a + x.v, 0) / past.length);
      const busiest = past.reduce((a, x) => (x.v > a.v ? x : a), past[0]);
      $('#chartSummary').textContent = `Prosjek ${avg} dnevno · najviše ${busiest.v} (${WEEK[busiest.d.getDay()]})`;
      const short = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
      $('#chart').innerHTML = days.map((x) => `
        <div class="bar${x.today ? ' is-today' : ''}${x.v === max && !x.today ? ' is-max' : ''}" title="${fmtDate(x.d)}: ${x.v} dolazaka">
          <span class="bar__val">${x.v}</span>
          <span class="bar__fill" style="height:${Math.max(2, (x.v / max) * 100 - 14)}%"></span>
          <span class="bar__day">${x.today ? '<span class="d-full">danas</span><span class="d-short">dan.</span>' : short[x.d.getDay()]}</span>
        </div>`).join('');
      if (hasGsap) gsap.from('.bar__fill', { scaleY: 0, duration: .9, stagger: .03, ease: 'expo.out' });

      // ističu
      const exp = members
        .filter((m) => daysUntil(m.expires) <= 7)
        .sort((a, b) => new Date(a.expires) - new Date(b.expires))
        .slice(0, 6);
      $('#expiring').innerHTML = exp.length ? exp.map((m) => {
        const d = daysUntil(m.expires);
        const when = d < 0 ? `isteklo prije ${-d} d` : d === 0 ? 'ističe danas' : d === 1 ? 'ističe sutra' : `za ${d} dana`;
        return `<li><span class="chip chip--${status(m)}">${STATUS_LABEL[status(m)]}</span><span class="who">${esc(m.name)}</span><span class="when">${when}</span></li>`;
      }).join('') : '<li class="empty">Nijedna članarina ne ističe ove sedmice.</li>';

      // poruke
      $('#recentMsgs').innerHTML = msgs.slice(0, 4).map((m) => `
        <li data-open="${m.id}"><span class="dot${m.read ? ' dot--read' : ''}"></span><span class="mm-name">${esc(m.name)}</span><span class="mm-text">${esc(m.message)}</span><span class="mm-time">${ago(m.date)}</span></li>`).join('') || '<li class="empty">Još nema poruka.</li>';
      $$('#recentMsgs [data-open]').forEach((li) => li.addEventListener('click', () => {
        openMsgId = li.dataset.open;
        location.hash = '#poruke';
      }));
    },

    clanovi() {
      const members = G300.getMembers();
      const q = $('#memberSearch').value.trim().toLowerCase();
      const counts = { all: members.length, active: 0, soon: 0, expired: 0 };
      members.forEach((m) => counts[status(m)]++);
      counts.active += counts.soon;
      $$('[data-count]').forEach((el) => (el.textContent = counts[el.dataset.count]));

      const list = members
        .filter((m) => filter === 'all' || (filter === 'active' ? status(m) !== 'expired' : status(m) === filter))
        .filter((m) => !q || m.name.toLowerCase().includes(q) || m.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')))
        .sort((a, b) => new Date(a.expires) - new Date(b.expires));

      $('#membersEmpty').hidden = list.length > 0;
      $('#memberRows').innerHTML = list.map((m) => {
        const st = status(m);
        return `<tr data-id="${m.id}">
          <td class="name">${esc(m.name)}</td>
          <td class="num" data-label="Telefon">${esc(m.phone) || '—'}</td>
          <td class="num joined" data-label="Član od">${fmtDate(m.joined)}</td>
          <td class="num" data-label="Važi do">${fmtDate(m.expires)}</td>
          <td class="st"><span class="chip chip--${st}">${STATUS_LABEL[st]}</span></td>
          <td class="ac"><div class="acts">
            <button class="abtn abtn--sm" data-act="extend">Produži 30 dana</button>
            <button class="icon-btn" data-act="delete" aria-label="Obriši člana ${esc(m.name)}" title="Obriši">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z"/></svg>
            </button>
          </div></td>
        </tr>`;
      }).join('');
    },

    poruke() {
      const msgs = G300.getMessages();
      $('#msgList').innerHTML = msgs.map((m) => `
        <li data-id="${m.id}" class="${m.read ? '' : 'is-unread'}${m.id === openMsgId ? ' is-open' : ''}" tabindex="0">
          <span class="dot${m.read ? ' dot--read' : ''}"></span>
          <span class="n">${esc(m.name)}</span>
          <span class="t">${ago(m.date)}</span>
          <span class="p">${esc(m.interest ? m.interest + ': ' : '')}${esc(m.message)}</span>
        </li>`).join('') || '<li class="empty">Još nema poruka. Pošalji jednu sa kontakt forme na sajtu.</li>';
      if (openMsgId) showMsg(openMsgId, false);
      else if (msgs[0] && window.innerWidth > 900) showMsg(msgs[0].id, false);
    },

    postavke() {
      const s = G300.getSettings();
      const f = $('#settingsForm');
      f.monthly.value = s.prices.monthly;
      f.daily.value = s.prices.daily;
      $('#hoursGrid').innerHTML = s.hours.map((h, i) => `
        <div class="hrow">
          <b>${G300.DAYS[i]}</b>
          <label class="fld"><span>Otvara</span><input type="text" inputmode="numeric" pattern="([01][0-9]|2[0-4]):[0-5][0-9]" maxlength="5" placeholder="08:00" name="open-${i}" value="${h.open}" required></label>
          <label class="fld"><span>Zatvara</span><input type="text" inputmode="numeric" pattern="([01][0-9]|2[0-4]):[0-5][0-9]" maxlength="5" placeholder="23:00" name="close-${i}" value="${h.close}" required></label>
        </div>`).join('');
    },
  };

  /* ---------- članovi: akcije ---------- */
  let filter = 'all';
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    $$('.tabs button').forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', String(x === b)); });
    render.clanovi();
    if (hasGsap) gsap.from('#memberRows tr', { opacity: 0, y: 8, stagger: .025, duration: .35, ease: 'power2.out' });
  }));
  $('#memberSearch').addEventListener('input', () => render.clanovi());

  $('#memberRows').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = tr.dataset.id;
    const list = G300.getMembers();
    const m = list.find((x) => x.id === id);
    if (btn.dataset.act === 'extend') {
      const from = daysUntil(m.expires) < 0 ? new Date() : new Date(m.expires);
      from.setDate(from.getDate() + 30);
      m.expires = from.toISOString().slice(0, 10);
      G300.saveMembers(list);
      render.clanovi();
      toast(`${m.name}: članarina važi do ${fmtDate(m.expires)}`);
      const row = $(`#memberRows tr[data-id="${id}"]`);
      if (row && hasGsap) gsap.fromTo(row, { backgroundColor: 'rgba(60,207,110,.18)' }, { backgroundColor: 'rgba(60,207,110,0)', duration: 1.4, clearProps: 'backgroundColor' });
    }
    if (btn.dataset.act === 'delete') {
      if (!confirm(`Obrisati člana ${m.name} iz evidencije?`)) return;
      const done = () => {
        G300.saveMembers(list.filter((x) => x.id !== id));
        render.clanovi();
        toast('Član obrisan');
      };
      if (hasGsap) gsap.to(tr, { opacity: 0, x: 30, duration: .3, ease: 'power2.in', onComplete: done });
      else done();
    }
  });

  const modal = $('#memberModal');
  $('#addMember').addEventListener('click', () => {
    $('#memberForm').reset();
    modal.showModal();
    if (hasGsap) gsap.fromTo(modal, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .4, ease: 'expo.out' });
  });
  $('#cancelMember').addEventListener('click', () => modal.close());
  $('#memberForm').addEventListener('submit', (e) => {
    const f = e.target;
    if (!f.name.value.trim()) { e.preventDefault(); return; }
    const exp = new Date();
    exp.setMonth(exp.getMonth() + Number(f.months.value));
    const list = G300.getMembers();
    list.push({
      id: 'm' + Date.now(),
      name: f.name.value.trim(),
      phone: f.phone.value.trim(),
      plan: 'monthly',
      joined: new Date().toISOString().slice(0, 10),
      expires: exp.toISOString().slice(0, 10),
    });
    G300.saveMembers(list);
    setTimeout(() => {
      render.clanovi();
      toast(`Dodan novi član: ${f.name.value.trim()}`);
    }, 0);
  });

  /* ---------- poruke: akcije ---------- */
  let openMsgId = null;
  function showMsg(id, animate = true) {
    const list = G300.getMessages();
    const m = list.find((x) => x.id === id);
    if (!m) return;
    openMsgId = id;
    if (!m.read) { m.read = true; G300.saveMessages(list); updateBadge(); }
    $$('#msgList li').forEach((li) => {
      li.classList.toggle('is-open', li.dataset.id === id);
      if (li.dataset.id === id) { li.classList.remove('is-unread'); const d = $('.dot', li); if (d) d.classList.add('dot--read'); }
    });
    const date = fmtStamp(m.date);
    $('#msgRead').innerHTML = `
      <div class="read__head">
        <div>
          <h2>${esc(m.name)}</h2>
          <p class="read__meta"><a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · <a href="tel:${esc(m.phone.replace(/\s/g, ''))}">${esc(m.phone)}</a>` : ''}</p>
          ${m.interest ? `<span class="read__tag">${esc(m.interest)}</span>` : ''}
        </div>
        <p class="read__meta">${date}</p>
      </div>
      <p class="read__body">${esc(m.message)}</p>
      <div class="read__acts">
        <a class="abtn abtn--accent" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Gym 300: odgovor na vašu poruku')}">Odgovori e-mailom</a>
        ${m.phone ? `<a class="abtn" href="tel:${esc(m.phone.replace(/\s/g, ''))}">Pozovi</a>` : ''}
        <button class="abtn abtn--ghost" data-del="${m.id}">Obriši poruku</button>
      </div>`;
    $('[data-del]', $('#msgRead')).addEventListener('click', () => {
      G300.saveMessages(G300.getMessages().filter((x) => x.id !== id));
      openMsgId = null;
      $('#msgRead').innerHTML = '<p class="empty">Poruka obrisana.</p>';
      render.poruke();
      updateBadge();
      toast('Poruka obrisana');
    });
    if (animate && hasGsap) gsap.from('#msgRead > *', { y: 12, opacity: 0, stagger: .05, duration: .4, ease: 'expo.out' });
  }
  $('#msgList').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    showMsg(li.dataset.id);
    // na telefonu je poruka ispod liste, pa skrolaj do nje
    if (window.innerWidth <= 900) {
      const top = $('#msgRead').getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
  $('#msgList').addEventListener('keydown', (e) => {
    const li = e.target.closest('li[data-id]');
    if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showMsg(li.dataset.id); }
  });

  /* ---------- postavke ---------- */
  $('#settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const s = G300.getSettings();
    s.prices.monthly = Math.max(1, Math.round(Number(f.monthly.value)));
    s.prices.daily = Math.max(1, Math.round(Number(f.daily.value)));
    s.hours = s.hours.map((h, i) => ({ open: f['open-' + i].value, close: f['close-' + i].value }));
    G300.saveSettings(s);
    updatePill();
    toast('Sačuvano. Sajt prikazuje nove podatke.');
  });
  $('#resetSettings').addEventListener('click', () => {
    G300.resetSettings();
    render.postavke();
    updatePill();
    toast('Vraćene početne vrijednosti');
  });

  /* ---------- start ---------- */
  if (sessionStorage.getItem(SESSION)) enterApp(false);
})();
