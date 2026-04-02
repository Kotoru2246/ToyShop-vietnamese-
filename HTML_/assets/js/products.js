/* ====================================================
   KidToy Land - Products Page JavaScript
   Chức năng: tìm kiếm, lọc, sắp xếp, phân trang,
              lưu trạng thái bằng localStorage
   Phụ thuộc: products-data.js (chứa mảng products và
   các hàm getCategoryLabel, getStatusLabel, formatPrice)
   ==================================================== */

// ==================== CẤU HÌNH ====================
const ITEMS_PER_PAGE = 8; // Số sản phẩm mỗi trang
const STORAGE_KEY    = "kidtoy_filters";  // Key localStorage bộ lọc
const PRODUCTS_KEY   = "kidtoy_products"; // Key localStorage danh sách sản phẩm
const COUPONS_KEY    = "kidtoy_coupons";   // Key localStorage mã giảm giá

// ==================== PRODUCTS STORAGE ====================

/**
 * Lấy danh sách sản phẩm từ localStorage.
 * Nếu chưa có → trả về bản sao của mảng gốc từ products-data.js
 */
function getProductList() {
  try {
    var saved = localStorage.getItem(PRODUCTS_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  // Clone mảng gốc để không làm thay đổi biến global
  return products.map(function (p) { return Object.assign({}, p); });
}

/** Lưu danh sách sản phẩm vào localStorage */
function saveProductList(arr) {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(arr));
  } catch (e) {}
}

// ==================== ADMIN CHECK ====================

/** Kiểm tra user đang đăng nhập có phải admin không */
function checkIsAdmin() {
  try {
    var u = JSON.parse(localStorage.getItem("kidtoy_current_user"));
    return !!(u && u.isAdmin);
  } catch (e) { return false; }
}

// ==================== PRODUCT UTILS ====================

/**
 * Tính giá sau giảm
 * @param {number} price    - Giá gốc
 * @param {number} discount - % giảm giá (0-100)
 * @returns {number} Giá sau giảm
 */
function calculateDiscountPrice(price, discount) {
  if (!discount || discount <= 0) return price;
  return Math.round(price * (1 - discount / 100));
}

/**
 * Xác định trạng thái kho hàng từ số lượng tồn
 * stock = 0   → "het_hang" (đỏ)
 * stock < 10  → "sap_het"  (vàng)
 * stock >= 10 → "con_hang" (xanh)
 */
function getStockStatus(stock) {
  if (stock === 0) return "het_hang";
  if (stock < 10)  return "sap_het";
  return "con_hang";
}

/** Toast thông báo cho hành động sản phẩm */
function showProductToast(message) {
  var existing = document.querySelector(".product-toast");
  if (existing) existing.remove();
  var toast = document.createElement("div");
  toast.className = "product-toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  toast.getBoundingClientRect(); // trigger reflow
  toast.classList.add("show");
  setTimeout(function () {
    toast.classList.remove("show");
    setTimeout(function () { toast.remove(); }, 400);
  }, 3000);
}

// ==================== ĐỌC QUERY PARAMS TỪ URL ====================

/**
 * Đọc và phân tích tham số tìm kiếm / lọc từ URL.
 * Ví dụ URL: products.html?search=xe&category=giao_duc
 * Trả về object { search, category } nếu có ít nhất một param,
 * hoặc null nếu URL không có params.
 */
function getQueryParams() {
  // URLSearchParams là API chuẩn, parse query string an toàn
  const params = new URLSearchParams(window.location.search);
  const search   = params.get("search")   || "";
  const category = params.get("category") || "";
  if (search || category) {
    return { search, category };
  }
  return null;
}

/**
 * Hiển thị banner thông báo bộ lọc đang áp dụng.
 * Được gọi sau mỗi lần render() để luôn đồng bộ với state.
 */
