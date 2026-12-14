/* Dashboard: role-based sidebar + module views (overview, CRUD modules, reports, users). */
(function () {
  'use strict';
  var session = App.requireRole(null);
  if (!session) return;

  var view = document.getElementById('view');
  var sidebar = document.getElementById('sidebar');
  var current = 'overview';
  var searchQuery = '';

  var ICONS = {
    overview: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
    appointments: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    customers: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>',
    staff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/></svg>',
    services: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
    billing: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
    inventory: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
    reports: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="7" r="4"/><path d="M17 11a4 4 0 1 0 0-8M23 21v-2a4 4 0 0 0-3-3.87"/></svg>'
  };

  var NAV = [
    { key: 'overview', label: 'Overview', roles: ['admin', 'superadmin'] },
    { key: 'appointments', label: 'Appointments', roles: ['admin', 'superadmin'] },
    { key: 'customers', label: 'Customers', roles: ['admin', 'superadmin'] },
    { key: 'staff', label: 'Staff', roles: ['admin', 'superadmin'] },
    { key: 'services', label: 'Services', roles: ['admin', 'superadmin'] },
    { key: 'billing', label: 'Billing', roles: ['admin', 'superadmin'] },
    { key: 'inventory', label: 'Inventory', roles: ['admin', 'superadmin'] },
    { key: 'reports', label: 'Reports', roles: ['admin', 'superadmin'] },
    { key: 'users', label: 'User Management', roles: ['superadmin'] }
  ];

  /* Field config drives the generic add/edit modal. */
  var FORMS = {
    appointments: [
      { k: 'customer', label: 'Customer name', type: 'text', required: true },
      { k: 'service', label: 'Service', type: 'select', options: function () { return App.DB.list('services').map(function (s) { return s.name; }); } },
      { k: 'staff', label: 'Staff member', type: 'select', options: function () { return App.DB.list('staff').map(function (s) { return s.name; }); } },
      { k: 'date', label: 'Date', type: 'date', required: true },
      { k: 'time', label: 'Time', type: 'time', required: true },
      { k: 'status', label: 'Status', type: 'select', options: function () { return ['Pending', 'Confirmed', 'Completed', 'Cancelled']; } }
    ],
    customers: [
      { k: 'name', label: 'Full name', type: 'text', required: true },
      { k: 'phone', label: 'Phone', type: 'text', required: true },
      { k: 'notes', label: 'Notes', type: 'text' }
    ],
    staff: [
      { k: 'name', label: 'Full name', type: 'text', required: true },
      { k: 'role', label: 'Role', type: 'text', required: true },
      { k: 'phone', label: 'Phone', type: 'text' },
      { k: 'salary', label: 'Monthly salary (Rs)', type: 'number' }
    ],
    services: [
      { k: 'name', label: 'Service name', type: 'text', required: true },
      { k: 'category', label: 'Category', type: 'select', options: function () { return ['Hair', 'Skin', 'Makeup', 'Nails', 'Spa']; } },
      { k: 'price', label: 'Price (Rs)', type: 'number', required: true },
      { k: 'minutes', label: 'Duration (minutes)', type: 'number' }
    ],
    billing: [
      { k: 'customer', label: 'Customer name', type: 'text', required: true },
      { k: 'service', label: 'Service', type: 'text', required: true },
      { k: 'amount', label: 'Amount (Rs)', type: 'number', required: true },
      { k: 'method', label: 'Payment method', type: 'select', options: function () { return ['Cash', 'Card', 'Bank Transfer']; } },
      { k: 'status', label: 'Status', type: 'select', options: function () { return ['Paid', 'Unpaid']; } }
    ],
    inventory: [
      { k: 'item', label: 'Item name', type: 'text', required: true },
      { k: 'qty', label: 'Quantity', type: 'number', required: true },
      { k: 'unit', label: 'Unit', type: 'text', placeholder: 'bottles, kits...' },
      { k: 'minQty', label: 'Low-stock alert level', type: 'number' },
      { k: 'price', label: 'Unit price (Rs)', type: 'number' }
    ],
    users: [
      { k: 'name', label: 'Full name', type: 'text', required: true },
      { k: 'username', label: 'Username', type: 'text', required: true },
      { k: 'password', label: 'Password', type: 'text', required: true },
      { k: 'role', label: 'Role', type: 'select', options: function () { return ['admin', 'superadmin']; } }
    ]
  };

  var TABLES = {
    appointments: {
      title: 'Appointments', sub: 'Bookings aur unka status.',
      cols: ['Customer', 'Service', 'Staff', 'Date', 'Time', 'Status'],
      cells: function (r) { return [r.customer, r.service, r.staff, r.date, r.time, statusBadge(r.status)]; }
    },
    customers: {
      title: 'Customers', sub: 'Salon ke registered clients.',
      cols: ['Name', 'Phone', 'Notes'],
      cells: function (r) { return [r.name, r.phone, r.notes || '—']; }
    },
    staff: {
      title: 'Staff', sub: 'Team members aur salaries.',
      cols: ['Name', 'Role', 'Phone', 'Salary'],
      cells: function (r) { return [r.name, r.role, r.phone || '—', App.money(r.salary)]; }
    },
    services: {
      title: 'Services', sub: 'Price list aur duration.',
      cols: ['Service', 'Category', 'Price', 'Duration'],
      cells: function (r) { return [r.name, r.category, App.money(r.price), r.minutes + ' min']; }
    },
    billing: {
      title: 'Billing', sub: 'Invoices aur payments.',
      cols: ['Customer', 'Service', 'Amount', 'Method', 'Date', 'Status'],
      cells: function (r) { return [r.customer, r.service, App.money(r.amount), r.method, r.date, statusBadge(r.status)]; }
    },
    inventory: {
      title: 'Inventory', sub: 'Stock levels — red matlab low stock.',
      cols: ['Item', 'Qty', 'Unit', 'Unit Price', 'Stock'],
      cells: function (r) {
        var low = Number(r.qty) <= Number(r.minQty);
        return [r.item, r.qty, r.unit || '—', App.money(r.price), low ? '<span class="badge badge-red">Low stock</span>' : '<span class="badge badge-teal">OK</span>'];
      }
    },
    users: {
      title: 'User Management', sub: 'Admin aur super admin accounts.',
      cols: ['Name', 'Username', 'Role'],
      cells: function (r) { return [r.name, r.username, '<span class="badge ' + (r.role === 'superadmin' ? 'badge-gold' : 'badge-rose') + '">' + App.esc(r.role) + '</span>']; }
    }
  };

  function statusBadge(s) {
    var cls = s === 'Paid' || s === 'Completed' || s === 'Confirmed' ? 'badge-teal' :
              (s === 'Pending' || s === 'Unpaid' ? 'badge-gold' : 'badge-red');
    return '<span class="badge ' + cls + '">' + App.esc(s) + '</span>';
  }

  function buildSidebar() {
    var html = '<p class="side-head">Modules</p>';
    NAV.forEach(function (n) {
      if (n.roles.indexOf(session.role) === -1) return;
      html += '<button class="side-link' + (n.key === current ? ' active' : '') + '" data-view="' + n.key + '">' + ICONS[n.key] + '<span>' + n.label + '</span></button>';
    });
    sidebar.innerHTML = html;
    sidebar.querySelectorAll('.side-link').forEach(function (btn) {
      btn.addEventListener('click', function () { go(btn.dataset.view); closeDrawer(); });
    });
  }

  function go(key) {
    current = key;
    searchQuery = '';
    sidebar.querySelectorAll('.side-link').forEach(function (b) { b.classList.toggle('active', b.dataset.view === key); });
    if (key === 'overview') renderOverview();
    else if (key === 'reports') renderReports();
    else renderTable(key);
    window.scrollTo({ top: 0 });
  }

  function head(title, sub, showAdd) {
    return '<div class="view-head"><div><h1>' + title + '</h1><p>' + sub + '</p></div>' +
      (showAdd ? '<button class="btn btn-primary" id="addBtn">+ Add new</button>' : '') + '</div>';
  }

  function renderTable(key) {
    var cfg = TABLES[key];
    var rows = App.DB.list(key).filter(function (r) {
      if (!searchQuery) return true;
      return JSON.stringify(r).toLowerCase().indexOf(searchQuery.toLowerCase()) > -1;
    });
    var html = head(cfg.title, cfg.sub, true) +
      '<div class="toolbar"><input type="search" id="searchBox" placeholder="Search..." value="' + App.esc(searchQuery) + '" aria-label="Search records"></div>';
    if (!rows.length) {
      html += '<div class="card"><p class="empty">Koi record nahi mila. "Add new" se shuru karein.</p></div>';
    } else {
      html += '<div class="card"><div class="table-wrap"><table><thead><tr><th>#</th>';
      cfg.cols.forEach(function (c) { html += '<th>' + c + '</th>'; });
      html += '<th>Actions</th></tr></thead><tbody>';
      rows.forEach(function (r, i) {
        html += '<tr><td>' + (i + 1) + '</td>';
        cfg.cells(r).forEach(function (c) { html += '<td>' + c + '</td>'; });
        html += '<td><div class="row-actions">' +
          '<button class="btn btn-ghost btn-sm" data-edit="' + r.id + '">Edit</button>' +
          '<button class="btn btn-danger btn-sm" data-del="' + r.id + '">Delete</button></div></td></tr>';
      });
      html += '</tbody></table></div></div>';
    }
    view.innerHTML = html;
    wireTable(key);
  }

  function wireTable(key) {
    var addBtn = document.getElementById('addBtn');
    if (addBtn) addBtn.addEventListener('click', function () { openModal(key, null); });
    var box = document.getElementById('searchBox');
    if (box) box.addEventListener('input', function () { searchQuery = box.value; renderTable(key); var b = document.getElementById('searchBox'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); });
    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var row = App.DB.list(key).find(function (r) { return r.id === Number(b.dataset.edit); });
        openModal(key, row);
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (confirm('Kya aap waqai ye record delete karna chahte hain?')) {
          App.DB.remove(key, Number(b.dataset.del));
          App.toast('Record deleted.');
          renderTable(key);
        }
      });
    });
  }

  /* ---------- Generic modal form ---------- */
  var backdrop = document.getElementById('modalBackdrop');
  var modalForm = document.getElementById('modalForm');

  function openModal(key, row) {
    var fields = FORMS[key];
    if (!fields) return;
    document.getElementById('modalTitle').textContent = row ? 'Edit record' : 'Add new record';
    var html = '';
    fields.forEach(function (f) {
      var val = row ? row[f.k] : '';
      html += '<div class="field"><label for="f_' + f.k + '">' + f.label + '</label>';
      if (f.type === 'select') {
        html += '<select id="f_' + f.k + '">';
        f.options().forEach(function (o) {
          html += '<option' + (o === val ? ' selected' : '') + '>' + App.esc(o) + '</option>';
        });
        html += '</select>';
      } else {
        html += '<input type="' + f.type + '" id="f_' + f.k + '" value="' + App.esc(val) + '"' + (f.placeholder ? ' placeholder="' + f.placeholder + '"' : '') + '>';
      }
      html += '</div>';
    });
    html += '<p class="form-error" id="modalError" hidden></p><button type="submit" class="btn btn-primary btn-block">' + (row ? 'Save changes' : 'Add record') + '</button>';
    modalForm.innerHTML = html;
    modalForm.onsubmit = function (e) {
      e.preventDefault();
      var obj = {}, missing = false;
      fields.forEach(function (f) {
        var el = document.getElementById('f_' + f.k);
        var v = el.value.trim();
        if (f.required && !v) missing = true;
        obj[f.k] = f.type === 'number' ? Number(v || 0) : v;
      });
      var err = document.getElementById('modalError');
      if (missing) { err.textContent = 'Required fields (* marked) complete karein.'; err.hidden = false; return; }
      if (row) App.DB.update(key, row.id, obj);
      else App.DB.add(key, obj);
      closeModal();
      App.toast(row ? 'Record updated.' : 'Record added.');
      renderTable(key);
    };
    backdrop.hidden = false;
    var first = modalForm.querySelector('input, select');
    if (first) first.focus();
  }

  function closeModal() { backdrop.hidden = true; }

  document.getElementById('modalClose').addEventListener('click', closeModal);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !backdrop.hidden) closeModal(); });

  /* ---------- Overview ---------- */
  function renderOverview() {
    var appts = App.DB.list('appointments');
    var bills = App.DB.list('bills');
    var revenue = bills.filter(function (b) { return b.status === 'Paid'; })
      .reduce(function (s, b) { return s + Number(b.amount); }, 0);
    var pending = appts.filter(function (a) { return a.status === 'Pending'; }).length;
    var lowStock = App.DB.list('inventory').filter(function (i) { return Number(i.qty) <= Number(i.minQty); }).length;

    var counts = {};
    App.DB.list('services').forEach(function (s) {
      counts[s.name] = appts.filter(function (a) { return a.service === s.name; }).length;
    });
    var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 5);
    var max = Math.max.apply(null, top.map(function (t) { return counts[t]; }).concat([1]));

    var html = head('Overview', 'Assalam-o-alaikum, ' + App.esc(session.name) + ' — aaj ka salon snapshot.', false) +
      '<div class="kpi-grid">' +
      kpi('kpi-rose', 'Total Revenue (Paid)', App.money(revenue)) +
      kpi('kpi-gold', 'Appointments', appts.length + ' total · ' + pending + ' pending') +
      kpi('kpi-teal', 'Customers', App.DB.list('customers').length + ' registered') +
      kpi('kpi-plum', 'Low Stock Items', lowStock + ' need restock') +
      '</div>';

    html += '<div class="card"><h2>Bookings per service</h2><div class="chart-bars">';
    if (!top.length) html += '<p class="empty">No services yet.</p>';
    top.forEach(function (t) {
      html += '<div class="chart-col"><div class="chart-bar" style="height:' + Math.round(counts[t] / max * 100) + '%"></div><span>' + App.esc(t.split(' ')[0]) + ' (' + counts[t] + ')</span></div>';
    });
    html += '</div></div>';

    html += '<div class="card"><h2>Upcoming appointments</h2><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Service</th><th>Date</th><th>Time</th><th>Status</th></tr></thead><tbody>';
    appts.slice(0, 5).forEach(function (a) {
      html += '<tr><td>' + App.esc(a.customer) + '</td><td>' + App.esc(a.service) + '</td><td>' + a.date + '</td><td>' + a.time + '</td><td>' + statusBadge(a.status) + '</td></tr>';
    });
    if (!appts.length) html += '<tr><td colspan="5" class="empty">No appointments booked.</td></tr>';
    html += '</tbody></table></div></div>';

    view.innerHTML = html;
  }

  function kpi(color, label, value) {
    return '<div class="kpi ' + color + '"><div class="kpi-label">' + label + '</div><div class="kpi-value">' + value + '</div></div>';
  }

  /* ---------- Reports ---------- */
  function renderReports() {
    var bills = App.DB.list('bills');
    var paid = bills.filter(function (b) { return b.status === 'Paid'; });
    var unpaid = bills.filter(function (b) { return b.status === 'Unpaid'; });
    var sum = function (arr) { return arr.reduce(function (s, b) { return s + Number(b.amount); }, 0); };
    var byMethod = {};
    paid.forEach(function (b) { byMethod[b.method] = (byMethod[b.method] || 0) + Number(b.amount); });

    var html = head('Reports', 'Revenue summary — demo data se compute kiya gaya.', false) +
      '<div class="kpi-grid">' +
      kpi('kpi-rose', 'Collected', App.money(sum(paid))) +
      kpi('kpi-gold', 'Outstanding', App.money(sum(unpaid))) +
      kpi('kpi-teal', 'Invoices', bills.length + ' total') +
      '</div><div class="card"><h2>Revenue by payment method</h2><div class="table-wrap"><table><thead><tr><th>Method</th><th>Amount</th></tr></thead><tbody>';
    Object.keys(byMethod).forEach(function (m) {
      html += '<tr><td>' + App.esc(m) + '</td><td>' + App.money(byMethod[m]) + '</td></tr>';
    });
    if (!Object.keys(byMethod).length) html += '<tr><td colspan="2" class="empty">No paid invoices yet.</td></tr>';
    html += '</tbody></table></div></div>';
    view.innerHTML = html;
  }

  /* ---------- Wiring ---------- */
  document.getElementById('logoutBtn').addEventListener('click', App.logout);
  var menuBtn = document.getElementById('menuBtn');
  menuBtn.addEventListener('click', function () {
    var open = sidebar.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  function closeDrawer() { sidebar.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }

  document.getElementById('userChip').textContent = session.name + ' (' + session.role + ')';
  buildSidebar();
  go('overview');
})();