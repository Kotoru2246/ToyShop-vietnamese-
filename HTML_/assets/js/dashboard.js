/* ====================================================
   KidToy Land - Admin Dashboard JavaScript
   Chức năng: Hiển thị dashboard quản lý khi admin
              đăng nhập tại index.html
   Phụ thuộc: products-data.js (global products[])
              auth.js (authStateChanged event)
   ==================================================== */

(function () {
  "use strict";

  /* ======================================================
     I. CONSTANTS
  ====================================================== */
  var PRODUCTS_KEY   = "kidtoy_products";
  var ORDERS_KEY     = "kidtoy_orders";
  var COUPONS_KEY    = "kidtoy_coupons";
  var USERS_KEY      = "kidtoy_users";
  var SESSION_KEY    = "kidtoy_current_user";
  var ADMIN_USERNAME = "admin123";

  /** ID của sản phẩm đang được edit (null = chế độ thêm mới) */
  var _editingId = null;

  /* ======================================================
     II. STORAGE HELPERS
  ====================================================== */

  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }

  function isAdmin(user) {
    return !!(user && user.username === ADMIN_USERNAME);
  }

  function getProductList() {
    try {
      var stored = localStorage.getItem(PRODUCTS_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    // Fallback to global products array from products-data.js
    if (typeof products !== "undefined") {
      return products.map(function (p) { return Object.assign({}, p); });
    }
    return [];
  }

  function saveProductList(list) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
  }

  function getOrders() {
    try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); }
    catch (e) { return []; }
  }

  function getCoupons() {
    try { return JSON.parse(localStorage.getItem(COUPONS_KEY) || "[]"); }
    catch (e) { return []; }
  }

  function saveCoupons(list) {
    localStorage.setItem(COUPONS_KEY, JSON.stringify(list));
  }

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch (e) { return []; }
  }

  /* ======================================================
     III. UTIL HELPERS
  ====================================================== */

  function getStockStatus(stock) {
    if (stock === 0) return "het_hang";
    if (stock < 10)  return "sap_het";
    return "con_hang";
  }

  function getStatusLabel(s) {
    if (s === "het_hang") return "Hết hàng";
    if (s === "sap_het")  return "Sắp hết";
    return "Còn hàng";
  }

  function getCatLabel(cat) {
    var map = {
      giao_duc:   "📚 Giáo dục",
      van_dong:   "⚽ Vận động",
      lap_rap:    "🧩 Lắp ráp",
      dieu_khien: "🚗 Điều khiển",
      thu_bong:   "🐻 Thú bông"
    };
    return map[cat] || cat || "—";
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("vi-VN") + "₫";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function el(id) { return document.getElementById(id); }

  function fmtDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function fmtDateTime(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) +
           " " + d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /* ======================================================
     IV. BUILD DASHBOARD SHELL HTML
  ====================================================== */

  function buildDashboardHTML(user) {
    return (
      '<div class="db-header">' +
        '<div class="db-header-left">' +
          '<span class="db-logo">🧸 KidToy Land</span>' +
          '<span class="db-admin-tag">👑 Admin Dashboard</span>' +
        '</div>' +
        '<div class="db-header-right">' +
          '<span class="db-admin-name">Xin chào, <strong>' + esc(user.username) + '</strong></span>' +
          '<button id="dbExitDashboard" class="db-btn-exit">🌐 Về trang chủ</button>' +
          '<button id="dbLogout" class="db-btn-logout">Đăng xuất</button>' +
        '</div>' +
      '</div>' +

      '<div class="db-body">' +
        '<aside class="db-sidebar">' +
          '<nav class="db-sidenav">' +
            '<button class="db-nav-item active" data-tab="overview">📊 Tổng quan</button>' +
            '<button class="db-nav-item" data-tab="products">📦 Sản phẩm</button>' +
            '<button class="db-nav-item" data-tab="orders">🧾 Đơn hàng</button>' +
            '<button class="db-nav-item" data-tab="coupons">🎟️ Mã giảm giá</button>' +
          '</nav>' +
          '<div class="db-sidebar-footer">' +
            '<a href="products.html" class="db-sidebar-link">↗ Trang sản phẩm</a>' +
            '<a href="checkout.html" class="db-sidebar-link">↗ Trang thanh toán</a>' +
          '</div>' +
        '</aside>' +

        '<main class="db-main" id="dbMain">' +
          '<div id="dbTabOverview"  class="db-tab"></div>' +
          '<div id="dbTabProducts"  class="db-tab hidden"></div>' +
          '<div id="dbTabOrders"    class="db-tab hidden"></div>' +
          '<div id="dbTabCoupons"   class="db-tab hidden"></div>' +
        '</main>' +
      '</div>' +

      /* ---- Product Add / Edit modal ---- */
      '<div id="dbProductOverlay" class="db-modal-overlay hidden">' +
        '<div class="db-modal">' +
          '<div class="db-modal-header">' +
            '<h3 id="dbProductModalTitle">➕ Thêm sản phẩm mới</h3>' +
            '<button id="dbProductModalClose" class="db-modal-close" aria-label="Đóng">✕</button>' +
          '</div>' +
          '<div class="db-modal-body">' +
            '<form id="dbProductForm" novalidate>' +
              '<div class="db-form-row">' +
                '<div class="db-form-field">' +
                  '<label>Tên sản phẩm</label>' +
                  '<input id="dbProdName" type="text" class="db-input" placeholder="Nhập tên sản phẩm...">' +
                  '<span id="dbProdNameErr" class="db-err"></span>' +
                '</div>' +
                '<div class="db-form-field">' +
                  '<label>Giá (VNĐ)</label>' +
                  '<input id="dbProdPrice" type="number" class="db-input" placeholder="350000" min="1">' +
                  '<span id="dbProdPriceErr" class="db-err"></span>' +
                '</div>' +
              '</div>' +
              '<div class="db-form-row">' +
                '<div class="db-form-field">' +
                  '<label>Danh mục</label>' +
                  '<select id="dbProdCat" class="db-input">' +
                    '<option value="">-- Chọn danh mục --</option>' +
                    '<option value="giao_duc">📚 Giáo dục</option>' +
                    '<option value="van_dong">⚽ Vận động</option>' +
                    '<option value="lap_rap">🧩 Lắp ráp</option>' +
                    '<option value="dieu_khien">🚗 Điều khiển</option>' +
                    '<option value="thu_bong">🐻 Thú bông</option>' +
                  '</select>' +
                  '<span id="dbProdCatErr" class="db-err"></span>' +
                '</div>' +
                '<div class="db-form-field">' +
                  '<label>Giảm giá (%)</label>' +
                  '<input id="dbProdDiscount" type="number" class="db-input" placeholder="0" min="0" max="100" value="0">' +
                '</div>' +
              '</div>' +
              '<div class="db-form-row">' +
                '<div class="db-form-field">' +
                  '<label>Số lượng tồn kho</label>' +
                  '<input id="dbProdStock" type="number" class="db-input" placeholder="10" min="0" value="10">' +
                '</div>' +
                '<div class="db-form-field">' +
                  '<label>Trạng thái kho</label>' +
                  '<div id="dbProdStockDisplay" class="db-stock-display db-stock-ok">✅ Còn hàng</div>' +
                '</div>' +
              '</div>' +
              '<div class="db-form-field">' +
                '<label>URL Ảnh</label>' +
                '<input id="dbProdImg" type="url" class="db-input" placeholder="https://...">' +
                '<span id="dbProdImgErr" class="db-err"></span>' +
              '</div>' +
              '<div class="db-form-field">' +
                '<label>Mô tả</label>' +
                '<textarea id="dbProdDesc" class="db-input db-textarea" rows="3" placeholder="Mô tả ngắn về sản phẩm..."></textarea>' +
              '</div>' +
              '<div id="dbProductFormAlert" class="db-form-alert"></div>' +
              '<button type="submit" class="db-btn-primary" style="width:100%">💾 Lưu sản phẩm</button>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ======================================================
     V. RENDER DASHBOARD (entry point)
  ====================================================== */

  function renderDashboard(user) {
    var siteContent = el("siteContent");
    var app         = el("dashboardApp");
    if (!app) return;

    if (siteContent) siteContent.style.display = "none";
    app.style.display = "flex";  // The CSS sets flex-direction:column
    app.innerHTML = buildDashboardHTML(user);

    /* ---- Sidebar navigation ---- */
    app.querySelectorAll(".db-nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.dataset.tab);
      });
    });

    /* ---- Logout button ---- */
    var logoutBtn = el("dbLogout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        localStorage.removeItem(SESSION_KEY);
        location.reload();
      });
    }

    /* ---- Exit dashboard → show normal site ---- */
    var exitBtn = el("dbExitDashboard");
    if (exitBtn) {
      exitBtn.addEventListener("click", function () {
        app.style.display = "none";
        if (siteContent) siteContent.style.display = "";
      });
    }

    /* ---- Product modal close ---- */
    var modalClose = el("dbProductModalClose");
    if (modalClose) modalClose.addEventListener("click", closeProductModal);

    var productOverlay = el("dbProductOverlay");
    if (productOverlay) {
      productOverlay.addEventListener("click", function (e) {
        if (e.target === productOverlay) closeProductModal();
      });
    }

    /* ---- Product form submit ---- */
    var productForm = el("dbProductForm");
    if (productForm) productForm.addEventListener("submit", handleSaveProduct);

    /* ---- Stock input → live status display ---- */
    var stockInput = el("dbProdStock");
    if (stockInput) stockInput.addEventListener("input", updateStockDisplay);

    /* ---- Render default tab ---- */
    switchTab("overview");
  }

  /* ======================================================
     VI. TAB SWITCHING
  ====================================================== */

  function switchTab(name) {
    /* Update nav active state */
    var app = el("dashboardApp");
    if (!app) return;
    app.querySelectorAll(".db-nav-item").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tab === name);
    });

    /* Show / hide tab panels */
    ["overview", "products", "orders", "coupons"].forEach(function (t) {
      var tabEl = el("dbTab" + capitalize(t));
      if (tabEl) tabEl.classList.toggle("hidden", t !== name);
    });

    /* Populate the newly visible tab */
    var activeEl = el("dbTab" + capitalize(name));
    if (activeEl) renderTabContent(name, activeEl);
  }

  function renderTabContent(name, container) {
    if      (name === "overview")  renderStats(container);
    else if (name === "products")  renderProductsAdmin(container);
    else if (name === "orders")    renderOrders(container);
    else if (name === "coupons")   renderCoupons(container);
  }

  /* ======================================================
     VII. TAB: OVERVIEW / STATS
  ====================================================== */

  function renderStats(container) {
    var list    = getProductList();
    var orders  = getOrders();
    var users   = getUsers();

    var totalRevenue = orders.reduce(function (s, o) { return s + (o.total || 0); }, 0);
    var totalOrders  = orders.length;
    var totalProds   = list.length;
    var outOfStock   = list.filter(function (p) {
      var s = p.stock !== undefined ? p.stock : 99;
      return s === 0 || p.status === "het_hang";
    }).length;
    var lowStock = list.filter(function (p) {
      var s = p.stock !== undefined ? p.stock : 99;
      return s > 0 && s < 10;
    }).length;
    var totalUsers = users.filter(function (u) {
      return u.username !== ADMIN_USERNAME;
    }).length;

    container.innerHTML =
      '<div class="db-page-title">' +
        '<h2>📊 Tổng quan cửa hàng</h2>' +
        '<span class="db-date">📅 Ngày ' + new Date().toLocaleDateString("vi-VN") + '</span>' +
      '</div>' +

      '<div class="db-stats-grid">' +
        buildStatCard("📦", "Tổng sản phẩm",  totalProds,   "db-card-blue")   +
        buildStatCard("🧾", "Tổng đơn hàng",  totalOrders,  "db-card-green")  +
        buildStatCard("💰", "Doanh thu",       fmt(totalRevenue), "db-card-pink") +
        buildStatCard("⚠️", "Sắp hết hàng",   lowStock,     "db-card-orange") +
        buildStatCard("❌", "Hết hàng",        outOfStock,   "db-card-red")    +
        buildStatCard("👥", "Khách hàng",      totalUsers,   "db-card-purple") +
      '</div>' +

      '<div class="db-charts-row">' +
        '<div class="db-chart-card">' +
          '<h3 class="db-chart-title">📈 Doanh thu 7 ngày gần nhất</h3>' +
          buildRevenueChart(orders) +
        '</div>' +
        '<div class="db-chart-card">' +
          '<h3 class="db-chart-title">⚠️ Sản phẩm tồn kho thấp</h3>' +
          buildLowStockList(list) +
        '</div>' +
      '</div>' +

      '<div class="db-recent-orders">' +
        '<h3 class="db-chart-title">🕐 5 đơn hàng gần nhất</h3>' +
        buildRecentOrdersTable(orders.slice(-5).reverse()) +
      '</div>';
  }

  function buildStatCard(icon, label, value, cls) {
    return (
      '<div class="db-stat-card ' + cls + '">' +
        '<div class="db-stat-icon">' + icon + '</div>' +
        '<div class="db-stat-info">' +
          '<div class="db-stat-value">' + esc(String(value)) + '</div>' +
          '<div class="db-stat-label">' + esc(label) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---- Revenue bar chart (last 7 days) ---- */
  function buildRevenueChart(orders) {
    var days = [];
    var now  = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now);
      d.setDate(d.getDate() - i);
      days.push({
        label: (d.getMonth() + 1) + "/" + d.getDate(),
        date:  d.toISOString().slice(0, 10),
        total: 0,
        count: 0
      });
    }

    orders.forEach(function (o) {
      var od  = (o.createdAt || "").slice(0, 10);
      var day = days.find(function (d) { return d.date === od; });
      if (day) { day.total += (o.total || 0); day.count++; }
    });

    var maxVal = Math.max.apply(null, days.map(function (d) { return d.total; }));
    if (!maxVal) {
      return '<p class="db-no-data">Chưa có đơn hàng nào trong 7 ngày qua.</p>';
    }

    var MAX_H = 120; // px — max bar height
    var barsHtml   = "";
    var labelsHtml = "";

    days.forEach(function (day) {
      var h = day.total > 0 ? Math.max(4, Math.round((day.total / maxVal) * MAX_H)) : 4;
      barsHtml +=
        '<div class="db-bar-col">' +
          '<span class="db-bar-count">' + (day.count > 0 ? day.count + " đ" : "") + '</span>' +
          '<div class="db-bar-fill" style="height:' + h + 'px"' +
               ' title="' + esc(fmt(day.total)) + ' (' + day.count + ' đơn)"></div>' +
        '</div>';
      labelsHtml += '<span>' + day.label + '</span>';
    });

    return (
      '<div class="db-bars-wrap">' + barsHtml + '</div>' +
      '<div class="db-bars-labels">' + labelsHtml + '</div>'
    );
  }

  /* ---- Low stock warning list ---- */
  function buildLowStockList(products) {
    var low = products
      .filter(function (p) {
        var s = p.stock !== undefined ? p.stock : 99;
        return s < 10;
      })
      .sort(function (a, b) {
        var sa = a.stock !== undefined ? a.stock : 99;
        var sb = b.stock !== undefined ? b.stock : 99;
        return sa - sb;
      })
      .slice(0, 7);

    if (low.length === 0) {
      return '<p class="db-no-data">✅ Tất cả sản phẩm còn đủ hàng!</p>';
    }

    return '<div class="db-lowstock-list">' + low.map(function (p) {
      var s   = p.stock !== undefined ? p.stock : 99;
      var cls = s === 0 ? "db-stock-out" : "db-stock-low";
      var lbl = s === 0 ? "Hết hàng" : "Còn " + s;
      return (
        '<div class="db-lowstock-item">' +
          '<span class="db-ls-name">' + esc(p.name) + '</span>' +
          '<span class="' + cls + '">' + lbl + '</span>' +
        '</div>'
      );
    }).join("") + '</div>';
  }

  /* ---- Recent orders mini-table ---- */
  function buildRecentOrdersTable(recent) {
    if (recent.length === 0) {
      return '<p class="db-no-data">Chưa có đơn hàng nào.</p>';
    }
    return (
      '<div class="db-table-wrap">' +
        '<table class="db-table">' +
          '<thead><tr>' +
            '<th>#Mã đơn</th><th>Người mua</th><th>Sản phẩm</th>' +
            '<th>Tổng tiền</th><th>Thời gian</th>' +
          '</tr></thead>' +
          '<tbody>' +
          recent.map(function (o) {
            var names = (o.items || []).map(function (i) { return i.name; }).join(", ");
            return (
              '<tr>' +
                '<td><code class="db-code">#' + esc(String(o.id).slice(-7)) + '</code></td>' +
                '<td>' + esc(o.username || "—") + '</td>' +
                '<td class="db-cell-truncate">' + esc(names) + '</td>' +
                '<td class="db-cell-price">' + fmt(o.total) + '</td>' +
                '<td class="db-cell-date">' + fmtDateTime(o.createdAt) + '</td>' +
              '</tr>'
            );
          }).join("") +
          '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  /* ======================================================
     VIII. TAB: PRODUCTS MANAGEMENT
  ====================================================== */

  function renderProductsAdmin(container) {
    var list = getProductList();

    container.innerHTML =
      '<div class="db-page-header">' +
        '<h2>📦 Quản lý sản phẩm</h2>' +
        '<button id="dbBtnAddProduct" class="db-btn-primary">➕ Thêm sản phẩm</button>' +
      '</div>' +
      '<div class="db-search-bar">' +
        '<input id="dbProductSearch" type="text" class="db-search-input"' +
               ' placeholder="🔍 Tìm theo tên sản phẩm...">' +
      '</div>' +
      '<div id="dbProductTableWrap">' +
        buildProductsTable(list) +
      '</div>';

    /* Add product button */
    el("dbBtnAddProduct").addEventListener("click", function () {
      openProductModal(null);
    });

    /* Live search filter */
    var searchInput = el("dbProductSearch");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        var q        = this.value.toLowerCase().trim();
        var filtered = q ? list.filter(function (p) { return (p.name || "").toLowerCase().indexOf(q) !== -1; }) : list;
        var wrap     = el("dbProductTableWrap");
        if (wrap) wrap.innerHTML = buildProductsTable(filtered);
        bindProductTableEvents(container, list);
      });
    }

    bindProductTableEvents(container, list);
  }

  function buildProductsTable(list) {
    if (list.length === 0) {
      return '<p class="db-no-data" style="background:#fff;border-radius:14px;padding:40px;">Không có sản phẩm nào 📭</p>';
    }

    return (
      '<div class="db-table-wrap">' +
        '<table class="db-table">' +
          '<thead><tr>' +
            '<th>Ảnh</th><th>Tên sản phẩm</th><th>Danh mục</th>' +
            '<th>Giá</th><th>Giảm</th><th>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th>' +
          '</tr></thead>' +
          '<tbody>' +
          list.map(function (p) {
            var stock       = p.stock !== undefined ? p.stock : "—";
            var rawStock    = p.stock !== undefined ? p.stock : 99;
            var statusKey   = p.stock !== undefined ? getStockStatus(p.stock) : (p.status || "con_hang");
            var statusLabel = p.stock !== undefined ? getStatusLabel(statusKey) : (p.status === "het_hang" ? "Hết hàng" : "Còn hàng");

            return (
              '<tr>' +
                '<td><img class="db-prod-thumb"' +
                     ' src="' + esc(p.image || "") + '"' +
                     ' onerror="this.src=\'https://placehold.co/46x46/d0ebff/74c0fc?text=🧸\'"' +
                     ' alt=""></td>' +
                '<td class="db-prod-name-cell">' + esc(p.name) +
                  (p.discount > 0 ? ' <span class="db-badge-discount">−' + p.discount + '%</span>' : '') +
                '</td>' +
                '<td>' + getCatLabel(p.category) + '</td>' +
                '<td class="db-cell-price">' + fmt(p.price) + '</td>' +
                '<td class="db-cell-center">' + (p.discount > 0 ? p.discount + "%" : "—") + '</td>' +
                '<td class="db-cell-center">' + esc(String(stock)) + '</td>' +
                '<td><span class="db-status-badge db-status-' + statusKey + '">' + esc(statusLabel) + '</span></td>' +
                '<td class="db-actions">' +
                  '<button class="db-btn-edit"   data-action="edit"   data-id="' + esc(String(p.id)) + '">✏️ Sửa</button>' +
                  '<button class="db-btn-delete" data-action="delete" data-id="' + esc(String(p.id)) + '">🗑️ Xóa</button>' +
                '</td>' +
              '</tr>'
            );
          }).join("") +
          '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function bindProductTableEvents(container, fullList) {
    /* Use the currently rendered table — not fullList */
    (el("dbProductTableWrap") || container).querySelectorAll("[data-action='edit']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openProductModal(btn.dataset.id);
      });
    });

    (el("dbProductTableWrap") || container).querySelectorAll("[data-action='delete']").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var list = getProductList();
        var prod = list.find(function (p) { return String(p.id) === btn.dataset.id; });
        if (!prod) return;
        if (!confirm('Xóa sản phẩm "' + prod.name + '"?')) return;
        saveProductList(list.filter(function (p) { return String(p.id) !== btn.dataset.id; }));
        showToast("🗑️ Đã xóa sản phẩm!");
        renderProductsAdmin(container);
      });
    });
  }

  /* ======================================================
     IX. TAB: ORDERS
  ====================================================== */

  function renderOrders(container) {
    var orders = getOrders().slice().reverse(); // newest first

    container.innerHTML =
      '<div class="db-page-header">' +
        '<h2>🧾 Quản lý đơn hàng</h2>' +
        '<span class="db-count-badge">' + orders.length + ' đơn</span>' +
      '</div>';

    if (orders.length === 0) {
      container.innerHTML += '<p class="db-no-data large">Chưa có đơn hàng nào 📭</p>';
      return;
    }

    container.innerHTML +=
      '<div class="db-orders-list">' +
      orders.map(function (o) {
        var itemsHtml = (o.items || []).map(function (i) {
          return '<span class="db-order-item">' + esc(i.name) + ' × ' + i.qty + '</span>';
        }).join("");

        var couponHtml = o.couponCode
          ? '<span class="db-order-coupon">🎟️ ' + esc(o.couponCode) + ' (−' + o.couponPct + '%) &nbsp; </span>'
          : "";

        return (
          '<div class="db-order-card">' +
            '<div class="db-order-header">' +
              '<code class="db-code">#' + esc(String(o.id).slice(-8)) + '</code>' +
              '<span class="db-order-user">👤 ' + esc(o.username || "—") + '</span>' +
              '<span class="db-order-date">📅 ' + fmtDateTime(o.createdAt) + '</span>' +
            '</div>' +
            '<div class="db-order-items">' + itemsHtml + '</div>' +
            '<div class="db-order-footer">' +
              couponHtml +
              '<span class="db-order-total">' + fmt(o.total) + '</span>' +
            '</div>' +
          '</div>'
        );
      }).join("") +
      '</div>';
  }

  /* ======================================================
     X. TAB: COUPONS
  ====================================================== */

  function renderCoupons(container) {
    container.innerHTML =
      '<div class="db-page-header">' +
        '<h2>🎟️ Quản lý mã giảm giá</h2>' +
      '</div>' +
      '<div class="db-coupons-layout">' +
        '<div class="db-coupon-list-wrap" id="dbCouponListWrap">' +
          '<h3 class="db-section-subtitle">📋 Danh sách mã hiện có</h3>' +
          buildCouponListHtml(getCoupons()) +
        '</div>' +
        '<div class="db-coupon-form-wrap">' +
          '<h3 class="db-section-subtitle">➕ Tạo mã mới</h3>' +
          '<form id="dbCouponForm" class="db-form-compact" novalidate>' +
            '<div class="db-form-field">' +
              '<label>Mã code</label>' +
              '<input id="dbCouponCode" type="text" class="db-input" placeholder="VD: SALE10"' +
                     ' maxlength="20" style="text-transform:uppercase">' +
            '</div>' +
            '<div class="db-form-row">' +
              '<div class="db-form-field">' +
                '<label>Giảm (%)</label>' +
                '<input id="dbCouponDiscount" type="number" class="db-input" placeholder="10" min="1" max="100">' +
              '</div>' +
              '<div class="db-form-field">' +
                '<label>Đơn tối thiểu (₫)</label>' +
                '<input id="dbCouponMinOrder" type="number" class="db-input" placeholder="0" min="0" value="0">' +
              '</div>' +
            '</div>' +
            '<div id="dbCouponFormAlert" class="db-form-alert"></div>' +
            '<button type="submit" class="db-btn-primary" style="width:100%">➕ Tạo mã giảm giá</button>' +
          '</form>' +
        '</div>' +
      '</div>';

    /* Bind coupon form */
    var couponForm = el("dbCouponForm");
    if (couponForm) {
      couponForm.addEventListener("submit", function (e) {
        e.preventDefault();
        handleCreateCoupon();
      });
    }

    bindCouponDeleteEvents();
  }

  function buildCouponListHtml(coupons) {
    if (coupons.length === 0) {
      return '<p class="db-no-data">Chưa có mã giảm giá nào.</p>';
    }
    return (
      '<div class="db-coupon-items">' +
      coupons.map(function (c, idx) {
        var minTxt = c.minOrder ? " · Từ " + Number(c.minOrder).toLocaleString("vi-VN") + "₫" : "";
        return (
          '<div class="db-coupon-item">' +
            '<div class="db-ci-left">' +
              '<span class="db-ci-code">' + esc(c.code) + '</span>' +
              '<span class="db-ci-detail">Giảm <strong>' + c.discount + '%</strong>' + minTxt + '</span>' +
              '<span class="db-ci-date">Tạo: ' + fmtDate(c.createdAt) + '</span>' +
            '</div>' +
            '<button class="db-btn-delete-sm" data-coupon-idx="' + idx + '" title="Xóa">🗑️</button>' +
          '</div>'
        );
      }).join("") +
      '</div>'
    );
  }

  function handleCreateCoupon() {
    var codeEl  = el("dbCouponCode");
    var discEl  = el("dbCouponDiscount");
    var minEl   = el("dbCouponMinOrder");
    var alertEl = el("dbCouponFormAlert");

    var code     = codeEl ? codeEl.value.trim().toUpperCase() : "";
    var discount = discEl ? parseInt(discEl.value, 10) : 0;
    var minOrder = minEl  ? (parseInt(minEl.value, 10) || 0) : 0;

    function setAlert(msg, ok) {
      if (!alertEl) return;
      alertEl.textContent = msg;
      alertEl.className   = "db-form-alert " + (ok ? "success" : "error");
      if (ok) setTimeout(function () { if (alertEl) alertEl.className = "db-form-alert"; }, 3000);
    }

    if (!code) { setAlert("Vui lòng nhập mã code.", false); return; }
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      setAlert("Mã chỉ gồm chữ IN HOA và số, 3–20 ký tự.", false); return;
    }
    if (!discount || discount < 1 || discount > 100) {
      setAlert("Phần trăm giảm phải từ 1 đến 100.", false); return;
    }

    var list = getCoupons();
    if (list.some(function (c) { return c.code === code; })) {
      setAlert("Mã " + code + " đã tồn tại.", false); return;
    }

    list.push({ code: code, discount: discount, minOrder: minOrder, createdAt: new Date().toISOString() });
    saveCoupons(list);

    if (codeEl) codeEl.value = "";
    if (discEl) discEl.value = "";
    if (minEl)  minEl.value  = "0";
    setAlert("✅ Tạo mã thành công!", true);

    /* Refresh coupon list */
    var listWrap = el("dbCouponListWrap");
    if (listWrap) {
      listWrap.innerHTML = '<h3 class="db-section-subtitle">📋 Danh sách mã hiện có</h3>' + buildCouponListHtml(getCoupons());
      bindCouponDeleteEvents();
    }
    showToast("🎟️ Đã tạo mã " + code + "!");
  }

  function bindCouponDeleteEvents() {
    document.querySelectorAll("[data-coupon-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx  = parseInt(btn.dataset.couponIdx, 10);
        var list = getCoupons();
        var code = list[idx] ? list[idx].code : "?";
        if (!confirm('Xóa mã giảm giá "' + code + '"?')) return;
        list.splice(idx, 1);
        saveCoupons(list);

        var listWrap = el("dbCouponListWrap");
        if (listWrap) {
          listWrap.innerHTML = '<h3 class="db-section-subtitle">📋 Danh sách mã hiện có</h3>' + buildCouponListHtml(getCoupons());
          bindCouponDeleteEvents();
        }
        showToast("🗑️ Đã xóa mã giảm giá!");
      });
    });
  }

  /* ======================================================
     XI. PRODUCT MODAL (ADD / EDIT)
  ====================================================== */

  function openProductModal(productId) {
    _editingId = productId || null;
    var overlay = el("dbProductOverlay");
    var title   = el("dbProductModalTitle");
    if (!overlay) return;

    /* Reset form */
    var form = el("dbProductForm");
    if (form) form.reset();
    var formAlert = el("dbProductFormAlert");
    if (formAlert) { formAlert.textContent = ""; formAlert.className = "db-form-alert"; }
    ["dbProdNameErr", "dbProdPriceErr", "dbProdCatErr", "dbProdImgErr"].forEach(function (id) {
      var errEl = el(id); if (errEl) errEl.textContent = "";
    });

    if (_editingId) {
      /* Edit mode — fill form with existing data */
      var list = getProductList();
      var p    = list.find(function (x) { return String(x.id) === String(_editingId); });
      if (p) {
        if (title) title.textContent = "✏️ Chỉnh sửa sản phẩm";
        setVal("dbProdName",     p.name         || "");
        setVal("dbProdPrice",    p.price        || "");
        setVal("dbProdDiscount", p.discount     || 0);
        setVal("dbProdCat",      p.category     || "");
        setVal("dbProdImg",      p.image        || "");
        setVal("dbProdDesc",     p.description  || "");
        setVal("dbProdStock",    p.stock !== undefined ? p.stock : 10);
      }
    } else {
      if (title) title.textContent = "➕ Thêm sản phẩm mới";
      setVal("dbProdStock", 10);
    }

    updateStockDisplay();
    overlay.classList.remove("hidden");
  }

  function closeProductModal() {
    var overlay = el("dbProductOverlay");
    if (overlay) overlay.classList.add("hidden");
    _editingId = null;
  }

  function setVal(id, value) {
    var inp = el(id);
    if (inp) inp.value = value;
  }

  function updateStockDisplay() {
    var stockEl   = el("dbProdStock");
    var displayEl = el("dbProdStockDisplay");
    if (!stockEl || !displayEl) return;
    var stock = parseInt(stockEl.value) || 0;
    var s     = getStockStatus(stock);
    var labels  = { con_hang: "✅ Còn hàng", sap_het: "⚠️ Sắp hết",  het_hang: "❌ Hết hàng" };
    var classes = { con_hang: "db-stock-ok",   sap_het: "db-stock-low", het_hang: "db-stock-out" };
    displayEl.textContent = labels[s];
    displayEl.className   = "db-stock-display " + (classes[s] || "");
  }

  function handleSaveProduct(e) {
    e.preventDefault();

    var name     = el("dbProdName")     ? el("dbProdName").value.trim()        : "";
    var price    = el("dbProdPrice")    ? parseInt(el("dbProdPrice").value)     : 0;
    var discount = el("dbProdDiscount") ? (parseInt(el("dbProdDiscount").value) || 0) : 0;
    var category = el("dbProdCat")      ? el("dbProdCat").value                : "";
    var image    = el("dbProdImg")      ? el("dbProdImg").value.trim()          : "";
    var desc     = el("dbProdDesc")     ? el("dbProdDesc").value.trim()         : "";
    var stock    = el("dbProdStock")    ? (parseInt(el("dbProdStock").value) || 0) : 0;

    /* Validate */
    var hasError = false;
    if (!name)            { setErr("dbProdNameErr",  "Vui lòng nhập tên."); hasError = true; }
    if (!price || price < 1) { setErr("dbProdPriceErr", "Giá không hợp lệ."); hasError = true; }
    if (!category)        { setErr("dbProdCatErr",   "Vui lòng chọn danh mục."); hasError = true; }
    if (!image)           { setErr("dbProdImgErr",   "Vui lòng nhập URL ảnh."); hasError = true; }
    if (hasError) return;

    var list = getProductList();

    if (_editingId) {
      /* Update existing */
      var idx = list.findIndex(function (p) { return String(p.id) === String(_editingId); });
      if (idx !== -1) {
        list[idx] = Object.assign(list[idx], {
          name: name, price: price, discount: discount,
          category: category, image: image, description: desc,
          stock: stock, status: getStockStatus(stock)
        });
        saveProductList(list);
        showToast("✅ Đã cập nhật sản phẩm!");
      }
    } else {
      /* Add new */
      list.push({
        id:          Date.now(),
        name:        name,
        price:       price,
        discount:    discount,
        category:    category,
        image:       image,
        description: desc,
        stock:       stock,
        status:      getStockStatus(stock),
        date:        new Date().toISOString().slice(0, 10),
        popular:     false
      });
      saveProductList(list);
      showToast("✅ Đã thêm sản phẩm mới!");
    }

    closeProductModal();
    /* Refresh products tab */
    var productsTab = el("dbTabProducts");
    if (productsTab && !productsTab.classList.contains("hidden")) {
      renderProductsAdmin(productsTab);
    }
  }

  function setErr(id, msg) {
    var errEl = el(id);
    if (errEl) errEl.textContent = msg;
  }

  /* ======================================================
     XII. TOAST NOTIFICATION
  ====================================================== */

  function showToast(msg) {
    var old = document.querySelector(".db-toast");
    if (old) old.remove();

    var toast = document.createElement("div");
    toast.className   = "db-toast";
    toast.textContent = msg;
    document.body.appendChild(toast);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () { toast.classList.add("show"); });
    });

    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.remove(); }, 400);
    }, 2600);
  }

  /* ======================================================
     XIII. INIT
  ====================================================== */

  function init() {
    var user = getCurrentUser();
    if (isAdmin(user)) {
      renderDashboard(user);
    }

    /* Re-check auth state whenever user logs in / out */
    document.addEventListener("authStateChanged", function (e) {
      var u = e.detail;
      if (isAdmin(u)) {
        renderDashboard(u);
      } else {
        /* Logged out or non-admin logged in → hide dashboard, show site */
        var app  = el("dashboardApp");
        var site = el("siteContent");
        if (app)  app.style.display  = "none";
        if (site) site.style.display = "";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
