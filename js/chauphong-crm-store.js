/* ==========================================================================
   CHÂU PHONG TECH — Auth, RBAC Hierarchy & CRM Data Store
   CÔNG TY TNHH CÔNG NGHỆ VÀ THƯƠNG MẠI CHÂU PHONG (MST: 0110692219)
   ========================================================================== */
(function () {
  'use strict';

  var KEYS = {
    roles: 'cp_crm_roles_v1',
    users: 'cp_crm_users_v1',
    lockVer: 'cp_crm_lock_v2',
    session: 'cp_crm_session_v1',
    rateLimit: 'cp_crm_rl_v1',
    customers: 'cp_crm_customers_v1',
    orders: 'cp_crm_orders_v1',
    customProducts: 'cp_crm_custom_products_v1',
    productOverrides: 'cp_crm_product_overrides_v1'
  };

  var SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  var MAX_LOGIN_FAILS = 5;
  var LOCKOUT_MS = 60 * 1000;
  var REGISTRATION_LOCKED = true;

  /* Compact Constant-Time Salted SHA-256 (UTF-8) */
  function sha256Hex(str) {
    var bytes = [];
    for (var ci = 0; ci < str.length; ci++) {
      var code = str.charCodeAt(ci);
      if (code < 0x80) bytes.push(code);
      else if (code < 0x800) { bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f)); }
      else if (code < 0xd800 || code >= 0xe000) { bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f)); }
      else {
        ci++;
        code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(ci) & 0x3ff));
        bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    var K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    for (var b64 = 7; b64 >= 0; b64--) bytes.push((bitLen / Math.pow(2, b64 * 8)) & 0xff);
    var W = new Array(64);
    for (var i = 0; i < bytes.length; i += 64) {
      for (var t = 0; t < 16; t++) {
        W[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3);
        var s1 = ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  function makeSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint8Array(8);
      window.crypto.getRandomValues(arr);
      return 'cp_' + Array.prototype.map.call(arr, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }
    return 'cp_' + Math.random().toString(16).slice(2, 10);
  }

  function constTimeEq(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function hashPw(salt, pw) { return sha256Hex(salt + ':' + pw); }
  function verifyPw(user, pw) {
    if (user && user.pwSalt && user.pwHash) {
      return constTimeEq(hashPw(user.pwSalt, pw), user.pwHash);
    }
    return false;
  }

  function getRoot() {
    return (document.body && document.body.getAttribute('data-root')) || '';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw, function (k, v) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
        return v;
      });
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* ---------- 1. Role Hierarchy & Permission Definitions (4 Cấp) ---------- */
  var PERMISSION_CATALOG = [
    { group: 'Cổng CRM & Tổng quan', items: [
      { key: 'crm.access', label: 'Truy cập trang Quản trị CRM nội bộ' }
    ]},
    { group: 'Quản lý Khách hàng', items: [
      { key: 'customers.view', label: 'Xem danh sách & hồ sơ khách hàng' },
      { key: 'customers.create', label: 'Thêm khách hàng mới / ghi chú CSKH' },
      { key: 'customers.edit', label: 'Chỉnh sửa hạng & thông tin khách hàng' },
      { key: 'customers.delete', label: 'Xóa hồ sơ khách hàng' }
    ]},
    { group: 'Quản lý Đơn hàng', items: [
      { key: 'orders.view', label: 'Xem toàn bộ đơn hàng hệ thống' },
      { key: 'orders.edit', label: 'Xác nhận & cập nhật trạng thái đơn hàng' },
      { key: 'orders.delete', label: 'Xóa / Hủy vĩnh viễn đơn hàng' },
      { key: 'orders.own_view', label: 'Xem lịch sử đơn hàng cá nhân' }
    ]},
    { group: 'Quản lý Sản phẩm & Kho', items: [
      { key: 'products.view', label: 'Xem bảng quản lý sản phẩm & tồn kho' },
      { key: 'products.create', label: 'Thêm sản phẩm mới lên website' },
      { key: 'products.edit', label: 'Chỉnh sửa giá bán, % giảm, tồn kho' },
      { key: 'products.delete', label: 'Ẩn / Xóa sản phẩm' }
    ]},
    { group: 'Phân cấp & Phân quyền Hệ thống', items: [
      { key: 'roles.manage', label: 'Quản lý tài khoản, cấp bậc & ma trận phân quyền' }
    ]}
  ];

  var DEFAULT_ROLES = {
    admin: {
      key: 'admin',
      name: 'Quản trị Hệ thống (Admin)',
      shortName: 'Admin Cấp 1',
      level: 1,
      color: '#dc2626',
      bg: '#fee2e2',
      desc: 'Cấp cao nhất: Toàn quyền quản trị CRM, Khách hàng, Đơn hàng, Kho Sản phẩm và Phân cấp/Phân quyền nhân sự.',
      perms: ['crm.access', 'customers.view', 'customers.create', 'customers.edit', 'customers.delete', 'orders.view', 'orders.edit', 'orders.delete', 'orders.own_view', 'products.view', 'products.create', 'products.edit', 'products.delete', 'roles.manage']
    },
    manager: {
      key: 'manager',
      name: 'Quản lý Kinh doanh (Manager)',
      shortName: 'Quản lý Cấp 2',
      level: 2,
      color: '#2563eb',
      bg: '#dbeafe',
      desc: 'Điều hành kinh doanh: Quản lý khách hàng, xử lý đơn hàng, điều chỉnh giá & thêm sản phẩm mới.',
      perms: ['crm.access', 'customers.view', 'customers.create', 'customers.edit', 'orders.view', 'orders.edit', 'orders.own_view', 'products.view', 'products.create', 'products.edit']
    },
    staff: {
      key: 'staff',
      name: 'Nhân viên Bán hàng & CSKH',
      shortName: 'Nhân viên Cấp 3',
      level: 3,
      color: '#0891b2',
      bg: '#cffafe',
      desc: 'Tư vấn & chăm sóc khách: Tiếp nhận khách mới, xử lý trạng thái đơn hàng, tra cứu sản phẩm (không sửa giá/phân quyền).',
      perms: ['crm.access', 'customers.view', 'customers.create', 'customers.edit', 'orders.view', 'orders.edit', 'orders.own_view', 'products.view']
    },
    customer: {
      key: 'customer',
      name: 'Khách hàng Thành viên',
      shortName: 'Khách hàng Cấp 4',
      level: 4,
      color: '#16a34a',
      bg: '#dcfce7',
      desc: 'Tài khoản mua sắm trên website: Theo dõi đơn hàng cá nhân, yêu cầu báo giá và ưu đãi thành viên.',
      perms: ['orders.own_view']
    }
  };

  /* ---------- 2. Default Admin User Only (Salted SHA-256 hash only, zero plaintext passwords) ---------- */
  var DEFAULT_USERS = [
    { id: 'USR-ADMIN', username: 'Admin', name: 'Quản trị viên (Admin)', email: 'admin@chauphongtech.vn', phone: '0972282266', pwSalt: 'cp_s_admin26', pwHash: '5dee88674abcd7262536145d934046ced32de9da55543053be85450422f827d1', role: 'admin', department: 'Ban Điều Hành', active: true, createdAt: '2026-12-08' }
  ];

  /* ---------- 3. Default Customers & Orders ---------- */
  var DEFAULT_CUSTOMERS = [
    { id: 'CUS-001', name: 'Công ty TNHH An Phát', phone: '0912345678', email: 'khachhang@congty.vn', company: 'Công ty TNHH An Phát', tier: 'Doanh nghiệp', source: 'Website / B2B', totalSpent: 80964000, ordersCount: 2, notes: 'Đã xuất VAT, quan tâm thêm Laptop HP EliteBook & Máy Scan Ricoh.', updatedAt: '2026-12-06' },
    { id: 'CUS-002', name: 'Tập đoàn Viễn thông Miền Bắc', phone: '0983456789', email: 'muasam@vienthongmb.vn', company: 'TĐ Viễn thông Miền Bắc', tier: 'VIP', source: 'Dự án IBS/DAS', totalSpent: 154200000, ordersCount: 4, notes: 'Khách hàng VIP lâu năm, thanh toán qua MB Bank.', updatedAt: '2026-12-05' },
    { id: 'CUS-003', name: 'Lê Minh Tuấn', phone: '0904556677', email: 'tuan.lm@gmail.com', company: 'Cá nhân / Sinh viên', tier: 'Tiềm năng', source: 'Deal Giờ Vàng', totalSpent: 26988000, ordersCount: 1, notes: 'Đặt HP OmniBook 5 AI áp dụng ưu đãi sinh viên.', updatedAt: '2026-12-05' },
    { id: 'CUS-004', name: 'Trường ĐH Công nghệ Hà Nội', phone: '02438889999', email: 'vattu@dhhn.edu.vn', company: 'ĐH Công nghệ HN', tier: 'Doanh nghiệp', source: 'Báo giá trực tuyến', totalSpent: 112500000, ordersCount: 2, notes: 'Yêu cầu báo giá 15 máy in Laser HP & 10 máy Scan 2 mặt.', updatedAt: '2026-12-04' },
    { id: 'CUS-005', name: 'Phạm Thu Hương', phone: '0977665544', email: 'huongpt@archstudio.vn', company: 'Arch Studio VN', tier: 'Mới', source: 'AI Agent 24/7', totalSpent: 3490000, ordersCount: 1, notes: 'Hỏi tư vấn máy in màu Epson & HP Smart Tank.', updatedAt: '2026-12-06' }
  ];

  var DEFAULT_ORDERS = [
    { id: 'CP-ORD-2605', customerId: 'CUS-001', customerName: 'Công ty TNHH An Phát', phone: '0912345678', address: 'Tòa nhà Charmvit, Trần Duy Hưng, Hà Nội', items: [{ id: 'CP-HP-04', name: 'Laptop HP OmniBook 5 AI 16-AF1048TU', qty: 3, price: 26988000 }], total: 80964000, status: 'Đang giao', payment: 'Chuyển khoản MB Bank (VAT)', assignee: 'Nguyễn Hoàng Nam', note: 'Giao kèm hóa đơn VAT & CO/CQ', createdAt: '2026-12-06 10:15' },
    { id: 'CP-ORD-2604', customerId: 'CUS-003', customerName: 'Lê Minh Tuấn', phone: '0904556677', address: '83 Hào Nam, Đống Đa, Hà Nội', items: [{ id: 'CP-HP-04', name: 'Laptop HP OmniBook 5 AI 16-AF1048TU', qty: 1, price: 26988000 }], total: 26988000, status: 'Hoàn thành', payment: 'Thanh toán khi nhận', assignee: 'Trần Minh Anh', note: 'Đã giao nội thành trong 2h', createdAt: '2026-12-05 16:40' },
    { id: 'CP-ORD-2603', customerId: 'CUS-004', customerName: 'Trường ĐH Công nghệ Hà Nội', phone: '02438889999', address: 'Xuân Thủy, Cầu Giấy, Hà Nội', items: [{ id: 'CP-VP-01', name: 'Máy in & Thiết bị văn phòng chính hãng', qty: 5, price: 7500000 }], total: 37500000, status: 'Đang xử lý', payment: 'Chuyển khoản công ty', assignee: 'Nguyễn Hoàng Nam', note: 'Chờ kỹ thuật kiểm định trước giao', createdAt: '2026-12-05 11:20' },
    { id: 'CP-ORD-2602', customerId: 'CUS-005', customerName: 'Phạm Thu Hương', phone: '0977665544', address: 'Hai Bà Trưng, Hà Nội', items: [{ id: 'CP-PRT-E-01', name: 'Máy in HP Smart Tank 580', qty: 1, price: 3490000 }], total: 3490000, status: 'Chờ xác nhận', payment: 'COD', assignee: 'Trần Minh Anh', note: 'Khách đặt từ Deal Giờ Vàng', createdAt: '2026-12-06 15:05' },
    { id: 'CP-ORD-2601', customerId: 'CUS-002', customerName: 'Tập đoàn Viễn thông Miền Bắc', phone: '0983456789', address: 'Phạm Hùng, Nam Từ Liêm, Hà Nội', items: [{ id: 'CP-SRV-01', name: 'Máy chủ HPE ProLiant Chính Hãng', qty: 2, price: 77100000 }], total: 154200000, status: 'Hoàn thành', payment: 'Chuyển khoản MB Bank (VAT)', assignee: 'Quản trị Châu Phong', note: 'Hợp đồng dự án hoàn tất', createdAt: '2026-12-03 09:30' }
  ];

  function ensureSeeds() {
    if (!localStorage.getItem(KEYS.roles)) saveJSON(KEYS.roles, DEFAULT_ROLES);
    if (!localStorage.getItem(KEYS.lockVer)) {
      saveJSON(KEYS.users, DEFAULT_USERS);
      localStorage.removeItem(KEYS.session);
      localStorage.removeItem(KEYS.rateLimit);
      try { localStorage.setItem(KEYS.lockVer, '1'); } catch (e) {}
    } else if (!localStorage.getItem(KEYS.users)) {
      saveJSON(KEYS.users, DEFAULT_USERS);
    }
    if (!localStorage.getItem(KEYS.customers)) saveJSON(KEYS.customers, DEFAULT_CUSTOMERS);
    if (!localStorage.getItem(KEYS.orders)) saveJSON(KEYS.orders, DEFAULT_ORDERS);
  }
  ensureSeeds();

  function getRoles() {
    var r = loadJSON(KEYS.roles, DEFAULT_ROLES);
    var dirty = false;
    Object.keys(DEFAULT_ROLES).forEach(function (k) {
      if (!r[k]) { r[k] = JSON.parse(JSON.stringify(DEFAULT_ROLES[k])); dirty = true; }
    });
    // Safeguard: Admin always keeps core access & RBAC management permissions
    ['crm.access', 'roles.manage'].forEach(function (pk) {
      if (r.admin && r.admin.perms.indexOf(pk) === -1) {
        r.admin.perms.push(pk);
        dirty = true;
      }
    });
    if (dirty) saveJSON(KEYS.roles, r);
    return r;
  }

  function getRawUsers() {
    var list = loadJSON(KEYS.users, DEFAULT_USERS);
    if (!Array.isArray(list)) return DEFAULT_USERS.slice();
    var migrated = false;
    list.forEach(function (u) {
      if (u && typeof u.password === 'string' && !u.pwHash) {
        u.pwSalt = makeSalt();
        u.pwHash = hashPw(u.pwSalt, u.password);
        delete u.password;
        migrated = true;
      }
    });
    if (migrated) saveJSON(KEYS.users, list);
    return list;
  }

  function sanitizeUserRecord(u) {
    if (!u) return null;
    return {
      id: u.id, username: u.username || '', name: u.name, email: u.email, phone: u.phone,
      role: u.role, department: u.department, active: u.active !== false, createdAt: u.createdAt
    };
  }

  function getUsers() {
    return getRawUsers().map(sanitizeUserRecord).filter(Boolean);
  }

  function getSessionUser() {
    var sid = loadJSON(KEYS.session, null);
    if (!sid || !sid.userId) return null;
    if (sid.expiresAt && Date.now() > sid.expiresAt) {
      localStorage.removeItem(KEYS.session);
      return null;
    }
    var users = getRawUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === sid.userId && users[i].active !== false) return sanitizeUserRecord(users[i]);
    }
    return null;
  }

  function hasPerm(perm) {
    var u = getSessionUser();
    if (!u) return false;
    var roles = getRoles();
    var role = roles[u.role];
    if (!role) return false;
    return role.perms.indexOf(perm) > -1;
  }

  function createSession(userId) {
    var now = Date.now();
    saveJSON(KEYS.session, { userId: userId, at: now, expiresAt: now + SESSION_TTL_MS });
  }

  function login(identifier, password) {
    var rl = loadJSON(KEYS.rateLimit, { fails: 0, lockedUntil: 0 });
    var now = Date.now();
    if (rl.lockedUntil && now < rl.lockedUntil) {
      var waitSec = Math.ceil((rl.lockedUntil - now) / 1000);
      return { ok: false, msg: 'Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ' + waitSec + ' giây.' };
    }
    var idNorm = String(identifier || '').trim().toLowerCase();
    var pw = String(password || '');
    var users = getRawUsers();
    for (var i = 0; i < users.length; i++) {
      var u = users[i];
      var matchId = (u.username && u.username.toLowerCase() === idNorm) ||
        (u.email && u.email.toLowerCase() === idNorm) ||
        (u.phone && u.phone === idNorm);
      if (matchId && verifyPw(u, pw)) {
        if (u.active === false) return { ok: false, msg: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ Quản trị viên.' };
        saveJSON(KEYS.rateLimit, { fails: 0, lockedUntil: 0 });
        createSession(u.id);
        return { ok: true, user: sanitizeUserRecord(u) };
      }
    }
    rl.fails = (rl.fails || 0) + 1;
    if (rl.fails >= MAX_LOGIN_FAILS) {
      rl.lockedUntil = now + LOCKOUT_MS;
      rl.fails = 0;
      saveJSON(KEYS.rateLimit, rl);
      return { ok: false, msg: 'Quá nhiều lần đăng nhập sai (' + MAX_LOGIN_FAILS + '/' + MAX_LOGIN_FAILS + '). Tạm khóa 60 giây.' };
    }
    saveJSON(KEYS.rateLimit, rl);
    return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu (' + (MAX_LOGIN_FAILS - rl.fails) + ' lượt còn lại).' };
  }

  function quickLogin() {
    return { ok: false, msg: 'Đăng nhập nhanh Demo đã bị khóa. Vui lòng đăng nhập bằng tài khoản Quản trị (Admin).' };
  }

  function register(payload) {
    if (REGISTRATION_LOCKED) {
      return { ok: false, msg: 'Chức năng tự đăng ký thường đã bị khóa. Vui lòng sử dụng "Đăng ký bằng Email Google (@gmail.com)" hoặc liên hệ Admin.' };
    }
    return { ok: false, msg: 'Chức năng tự đăng ký đã bị khóa.' };
  }

  function registerWithGoogleEmail(payload) {
    var name = String(payload.name || '').trim().slice(0, 80);
    var phone = String(payload.phone || '').trim().slice(0, 20);
    var email = String(payload.email || '').trim().toLowerCase().slice(0, 100);
    var password = String(payload.password || '');
    if (!name || !/^[0-9+\-\s]{8,18}$/.test(phone)) {
      return { ok: false, msg: 'Vui lòng nhập Họ tên và Số điện thoại / Zalo hợp lệ (8-18 số).' };
    }
    if (!/^[^\s@]+@(?:gmail\.com|googlemail\.com)$/.test(email)) {
      return { ok: false, msg: 'Chỉ chấp nhận địa chỉ Email Google (@gmail.com).' };
    }
    if (password.length < 6) {
      return { ok: false, msg: 'Mật khẩu phải có tối thiểu 6 ký tự.' };
    }
    var users = getRawUsers();
    for (var i = 0; i < users.length; i++) {
      if ((users[i].email && users[i].email.toLowerCase() === email) || (users[i].phone && users[i].phone === phone)) {
        return { ok: false, msg: 'Email Google hoặc Số điện thoại này đã tồn tại trên hệ thống.' };
      }
    }
    var salt = makeSalt();
    var newUser = {
      id: 'USR-' + Date.now().toString().slice(-5),
      username: email,
      name: name,
      email: email,
      phone: phone,
      pwSalt: salt,
      pwHash: hashPw(salt, password),
      role: 'customer',
      department: 'Đăng ký Email Google',
      authProvider: 'google-email',
      active: true,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.unshift(newUser);
    saveJSON(KEYS.users, users);
    createSession(newUser.id);

    upsertCustomerFromLead({
      name: name,
      phone: phone,
      email: email,
      company: 'Khách đăng ký Gmail',
      tier: 'Mới',
      source: 'Đăng ký Email Google',
      notes: 'Khách hàng đăng ký bằng Email Google (' + email + ').'
    });

    return { ok: true, user: sanitizeUserRecord(newUser) };
  }

  function changePassword(oldPw, newPw) {
    var cur = getSessionUser();
    if (!cur) return { ok: false, msg: 'Vui lòng đăng nhập trước khi đổi mật khẩu.' };
    var next = String(newPw || '');
    if (next.length < 6) return { ok: false, msg: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' };
    var users = getRawUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === cur.id) {
        if (!verifyPw(users[i], String(oldPw || ''))) {
          return { ok: false, msg: 'Mật khẩu hiện tại không đúng.' };
        }
        var salt = makeSalt();
        users[i].pwSalt = salt;
        users[i].pwHash = hashPw(salt, next);
        delete users[i].password;
        saveJSON(KEYS.users, users);
        return { ok: true, msg: 'Đổi mật khẩu thành công!' };
      }
    }
    return { ok: false, msg: 'Không tìm thấy tài khoản.' };
  }

  function logout() {
    localStorage.removeItem(KEYS.session);
  }

  /* ---------- Customer CRUD ---------- */
  function getCustomers() {
    return loadJSON(KEYS.customers, DEFAULT_CUSTOMERS);
  }

  function saveCustomer(cust) {
    if (cust.id && !hasPerm('customers.edit')) return getCustomers();
    if (!cust.id && !hasPerm('customers.create')) return getCustomers();
    var list = getCustomers();
    if (cust.id) {
      var found = false;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === cust.id) {
          list[i] = Object.assign({}, list[i], cust, { updatedAt: new Date().toISOString().slice(0, 10) });
          found = true;
          break;
        }
      }
      if (!found) list.unshift(cust);
    } else {
      cust.id = 'CUS-' + String(list.length + 1).padStart(3, '0') + '-' + Date.now().toString().slice(-3);
      cust.totalSpent = Number(cust.totalSpent || 0);
      cust.ordersCount = Number(cust.ordersCount || 0);
      cust.updatedAt = new Date().toISOString().slice(0, 10);
      list.unshift(cust);
    }
    saveJSON(KEYS.customers, list);
    return list;
  }

  function upsertCustomerFromLead(info) {
    var list = getCustomers();
    var phone = String(info.phone || '').trim();
    var match = null;
    for (var i = 0; i < list.length; i++) {
      if ((phone && list[i].phone === phone) || (info.email && list[i].email === info.email)) {
        match = list[i];
        break;
      }
    }
    var today = new Date().toISOString().slice(0, 10);
    if (match) {
      match.name = info.name || match.name;
      if (info.email) match.email = info.email;
      if (info.company) match.company = info.company;
      if (info.addSpent) {
        match.totalSpent = Number(match.totalSpent || 0) + Number(info.addSpent);
        match.ordersCount = Number(match.ordersCount || 0) + 1;
      }
      if (info.notes) match.notes = info.notes + (match.notes ? ' | ' + match.notes : '');
      match.updatedAt = today;
      saveJSON(KEYS.customers, list);
      return match;
    }
    var created = {
      id: 'CUS-' + Date.now().toString().slice(-5),
      name: info.name || 'Khách hàng mới',
      phone: phone,
      email: info.email || '',
      company: info.company || 'Khách lẻ',
      tier: info.tier || 'Mới',
      source: info.source || 'Website',
      totalSpent: Number(info.addSpent || 0),
      ordersCount: info.addSpent ? 1 : 0,
      notes: info.notes || '',
      updatedAt: today
    };
    list.unshift(created);
    saveJSON(KEYS.customers, list);
    return created;
  }

  function deleteCustomer(id) {
    if (!hasPerm('customers.delete')) return getCustomers();
    var list = getCustomers().filter(function (c) { return c.id !== id; });
    saveJSON(KEYS.customers, list);
    return list;
  }

  /* ---------- Orders CRUD ---------- */
  function getOrders() {
    var list = loadJSON(KEYS.orders, DEFAULT_ORDERS);
    var changed = false;
    list.forEach(function (o) {
      if (!o.total && o.items && o.items.length) {
        o.total = o.items.reduce(function (s, it) { return s + Number(it.price || 0) * Number(it.qty || 1); }, 0);
        changed = true;
      }
    });
    if (changed) saveJSON(KEYS.orders, list);
    return list;
  }

  function createOrder(ord) {
    var list = getOrders();
    var u = getSessionUser();
    var cust = upsertCustomerFromLead({
      name: ord.customerName,
      phone: ord.phone,
      email: ord.email || (u ? u.email : ''),
      company: ord.company || (u ? u.department : 'Khách Website'),
      source: ord.source || 'Đặt hàng Giỏ hàng',
      addSpent: ord.total || 0,
      notes: ord.note || 'Đơn hàng mới tạo từ website'
    });
    var rec = {
      id: 'CP-ORD-' + Date.now().toString().slice(-5),
      userId: u ? u.id : '',
      customerId: cust.id,
      customerName: ord.customerName,
      phone: ord.phone,
      address: ord.address || 'Hà Nội',
      items: ord.items || [],
      total: Number(ord.total || 0),
      status: ord.status || 'Chờ xác nhận',
      payment: ord.payment || 'Chuyển khoản / COD',
      assignee: ord.assignee || 'Trần Minh Anh',
      note: ord.note || '',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
    };
    list.unshift(rec);
    saveJSON(KEYS.orders, list);
    return rec;
  }

  function updateOrderStatus(id, status, note) {
    if (!hasPerm('orders.edit')) return getOrders();
    var list = getOrders();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        if (status) list[i].status = status;
        if (note != null) list[i].note = note;
        break;
      }
    }
    saveJSON(KEYS.orders, list);
    return list;
  }

  function deleteOrder(id) {
    if (!hasPerm('orders.delete')) return getOrders();
    var list = getOrders().filter(function (o) { return o.id !== id; });
    saveJSON(KEYS.orders, list);
    return list;
  }

  /* ---------- Product Storefront Sync & Overrides ---------- */
  function applyStorefrontOverrides() {
    if (!window.CP_PRODUCTS) return;
    var overrides = loadJSON(KEYS.productOverrides, {});
    var customList = loadJSON(KEYS.customProducts, []);

    window.CP_PRODUCTS.forEach(function (p) {
      if (overrides[p.id]) {
        Object.assign(p, overrides[p.id]);
      }
    });
    var cleaned = [];
    var removedStale = false;
    for (var j = 0; j < customList.length; j++) {
      var item = customList[j];
      var nm = String((item && (item.name || item.shortTitle)) || '').toLowerCase();
      var isStaleDup = item && String(item.id || '').indexOf('CP-CRM-') === 0 &&
        (nm.indexOf('msi ms-14s1') > -1 || nm.indexOf('msi pro dp21 14ma') > -1);
      if (isStaleDup) { removedStale = true; continue; }
      cleaned.push(item);
    }
    if (removedStale) saveJSON(KEYS.customProducts, cleaned);

    for (var i = cleaned.length - 1; i >= 0; i--) {
      var cp = cleaned[i];
      var exists = window.CP_PRODUCTS.some(function (x) { return x.id === cp.id; });
      if (!exists) window.CP_PRODUCTS.unshift(cp);
    }
    window.CP_PRODUCTS = window.CP_PRODUCTS.filter(function (p) { return !p._hidden; });
  }

  function upsertProduct(prod) {
    var customList = loadJSON(KEYS.customProducts, []);
    var overrides = loadJSON(KEYS.productOverrides, {});
    var inBase = (window.CP_PRODUCTS || []).some(function (x) {
      return x.id === prod.id && !customList.some(function (c) { return c.id === x.id; });
    });
    if (prod._hidden !== undefined && !hasPerm('products.delete')) return null;
    if ((prod.id || inBase) && !hasPerm('products.edit') && !hasPerm('products.delete')) return null;
    if (!prod.id && !hasPerm('products.create')) return null;

    if (inBase) {
      overrides[prod.id] = Object.assign({}, overrides[prod.id] || {}, {
        name: prod.name,
        shortTitle: prod.shortTitle || prod.name,
        price: Number(prod.price || 0),
        oldPrice: Number(prod.oldPrice || 0),
        discount: Number(prod.discount || 0),
        stock: Number(prod.stock == null ? 15 : prod.stock),
        warranty: prod.warranty || '24 tháng chính hãng',
        _hidden: !!prod._hidden
      });
      saveJSON(KEYS.productOverrides, overrides);
    } else {
      if (!prod.id) prod.id = 'CP-CRM-' + Date.now().toString().slice(-5);
      prod.shortTitle = prod.shortTitle || prod.name;
      prod.image = prod.image || 'img/products/real/cp-hp-04-1.jpg';
      prod.gallery = prod.gallery && prod.gallery.length ? prod.gallery : [prod.image];
      prod.attrs = prod.attrs || { cpu: prod.brand || 'Châu Phong', cpuFull: prod.name, ram: '16GB', ramFull: '16GB', ssd: '512GB', ssdFull: '512GB', gpu: 'Chính hãng', gpuFull: 'Chính hãng', os: 'Windows / Đa nền tảng' };
      var idx = -1;
      for (var i = 0; i < customList.length; i++) {
        if (customList[i].id === prod.id) { idx = i; break; }
      }
      if (idx > -1) customList[idx] = Object.assign({}, customList[idx], prod);
      else customList.unshift(prod);
      saveJSON(KEYS.customProducts, customList);
    }
    if (window.CP_PRODUCTS) {
      var target = window.CP_PRODUCTS.filter(function (x) { return x.id === prod.id; })[0];
      if (target) Object.assign(target, prod);
      else if (!prod._hidden) window.CP_PRODUCTS.unshift(prod);
    }
    return prod;
  }

  function getAllProductsForAdmin() {
    var base = (window.CP_PRODUCTS || []).slice();
    var overrides = loadJSON(KEYS.productOverrides, {});
    var customList = loadJSON(KEYS.customProducts, []);
    var seen = {};
    var out = [];
    customList.forEach(function (cp) { seen[cp.id] = true; out.push(Object.assign({ stock: 20, _isCustom: true }, cp)); });
    base.forEach(function (bp) {
      if (seen[bp.id]) return;
      seen[bp.id] = true;
      var ov = overrides[bp.id] || {};
      out.push(Object.assign({ stock: 18 }, bp, ov));
    });
    return out;
  }

  /* ---------- Role Matrix & User Management (Strictly Guarded by roles.manage) ---------- */
  function toggleRolePerm(roleKey, permKey) {
    if (!hasPerm('roles.manage')) return getRoles();
    if (roleKey === 'admin' && (permKey === 'crm.access' || permKey === 'roles.manage')) {
      return getRoles();
    }
    var roles = getRoles();
    var r = roles[roleKey];
    if (!r) return roles;
    var idx = r.perms.indexOf(permKey);
    if (idx > -1) r.perms.splice(idx, 1);
    else r.perms.push(permKey);
    saveJSON(KEYS.roles, roles);
    return roles;
  }

  function resetRoles() {
    if (!hasPerm('roles.manage')) return getRoles();
    var fresh = JSON.parse(JSON.stringify(DEFAULT_ROLES));
    saveJSON(KEYS.roles, fresh);
    return fresh;
  }

  function updateUserAccount(userId, patch) {
    if (!hasPerm('roles.manage')) return getUsers();
    var users = getRawUsers();
    var safePatch = {};
    if (patch.role && getRoles()[patch.role]) safePatch.role = patch.role;
    if (typeof patch.active === 'boolean') safePatch.active = patch.active;
    if (patch.department) safePatch.department = String(patch.department).slice(0, 80);
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId) {
        users[i] = Object.assign({}, users[i], safePatch);
        break;
      }
    }
    saveJSON(KEYS.users, users);
    return getUsers();
  }

  function addStaffOrUserAccount(data) {
    if (!hasPerm('roles.manage')) return null;
    var users = getRawUsers();
    var rawPw = String(data.password || '');
    if (rawPw.length < 6) return null;
    var salt = makeSalt();
    var roleKey = getRoles()[data.role] ? data.role : 'staff';
    var u = {
      id: 'USR-' + Date.now().toString().slice(-5),
      username: String(data.username || data.email || '').trim().slice(0, 60),
      name: String(data.name || '').trim().slice(0, 80),
      email: String(data.email || '').trim().toLowerCase().slice(0, 100),
      phone: String(data.phone || '').trim().slice(0, 20),
      pwSalt: salt,
      pwHash: hashPw(salt, rawPw),
      role: roleKey,
      department: String(data.department || 'Phòng Kinh Doanh').slice(0, 80),
      active: true,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.unshift(u);
    saveJSON(KEYS.users, users);
    return sanitizeUserRecord(u);
  }

  /* ---------- Shared Auth Modal UI (Đăng ký / Đăng nhập + CRM Quick Entry) ---------- */
  function openAuthModal(defaultTab) {
    var modal = document.getElementById('cp-auth-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-auth-modal';
      modal.className = 'cp-modal-backdrop';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }

    var activeTab = defaultTab === 'register' ? 'register' : 'login';

    function renderModal() {
      var u = getSessionUser();
      var roles = getRoles();
      var root = getRoot();

      if (u) {
        var r = roles[u.role] || roles.customer;
        modal.innerHTML =
          '<div class="cp-master-modal" style="max-width:480px">' +
            '<div class="cp-master-head">' +
              '<strong><i class="fa fa-user-circle" style="color:#2563eb"></i> Tài Khoản Châu Phong Tech</strong>' +
              '<button type="button" id="cp-auth-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;cursor:pointer">&times;</button>' +
            '</div>' +
            '<div style="padding:20px;display:grid;gap:12px">' +
              '<div style="display:flex;align-items:center;gap:12px;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0">' +
                '<div style="width:48px;height:48px;border-radius:50%;background:' + r.bg + ';color:' + r.color + ';display:grid;place-items:center;font-size:20px;font-weight:800">' + esc(u.name.charAt(0).toUpperCase()) + '</div>' +
                '<div style="flex:1">' +
                  '<div style="font-weight:800;font-size:15px;color:#0f172a">' + esc(u.name) + (u.username ? ' (' + esc(u.username) + ')' : '') + '</div>' +
                  '<div style="font-size:12px;color:#475569">' + esc(u.email) + ' · ' + esc(u.phone) + '</div>' +
                  '<span style="display:inline-block;margin-top:4px;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:' + r.bg + ';color:' + r.color + '">' + esc(r.name) + '</span>' +
                '</div>' +
              '</div>' +
              '<a href="' + root + 'pages/crm.html" class="btn-glow-red" style="justify-content:center;text-decoration:none"><i class="fa fa-th-large"></i> ' + (u.role === 'customer' ? 'Mở Cổng Khách Hàng &amp; Đơn Mua' : 'Vào Hệ Thống Quản Trị CRM &amp; Cấp Tài Khoản') + '</a>' +
              '<form id="cp-chpw-form" style="display:grid;gap:8px;background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #e2e8f0">' +
                '<div style="font-size:12.5px;font-weight:800;color:#1e3a8a"><i class="fa fa-key"></i> Đổi mật khẩu đăng nhập</div>' +
                '<div id="cp-chpw-msg" style="display:none;padding:6px 9px;border-radius:6px;font-size:12px;font-weight:600"></div>' +
                '<input id="cp-old-pw" type="password" required placeholder="Mật khẩu hiện tại *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' +
                '<input id="cp-new-pw" type="password" required minlength="6" placeholder="Mật khẩu mới (tối thiểu 6 ký tự) *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' +
                '<input id="cp-new-pw2" type="password" required minlength="6" placeholder="Nhập lại mật khẩu mới *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' +
                '<button type="submit" style="padding:8px;border-radius:6px;border:none;background:#1e3a8a;color:#fff;font-weight:700;cursor:pointer"><i class="fa fa-save"></i> Cập nhật mật khẩu</button>' +
              '</form>' +
              '<button type="button" id="cp-auth-logout" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;cursor:pointer"><i class="fa fa-sign-out"></i> Đăng xuất tài khoản</button>' +
            '</div>' +
          '</div>';
        modal.classList.add('open');
        modal.querySelector('#cp-auth-close').onclick = function () { modal.classList.remove('open'); };
        var chf = modal.querySelector('#cp-chpw-form');
        if (chf) chf.onsubmit = function (e) {
          e.preventDefault();
          var m = modal.querySelector('#cp-chpw-msg');
          var p1 = modal.querySelector('#cp-new-pw').value;
          var p2 = modal.querySelector('#cp-new-pw2').value;
          if (p1 !== p2) {
            m.style.display = 'block'; m.style.background = '#fee2e2'; m.style.color = '#b91c1c';
            m.textContent = 'Mật khẩu xác nhận không khớp.';
            return;
          }
          var res = changePassword(modal.querySelector('#cp-old-pw').value, p1);
          m.style.display = 'block';
          m.style.background = res.ok ? '#dcfce7' : '#fee2e2';
          m.style.color = res.ok ? '#15803d' : '#b91c1c';
          m.textContent = res.msg;
          if (res.ok) chf.reset();
        };
        modal.querySelector('#cp-auth-logout').onclick = function () {
          logout();
          modal.classList.remove('open');
          window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        };
        return;
      }

      var authMode = defaultTab === 'google' ? 'google' : 'login';

      function paintGuestModal() {
        modal.innerHTML =
          '<div class="cp-master-modal" style="max-width:460px">' +
            '<div class="cp-master-head">' +
              '<strong><i class="fa fa-user-circle-o" style="color:#d42333"></i> ' + (authMode === 'google' ? 'Đăng Ký Bằng Email Google' : 'Đăng Nhập Châu Phong Tech') + '</strong>' +
              '<button type="button" id="cp-auth-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;cursor:pointer">&times;</button>' +
            '</div>' +
            '<div style="padding:18px;overflow-y:auto">' +
              '<div class="cp-auth-tabs">' +
                '<button type="button" class="cp-auth-tab' + (authMode === 'login' ? ' active' : '') + '" data-atab="login">ĐĂNG NHẬP</button>' +
                '<button type="button" class="cp-auth-tab' + (authMode === 'google' ? ' active' : '') + '" data-atab="google"><i class="fa fa-google"></i> ĐĂNG KÝ GMAIL</button>' +
              '</div>' +
              '<div id="cp-auth-msg" style="display:none;margin-bottom:10px;padding:8px 10px;border-radius:6px;font-size:12.5px;font-weight:600"></div>' +
              (authMode === 'login' ?
                '<form id="cp-login-form" style="display:grid;gap:10px">' +
                  '<input id="cp-lg-id" required placeholder="Tên đăng nhập (Admin / Email Google / SĐT) *" autocomplete="username" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px">' +
                  '<input id="cp-lg-pw" type="password" required placeholder="Mật khẩu *" autocomplete="current-password" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px">' +
                  '<button type="submit" class="btn-glow-red" style="justify-content:center;padding:10px"><i class="fa fa-sign-in"></i> ĐĂNG NHẬP HỆ THỐNG</button>' +
                '</form>' +
                '<div style="margin-top:12px;padding-top:12px;border-top:1px dashed #cbd5e1;display:grid;gap:8px">' +
                  '<button type="button" id="cp-switch-google" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;font-size:13px;cursor:pointer"><i class="fa fa-google" style="color:#ea4335;font-size:15px"></i> Đăng ký bằng Email Google (@gmail.com)</button>' +
                '</div>'
                :
                '<div style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;padding:9px 11px;border-radius:8px;font-size:12px;margin-bottom:10px">' +
                  '<i class="fa fa-google" style="color:#ea4335"></i> <strong>Đăng ký bằng Email Google (@gmail.com):</strong> Tài khoản khách hàng mới sẽ theo dõi đơn hàng &amp; báo giá cá nhân (không truy cập dữ liệu quản trị CRM).' +
                '</div>' +
                '<form id="cp-google-reg-form" style="display:grid;gap:9px">' +
                  '<input id="cp-gr-email" type="email" required placeholder="Email Google của bạn (vd: ten@gmail.com) *" pattern="[^\\s@]+@(gmail|googlemail)\\.com" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                  '<input id="cp-gr-name" required placeholder="Họ và tên *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                  '<input id="cp-gr-phone" required placeholder="Số điện thoại / Zalo *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                  '<input id="cp-gr-pw" type="password" required minlength="6" placeholder="Tạo mật khẩu đăng nhập (tối thiểu 6 ký tự) *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                  '<button type="submit" class="btn-glow-red" style="justify-content:center;padding:10px"><i class="fa fa-google"></i> ĐĂNG KÝ BẰNG EMAIL GOOGLE</button>' +
                '</form>'
              ) +
            '</div>' +
          '</div>';

        modal.classList.add('open');
        modal.querySelector('#cp-auth-close').onclick = function () { modal.classList.remove('open'); };
        Array.prototype.forEach.call(modal.querySelectorAll('[data-atab]'), function (btn) {
          btn.onclick = function () { authMode = btn.getAttribute('data-atab'); paintGuestModal(); };
        });
        var swG = modal.querySelector('#cp-switch-google');
        if (swG) swG.onclick = function () { authMode = 'google'; paintGuestModal(); };

        var msgEl = modal.querySelector('#cp-auth-msg');
        function showMsg(text, ok) {
          msgEl.style.display = 'block';
          msgEl.style.background = ok ? '#dcfce7' : '#fee2e2';
          msgEl.style.color = ok ? '#15803d' : '#b91c1c';
          msgEl.textContent = text;
        }

        var lf = modal.querySelector('#cp-login-form');
        if (lf) lf.onsubmit = function (e) {
          e.preventDefault();
          var res = login(modal.querySelector('#cp-lg-id').value, modal.querySelector('#cp-lg-pw').value);
          if (!res.ok) { showMsg(res.msg, false); return; }
          modal.classList.remove('open');
          window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        };

        var gf = modal.querySelector('#cp-google-reg-form');
        if (gf) gf.onsubmit = function (e) {
          e.preventDefault();
          var res = registerWithGoogleEmail({
            email: modal.querySelector('#cp-gr-email').value,
            name: modal.querySelector('#cp-gr-name').value,
            phone: modal.querySelector('#cp-gr-phone').value,
            password: modal.querySelector('#cp-gr-pw').value
          });
          if (!res.ok) { showMsg(res.msg, false); return; }
          modal.classList.remove('open');
          window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        };
      }
      paintGuestModal();
    }

    renderModal();
  }

  window.CP_CRM = {
    PERMISSION_CATALOG: PERMISSION_CATALOG,
    getRoles: getRoles,
    getUsers: getUsers,
    getSessionUser: getSessionUser,
    hasPerm: hasPerm,
    login: login,
    quickLogin: quickLogin,
    register: register,
    registerWithGoogleEmail: registerWithGoogleEmail,
    changePassword: changePassword,
    logout: logout,
    getCustomers: getCustomers,
    saveCustomer: saveCustomer,
    upsertCustomerFromLead: upsertCustomerFromLead,
    deleteCustomer: deleteCustomer,
    getOrders: getOrders,
    createOrder: createOrder,
    updateOrderStatus: updateOrderStatus,
    deleteOrder: deleteOrder,
    applyStorefrontOverrides: applyStorefrontOverrides,
    upsertProduct: upsertProduct,
    getAllProductsForAdmin: getAllProductsForAdmin,
    toggleRolePerm: toggleRolePerm,
    resetRoles: resetRoles,
    updateUserAccount: updateUserAccount,
    addStaffOrUserAccount: addStaffOrUserAccount,
    openAuthModal: openAuthModal
  };

  window.CP_CRM.applyStorefrontOverrides();
})();
