/* Gym 300 — demo podaci (localStorage). Zamjena za bazu podataka u produkciji. */
(function () {
  const KEYS = {
    settings: 'g300_settings',
    messages: 'g300_messages',
    members: 'g300_members',
  };

  const DAYS = ['ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota', 'nedjelja'];

  const DEFAULT_SETTINGS = {
    prices: { monthly: 50, daily: 7 },
    phone: '065 804 064',
    address: 'Vidovdanska 10, 79000 Prijedor',
    hours: [
      { open: '08:00', close: '23:00' },
      { open: '08:00', close: '23:00' },
      { open: '08:00', close: '23:00' },
      { open: '08:00', close: '23:00' },
      { open: '08:00', close: '23:00' },
      { open: '08:00', close: '23:00' },
      { open: '16:00', close: '21:00' },
    ],
  };

  const iso = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  const SEED_MEMBERS = [
    { id: 'm1', name: 'Marko Kovačević', phone: '065 112 334', plan: 'monthly', joined: iso(-210), expires: iso(18) },
    { id: 'm2', name: 'Ana Popović', phone: '066 908 221', plan: 'monthly', joined: iso(-95), expires: iso(3) },
    { id: 'm3', name: 'Nikola Jović', phone: '065 450 019', plan: 'monthly', joined: iso(-400), expires: iso(25) },
    { id: 'm4', name: 'Jelena Savić', phone: '065 771 802', plan: 'monthly', joined: iso(-30), expires: iso(-2) },
    { id: 'm5', name: 'Dejan Radić', phone: '066 230 115', plan: 'monthly', joined: iso(-160), expires: iso(11) },
    { id: 'm6', name: 'Milica Tadić', phone: '065 389 940', plan: 'monthly', joined: iso(-12), expires: iso(1) },
    { id: 'm7', name: 'Stefan Babić', phone: '065 604 772', plan: 'monthly', joined: iso(-300), expires: iso(29) },
    { id: 'm8', name: 'Ivana Marić', phone: '066 145 663', plan: 'monthly', joined: iso(-62), expires: iso(-9) },
    { id: 'm9', name: 'Bojan Lukić', phone: '065 921 038', plan: 'monthly', joined: iso(-45), expires: iso(14) },
    { id: 'm10', name: 'Sara Đurić', phone: '065 002 117', plan: 'monthly', joined: iso(-20), expires: iso(9) },
    { id: 'm11', name: 'Petar Vuković', phone: '066 580 404', plan: 'monthly', joined: iso(-130), expires: iso(6) },
    { id: 'm12', name: 'Teodora Ilić', phone: '065 333 290', plan: 'monthly', joined: iso(-75), expires: iso(21) },
  ];

  const SEED_MESSAGES = [
    {
      id: 'msg1', name: 'Luka Stanić', email: 'luka.s@example.com', phone: '065 210 998',
      interest: 'Mjesečna članarina',
      message: 'Pozdrav, da li mogu doći sutra oko 18h da pogledam teretanu prije nego što platim članarinu?',
      date: new Date(Date.now() - 1000 * 60 * 90).toISOString(), read: false,
    },
    {
      id: 'msg2', name: 'Maja Petrović', email: 'maja.p@example.com', phone: '',
      interest: 'Personalni trening',
      message: 'Zanima me da li imate trenera za početnike i koliko košta individualni plan treninga.',
      date: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(), read: false,
    },
    {
      id: 'msg3', name: 'Goran Mitrović', email: 'goran.m@example.com', phone: '066 777 145',
      interest: 'Dnevni trening',
      message: 'Dolazim u Prijedor na sedmicu dana poslovno. Može li se platiti dnevni trening karticom?',
      date: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), read: true,
    },
  ];

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* demo */ }
  };

  const toMin = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  window.G300 = {
    DAYS,
    getSettings() {
      const s = read(KEYS.settings, null);
      if (!s) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      return Object.assign(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), s);
    },
    saveSettings(s) { write(KEYS.settings, s); },
    resetSettings() { localStorage.removeItem(KEYS.settings); },

    getMessages() { return read(KEYS.messages, SEED_MESSAGES); },
    saveMessages(list) { write(KEYS.messages, list); },
    addMessage(msg) {
      const list = this.getMessages();
      list.unshift(Object.assign({ id: 'msg' + Date.now(), date: new Date().toISOString(), read: false }, msg));
      this.saveMessages(list);
    },

    getMembers() { return read(KEYS.members, SEED_MEMBERS); },
    saveMembers(list) { write(KEYS.members, list); },

    /** Index dana u sedmici, ponedjeljak = 0 */
    dayIndex(date = new Date()) { return (date.getDay() + 6) % 7; },

    /** Status otvorenosti za zadato vrijeme */
    openStatus(now = new Date()) {
      const hours = this.getSettings().hours;
      const i = this.dayIndex(now);
      const mins = now.getHours() * 60 + now.getMinutes();
      const today = hours[i];
      const o = toMin(today.open);
      const c = toMin(today.close);
      if (mins >= o && mins < c) {
        return { open: true, minutesLeft: c - mins, closes: today.close, dayIndex: i };
      }
      if (mins < o) return { open: false, opensDay: 'danas', opens: today.open, dayIndex: i };
      const next = hours[(i + 1) % 7];
      return { open: false, opensDay: 'sutra', opens: next.open, dayIndex: i };
    },

    formatLeft(m) {
      const h = Math.floor(m / 60);
      const r = m % 60;
      if (h === 0) return r + ' min';
      return h + ' h ' + (r ? r + ' min' : '');
    },
  };
})();
