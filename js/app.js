/* Core: localStorage data store + auth helpers. Data lives only in this browser (demo). */
(function () {
  'use strict';

  var DB_KEY = 'glow_salon_db_v1';
  var SESSION_KEY = 'glow_salon_session';

  function seed() {
    return {
      users: [
        { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'Sara Ahmed' },
        { id: 2, username: 'superadmin', password: 'super123', role: 'superadmin', name: 'Bilal Khan' }
      ],
      customers: [
        { id: 1, name: 'Ayesha Malik', phone: '0300-1234567', notes: 'Prefers organic products' },
        { id: 2, name: 'Fatima Noor', phone: '0321-7654321', notes: 'Allergic to ammonia' },
        { id: 3, name: 'Zainab Ali', phone: '0333-5551234', notes: '' }
      ],
      staff: [
        { id: 1, name: 'Hina Raza', role: 'Senior Stylist', phone: '0345-1112223', salary: 60000 },
        { id: 2, name: 'Maryam Shah', role: 'Beautician', phone: '0301-4445556', salary: 45000 },
        { id: 3, name: 'Ali Hassan', role: 'Barber', phone: '0312-7778889', salary: 40000 }
      ],
      services: [
        { id: 1, name: 'Haircut & Styling', category: 'Hair', price: 1500, minutes: 45 },
        { id: 2, name: 'Facial (Gold)', category: 'Skin', price: 3500, minutes: 60 },
        { id: 3, name: 'Bridal Makeup', category: 'Makeup', price: 25000, minutes: 180 },
        { id: 4, name: 'Manicure', category: 'Nails', price: 1200, minutes: 40 }
      ],
      appointments: [
        { id: 1, customer: 'Ayesha Malik', service: 'Haircut & Styling', staff: 'Hina Raza', date: '2025-07-10', time: '11:00', status: 'Confirmed' },
        { id: 2, customer: 'Fatima Noor', service: 'Facial (Gold)', staff: 'Maryam Shah', date: '2025-07-10', time: '14:30', status: 'Pending' },
        { id: 3, customer: 'Zainab Ali', service: 'Bridal Makeup', staff: 'Hina Raza', date: '2025-07-12', time: '10:00', status: 'Confirmed' }
      ],
      bills: [
        { id: 1, customer: 'Ayesha Malik', service: 'Haircut & Styling', amount: 1500, method: 'Card', date: '2025-07-08', status: 'Paid' },
        { id: 2, customer: 'Zainab Ali', service: 'Manicure', amount: 1200, method: 'Cash', date: '2025-07-09', status: 'Paid' },
        { id: 3, customer: 'Fatima Noor', service: 'Facial (Gold)', amount: 3500, method: 'Cash', date: '2025-07-09', status: 'Unpaid' }
      ],
      inventory: [
        { id: 1, item: 'Shampoo (Pro Keratin)', qty: 24, unit: 'bottles', minQty: 10, price: 900 },
        { id: 2, item: 'Hair Color Tubes', qty: 8, unit: 'tubes', minQty: 10, price: 1400 },
        { id: 3, item: 'Facial Kits', qty: 15, unit: 'kits', minQty: 5, price: 2200 }
      ]
    };
  }

  var DB = {
    data: null,
    load: function () {
      try {
        var raw = localStorage.getItem(DB_KEY);
        this.data = raw ? JSON.parse(raw) : seed();
        if (!raw) this.save();
      } catch (e) {
        this.data = seed();
      }
      return this.data;
    },
    save: function () {
      try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); }
      catch (e) { console.warn('Storage full or unavailable', e); }
    },
    list: function (table) { return this.data[table] || []; },
    nextId: function (table) {
      var rows = this.list(table);
      return rows.length ? Math.max.apply(null, rows.map(function (r) { return r.id; })) + 1 : 1;
    },
    add: function (table, row) {
      row.id = this.nextId(table);
      this.list(table).push(row);
      this.save();
      return row;
    },
    update: function (table, id, patch) {
      var rows = this.list(table);
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].id === id) { Object.assign(rows[i], patch); this.save(); return rows[i]; }
      }
      return null;
    },
    remove: function (table, id) {
      var rows = this.list(table);
      var idx = rows.findIndex(function (r) { return r.id === id; });
      if (idx > -1) { rows.splice(idx, 1); this.save(); }
    }
  };

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
  }

  function requireRole(role) {
    var s = getSession();
    if (!s || (role && s.role !== role)) {
      window.location.href = 'index.html';
      return null;
    }
    return s;
  }

  function handleLogin(expectedRole, retryPage) {
    var u = document.getElementById('username').value.trim();
    var p = document.getElementById('password').value;
    var err = document.getElementById('formError');
    if (!u || !p) {
      err.textContent = 'Username aur password dono likhein.';
      err.hidden = false;
      return;
    }
    var user = DB.list('users').find(function (x) {
      return x.username === u && x.password === p && x.role === expectedRole;
    });
    if (!user) {
      err.textContent = 'Ghalat username ya password, ya ghalat login page.';
      err.hidden = false;
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, role: user.role, username: user.username }));
    window.location.href = 'dashboard.html';
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function money(n) { return 'Rs ' + Number(n || 0).toLocaleString('en-PK'); }

  function toast(msg, isErr) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  window.App = { DB: DB, getSession: getSession, requireRole: requireRole, handleLogin: handleLogin, logout: logout, esc: esc, money: money, toast: toast };
  DB.load();
})();