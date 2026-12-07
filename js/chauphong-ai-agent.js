/* ==========================================================================
   CHÂU PHONG TECH - AI Agent Chăm Sóc Khách Hàng Tự Động 24/7
   Hiểu tiếng Việt có/không dấu, tra cứu 276+ sản phẩm thực tế,
   tư vấn theo ngân sách/hãng/nhu cầu, xem 3D, thêm giỏ hàng & nhận báo giá
   ========================================================================== */
(function () {
  'use strict';

  var C = window.CP_COMPANY || {};
  var PRODUCTS = window.CP_PRODUCTS || [];
  var ROOT = document.body.getAttribute('data-root') || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    if (!s || /^(?:javascript|data|vbscript):/i.test(s)) return '#';
    if (/^(?:https:\/\/|tel:|mailto:|#|index\.html|\.\.\/|pages\/|img\/)/i.test(s)) return s;
    return '#';
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }
  function money(n) {
    return n && Number(n) > 0 ? Number(n).toLocaleString('vi-VN') + ' ₫' : 'Liên hệ 0972 282 266';
  }

  /* ---------- Intelligent Catalog & Intent Matcher ---------- */
  function parseBudget(nq) {
    var mUnder = nq.match(/(?:duoi|<|toi da|tam)\s*(\d+(?:[.,]\d+)?)\s*(?:tr|trieu|m)/);
    if (mUnder) return { max: parseFloat(mUnder[1].replace(',', '.')) * 1000000 };
    var mOver = nq.match(/(?:tren|>|tu)\s*(\d+(?:[.,]\d+)?)\s*(?:tr|trieu|m)/);
    if (mOver) return { min: parseFloat(mOver[1].replace(',', '.')) * 1000000 };
    var mRange = nq.match(/(\d+)\s*[-–den]+\s*(\d+)\s*(?:tr|trieu|m)/);
    if (mRange) return { min: Number(mRange[1]) * 1000000, max: Number(mRange[2]) * 1000000 };
    return null;
  }

  function findMatchingProducts(query) {
    var nq = norm(query);
    var budget = parseBudget(nq);

    var brands = ['canon', 'hp', 'brother', 'epson', 'pantum', 'ricoh', 'kyocera', 'oki', 'olivetti', 'fujifilm', 'sharp', 'konica minolta', 'apple', 'samsung', 'asus', 'synology', 'ezviz', 'logitech', 'hpe'];
    var matchedBrand = brands.filter(function (b) { return nq.indexOf(b) > -1; });

    var wantPrinter = /may in|laser|phun mau|in kim|in da nang|in 2 mat|in hai mat/.test(nq);
    var wantScan = /scan|may quet|scansnap|fi-|sp-/.test(nq);
    var wantPhoto = /photocopy|photo|may photo/.test(nq);
    var wantLaptop = /laptop|may tinh xach tay|victus|elitebook|probook|omnibook|zbook|omen|macbook/.test(nq);
    var wantGaming = /gaming|game|rtx|do hoa|render/.test(nq);
    var wantOfficeVP = /van phong|hoc tap|sinh vien|ke toan|gia dinh/.test(nq);
    var wantAI = /\bai\b|copilot|ultra|neural/.test(nq);
    var wantShred = /huy tai lieu|may huy/.test(nq);
    var wantCamNet = /camera|wifi|router|nas|mang|server/.test(nq);

    var scored = PRODUCTS.map(function (p) {
      var hay = norm(p.name + ' ' + p.brand + ' ' + p.series + ' ' + (p.subType || '') + ' ' + (p.printerNeed || '') + ' ' + p.description);
      var score = 0;

      if (matchedBrand.length) {
        if (matchedBrand.indexOf(norm(p.brand)) > -1) score += 12;
        else score -= 8;
      }
      if (wantPrinter && p.subType === 'may-in') score += 10;
      if (wantScan && p.subType === 'may-scan') score += 10;
      if (wantPhoto && p.subType === 'may-photocopy') score += 10;
      if (wantShred && p.subType === 'may-huy') score += 10;
      if (wantLaptop && (p.category === 'laptop-hp' || p.category === 'san-pham-apple')) score += 10;
      if (wantGaming && (hay.indexOf('gaming') > -1 || hay.indexOf('rtx') > -1 || hay.indexOf('victus') > -1 || hay.indexOf('omen') > -1)) score += 7;
      if (wantOfficeVP && (hay.indexOf('van phong') > -1 || hay.indexOf('probook') > -1 || hay.indexOf('elitebook') > -1 || hay.indexOf('240') > -1 || hay.indexOf('250') > -1)) score += 5;
      if (wantAI && (hay.indexOf('ai') > -1 || hay.indexOf('ultra') > -1 || hay.indexOf('omnibook') > -1)) score += 6;
      if (wantCamNet && ['camera-smarthome', 'thiet-bi-mang', 'luu-tru-kts', 'pc-dong-bo-server'].indexOf(p.category) > -1) score += 8;

      if (/laser mau/.test(nq) && hay.indexOf('laser mau') > -1) score += 8;
      if (/laser den trang/.test(nq) && hay.indexOf('laser den trang') > -1) score += 8;
      if (/phun mau/.test(nq) && hay.indexOf('phun mau') > -1) score += 8;
      if (/da nang/.test(nq) && hay.indexOf('da nang') > -1) score += 6;
      if (/2 mat|hai mat|duplex|dao mat/.test(nq) && (hay.indexOf('dao mat') > -1 || hay.indexOf('duplex') > -1 || hay.indexOf('2 mat') > -1)) score += 6;
      if (/\ba3\b/.test(nq) && hay.indexOf('a3') > -1) score += 6;

      var words = nq.split(/\s+/).filter(function (w) { return w.length >= 2; });
      words.forEach(function (w) { if (hay.indexOf(w) > -1) score += 2; });

      if (budget) {
        if (p.price > 0) {
          if (budget.max && p.price <= budget.max) score += 8;
          else if (budget.max && p.price > budget.max) score -= 12;
          if (budget.min && p.price >= budget.min) score += 6;
          else if (budget.min && p.price < budget.min) score -= 10;
        }
      }
      if (p.price > 0) score += 2;
      return { p: p, score: score };
    }).filter(function (x) { return x.score >= 8; });

    scored.sort(function (a, b) {
      return b.score - a.score || (b.p.price > 0 ? 1 : 0) - (a.p.price > 0 ? 1 : 0);
    });
    return scored.slice(0, 4).map(function (x) { return x.p; });
  }

  function generateAIReply(userText) {
    var nq = norm(userText);

    // 1. Contact / Address / MST / Bank
    if (/dia chi|o dau|showroom|hao nam|ha noi|lien he|hotline|zalo|so dien thoai|sdt|mst|ma so thue|ngan hang|tai khoan|chuyen khoan|mb bank/.test(nq)) {
      return {
        text: 'Dạ đây là thông tin liên hệ chính thức của **CÔNG TY TNHH CÔNG NGHỆ VÀ THƯƠNG MẠI CHÂU PHONG**:\n' +
          '• **Mã số thuế:** `0110692219`\n' +
          '• **Địa chỉ:** Số 83 Hào Nam, Phường Ô Chợ Dừa, Thành phố Hà Nội\n' +
          '• **Hotline / Zalo (24/7):** **0972 282 266**\n' +
          '• **Điện thoại VP:** `0366 046 226` · Email: `chauphongtech.co@gmail.com`\n' +
          '• **Tài khoản MB Bank (CN Hoàng Quốc Việt):** `858585666` (VND)',
        showLead: true
      };
    }

    // 2. Warranty / VAT / CO-CQ / Shipping
    if (/bao hanh|doi tra|hoa don|vat|co\/cq|co cq|chinh hang|van chuyen|giao hang/.test(nq)) {
      return {
        text: 'Chính sách bán hàng & bảo hành tại **Châu Phong Tech**:\n' +
          '• **100% chính hãng**, đầy đủ giấy chứng nhận **CO/CQ** và **hóa đơn VAT** (MST: 0110692219).\n' +
          '• **Bảo hành 12 – 36 tháng** theo tiêu chuẩn hãng (HP, Canon, Ricoh, Brother, Apple...).\n' +
          '• **Miễn phí giao hàng & cài đặt** tại nội thành Hà Nội, hỗ trợ kỹ thuật qua Zalo **0972 282 266**.',
        showLead: false
      };
    }

    // 3. Company Intro / Telecom / IBS / Projects
    if (/gioi thieu|cong ty|du an|ibs|das|vien thong|viettel|mobifone|meiko|heritage/.test(nq)) {
      return {
        text: '**Công ty TNHH Công nghệ và Thương mại Châu Phong** hoạt động trong 2 mảng mũi nhọn:\n' +
          '1. **Phân phối CNTT & Thiết bị văn phòng:** 16 danh mục (Laptop HP, Apple, PC AI, 92 Máy In, 92 Máy Photocopy, 54 Máy Scan Ricoh/Canon...).\n' +
          '2. **Hạ tầng Viễn thông & IBS/DAS:** Triển khai cho Viettel, MobiFone, VNPT, FPT, Heritage West Lake (110.000 m²), Meiko Thạch Thất (200.000 m²), G-Group (30.000 m²)...',
        link: { label: 'Xem trang Giới thiệu chi tiết', href: ROOT + 'pages/gioi-thieu.html' }
      };
    }

    // 4. Quote / Consultation Request
    if (/bao gia|tu van|dat hang|mua so luong|khuyen mai/.test(nq) && !/laptop|may in|scan|photo/.test(nq)) {
      return {
        text: 'Dạ để nhận báo giá ưu đãi nhất (có VAT & CO/CQ) từ **Châu Phong Tech**, anh/chị có thể điền nhanh thông tin dưới đây hoặc gọi/nhắn Zalo **0972 282 266** để chuyên viên phản hồi trong 5 phút ạ!',
        showLead: true
      };
    }

    // 5. Product Search in 276+ catalog
        var hits = findMatchingProducts(userText);
    if (hits.length) {
      return {
        text: 'Dạ em đã tìm thấy **' + hits.length + ' sản phẩm** phù hợp nhất với nhu cầu của anh/chị tại Châu Phong Tech (bấm **Xem chi tiết** hoặc **+ Giỏ** trực tiếp bên dưới):',
        products: hits,
        showLead: /bao gia|du an|so luong/.test(nq)
      };
    }

    // 6. Greeting or General Fallback
    if (/^(xin )?chao|hello|hi|alo|shop|ad|em oi/.test(nq)) {
      return {
        text: 'Xin chào anh/chị! Em là **Trợ lý AI Châu Phong Tech**.\nEm có thể giúp anh/chị tìm nhanh **Laptop HP, Apple, PC AI, 92 mẫu Máy In (Canon, HP, Brother, Epson, Pantum, Ricoh, Kyocera, OKI, Olivetti), 92 Máy Photocopy, 54 Máy Scan Ricoh/Canon**, hoặc báo giá dự án ngay lập tức ạ!'
      };
    }

    return {
      text: 'Dạ em đã ghi nhận câu hỏi: *"' + esc(userText) + '"*.\nAnh/chị có thể thử hỏi cụ thể hơn (VD: *"Laptop HP dưới 20 triệu"*, *"Máy in Brother 2 mặt WiFi"*, *"Máy scan Ricoh A3"*) hoặc để lại SĐT để chuyên viên **0972 282 266** tư vấn trực tiếp ạ!',
      showLead: true
    };
  }

  /* ---------- Render & Bind Floating AI Widget ---------- */
  function initAIAgent() {
    if (document.getElementById('cp-ai-root')) return;

    var wrap = document.createElement('div');
    wrap.id = 'cp-ai-root';
    wrap.innerHTML =
      '<button type="button" id="cp-ai-fab" class="cp-ai-fab" aria-label="Mở Trợ lý AI CSKH Châu Phong Tech">' +
        '<span class="cp-ai-fab-ring"></span>' +
        '<i class="fa fa-magic"></i>' +
        '<span class="cp-ai-fab-tag">AI CSKH 24/7</span>' +
      '</button>' +
      '<div id="cp-ai-window" class="cp-ai-window" role="dialog" aria-label="Trợ lý AI Chăm sóc Khách hàng Châu Phong Tech">' +
        '<div class="cp-ai-head">' +
          '<div class="cp-ai-head-left">' +
            '<div class="cp-ai-avatar"><i class="fa fa-robot"></i><i class="fa fa-microchip"></i></div>' +
            '<div>' +
              '<div class="cp-ai-name">Trợ Lý AI Châu Phong Tech <span class="cp-ai-online">● Online</span></div>' +
              '<div class="cp-ai-sub">Tư vấn 276+ sản phẩm &amp; Báo giá 24/7</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px">' +
            '<button type="button" id="cp-ai-clear" title="Làm mới hội thoại"><i class="fa fa-refresh"></i></button>' +
            '<button type="button" id="cp-ai-close" title="Đóng">&times;</button>' +
          '</div>' +
        '</div>' +
        '<div class="cp-ai-messages" id="cp-ai-messages"></div>' +
        '<div class="cp-ai-quick-chips" id="cp-ai-chips">' +
          '<button type="button" data-q="Tư vấn Laptop HP dưới 25 triệu">💻 Laptop HP</button>' +
          '<button type="button" data-q="Tìm Máy in Brother 2 mặt WiFi">🖨️ Máy in 2 mặt</button>' +
          '<button type="button" data-q="Máy Scan Ricoh khổ A3">📄 Scan Ricoh</button>' +
          '<button type="button" data-q="Chính sách bảo hành và xuất VAT">🛡️ Bảo hành &amp; VAT</button>' +
          '<button type="button" data-q="Địa chỉ và số Zalo liên hệ">📞 Liên hệ 0972 282 266</button>' +
        '</div>' +
        '<form class="cp-ai-input-bar" id="cp-ai-form">' +
          '<input id="cp-ai-input" type="text" placeholder="Hỏi AI: Laptop HP, Máy in Canon/Brother, Scan Ricoh..." autocomplete="off">' +
          '<button type="submit" aria-label="Gửi"><i class="fa fa-paper-plane"></i></button>' +
        '</form>' +
      '</div>';

    document.body.appendChild(wrap);

    var fab = document.getElementById('cp-ai-fab');
    var win = document.getElementById('cp-ai-window');
    var msgs = document.getElementById('cp-ai-messages');
    var inp = document.getElementById('cp-ai-input');
    var form = document.getElementById('cp-ai-form');

    function formatMd(str) {
      return esc(str)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
    }

    function appendMessage(role, payload) {
      var div = document.createElement('div');
      div.className = 'cp-ai-msg ' + role;
      if (typeof payload === 'string') {
        div.innerHTML = '<div class="cp-ai-bubble">' + formatMd(payload) + '</div>';
      } else {
        var html = '<div class="cp-ai-bubble">' + formatMd(payload.text);
        if (payload.products && payload.products.length) {
          html += '<div class="cp-ai-cards">' + payload.products.map(function (p) {
            return '<div class="cp-ai-card">' +
              '<img src="' + esc(safeUrl(ROOT + p.image)) + '" alt="' + esc(p.shortTitle) + '">' +
              '<div class="cp-ai-card-info">' +
                '<div class="cp-ai-card-title">' + esc(p.shortTitle) + '</div>' +
                '<div class="cp-ai-card-price">' + money(p.price) + '</div>' +
                '<div class="cp-ai-card-btns">' +
                  '<button type="button" data-ai-detail="' + esc(p.id) + '"><i class="fa fa-search-plus"></i> Xem chi tiết</button>' +
                  '<button type="button" class="add" data-aicart="' + esc(p.id) + '"><i class="fa fa-cart-plus"></i> + Giỏ</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('') + '</div>';
        }
        if (payload.link) {
          html += '<div style="margin-top:8px"><a class="cp-ai-link-btn" href="' + esc(safeUrl(payload.link.href)) + '">' + esc(payload.link.label) + ' &rarr;</a></div>';
        }
        if (payload.showLead) {
          html += '<form class="cp-ai-lead-form">' +
            '<div style="font-weight:700;color:#1e3a8a;font-size:12px">Nhận báo giá &amp; Tư vấn qua Zalo (0972 282 266)</div>' +
            '<input required placeholder="Họ tên của bạn *" class="cp-ai-lead-name">' +
            '<input required placeholder="Số điện thoại / Zalo *" class="cp-ai-lead-phone">' +
            '<button type="submit">Gửi yêu cầu ngay</button>' +
          '</form>';
        }
        html += '</div>';
        div.innerHTML = html;
      }
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;

      div.querySelectorAll('[data-ai-detail]').forEach(function (b) {
        b.onclick = function () { if (window.openCPProductDetail) window.openCPProductDetail(b.getAttribute('data-ai-detail')); };
      });
      div.querySelectorAll('[data-aicart]').forEach(function (b) {
        b.onclick = function () { if (window.CP_CART_ADD) window.CP_CART_ADD(b.getAttribute('data-aicart')); };
      });
      var lf = div.querySelector('.cp-ai-lead-form');
      if (lf) {
        lf.onsubmit = function (e) {
          e.preventDefault();
          var nm = lf.querySelector('.cp-ai-lead-name').value;
          var ph = lf.querySelector('.cp-ai-lead-phone').value;
          try {
            var list = JSON.parse(localStorage.getItem('cp_leads') || '[]');
            list.push({ name: nm, phone: ph, time: new Date().toISOString() });
            localStorage.setItem('cp_leads', JSON.stringify(list));
            if (window.CP_CRM) {
              window.CP_CRM.upsertCustomerFromLead({ name: nm, phone: ph, tier: 'Tiềm năng', source: 'AI Agent 24/7', notes: 'Đăng ký tư vấn qua Trợ lý AI CSKH.' });
            }
          } catch (err) {}
          lf.innerHTML = '<div style="color:#15803d;font-weight:700;font-size:12px">✔ Đã gửi thông tin (' + esc(ph) + ')! Chuyên viên Châu Phong Tech (0972 282 266) sẽ liên hệ ngay.</div>';
        };
      }
    }

    function sendQuery(text) {
      if (!text.trim()) return;
      appendMessage('user', text);
      var typing = document.createElement('div');
      typing.className = 'cp-ai-msg bot typing';
      typing.innerHTML = '<div class="cp-ai-bubble">Đang tra cứu kho sản phẩm Châu Phong Tech...</div>';
      msgs.appendChild(typing);
      msgs.scrollTop = msgs.scrollHeight;

      setTimeout(function () {
        typing.remove();
        var reply = generateAIReply(text);
        appendMessage('bot', reply);
      }, 280);
    }

    function greet() {
      msgs.innerHTML = '';
      appendMessage('bot', {
        text: 'Xin chào! Em là **Trợ lý AI CSKH Châu Phong Tech** (24/7).\nEm hỗ trợ tư vấn chọn **Laptop HP, Apple, PC AI, Máy In 9 hãng, Máy Photocopy, Máy Scan Ricoh/Canon**, kiểm tra giá & bảo hành CO/CQ. Anh/chị đang tìm sản phẩm nào ạ?'
      });
    }
    greet();

    fab.onclick = function () {
      win.classList.toggle('open');
      if (win.classList.contains('open')) inp.focus();
    };
    document.getElementById('cp-ai-close').onclick = function () { win.classList.remove('open'); };
    document.getElementById('cp-ai-clear').onclick = greet;

    document.querySelectorAll('#cp-ai-chips button').forEach(function (b) {
      b.onclick = function () { sendQuery(b.getAttribute('data-q')); };
    });

    form.onsubmit = function (e) {
      e.preventDefault();
      var v = inp.value.trim();
      if (!v) return;
      inp.value = '';
      sendQuery(v);
    };
  }

  document.addEventListener('DOMContentLoaded', initAIAgent);
})();
