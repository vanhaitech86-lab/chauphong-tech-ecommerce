/* ==========================================================================
   CHÂU PHONG TECH - 3D Engine (Three.js + Canvas3D Fallback)
   1. Hero 3D Particle Network & RF Nodes
   2. 3D Digital City Map / RF Signal Terrain (Hồ sơ năng lực)
   3. Interactive 360° 3D Laptop Viewer Modal
   ========================================================================== */
(function () {
  'use strict';

  function loadThree(cb) {
    if (window.THREE) { cb(window.THREE); return; }
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = function () { cb(window.THREE); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }

  /* ---------- 1. Hero 3D Network Canvas ---------- */
  function initHero3D() {
    var canvas = document.getElementById('cp-hero-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, mx = 0.5, my = 0.5;
    var nodes = [];
    for (var i = 0; i < 48; i++) {
      nodes.push({
        x: Math.random(),
        y: Math.random(),
        z: 0.3 + Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.0008,
        vy: (Math.random() - 0.5) * 0.0008
      });
    }
    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      w = canvas.width = Math.max(320, rect.width);
      h = canvas.height = Math.max(240, rect.height);
    }
    resize();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mx = (e.clientX - rect.left) / Math.max(1, rect.width);
      my = (e.clientY - rect.top) / Math.max(1, rect.height);
    });

    function tick() {
      ctx.clearRect(0, 0, w, h);
      var ox = (mx - 0.5) * 24;
      var oy = (my - 0.5) * 16;

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;
      }

      for (var a = 0; a < nodes.length; a++) {
        var na = nodes[a];
        var ax = na.x * w + ox * na.z;
        var ay = na.y * h + oy * na.z;
        for (var b = a + 1; b < nodes.length; b++) {
          var nb = nodes[b];
          var bx = nb.x * w + ox * nb.z;
          var by = nb.y * h + oy * nb.z;
          var dx = ax - bx, dy = ay - by;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.strokeStyle = 'rgba(56, 189, 248, ' + ((1 - dist / 130) * 0.35) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(186, 230, 253, ' + (0.45 + na.z * 0.45) + ')';
        ctx.beginPath();
        ctx.arc(ax, ay, 1.5 + na.z * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ---------- 2. 3D Digital City / RF Signal Map Canvas (Three.js + Resize) ---------- */
  var map3dState = { initialized: false, renderer: null, camera: null };
  window.initCP3DMap = function init3DMapCanvas() {
    var canvas = document.getElementById('cp-3dmap-canvas');
    if (!canvas) return;
    var wrap = canvas.parentElement;
    var w = wrap.clientWidth;
    var h = wrap.clientHeight || 320;
    if (w < 10) return; // Still hidden

    if (map3dState.initialized && map3dState.renderer && map3dState.camera) {
      map3dState.camera.aspect = w / h;
      map3dState.camera.updateProjectionMatrix();
      map3dState.renderer.setSize(w, h);
      return;
    }
    map3dState.initialized = true;

    loadThree(function (THREE) {
      if (!THREE) return;
      var w2 = wrap.clientWidth || 640;
      var h2 = wrap.clientHeight || 320;

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0x071329);
      scene.fog = new THREE.FogExp2(0x071329, 0.025);

      var camera = new THREE.PerspectiveCamera(45, w2 / h2, 0.1, 200);
      camera.position.set(13, 11, 15);
      camera.lookAt(0, 1.5, 0);

      var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
      renderer.setSize(w2, h2);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      map3dState.renderer = renderer;
      map3dState.camera = camera;

      scene.add(new THREE.AmbientLight(0xbae6fd, 0.9));
      var dir = new THREE.DirectionalLight(0xffffff, 1.1);
      dir.position.set(12, 22, 10);
      scene.add(dir);

      var cityGroup = new THREE.Group();
      scene.add(cityGroup);

      var grid = new THREE.GridHelper(22, 22, 0x38bdf8, 0x1e3a8a);
      cityGroup.add(grid);

      // Signal strength color palette matching RF heatmap (Red -> Yellow -> Green -> Cyan -> Blue)
      var colors = [0x0ea5e9, 0x22c55e, 0x38bdf8, 0xfacc15, 0xa855f7, 0x06b6d4, 0xf97316];
      for (var gx = -8; gx <= 8; gx += 1.6) {
        for (var gz = -8; gz <= 8; gz += 1.6) {
          if (Math.abs(gx) < 1.2 && Math.abs(gz) < 1.2) continue;
          var distCenter = Math.sqrt(gx * gx + gz * gz);
          var bh = Math.max(0.6, (5.2 - distCenter * 0.32) * (0.45 + Math.random() * 1.05));
          var col = colors[Math.floor(Math.random() * colors.length)];
          var geo = new THREE.BoxGeometry(1.05, bh, 1.05);
          var mat = new THREE.MeshPhongMaterial({
            color: col,
            transparent: true,
            opacity: 0.88,
            shininess: 90
          });
          var mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(gx, bh / 2, gz);
          cityGroup.add(mesh);

          var edges = new THREE.EdgesGeometry(geo);
          var line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.4 }));
          line.position.copy(mesh.position);
          cityGroup.add(line);
        }
      }

      // RF Transmission Tower + Pulsing Signal Rings
      var towerGeo = new THREE.ConeGeometry(0.4, 6.5, 6);
      var towerMat = new THREE.MeshPhongMaterial({ color: 0xef4444, emissive: 0x991b1b });
      var tower = new THREE.Mesh(towerGeo, towerMat);
      tower.position.set(0, 3.25, 0);
      cityGroup.add(tower);

      var rings = [];
      for (var r = 0; r < 3; r++) {
        var rGeo = new THREE.RingGeometry(0.9, 1.12, 36);
        var rMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
        var rMesh = new THREE.Mesh(rGeo, rMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.y = 6.0;
        rMesh.userData.phase = r * 0.33;
        cityGroup.add(rMesh);
        rings.push(rMesh);
      }

      var isDragging = false, prevX = 0, rotY = 0.4;
      canvas.addEventListener('pointerdown', function (e) { isDragging = true; prevX = e.clientX; });
      window.addEventListener('pointerup', function () { isDragging = false; });
      window.addEventListener('pointermove', function (e) {
        if (!isDragging) return;
        rotY += (e.clientX - prevX) * 0.008;
        prevX = e.clientX;
      });

      function animate() {
        requestAnimationFrame(animate);
        if (!isDragging) rotY += 0.005;
        cityGroup.rotation.y = rotY;
        var t = Date.now() * 0.001;
        rings.forEach(function (rm) {
          var s = 1 + ((t * 0.9 + rm.userData.phase) % 1) * 6.5;
          rm.scale.set(s, s, 1);
          rm.material.opacity = Math.max(0, 1 - (s - 1) / 6.5);
        });
        renderer.render(scene, camera);
      }
      animate();
    });
  };

  /* ---------- 3. Interactive 360° 3D Laptop Viewer Modal ---------- */
  window.openCP3DViewer = function (productId) {
    var list = window.CP_PRODUCTS || [];
    var p = list.filter(function (x) { return x.id === productId; })[0] || list[0];
    if (!p) return;

    var modal = document.getElementById('cp-3d-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'cp-3d-modal';
      modal.className = 'cp-modal-backdrop';
      modal.innerHTML =
        '<div class="cp-master-modal" style="max-width:880px">' +
          '<div class="cp-master-head">' +
            '<div><strong id="cp3d-title" style="color:#0f172a;font-size:15px"></strong><div id="cp3d-sub" style="font-size:12px;color:#64748b"></div></div>' +
            '<button id="cp3d-close" style="border:none;background:#e2e8f0;width:32px;height:32px;border-radius:50%;font-size:16px;cursor:pointer">&times;</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:16px;padding:18px;align-items:center">' +
            '<div style="position:relative;background:radial-gradient(circle,#1e3a8a 0%,#0f172a 100%);border-radius:12px;height:350px;overflow:hidden">' +
              '<canvas id="cp-3d-product-canvas" style="width:100%;height:100%;display:block;cursor:grab"></canvas>' +
              '<div style="position:absolute;bottom:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;color:#e0f2fe;font-size:11.5px">' +
                '<span><i class="fa fa-arrows"></i> Kéo để xoay 360°</span>' +
                '<div style="display:flex;gap:6px">' +
                  '<button class="cp-3d-color" data-col="0xcbd5e1" style="background:#cbd5e1;width:20px;height:20px;border-radius:50%;border:2px solid #fff;cursor:pointer" title="Màu Bạc"></button>' +
                  '<button class="cp-3d-color" data-col="0x334155" style="background:#334155;width:20px;height:20px;border-radius:50%;border:2px solid #fff;cursor:pointer" title="Màu Xám Gunmetal"></button>' +
                  '<button class="cp-3d-color" data-col="0x0f172a" style="background:#0f172a;width:20px;height:20px;border-radius:50%;border:2px solid #fff;cursor:pointer" title="Màu Đen Shadow"></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div id="cp3d-info" style="font-size:13px"></div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.querySelector('#cp3d-close').onclick = function () { modal.classList.remove('open'); };
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }

    modal.querySelector('#cp3d-title').textContent = p.shortTitle + ' — Trình Xem 3D Tương Tác';
    modal.querySelector('#cp3d-sub').textContent = 'Mã SP: ' + p.sku + ' · Chính hãng Châu Phong Tech';
    var priceHtml = p.price ? Number(p.price).toLocaleString('vi-VN') + ' đ' : 'Liên hệ 0972 282 266';
    modal.querySelector('#cp3d-info').innerHTML =
      '<div style="font-size:21px;font-weight:800;color:#d42333;margin-bottom:8px">' + priceHtml + '</div>' +
      '<p style="margin:0 0 10px;color:#334155">' + p.description + '</p>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;display:grid;gap:4px">' +
        '<div><strong>CPU:</strong> ' + p.attrs.cpuFull + '</div>' +
        '<div><strong>RAM:</strong> ' + p.attrs.ramFull + '</div>' +
        '<div><strong>Ổ cứng:</strong> ' + p.attrs.ssdFull + '</div>' +
        '<div><strong>GPU:</strong> ' + p.attrs.gpuFull + '</div>' +
        '<div><strong>Màn hình:</strong> ' + p.attrs.screen + ' ' + p.attrs.resolution + ' (' + p.attrs.refreshRate + ')</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button onclick="window.CP_CART_ADD(\'' + p.id + '\')" class="btn-glow-red"><i class="fa fa-cart-plus"></i> Thêm vào giỏ hàng</button>' +
        '<a href="tel:0972282266" class="cp-pill-btn"><i class="fa fa-phone"></i> Gọi 0972 282 266</a>' +
      '</div>';

    modal.classList.add('open');

    // Render Three.js Laptop Model
    loadThree(function (THREE) {
      var canvas = document.getElementById('cp-3d-product-canvas');
      if (!THREE || !canvas) return;
      var w = canvas.parentElement.clientWidth || 460;
      var h = 350;
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      camera.position.set(0, 2.2, 5.2);
      camera.lookAt(0, 0.4, 0);

      var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      scene.add(new THREE.AmbientLight(0xffffff, 0.75));
      var pLight = new THREE.PointLight(0x38bdf8, 1.2, 20);
      pLight.position.set(3, 5, 4);
      scene.add(pLight);
      var dLight = new THREE.DirectionalLight(0xffffff, 0.85);
      dLight.position.set(-4, 6, 4);
      scene.add(dLight);

      var laptop = new THREE.Group();
      var bodyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.25 });

      // Base chassis
      var base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.15), bodyMat);
      laptop.add(base);

      // Keyboard inset
      var kb = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.02, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      kb.position.set(0, 0.065, -0.3);
      laptop.add(kb);

      // Trackpad
      var tp = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.015, 0.58),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4, roughness: 0.3 })
      );
      tp.position.set(0, 0.064, 0.58);
      laptop.add(tp);

      // Hinged Screen Group
      var lidGroup = new THREE.Group();
      lidGroup.position.set(0, 0.06, -1.04);
      lidGroup.rotation.x = -0.34;
      var lid = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.02, 0.07), bodyMat);
      lid.position.set(0, 1.01, 0);
      lidGroup.add(lid);

      // Glowing Display Screen
      var scrMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
      var loader = new THREE.TextureLoader();
      loader.load(p.image, function (tex) {
        scrMat.map = tex;
        scrMat.color.setHex(0xffffff);
        scrMat.needsUpdate = true;
      });
      var screen = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.78), scrMat);
      screen.position.set(0, 1.02, 0.04);
      lidGroup.add(screen);

      laptop.add(lidGroup);
      laptop.position.y = -0.35;
      scene.add(laptop);

      // Color switchers
      modal.querySelectorAll('.cp-3d-color').forEach(function (btn) {
        btn.onclick = function () {
          bodyMat.color.setHex(parseInt(btn.getAttribute('data-col'), 16));
        };
      });

      var drag = false, px = 0, py = 0;
      canvas.onpointerdown = function (e) { drag = true; px = e.clientX; py = e.clientY; };
      window.onpointerup = function () { drag = false; };
      canvas.onpointermove = function (e) {
        if (!drag) return;
        laptop.rotation.y += (e.clientX - px) * 0.01;
        laptop.rotation.x = Math.max(-0.5, Math.min(0.6, laptop.rotation.x + (e.clientY - py) * 0.008));
        px = e.clientX; py = e.clientY;
      };

      function loop() {
        if (!modal.classList.contains('open')) return;
        requestAnimationFrame(loop);
        if (!drag) laptop.rotation.y += 0.006;
        renderer.render(scene, camera);
      }
      loop();
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    initHero3D();
    if (window.initCP3DMap) window.initCP3DMap();
  });
})();
