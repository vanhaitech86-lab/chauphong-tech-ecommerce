/* ==========================================================================
   CHÂU PHONG TECH - Main E-Commerce App
   CÔNG TY TNHH CÔNG NGHỆ VÀ THƯƠNG MẠI CHÂU PHONG (MST: 0110692219)
   Hotline / Zalo / Contact: 0972 282 266
   ========================================================================== */
(function () {
  'use strict';

  var C = window.CP_COMPANY;
  var PRODUCTS = window.CP_PRODUCTS || [];
  var CATS = window.CP_CATEGORIES || [];
  var SERIES = window.CP_HP_SERIES || [];
  var ROOT = document.body.getAttribute('data-root') || '';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    if (!s || /^(?:javascript|data|vbscript):/i.test(s)) return '#';
    if (/^(?:https:\/\/|tel:|mailto:|#|index\.html|\.\.\/|pages\/|img\/)/i.test(s)) return s;
    return '#';
  }
  function money(n) { return n && Number(n) > 0 ? Number(n).toLocaleString('vi-VN') + ' ₫' : 'Liên hệ 0972 282 266'; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }

  function toast(msg, err) {
    var w = $('.cp-toast-wrap');
    if (!w) { w = document.createElement('div'); w.className = 'cp-toast-wrap'; document.body.appendChild(w); }
    var t = document.createElement('div');
    t.className = 'cp-toast' + (err ? ' err' : '');
    t.textContent = msg;
    w.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, 2800);
  }

  /* ---------- Cart State ---------- */
  var Cart = {
    get: function () { try { return JSON.parse(localStorage.getItem('cp_cart')) || []; } catch (e) { return []; } },
    set: function (arr) { localStorage.setItem('cp_cart', JSON.stringify(arr)); Cart.syncBadge(); },
    add: function (id) {
      var arr = Cart.get();
      var item = arr.filter(function (x) { return x.id === id; })[0];
      if (item) item.qty += 1; else arr.push({ id: id, qty: 1 });
      Cart.set(arr);
      toast('Đã thêm sản phẩm vào giỏ hàng Châu Phong Tech!');
    },
    setQty: function (id, q) {
      var arr = Cart.get();
      arr.forEach(function (x) { if (x.id === id) x.qty = Math.max(1, q); });
      Cart.set(arr);
    },
    remove: function (id) { Cart.set(Cart.get().filter(function (x) { return x.id !== id; })); },
    count: function () { return Cart.get().reduce(function (s, x) { return s + x.qty; }, 0); },
    syncBadge: function () { $$('.cp-cart-badge').forEach(function (el) { el.textContent = Cart.count(); }); }
  };
  window.CP_CART_ADD = function (id) { Cart.add(id); };
  window.CP_SELECT_CATEGORY = function (catId) {
    state.category = catId || 'all';
    state.series = 'all';
    state.subType = 'all';
    state.page = 1;
    renderCatalog();
  };

  /* ---------- Compare State ---------- */
  var Compare = {
    get: function () { try { return JSON.parse(localStorage.getItem('cp_cmp')) || []; } catch (e) { return []; } },
    set: function (arr) { localStorage.setItem('cp_cmp', JSON.stringify(arr.slice(0, 3))); Compare.syncUI(); },
    toggle: function (id) {
      var arr = Compare.get();
      var idx = arr.indexOf(id);
      if (idx > -1) { arr.splice(idx, 1); toast('Đã bỏ khỏi danh sách so sánh'); }
      else {
        if (arr.length >= 3) { toast('Tối đa so sánh 3 sản phẩm cùng lúc', true); return; }
        arr.push(id);
        toast('Đã thêm vào so sánh (' + arr.length + '/3)');
      }
      Compare.set(arr);
    },
    syncUI: function () {
      var arr = Compare.get();
      $$('.cp-btn-cmp').forEach(function (b) { b.classList.toggle('active', arr.indexOf(b.getAttribute('data-id')) > -1); });
      var pill = $('#cp-compare-pill-count');
      if (pill) pill.textContent = arr.length;
      var pillWrap = $('#cp-compare-pill');
      if (pillWrap) pillWrap.style.display = arr.length > 0 ? 'inline-flex' : 'none';
    }
  };

  /* ---------- Render Shared 3-Tier Header & 16-Category Mega Menu ---------- */
  function renderHeader() {
    var host = $('#cp-header-mount');
    if (!host) return;

    var megaHtml = CATS.map(function (cat) {
      var fly = '';
      if (cat.columns && cat.columns.length) {
        var colsCls = cat.columns.length === 4 ? ' cols-4' : '';
        fly = '<div class="cp-mega-flyout' + colsCls + '">' + cat.columns.map(function (col) {
          var groups = col.groups || [{ title: col.title, badge: col.badge, items: col.items || [] }];
          return '<div class="cp-fly-col">' + groups.map(function (grp) {
            return '<div><h4>' + esc(grp.title) + (grp.badge ? '<span class="cp-mega-badge">' + esc(grp.badge) + '</span>' : '') + '</h4>' +
              grp.items.map(function (it) {
                var qArr = [];
                if (it.cat) qArr.push('cat=' + encodeURIComponent(it.cat));
                if (it.series) qArr.push('series=' + encodeURIComponent(it.series));
                if (it.sub) qArr.push('sub=' + encodeURIComponent(it.sub));
                if (it.need) qArr.push('need=' + encodeURIComponent(it.need));
                if (it.brand) qArr.push('brand=' + encodeURIComponent(it.brand));
                if (it.cpu) qArr.push('cpu=' + encodeURIComponent(it.cpu));
                if (it.priceRange) qArr.push('price=' + encodeURIComponent(it.priceRange));
                var href = ROOT + 'index.html' + (qArr.length ? '?' + qArr.join('&') : '');
                var dataAttr = '';
                if (it.series) dataAttr += ' data-jump-series="' + esc(it.series) + '"';
                if (it.cpu) dataAttr += ' data-jump-cpu="' + esc(it.cpu) + '"';
                if (it.priceRange) dataAttr += ' data-jump-price="' + esc(it.priceRange) + '"';
                if (it.cat) dataAttr += ' data-jump-cat="' + esc(it.cat) + '"';
                if (it.sub) dataAttr += ' data-jump-sub="' + esc(it.sub) + '"';
                if (it.need) dataAttr += ' data-jump-need="' + esc(it.need) + '"';
                if (it.brand) dataAttr += ' data-jump-brand="' + esc(it.brand) + '"';
                return '<a href="' + href + '#laptop-hp-catalog"' + dataAttr + '><span>' + esc(it.label) + '</span>' +
                  (it.tag ? '<span class="cp-mega-badge">' + esc(it.tag) + '</span>' : '') + '</a>';
              }).join('') +
            '</div>';
          }).join('') + '</div>';
        }).join('') + '</div>';
      }
      return '<li class="cp-mega-item">' +
        '<a href="' + ROOT + 'index.html#laptop-hp-catalog" data-jump-cat="' + esc(cat.id) + '">' +
          '<span class="m-left"><i class="fa ' + esc(cat.icon) + '"></i> ' + esc(cat.name) +
            (cat.badge ? '<span class="cp-mega-badge">' + esc(cat.badge) + '</span>' : '') +
          '</span>' +
          '<i class="fa fa-angle-right"></i>' +
        '</a>' + fly +
      '</li>';
    }).join('');

    var topNavItems =
      '<a href="' + ROOT + 'index.html#laptop-hp-catalog"><i class="fa fa-laptop"></i> Laptop HP Chính Hãng</a>' +
      '<a href="' + ROOT + 'pages/gioi-thieu.html"><i class="fa fa-building-o"></i> Giới Thiệu Công Ty</a>' +
      '<a href="' + ROOT + 'pages/gioi-thieu.html#warranty"><i class="fa fa-shield"></i> Chính Sách Bảo Hành</a>' +
      '<a href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer"><i class="fa fa-comments"></i> Zalo Tư Vấn: ' + C.hotline + '</a>' +
      '<a href="' + ROOT + 'pages/contact.html"><i class="fa fa-map-marker"></i> Số 83 Hào Nam, Hà Nội</a>' +
      '<a href="' + ROOT + 'index.html#cp-deals-showcase" style="color:#fde047;font-weight:700"><i class="fa fa-bolt"></i> DEAL SỐC GIỜ VÀNG GIẢM TỚI 42%</a>' +
      '<a href="' + ROOT + 'index.html#laptop-hp-catalog" style="color:#fed7aa;font-weight:700"><i class="fa fa-gift"></i> Đặc Quyền Sinh Viên · Ưu Đãi Laptop Tới 1.500.000đ</a>';

    var crmUser = window.CP_CRM && window.CP_CRM.getSessionUser();
    var crmRoles = (window.CP_CRM && window.CP_CRM.getRoles()) || {};
    var userRole = crmUser && crmRoles[crmUser.role];
    var authTopHtml = crmUser ?
      '<span class="cp-auth-top-box is-logged">' +
        '<span class="cp-user-circle" title="' + esc(crmUser.name) + '"><i class="fa fa-user"></i></span>' +
        '<button type="button" id="cp-btn-account" title="Thông tin tài khoản">' + esc(crmUser.name) + (userRole ? ' <em>(' + esc(userRole.shortName) + ')</em>' : '') + '</button>' +
        '<a href="' + ROOT + 'pages/crm.html" class="cp-crm-top-pill"><i class="fa fa-th-large"></i> CRM</a>' +
        '<button type="button" id="cp-btn-logout" style="opacity:.85">Thoát</button>' +
      '</span>'
      :
      '<span class="cp-auth-top-box">' +
        '<span class="cp-user-circle"><i class="fa fa-google" style="color:#fde047"></i></span>' +
        '<button type="button" id="cp-btn-register" title="Đăng ký bằng Email Google">ĐĂNG KÝ GMAIL</button>' +
        '<span class="cp-auth-bar">|</span>' +
        '<button type="button" id="cp-btn-login">ĐĂNG NHẬP</button>' +
        '<a href="' + ROOT + 'pages/crm.html" class="cp-crm-top-pill" title="Cổng Quản Trị CRM &amp; Phân quyền"><i class="fa fa-th-large"></i> CRM</a>' +
      '</span>';

    host.innerHTML =
      '<div class="cp-topbar">' +
        '<div class="container cp-topbar-inner">' +
          '<div class="cp-top-marquee-wrap">' +
            '<div class="cp-top-marquee-track">' +
              '<div class="cp-top-links">' + topNavItems + '</div>' +
              '<div class="cp-top-links" aria-hidden="true">' + topNavItems + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="cp-top-right">' +
            '<span>MST: <strong>' + C.mst + '</strong></span>' +
            '<span>|</span>' +
            '<a href="#" id="cp-open-quote-top"><i class="fa fa-file-text-o"></i> Yêu cầu báo giá</a>' +
            '<span>|</span>' +
            authTopHtml +
          '</div>' +
        '</div>' +
      '</div>' +
      '<header class="cp-header-main">' +
        '<div class="container cp-header-row">' +
          '<a class="cp-logo" href="' + ROOT + 'index.html" title="' + esc(C.name) + '">' +
            '<img src="' + ROOT + 'img/logo-chauphong.svg" alt="Logo Công ty TNHH Công nghệ và Thương mại Châu Phong">' +
          '</a>' +
          '<div class="cp-search-wrap">' +
            '<form class="cp-search-form" id="cp-search-form">' +
              '<select id="cp-search-type" aria-label="Loại tìm kiếm">' +
                '<option value="product">Sản phẩm</option>' +
                '<option value="news">Tư vấn</option>' +
              '</select>' +
              '<input id="cp-search-input" type="search" placeholder="Tìm Laptop HP, Apple, PC AI, Màn hình, Camera, Thiết bị mạng..." autocomplete="off">' +
              '<button type="submit" aria-label="Tìm kiếm"><i class="fa fa-search"></i></button>' +
            '</form>' +
            '<div class="cp-search-suggest" id="cp-search-suggest"></div>' +
          '</div>' +
          '<div class="cp-header-actions">' +
            '<a class="cp-pill-btn" href="tel:' + C.hotlineRaw + '">' +
              '<i class="fa fa-phone"></i>' +
              '<span class="cp-pill-meta"><span class="cp-pill-sub">Hotline / Zalo</span><span>' + C.hotline + '</span></span>' +
            '</a>' +
            '<button class="cp-pill-btn" id="cp-open-quote-btn" type="button">' +
              '<i class="fa fa-desktop"></i>' +
              '<span class="cp-pill-meta"><span class="cp-pill-sub">Tư vấn cấu hình</span><span>Build PC / Dự án</span></span>' +
            '</button>' +
            '<button class="cp-pill-btn" id="cp-open-cart" type="button">' +
              '<i class="fa fa-shopping-cart"></i>' +
              '<span>Giỏ hàng</span>' +
              '<span class="cp-cart-badge">0</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="cp-nav-wrap">' +
        '<div class="container">' +
          '<nav class="cp-nav-bar" id="cp-sticky-nav" aria-label="Điều hướng chính">' +
            '<div class="cp-cat-wrap">' +
              '<button class="cp-cat-trigger" type="button" id="cp-cat-btn"><i class="fa fa-bars"></i> DANH MỤC SẢN PHẨM</button>' +
              '<div class="cp-mega-dropdown"><ul class="cp-mega-list">' + megaHtml + '</ul></div>' +
            '</div>' +
            '<div class="cp-nav-trust">' +
              '<span><i class="fa fa-check-circle"></i> 100% Chính hãng CO/CQ</span>' +
              '<span><i class="fa fa-tags"></i> Giá ưu đãi nhất</span>' +
              '<span><i class="fa fa-truck"></i> Miễn phí vận chuyển</span>' +
              '<span><i class="fa fa-shield"></i> Bảo hành nơi sử dụng</span>' +
              '<span><i class="fa fa-credit-card"></i> Thanh toán linh hoạt</span>' +
            '</div>' +
            '<a class="cp-deal-btn" href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer">' +
              '<i class="fa fa-bolt"></i> DEAL HOT · ' + C.hotline +
            '</a>' +
          '</nav>' +
        '</div>' +
      '</div>';

    Cart.syncBadge();

    var nav = $('#cp-sticky-nav');
    window.addEventListener('scroll', function () {
      if (!nav) return;
      nav.classList.toggle('sticky', window.scrollY > 155);
    });

    // Live Search
    var inp = $('#cp-search-input');
    var sug = $('#cp-search-suggest');
    var form = $('#cp-search-form');
    if (inp && sug) {
      inp.addEventListener('input', function () {
        var q = norm(inp.value.trim());
        if (q.length < 2) { sug.classList.remove('open'); return; }
        var hits = PRODUCTS.filter(function (p) {
          return norm(p.name + ' ' + p.sku + ' ' + p.brand + ' ' + p.series + ' ' + p.category).indexOf(q) > -1;
        }).slice(0, 7);
        if (!hits.length) { sug.classList.remove('open'); return; }
        sug.innerHTML = hits.map(function (p) {
          return '<div class="cp-suggest-item" data-pid="' + p.id + '">' +
            '<img src="' + ROOT + p.image + '" alt="' + esc(p.shortTitle) + '">' +
            '<div><div class="cp-suggest-name">' + esc(p.name) + '</div><div class="cp-suggest-price">' + money(p.price) + '</div></div>' +
          '</div>';
        }).join('');
        sug.classList.add('open');
        $$('.cp-suggest-item', sug).forEach(function (row) {
          row.onclick = function () {
            sug.classList.remove('open');
            if (window.openCPProductDetail) window.openCPProductDetail(row.getAttribute('data-pid'));
          };
        });
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.cp-search-wrap')) sug.classList.remove('open');
      });
    }
    if (form) {
      form.onsubmit = function (e) {
        e.preventDefault();
        var type = $('#cp-search-type').value;
        var q = inp.value.trim();
        if (type === 'news') {
          var guide = $('#seo-guide');
          if (guide) guide.scrollIntoView({ behavior: 'smooth' });
          else location.href = ROOT + 'index.html#seo-guide';
          return;
        }
        state.q = q;
        state.page = 1;
        renderCatalog();
        var el = $('#laptop-hp-catalog');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      };
    }

    // Mega menu quick jump filters (tất cả 16 danh mục + Thiết bị VP subType/need/brand)
    $$('[data-jump-series],[data-jump-cpu],[data-jump-price],[data-jump-cat],[data-jump-sub],[data-jump-need],[data-jump-brand]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var sr = a.getAttribute('data-jump-series');
        var cp = a.getAttribute('data-jump-cpu');
        var pr = a.getAttribute('data-jump-price');
        var ct = a.getAttribute('data-jump-cat');
        var sb = a.getAttribute('data-jump-sub');
        var nd = a.getAttribute('data-jump-need');
        var br = a.getAttribute('data-jump-brand');
        if (document.body.getAttribute('data-page') !== 'home') {
          var qParts = [];
          if (ct) qParts.push('cat=' + encodeURIComponent(ct));
          if (sr) qParts.push('series=' + encodeURIComponent(sr));
          if (sb) qParts.push('sub=' + encodeURIComponent(sb));
          if (nd) qParts.push('need=' + encodeURIComponent(nd));
          if (br) qParts.push('brand=' + encodeURIComponent(br));
          if (cp) qParts.push('cpu=' + encodeURIComponent(cp));
          if (pr) qParts.push('price=' + encodeURIComponent(pr));
          if (qParts.length) {
            e.preventDefault();
            location.href = ROOT + 'index.html?' + qParts.join('&') + '#laptop-hp-catalog';
          }
          return;
        }
        e.preventDefault();
        resetFilters(false);
        if (sr) state.series = sr;
        if (sb) state.subType = sb;
        if (nd) state.need = nd;
        if (br) state.filters.brand = [br];
        if (cp) state.filters.cpu = [cp];
        if (pr) state.filters.priceRange = [pr];
        if (ct) state.category = ct;
        renderCatalog();
        var catSec = $('#laptop-hp-catalog');
        if (catSec) catSec.scrollIntoView({ behavior: 'smooth' });
      });
    });

    $('#cp-open-cart').onclick = openCartModal;
    $('#cp-open-quote-top').onclick = function (e) { e.preventDefault(); openQuoteModal(); };
    $('#cp-open-quote-btn').onclick = openQuoteModal;
    var regBtn = $('#cp-btn-register');
    var logBtn = $('#cp-btn-login');
    var accBtn = $('#cp-btn-account');
    var outBtn = $('#cp-btn-logout');
    if (regBtn) regBtn.onclick = function () { if (window.CP_CRM) window.CP_CRM.openAuthModal('google'); };
    if (logBtn) logBtn.onclick = function () { if (window.CP_CRM) window.CP_CRM.openAuthModal('login'); };
    if (accBtn) accBtn.onclick = function () { if (window.CP_CRM) window.CP_CRM.openAuthModal('login'); };
    if (outBtn) outBtn.onclick = function () {
      if (window.CP_CRM) {
        window.CP_CRM.logout();
        window.dispatchEvent(new CustomEvent('cp-auth-changed'));
        toast('Đã đăng xuất tài khoản.');
      }
    };
  }

  /* ---------- Render Shared 5-Band Footer (Clean E-Commerce) ---------- */
  function renderFooter() {
    var host = $('#cp-footer-mount');
    if (!host) return;
    host.innerHTML =
      '<section class="cp-foot-support" aria-label="Tổng đài hỗ trợ">' +
        '<div class="container">' +
          '<h3 style="margin:0 0 12px;font-size:15px;color:#0f172a;text-transform:uppercase"><i class="fa fa-headphones" style="color:#d42333"></i> Tổng Đài Hỗ Trợ Khách Hàng Châu Phong Tech</h3>' +
          '<div class="cp-support-grid">' +
            '<div class="cp-sup-item"><strong>Bán hàng trực tuyến &amp; Zalo (8h00 - 21h00)</strong><span class="cp-sup-num">' + C.hotline + '</span> · Email: ' + C.email + '</div>' +
            '<div class="cp-sup-item"><strong>Khách hàng Doanh nghiệp &amp; Dự án CNTT</strong><span class="cp-sup-num">' + C.hotline + '</span> · Điện thoại: ' + C.tel + '</div>' +
            '<div class="cp-sup-item"><strong>Hỗ trợ Kỹ thuật &amp; Bảo hành chính hãng</strong><span class="cp-sup-num">' + C.tel + '</span> · Hotline/Zalo: ' + C.hotline + '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="cp-foot-newsletter">' +
        '<div class="container cp-news-row">' +
          '<div><strong>NHẬN THÔNG BÁO KHUYẾN MẠI &amp; TƯ VẤN CẤU HÌNH MIỄN PHÍ TỪ CHÂU PHONG TECH</strong><div style="font-size:12px;opacity:.9">Để lại Email hoặc Số điện thoại / Zalo để nhận ưu đãi Laptop HP &amp; thiết bị công nghệ</div></div>' +
          '<form class="cp-news-form" id="cp-news-form"><input type="text" placeholder="Nhập Email hoặc Số điện thoại / Zalo..." required><button type="submit">GỬI NGAY</button></form>' +
        '</div>' +
      '</section>' +
      '<section class="cp-foot-links">' +
        '<div class="container cp-foot-cols">' +
          '<div><h4>Thông tin công ty</h4><ul>' +
            '<li><a href="' + ROOT + 'pages/gioi-thieu.html">Giới thiệu Châu Phong Tech</a></li>' +
            '<li><a href="' + ROOT + 'pages/contact.html">Liên hệ &amp; Chỉ đường</a></li>' +
            '<li><a href="' + ROOT + 'index.html#laptop-hp-catalog">Laptop HP Chính Hãng</a></li>' +
            '<li><a href="' + ROOT + 'index.html#seo-guide">Tư vấn chọn mua sản phẩm</a></li>' +
          '</ul></div>' +
          '<div><h4>Quy định &amp; Chính sách</h4><ul>' +
            '<li><a href="' + ROOT + 'pages/gioi-thieu.html#warranty">Cam kết hàng chính hãng CO/CQ</a></li>' +
            '<li><a href="' + ROOT + 'pages/gioi-thieu.html#warranty">Chính sách bảo hành &amp; Đổi mới</a></li>' +
            '<li><a href="' + ROOT + 'pages/gioi-thieu.html#warranty">Chính sách vận chuyển &amp; giao lắp</a></li>' +
            '<li><a href="#">Chính sách bảo mật thông tin</a></li>' +
          '</ul></div>' +
          '<div><h4>Hỗ trợ khách hàng</h4><ul>' +
            '<li><a href="tel:' + C.hotlineRaw + '">Hotline / Zalo: <strong>' + C.hotline + '</strong></a></li>' +
            '<li><a href="tel:' + C.telRaw + '">Điện thoại: ' + C.tel + '</a></li>' +
            '<li><a href="#" id="cp-foot-quote-link">Yêu cầu báo giá &gt;</a></li>' +
            '<li><span>TK MB Bank (VND): <strong>' + C.bank.vnd + '</strong></span></li>' +
          '</ul></div>' +
          '<div><h4>Thông tin xuất hóa đơn VAT</h4>' +
            '<p style="font-size:12.2px;margin:0 0 8px;color:#334155"><strong>' + C.name + '</strong><br>Mã số thuế: <strong>' + C.mst + '</strong><br>Địa chỉ: ' + C.addressMain + '</p>' +
            '<a href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer" class="cp-pill-btn" style="padding:5px 12px"><i class="fa fa-comments"></i> Chat Zalo 0972 282 266</a>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="cp-foot-directory">' +
        '<div class="container cp-dir-grid">' +
          '<div class="cp-dir-card">' +
            '<h5>SHOWROOM &amp; VĂN PHÒNG HÀ NỘI</h5>' +
            '<div><i class="fa fa-map-marker"></i> ' + C.addressMain + '</div>' +
            '<div><i class="fa fa-clock-o"></i> Giờ mở cửa: 08h00 - 21h00</div>' +
            '<div><a class="map-link" href="https://maps.google.com/?q=83+Hao+Nam,+Dong+Da,+Ha+Noi" target="_blank" rel="noopener noreferrer">[Bản đồ đường đi]</a></div>' +
          '</div>' +
          '<div class="cp-dir-card">' +
            '<h5>BÁN HÀNG TRỰC TUYẾN &amp; ZALO</h5>' +
            '<div><i class="fa fa-phone"></i> Hotline / Zalo: <strong>' + C.hotline + '</strong></div>' +
            '<div><i class="fa fa-phone-square"></i> Điện thoại: ' + C.tel + '</div>' +
            '<div><a class="zalo-link" href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer">Chat Zalo ngay (0972 282 266)</a></div>' +
          '</div>' +
          '<div class="cp-dir-card">' +
            '<h5>KINH DOANH DỰ ÁN &amp; DOANH NGHIỆP</h5>' +
            '<div>Cung cấp Laptop HP, Apple, PC AI, Workstation, Server, Thiết bị mạng &amp; Văn phòng</div>' +
            '<div><i class="fa fa-envelope"></i> ' + C.email + '</div>' +
          '</div>' +
          '<div class="cp-dir-card">' +
            '<h5>THANH TOÁN CHUYỂN KHOẢN</h5>' +
            '<div>' + C.bank.name + '</div>' +
            '<div>Số tài khoản: <strong>' + C.bank.vnd + '</strong></div>' +
            '<div>Chủ TK: ' + C.name + '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="cp-foot-copy">' +
        '<div class="container">Copyright &copy; 2026 <strong>' + C.name + '</strong> · Mã số thuế: ' + C.mst + ' · Địa chỉ: ' + C.addressMain + ' · Hotline/Zalo: ' + C.hotline + '</div>' +
      '</div>' +
      '<div class="cp-float-dock">' +
        '<a class="cp-dock-btn cp-dock-cap" href="' + ROOT + 'pages/contact.html" title="Liên hệ &amp; Báo giá"><i class="fa fa-envelope"></i></a>' +
        '<a class="cp-dock-btn cp-dock-zalo" href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer" title="Chat Zalo 0972 282 266">Zalo</a>' +
        '<a class="cp-dock-btn cp-dock-call" href="tel:' + C.hotlineRaw + '" title="Gọi ngay 0972 282 266"><i class="fa fa-phone"></i></a>' +
      '</div>' +
      '<button class="cp-compare-pill" id="cp-compare-pill" type="button" style="display:none"><i class="fa fa-balance-scale"></i> So sánh (<span id="cp-compare-pill-count">0</span>)</button>';

    Compare.syncUI();
    $('#cp-compare-pill').onclick = openCompareModal;
    var fq = $('#cp-foot-quote-link');
    if (fq) fq.onclick = function (e) { e.preventDefault(); openQuoteModal(); };
    var nf = $('#cp-news-form');
    if (nf) nf.onsubmit = function (e) {
      e.preventDefault();
      toast('Đã ghi nhận! Châu Phong Tech (0972 282 266) sẽ liên hệ gửi ưu đãi ngay.');
      nf.reset();
    };
  }

  /* ---------- Filter & Product Catalog Engine (Phúc Anh Style + 16 Danh mục) ---------- */
  var state = {
    category: 'all',
    series: 'all',
    subType: 'all',
    need: '',
    q: '',
    sort: 'default',
    page: 1,
    perPage: 15,
    filters: {
      brand: [],
      priceRange: [],
      cpu: [],
      ram: [],
      ssd: [],
      gpu: [],
      screen: [],
      resolution: [],
      touch: [],
      refreshRate: [],
      os: []
    }
  };

  var FILTER_DEFS = [
    { key: 'brand', label: 'Hãng', options: [
      { v: 'HP', l: 'HP' },
      { v: 'MSI', l: 'MSI' },
      { v: 'Acer', l: 'Acer' },
      { v: 'Dell', l: 'Dell' },
      { v: 'Lenovo', l: 'Lenovo' },
      { v: 'LG', l: 'LG' },
      { v: 'Gigabyte', l: 'Gigabyte' },
      { v: 'SingPC', l: 'SingPC' },
      { v: 'Thunderobot', l: 'Thunderobot' },
      { v: 'Canon', l: 'Canon' },
      { v: 'Brother', l: 'Brother' },
      { v: 'Epson', l: 'Epson' },
      { v: 'Pantum', l: 'Pantum' },
      { v: 'Ricoh', l: 'Ricoh' },
      { v: 'Kyocera', l: 'Kyocera' },
      { v: 'OKI', l: 'OKI' },
      { v: 'Olivetti', l: 'Olivetti' },
      { v: 'Fujifilm', l: 'Fujifilm' },
      { v: 'Sharp', l: 'Sharp' },
      { v: 'Konica Minolta', l: 'Konica Minolta' },
      { v: 'Apple', l: 'Apple' },
      { v: 'Samsung', l: 'Samsung' },
      { v: 'ASUS', l: 'ASUS' },
      { v: 'HPE', l: 'HPE Server' },
      { v: 'Logitech', l: 'Logitech' },
      { v: 'Microsoft', l: 'Microsoft' },
      { v: 'Synology', l: 'Synology' },
      { v: 'Ezviz', l: 'Ezviz' },
      { v: 'Châu Phong Tech', l: 'Châu Phong PC' }
    ]},
    { key: 'priceRange', label: 'Giá', options: [
      { v: 'under-15', l: 'Dưới 15 triệu' },
      { v: '15-20', l: '15 - 20 triệu' },
      { v: '20-25', l: '20 - 25 triệu' },
      { v: '25-30', l: '25 - 30 triệu' },
      { v: '30-35', l: '30 - 35 triệu' },
      { v: '35-40', l: '35 - 40 triệu' },
      { v: '40-50', l: '40 - 50 triệu' },
      { v: '50-60', l: '50 - 60 triệu' },
      { v: 'over-60', l: 'Trên 60 triệu' }
    ]},
    { key: 'cpu', label: 'CPU', options: [
      { v: 'Core Ultra', l: 'Intel Core Ultra (AI)' },
      { v: 'Core i9', l: 'Intel Core i9' },
      { v: 'Core i7', l: 'Intel Core i7 / Core 7' },
      { v: 'Core i5', l: 'Intel Core i5 / Core 5' },
      { v: 'Core i3', l: 'Intel Core i3' },
      { v: 'Ryzen 9', l: 'AMD Ryzen 9' },
      { v: 'Ryzen 7', l: 'AMD Ryzen 7' },
      { v: 'Ryzen 5', l: 'AMD Ryzen 5' },
      { v: 'Ryzen', l: 'AMD Ryzen (tất cả)' },
      { v: 'Snapdragon', l: 'Snapdragon X Elite' },
      { v: 'Apple M', l: 'Apple M series' }
    ]},
    { key: 'ram', label: 'RAM', options: [
      { v: '8GB', l: '8GB' },
      { v: '16GB', l: '16GB' },
      { v: '32GB', l: '32GB' },
      { v: '64GB', l: '64GB' }
    ]},
    { key: 'ssd', label: 'Ổ cứng', options: [
      { v: '256GB SSD', l: '256GB SSD' },
      { v: '512GB SSD', l: '512GB SSD' },
      { v: '1TB SSD', l: '1TB SSD' },
      { v: '2TB SSD', l: '2TB SSD' }
    ]},
    { key: 'gpu', label: 'Card màn hình', options: [
      { v: 'Onboard', l: 'Onboard / Iris Xe / Arc' },
      { v: 'RTX 3050', l: 'RTX 3050' },
      { v: 'RTX 4050', l: 'RTX 4050' },
      { v: 'RTX 4060', l: 'RTX 4060' },
      { v: 'RTX 4070', l: 'RTX 4070 / 4080' },
      { v: 'RTX A500', l: 'RTX A500 / Ada Workstation' }
    ]},
    { key: 'screen', label: 'Kích cỡ màn hình', options: [
      { v: '14 inch', l: '14 inch' },
      { v: '15.6 inch', l: '15.6 inch' },
      { v: '16 inch', l: '16 inch' },
      { v: '23.8 inch', l: '23.8 inch (Màn hình)' }
    ]},
    { key: 'resolution', label: 'Độ phân giải', options: [
      { v: 'Full HD', l: 'Full HD (1920x1080)' },
      { v: 'WUXGA', l: 'WUXGA (1920x1200)' },
      { v: '2.2K', l: '2.2K / 2.5K QHD' },
      { v: '2.8K OLED', l: '2.8K OLED' },
      { v: '4K', l: '4K UHD+' }
    ]},
    { key: 'touch', label: 'Màn hình cảm ứng', options: [
      { v: 'Cảm ứng', l: 'Có cảm ứng' },
      { v: 'Không cảm ứng', l: 'Không cảm ứng' }
    ]},
    { key: 'refreshRate', label: 'Tần số quét', options: [
      { v: '60Hz', l: '60Hz' },
      { v: '120Hz', l: '120Hz' },
      { v: '144Hz', l: '144Hz' },
      { v: '240Hz', l: '240Hz' }
    ]},
    { key: 'os', label: 'Hệ điều hành', options: [
      { v: 'Windows 11 Home', l: 'Windows 11 Home' },
      { v: 'Windows 11 Pro', l: 'Windows 11 Pro' },
      { v: 'macOS', l: 'macOS' }
    ]}
  ];

  function resetFilters(rerender) {
    state.category = 'all';
    state.series = 'all';
    state.subType = 'all';
    state.need = '';
    state.q = '';
    state.page = 1;
    Object.keys(state.filters).forEach(function (k) { state.filters[k] = []; });
    if (rerender !== false) renderCatalog();
  }

  function matchPriceRange(price, ranges) {
    if (!ranges.length) return true;
    return ranges.some(function (r) {
      if (r === 'under-15') return price > 0 && price < 15000000;
      if (r === '15-20') return price >= 15000000 && price < 20000000;
      if (r === '20-25') return price >= 20000000 && price < 25000000;
      if (r === '25-30') return price >= 25000000 && price < 30000000;
      if (r === '30-35') return price >= 30000000 && price < 35000000;
      if (r === '35-40') return price >= 35000000 && price < 40000000;
      if (r === '40-50') return price >= 40000000 && price < 50000000;
      if (r === '50-60') return price >= 50000000 && price < 60000000;
      if (r === 'over-60') return price >= 60000000;
      if (r === '20-30') return price >= 20000000 && price < 30000000;
      if (r === '30-45') return price >= 30000000 && price <= 45000000;
      if (r === 'over-45') return price > 45000000;
      return true;
    });
  }

  var BRAND_ORDER = ['Canon', 'HP', 'Brother', 'Epson', 'Pantum', 'Ricoh', 'Kyocera', 'OKI', 'Olivetti', 'Fujifilm', 'Sharp', 'Konica Minolta', 'Xerox'];
  function brandRank(b) {
    var idx = BRAND_ORDER.indexOf(b);
    return idx > -1 ? idx : 99;
  }

  function getFilteredProducts() {
    var list = PRODUCTS.filter(function (p) {
      if (state.category !== 'all' && p.category !== state.category && (!p.extraCategories || p.extraCategories.indexOf(state.category) === -1)) return false;
      if (state.subType !== 'all' && p.subType !== state.subType) return false;
      if (state.series !== 'all' && p.series !== state.series) return false;
      if (state.need) {
        var nneed = norm(state.need);
        if (/^lt-/.test(state.need)) {
          if (state.need.indexOf('lt-size-') === 0) {
            if (p.sizeGroup !== state.need.slice(8)) return false;
          } else if ((p.needs || []).indexOf(state.need) === -1) {
            return false;
          }
        } else {
        var txt = norm((p.printerNeed || '') + ' ' + p.name + ' ' + (p.description || ''));
        if (nneed === 'gia dinh') {
          if (!(p.price > 0 && p.price <= 6500000)) return false;
        } else if (nneed === 'doanh nghiep') {
          if (txt.indexOf('lan') === -1 && txt.indexOf('wifi') === -1 && txt.indexOf('dao mat') === -1 && txt.indexOf('da nang') === -1) return false;
        } else if (txt.indexOf(nneed) === -1) {
          return false;
        }
        }
      }
      if (state.q) {
        var nq = norm(state.q);
        var hay = norm(p.name + ' ' + p.sku + ' ' + p.brand + ' ' + p.series + ' ' + p.description + ' ' + JSON.stringify(p.attrs));
        if (hay.indexOf(nq) === -1) return false;
      }
      if (!matchPriceRange(p.price, state.filters.priceRange)) return false;

      var f = state.filters;
      if (f.brand.length && f.brand.indexOf(p.brand) === -1) return false;
      if (f.cpu.length) {
        var keys = p.cpuKeys && p.cpuKeys.length ? p.cpuKeys : [p.attrs.cpu];
        if (!f.cpu.some(function (c) { return keys.indexOf(c) > -1; })) return false;
      }
      if (f.ram.length && f.ram.indexOf(p.attrs.ram) === -1) return false;
      if (f.ssd.length && f.ssd.indexOf(p.attrs.ssd) === -1) return false;
      if (f.gpu.length && !f.gpu.some(function (g) { return p.attrs.gpu.indexOf(g) > -1 || (g === 'RTX A500' && p.attrs.gpu.indexOf('RTX 3500') > -1); })) return false;
      if (f.screen.length && f.screen.indexOf(p.attrs.screen) === -1) return false;
      if (f.resolution.length && !f.resolution.some(function (r) { return p.attrs.resolution.indexOf(r) > -1; })) return false;
      if (f.touch.length && f.touch.indexOf(p.attrs.touch) === -1) return false;
      if (f.refreshRate.length && f.refreshRate.indexOf(p.attrs.refreshRate) === -1) return false;
      if (f.os.length && f.os.indexOf(p.attrs.os) === -1) return false;
      return true;
    });

    if (state.sort === 'asc') list.sort(function (a, b) { return (a.price || 9e9) - (b.price || 9e9); });
    else if (state.sort === 'desc') list.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
    else if (state.sort === 'views') list.sort(function (a, b) { return b.views - a.views; });
    else if (state.sort === 'newest') list.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); });
    else if (state.sort === 'brand-group' || state.category === 'thiet-bi-van-phong') {
      list.sort(function (a, b) {
        var r = brandRank(a.brand) - brandRank(b.brand);
        if (r !== 0) return r;
        if (a.brand !== b.brand) return a.brand.localeCompare(b.brand);
        return (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0) || (b.price - a.price);
      });
    }
    return list;
  }

  function renderFilterBar() {
    var box = $('#cp-filter-mount');
    if (!box) return;

    var catOptionsHtml = '<button type="button" class="cp-opt-chip' + (state.category === 'all' ? ' selected' : '') + '" data-cat-opt="all">Tất cả 16 danh mục</button>' +
      CATS.map(function (ct) {
        return '<button type="button" class="cp-opt-chip' + (state.category === ct.id ? ' selected' : '') + '" data-cat-opt="' + esc(ct.id) + '">' + esc(ct.shortName) + '</button>';
      }).join('');

    var pillsHtml =
      '<div class="cp-f-pill-wrap"><button type="button" class="cp-f-pill master" id="cp-open-master-filter"><i class="fa fa-filter"></i> Bộ lọc</button></div>' +
      '<div class="cp-f-pill-wrap"><button type="button" class="cp-f-pill' + (state.category !== 'all' ? ' active' : '') + '" data-pop="cat">Danh mục <i class="fa fa-angle-down"></i></button>' +
        '<div class="cp-f-popover" id="pop-cat" style="min-width:410px"><div class="cp-chip-group">' + catOptionsHtml + '</div></div>' +
      '</div>' +
      FILTER_DEFS.map(function (fd) {
        var selCount = state.filters[fd.key].length;
        return '<div class="cp-f-pill-wrap">' +
          '<button type="button" class="cp-f-pill' + (selCount ? ' active' : '') + '" data-pop="' + fd.key + '">' +
            esc(fd.label) + (selCount ? ' (' + selCount + ')' : '') + ' <i class="fa fa-angle-down"></i>' +
          '</button>' +
          '<div class="cp-f-popover" id="pop-' + fd.key + '">' +
            '<div class="cp-chip-group">' +
              fd.options.map(function (opt) {
                var on = state.filters[fd.key].indexOf(opt.v) > -1;
                return '<button type="button" class="cp-opt-chip' + (on ? ' selected' : '') + '" data-fk="' + fd.key + '" data-fv="' + esc(opt.v) + '">' + esc(opt.l) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="cp-pop-actions">' +
              '<button type="button" class="btn-clear-filter" data-clear-fk="' + fd.key + '">Bỏ chọn</button>' +
              '<button type="button" class="btn-apply-filter" data-close-pop="1">Xem kết quả</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

    var seriesHtml = '';
    var brandBarHtml = '';
    if (state.category === 'thiet-bi-van-phong') {
      var officeSubs = [
        { id: 'all', label: 'Tất cả Thiết bị VP (247)' },
        { id: 'may-in', label: 'Máy In (93)' },
        { id: 'may-photocopy', label: 'Máy Photocopy (92)' },
        { id: 'may-scan', label: 'Máy Scan (54)' },
        { id: 'may-huy', label: 'Máy Hủy Tài Liệu (6)' },
        { id: 'muc-in', label: 'Mực In Chính Hãng (2)' }
      ];
      seriesHtml = officeSubs.map(function (s) {
        return '<button type="button" class="cp-series-pill' + (state.subType === s.id ? ' active' : '') + '" data-subtype="' + esc(s.id) + '">' + esc(s.label) + '</button>';
      }).join('');

      var officeBrands = ['Canon', 'HP', 'Brother', 'Epson', 'Pantum', 'Ricoh', 'Kyocera', 'OKI', 'Olivetti', 'Fujifilm', 'Sharp', 'Konica Minolta'];
      brandBarHtml = '<div class="cp-brand-bar"><span style="font-size:12px;font-weight:700;color:#475569">Lọc theo hãng:</span>' +
        '<button type="button" class="cp-brand-chip' + (state.filters.brand.length === 0 ? ' active' : '') + '" data-qbrand="ALL">Tất cả hãng</button>' +
        officeBrands.map(function (b) {
          var on = state.filters.brand.indexOf(b) > -1;
          return '<button type="button" class="cp-brand-chip' + (on ? ' active' : '') + '" data-qbrand="' + esc(b) + '">' + esc(b) + '</button>';
        }).join('') +
      '</div>';
    } else {
      seriesHtml = SERIES.map(function (s) {
        return '<button type="button" class="cp-series-pill' + (state.series === s.id && state.category === 'all' ? ' active' : '') + '" data-series="' + esc(s.id) + '">' + esc(s.label) + '</button>';
      }).join('');
    }

    box.innerHTML =
      '<div class="cp-filter-pills">' + pillsHtml + '</div>' +
      '<div class="cp-series-row">' + seriesHtml + '</div>' +
      brandBarHtml;

    $$('.cp-f-pill[data-pop]', box).forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var key = btn.getAttribute('data-pop');
        var pop = $('#pop-' + key);
        var wasOpen = pop.classList.contains('open');
        $$('.cp-f-popover').forEach(function (p) { p.classList.remove('open'); });
        if (!wasOpen) pop.classList.add('open');
      };
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.cp-f-pill-wrap')) $$('.cp-f-popover').forEach(function (p) { p.classList.remove('open'); });
    });

    $$('[data-cat-opt]', box).forEach(function (c) {
      c.onclick = function () {
        state.category = c.getAttribute('data-cat-opt');
        state.series = 'all';
        state.subType = 'all';
        state.page = 1;
        renderCatalog();
      };
    });

    $$('[data-subtype]', box).forEach(function (b) {
      b.onclick = function () {
        state.subType = b.getAttribute('data-subtype');
        state.need = '';
        state.page = 1;
        renderCatalog();
      };
    });

    $$('[data-qbrand]', box).forEach(function (b) {
      b.onclick = function () {
        var br = b.getAttribute('data-qbrand');
        state.filters.brand = br === 'ALL' ? [] : [br];
        state.page = 1;
        renderCatalog();
      };
    });

    $$('.cp-opt-chip[data-fk]', box).forEach(function (c) {
      c.onclick = function () {
        var fk = c.getAttribute('data-fk'), fv = c.getAttribute('data-fv');
        var arr = state.filters[fk], idx = arr.indexOf(fv);
        if (idx > -1) arr.splice(idx, 1); else arr.push(fv);
        state.page = 1;
        renderCatalog();
        var pop = $('#pop-' + fk);
        if (pop) pop.classList.add('open');
      };
    });
    $$('[data-clear-fk]', box).forEach(function (b) {
      b.onclick = function () {
        state.filters[b.getAttribute('data-clear-fk')] = [];
        state.page = 1;
        renderCatalog();
      };
    });
    $$('[data-close-pop]', box).forEach(function (b) {
      b.onclick = function () { $$('.cp-f-popover').forEach(function (p) { p.classList.remove('open'); }); };
    });
    $$('[data-series]', box).forEach(function (b) {
      b.onclick = function () {
        state.series = b.getAttribute('data-series');
        state.category = 'all';
        state.page = 1;
        renderCatalog();
      };
    });

    $('#cp-open-master-filter').onclick = openMasterFilterModal;
  }

  function renderCategoryStrip() {
    var strip = $('#cp-cat-strip');
    if (!strip) return;
    strip.innerHTML = CATS.map(function (ct) {
      var active = state.category === ct.id ? ' active' : '';
      return '<button type="button" class="cp-cat-strip-item' + active + '" data-strip-cat="' + esc(ct.id) + '">' +
        '<i class="fa ' + esc(ct.icon) + '"></i><span>' + esc(ct.shortName) + '</span>' +
      '</button>';
    }).join('');
    $$('[data-strip-cat]', strip).forEach(function (b) {
      b.onclick = function () {
        var cid = b.getAttribute('data-strip-cat');
        state.category = (state.category === cid) ? 'all' : cid;
        state.series = 'all';
        state.subType = 'all';
        state.need = '';
        state.filters.brand = [];
        state.page = 1;
        renderCatalog();
      };
    });
  }

  function buildProductCardHTML(p, headerHtml) {
    var badgeCls = p.badgeType === 'new' ? 'new' : 'hot';
    var lbl = p.specLabels || ['CPU/Chip', 'RAM', 'Lưu trữ', 'Đồ họa/Cổng', 'Màn/Chuẩn', 'OS'];
    var lastSpecVal = (p.specLabels && p.attrs && p.attrs.touch) ? p.attrs.touch : ((p.attrs && p.attrs.os) || 'Windows / Web');
    return (headerHtml || '') + '<article class="cp-p-card" data-pid="' + esc(p.id) + '">' +
      '<span class="cp-p-top-badge ' + badgeCls + '">' + esc(p.badge) + '</span>' +
      '<a class="cp-p-img-wrap" href="#" data-view-detail="' + esc(p.id) + '">' +
        '<img loading="lazy" src="' + esc(safeUrl(ROOT + p.image)) + '" alt="' + esc(p.shortTitle) + '">' +
      '</a>' +
      '<div class="cp-p-promo-strip"><i class="fa fa-fire"></i> ' + esc(p.promoTag) + '</div>' +
      '<h3 class="cp-p-title"><a href="#" data-view-detail="' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
      '<div class="cp-p-price-block">' +
        '<div class="cp-p-price">' + money(p.price) + '</div>' +
        '<div class="cp-p-old-row">' +
          (p.oldPrice > p.price ? '<span class="cp-p-old">' + money(p.oldPrice) + '</span><span class="cp-p-discount">Giảm ' + p.discount + '%</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="cp-p-specs">' +
        '<div><strong>' + esc(lbl[0]) + ':</strong> ' + esc(p.attrs.cpu) + '</div>' +
        '<div><strong>' + esc(lbl[1]) + ':</strong> ' + esc(p.attrs.ram) + '</div>' +
        '<div><strong>' + esc(lbl[2]) + ':</strong> ' + esc(p.attrs.ssd) + '</div>' +
        '<div><strong>' + esc(lbl[3]) + ':</strong> ' + esc(p.attrs.gpu) + '</div>' +
        '<div><strong>' + esc(lbl[4]) + ':</strong> ' + esc(((p.attrs.screen || '') + ' ' + (p.attrs.refreshRate || '')).trim()) + '</div>' +
        '<div><strong>' + esc(lbl[5]) + ':</strong> ' + esc(lastSpecVal) + '</div>' +
      '</div>' +
      '<div class="cp-p-bottom">' +
        '<span class="cp-p-stock"><i class="fa fa-check"></i> ' + esc(p.stock) + '</span>' +
        '<div class="cp-p-actions">' +
          '<button type="button" class="cp-btn-cart" data-add-cart="' + p.id + '"><i class="fa fa-cart-plus"></i> Giỏ</button>' +
          '<button type="button" class="cp-btn-cmp" data-id="' + p.id + '">So sánh</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function bindGridActions(grid) {
    $$('[data-view-detail]', grid).forEach(function (el) {
      el.onclick = function (e) { e.preventDefault(); if (window.openCPProductDetail) window.openCPProductDetail(el.getAttribute('data-view-detail')); };
    });
    $$('[data-add-cart]', grid).forEach(function (b) {
      b.onclick = function () { Cart.add(b.getAttribute('data-add-cart')); };
    });
    $$('.cp-btn-cmp', grid).forEach(function (b) {
      b.onclick = function () { Compare.toggle(b.getAttribute('data-id')); };
    });
  }

  function renderSolutionsShowcase() {
    var grid = $('#cp-solutions-grid');
    if (!grid) return;
    var sols = window.CP_SOLUTIONS_PRODUCTS || PRODUCTS.filter(function (p) {
      return p.extraCategories && p.extraCategories.indexOf('giai-phap-chau-phong') > -1;
    });
    if (!sols.length) return;
    grid.innerHTML = sols.map(function (p) { return buildProductCardHTML(p, ''); }).join('');
    bindGridActions(grid);
    Compare.syncUI();
    bindHoverTooltip(grid);
  }

  function renderCatalog() {
    renderCategoryStrip();
    renderFilterBar();
    var grid = $('#cp-product-grid');
    if (!grid) return;
    var list = getFilteredProducts();
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * state.perPage, state.page * state.perPage);

    var catLabel = '';
    if (state.category !== 'all') {
      var found = CATS.filter(function (c) { return c.id === state.category; })[0];
      if (found) catLabel = ' — ' + found.name;
    } else if (state.series !== 'all') {
      catLabel = state.series === 'MSI' ? ' — Laptop & PC MSI' : ' — HP ' + state.series;
    }
    var h1 = $('#cp-catalog-count');
    if (h1) h1.innerHTML = 'Tất cả <span>' + total + '</span> sản phẩm' + esc(catLabel);

    if (!slice.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;background:#fff;padding:40px;text-align:center;border-radius:10px;border:1px solid #e2e8f0">' +
        '<p style="font-size:15px;font-weight:700;margin:0 0 10px">Không tìm thấy sản phẩm khớp bộ lọc hiện tại</p>' +
        '<button type="button" class="btn-apply-filter" id="cp-reset-empty">Xóa tất cả bộ lọc</button>' +
      '</div>';
      $('#cp-reset-empty').onclick = function () { resetFilters(true); };
    } else {
      var showBrandHeaders = (state.category === 'thiet-bi-van-phong' || state.sort === 'brand-group') &&
        (state.sort === 'default' || state.sort === 'brand-group');
      var lastBrand = '';
      var brandCounts = {};
      list.forEach(function (x) { brandCounts[x.brand] = (brandCounts[x.brand] || 0) + 1; });

      grid.innerHTML = slice.map(function (p) {
        var headerHtml = '';
        if (showBrandHeaders && p.brand !== lastBrand) {
          lastBrand = p.brand;
          headerHtml = '<div class="cp-brand-group-header"><h3><i class="fa fa-tag"></i> Thương hiệu ' + esc(p.brand) + '</h3><span>' + (brandCounts[p.brand] || 0) + ' sản phẩm chính hãng</span></div>';
        }
        return buildProductCardHTML(p, headerHtml);
      }).join('');
    }

    bindGridActions(grid);
    Compare.syncUI();
    bindHoverTooltip(grid);

    var pager = $('#cp-pager');
    if (pager) {
      if (pages <= 1) { pager.innerHTML = ''; }
      else {
        var ph = '';
        for (var i = 1; i <= pages; i++) {
          ph += '<button type="button" class="' + (i === state.page ? 'active' : '') + '" data-pg="' + i + '">' + i + '</button>';
        }
        pager.innerHTML = ph;
        $$('button', pager).forEach(function (btn) {
          btn.onclick = function () {
            state.page = Number(btn.getAttribute('data-pg'));
            renderCatalog();
            $('#laptop-hp-catalog').scrollIntoView({ behavior: 'smooth' });
          };
        });
      }
    }
  }

  /* ---------- Phúc Anh Rich Hover Tooltip (#tooltip) ---------- */
  function bindHoverTooltip(scope) {
    var tt = $('#cp-hover-tooltip');
    if (!tt) {
      tt = document.createElement('div');
      tt.id = 'cp-hover-tooltip';
      tt.className = 'cp-hover-tooltip';
      document.body.appendChild(tt);
    }
    $$('.cp-p-card', scope || document).forEach(function (card) {
      card.addEventListener('mouseenter', function () {
        if (window.innerWidth < 900) return;
        var pid = card.getAttribute('data-pid');
        var p = PRODUCTS.filter(function (x) { return x.id === pid; })[0];
        if (!p) return;
        tt.innerHTML =
          '<div class="tt-head">' + esc(p.name) + '</div>' +
          '<div class="tt-body">' +
            '<div class="tt-price">' + money(p.price) + '<span class="tt-vat">[Đã có VAT]</span></div>' +
            '<div class="tt-meta"><strong>Bảo hành:</strong> ' + esc(p.warranty) + '</div>' +
            '<div class="tt-meta"><strong>Kho hàng:</strong> <span style="color:#12bd1b;font-weight:700">' + esc(p.stock) + '</span></div>' +
            '<div class="tt-meta"><strong>Mô tả:</strong> ' + esc(p.description) + '</div>' +
            '<div class="tt-promo-title">Khuyến mại &amp; Ưu đãi Châu Phong Tech:</div>' +
            '<ul class="tt-promos">' + ((p.promos && p.promos.length) ? p.promos : (p.highlights && p.highlights.length ? p.highlights : ['Sản phẩm chính hãng · Đầy đủ CO/CQ & VAT'])).map(function (pr) { return '<li>' + esc(pr) + '</li>'; }).join('') + '</ul>' +
          '</div>';
        tt.style.display = 'block';
      });
      card.addEventListener('mousemove', function (e) {
        if (tt.style.display !== 'block') return;
        var x = e.clientX + 18;
        var y = e.clientY + 14;
        if (x + 380 > window.innerWidth) x = e.clientX - 385;
        if (y + tt.offsetHeight > window.innerHeight) y = Math.max(12, window.innerHeight - tt.offsetHeight - 12);
        tt.style.left = x + 'px';
        tt.style.top = y + 'px';
      });
      card.addEventListener('mouseleave', function () { tt.style.display = 'none'; });
    });
  }

  /* ---------- Master Filter Modal ("Bộ lọc") ---------- */
  function openMasterFilterModal() {
    var modal = $('#cp-master-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-master-modal';
      modal.className = 'cp-modal-backdrop';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }
    var count = getFilteredProducts().length;
    modal.innerHTML =
      '<div class="cp-master-modal">' +
        '<div class="cp-master-head">' +
          '<strong style="font-size:15px"><i class="fa fa-sliders" style="color:#365899"></i> Bộ Lọc Sản Phẩm Chi Tiết — Châu Phong Tech</strong>' +
          '<button type="button" id="cp-mf-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer">Đóng &times;</button>' +
        '</div>' +
        '<div class="cp-master-body">' +
          FILTER_DEFS.map(function (fd) {
            return '<div class="cp-master-group"><h4>' + esc(fd.label) + '</h4><div class="cp-chip-group">' +
              fd.options.map(function (opt) {
                var on = state.filters[fd.key].indexOf(opt.v) > -1;
                return '<button type="button" class="cp-opt-chip' + (on ? ' selected' : '') + '" data-mfk="' + fd.key + '" data-mfv="' + esc(opt.v) + '">' + esc(opt.l) + '</button>';
              }).join('') +
            '</div></div>';
          }).join('') +
        '</div>' +
        '<div class="cp-master-foot">' +
          '<button type="button" class="btn-clear-filter" id="cp-mf-clear">Bỏ chọn tất cả</button>' +
          '<button type="button" class="btn-apply-filter" id="cp-mf-apply">Xem ' + count + ' kết quả</button>' +
        '</div>' +
      '</div>';

    modal.classList.add('open');
    $('#cp-mf-close', modal).onclick = function () { modal.classList.remove('open'); };
    $('#cp-mf-clear', modal).onclick = function () { resetFilters(true); openMasterFilterModal(); };
    $('#cp-mf-apply', modal).onclick = function () { modal.classList.remove('open'); renderCatalog(); };
    $$('[data-mfk]', modal).forEach(function (c) {
      c.onclick = function () {
        var fk = c.getAttribute('data-mfk'), fv = c.getAttribute('data-mfv');
        var arr = state.filters[fk], idx = arr.indexOf(fv);
        if (idx > -1) arr.splice(idx, 1); else arr.push(fv);
        c.classList.toggle('selected', idx === -1);
        $('#cp-mf-apply', modal).textContent = 'Xem ' + getFilteredProducts().length + ' kết quả';
      };
    });
  }

  /* ---------- Cart & VietQR MB Bank Modal ---------- */
  function openCartModal() {
    var modal = $('#cp-cart-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-cart-modal';
      modal.className = 'cp-modal-backdrop';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }
    function paint() {
      var items = Cart.get().map(function (ci) {
        var p = PRODUCTS.filter(function (x) { return x.id === ci.id; })[0];
        return p ? { p: p, qty: ci.qty } : null;
      }).filter(Boolean);
      var total = items.reduce(function (s, x) { return s + (x.p.price || 0) * x.qty; }, 0);
      var qrUrl = 'https://img.vietqr.io/image/' + C.bank.bin + '-' + C.bank.vnd + '-compact2.png?amount=' + total + '&addInfo=' + encodeURIComponent('CHAU PHONG TECH ' + C.hotlineRaw) + '&accountName=' + encodeURIComponent(C.bank.holder);

      modal.innerHTML =
        '<div class="cp-master-modal" style="max-width:860px">' +
          '<div class="cp-master-head">' +
            '<strong><i class="fa fa-shopping-cart" style="color:#d42333"></i> Giỏ Hàng &amp; Thanh Toán — Châu Phong Tech</strong>' +
            '<button type="button" id="cp-cart-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer">Đóng &times;</button>' +
          '</div>' +
          '<div style="padding:18px;overflow-y:auto">' +
            (!items.length ? '<p style="text-align:center;padding:24px 0">Giỏ hàng đang trống. Hãy chọn sản phẩm để đặt hàng!</p>' :
            '<div class="cp-grid-2">' +
              '<div>' +
                items.map(function (it) {
                  return '<div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #e2e8f0">' +
                    '<img src="' + esc(safeUrl(ROOT + it.p.image)) + '" style="width:54px;height:54px;object-fit:contain;border:1px solid #e2e8f0;border-radius:6px">' +
                    '<div style="flex:1"><div style="font-weight:600;font-size:12.5px">' + esc(it.p.shortTitle) + '</div><div style="color:#d42333;font-weight:700">' + money(it.p.price) + '</div></div>' +
                    '<input type="number" min="1" value="' + it.qty + '" data-cqty="' + esc(it.p.id) + '" style="width:52px;padding:4px;border:1px solid #cbd5e1;border-radius:5px">' +
                    '<button type="button" data-crem="' + esc(it.p.id) + '" style="border:none;background:#fee2e2;color:#b91c1c;padding:5px 9px;border-radius:5px;cursor:pointer">&times;</button>' +
                  '</div>';
                }).join('') +
                '<div style="margin-top:12px;font-size:16px;font-weight:800;display:flex;justify-content:space-between"><span>Tổng thanh toán (Đã VAT):</span><span style="color:#d42333">' + money(total) + '</span></div>' +
              '</div>' +
              '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px">' +
                '<h4 style="margin:0 0 8px;color:#365899">Thông tin nhận hàng &amp; Chuyển khoản MB Bank</h4>' +
                '<form id="cp-checkout-form" style="display:grid;gap:8px;margin-bottom:10px">' +
                  '<input required placeholder="Họ tên / Tên công ty xuất VAT *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
                  '<input required placeholder="Số điện thoại / Zalo *" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
                  '<input placeholder="Địa chỉ giao hàng tại Hà Nội / Toàn quốc" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px">' +
                  '<button type="submit" class="btn-glow-red" style="justify-content:center"><i class="fa fa-check"></i> Xác Nhận Đặt Hàng (0972 282 266)</button>' +
                '</form>' +
                '<div style="text-align:center;font-size:11.5px;color:#334155">' +
                  '<div><strong>' + C.bank.name + '</strong> · STK VND: <strong>' + C.bank.vnd + '</strong></div>' +
                  '<img src="' + esc(safeUrl(qrUrl)) + '" alt="Mã QR MB Bank Châu Phong Tech" style="width:140px;margin:8px auto 0;border-radius:8px;border:1px solid #cbd5e1">' +
                '</div>' +
              '</div>' +
            '</div>') +
          '</div>' +
        '</div>';

      $('#cp-cart-close', modal).onclick = function () { modal.classList.remove('open'); };
      $$('[data-cqty]', modal).forEach(function (inp) {
        inp.onchange = function () { Cart.setQty(inp.getAttribute('data-cqty'), Number(inp.value)); paint(); };
      });
      $$('[data-crem]', modal).forEach(function (b) {
        b.onclick = function () { Cart.remove(b.getAttribute('data-crem')); paint(); };
      });
      var cf = $('#cp-checkout-form', modal);
      if (cf) cf.onsubmit = function (e) {
        e.preventDefault();
        var inputs = cf.querySelectorAll('input');
        var custName = (inputs[0] && inputs[0].value.trim()) || 'Khách đặt hàng';
        var custPhone = (inputs[1] && inputs[1].value.trim()) || '';
        var custAddr = (inputs[2] && inputs[2].value.trim()) || 'Hà Nội';
        if (window.CP_CRM) {
          window.CP_CRM.createOrder({
            customerName: custName,
            phone: custPhone,
            address: custAddr,
            items: items.map(function (it) { return { id: it.p.id, name: it.p.shortTitle || it.p.name, qty: it.qty, price: it.p.price || 0 }; }),
            total: total,
            payment: 'Chuyển khoản MB Bank / COD',
            source: 'Đặt hàng Giỏ hàng Website',
            note: 'Khách đặt trực tiếp từ Giỏ hàng website'
          });
        }
        Cart.set([]);
        modal.classList.remove('open');
        toast('Đặt hàng thành công & đã lưu vào CRM! Châu Phong Tech (0972 282 266) sẽ liên hệ ngay.');
      };
    }
    paint();
    modal.classList.add('open');
  }

  /* ---------- Compare Modal ---------- */
  function openCompareModal() {
    var ids = Compare.get();
    if (!ids.length) { toast('Hãy bấm "So sánh" trên 2-3 sản phẩm trước!', true); return; }
    var items = ids.map(function (id) { return PRODUCTS.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    var modal = $('#cp-cmp-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-cmp-modal';
      modal.className = 'cp-modal-backdrop';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }
    var rows = [
      ['Giá bán', function (p) { return '<strong style="color:#d42333">' + money(p.price) + '</strong>'; }],
      ['Thương hiệu', function (p) { return esc(p.brand); }],
      ['CPU / Chip', function (p) { return esc(p.attrs.cpuFull); }],
      ['RAM', function (p) { return esc(p.attrs.ramFull); }],
      ['Lưu trữ', function (p) { return esc(p.attrs.ssdFull); }],
      ['Card đồ họa / Kết nối', function (p) { return esc(p.attrs.gpuFull); }],
      ['Màn hình / Chuẩn', function (p) { return esc(p.attrs.screen + ' ' + p.attrs.resolution + ' ' + p.attrs.refreshRate); }],
      ['Hệ điều hành', function (p) { return esc(p.attrs.os); }],
      ['Bảo hành', function (p) { return esc(p.warranty); }]
    ];
    modal.innerHTML =
      '<div class="cp-master-modal" style="max-width:920px">' +
        '<div class="cp-master-head"><strong><i class="fa fa-balance-scale"></i> So Sánh Thông Số Sản Phẩm</strong>' +
          '<button type="button" id="cp-cmp-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer">Đóng &times;</button></div>' +
        '<div class="cp-table-wrap" style="padding:14px">' +
          '<table class="cp-table"><thead><tr><th>Tiêu chí</th>' +
            items.map(function (p) { return '<th>' + esc(p.shortTitle) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr><td><strong>' + r[0] + '</strong></td>' + items.map(function (p) { return '<td>' + r[1](p) + '</td>'; }).join('') + '</tr>';
            }).join('') +
          '</tbody></table>' +
        '</div>' +
      '</div>';
    modal.classList.add('open');
    $('#cp-cmp-close', modal).onclick = function () { modal.classList.remove('open'); };
  }

  /* ---------- Quote Modal ---------- */
  function openQuoteModal() {
    var modal = $('#cp-quote-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-quote-modal';
      modal.className = 'cp-modal-backdrop';
      modal.innerHTML =
        '<div class="cp-master-modal" style="max-width:520px">' +
          '<div class="cp-master-head"><strong><i class="fa fa-file-text-o"></i> Tư Vấn Cấu Hình &amp; Yêu Cầu Báo Giá</strong>' +
            '<button type="button" id="cp-q-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;cursor:pointer">&times;</button></div>' +
          '<form id="cp-quote-form" style="padding:18px;display:grid;gap:10px">' +
            '<div style="background:#eff6ff;padding:10px 12px;border-radius:8px;font-size:12.5px;color:#1e3a8a">' +
              '<strong>' + C.name + '</strong> · MST: ' + C.mst + '<br>Hotline / Zalo phản hồi nhanh: <strong>' + C.hotline + '</strong>' +
            '</div>' +
            '<input required placeholder="Họ tên / Đơn vị liên hệ *" style="padding:9px;border:1px solid #cbd5e1;border-radius:6px">' +
            '<input required placeholder="Số điện thoại / Zalo *" style="padding:9px;border:1px solid #cbd5e1;border-radius:6px">' +
            '<input placeholder="Email nhận báo giá" style="padding:9px;border:1px solid #cbd5e1;border-radius:6px">' +
            '<textarea rows="3" placeholder="Nhu cầu: Laptop HP, Apple, Build PC AI/Gaming, Màn hình, Camera, Thiết bị mạng..." style="padding:9px;border:1px solid #cbd5e1;border-radius:6px"></textarea>' +
            '<button type="submit" class="btn-glow-red" style="justify-content:center">Gửi Yêu Cầu Báo Giá Ngay</button>' +
          '</form>' +
        '</div>';
      document.body.appendChild(modal);
      $('#cp-q-close', modal).onclick = function () { modal.classList.remove('open'); };
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
      $('#cp-quote-form', modal).onsubmit = function (e) {
        e.preventDefault();
        var qInps = $('#cp-quote-form', modal).querySelectorAll('input, textarea');
        if (window.CP_CRM) {
          window.CP_CRM.upsertCustomerFromLead({
            name: (qInps[0] && qInps[0].value.trim()) || 'Khách yêu cầu báo giá',
            phone: (qInps[1] && qInps[1].value.trim()) || '',
            email: (qInps[2] && qInps[2].value.trim()) || '',
            tier: 'Tiềm năng',
            source: 'Yêu cầu Báo giá Website',
            notes: (qInps[3] && qInps[3].value.trim()) || 'Yêu cầu báo giá sản phẩm Châu Phong Tech'
          });
        }
        modal.classList.remove('open');
        toast('Đã tiếp nhận yêu cầu & lưu vào CRM! Châu Phong Tech (0972 282 266) sẽ liên hệ ngay.');
      };
    }
    modal.classList.add('open');
  }

  var PARTNER_LOGOS = {
    'MobiFone': { img: 'img/partners/mobifone.svg', label: 'MobiFone' },
    'VNPT': { img: 'img/partners/vnpt.png', label: 'VNPT' },
    'Viettel': { img: 'img/partners/viettel.svg', label: 'Viettel' },
    'FPT': { img: 'img/partners/fpt.svg', label: 'FPT' },
    'CMC': { img: 'img/partners/cmc.png', label: 'CMC Corp' },
    'HTC': { img: 'img/partners/htc.png', label: 'HTC · Hanoi Telecom' },
    'VTVcab': { img: 'img/partners/vtvcab.svg', label: 'VTVcab' },
    'SCTV': { img: 'img/partners/sctv.svg', label: 'SCTV' }
  };

  function renderPartnerCardsHTML(partners) {
    return '<div class="cp-partners-grid">' +
      partners.map(function (pt) {
        var meta = PARTNER_LOGOS[pt] || { img: '', label: pt };
        return '<div class="cp-partner-card">' +
          (meta.img ? '<div class="cp-partner-logo-wrap"><img class="cp-partner-img" src="' + ROOT + meta.img + '" alt="Logo ' + esc(meta.label) + '"></div>' : '') +
          '<span class="cp-partner-name">' + esc(meta.label) + '</span>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  /* ---------- Giới Thiệu Công Ty Châu Phong ---------- */
  function renderCompanyIntro() {
    var host = $('#cp-intro-mount');
    if (!host || !C.profile) return;
    var pr = C.profile;

    host.innerHTML =
      '<div class="cp-cap-hero" style="margin-bottom:18px">' +
        '<div>' +
          '<span class="cp-hero-kicker"><i class="fa fa-building"></i> GIỚI THIỆU CÔNG TY CHÂU PHONG</span>' +
          '<h2 style="margin:0 0 8px;font-size:22px">' + esc(C.name) + '</h2>' +
          '<p style="margin:0 0 12px;font-size:13px;opacity:.92">' + esc(pr.openLetter[1]) + '</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<a href="tel:' + C.hotlineRaw + '" class="btn-glow-red"><i class="fa fa-phone"></i> Hotline / Zalo: ' + C.hotline + '</a>' +
            '<a href="' + ROOT + 'pages/gioi-thieu.html" class="btn-glass"><i class="fa fa-info-circle"></i> Xem chi tiết Giới thiệu &amp; Bảo hành</a>' +
          '</div>' +
        '</div>' +
        '<div class="cp-info-card" style="background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.22);color:#fff">' +
          '<h3 style="color:#fde047;margin:0 0 8px;font-size:14.5px">Thông Tin Liên Hệ &amp; Giao Dịch</h3>' +
          '<div style="display:grid;gap:6px;font-size:12.8px">' +
            '<div><strong>Tên quốc tế:</strong> ' + esc(C.englishName) + '</div>' +
            '<div><strong>Trụ sở:</strong> ' + esc(C.addressMain) + '</div>' +
            '<div><strong>Hotline / Zalo:</strong> <strong style="color:#fde047">' + C.hotline + '</strong> · Tel: ' + C.tel + '</div>' +
            '<div><strong>Email:</strong> ' + esc(C.email) + ' · <strong>Tài khoản MB Bank:</strong> ' + esc(C.bank.vnd) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="cp-cap-tabs" role="tablist">' +
        '<button type="button" class="cp-cap-tab active" data-itab="letter">Thư Ngỏ &amp; Tầm Nhìn</button>' +
        '<button type="button" class="cp-cap-tab" data-itab="fields">4 Lĩnh Vực Hoạt Động</button>' +
        '<button type="button" class="cp-cap-tab" data-itab="ibs">Giải Pháp IBS/DAS &amp; Hạ Tầng</button>' +
        '<button type="button" class="cp-cap-tab" data-itab="machines">Máy Móc &amp; An Toàn Lao Động</button>' +
        '<button type="button" class="cp-cap-tab" data-itab="projects">6 Dự Án &amp; Đối Tác Tiêu Biểu</button>' +
      '</div>' +

      '<div class="cp-cap-panel active" id="itab-letter">' +
        '<div class="cp-grid-2" style="margin-bottom:14px">' +
          '<div class="cp-info-card"><h3>Thư Ngỏ Từ Châu Phong Tech</h3>' +
            pr.openLetter.map(function (p) { return '<p style="margin:0 0 8px;font-size:12.8px;color:#334155">' + esc(p) + '</p>'; }).join('') +
            '<p style="margin:6px 0 0;font-size:12.5px;color:#0f172a;font-style:italic">"' + esc(pr.thankYou) + '"</p>' +
          '</div>' +
          '<div style="display:grid;gap:12px">' +
            '<div class="cp-info-card"><h3><i class="fa fa-eye"></i> Tầm Nhìn</h3><p style="margin:0;font-size:12.8px;color:#334155">' + esc(pr.vision) + '</p></div>' +
            '<div class="cp-info-card"><h3><i class="fa fa-bullseye"></i> Sứ Mệnh</h3><p style="margin:0;font-size:12.8px;color:#334155">' + esc(pr.mission) + '</p></div>' +
            '<div class="cp-info-card"><h3><i class="fa fa-shield"></i> Cam Kết Chính Hãng &amp; Dịch Vụ</h3><p style="margin:0;font-size:12.5px;color:#334155">100% sản phẩm chính hãng (HP, Canon, Brother, Ricoh, Apple...) đầy đủ CO/CQ, hóa đơn VAT, giao lắp tận nơi và bảo hành 12–36 tháng.</p></div>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">' +
          pr.coreValues.map(function (v) {
            return '<div class="cp-info-card"><h3 style="color:#d42333;font-size:13.5px"><i class="fa fa-star"></i> ' + esc(v.title) + '</h3><p style="margin:0;font-size:12.2px;color:#475569">' + esc(v.desc) + '</p></div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="cp-cap-panel" id="itab-fields">' +
        '<div class="cp-grid-2">' +
          pr.businessFields.map(function (bf) {
            return '<div class="cp-info-card"><h3>' + esc(bf.title) + '</h3><ul style="margin:0;padding-left:18px;display:grid;gap:6px;font-size:12.6px;color:#334155">' +
              bf.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') +
            '</ul></div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="cp-cap-panel" id="itab-ibs">' +
        '<div class="cp-grid-2" style="margin-bottom:14px">' +
          '<div class="cp-info-card"><h3>Hệ Thống Phủ Sóng Tín Hiệu Trong Tòa Nhà (IBS / DAS)</h3>' +
            '<p style="margin:0 0 8px;font-size:12.6px;color:#334155">Đưa và phân phối tín hiệu di động 2G/3G/4G/5G từ trạm BTS vào tòa nhà cao tầng, TTTM, khách sạn, bệnh viện, nhà ga, hầm giao thông thông qua phần nguồn (Booster, Combiner, Adapter) và hệ thống anten phân tán DAS (cáp trục quang, cáp đồng trục nhánh, anten trong tòa nhà).</p>' +
            '<p style="margin:0;font-size:12.6px;color:#334155"><strong>Hạ tầng mở đa nhà mạng:</strong> Cho phép người dùng lựa chọn dịch vụ Internet, thoại cố định &amp; truyền hình cáp của MobiFone, VNPT, Viettel, FPT, CMC, HTC, VTVcab, SCTV ngay tại dự án.</p>' +
          '</div>' +
          '<div class="cp-info-card"><h3>Giải Pháp Phần Mềm &amp; Viễn Thông</h3>' +
            '<div style="display:grid;gap:7px">' +
              pr.telecomSolutions.map(function (sol) {
                return '<div style="border-bottom:1px dashed #cbd5e1;padding-bottom:5px"><strong style="color:#365899;font-size:12.5px">' + esc(sol.name) + ':</strong> <span style="font-size:12.3px;color:#475569">' + esc(sol.desc) + '</span></div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="cp-cap-panel" id="itab-machines">' +
        '<div class="cp-grid-2">' +
          '<div class="cp-table-wrap"><table class="cp-table"><thead><tr><th>STT</th><th>Tên thiết bị máy móc</th><th>Xuất xứ</th><th>SL</th><th>Tình trạng</th></tr></thead><tbody>' +
            pr.machinery.map(function (m) {
              return '<tr><td>' + m.stt + '</td><td><strong>' + esc(m.name) + '</strong></td><td>' + esc(m.origin) + '</td><td>' + esc(m.qty) + '</td><td><span style="color:#12bd1b;font-weight:700">' + esc(m.status) + '</span></td></tr>';
            }).join('') +
          '</tbody></table></div>' +
          '<div class="cp-info-card"><h3>An Toàn Lao Động &amp; Phương Án Đào Tạo</h3>' +
            '<p style="margin:0 0 8px;font-size:12.8px;font-weight:700;color:#365899">“An toàn – Chủ động – Không tai nạn”</p>' +
            '<ul style="margin:0;padding-left:18px;display:grid;gap:7px;font-size:12.6px;color:#334155">' +
              pr.safetyPoints.map(function (sp) { return '<li>' + esc(sp) + '</li>'; }).join('') +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="cp-cap-panel" id="itab-projects">' +
        '<div class="cp-table-wrap" style="margin-bottom:14px"><table class="cp-table"><thead><tr><th>STT</th><th>Dự án tiêu biểu đã triển khai</th><th>Chủ đầu tư</th><th>Địa điểm</th><th>Quy mô</th></tr></thead><tbody>' +
          pr.projects.map(function (pj, idx) {
            return '<tr><td>0' + (idx + 1) + '</td><td><strong>' + esc(pj.name) + '</strong></td><td>' + esc(pj.client) + '</td><td>' + esc(pj.location) + '</td><td><strong>' + esc(pj.scale) + '</strong></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>' +

      '<div class="cp-info-card" style="margin-top:16px">' +
        '<h3 style="font-size:18px;color:#0f172a;margin:0 0 4px"><i class="fa fa-handshake-o" style="color:#0284c7"></i> Đối Tác Viễn Thông &amp; Hạ Tầng Chiến Lược</h3>' +
        renderPartnerCardsHTML(pr.partners) +
      '</div>';

    $$('.cp-cap-tab', host).forEach(function (btn) {
      btn.onclick = function () {
        $$('.cp-cap-tab', host).forEach(function (b) { b.classList.remove('active'); });
        $$('.cp-cap-panel', host).forEach(function (p) { p.classList.remove('active'); });
        btn.classList.add('active');
        var panel = $('#itab-' + btn.getAttribute('data-itab'), host);
        if (panel) panel.classList.add('active');
      };
    });
  }

  /* ---------- Chi Tiết Sản Phẩm 3 Cột (Ảnh thật + Gallery + Biến thể + Chính sách + Deep-link) ---------- */
  var basePageTitle = document.title;
  function buildProductUrl(pid) {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('product');
      if (pid) u.searchParams.set('sp', pid);
      else u.searchParams.delete('sp');
      return u.toString();
    } catch (e) {
      return location.pathname + (pid ? '?sp=' + encodeURIComponent(pid) : '');
    }
  }
  function syncProductUrl(pid, title) {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', buildProductUrl(pid));
      }
      document.title = (pid && title) ? (title + ' | Châu Phong Tech') : basePageTitle;
    } catch (e) {}
  }

  window.openCPProductDetail = function (productId) {
    var p = PRODUCTS.filter(function (x) { return x.id === productId; })[0] || PRODUCTS[0];
    if (!p) return;

    function closeProductModal() {
      var m = $('#cp-detail-modal');
      if (m) m.classList.remove('open');
      syncProductUrl(null);
    }

    var modal = $('#cp-detail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-detail-modal';
      modal.className = 'cp-modal-backdrop';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeProductModal(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeProductModal();
      });
    }

    var gallery = (p.gallery && p.gallery.length) ? p.gallery : [p.image];
    var siblings = PRODUCTS.filter(function (x) {
      return x.category === p.category && x.brand === p.brand && (x.subType || '') === (p.subType || '');
    }).slice(0, 6);

    var lbl = p.specLabels || ['Bộ VXL / Chip', 'Bộ nhớ RAM', 'Ổ cứng / Lưu trữ', 'Card đồ họa / Kết nối', 'Kích thước màn hình / Chuẩn', 'Hệ điều hành / Bảo hành'];
    var related = PRODUCTS.filter(function (x) {
      return x.id !== p.id && (x.category === p.category || x.brand === p.brand);
    }).slice(0, 6);

    var specRows = [
      { k: lbl[0] || 'Bộ VXL', v: (p.attrs && (p.attrs.cpuFull || p.attrs.cpu)) || p.brand },
      { k: lbl[1] || 'Bộ nhớ RAM', v: (p.attrs && (p.attrs.ramFull || p.attrs.ram)) || '' },
      { k: lbl[2] || 'Ổ cứng / Thông số', v: (p.attrs && (p.attrs.ssdFull || p.attrs.ssd)) || '' },
      { k: lbl[3] || 'Card màn hình / Kết nối', v: (p.attrs && (p.attrs.gpuFull || p.attrs.gpu)) || '' },
      { k: lbl[4] || 'Kích thước màn hình', v: (p.attrs && ((p.attrs.resolution || p.attrs.screen || '') + ' ' + (p.attrs.refreshRate || ''))).trim() },
      { k: 'Cổng giao tiếp & Kết nối', v: (p.attrs && p.attrs.ports) || 'USB Type-A / Type-C / HDMI / LAN / Wi-Fi tốc độ cao' },
      { k: lbl[5] || 'Hệ điều hành', v: (p.attrs && p.attrs.os) || 'Windows / Đa nền tảng' },
      { k: 'Thương hiệu & Bảo hành', v: p.brand + ' Chính hãng · ' + (p.warranty || '12 - 36 tháng') + ' (CO/CQ & VAT)' }
    ].filter(function (r) { return r.v && r.v !== '-' && r.v !== 'Không áp dụng'; });
    if (Array.isArray(p.extraSpecs) && p.extraSpecs.length) {
      specRows = specRows.concat(p.extraSpecs);
    }

    var highlightsList = (p.highlights && p.highlights.length) ? p.highlights : [
      'Sản phẩm chính hãng ' + p.brand + ', nguyên hộp, đầy đủ chứng từ CO/CQ và hóa đơn VAT.',
      'Hiệu năng ổn định, thiết kế bền bỉ phù hợp cho văn phòng, học tập, đồ họa và doanh nghiệp.',
      'Giao hàng nhanh 2h nội thành Hà Nội (Số 83 Hào Nam), hỗ trợ kỹ thuật & bảo hành tận nơi.'
    ];

    var newsItems = [
      { title: 'Đánh giá ' + p.shortTitle + ' — Thiết kế hiện đại, hiệu năng bền bỉ cho công việc', img: gallery[0], tab: 'features' },
      { title: 'Hướng dẫn chọn mua thiết bị ' + p.brand + ' chính hãng & tối ưu ngân sách doanh nghiệp', img: gallery[1] || gallery[0], tab: 'features' },
      { title: 'Chính sách bảo hành & giao lắp siêu tốc 2h tại Châu Phong Tech', img: gallery[2] || gallery[0], tab: 'features' }
    ];

    var commentsKey = 'cp_cmt_' + p.id;
    var reviewsKey = 'cp_rev_' + p.id;

    function getStoredList(k, defaults) {
      try { var d = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) && d.length ? d : defaults; }
      catch (e) { return defaults; }
    }

    function renderLowerTabContent(tabKey) {
      var panel = $('#cp-pd-tab-panel', modal);
      if (!panel) return;
      if (tabKey === 'video') {
        panel.innerHTML =
          '<div class="cp-pd-editorial">' +
            '<h3>VIDEO &amp; TRÌNH DIỄN SẢN PHẨM</h3>' +
            '<p>Xem nhanh bộ ảnh thực tế góc chụp chi tiết của <strong>' + esc(p.name) + '</strong> và đặt lịch trải nghiệm / demo trực tiếp qua Zalo <strong>0972 282 266</strong>.</p>' +
            '<div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);border-radius:12px;padding:24px;color:#fff;text-align:center">' +
              '<img src="' + esc(safeUrl(ROOT + gallery[0])) + '" alt="' + esc(p.shortTitle) + '" style="max-height:220px;margin:0 auto 12px;background:#fff;padding:10px;border-radius:10px">' +
              '<h4 style="color:#fde047;margin:0 0 8px">' + esc(p.shortTitle) + ' — Review &amp; Trên tay thực tế</h4>' +
              '<p style="color:#e2e8f0;font-size:13px;margin:0 0 14px">Kỹ thuật viên Châu Phong Tech sẵn sàng quay video test máy thực tế, gửi ảnh serial/CO-CQ qua Zalo trước khi giao hàng.</p>' +
              '<a href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer" class="btn-glow-red" style="display:inline-flex;align-items:center;gap:6px"><i class="fa fa-video-camera"></i> Yêu cầu Video Test thực tế qua Zalo ' + C.hotline + '</a>' +
            '</div>' +
          '</div>';
      } else if (tabKey === 'related') {
        panel.innerHTML =
          '<div class="cp-pd-editorial">' +
            '<h3>SẢN PHẨM LIÊN QUAN</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:12px">' +
              related.map(function (rp) {
                return '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;cursor:pointer;background:#fff" data-pd-rel="' + esc(rp.id) + '">' +
                  '<img src="' + esc(safeUrl(ROOT + rp.image)) + '" alt="' + esc(rp.shortTitle) + '" style="height:120px;width:100%;object-fit:contain;margin-bottom:8px">' +
                  '<div style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:4px">' + esc(rp.shortTitle || rp.name) + '</div>' +
                  '<div style="font-size:14px;font-weight:800;color:#d42333">' + money(rp.price) + '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        $$('[data-pd-rel]', panel).forEach(function (card) {
          card.onclick = function () { window.openCPProductDetail(card.getAttribute('data-pd-rel')); };
        });
      } else if (tabKey === 'comments') {
        var cmts = getStoredList(commentsKey, [
          { name: 'Anh Minh Quân (Hà Nội)', time: 'Hôm nay', text: 'Sản phẩm ' + p.shortTitle + ' bên Châu Phong Tech có sẵn hàng xuất hóa đơn VAT trong ngày không ạ?', reply: 'Chào anh Quân, Châu Phong Tech đang sẵn hàng ' + p.shortTitle + ', hỗ trợ xuất hóa đơn VAT và giao lắp miễn phí trong 2h tại Hà Nội ạ. Hotline/Zalo: ' + C.hotline + '.' }
        ]);
        panel.innerHTML =
          '<div class="cp-pd-editorial">' +
            '<h3>BÌNH LUẬN &amp; HỎI ĐÁP NGƯỜI DÙNG</h3>' +
            '<form id="cp-pd-cmt-form" style="display:grid;gap:8px;background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:14px">' +
              '<input id="cp-cmt-name" required placeholder="Họ và tên của bạn..." style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' +
              '<textarea id="cp-cmt-msg" rows="2" required placeholder="Đặt câu hỏi về cấu hình, bảo hành, giá VAT..." style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px"></textarea>' +
              '<button type="submit" class="btn-glow-red" style="justify-self:start"><i class="fa fa-paper-plane"></i> Gửi bình luận</button>' +
            '</form>' +
            '<div style="display:grid;gap:10px">' +
              cmts.map(function (c) {
                return '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px">' +
                  '<div style="font-size:12.5px;font-weight:800;color:#0f172a">' + esc(c.name) + ' <span style="font-weight:500;color:#64748b">· ' + esc(c.time) + '</span></div>' +
                  '<p style="margin:4px 0">' + esc(c.text) + '</p>' +
                  (c.reply ? '<div style="background:#eff6ff;border-left:3px solid #2563eb;padding:8px 10px;font-size:12.5px;color:#1e3a8a;margin-top:6px"><strong>Châu Phong Tech CSKH:</strong> ' + esc(c.reply) + '</div>' : '') +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        $('#cp-pd-cmt-form', panel).onsubmit = function (ev) {
          ev.preventDefault();
          var nm = $('#cp-cmt-name', panel).value.trim();
          var tx = $('#cp-cmt-msg', panel).value.trim();
          if (!nm || !tx) return;
          cmts.unshift({ name: nm, time: 'Vừa xong', text: tx, reply: 'Cảm ơn anh/chị ' + nm + '! Chuyên viên Châu Phong Tech đã tiếp nhận câu hỏi và sẽ phản hồi qua Hotline/Zalo ' + C.hotline + '.' });
          try { localStorage.setItem(commentsKey, JSON.stringify(cmts)); } catch (e) {}
          renderLowerTabContent('comments');
        };
      } else if (tabKey === 'reviews') {
        var revs = getStoredList(reviewsKey, [
          { name: 'Công ty TNHH Minh Thành', stars: 5, text: 'Giao hàng đúng hẹn tại Hà Nội, máy nguyên seal có đầy đủ CO/CQ và hóa đơn VAT.' },
          { name: 'Nguyễn Thu Hà', stars: 5, text: 'Nhân viên Châu Phong Tech tư vấn rất nhiệt tình, cài đặt đầy đủ phần mềm văn phòng.' }
        ]);
        panel.innerHTML =
          '<div class="cp-pd-editorial">' +
            '<h3>ĐÁNH GIÁ SẢN PHẨM (' + revs.length + ' nhận xét · 5.0/5 ★)</h3>' +
            '<form id="cp-pd-rev-form" style="display:grid;gap:8px;background:#fffbeb;padding:12px;border-radius:8px;border:1px solid #fde68a;margin-bottom:14px">' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<input id="cp-rev-name" required placeholder="Tên khách hàng..." style="flex:1;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' +
                '<select id="cp-rev-stars" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px"><option value="5">★★★★★ (5 sao - Tuyệt vời)</option><option value="4">★★★★☆ (4 sao - Hài lòng)</option></select>' +
              '</div>' +
              '<textarea id="cp-rev-msg" rows="2" required placeholder="Chia sẻ trải nghiệm sử dụng sản phẩm..." style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px"></textarea>' +
              '<button type="submit" class="btn-glow-red" style="justify-self:start"><i class="fa fa-star"></i> Gửi đánh giá</button>' +
            '</form>' +
            '<div style="display:grid;gap:10px">' +
              revs.map(function (rv) {
                return '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px">' +
                  '<div style="display:flex;justify-content:space-between;font-size:12.5px"><strong>' + esc(rv.name) + '</strong><span style="color:#f59e0b;font-weight:800">★★★★★</span></div>' +
                  '<p style="margin:4px 0 0">' + esc(rv.text) + '</p>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        $('#cp-pd-rev-form', panel).onsubmit = function (ev) {
          ev.preventDefault();
          var nm = $('#cp-rev-name', panel).value.trim();
          var tx = $('#cp-rev-msg', panel).value.trim();
          if (!nm || !tx) return;
          revs.unshift({ name: nm, stars: Number($('#cp-rev-stars', panel).value || 5), text: tx });
          try { localStorage.setItem(reviewsKey, JSON.stringify(revs)); } catch (e) {}
          renderLowerTabContent('reviews');
        };
      } else {
        panel.innerHTML =
          '<div class="cp-pd-editorial">' +
            '<h3>ĐẶC ĐIỂM NỔI BẬT</h3>' +
            '<p>Tới <strong style="color:#d42333">CHÂU PHONG TECH</strong> an tâm mua sắm các sản phẩm công nghệ <strong>HÀNG CHÍNH HÃNG – GIAO TẬN NƠI!</strong></p>' +
            '<h4>' + esc(p.name) + ' – Tối ưu trải nghiệm công việc thông minh</h4>' +
            '<h4>Thiết kế sang trọng, độ bền chuẩn chính hãng ' + esc(p.brand) + '</h4>' +
            '<p>' + esc(p.description || ('Sản phẩm ' + p.name + ' phân phối chính hãng tại Châu Phong Tech, tối ưu hiệu suất làm việc văn phòng, đồ họa và vận hành doanh nghiệp liên tục với linh kiện cao cấp và chuẩn kết nối hiện đại.')) + '</p>' +
            '<ul>' + highlightsList.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
            gallery.slice(0, 3).map(function (src, i) {
              return '<figure class="cp-pd-ed-figure">' +
                '<img src="' + esc(safeUrl(ROOT + src)) + '" alt="' + esc(p.shortTitle) + ' góc chụp ' + (i + 1) + '">' +
                '<figcaption>Hình ảnh thực tế ' + esc(p.shortTitle) + ' (Góc ' + (i + 1) + ') phân phối bởi Châu Phong Tech</figcaption>' +
              '</figure>';
            }).join('') +
          '</div>';
      }
    }

    modal.innerHTML =
      '<div class="cp-master-modal" style="max-width:1160px;max-height:92vh;display:flex;flex-direction:column">' +
        '<div class="cp-master-head">' +
          '<strong style="font-size:15px;color:#0f172a">' + esc(p.name) + '</strong>' +
          '<button type="button" id="cp-pd-close" style="border:none;background:#e2e8f0;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer">Đóng &times;</button>' +
        '</div>' +
        '<div class="cp-pd-scroll-body">' +
          '<div class="cp-pd-layout">' +
            '<div>' +
              '<div class="cp-pd-main-box"><img id="cp-pd-main-img" src="' + esc(safeUrl(ROOT + gallery[0])) + '" alt="' + esc(p.shortTitle) + '"></div>' +
              '<div class="cp-pd-thumbs">' +
                gallery.map(function (src, i) {
                  var safeSrc = safeUrl(ROOT + src);
                  return '<img class="cp-pd-thumb' + (i === 0 ? ' active' : '') + '" data-pd-thumb="' + esc(safeSrc) + '" src="' + esc(safeSrc) + '" alt="Ảnh ' + (i + 1) + '">';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div style="font-size:12px;color:#64748b;margin-bottom:4px">Giá Khuyến mãi:</div>' +
              '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">' +
                '<span style="font-size:24px;font-weight:800;color:#d42333">' + money(p.price) + '</span>' +
                (p.oldPrice > p.price ? '<span style="font-size:14px;color:#64748b;text-decoration:line-through">' + money(p.oldPrice) + '</span><span style="color:#d42333;font-weight:800">-' + p.discount + '%</span>' : '') +
              '</div>' +
              '<div style="font-size:11.5px;color:#64748b;margin-bottom:8px">[Giá đã có VAT] · Bảo hành: <strong>' + esc(p.warranty) + '</strong> · Lượt xem: ' + p.views + '</div>' +
              (siblings.length > 1 ? '<div style="font-size:12.5px;font-weight:700;margin-top:8px">Sản phẩm cùng loại / Thương hiệu ' + esc(p.brand) + ':</div>' +
                '<div class="cp-pd-variants">' +
                  siblings.map(function (sb) {
                    return '<button type="button" class="cp-pd-var-card' + (sb.id === p.id ? ' active' : '') + '" data-pd-switch="' + esc(sb.id) + '">' +
                      '<div style="font-weight:600;color:#0f172a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(sb.shortTitle) + '</div>' +
                      '<div class="cp-pd-var-price">' + money(sb.price) + '</div>' +
                    '</button>';
                  }).join('') +
                '</div>' : '') +
              '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;font-size:12.2px;display:grid;gap:4px;margin-bottom:12px">' +
                '<div><strong>' + esc(lbl[0]) + ':</strong> ' + esc(p.attrs.cpuFull || p.attrs.cpu) + '</div>' +
                '<div><strong>' + esc(lbl[1]) + ':</strong> ' + esc(p.attrs.ramFull || p.attrs.ram) + '</div>' +
                '<div><strong>' + esc(lbl[2]) + ':</strong> ' + esc(p.attrs.ssdFull || p.attrs.ssd) + '</div>' +
                '<div><strong>' + esc(lbl[3]) + ':</strong> ' + esc(p.attrs.gpuFull || p.attrs.gpu) + '</div>' +
                '<div><strong>' + esc(lbl[4]) + ':</strong> ' + esc((p.attrs.resolution || p.attrs.screen || '') + ' ' + (p.attrs.refreshRate || '')) + '</div>' +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<button type="button" class="btn-glow-red" id="cp-pd-add-cart"><i class="fa fa-cart-plus"></i> THÊM VÀO GIỎ HÀNG</button>' +
                '<a href="https://zalo.me/' + C.hotlineRaw + '" target="_blank" rel="noopener noreferrer" class="cp-pill-btn"><i class="fa fa-comments"></i> Zalo: ' + C.hotline + '</a>' +
                '<button type="button" class="cp-btn-cmp" id="cp-pd-cmp" style="padding:8px 12px"><i class="fa fa-plus-circle"></i> So sánh</button>' +
                '<button type="button" class="cp-pill-btn" id="cp-pd-copy-link" style="padding:8px 12px;border-color:#2563eb;color:#1d4ed8"><i class="fa fa-link"></i> Copy link sản phẩm</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="cp-pd-side-box">' +
                '<h4>Đang còn hàng tại Châu Phong Tech</h4>' +
                '<ul>' +
                  '<li><i class="fa fa-map-marker" style="color:#d42333"></i> ' + esc(C.addressMain) + '</li>' +
                  '<li><i class="fa fa-phone" style="color:#365899"></i> Hotline / Zalo: <strong>' + C.hotline + '</strong></li>' +
                  '<li><i class="fa fa-phone-square" style="color:#365899"></i> Điện thoại: ' + C.tel + '</li>' +
                '</ul>' +
              '</div>' +
              '<div class="cp-pd-side-box">' +
                '<h4>Châu Phong Tech Cam Kết</h4>' +
                '<ul>' +
                  '<li><i class="fa fa-star" style="color:#f59e0b"></i> 100% sản phẩm chính hãng (CO/CQ)</li>' +
                  '<li><i class="fa fa-star" style="color:#f59e0b"></i> 100% giá cạnh tranh, đầy đủ VAT</li>' +
                '</ul>' +
                '<h4 style="margin-top:12px">Chính sách bán hàng &amp; bảo hành</h4>' +
                '<ul>' +
                  '<li><i class="fa fa-check-circle" style="color:#16a34a"></i> Giao hàng nhanh 2h nội thành Hà Nội</li>' +
                  '<li><i class="fa fa-check-circle" style="color:#16a34a"></i> Bảo hành chính hãng 12 – 36 tháng</li>' +
                  '<li><i class="fa fa-check-circle" style="color:#16a34a"></i> Ưu đãi đặc biệt cho Doanh nghiệp &amp; Dự án</li>' +
                '</ul>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="cp-pd-lower">' +
            '<div class="cp-pd-tabs" role="tablist">' +
              '<button type="button" class="cp-pd-tab active" data-pd-tab="features">Đặc điểm nổi bật</button>' +
              '<button type="button" class="cp-pd-tab" data-pd-tab="video">Video</button>' +
              '<button type="button" class="cp-pd-tab" data-pd-tab="related">Sản phẩm liên quan</button>' +
              '<button type="button" class="cp-pd-tab" data-pd-tab="comments">Bình luận người dùng</button>' +
              '<button type="button" class="cp-pd-tab" data-pd-tab="reviews">Đánh giá sản phẩm</button>' +
            '</div>' +
            '<div class="cp-pd-lower-grid">' +
              '<div id="cp-pd-tab-panel"></div>' +
              '<aside class="cp-pd-lower-side">' +
                '<div class="cp-pd-news-card">' +
                  '<div class="cp-pd-news-head">Tin tức liên quan</div>' +
                  '<div class="cp-pd-news-list">' +
                    newsItems.map(function (ni) {
                      return '<a href="#cp-pd-tab-panel" class="cp-pd-news-item" data-pd-news="' + esc(ni.tab) + '">' +
                        '<img src="' + esc(safeUrl(ROOT + ni.img)) + '" alt="Tin tức">' +
                        '<span><strong>' + esc(ni.title) + '</strong></span>' +
                      '</a>';
                    }).join('') +
                  '</div>' +
                '</div>' +
                '<div>' +
                  '<h4 class="cp-pd-spec-heading">Cấu hình ' + esc(p.name) + '</h4>' +
                  '<table class="cp-pd-spec-table"><tbody>' +
                    specRows.map(function (row) {
                      return '<tr><td>' + esc(row.k) + '</td><td>' + esc(row.v) + '</td></tr>';
                    }).join('') +
                  '</tbody></table>' +
                '</div>' +
              '</aside>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    modal.classList.add('open');
    syncProductUrl(p.id, p.shortTitle || p.name);
    renderLowerTabContent('features');
    $('#cp-pd-close', modal).onclick = closeProductModal;
    var copyBtn = $('#cp-pd-copy-link', modal);
    if (copyBtn) copyBtn.onclick = function () {
      var shareUrl = buildProductUrl(p.id);
      var done = function () {
        toast('Đã copy link sản phẩm! Gửi cho khách hàng là mở ngay sản phẩm này.');
        copyBtn.innerHTML = '<i class="fa fa-check"></i> Đã copy link!';
        setTimeout(function () { if (copyBtn) copyBtn.innerHTML = '<i class="fa fa-link"></i> Copy link sản phẩm'; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(done, function () {
          try {
            var ta = document.createElement('textarea');
            ta.value = shareUrl;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            done();
          } catch (e) { toast('Link sản phẩm: ' + shareUrl); }
        });
      } else {
        try {
          var ta2 = document.createElement('textarea');
          ta2.value = shareUrl;
          ta2.style.position = 'fixed';
          ta2.style.opacity = '0';
          document.body.appendChild(ta2);
          ta2.select();
          document.execCommand('copy');
          ta2.remove();
          done();
        } catch (e) { toast('Link sản phẩm: ' + shareUrl); }
      }
    };
    $$('[data-pd-thumb]', modal).forEach(function (th) {
      th.onclick = function () {
        $('#cp-pd-main-img', modal).src = safeUrl(th.getAttribute('data-pd-thumb'));
        $$('[data-pd-thumb]', modal).forEach(function (x) { x.classList.remove('active'); });
        th.classList.add('active');
      };
    });
    $$('[data-pd-switch]', modal).forEach(function (sw) {
      sw.onclick = function () { window.openCPProductDetail(sw.getAttribute('data-pd-switch')); };
    });
    $$('[data-pd-tab]', modal).forEach(function (tb) {
      tb.onclick = function () {
        $$('[data-pd-tab]', modal).forEach(function (b) { b.classList.remove('active'); });
        tb.classList.add('active');
        renderLowerTabContent(tb.getAttribute('data-pd-tab'));
      };
    });
    $$('[data-pd-news]', modal).forEach(function (nw) {
      nw.onclick = function (e) {
        e.preventDefault();
        var t = nw.getAttribute('data-pd-news') || 'features';
        $$('[data-pd-tab]', modal).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-pd-tab') === t); });
        renderLowerTabContent(t);
        var tp = $('#cp-pd-tab-panel', modal);
        if (tp) tp.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    $('#cp-pd-add-cart', modal).onclick = function () { Cart.add(p.id); };
    $('#cp-pd-cmp', modal).onclick = function () { Compare.toggle(p.id); };
  };

  /* ---------- Promo Carousels + Moving Shock Deals Strip ---------- */
  function initCarousel(boxId, intervalMs) {
    var box = document.getElementById(boxId);
    if (!box) return;
    var track = box.querySelector('.cp-carousel-track');
    var slides = box.querySelectorAll('.cp-carousel-slide');
    var prevBtn = box.querySelector('.cp-car-arrow.prev');
    var nextBtn = box.querySelector('.cp-car-arrow.next');
    var dotsHost = box.querySelector('.cp-car-dots');
    if (!track || !slides.length) return;

    var idx = 0;
    var timer = null;

    if (dotsHost) {
      dotsHost.innerHTML = Array.prototype.map.call(slides, function (_, i) {
        return '<button type="button" aria-label="Slide ' + (i + 1) + '"' + (i === 0 ? ' class="active"' : '') + '></button>';
      }).join('');
    }
    var dots = dotsHost ? dotsHost.querySelectorAll('button') : [];

    function go(n) {
      idx = (n + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('active', i === idx);
      }
    }
    function start() {
      stop();
      timer = setInterval(function () { go(idx + 1); }, intervalMs || 4800);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    if (prevBtn) prevBtn.onclick = function () { go(idx - 1); start(); };
    if (nextBtn) nextBtn.onclick = function () { go(idx + 1); start(); };
    for (var d = 0; d < dots.length; d++) {
      (function (i) { dots[i].onclick = function () { go(i); start(); }; })(d);
    }
    box.addEventListener('mouseenter', stop);
    box.addEventListener('mouseleave', start);
    go(0);
    start();
  }

  function initPromoCarouselsAndDeals() {
    initCarousel('cp-left-carousel', 4800);
    initCarousel('cp-right-carousel', 5600);

    var hEl = $('#cp-cd-h');
    var mEl = $('#cp-cd-m');
    var sEl = $('#cp-cd-s');
    if (hEl && mEl && sEl) {
      var remaining = (4 * 3600) + (38 * 60) + 25;
      var tick = function () {
        var h = Math.floor(remaining / 3600);
        var m = Math.floor((remaining % 3600) / 60);
        var s = remaining % 60;
        hEl.textContent = (h < 10 ? '0' : '') + h;
        mEl.textContent = (m < 10 ? '0' : '') + m;
        sEl.textContent = (s < 10 ? '0' : '') + s;
        remaining = remaining > 0 ? remaining - 1 : (4 * 3600) + (38 * 60) + 25;
      };
      tick();
      setInterval(tick, 1000);
    }

    var dealsTrack = $('#cp-deals-track');
    if (dealsTrack && PRODUCTS.length) {
      var topDeals = PRODUCTS.filter(function (p) {
        return p.price > 0 && p.discount > 0 && p.image;
      }).sort(function (a, b) {
        return (b.discount - a.discount) || (b.views - a.views);
      }).slice(0, 10);

      var renderCards = function (list) {
        return list.map(function (p, i) {
          var soldPct = 42 + ((i * 11) % 50);
          return '<article class="cp-deal-mini-card" data-deal-id="' + esc(p.id) + '" title="' + esc(p.name) + '">' +
            '<span class="cp-deal-pct-badge">-' + p.discount + '%</span>' +
            '<img src="' + esc(safeUrl(ROOT + p.image)) + '" alt="' + esc(p.shortTitle) + '" loading="lazy">' +
            '<div class="cp-deal-mini-title">' + esc(p.shortTitle || p.name) + '</div>' +
            '<div class="cp-deal-mini-price">' + money(p.price) + '</div>' +
            (p.oldPrice > p.price ? '<div class="cp-deal-mini-old">' + money(p.oldPrice) + '</div>' : '') +
            '<div class="cp-deal-progress"><div class="cp-deal-progress-bar" style="width:' + soldPct + '%"></div><span>Đã bán ' + soldPct + '% suất ưu đãi</span></div>' +
          '</article>';
        }).join('');
      };

      var htmlSet = renderCards(topDeals);
      dealsTrack.innerHTML = htmlSet + htmlSet;

      $$('[data-deal-id]', dealsTrack).forEach(function (card) {
        card.onclick = function () {
          window.openCPProductDetail(card.getAttribute('data-deal-id'));
        };
      });
    }
  }

  /* ---------- SEO Editorial Expand Toggle ---------- */
  function bindSEOToggle() {
    var btn = $('#cp-seo-toggle');
    var box = $('#cp-seo-content');
    if (btn && box) {
      btn.onclick = function () {
        var exp = box.classList.toggle('expanded');
        btn.textContent = exp ? 'Thu gọn nội dung' : 'Xem thêm bài viết tư vấn Laptop HP & Thiết bị Công nghệ';
      };
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Support & validate query params from subpages (?cat=...&series=...)
    var usp = new URLSearchParams(location.search);
    var catParam = (usp.get('cat') || '').slice(0, 48);
    var srParam = (usp.get('series') || '').slice(0, 40);
    var subParam = (usp.get('sub') || '').slice(0, 40);
    var ndParam = (usp.get('need') || '').slice(0, 48);
    var brParam = (usp.get('brand') || '').slice(0, 40);
    var cpuParam = (usp.get('cpu') || '').slice(0, 24);
    var priceParam = (usp.get('price') || '').slice(0, 12);
    if (cpuParam && /^[A-Za-z0-9 ]+$/.test(cpuParam)) state.filters.cpu = [cpuParam];
    if (priceParam && /^[a-z0-9\-]+$/i.test(priceParam)) state.filters.priceRange = [priceParam];
    if (catParam && CATS.some(function (c) { return c.id === catParam; })) state.category = catParam;
    if (srParam && /^[a-z0-9\- ]+$/i.test(srParam)) state.series = srParam;
    if (subParam && /^[a-z0-9\-]+$/i.test(subParam)) state.subType = subParam;
    if (ndParam) state.need = ndParam.replace(/[<>"]/g, '');
    if (brParam) state.filters.brand = [brParam.replace(/[<>"]/g, '')];

    renderHeader();
    window.addEventListener('cp-auth-changed', function () {
      if (window.CP_CRM) window.CP_CRM.applyStorefrontOverrides();
      PRODUCTS = window.CP_PRODUCTS || [];
      renderHeader();
      renderCatalog();
    });
    renderFooter();
    renderCompanyIntro();
    initPromoCarouselsAndDeals();
    renderCatalog();
    renderSolutionsShowcase();
    bindSEOToggle();

    // Auto-open specific product detail modal when shared via ?sp=<id> or ?product=<id>
    var spParam = (usp.get('sp') || usp.get('product') || '').trim().slice(0, 64);
    if (spParam && /^[A-Za-z0-9\-_]+$/.test(spParam) && window.openCPProductDetail) {
      var targetProd = PRODUCTS.filter(function (x) {
        return x.id === spParam || (x.sku && x.sku.toLowerCase() === spParam.toLowerCase());
      })[0];
      if (targetProd) window.openCPProductDetail(targetProd.id);
    }

    // CSP-compliant delegated bindings for hero/banner product details & category jumps
    $$('[data-open-detail]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (window.openCPProductDetail) window.openCPProductDetail(el.getAttribute('data-open-detail'));
      });
    });
    $$('[data-jump-sol]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var targetCat = el.getAttribute('data-jump-sol');
        if (targetCat && window.CP_SELECT_CATEGORY) {
          e.preventDefault();
          window.CP_SELECT_CATEGORY(targetCat);
          var catSec = $('#laptop-hp-catalog');
          if (catSec) catSec.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    // CSP-compliant Contact Form binding (replaces inline script on contact.html)
    var contactForm = $('#cp-page-contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inps = contactForm.querySelectorAll('input, textarea');
        if (window.CP_CRM) {
          window.CP_CRM.upsertCustomerFromLead({
            name: (inps[0] && inps[0].value.trim()) || 'Khách liên hệ',
            phone: (inps[1] && inps[1].value.trim()) || '',
            email: (inps[2] && inps[2].value.trim()) || '',
            tier: 'Tiềm năng',
            source: 'Form Liên hệ Website',
            notes: (inps[3] && inps[3].value.trim()) || ''
          });
        }
        toast('Cảm ơn Quý khách! Châu Phong Tech (0972 282 266) đã tiếp nhận thông tin vào CRM.');
        contactForm.reset();
      });
    }

    var sortSel = $('#cp-sort-select');
    if (sortSel) {
      sortSel.onchange = function () {
        state.sort = sortSel.value;
        state.page = 1;
        renderCatalog();
      };
    }
  });
})();
