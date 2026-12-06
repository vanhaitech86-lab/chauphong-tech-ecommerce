/* ==========================================================================
   CHÂU PHONG TECH — Auth, RBAC Hierarchy & CRM Data Store
   CÔNG TY TNHH CÔNG NGHỆ VÀ THƯƠNG MẠI CHÂU PHONG (MST: 0110692219)
   ========================================================================== */
(function () {
  'use strict';

  var KEYS = {
    roles: 'cp_crm_roles_v1',
    users: 'cp_crm_users_v1',
    session: 'cp_crm_session_v1',
    customers: 'cp_crm_customers_v1',
    orders: 'cp_crm_orders_v1',
    customProducts: 'cp_crm_custom_products_v1',
    productOverrides: 'cp_crm_product_overrides_v1'
  };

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
      return raw ? JSON.parse(raw) : fallback;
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

  /* ---------- 2. Default Demo Users ---------- */
  var DEFAULT_USERS = [
    { id: 'USR-ADMIN', name: 'Quản trị Châu Phong', email: 'admin@chauphongtech.vn', phone: '0972282266', password: 'Admin@123', role: 'admin', department: 'Ban Điều Hành', active: true, createdAt: '2026-11-01' },
    { id: 'USR-MGR', name: 'Nguyễn Hoàng Nam', email: 'quanly@chauphongtech.vn', phone: '0366046226', password: 'Manager@123', role: 'manager', department: 'Phòng Kinh Doanh B2B', active: true, createdAt: '2026-11-05' },
    { id: 'USR-STAFF', name: 'Trần Minh Anh', email: 'cskh@chauphongtech.vn', phone: '0988112233', password: 'Staff@123', role: 'staff', department: 'Tư Vấn & CSKH', active: true, createdAt: '2026-11-10' },
    { id: 'USR-CUST', name: 'Công ty TNHH An Phát', email: 'khachhang@congty.vn', phone: '0912345678', password: 'Khach@123', role: 'customer', department: 'Khách Doanh Nghiệp', active: true, createdAt: '2026-12-01' }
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
    if (!localStorage.getItem(KEYS.users)) saveJSON(KEYS.users, DEFAULT_USERS);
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

  function getUsers() {
    return loadJSON(KEYS.users, DEFAULT_USERS);
  }

  function getSessionUser() {
    var sid = loadJSON(KEYS.session, null);
    if (!sid || !sid.userId) return null;
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === sid.userId && users[i].active !== false) return users[i];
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

  function login(identifier, password) {
    var idNorm = String(identifier || '').trim().toLowerCase();
    var pw = String(password || '');
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      var u = users[i];
      if ((u.email.toLowerCase() === idNorm || u.phone === idNorm) && u.password === pw) {
        if (u.active === false) return { ok: false, msg: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ Quản trị viên.' };
        saveJSON(KEYS.session, { userId: u.id, at: Date.now() });
        return { ok: true, user: u };
      }
    }
    return { ok: false, msg: 'Sai Email/SĐT hoặc mật khẩu. Bạn có thể chọn tài khoản demo bên dưới để trải nghiệm nhanh!' };
  }

  function quickLogin(userId) {
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId && users[i].active !== false) {
        saveJSON(KEYS.session, { userId: users[i].id, at: Date.now() });
        return { ok: true, user: users[i] };
      }
    }
    return { ok: false, msg: 'Không tìm thấy tài khoản.' };
  }

  function register(payload) {
    var name = String(payload.name || '').trim();
    var phone = String(payload.phone || '').trim();
    var email = String(payload.email || '').trim().toLowerCase();
    var password = String(payload.password || '');
    var company = String(payload.company || '').trim();
    if (!name || !phone || !email || password.length < 4) {
      return { ok: false, msg: 'Vui lòng nhập đầy đủ Họ tên, SĐT, Email và Mật khẩu (tối thiểu 4 ký tự).' };
    }
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].email.toLowerCase() === email || users[i].phone === phone) {
        return { ok: false, msg: 'Email hoặc Số điện thoại này đã được đăng ký.' };
      }
    }
    var newUser = {
      id: 'USR-' + Date.now().toString().slice(-5),
      name: name,
      email: email,
      phone: phone,
      password: password,
      role: 'customer',
      department: company || 'Khách hàng Website',
      active: true,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.unshift(newUser);
    saveJSON(KEYS.users, users);
    saveJSON(KEYS.session, { userId: newUser.id, at: Date.now() });

    upsertCustomerFromLead({
      name: name,
      phone: phone,
      email: email,
      company: company || 'Cá nhân',
      tier: company ? 'Doanh nghiệp' : 'Mới',
      source: 'Đăng ký Thành viên',
      notes: 'Tài khoản mới đăng ký trên website Châu Phong Tech.'
    });

    return { ok: true, user: newUser };
  }

  function logout() {
    localStorage.removeItem(KEYS.session);
  }

  /* ---------- Customer CRUD ---------- */
  function getCustomers() {
    return loadJSON(KEYS.customers, DEFAULT_CUSTOMERS);
  }

  function saveCustomer(cust) {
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
    for (var i = customList.length - 1; i >= 0; i--) {
      var cp = customList[i];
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

  /* ---------- Role Matrix & User Management ---------- */
  function toggleRolePerm(roleKey, permKey) {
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
    var fresh = JSON.parse(JSON.stringify(DEFAULT_ROLES));
    saveJSON(KEYS.roles, fresh);
    return fresh;
  }

  function updateUserAccount(userId, patch) {
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].id === userId) {
        users[i] = Object.assign({}, users[i], patch);
        break;
      }
    }
    saveJSON(KEYS.users, users);
    return users;
  }

  function addStaffOrUserAccount(data) {
    var users = getUsers();
    var u = {
      id: 'USR-' + Date.now().toString().slice(-5),
      name: String(data.name || '').trim(),
      email: String(data.email || '').trim().toLowerCase(),
      phone: String(data.phone || '').trim(),
      password: String(data.password || '123456'),
      role: data.role || 'staff',
      department: data.department || 'Phòng Kinh Doanh',
      active: true,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    users.unshift(u);
    saveJSON(KEYS.users, users);
    return u;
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
                  '<div style="font-weight:800;font-size:15px;color:#0f172a">' + esc(u.name) + '</div>' +
                  '<div style="font-size:12px;color:#475569">' + esc(u.email) + ' · ' + esc(u.phone) + '</div>' +
                  '<span style="display:inline-block;margin-top:4px;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:' + r.bg + ';color:' + r.color + '">' + esc(r.name) + '</span>' +
                '</div>' +
              '</div>' +
              '<a href="' + root + 'pages/crm.html" class="btn-glow-red" style="justify-content:center;text-decoration:none"><i class="fa fa-th-large"></i> ' + (u.role === 'customer' ? 'Mở Cổng Khách Hàng &amp; Đơn Mua' : 'Vào Hệ Thống Quản Trị CRM') + '</a>' +
              '<button type="button" id="cp-auth-logout" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;cursor:pointer"><i class="fa fa-sign-out"></i> Đăng xuất tài khoản</button>' +
            '</div>' +
          '</div>';
        modal.classList.add('open');
        modal.querySelector('#cp-auth-close').onclick = function () { modal.classList.remove('open'); };
        modal.querySelector('#cp-auth-logout').onclick = function () {
          logout();
          modal.classList.remove('open');
          window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        };
        return;
      }

      modal.innerHTML =
        '<div class="cp-master-modal" style="max-width:480px">' +
          '<div class="cp-master-head">' +
            '<strong><i class="fa fa-user-circle-o" style="color:#1e3a8a"></i> Tài Khoản &amp; Cổng CRM Châu Phong</strong>' +
            '<button type="button" id="cp-auth-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;cursor:pointer">&times;</button>' +
          '</div>' +
          '<div style="padding:18px;overflow-y:auto">' +
            '<div class="cp-auth-tabs">' +
              '<button type="button" class="cp-auth-tab' + (activeTab === 'login' ? ' active' : '') + '" data-atab="login">ĐĂNG NHẬP</button>' +
              '<button type="button" class="cp-auth-tab' + (activeTab === 'register' ? ' active' : '') + '" data-atab="register">ĐĂNG KÝ</button>' +
            '</div>' +
            '<div id="cp-auth-msg" style="display:none;margin-bottom:10px;padding:8px 10px;border-radius:6px;font-size:12.5px;font-weight:600"></div>' +
            (activeTab === 'login' ?
              '<form id="cp-login-form" style="display:grid;gap:10px">' +
                '<input id="cp-lg-id" required placeholder="Email hoặc Số điện thoại *" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px">' +
                '<input id="cp-lg-pw" type="password" required placeholder="Mật khẩu *" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px">' +
                '<button type="submit" class="btn-glow-red" style="justify-content:center;padding:10px"><i class="fa fa-sign-in"></i> ĐĂNG NHẬP NGAY</button>' +
              '</form>' +
              '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed #cbd5e1">' +
                '<div style="font-size:11.8px;font-weight:700;color:#475569;margin-bottom:8px"><i class="fa fa-key"></i> Đăng nhập nhanh theo cấp bậc phân quyền (Demo):</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
                  '<button type="button" class="cp-demo-role-btn" data-qlogin="USR-ADMIN" style="border-color:#fca5a5;color:#b91c1c"><strong>Admin (Giám đốc)</strong><small>Toàn quyền CRM &amp; RBAC</small></button>' +
                  '<button type="button" class="cp-demo-role-btn" data-qlogin="USR-MGR" style="border-color:#93c5fd;color:#1d4ed8"><strong>Quản lý Sales</strong><small>Khách hàng, Đơn, SP</small></button>' +
                  '<button type="button" class="cp-demo-role-btn" data-qlogin="USR-STAFF" style="border-color:#67e8f9;color:#0e7490"><strong>Nhân viên CSKH</strong><small>Chăm sóc &amp; Đơn hàng</small></button>' +
                  '<button type="button" class="cp-demo-role-btn" data-qlogin="USR-CUST" style="border-color:#86efac;color:#15803d"><strong>Khách hàng</strong><small>Xem đơn của tôi</small></button>' +
                '</div>' +
              '</div>'
              :
              '<form id="cp-reg-form" style="display:grid;gap:9px">' +
                '<input id="cp-rg-name" required placeholder="Họ và tên / Tên doanh nghiệp *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                '<input id="cp-rg-phone" required placeholder="Số điện thoại / Zalo *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                '<input id="cp-rg-email" type="email" required placeholder="Email đăng nhập *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                '<input id="cp-rg-company" placeholder="Tên công ty (nếu cần xuất VAT)" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                '<input id="cp-rg-pw" type="password" required minlength="4" placeholder="Mật khẩu (tối thiểu 4 ký tự) *" style="padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
                '<button type="submit" class="btn-glow-red" style="justify-content:center;padding:10px"><i class="fa fa-user-plus"></i> TẠO TÀI KHOẢN KHÁCH HÀNG</button>' +
              '</form>'
            ) +
          '</div>' +
        '</div>';

      modal.classList.add('open');
      modal.querySelector('#cp-auth-close').onclick = function () { modal.classList.remove('open'); };
      Array.prototype.forEach.call(modal.querySelectorAll('[data-atab]'), function (btn) {
        btn.onclick = function () { activeTab = btn.getAttribute('data-atab'); renderModal(); };
      });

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

      Array.prototype.forEach.call(modal.querySelectorAll('[data-qlogin]'), function (qb) {
        qb.onclick = function () {
          var res = quickLogin(qb.getAttribute('data-qlogin'));
          if (res.ok) {
            modal.classList.remove('open');
            window.dispatchEvent(new CustomEvent('cp-auth-changed'));
          }
        };
      });

      var rf = modal.querySelector('#cp-reg-form');
      if (rf) rf.onsubmit = function (e) {
        e.preventDefault();
        var res = register({
          name: modal.querySelector('#cp-rg-name').value,
          phone: modal.querySelector('#cp-rg-phone').value,
          email: modal.querySelector('#cp-rg-email').value,
          company: modal.querySelector('#cp-rg-company').value,
          password: modal.querySelector('#cp-rg-pw').value
        });
        if (!res.ok) { showMsg(res.msg, false); return; }
        modal.classList.remove('open');
        window.dispatchEvent(new CustomEvent('cp-auth-changed'));
      };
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