function renderFilterNotice() {
  const notice = document.getElementById("filterNotice");
  if (!notice) return;

  const tags = [];
  if (state.search.trim())  tags.push(`🔍 Từ khóa: <strong>"${state.search}"</strong>`);
  if (state.category)       tags.push(`📂 Danh mục: <strong>${getCategoryLabel(state.category)}</strong>`);

  if (tags.length > 0) {
    notice.style.display = "flex";
    notice.innerHTML = `
      <span class="fn-label">🎯 Đang lọc:</span>
      <span class="fn-tags">${tags.join(" &nbsp;+&nbsp; ")}</span>
      <button class="fn-clear" id="fnClearBtn">✕ Xóa bộ lọc</button>
    `;
    // Gắn sự kiện cho nút xóa trong notice
    const btn = document.getElementById("fnClearBtn");
    if (btn) btn.addEventListener("click", resetFilters);
  } else {
    notice.style.display = "none";
    notice.innerHTML = "";
  }
}

// ==================== TRẠNG THÁI ỨNG DỤNG ====================
let state = {
  search: "",
  category: "",
  sort: "default",
  page: 1
};

// ==================== LƯU / ĐỌC localStorage ====================

/**
 * Lưu bộ lọc hiện tại vào localStorage
 */
function saveFilters() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      search:   state.search,
      category: state.category,
      sort:     state.sort
      // Không lưu page để sau reload bắt đầu từ trang 1
    }));
  } catch (e) {
    // localStorage có thể bị chặn ở một số môi trường
  }
}

/**
 * Đọc bộ lọc đã lưu từ localStorage
 */
function loadFilters() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state.search   = parsed.search   || "";
      state.category = parsed.category || "";
      state.sort     = parsed.sort     || "default";
    }
  } catch (e) {}
}

/**
 * Đồng bộ giá trị state vào các DOM input / select
 */
function syncInputs() {
  document.getElementById("searchInput").value   = state.search;
  document.getElementById("categoryFilter").value = state.category;
  document.getElementById("sortSelect").value     = state.sort;
  toggleClearBtn();
}

// ==================== LỌC & SẮP XẾP ====================

/**
 * Áp dụng tất cả bộ lọc + sắp xếp lên mảng products gốc
 * Trả về mảng đã xử lý (không làm thay đổi mảng gốc)
 */
function getFilteredProducts() {
  // Sử dụng getProductList() để lấy dữ liệu từ localStorage (hỗ trợ chỉnh sửa/xóa của admin)
  let result = getProductList();

  // 1. Tìm kiếm theo tên (không phân biệt hoa thường, có dấu)
  if (state.search.trim() !== "") {
    const kw = state.search.trim().toLowerCase();
    result = result.filter(p => p.name.toLowerCase().includes(kw));
  }

  // 2. Lọc theo danh mục
  if (state.category !== "") {
    result = result.filter(p => p.category === state.category);
  }

  // 3. Sắp xếp
  switch (state.sort) {
    case "price_asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "newest":
      result.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case "popular":
      // popular=true lên đầu, sau đó sắp xếp theo ngày giảm dần
      result.sort((a, b) => {
        if (b.popular !== a.popular) return b.popular - a.popular;
        return new Date(b.date) - new Date(a.date);
      });
      break;
    default:
      // Giữ nguyên thứ tự mảng gốc
      break;
  }

  return result;
}

// ==================== RENDER HTML ====================

/**
 * Tạo HTML cho một card sản phẩm
 */
