/* ====================================================
   KidToy Land - Checkout Logic
   Chức năng: Hiển thị giỏ hàng, áp mã coupon, trừ kho,
              tạo đơn hàng, hiển thị biên lai
   Lưu trữ: localStorage (không cần backend)
   ==================================================== */

(function () {
  "use strict";

  /* ======================================================
     I. CONSTANTS
  ====================================================== */
  var CART_PREFIX  = "kidtoy_cart_";
  var ORDERS_KEY   = "kidtoy_orders";
  var COUPONS_KEY  = "kidtoy_coupons";
  var PRODUCTS_KEY = "kidtoy_products";
  var SESSION_KEY  = "kidtoy_current_user";

  var appliedCoupon = null;  // coupon object currently applied
  var cartItems     = [];    // enriched list {id,name,image,price,originalPrice,discount,stock,qty}

  /* ======================================================
     II. HELPERS
  ====================================================== */

  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }

  function getRawCart() {
    var u = getCurrentUser();
    if (!u) return [];
    try { return JSON.parse(localStorage.getItem(CART_PREFIX + u.id) || "[]"); }
    catch (e) { return []; }
  }

  function clearCart() {
    var u = getCurrentUser();
    if (!u) return;
    localStorage.removeItem(CART_PREFIX + u.id);
  }

  function fmt(price) {
    return Number(price).toLocaleString("vi-VN") + "₫";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function el(id) { return document.getElementById(id); }

  /* ======================================================
     III. PRODUCT DATA
  ====================================================== */

  /** Trả về danh sách sản phẩm từ localStorage hoặc array toàn cục */
  function getProductList() {
    try {
      var stored = localStorage.getItem(PRODUCTS_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    if (typeof products !== "undefined") {
      return products.map(function (p) { return Object.assign({}, p); });
    }
    return [];
  }

  /** Trạng thái kho từ số lượng */
  function getStockStatus(stock) {
    if (stock === 0)  return "het_hang";
    if (stock < 10)   return "sap_het";
    return "con_hang";
  }

  /* ======================================================
     IV. LOAD & RENDER CART ITEMS
  ====================================================== */

  function loadCartItems() {
    var raw  = getRawCart();
    var list = getProductList();

    cartItems = raw.map(function (item) {
      var p = list.find(function (x) { return String(x.id) === String(item.id); });
      var basePrice = p ? p.price : (item.price || 0);
      var discount  = p ? (p.discount || 0) : 0;
      var salePrice = discount > 0 ? Math.round(basePrice * (1 - discount / 100)) : basePrice;
      // stock: dùng p.stock nếu có, ngược lại 99 (sản phẩm gốc không có trường stock)
      var stock = p ? (p.stock !== undefined ? p.stock : 99) : 99;

      return {
        id:            item.id,
        name:          p ? p.name  : (item.name  || "Sản phẩm"),
        image:         p ? p.image : (item.image || ""),
        price:         salePrice,
        originalPrice: basePrice,
        discount:      discount,
        stock:         stock,
        qty:           item.qty
      };
    }).filter(function (item) { return item.price > 0 && item.qty > 0; });
  }

  function renderItems() {
    var container = el("coItemList");
    if (!container) return;

    if (cartItems.length === 0) {
      container.innerHTML = '<p style="color:#999;text-align:center;padding:20px">Không có sản phẩm.</p>';
      return;
    }

    container.innerHTML = cartItems.map(function (item) {
      var lineTotal = item.price * item.qty;
      var priceHtml = item.discount > 0
        ? '<span class="co-price-original">' + fmt(item.originalPrice) + '</span> ' +
          '<span class="co-price-sale">' + fmt(item.price) + '</span>'
        : fmt(item.price);

      return (
        '<div class="co-item">' +
          '<img class="co-item-img" src="' + esc(item.image) + '" alt="' + esc(item.name) + '"' +
               ' onerror="this.src=\'https://placehold.co/80x80/d0ebff/74c0fc?text=🧸\'">' +
          '<div class="co-item-info">' +
            '<p class="co-item-name">' + esc(item.name) + '</p>' +
            '<p class="co-item-price">' + priceHtml + '</p>' +
            '<p class="co-item-qty">Số lượng: <strong>' + item.qty + '</strong></p>' +
          '</div>' +
          '<p class="co-item-total">' + fmt(lineTotal) + '</p>' +
        '</div>'
      );
    }).join("");
  }

  /* ======================================================
     V. TOTALS
  ====================================================== */

  function calculateTotal() {
    var subtotal = cartItems.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var discountAmt = appliedCoupon ? Math.round(subtotal * appliedCoupon.discount / 100) : 0;
    return { subtotal: subtotal, discountAmt: discountAmt, total: subtotal - discountAmt };
  }

  function updateSummary() {
    var t = calculateTotal();
    if (el("coSubtotal")) el("coSubtotal").textContent = fmt(t.subtotal);
    if (el("coTotal"))    el("coTotal").textContent    = fmt(t.total);

    if (appliedCoupon && t.discountAmt > 0) {
      if (el("coDiscountRow"))   el("coDiscountRow").style.display    = "flex";
      if (el("coDiscountLabel")) el("coDiscountLabel").textContent    = "Giảm (" + appliedCoupon.discount + "%):";
      if (el("coDiscount"))      el("coDiscount").textContent         = "−" + fmt(t.discountAmt);
    } else {
      if (el("coDiscountRow")) el("coDiscountRow").style.display = "none";
    }
  }

  /* ======================================================
     VI. COUPON
  ====================================================== */

  function getCoupons() {
    try { return JSON.parse(localStorage.getItem(COUPONS_KEY) || "[]"); }
    catch (e) { return []; }
  }

  function validateCoupon(code) {
    if (!code || !code.trim()) return { valid: false, msg: "Vui lòng nhập mã giảm giá." };
    var clean   = code.trim().toUpperCase();
    var coupons = getCoupons();
    var found   = coupons.find(function (c) { return c.code.toUpperCase() === clean; });
    if (!found) return { valid: false, msg: "Mã giảm giá không tồn tại." };

    var subtotal = cartItems.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    if (found.minOrder && subtotal < found.minOrder) {
      return { valid: false, msg: "Đơn hàng tối thiểu " + fmt(found.minOrder) + " để dùng mã này." };
    }
    return { valid: true, coupon: found, msg: "✅ Áp dụng thành công! Giảm " + found.discount + "%." };
  }

  function applyCoupon() {
    var input = el("coCouponInput");
    var msgEl = el("coCouponMsg");
    if (!input || !msgEl) return;

    var result = validateCoupon(input.value);
    msgEl.textContent = result.msg;
    msgEl.className   = "co-coupon-msg " + (result.valid ? "success" : "error");

    if (result.valid) {
      appliedCoupon = result.coupon;
      input.disabled = true;
      var btnApply = el("coBtnApplyCoupon");
      if (btnApply) { btnApply.textContent = "✓ Đã áp dụng"; btnApply.disabled = true; }
    } else {
      appliedCoupon = null;
    }
    updateSummary();
  }

  /* ======================================================
     VII. STOCK VALIDATION & DEDUCTION
  ====================================================== */

  function validateStock() {
    var list   = getProductList();
    var errors = [];

    cartItems.forEach(function (item) {
      var p         = list.find(function (x) { return String(x.id) === String(item.id); });
      var available = p ? (p.stock !== undefined ? p.stock : 99) : 99;
      if (available < item.qty) {
        errors.push({ name: item.name, available: available, requested: item.qty });
      }
    });
    return errors;
  }

  function updateStockAfterCheckout() {
    // Lấy danh sách đầy đủ (localStorage hoặc clone từ global)
    var list = getProductList();

    cartItems.forEach(function (item) {
      var idx = list.findIndex(function (p) { return String(p.id) === String(item.id); });
      if (idx !== -1) {
        var curr = list[idx].stock !== undefined ? list[idx].stock : 99;
        var next = Math.max(0, curr - item.qty);
        list[idx].stock  = next;
        list[idx].status = getStockStatus(next);
      }
    });

    // Ghi đè localStorage (tạo entry mới nếu chưa có)
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));

    // Cập nhật mảng toàn cục để các trang khác dùng ngay
    if (typeof products !== "undefined") {
      cartItems.forEach(function (item) {
        var p = products.find(function (x) { return String(x.id) === String(item.id); });
        if (p) {
          var curr = p.stock !== undefined ? p.stock : 99;
          p.stock  = Math.max(0, curr - item.qty);
          p.status = getStockStatus(p.stock);
        }
      });
    }
  }

  /* ======================================================
     VIII. CHECKOUT
  ====================================================== */

  function showCheckoutAlert(msg, type) {
    var old = el("coAlert");
    if (old) old.remove();

    var div = document.createElement("div");
    div.id = "coAlert";
    div.className = "co-alert co-alert-" + type;
    div.textContent = msg;

    var btn = el("coBtnCheckout");
    if (btn && btn.parentNode) btn.parentNode.insertBefore(div, btn);

    setTimeout(function () { if (div.parentNode) div.remove(); }, 6000);
  }

  function checkout() {
    var user = getCurrentUser();
    if (!user) {
      var authOverlay = el("authOverlay");
      if (authOverlay) authOverlay.classList.add("active");
      return;
    }
    if (cartItems.length === 0) return;

    // 1. Kiểm tra tồn kho
    var stockErrors = validateStock();
    if (stockErrors.length > 0) {
      var msg = "Không đủ hàng:\n" + stockErrors.map(function (e) {
        return "• " + e.name + " (còn " + e.available + ", bạn chọn " + e.requested + ")";
      }).join("\n");
      showCheckoutAlert(msg, "error");
      return;
    }

    // 2. Tính tổng tiền
    var totals = calculateTotal();

    // 3. Tạo đơn hàng
    var order = {
      id:         Date.now(),
      userId:     user.id,
      username:   user.username,
      items:      cartItems.map(function (i) {
        return { id: i.id, name: i.name, image: i.image, price: i.price, qty: i.qty };
      }),
      subtotal:   totals.subtotal,
      discountAmt:totals.discountAmt,
      couponCode: appliedCoupon ? appliedCoupon.code    : null,
      couponPct:  appliedCoupon ? appliedCoupon.discount : 0,
      total:      totals.total,
      createdAt:  new Date().toISOString()
    };

    // 4. Lưu đơn hàng
    try {
      var orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      orders.push(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch (e) {}

    // 5. Trừ kho
    updateStockAfterCheckout();

    // 6. Xóa giỏ hàng
    clearCart();

    // 7. Hiển thị biên lai
    showReceipt(order);
  }

  /* ======================================================
     IX. RECEIPT
  ====================================================== */

  function showReceipt(order) {
    if (el("coLayout"))  el("coLayout").style.display  = "none";
    if (el("coTitle"))   el("coTitle").style.display   = "none";
    if (el("coReceipt")) el("coReceipt").style.display = "block";

    var d       = new Date(order.createdAt);
    var dateTxt = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    var timeTxt = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    var itemsHtml = order.items.map(function (item) {
      return (
        '<div class="receipt-row">' +
          '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '"' +
               ' onerror="this.src=\'https://placehold.co/56x56/d0ebff/74c0fc?text=🧸\'">' +
          '<div class="receipt-row-info">' +
            '<span class="receipt-row-name">' + esc(item.name) + '</span>' +
            '<span class="receipt-row-sub">' + fmt(item.price) + ' × ' + item.qty + '</span>' +
          '</div>' +
          '<span class="receipt-row-total">' + fmt(item.price * item.qty) + '</span>' +
        '</div>'
      );
    }).join("");

    var couponHtml = order.couponCode
      ? '<div class="receipt-summary-row discount">' +
            '<span>Mã giảm (' + esc(order.couponCode) + ' −' + order.couponPct + '%):</span>' +
            '<strong>−' + fmt(order.discountAmt) + '</strong>' +
        '</div>'
      : "";

    var bodyEl = el("coReceiptBody");
    if (!bodyEl) return;

    bodyEl.innerHTML =
      '<div class="receipt-meta">' +
        '<div class="receipt-logo">🧸 KidToy Land</div>' +
        '<p>📅 ' + dateTxt + ' lúc ' + timeTxt + '</p>' +
        '<p>👤 ' + esc(order.username) + '</p>' +
        '<p>Mã đơn: <code>#' + order.id + '</code></p>' +
      '</div>' +
      '<div class="receipt-items">' + itemsHtml + '</div>' +
      '<div class="receipt-summary">' +
        '<div class="receipt-summary-row"><span>Tạm tính:</span><strong>' + fmt(order.subtotal) + '</strong></div>' +
        couponHtml +
        '<div class="receipt-summary-divider"></div>' +
        '<div class="receipt-summary-row total"><span>Tổng cộng:</span><strong class="receipt-total">' + fmt(order.total) + '</strong></div>' +
      '</div>' +
      '<p class="receipt-thanks">🎉 Cảm ơn bạn đã mua sắm tại KidToy Land!</p>';

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ======================================================
     X. INIT
  ====================================================== */

  function init() {
    // Nếu chưa đăng nhập → chuyển về trang sản phẩm
    if (!getCurrentUser()) {
      window.location.href = "products.html";
      return;
    }

    loadCartItems();

    if (cartItems.length === 0) {
      if (el("coLayout")) el("coLayout").style.display = "none";
      if (el("coEmpty"))  el("coEmpty").style.display  = "block";
      return;
    }

    renderItems();
    updateSummary();

    // Bind events
    var btnApply    = el("coBtnApplyCoupon");
    var btnCheckout = el("coBtnCheckout");
    var couponInput = el("coCouponInput");

    if (btnApply)    btnApply.addEventListener("click", applyCoupon);
    if (btnCheckout) btnCheckout.addEventListener("click", checkout);
    if (couponInput) couponInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); applyCoupon(); }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
