/* ==========================================================================
   CHÂU PHONG TECH — CRM Portal UI & RBAC Management Controller
   ========================================================================== */
(function () {
  'use strict';

  var CRM = window.CP_CRM;
  if (!CRM) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    if (!s) return '#';
    if (/^(?:javascript|data|vbscript):/i.test(s)) return '#';
    if (/^(?:https?:\/\/|mailto:|tel:|\/|\.\.?\/|img\/|pages\/|#)/i.test(s)) return s;
    return '#';
  }
  function money(n) { return Number(n || 0).toLocaleString('vi-VN') + ' ₫'; }

  var uiState = {
    tab: 'overview',
    custSearch: '',
    custTier: 'all',
    ordSearch: '',
    ordStatus: 'all',
    prodSearch: '',
    prodCat: 'all',
    prodPage: 1
  };

  function statusBadge(st) {
    var map = {
      'Chờ xác nhận': { bg: '#fef3c7', c: '#b45309' },
      'Đang xử lý': { bg: '#dbeafe', c: '#1d4ed8' },
      'Đang giao': { bg: '#e0e7ff', c: '#4338ca' },
      'Hoàn thành': { bg: '#dcfce7', c: '#15803d' },
      'Đã hủy': { bg: '#fee2e2', c: '#b91c1c' }
    };
    var x = map[st] || { bg: '#f1f5f9', c: '#334155' };
    return '<span class="cp-crm-badge" style="background:' + x.bg + ';color:' + x.c + '">' + esc(st) + '</span>';
  }

  function tierBadge(t) {
    var map = {
      'VIP': { bg: '#fef08a', c: '#a16207' },
      'Doanh nghiệp': { bg: '#dbeafe', c: '#1e40af' },
      'Tiềm năng': { bg: '#cffafe', c: '#0e7490' },
      'Mới': { bg: '#dcfce7', c: '#15803d' }
    };
    var x = map[t] || { bg: '#f1f5f9', c: '#334155' };
    return '<span class="cp-crm-badge" style="background:' + x.bg + ';color:' + x.c + '">' + esc(t || 'Mới') + '</span>';
  }

  /* ---------- Render Overview ---------- */
  function renderOverview(user) {
    var customers = CRM.getCustomers();
    var orders = CRM.getOrders();
    var products = CRM.getAllProductsForAdmin();
    var revenue = orders.filter(function (o) { return o.status !== 'Đã hủy'; })
      .reduce(function (s, o) { return s + Number(o.total || 0); }, 0);

    var statuses = ['Chờ xác nhận', 'Đang xử lý', 'Đang giao', 'Hoàn thành', 'Đã hủy'];
    var counts = {};
    statuses.forEach(function (st) { counts[st] = 0; });
    orders.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });

    return '<div class="cp-crm-toolbar">' +
      '<h2 style="margin:0;font-size:19px;color:#0f172a"><i class="fa fa-dashboard" style="color:#2563eb"></i> Tổng Quan Hệ Thống CRM Châu Phong Tech</h2>' +
      '<span style="font-size:12px;color:#64748b">Xin chào, <strong>' + esc(user.name) + '</strong></span>' +
    '</div>' +
    '<div class="cp-crm-kpis">' +
      '<div class="cp-crm-kpi" style="border-left:4px solid #2563eb"><small>Tổng Khách hàng CRM</small><strong>' + customers.length + '</strong></div>' +
      '<div class="cp-crm-kpi" style="border-left:4px solid #f59e0b"><small>Tổng Đơn hàng</small><strong>' + orders.length + '</strong></div>' +
      '<div class="cp-crm-kpi" style="border-left:4px solid #16a34a"><small>Tổng Doanh số (đã VAT)</small><strong style="color:#16a34a">' + money(revenue) + '</strong></div>' +
      '<div class="cp-crm-kpi" style="border-left:4px solid #dc2626"><small>Sản phẩm đang kinh doanh</small><strong>' + products.length + '</strong></div>' +
    '</div>' +
    '<div class="cp-grid-2">' +
      '<div class="cp-info-card">' +
        '<h3>Trạng thái Đơn hàng gần đây</h3>' +
        '<div style="display:grid;gap:8px">' +
          statuses.map(function (st) {
            var pct = orders.length ? Math.round((counts[st] / orders.length) * 100) : 0;
            return '<div>' +
              '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px">' + statusBadge(st) + '<strong>' + counts[st] + ' đơn (' + pct + '%)</strong></div>' +
              '<div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:#2563eb"></div></div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="cp-info-card">' +
        '<h3>Đơn hàng mới nhất trên Website</h3>' +
        '<div style="display:grid;gap:8px">' +
          orders.slice(0, 4).map(function (o) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px dashed #cbd5e1;padding-bottom:6px;font-size:12.5px">' +
              '<div><strong>' + esc(o.id) + '</strong> · ' + esc(o.customerName) + '<div style="font-size:11px;color:#64748b">' + esc(o.createdAt) + '</div></div>' +
              '<div style="text-align:right"><div style="color:#d42333;font-weight:800">' + money(o.total) + '</div>' + statusBadge(o.status) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- Render Customers Tab ---------- */
  function renderCustomersTab() {
    if (!CRM.hasPerm('customers.view')) {
      return '<div class="cp-info-card" style="text-align:center;padding:30px"><i class="fa fa-lock" style="font-size:34px;color:#dc2626"></i><h3>Bạn không có quyền truy cập Quản lý Khách hàng</h3></div>';
    }
    var canCreate = CRM.hasPerm('customers.create');
    var canEdit = CRM.hasPerm('customers.edit');
    var canDelete = CRM.hasPerm('customers.delete');

    var q = uiState.custSearch.toLowerCase();
    var list = CRM.getCustomers().filter(function (c) {
      if (uiState.custTier !== 'all' && c.tier !== uiState.custTier) return false;
      if (q && (c.name + ' ' + c.phone + ' ' + c.email + ' ' + c.company).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    return '<div class="cp-crm-toolbar">' +
        '<h2 style="margin:0;font-size:19px"><i class="fa fa-users" style="color:#2563eb"></i> Quản Lý Khách Hàng (' + list.length + ')</h2>' +
        (canCreate ? '<button type="button" class="btn-glow-red" id="crm-add-cust"><i class="fa fa-user-plus"></i> + Thêm Khách Hàng</button>' : '<span class="cp-crm-badge" style="background:#f1f5f9;color:#64748b">Chỉ xem</span>') +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
        '<input id="crm-cust-q" value="' + esc(uiState.custSearch) + '" placeholder="Tìm tên khách hàng, SĐT, email, công ty..." style="flex:1;min-width:220px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
        '<select id="crm-cust-tier" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
          '<option value="all">Tất cả phân hạng</option>' +
          ['VIP', 'Doanh nghiệp', 'Tiềm năng', 'Mới'].map(function (t) {
            return '<option value="' + t + '"' + (uiState.custTier === t ? ' selected' : '') + '>' + t + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +
      '<div class="cp-table-wrap"><table class="cp-table"><thead><tr>' +
        '<th>Mã KH</th><th>Khách hàng / Công ty</th><th>Liên hệ</th><th>Phân hạng</th><th>Nguồn</th><th>Doanh số</th><th>Ghi chú CSKH</th><th>Thao tác</th>' +
      '</tr></thead><tbody>' +
        list.map(function (c) {
          return '<tr>' +
            '<td><strong>' + esc(c.id) + '</strong></td>' +
            '<td><strong>' + esc(c.name) + '</strong><br><small style="color:#64748b">' + esc(c.company || '') + '</small></td>' +
            '<td><div><i class="fa fa-phone"></i> ' + esc(c.phone) + '</div><small style="color:#64748b">' + esc(c.email || '') + '</small></td>' +
            '<td>' + tierBadge(c.tier) + '</td>' +
            '<td><small>' + esc(c.source || 'Website') + '</small></td>' +
            '<td><strong style="color:#16a34a">' + money(c.totalSpent) + '</strong><br><small>' + (c.ordersCount || 0) + ' đơn</small></td>' +
            '<td style="max-width:220px"><small>' + esc(c.notes || '—') + '</small></td>' +
            '<td style="white-space:nowrap">' +
              (canEdit ? '<button type="button" class="cp-pill-btn" data-edit-cust="' + esc(c.id) + '" style="padding:4px 9px;font-size:11px"><i class="fa fa-pencil"></i> Sửa</button> ' : '') +
              (canDelete ? '<button type="button" class="cp-pill-btn" data-del-cust="' + esc(c.id) + '" style="padding:4px 9px;font-size:11px;color:#dc2626;border-color:#fca5a5"><i class="fa fa-trash"></i></button>' : '') +
              (!canEdit && !canDelete ? '<span style="color:#94a3b8;font-size:11px">Chỉ xem</span>' : '') +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>';
  }

  /* ---------- Render Orders Tab ---------- */
  function renderOrdersTab() {
    if (!CRM.hasPerm('orders.view')) {
      return '<div class="cp-info-card" style="text-align:center;padding:30px"><i class="fa fa-lock" style="font-size:34px;color:#dc2626"></i><h3>Bạn không có quyền truy cập Quản lý Đơn hàng</h3></div>';
    }
    var canEdit = CRM.hasPerm('orders.edit');
    var canDelete = CRM.hasPerm('orders.delete');
    var statuses = ['Chờ xác nhận', 'Đang xử lý', 'Đang giao', 'Hoàn thành', 'Đã hủy'];

    var q = uiState.ordSearch.toLowerCase();
    var list = CRM.getOrders().filter(function (o) {
      if (uiState.ordStatus !== 'all' && o.status !== uiState.ordStatus) return false;
      if (q && (o.id + ' ' + o.customerName + ' ' + o.phone).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    return '<div class="cp-crm-toolbar">' +
        '<h2 style="margin:0;font-size:19px"><i class="fa fa-shopping-bag" style="color:#2563eb"></i> Quản Lý Đơn Hàng (' + list.length + ')</h2>' +
        (canEdit ? '<button type="button" class="btn-glow-red" id="crm-add-order"><i class="fa fa-plus-circle"></i> + Tạo Đơn Hàng</button>' : '') +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
        '<input id="crm-ord-q" value="' + esc(uiState.ordSearch) + '" placeholder="Tìm mã đơn, tên khách hàng, SĐT..." style="flex:1;min-width:220px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
        '<select id="crm-ord-status" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
          '<option value="all">Tất cả trạng thái</option>' +
          statuses.map(function (st) {
            return '<option value="' + st + '"' + (uiState.ordStatus === st ? ' selected' : '') + '>' + st + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +
      '<div class="cp-table-wrap"><table class="cp-table"><thead><tr>' +
        '<th>Mã Đơn</th><th>Khách hàng &amp; Giao nhận</th><th>Sản phẩm đặt</th><th>Tổng tiền</th><th>Trạng thái xử lý</th><th>Phụ trách</th><th>Thao tác</th>' +
      '</tr></thead><tbody>' +
        list.map(function (o) {
          return '<tr>' +
            '<td><strong>' + esc(o.id) + '</strong><br><small style="color:#64748b">' + esc(o.createdAt) + '</small></td>' +
            '<td><strong>' + esc(o.customerName) + '</strong><br><small><i class="fa fa-phone"></i> ' + esc(o.phone) + ' · ' + esc(o.address || '') + '</small></td>' +
            '<td style="max-width:240px">' +
              (o.items && o.items.length ? o.items.map(function (it) {
                return '<div style="font-size:12px">• ' + esc(it.name) + ' <strong>(x' + it.qty + ')</strong></div>';
              }).join('') : '<small>' + esc(o.note || 'Đơn tư vấn') + '</small>') +
            '</td>' +
            '<td><strong style="color:#d42333">' + money(o.total) + '</strong><br><small style="color:#64748b">' + esc(o.payment || '') + '</small></td>' +
            '<td>' +
              (canEdit ?
                '<select data-ord-stat="' + esc(o.id) + '" style="padding:5px 7px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:700">' +
                  statuses.map(function (st) { return '<option value="' + st + '"' + (o.status === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
                '</select>'
                : statusBadge(o.status)) +
            '</td>' +
            '<td><small>' + esc(o.assignee || 'Chưa phân công') + '</small></td>' +
            '<td>' +
              (canDelete ? '<button type="button" class="cp-pill-btn" data-del-ord="' + esc(o.id) + '" style="padding:4px 9px;font-size:11px;color:#dc2626;border-color:#fca5a5"><i class="fa fa-trash"></i></button>' : '<span style="color:#94a3b8;font-size:11px">—</span>') +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>';
  }

  /* ---------- Render Products Tab ---------- */
  function renderProductsTab() {
    if (!CRM.hasPerm('products.view')) {
      return '<div class="cp-info-card" style="text-align:center;padding:30px"><i class="fa fa-lock" style="font-size:34px;color:#dc2626"></i><h3>Bạn không có quyền truy cập Kho Sản Phẩm</h3></div>';
    }
    var canCreate = CRM.hasPerm('products.create');
    var canEdit = CRM.hasPerm('products.edit');
    var canDelete = CRM.hasPerm('products.delete');

    var q = uiState.prodSearch.toLowerCase();
    var allProds = CRM.getAllProductsForAdmin();
    var filtered = allProds.filter(function (p) {
      if (uiState.prodCat !== 'all' && p.category !== uiState.prodCat) return false;
      if (q && (p.id + ' ' + p.name + ' ' + p.brand).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var pageSize = 15;
    var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (uiState.prodPage > totalPages) uiState.prodPage = 1;
    var slice = filtered.slice((uiState.prodPage - 1) * pageSize, uiState.prodPage * pageSize);
    var cats = window.CP_CATEGORIES || [];
    var root = (document.body.getAttribute('data-root')) || '../';

    return '<div class="cp-crm-toolbar">' +
        '<h2 style="margin:0;font-size:19px"><i class="fa fa-cubes" style="color:#2563eb"></i> Quản Lý Sản Phẩm Website (' + filtered.length + '/' + allProds.length + ')</h2>' +
        (canCreate ? '<button type="button" class="btn-glow-red" id="crm-add-prod"><i class="fa fa-plus"></i> + Thêm Sản Phẩm Mới</button>' : '<span class="cp-crm-badge" style="background:#fef3c7;color:#b45309">Vai trò hiện tại chỉ xem danh sách (không sửa giá)</span>') +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
        '<input id="crm-prod-q" value="' + esc(uiState.prodSearch) + '" placeholder="Tìm tên sản phẩm, mã SKU, hãng (HP, Canon, Ricoh...)" style="flex:1;min-width:220px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
        '<select id="crm-prod-cat" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px">' +
          '<option value="all">Tất cả 16 danh mục</option>' +
          cats.map(function (c) {
            return '<option value="' + esc(c.id) + '"' + (uiState.prodCat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +
      '<div class="cp-table-wrap"><table class="cp-table"><thead><tr>' +
        '<th>Ảnh</th><th>Mã / Tên sản phẩm</th><th>Danh mục &amp; Hãng</th><th>Giá bán</th><th>Giảm %</th><th>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th>' +
      '</tr></thead><tbody>' +
        slice.map(function (p) {
          return '<tr>' +
            '<td><img src="' + esc(safeUrl(root + (p.image || 'img/products/real/cp-hp-04-1.jpg'))) + '" style="width:46px;height:46px;object-fit:contain;border:1px solid #e2e8f0;border-radius:6px;background:#fff"></td>' +
            '<td style="max-width:280px"><strong>' + esc(p.shortTitle || p.name) + '</strong><br><small style="color:#64748b">ID: ' + esc(p.id) + '</small></td>' +
            '<td><small>' + esc(p.brand) + '<br>' + esc(p.category) + '</small></td>' +
            '<td><strong style="color:#d42333">' + (p.price > 0 ? money(p.price) : 'Liên hệ') + '</strong></td>' +
            '<td>' + (p.discount ? '<span class="cp-crm-badge" style="background:#fee2e2;color:#b91c1c">-' + p.discount + '%</span>' : '0%') + '</td>' +
            '<td><strong>' + (p.stock != null ? p.stock : 18) + '</strong></td>' +
            '<td>' + (p._hidden ? '<span class="cp-crm-badge" style="background:#e2e8f0;color:#475569">Đang ẩn</span>' : '<span class="cp-crm-badge" style="background:#dcfce7;color:#15803d">Đang bán</span>') + '</td>' +
            '<td style="white-space:nowrap">' +
              (canEdit ? '<button type="button" class="cp-pill-btn" data-edit-prod="' + esc(p.id) + '" style="padding:4px 9px;font-size:11px"><i class="fa fa-pencil"></i> Sửa</button> ' : '') +
              (canDelete ? '<button type="button" class="cp-pill-btn" data-toggle-prod="' + esc(p.id) + '" style="padding:4px 9px;font-size:11px;color:#b45309">' + (p._hidden ? 'Hiện' : 'Ẩn') + '</button>' : '') +
              (!canEdit && !canDelete ? '<span style="color:#94a3b8;font-size:11px">Chỉ xem</span>' : '') +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>' +
      (totalPages > 1 ? '<div style="display:flex;justify-content:center;gap:6px;margin-top:14px;flex-wrap:wrap">' +
        Array.from({ length: Math.min(totalPages, 12) }).map(function (_, i) {
          var n = i + 1;
          return '<button type="button" data-prod-page="' + n + '" style="padding:5px 10px;border-radius:6px;border:1px solid #cbd5e1;cursor:pointer;font-weight:700;' + (n === uiState.prodPage ? 'background:#1e3a8a;color:#fff;border-color:#1e3a8a' : 'background:#fff;color:#334155') + '">' + n + '</button>';
        }).join('') +
      '</div>' : '');
  }

  /* ---------- Render RBAC Hierarchy & Permissions Tab ---------- */
  function renderRbacTab() {
    if (!CRM.hasPerm('roles.manage')) {
      return '<div class="cp-info-card" style="text-align:center;padding:34px">' +
        '<i class="fa fa-shield" style="font-size:40px;color:#dc2626;margin-bottom:10px"></i>' +
        '<h3 style="margin:0 0 8px">Quyền Hạn Phân Cấp &amp; Phân Quyền Bị Giới Hạn</h3>' +
        '<p style="color:#475569;font-size:13.5px;max-width:520px;margin:0 auto 14px">Chỉ <strong>Admin Cấp 1 (Quản trị Hệ thống)</strong> mới được chỉnh sửa sơ đồ phân cấp, ma trận quyền và gán vai trò tài khoản.</p>' +
        '<button type="button" class="btn-glow-red" id="crm-switch-admin"><i class="fa fa-key"></i> Chuyển sang Tài khoản Admin Demo</button>' +
      '</div>';
    }

    var roles = CRM.getRoles();
    var roleKeys = ['admin', 'manager', 'staff', 'customer'];
    var users = CRM.getUsers();

    return '<div class="cp-crm-toolbar">' +
        '<h2 style="margin:0;font-size:19px"><i class="fa fa-sitemap" style="color:#dc2626"></i> Phân Cấp &amp; Phân Quyền Website (RBAC 4 Cấp)</h2>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="cp-pill-btn" id="crm-reset-roles"><i class="fa fa-undo"></i> Khôi phục Mặc định</button>' +
          '<button type="button" class="btn-glow-red" id="crm-add-user"><i class="fa fa-user-plus"></i> + Cấp Tài Khoản Mới</button>' +
        '</div>' +
      '</div>' +

      '<div class="cp-rbac-tree">' +
        roleKeys.map(function (rk) {
          var r = roles[rk];
          return '<div class="cp-rbac-tier" style="border-top:4px solid ' + r.color + '">' +
            '<span class="cp-crm-badge" style="background:' + r.bg + ';color:' + r.color + ';margin-bottom:6px">' + esc(r.shortName) + '</span>' +
            '<h4 style="margin:4px 0 6px;font-size:14px;color:#0f172a">' + esc(r.name) + '</h4>' +
            '<p style="margin:0;font-size:12px;color:#475569;line-height:1.45">' + esc(r.desc) + '</p>' +
            '<div style="margin-top:8px;font-size:11.5px;font-weight:700;color:#1e3a8a">Quyền đang cấp: ' + r.perms.length + ' chức năng</div>' +
          '</div>';
        }).join('') +
      '</div>' +

      '<h3 style="margin:0 0 10px;font-size:15.5px;color:#0f172a"><i class="fa fa-check-square-o"></i> Ma Trận Phân Quyền Chi Tiết (Bấm ô để Bật/Tắt quyền ngay)</h3>' +
      '<div class="cp-table-wrap" style="margin-bottom:20px"><table class="cp-table"><thead><tr>' +
        '<th>Chức năng / Quyền hạn</th>' +
        roleKeys.map(function (rk) { return '<th style="text-align:center">' + esc(roles[rk].shortName) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
        CRM.PERMISSION_CATALOG.map(function (grp) {
          return '<tr style="background:#f1f5f9"><td colspan="5"><strong>' + esc(grp.group) + '</strong></td></tr>' +
            grp.items.map(function (it) {
              return '<tr><td>' + esc(it.label) + ' <code style="font-size:11px;color:#64748b">(' + esc(it.key) + ')</code></td>' +
                roleKeys.map(function (rk) {
                  var checked = roles[rk].perms.indexOf(it.key) > -1;
                  var lockSelf = (rk === 'admin' && (it.key === 'roles.manage' || it.key === 'crm.access'));
                  return '<td style="text-align:center"><input type="checkbox" data-rbac-role="' + rk + '" data-rbac-perm="' + it.key + '"' + (checked ? ' checked' : '') + (lockSelf ? ' disabled title="Admin luôn giữ quyền quản trị cốt lõi"' : '') + ' style="width:17px;height:17px;cursor:pointer"></td>';
                }).join('') +
              '</tr>';
            }).join('');
        }).join('') +
      '</tbody></table></div>' +

      '<h3 style="margin:0 0 10px;font-size:15.5px;color:#0f172a"><i class="fa fa-id-badge"></i> Danh Sách Tài Khoản &amp; Gán Cấp Bậc (' + users.length + ')</h3>' +
      '<div class="cp-table-wrap"><table class="cp-table"><thead><tr>' +
        '<th>Họ tên</th><th>Email / SĐT</th><th>Phòng ban / Đơn vị</th><th>Phân cấp Vai trò</th><th>Trạng thái</th><th>Thao tác</th>' +
      '</tr></thead><tbody>' +
        users.map(function (u) {
          return '<tr>' +
            '<td><strong>' + esc(u.name) + '</strong></td>' +
            '<td><div>' + esc(u.email) + '</div><small style="color:#64748b">' + esc(u.phone) + '</small></td>' +
            '<td><small>' + esc(u.department || '—') + '</small></td>' +
            '<td>' +
              '<select data-user-role="' + esc(u.id) + '" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:700">' +
                roleKeys.map(function (rk) { return '<option value="' + rk + '"' + (u.role === rk ? ' selected' : '') + '>' + esc(roles[rk].shortName) + ' — ' + esc(roles[rk].name) + '</option>'; }).join('') +
              '</select>' +
            '</td>' +
            '<td>' + (u.active !== false ? '<span class="cp-crm-badge" style="background:#dcfce7;color:#15803d">Hoạt động</span>' : '<span class="cp-crm-badge" style="background:#fee2e2;color:#b91c1c">Đã khóa</span>') + '</td>' +
            '<td>' +
              (u.id !== 'USR-ADMIN' ? '<button type="button" class="cp-pill-btn" data-toggle-user="' + esc(u.id) + '" style="padding:4px 10px;font-size:11px">' + (u.active !== false ? 'Khóa' : 'Mở khóa') + '</button>' : '<small style="color:#64748b">Mặc định</small>') +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>';
  }

  /* ---------- Customer Portal (For Role = Customer) ---------- */
  function renderCustomerPortal(user, role) {
    var allOrders = CRM.getOrders();
    var myOrders = allOrders.filter(function (o) {
      return o.userId === user.id || o.phone === user.phone || (o.customerName && o.customerName === user.name);
    });

    return '<div class="cp-crm-shell">' +
      '<aside class="cp-crm-sidebar">' +
        '<div class="cp-crm-user-card">' +
          '<div style="width:42px;height:42px;border-radius:50%;background:' + role.bg + ';color:' + role.color + ';display:grid;place-items:center;font-weight:800;font-size:17px">' + esc(user.name.charAt(0).toUpperCase()) + '</div>' +
          '<div><div style="font-weight:800;font-size:13.5px">' + esc(user.name) + '</div><span class="cp-crm-badge" style="background:' + role.bg + ';color:' + role.color + '">' + esc(role.shortName) + '</span></div>' +
        '</div>' +
        '<div class="cp-crm-nav">' +
          '<button type="button" class="cp-crm-nav-btn active"><i class="fa fa-shopping-bag"></i> Đơn hàng của tôi (' + myOrders.length + ')</button>' +
          '<button type="button" class="cp-crm-nav-btn locked" title="Cần quyền Nhân viên / Quản lý"><i class="fa fa-lock"></i> Quản lý Khách hàng (Nội bộ)</button>' +
          '<button type="button" class="cp-crm-nav-btn locked" title="Cần quyền Quản lý / Admin"><i class="fa fa-lock"></i> Quản lý Sản phẩm (Nội bộ)</button>' +
          '<button type="button" class="cp-crm-nav-btn locked" title="Cần quyền Admin"><i class="fa fa-lock"></i> Phân cấp Phân quyền (Admin)</button>' +
          '<button type="button" class="cp-crm-nav-btn" id="crm-portal-switch"><i class="fa fa-exchange"></i> Đổi tài khoản Demo</button>' +
        '</div>' +
      '</aside>' +
      '<section class="cp-crm-main">' +
        '<h2 style="margin:0 0 10px;font-size:19px"><i class="fa fa-user-circle" style="color:#16a34a"></i> Cổng Thành Viên &amp; Theo Dõi Đơn Hàng Cá Nhân</h2>' +
        '<p style="font-size:13px;color:#475569;margin:0 0 14px">Bạn đang đăng nhập với cấp bậc <strong>' + esc(role.name) + '</strong>. Hệ thống phân quyền chỉ mở hiển thị đơn hàng thuộc về bạn. Để trải nghiệm giao diện quản trị CRM đầy đủ, bấm <strong>Đổi tài khoản Demo → Admin / Quản lý</strong>.</p>' +
        (!myOrders.length ? '<div class="cp-info-card">Bạn chưa có đơn hàng nào. <a href="../index.html#laptop-hp-catalog" style="color:#2563eb;font-weight:700">Mua sắm ngay &rarr;</a></div>' :
          '<div class="cp-table-wrap"><table class="cp-table"><thead><tr><th>Mã Đơn</th><th>Ngày đặt</th><th>Sản phẩm</th><th>Tổng thanh toán</th><th>Trạng thái</th></tr></thead><tbody>' +
            myOrders.map(function (o) {
              return '<tr><td><strong>' + esc(o.id) + '</strong></td><td>' + esc(o.createdAt) + '</td><td>' +
                (o.items || []).map(function (it) { return '<div>' + esc(it.name) + ' (x' + it.qty + ')</div>'; }).join('') +
                '</td><td><strong style="color:#d42333">' + money(o.total) + '</strong></td><td>' + statusBadge(o.status) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>') +
      '</section>' +
    '</div>';
  }

  /* ---------- Small Action Modals inside CRM ---------- */
  function openFormModal(title, fieldsHtml, onSubmit) {
    var m = $('#cp-crm-form-modal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'cp-crm-form-modal';
      m.className = 'cp-modal-backdrop';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('open'); });
    }
    m.innerHTML =
      '<div class="cp-master-modal" style="max-width:520px">' +
        '<div class="cp-master-head"><strong>' + title + '</strong><button type="button" id="crm-fm-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;cursor:pointer">&times;</button></div>' +
        '<form id="crm-fm-body" style="padding:18px;display:grid;gap:10px;overflow-y:auto">' + fieldsHtml +
          '<button type="submit" class="btn-glow-red" style="justify-content:center">Lưu Dữ Liệu Vào CRM</button>' +
        '</form>' +
      '</div>';
    m.classList.add('open');
    $('#crm-fm-close', m).onclick = function () { m.classList.remove('open'); };
    $('#crm-fm-body', m).onsubmit = function (e) {
      e.preventDefault();
      onSubmit(m);
      m.classList.remove('open');
      renderCRMPage();
    };
  }

  /* ---------- Main Render Controller ---------- */
  function renderCRMPage() {
    var root = $('#cp-crm-root');
    if (!root) return;

    var user = CRM.getSessionUser();
    var roles = CRM.getRoles();

    if (!user) {
      root.innerHTML =
        '<section class="cp-info-card" style="max-width:680px;margin:28px auto;padding:28px;text-align:center">' +
          '<i class="fa fa-lock" style="font-size:44px;color:#1e3a8a;margin-bottom:10px"></i>' +
          '<h1 style="margin:0 0 8px;font-size:22px;color:#0f172a">Đăng Nhập Hệ Thống CRM &amp; Phân Quyền Châu Phong Tech</h1>' +
          '<p style="margin:0 0 18px;font-size:13.5px;color:#475569">Vui lòng đăng nhập tài khoản để truy cập dữ liệu Khách hàng, Đơn hàng, Sản phẩm và Bảng phân cấp phân quyền.</p>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:18px">' +
            '<button type="button" class="btn-glow-red" id="crm-gate-login"><i class="fa fa-sign-in"></i> Đăng nhập / Đăng ký</button>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px">Hoặc chọn nhanh 1 vai trò bên dưới để kiểm tra phân cấp phân quyền:</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px">' +
            '<button type="button" class="cp-demo-role-btn" data-crm-quick="USR-ADMIN" style="border-color:#fca5a5;color:#b91c1c"><strong>Admin (Cấp 1)</strong><small>Toàn quyền CRM + RBAC</small></button>' +
            '<button type="button" class="cp-demo-role-btn" data-crm-quick="USR-MGR" style="border-color:#93c5fd;color:#1d4ed8"><strong>Quản lý (Cấp 2)</strong><small>KH, Đơn hàng, Sản phẩm</small></button>' +
            '<button type="button" class="cp-demo-role-btn" data-crm-quick="USR-STAFF" style="border-color:#67e8f9;color:#0e7490"><strong>Nhân viên (Cấp 3)</strong><small>CSKH &amp; Đơn hàng</small></button>' +
            '<button type="button" class="cp-demo-role-btn" data-crm-quick="USR-CUST" style="border-color:#86efac;color:#15803d"><strong>Khách hàng (Cấp 4)</strong><small>Đơn hàng cá nhân</small></button>' +
          '</div>' +
        '</section>';
      $('#crm-gate-login', root).onclick = function () { CRM.openAuthModal('login'); };
      $$('[data-crm-quick]', root).forEach(function (b) {
        b.onclick = function () {
          CRM.quickLogin(b.getAttribute('data-crm-quick'));
          window.dispatchEvent(new CustomEvent('cp-auth-changed'));
          renderCRMPage();
        };
      });
      return;
    }

    var role = roles[user.role] || roles.customer;
    if (!CRM.hasPerm('crm.access')) {
      root.innerHTML = renderCustomerPortal(user, role);
      var psw = $('#crm-portal-switch', root);
      if (psw) psw.onclick = function () { CRM.logout(); renderCRMPage(); window.dispatchEvent(new CustomEvent('cp-auth-changed')); };
      return;
    }

    var navItems = [
      { id: 'overview', label: 'Tổng quan CRM', icon: 'fa-dashboard', perm: 'crm.access' },
      { id: 'customers', label: 'Quản lý Khách hàng', icon: 'fa-users', perm: 'customers.view' },
      { id: 'orders', label: 'Quản lý Đơn hàng', icon: 'fa-shopping-bag', perm: 'orders.view' },
      { id: 'products', label: 'Quản lý Sản phẩm', icon: 'fa-cubes', perm: 'products.view' },
      { id: 'rbac', label: 'Phân cấp & Phân quyền', icon: 'fa-sitemap', perm: 'roles.manage' }
    ];

    var bodyHtml = '';
    if (uiState.tab === 'customers') bodyHtml = renderCustomersTab();
    else if (uiState.tab === 'orders') bodyHtml = renderOrdersTab();
    else if (uiState.tab === 'products') bodyHtml = renderProductsTab();
    else if (uiState.tab === 'rbac') bodyHtml = renderRbacTab();
    else bodyHtml = renderOverview(user);

    root.innerHTML =
      '<div class="cp-crm-shell">' +
        '<aside class="cp-crm-sidebar">' +
          '<div class="cp-crm-user-card">' +
            '<div style="width:42px;height:42px;border-radius:50%;background:' + role.bg + ';color:' + role.color + ';display:grid;place-items:center;font-weight:800;font-size:17px">' + esc(user.name.charAt(0).toUpperCase()) + '</div>' +
            '<div style="min-width:0"><div style="font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(user.name) + '</div><span class="cp-crm-badge" style="background:' + role.bg + ';color:' + role.color + '">' + esc(role.shortName) + '</span></div>' +
          '</div>' +
          '<div class="cp-crm-nav">' +
            navItems.map(function (nv) {
              var allowed = CRM.hasPerm(nv.perm);
              return '<button type="button" class="cp-crm-nav-btn' + (uiState.tab === nv.id ? ' active' : '') + (allowed ? '' : ' locked') + '" data-crm-nav="' + nv.id + '">' +
                '<span><i class="fa ' + nv.icon + '"></i> ' + nv.label + '</span>' +
                (allowed ? '' : '<i class="fa fa-lock"></i>') +
              '</button>';
            }).join('') +
          '</div>' +
          '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;display:grid;gap:6px">' +
            '<button type="button" id="crm-switch-role" class="cp-pill-btn" style="justify-content:center;font-size:12px"><i class="fa fa-exchange"></i> Đổi Tài Khoản / Vai Trò</button>' +
            '<a href="../index.html" class="cp-pill-btn" style="justify-content:center;font-size:12px;text-decoration:none"><i class="fa fa-store"></i> Về Trang Bán Hàng</a>' +
          '</div>' +
        '</aside>' +
        '<section class="cp-crm-main">' + bodyHtml + '</section>' +
      '</div>';

    $$('[data-crm-nav]', root).forEach(function (b) {
      b.onclick = function () {
        uiState.tab = b.getAttribute('data-crm-nav');
        renderCRMPage();
      };
    });
    $('#crm-switch-role', root).onclick = function () {
      CRM.logout();
      window.dispatchEvent(new CustomEvent('cp-auth-changed'));
      renderCRMPage();
    };

    var swAdmin = $('#crm-switch-admin', root);
    if (swAdmin) swAdmin.onclick = function () {
      CRM.quickLogin('USR-ADMIN');
      window.dispatchEvent(new CustomEvent('cp-auth-changed'));
      renderCRMPage();
    };

    /* Bind Customers Events */
    var cq = $('#crm-cust-q', root);
    if (cq) cq.oninput = function () { uiState.custSearch = cq.value; renderCRMPage(); var f = $('#crm-cust-q'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
    var ct = $('#crm-cust-tier', root);
    if (ct) ct.onchange = function () { uiState.custTier = ct.value; renderCRMPage(); };
    var addCustBtn = $('#crm-add-cust', root);
    if (addCustBtn) addCustBtn.onclick = function () {
      openFormModal('Thêm Khách Hàng Mới',
        '<input id="fc-name" required placeholder="Họ tên / Tên khách hàng *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fc-phone" required placeholder="Số điện thoại / Zalo *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fc-email" placeholder="Email" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fc-comp" placeholder="Công ty / Đơn vị" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<select id="fc-tier" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px"><option>Mới</option><option>Tiềm năng</option><option>Doanh nghiệp</option><option>VIP</option></select>' +
        '<textarea id="fc-note" rows="2" placeholder="Ghi chú nhu cầu CSKH..." style="padding:8px;border:1px solid #cbd5e1;border-radius:6px"></textarea>',
        function (m) {
          CRM.saveCustomer({
            name: $('#fc-name', m).value, phone: $('#fc-phone', m).value,
            email: $('#fc-email', m).value, company: $('#fc-comp', m).value,
            tier: $('#fc-tier', m).value, source: 'CRM Nhập tay', notes: $('#fc-note', m).value
          });
        });
    };
    $$('[data-edit-cust]', root).forEach(function (b) {
      b.onclick = function () {
        var cid = b.getAttribute('data-edit-cust');
        var cur = CRM.getCustomers().filter(function (x) { return x.id === cid; })[0];
        if (!cur) return;
        openFormModal('Cập Nhật Khách Hàng: ' + esc(cur.name),
          '<input id="fc-name" required value="' + esc(cur.name) + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<input id="fc-phone" required value="' + esc(cur.phone) + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<input id="fc-comp" value="' + esc(cur.company || '') + '" placeholder="Công ty" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<select id="fc-tier" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
            ['Mới', 'Tiềm năng', 'Doanh nghiệp', 'VIP'].map(function (t) { return '<option' + (cur.tier === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
          '</select>' +
          '<textarea id="fc-note" rows="3" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' + esc(cur.notes || '') + '</textarea>',
          function (m) {
            CRM.saveCustomer({ id: cur.id, name: $('#fc-name', m).value, phone: $('#fc-phone', m).value, company: $('#fc-comp', m).value, tier: $('#fc-tier', m).value, notes: $('#fc-note', m).value });
          });
      };
    });
    $$('[data-del-cust]', root).forEach(function (b) {
      b.onclick = function () { CRM.deleteCustomer(b.getAttribute('data-del-cust')); renderCRMPage(); };
    });

    /* Bind Orders Events */
    var oq = $('#crm-ord-q', root);
    if (oq) oq.oninput = function () { uiState.ordSearch = oq.value; renderCRMPage(); var f = $('#crm-ord-q'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
    var os = $('#crm-ord-status', root);
    if (os) os.onchange = function () { uiState.ordStatus = os.value; renderCRMPage(); };
    $$('[data-ord-stat]', root).forEach(function (sel) {
      sel.onchange = function () { CRM.updateOrderStatus(sel.getAttribute('data-ord-stat'), sel.value); renderCRMPage(); };
    });
    $$('[data-del-ord]', root).forEach(function (b) {
      b.onclick = function () { CRM.deleteOrder(b.getAttribute('data-del-ord')); renderCRMPage(); };
    });
    var addOrdBtn = $('#crm-add-order', root);
    if (addOrdBtn) addOrdBtn.onclick = function () {
      openFormModal('Tạo Đơn Hàng CRM Mới',
        '<input id="fo-name" required placeholder="Tên khách hàng / Công ty *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fo-phone" required placeholder="SĐT *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fo-prod" required placeholder="Tên sản phẩm đặt *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fo-total" type="number" required placeholder="Tổng giá trị (VNĐ) *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">',
        function (m) {
          var tot = Number($('#fo-total', m).value || 0);
          CRM.createOrder({
            customerName: $('#fo-name', m).value,
            phone: $('#fo-phone', m).value,
            items: [{ id: 'CUSTOM', name: $('#fo-prod', m).value, qty: 1, price: tot }],
            total: tot,
            assignee: user.name,
            source: 'CRM Tạo đơn trực tiếp'
          });
        });
    };

    /* Bind Products Events */
    var pq = $('#crm-prod-q', root);
    if (pq) pq.oninput = function () { uiState.prodSearch = pq.value; uiState.prodPage = 1; renderCRMPage(); var f = $('#crm-prod-q'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
    var pc = $('#crm-prod-cat', root);
    if (pc) pc.onchange = function () { uiState.prodCat = pc.value; uiState.prodPage = 1; renderCRMPage(); };
    $$('[data-prod-page]', root).forEach(function (b) {
      b.onclick = function () { uiState.prodPage = Number(b.getAttribute('data-prod-page')); renderCRMPage(); };
    });
    var addProdBtn = $('#crm-add-prod', root);
    if (addProdBtn) addProdBtn.onclick = function () {
      var cats = window.CP_CATEGORIES || [];
      openFormModal('Thêm Sản Phẩm Mới Lên Website',
        '<input id="fp-name" required placeholder="Tên sản phẩm đầy đủ *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fp-brand" required value="HP" placeholder="Hãng sản xuất (HP, Canon, Ricoh...)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<select id="fp-cat" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' + cats.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('') + '</select>' +
        '<input id="fp-price" type="number" required placeholder="Giá khuyến mại (VNĐ) *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fp-stock" type="number" value="20" placeholder="Số lượng tồn kho" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">',
        function (m) {
          var pr = Number($('#fp-price', m).value || 0);
          CRM.upsertProduct({
            name: $('#fp-name', m).value,
            brand: $('#fp-brand', m).value,
            category: $('#fp-cat', m).value,
            price: pr,
            oldPrice: Math.round(pr * 1.15),
            discount: 15,
            stock: Number($('#fp-stock', m).value || 20)
          });
        });
    };
    $$('[data-edit-prod]', root).forEach(function (b) {
      b.onclick = function () {
        var pid = b.getAttribute('data-edit-prod');
        var cur = CRM.getAllProductsForAdmin().filter(function (x) { return x.id === pid; })[0];
        if (!cur) return;
        openFormModal('Cập Nhật Sản Phẩm: ' + esc(cur.shortTitle || cur.name),
          '<input id="fp-name" required value="' + esc(cur.name) + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<input id="fp-price" type="number" value="' + Number(cur.price || 0) + '" placeholder="Giá bán (VNĐ)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<input id="fp-disc" type="number" min="0" max="80" value="' + Number(cur.discount || 0) + '" placeholder="% Giảm giá" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<input id="fp-stock" type="number" min="0" value="' + Number(cur.stock != null ? cur.stock : 18) + '" placeholder="Số lượng tồn kho" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">',
          function (m) {
            CRM.upsertProduct({
              id: cur.id,
              name: $('#fp-name', m).value,
              shortTitle: $('#fp-name', m).value,
              price: Number($('#fp-price', m).value || 0),
              discount: Number($('#fp-disc', m).value || 0),
              stock: Number($('#fp-stock', m).value || 0)
            });
          });
      };
    });
    $$('[data-toggle-prod]', root).forEach(function (b) {
      b.onclick = function () {
        var pid = b.getAttribute('data-toggle-prod');
        var cur = CRM.getAllProductsForAdmin().filter(function (x) { return x.id === pid; })[0];
        if (!cur) return;
        CRM.upsertProduct({ id: cur.id, name: cur.name, price: cur.price, _hidden: !cur._hidden });
        renderCRMPage();
      };
    });

    /* Bind RBAC Events */
    var resetBtn = $('#crm-reset-roles', root);
    if (resetBtn) resetBtn.onclick = function () {
      CRM.resetRoles();
      renderCRMPage();
    };
    $$('[data-rbac-perm]', root).forEach(function (chk) {
      chk.onchange = function () {
        CRM.toggleRolePerm(chk.getAttribute('data-rbac-role'), chk.getAttribute('data-rbac-perm'));
        renderCRMPage();
      };
    });
    $$('[data-user-role]', root).forEach(function (sel) {
      sel.onchange = function () {
        CRM.updateUserAccount(sel.getAttribute('data-user-role'), { role: sel.value });
        window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        renderCRMPage();
      };
    });
    $$('[data-toggle-user]', root).forEach(function (b) {
      b.onclick = function () {
        var uid = b.getAttribute('data-toggle-user');
        var cur = CRM.getUsers().filter(function (u) { return u.id === uid; })[0];
        if (cur) {
          CRM.updateUserAccount(uid, { active: cur.active === false });
          renderCRMPage();
        }
      };
    });
    var addUserBtn = $('#crm-add-user', root);
    if (addUserBtn) addUserBtn.onclick = function () {
      openFormModal('Cấp Tài Khoản Nhân Sự / Khách Hàng Mới',
        '<input id="fu-name" required placeholder="Họ và tên *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fu-email" type="email" required placeholder="Email đăng nhập *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fu-phone" required placeholder="SĐT *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<input id="fu-dept" placeholder="Phòng ban / Đơn vị" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
        '<select id="fu-role" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
          '<option value="staff">Nhân viên Cấp 3 (CSKH / Bán hàng)</option>' +
          '<option value="manager">Quản lý Cấp 2 (Trưởng phòng Sales)</option>' +
          '<option value="admin">Admin Cấp 1 (Quản trị Toàn quyền)</option>' +
          '<option value="customer">Khách hàng Cấp 4 (Thành viên)</option>' +
        '</select>' +
        '<input id="fu-pw" type="password" required minlength="6" placeholder="Mật khẩu (tối thiểu 6 ký tự) *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">',
        function (m) {
          CRM.addStaffOrUserAccount({
            name: $('#fu-name', m).value, email: $('#fu-email', m).value,
            phone: $('#fu-phone', m).value, department: $('#fu-dept', m).value,
            role: $('#fu-role', m).value, password: $('#fu-pw', m).value
          });
        });
    };
  }

  document.addEventListener('DOMContentLoaded', renderCRMPage);
  window.addEventListener('cp-auth-changed', renderCRMPage);
})();