function createProductCard(product) {
  // Badge: mới (7 ngày), hot, sale
  const daysDiff = (new Date() - new Date(product.date)) / (1000 * 60 * 60 * 24);
  let badgeHTML = "";
  if (daysDiff <= 7) {
    badgeHTML += '<span class="badge badge-new">Mới</span>';
  }
  if (product.popular) {
    badgeHTML += '<span class="badge badge-hot">Hot 🔥</span>';
  }
  if (product.discount > 0) {
    badgeHTML += '<span class="badge badge-sale">-' + product.discount + '%</span>';
  }

  // Tính trạng thái từ stock (ưu tiên hơn field status cũ)
  const stock  = product.stock !== undefined ? product.stock :
                 (product.status === "het_hang" ? 0 : 20);
  const status = getStockStatus(stock);
  const isOOS  = status === "het_hang"; // Out Of Stock

  // Giá có hoặc không giảm giá
  let priceHTML;
  if (product.discount > 0) {
    const salePrice = calculateDiscountPrice(product.price, product.discount);
    priceHTML =
      '<div class="price-wrap">' +
        '<span class="price-original">' + formatPrice(product.price) + '</span>' +
        '<span class="price-sale">'     + formatPrice(salePrice)      + '</span>' +
      '</div>';
  } else {
    priceHTML = '<span class="price-normal">' + formatPrice(product.price) + '</span>';
  }

  // Nút xem chi tiết
  const detailBtnHTML = isOOS
    ? '<button class="btn-detail" disabled>Hết hàng</button>'
    : '<a href="product-detail.html?id=' + product.id + '" class="btn-detail">Xem chi tiết →</a>';

  // Nút thêm vào giỏ (disabled nếu hết hàng)
  const cartBtnHTML = !isOOS
    ? '<button class="btn-add-cart" onclick="window.addToCart&&window.addToCart(' + product.id + ')">🛒 Thêm vào giỏ</button>'
    : '';

  // Nút admin (chỉ hiện khi là admin)
  let adminBtnHTML = "";
  if (checkIsAdmin()) {
    adminBtnHTML =
      '<div class="admin-btn-wrap">' +
        '<button class="btn-edit"   onclick="editProduct('   + product.id + ')">✏️ Sửa</button>' +
        '<button class="btn-delete" onclick="deleteProduct(' + product.id + ')">🗑️ Xóa</button>' +
      '</div>';
  }

  return `
    <div class="product-card">
      <div class="card-badges">${badgeHTML}</div>
      <div class="card-img-wrap">
        <img
          class="card-image"
          src="${product.image}"
          alt="${product.name}"
          loading="lazy"
          onerror="this.src='https://placehold.co/400x300/d0ebff/74c0fc?text=KidToy'"
        >
      </div>
      <div class="card-body">
        <span class="card-category">${getCategoryLabel(product.category)}</span>
        <h3 class="card-name">${product.name}</h3>
        ${priceHTML}
        <span class="card-status status-${status}">${getStatusLabel(status)}</span>
        ${detailBtnHTML}
        ${cartBtnHTML}
        ${adminBtnHTML}
      </div>
    </div>
  `;
}

/**
 * Render toàn bộ lưới sản phẩm + phân trang + đếm kết quả
 */
function render() {
  // Cập nhật banner filter notice mỗi lần render
  renderFilterNotice();

  const filtered = getFilteredProducts();
  const total    = filtered.length;

  // Tính chỉ số trang
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  // Đảm bảo page không vượt quá tổng số trang
  if (state.page > totalPages) state.page = totalPages;

  const startIdx = (state.page - 1) * ITEMS_PER_PAGE;
  const endIdx   = startIdx + ITEMS_PER_PAGE;
  const pageItems = filtered.slice(startIdx, endIdx);

  // --- Hiển thị số kết quả ---
  document.getElementById("resultCount").innerHTML =
    total > 0
      ? `Hiển thị <strong>${startIdx + 1}–${Math.min(endIdx, total)}</strong> trong <strong>${total}</strong> sản phẩm`
      : "";

  // --- Lưới sản phẩm ---
  const grid = document.getElementById("productGrid");
  const emptyState = document.getElementById("emptyState");

  if (total === 0) {
    grid.innerHTML = "";
    grid.style.display = "none";
    emptyState.style.display = "block";
    document.getElementById("pagination").innerHTML = "";
    document.getElementById("resultCount").textContent = "";
    return; // renderFilterNotice() đã được gọi ở đầu hàm
  }

  grid.style.display = "grid";
  emptyState.style.display = "none";
  grid.innerHTML = pageItems.map(createProductCard).join("");

  // --- Phân trang ---
  renderPagination(totalPages);
}

/**
 * Render các nút phân trang
 */
