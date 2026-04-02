/* ====================================================
   KidToy Land - Cart / Checkout / Admin JavaScript
   Chức năng: Giỏ hàng, Thanh toán giả lập, Admin thêm SP
   Lưu dữ liệu: localStorage (không cần backend)
   Phụ thuộc: products-data.js (mảng products toàn cục)
   ==================================================== */

(function () {
  "use strict";

  /* ======================================================
     I. CONSTANTS & STORAGE KEYS
  ====================================================== */
  var CART_PREFIX    = "kidtoy_cart_";   // prefix + userId
  var ORDERS_KEY     = "kidtoy_orders";
  var USERS_KEY      = "kidtoy_users";
  var SESSION_KEY    = "kidtoy_current_user";
  var ADMIN_USERNAME = "admin123";
  var ADMIN_PASSWORD = "123456";

  /* ======================================================
     II. TÁC VỤ CHẠY NGAY KHI SCRIPT ĐƯỢC LOAD
         (trước DOMContentLoaded — chỉ thao tác localStorage)
  ====================================================== */

  /** 2a. Merge sản phẩm admin đã lưu vào mảng products toàn cục
   *  products-data.js chỉ có sản phẩm gốc. products.js lưu toàn bộ
   *  (gốc + mới) vào kidtoy_products. Trang product-detail.js tra cứu
   *  bằng products.find() nên cần đảm bảo sản phẩm mới cũng có ở đó.
   */
  (function mergeStoredProducts() {
    if (typeof products === "undefined") return;
    try {
      var stored = JSON.parse(localStorage.getItem("kidtoy_products") || "null");
      if (!stored) return; // chưa có localStorage → không cần merge
      var existingIds = products.map(function (p) { return p.id; });
      stored.forEach(function (p) {
        if (existingIds.indexOf(p.id) === -1) products.push(p);
      });
    } catch (e) {}
  })();

  /** 2b. Tạo tài khoản admin mặc định nếu chưa tồn tại */
  (function seedAdmin() {
    try {
      var users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      var exists = users.some(function (u) { return u.username === ADMIN_USERNAME; });
      if (!exists) {
        users.unshift({
          id: 0,
          username: ADMIN_USERNAME,
          email: "admin@kidtoyland.com",
          password: ADMIN_PASSWORD,
          isAdmin: true,
          createdAt: "2026-01-01T00:00:00.000Z"
        });
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
      }
    } catch (e) { /* localStorage bị chặn */ }
  })();

  /* ======================================================
     III. STORAGE HELPERS
  ====================================================== */

  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }

  function getCart() {
    var u = getCurrentUser();
    if (!u) return [];
    try { return JSON.parse(localStorage.getItem(CART_PREFIX + u.id) || "[]"); }
    catch (e) { return []; }
  }

  function saveCart(items) {
    var u = getCurrentUser();
    if (!u) return;
    localStorage.setItem(CART_PREFIX + u.id, JSON.stringify(items));
  }

  function getProductById(id) {
    // Ưu tiên dùng getProductList() của products.js (products.html)
    // để bao gồm cả sản phẩm admin đã thêm/sửa trong localStorage
    var list = (typeof getProductList === "function")
      ? getProductList()
      : (typeof products !== "undefined" ? products : []);
    return list.find(function (p) { return String(p.id) === String(id); }) || null;
  }

  /* ======================================================
     IV. UTILITY HELPERS
  ====================================================== */

  function el(id) { return document.getElementById(id); }

  function fmt(price) {
    return Number(price).toLocaleString("vi-VN") + "₫";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ======================================================
     V. CART BADGE — cập nhật số lượng trên icon giỏ hàng
  ====================================================== */

  function cartUpdateBadge() {
    var badge = el("cartBadge");
    if (!badge) return;
    var cart = getCart();
    var total = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    badge.textContent = total > 99 ? "99+" : String(total || "");
    badge.style.display = total > 0 ? "flex" : "none";
  }

  // Expose để auth.js có thể gọi sau khi rebuild header
  window.cartUpdateBadge = cartUpdateBadge;

  /* ======================================================
     VI. CART MODAL
  ====================================================== */

  function openCartModal() {
    if (!getCurrentUser()) {
      // Yêu cầu đăng nhập
      var authOverlay = el("authOverlay");
      if (authOverlay) authOverlay.classList.add("active");
      showToast("⚠️ Vui lòng đăng nhập để xem giỏ hàng!");
      return;
    }
    renderCart();
    var overlay = el("cartOverlay");
    if (overlay) overlay.classList.add("active");
  }

  function closeCartModal() {
    var overlay = el("cartOverlay");
    if (overlay) overlay.classList.remove("active");
  }

  window.openCartModal = openCartModal;

  /** Render nội dung giỏ hàng */
  function renderCart() {
    var cartBody    = el("cartBody");
    var cartTotal   = el("cartTotal");
    var btnCheckout = el("btnCheckout");
    if (!cartBody) return;

    var cart = getCart();

    if (cart.length === 0) {
      cartBody.innerHTML =
        '<div class="cart-empty">' +
          '<div class="cart-empty-icon">🛒</div>' +
          '<p>Giỏ hàng của bạn đang trống!</p>' +
        '</div>';
      if (cartTotal)   cartTotal.textContent = "0₫";
      if (btnCheckout) btnCheckout.disabled = true;
      return;
    }

    if (btnCheckout) btnCheckout.disabled = false;

    var total = 0;
    var html  = "";

    cart.forEach(function (item) {
      var p     = getProductById(item.id);
      var name  = p ? p.name  : (item.name  || "Sản phẩm");
      var img   = p ? p.image : (item.image || "");
      var price = p
        ? (p.discount > 0 ? Math.round(p.price * (1 - p.discount / 100)) : p.price)
        : (item.price || 0);
      var line  = price * item.qty;
      total    += line;

      html +=
        '<div class="cart-item" data-id="' + item.id + '">' +
          '<img class="cart-item-img" src="' + esc(img) + '" alt="' + esc(name) + '"' +
               ' onerror="this.src=\'https://placehold.co/64x64/d0ebff/74c0fc?text=🧸\'">' +
          '<div class="cart-item-info">' +
            '<p class="cart-item-name">' + esc(name) + '</p>' +
            '<p class="cart-item-price">' + fmt(price) + '</p>' +
          '</div>' +
          '<div class="qty-control">' +
            '<button class="qty-btn qty-minus" data-id="' + item.id + '">−</button>' +
            '<span class="qty-num">' + item.qty + '</span>' +
            '<button class="qty-btn qty-plus"  data-id="' + item.id + '">+</button>' +
          '</div>' +
          '<p class="cart-item-total">' + fmt(line) + '</p>' +
          '<button class="cart-item-remove" data-id="' + item.id + '" title="Xóa">🗑️</button>' +
        '</div>';
    });

    cartBody.innerHTML = html;
    if (cartTotal) cartTotal.textContent = fmt(total);

    // Gắn sự kiện cho các nút trong cart body
    cartBody.querySelectorAll(".qty-minus").forEach(function (b) {
      b.addEventListener("click", function () { updateQuantity(b.dataset.id, -1); });
    });
    cartBody.querySelectorAll(".qty-plus").forEach(function (b) {
      b.addEventListener("click", function () { updateQuantity(b.dataset.id, 1); });
    });
    cartBody.querySelectorAll(".cart-item-remove").forEach(function (b) {
      b.addEventListener("click", function () { removeFromCart(b.dataset.id); });
    });
  }

  /* ======================================================
     VII. CART ACTIONS
  ====================================================== */

  /** Thêm sản phẩm vào giỏ (có thể gọi từ bất kỳ trang nào) */
  function addToCart(productId) {
    if (!getCurrentUser()) {
      var authOverlay = el("authOverlay");
      if (authOverlay) authOverlay.classList.add("active");
      showToast("⚠️ Vui lòng đăng nhập để thêm vào giỏ hàng!");
      return;
    }

    var p = getProductById(productId);
    if (!p) { showToast("Không tìm thấy sản phẩm!"); return; }
    // Kiểm tra hết hàng: ưu tiên field stock (products.js mới), fallback status cũ
    var outOfStock = (p.stock !== undefined) ? p.stock === 0 : p.status === "het_hang";
    if (outOfStock) {
      showToast("❌ " + p.name + " đã hết hàng!");
      return;
    }

    var cart    = getCart();
    var existed = cart.find(function (i) { return String(i.id) === String(productId); });
    if (existed) {
      existed.qty += 1;
    } else {
      cart.push({ id: p.id, qty: 1 });
    }

    saveCart(cart);
    cartUpdateBadge();
    showToast("🛒 Đã thêm \"" + p.name + "\" vào giỏ hàng!");
  }

  /** Xóa một sản phẩm khỏi giỏ */
  function removeFromCart(productId) {
    var cart = getCart().filter(function (i) { return String(i.id) !== String(productId); });
    saveCart(cart);
    cartUpdateBadge();
    renderCart();
  }

  /** Cập nhật số lượng (+1 hoặc -1, nếu về 0 thì xóa) */
  function updateQuantity(productId, delta) {
    var cart = getCart();
    var item = cart.find(function (i) { return String(i.id) === String(productId); });
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(function (i) { return String(i.id) !== String(productId); });
    }
    saveCart(cart);
    cartUpdateBadge();
    renderCart();
  }

  // Expose toàn cục để các trang khác gọi
  window.addToCart      = addToCart;
  window.removeFromCart = removeFromCart;
  window.updateQuantity = updateQuantity;

  /* ======================================================
     VIII. CHECKOUT — Thanh toán giả lập
  ====================================================== */

  function checkout() {
    var user = getCurrentUser();
    if (!user) return;
    var cart = getCart();
    if (cart.length === 0) return;
    closeCartModal();
    window.location.href = "checkout.html";
  }

  window.checkout = checkout;

  /* ======================================================
     IX. RECEIPT MODAL — Biên lai sau thanh toán
  ====================================================== */

  function showReceipt(order) {
    var receiptBody = el("receiptBody");
    if (!receiptBody) return;

    var d       = new Date(order.createdAt);
    var dateTxt = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    var timeTxt = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    var itemsHtml = order.items.map(function (item) {
      return (
        '<div class="receipt-item">' +
          '<img class="receipt-item-img" src="' + esc(item.image) + '" alt=""' +
               ' onerror="this.src=\'https://placehold.co/48x48/d0ebff/74c0fc?text=🧸\'">' +
          '<div class="receipt-item-info">' +
            '<span class="receipt-item-name">' + esc(item.name)  + '</span>' +
            '<span class="receipt-item-meta">' + fmt(item.price) + " × " + item.qty + '</span>' +
          '</div>' +
          '<span class="receipt-item-total">' + fmt(item.price * item.qty) + '</span>' +
        '</div>'
      );
    }).join("");

    receiptBody.innerHTML =
      '<div class="receipt-header-info">' +
        '<div class="receipt-logo">🧸 KidToy Land</div>' +
        '<p class="receipt-date">📅 ' + dateTxt + " lúc " + timeTxt + '</p>' +
        '<p class="receipt-user">👤 ' + esc(order.username) + '</p>' +
        '<p class="receipt-id">Mã đơn: <code>#' + order.id + '</code></p>' +
      '</div>' +
      '<div class="receipt-items">' + itemsHtml + '</div>' +
      '<div class="receipt-total-wrap">' +
        '<span>Tổng cộng:</span>' +
        '<strong class="receipt-total">' + fmt(order.total) + '</strong>' +
      '</div>' +
      '<p class="receipt-thanks">🎉 Cảm ơn bạn đã mua hàng tại KidToy Land!</p>';

    var overlay = el("receiptOverlay");
    if (overlay) overlay.classList.add("active");
  }

  function closeReceiptModal() {
    var overlay = el("receiptOverlay");
    if (overlay) overlay.classList.remove("active");
  }

  /* ======================================================
     X. TOAST NOTIFICATION
  ====================================================== */

  function showToast(message) {
    var old = document.querySelector(".c-toast");
    if (old) old.remove();

    var t = document.createElement("div");
    t.className   = "c-toast";
    t.textContent = message;
    document.body.appendChild(t);
    t.getBoundingClientRect(); // force reflow
    t.classList.add("show");

    setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { t.remove(); }, 400);
    }, 3000);
  }

  /* ======================================================
     XIII. DOM READY — Gắn toàn bộ sự kiện
  ====================================================== */

  function domInit() {
    // --- Cart modal ---
    var cartClose   = el("cartClose");
    var cartOverlay = el("cartOverlay");
    if (cartClose)   cartClose.addEventListener("click", closeCartModal);
    if (cartOverlay) cartOverlay.addEventListener("click", function (e) {
      if (e.target === cartOverlay) closeCartModal();
    });

    var btnCheckout = el("btnCheckout");
    if (btnCheckout) btnCheckout.addEventListener("click", checkout);

    // --- Receipt modal ---
    var receiptClose   = el("receiptClose");
    var receiptOverlay = el("receiptOverlay");
    var btnCloseR      = el("btnCloseReceipt");
    if (receiptClose)   receiptClose.addEventListener("click", closeReceiptModal);
    if (btnCloseR)      btnCloseR.addEventListener("click",   closeReceiptModal);
    if (receiptOverlay) receiptOverlay.addEventListener("click", function (e) {
      if (e.target === receiptOverlay) closeReceiptModal();
    });

    // Phím Escape đóng cart và receipt modal
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeCartModal();
        closeReceiptModal();
      }
    });

    // Cập nhật badge khi khởi động
    cartUpdateBadge();

    // Lắng nghe sự kiện đổi trạng thái đăng nhập (do auth.js dispatch)
    document.addEventListener("authStateChanged", function () {
      cartUpdateBadge();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", domInit);
  } else {
    domInit();
  }

  /* ======================================================
     XIV. INJECT TOAST & BADGE STYLES (không phụ thuộc file CSS khác)
  ====================================================== */
  (function injectStyles() {
    var s = document.createElement("style");
    s.textContent =
      /* Toast */
      ".c-toast{position:fixed;bottom:30px;left:50%;transform:translateX(-50%) translateY(18px);" +
      "background:#2d3436;color:#fff;padding:11px 26px;border-radius:30px;font-size:.88rem;" +
      "font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.22);z-index:9999;opacity:0;" +
      "transition:opacity .35s,transform .35s;pointer-events:none;white-space:nowrap;" +
      "max-width:88vw;overflow:hidden;text-overflow:ellipsis}" +
      ".c-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}" +
      /* Admin error msg reuse auth styles */
      ".admin-err-msg{font-size:.78rem;color:#c0392b;font-weight:500;min-height:0;display:none}" +
      ".admin-err-msg.show{display:block}";
    document.head.appendChild(s);
  })();

})();