function renderPagination(totalPages) {
  const container = document.getElementById("pagination");

  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = "";

  // Nút "Trước"
  html += `<button class="page-btn" id="prevBtn" ${state.page === 1 ? "disabled" : ""} data-page="${state.page - 1}">‹ Trước</button>`;

  // Các nút số trang (hiển thị tối đa 5 trang xung quanh trang hiện tại)
  const delta = 2;
  const left  = Math.max(1, state.page - delta);
  const right = Math.min(totalPages, state.page + delta);

  if (left > 1) {
    html += `<button class="page-btn" data-page="1">1</button>`;
    if (left > 2) html += `<span class="page-btn" style="border:none;cursor:default">…</span>`;
  }

  for (let i = left; i <= right; i++) {
    html += `<button class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
  }

  if (right < totalPages) {
    if (right < totalPages - 1) html += `<span class="page-btn" style="border:none;cursor:default">…</span>`;
    html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
  }

  // Nút "Sau"
  html += `<button class="page-btn" id="nextBtn" ${state.page === totalPages ? "disabled" : ""} data-page="${state.page + 1}">Sau ›</button>`;

  container.innerHTML = html;

  // Gắn sự kiện cho các nút phân trang
  container.querySelectorAll(".page-btn[data-page]").forEach(btn => {
    btn.addEventListener("click", () => {
      const newPage = parseInt(btn.dataset.page);
      if (!isNaN(newPage)) {
        state.page = newPage;
        render();
        // Cuộn lên đầu danh sách
        document.querySelector(".result-bar").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}

// ==================== HIỆN / ẨN NÚT XÓA TÌM KIẾM ====================
function toggleClearBtn() {
  const btn = document.getElementById("clearSearch");
  btn.style.display = state.search.length > 0 ? "block" : "none";
}

// ==================== ĐẶT LẠI BỘ LỌC ====================
function resetFilters() {
  state.search   = "";
  state.category = "";
  state.sort     = "default";
  state.page     = 1;
  syncInputs();
  saveFilters();

  // Nếu URL hiện tại có query string → điều hướng về URL sạch
  // (xóa ?search=... hay ?category=... khỏi address bar)
  if (window.location.search) {
    window.location.href = "products.html";
    return;
  }

  renderFilterNotice();
  render();
}

// ==================== GẮN SỰ KIỆN ====================
function bindEvents() {

  // Tìm kiếm theo tên (debounce 300ms để tránh render liên tục)
  let debounceTimer;
  document.getElementById("searchInput").addEventListener("input", e => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.search = e.target.value;
      state.page = 1;
      toggleClearBtn();
      saveFilters();
      render();
    }, 300);
  });

  // Nút xóa ô tìm kiếm
  document.getElementById("clearSearch").addEventListener("click", () => {
    state.search = "";
    state.page = 1;
    syncInputs();
    saveFilters();
    render();
  });

  // Lọc theo danh mục
  document.getElementById("categoryFilter").addEventListener("change", e => {
    state.category = e.target.value;
    state.page = 1;
    saveFilters();
    render();
  });

  // Sắp xếp
  document.getElementById("sortSelect").addEventListener("change", e => {
    state.sort = e.target.value;
    state.page = 1;
    saveFilters();
    render();
  });

  // Nút đặt lại bộ lọc (toolbar)
  document.getElementById("resetFilters").addEventListener("click", resetFilters);

  // Nút đặt lại bộ lọc (empty state)
  document.getElementById("emptyReset").addEventListener("click", resetFilters);

  // ==================== ADMIN ADD MODAL ====================
  // Dùng kỹ thuật cloneNode để xóa sạch listener của cart.js trước khi gắn handler mới,
  // tránh cả hai handler chạy cùng lúc khi submit form
  var adminFormEl = document.getElementById("adminForm");
  if (adminFormEl) {
    var cleanForm = adminFormEl.cloneNode(true);
    adminFormEl.parentNode.replaceChild(cleanForm, adminFormEl);
    cleanForm.addEventListener("submit", handleAdminAddProduct);
    var adminStockInput = cleanForm.querySelector("#adminProdStock");
    if (adminStockInput) adminStockInput.addEventListener("input", updateAdminStockStatus);
  }

  var adminCloseBtn = document.getElementById("adminClose");
  if (adminCloseBtn) adminCloseBtn.addEventListener("click", closeAdminAddModal);

  var adminOverlay = document.getElementById("adminOverlay");
  if (adminOverlay) adminOverlay.addEventListener("click", function (e) {
    if (e.target === adminOverlay) closeAdminAddModal();
  });

  // ==================== ADMIN EDIT MODAL ====================
  var editCloseBtn = document.getElementById("editClose");
  if (editCloseBtn) editCloseBtn.addEventListener("click", closeEditModal);

  var editOverlay = document.getElementById("editOverlay");
  if (editOverlay) editOverlay.addEventListener("click", function (e) {
    if (e.target === editOverlay) closeEditModal();
  });

  var editForm = document.getElementById("editForm");
  if (editForm) editForm.addEventListener("submit", updateProduct);

  var editStockInput = document.getElementById("editProdStock");
  if (editStockInput) editStockInput.addEventListener("input", updateEditStockStatus);

  // ==================== COUPON MODAL ====================
  var couponClose   = document.getElementById("couponClose");
  var couponOverlay = document.getElementById("couponOverlay");
  var couponForm    = document.getElementById("couponForm");
  if (couponClose)   couponClose.addEventListener("click", closeCouponModal);
  if (couponOverlay) couponOverlay.addEventListener("click", function (e) {
    if (e.target === couponOverlay) closeCouponModal();
  });
  if (couponForm) couponForm.addEventListener("submit", handleCreateCoupon);
}

// ==================== ADMIN CONTROLS ====================

/** Render thanh admin controls (nút Thêm sản phẩm + badge Admin) */
function renderAdminControls() {
  var wrap = document.getElementById("adminControls");
  if (!wrap) return;
  if (checkIsAdmin()) {
    wrap.innerHTML =
      '<div class="admin-controls">' +
        '<span class="admin-badge">👑 Chế độ Admin</span>' +
        '<button class="btn-admin-add" id="btnAdminAdd">➕ Thêm sản phẩm</button>' +
        '<button class="btn-admin-coupon" id="btnAdminCoupon">🎟️ Mã giảm giá</button>' +
      '</div>';
    var btn = document.getElementById("btnAdminAdd");
    if (btn) btn.addEventListener("click", openAdminAddModal);
    var couponBtn = document.getElementById("btnAdminCoupon");
    if (couponBtn) couponBtn.addEventListener("click", openCouponModal);
  } else {
    wrap.innerHTML = "";
  }
}

// ==================== ADMIN ADD PRODUCT ====================

function openAdminAddModal() {
  var overlay = document.getElementById("adminOverlay");
  if (!overlay) return;
  document.getElementById("adminForm").reset();
  var alertEl = document.getElementById("adminAlert");
  if (alertEl) { alertEl.textContent = ""; alertEl.className = "auth-alert"; }
  // Reset stock status display
  var displayEl = document.getElementById("adminStockStatusDisplay");
  if (displayEl) { displayEl.textContent = "✅ Còn hàng"; displayEl.className = "stock-status-display status-con_hang"; }
  overlay.classList.add("active");
}

function closeAdminAddModal() {
  var overlay = document.getElementById("adminOverlay");
  if (overlay) overlay.classList.remove("active");
}

/** Cập nhật hiển thị trạng thái kho trong form thêm mới */
function updateAdminStockStatus() {
  var stockEl    = document.getElementById("adminProdStock");
  var displayEl  = document.getElementById("adminStockStatusDisplay");
  if (!stockEl || !displayEl) return;
  var stock = parseInt(stockEl.value) || 0;
  var s     = getStockStatus(stock);
  displayEl.textContent = getStatusLabel(s);
  displayEl.className   = "stock-status-display status-" + s;
}

/** Xử lý submit form thêm sản phẩm mới */
function handleAdminAddProduct(e) {
  e.preventDefault();
  var nameEl     = document.getElementById("adminProdName");
  var priceEl    = document.getElementById("adminProdPrice");
  var discountEl = document.getElementById("adminProdDiscount");
  var catEl      = document.getElementById("adminProdCat");
  var imgEl      = document.getElementById("adminProdImg");
  var descEl     = document.getElementById("adminProdDesc");
  var stockEl    = document.getElementById("adminProdStock");
  var alertEl    = document.getElementById("adminAlert");

  // Xóa lỗi cũ
  ["adminNameErr", "adminPriceErr", "adminCatErr", "adminStockErr"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) { el.textContent = ""; el.classList.remove("show"); }
  });
  if (alertEl) { alertEl.textContent = ""; alertEl.className = "auth-alert"; }

  var name     = nameEl  ? nameEl.value.trim()                     : "";
  var price    = priceEl ? parseInt(priceEl.value)                 : 0;
  var discount = discountEl ? (parseInt(discountEl.value) || 0)    : 0;
  var cat      = catEl  ? catEl.value                              : "";
  var img      = imgEl  ? imgEl.value.trim()                       : "";
  var desc     = descEl ? descEl.value.trim()                      : "";
  var stock    = stockEl ? (parseInt(stockEl.value) || 0)          : 0;

  // Validation
  var valid = true;
  if (!name) {
    var ne = document.getElementById("adminNameErr");
    if (ne) { ne.textContent = "Vui lòng nhập tên sản phẩm."; ne.classList.add("show"); }
    valid = false;
  }
  if (!price || price < 1) {
    var pe = document.getElementById("adminPriceErr");
    if (pe) { pe.textContent = "Vui lòng nhập giá hợp lệ."; pe.classList.add("show"); }
    valid = false;
  }
  if (!cat) {
    var ce = document.getElementById("adminCatErr");
    if (ce) { ce.textContent = "Vui lòng chọn danh mục."; ce.classList.add("show"); }
    valid = false;
  }
  if (!valid) return;

  var list  = getProductList();
  var maxId = list.reduce(function (m, p) { return Math.max(m, p.id); }, 0);

  var newProduct = {
    id:          maxId + 1,
    name:        name,
    category:    cat,
    price:       price,
    discount:    discount,
    stock:       stock,
    status:      getStockStatus(stock), // Tự động tính từ stock
    date:        new Date().toISOString().split("T")[0],
    popular:     false,
    image:       img || "https://placehold.co/400x300/d0ebff/74c0fc?text=KidToy",
    description: desc
  };

  list.push(newProduct);
  saveProductList(list);
  closeAdminAddModal();
  render();
  showProductToast("✅ Thêm sản phẩm thành công!");
}

// ==================== XÓA SẢN PHẨM ====================

/**
 * Xóa sản phẩm theo id
 * @param {number} id
 */
function deleteProduct(id) {
  if (!confirm("Bạn có chắc muốn xóa sản phẩm này không?")) return;
  var list    = getProductList();
  var newList = list.filter(function (p) { return p.id !== id; });
  saveProductList(newList);
  render();
  showProductToast("🗑️ Xóa sản phẩm thành công!");
}

// ==================== SỬA SẢN PHẨM ====================

/**
 * Mở modal sửa sản phẩm, fill sẵn dữ liệu cũ
 * @param {number} id
 */
function editProduct(id) {
  var list    = getProductList();
  var product = list.find(function (p) { return p.id === id; });
  if (!product) return;

  // Fill dữ liệu vào form
  document.getElementById("editProdId").value       = product.id;
  document.getElementById("editProdName").value     = product.name        || "";
  document.getElementById("editProdPrice").value    = product.price       || "";
  document.getElementById("editProdDiscount").value = product.discount    || 0;
  document.getElementById("editProdStock").value    = product.stock !== undefined ? product.stock : 20;
  document.getElementById("editProdCat").value      = product.category    || "";
  document.getElementById("editProdImg").value      = product.image       || "";
  document.getElementById("editProdDesc").value     = product.description || "";

  // Xóa lỗi cũ
  ["editNameErr", "editPriceErr", "editCatErr", "editStockErr"].forEach(function (errId) {
    var el = document.getElementById(errId);
    if (el) { el.textContent = ""; el.classList.remove("show"); }
  });
  var alertEl = document.getElementById("editAlert");
  if (alertEl) { alertEl.textContent = ""; alertEl.className = "auth-alert"; }

  // Cập nhật hiển thị trạng thái tồn kho
  updateEditStockStatus();

  // Mở modal
  document.getElementById("editOverlay").classList.add("active");
}

function closeEditModal() {
  var overlay = document.getElementById("editOverlay");
  if (overlay) overlay.classList.remove("active");
}

/** Cập nhật hiển thị trạng thái kho trong form sửa */
function updateEditStockStatus() {
  var stockEl   = document.getElementById("editProdStock");
  var displayEl = document.getElementById("editStockStatus");
  if (!stockEl || !displayEl) return;
  var stock = parseInt(stockEl.value) || 0;
  var s     = getStockStatus(stock);
  displayEl.textContent = getStatusLabel(s);
  displayEl.className   = "stock-status-display status-" + s;
}

/**
 * Lưu thay đổi khi submit form sửa sản phẩm
 */
function updateProduct(e) {
  e.preventDefault();
  var id       = parseInt(document.getElementById("editProdId").value);
  var name     = document.getElementById("editProdName").value.trim();
  var price    = parseInt(document.getElementById("editProdPrice").value);
  var discount = parseInt(document.getElementById("editProdDiscount").value) || 0;
  var stock    = parseInt(document.getElementById("editProdStock").value)    || 0;
  var cat      = document.getElementById("editProdCat").value;
  var img      = document.getElementById("editProdImg").value.trim();
  var desc     = document.getElementById("editProdDesc").value.trim();

  // Xóa lỗi cũ
  ["editNameErr", "editPriceErr", "editCatErr"].forEach(function (errId) {
    var el = document.getElementById(errId);
    if (el) { el.textContent = ""; el.classList.remove("show"); }
  });

  // Validation
  var valid = true;
  if (!name) {
    var ne = document.getElementById("editNameErr");
    if (ne) { ne.textContent = "Vui lòng nhập tên."; ne.classList.add("show"); }
    valid = false;
  }
  if (!price || price < 1) {
    var pe = document.getElementById("editPriceErr");
    if (pe) { pe.textContent = "Giá không hợp lệ."; pe.classList.add("show"); }
    valid = false;
  }
  if (!cat) {
    var ce = document.getElementById("editCatErr");
    if (ce) { ce.textContent = "Vui lòng chọn danh mục."; ce.classList.add("show"); }
    valid = false;
  }
  if (!valid) return;

  var list = getProductList();
  var idx  = list.findIndex(function (p) { return p.id === id; });
  if (idx === -1) return;

  // Cập nhật sản phẩm (giữ các trường không đổi như date, popular)
  list[idx] = Object.assign({}, list[idx], {
    name:        name,
    price:       price,
    discount:    discount,
    stock:       stock,
    status:      getStockStatus(stock), // Tự động tính trạng thái từ stock
    category:    cat,
    image:       img || list[idx].image,
    description: desc
  });

  saveProductList(list);
  closeEditModal();
  render();
  showProductToast("✅ Cập nhật sản phẩm thành công!");
}

// ==================== COUPON MANAGEMENT ====================

function getCoupons() {
  try { return JSON.parse(localStorage.getItem(COUPONS_KEY) || "[]"); }
  catch (e) { return []; }
}

function saveCoupons(list) {
  localStorage.setItem(COUPONS_KEY, JSON.stringify(list));
}

function openCouponModal() {
  renderCouponList();
  var overlay = document.getElementById("couponOverlay");
  if (overlay) overlay.classList.add("active");
}

function closeCouponModal() {
  var overlay = document.getElementById("couponOverlay");
  if (overlay) overlay.classList.remove("active");
}

function renderCouponList() {
  var list      = getCoupons();
  var container = document.getElementById("couponList");
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = '<p class="coupon-empty">Chưa có mã giảm giá nào.</p>';
    return;
  }

  container.innerHTML = list.map(function (c, idx) {
    var minTxt = c.minOrder ? ' · Đơn tối thiểu ' + Number(c.minOrder).toLocaleString("vi-VN") + '₫' : '';
    return (
      '<div class="coupon-item">' +
        '<div class="coupon-info">' +
          '<span class="coupon-code">' + c.code + '</span>' +
          '<span class="coupon-detail">Giảm <strong>' + c.discount + '%</strong>' + minTxt + '</span>' +
        '</div>' +
        '<button class="coupon-delete-btn" onclick="deleteCoupon(' + idx + ')" title="Xóa">🗑️</button>' +
      '</div>'
    );
  }).join("");
}

function handleCreateCoupon(e) {
  e.preventDefault();
  var codeEl    = document.getElementById("couponCode");
  var discEl    = document.getElementById("couponDiscount");
  var minEl     = document.getElementById("couponMinOrder");
  var alertEl   = document.getElementById("couponAlert");

  var code     = codeEl ? codeEl.value.trim().toUpperCase() : "";
  var discount = discEl ? parseInt(discEl.value, 10) : 0;
  var minOrder = minEl  ? (parseInt(minEl.value, 10) || 0) : 0;

  if (alertEl) { alertEl.textContent = ""; alertEl.className = "auth-alert"; }

  if (!code) {
    if (alertEl) { alertEl.textContent = "Vui lòng nhập mã code."; alertEl.className = "auth-alert"; }
    return;
  }
  if (!/^[A-Z0-9]{3,20}$/.test(code)) {
    if (alertEl) { alertEl.textContent = "Mã chỉ gồm chữ IN HOA và số, 3–20 ký tự."; alertEl.className = "auth-alert"; }
    return;
  }
  if (!discount || discount < 1 || discount > 100) {
    if (alertEl) { alertEl.textContent = "Phần trăm giảm phải từ 1 đến 100."; alertEl.className = "auth-alert"; }
    return;
  }

  var list = getCoupons();
  if (list.some(function (c) { return c.code === code; })) {
    if (alertEl) { alertEl.textContent = "Mã " + code + " đã tồn tại."; alertEl.className = "auth-alert"; }
    return;
  }

  list.push({ code: code, discount: discount, minOrder: minOrder, createdAt: new Date().toISOString() });
  saveCoupons(list);

  if (codeEl) codeEl.value = "";
  if (discEl) discEl.value = "";
  if (minEl)  minEl.value  = "0";
  if (alertEl) { alertEl.textContent = "✅ Tạo mã thành công!"; alertEl.className = "auth-alert success"; }
  setTimeout(function () {
    if (alertEl) { alertEl.textContent = ""; alertEl.className = "auth-alert"; }
  }, 2000);

  renderCouponList();
  showProductToast("✅ Đã tạo mã " + code + "!");
}

window.deleteCoupon = function (idx) {
  if (!confirm("Xóa mã giảm giá này?")) return;
  var list = getCoupons();
  list.splice(idx, 1);
  saveCoupons(list);
  renderCouponList();
  showProductToast("🗑️ Đã xóa mã giảm giá!");
};

// ==================== KHỞI ĐỘNG ====================
function init() {
  // 1. Ưu tiên đọc params từ URL (khi người dùng điều hướng từ index.html)
  //    Nếu không có URL params → đọc từ localStorage như cũ
  const urlParams = getQueryParams();
  if (urlParams) {
    // URL params được ưu tiên → ghi đè mọi giá trị localStorage
    state.search   = urlParams.search;
    state.category = urlParams.category;
    state.sort     = "default";
    state.page     = 1;
    saveFilters(); // Đồng bộ vào localStorage
  } else {
    loadFilters(); // Không có URL params → dùng localStorage
  }

  // 2. Đồng bộ giá trị state vào input / select
  syncInputs();

  // 3. Gắn sự kiện người dùng
  bindEvents();

  // 4. Render khu vực admin (nút Thêm / badge Admin)
  renderAdminControls();

  // 5. Render lần đầu (bao gồm cả renderFilterNotice)
  render();

  // 6. Lắng nghe thay đổi trạng thái đăng nhập để cập nhật admin controls
  document.addEventListener("authStateChanged", function () {
    renderAdminControls();
    render(); // Re-render để hiện/ẩn nút Sửa/Xóa trên card
  });
}

// Chờ toàn bộ HTML (kể cả các modal ở cuối body) được parse xong
// rồi mới chạy init() — đảm bảo bindEvents() tìm được adminForm, editForm
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
