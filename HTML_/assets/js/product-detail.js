/* ====================================================
   KidToy Land - Product Detail Page JavaScript
   Phụ thuộc: products-data.js (chứa mảng products và
   các hàm getCategoryLabel, getStatusLabel, formatPrice)
   ==================================================== */

(function init() {
  var params = new URLSearchParams(window.location.search);
  var id = parseInt(params.get("id"));

  if (!id || isNaN(id)) {
    showNotFound();
    return;
  }

  var product = products.find(function(p) { return p.id === id; });

  if (!product) {
    showNotFound();
    return;
  }

  renderDetail(product);
  renderRelated(product);

  // Cập nhật title và breadcrumb
  document.title = product.name + " - KidToy Land";
  document.getElementById("breadcrumbName").textContent = product.name;
})();

/**
 * Hiển thị trạng thái "Không tìm thấy"
 */
function showNotFound() {
  document.getElementById("productDetail").style.display = "none";
  document.getElementById("notFound").style.display = "block";
}

/**
 * Render chi tiết sản phẩm
 */
function renderDetail(product) {
  // Badge
  var daysDiff = (new Date() - new Date(product.date)) / (1000 * 60 * 60 * 24);
  var badgeHTML = "";
  if (daysDiff <= 7)    badgeHTML += '<span class="badge badge-new">Mới</span>';
  if (product.popular)  badgeHTML += '<span class="badge badge-hot">Hot 🔥</span>';

  // Kiểm tra hết hàng: ưu tiên field stock (sản phẩm admin mới), fallback status cũ
  var outOfStock = (product.stock !== undefined) ? product.stock === 0 : product.status === "het_hang";
  var disabled   = outOfStock ? "disabled" : "";
  var cartText   = outOfStock ? "Hết hàng" : "🛒 Thêm vào giỏ hàng";

  // Tính status để hiển thị badge (dùng field status có sẵn hoặc tính từ stock)
  var displayStatus = product.status || (outOfStock ? "het_hang" : "con_hang");

  var html = '\
    <div class="detail-wrap">\
      <div class="detail-image-col">\
        <div class="detail-badges">' + badgeHTML + '</div>\
        <img\
          class="detail-image"\
          src="' + product.image + '"\
          alt="' + product.name + '"\
          onerror="this.src=\'https://placehold.co/600x420/d0ebff/74c0fc?text=KidToy\'"\
        >\
      </div>\
      <div class="detail-info-col">\
        <span class="detail-category">' + getCategoryLabel(product.category) + '</span>\
        <h1 class="detail-name">' + product.name + '</h1>\
        <span class="detail-price">' + formatPrice(product.price) + '</span>\
        <span class="detail-status status-' + displayStatus + '">' + getStatusLabel(displayStatus) + '</span>\
        <p class="detail-desc-title">📝 Mô tả sản phẩm</p>\
        <p class="detail-desc">' + (product.description || "Chưa có mô tả cho sản phẩm này.") + '</p>\
        <div class="detail-actions">\
          <button class="btn-cart" ' + disabled + (disabled ? '' : ' onclick="window.addToCart&&window.addToCart(' + product.id + ')"') + '>' + cartText + '</button>\
          <a href="products.html" class="btn-back">← Quay lại danh sách</a>\
        </div>\
      </div>\
    </div>';

  document.getElementById("productDetail").innerHTML = html;
}

/**
 * Render sản phẩm liên quan (cùng danh mục, loại bỏ sản phẩm hiện tại, tối đa 4)
 */
function renderRelated(currentProduct) {
  var related = products.filter(function(p) {
    return p.category === currentProduct.category && p.id !== currentProduct.id;
  }).slice(0, 4);

  if (related.length === 0) return;

  var section = document.getElementById("relatedSection");
  var grid    = document.getElementById("relatedGrid");

  var html = related.map(function(p) {
    var daysDiff = (new Date() - new Date(p.date)) / (1000 * 60 * 60 * 24);
    var badges = "";
    if (daysDiff <= 7)  badges += '<span class="badge badge-new">Mới</span>';
    if (p.popular)      badges += '<span class="badge badge-hot">Hot 🔥</span>';

    return '\
      <div class="related-card">\
        <div class="rc-badges">' + badges + '</div>\
        <div class="rc-img-wrap">\
          <img\
            class="rc-image"\
            src="' + p.image + '"\
            alt="' + p.name + '"\
            loading="lazy"\
            onerror="this.src=\'https://placehold.co/400x300/d0ebff/74c0fc?text=KidToy\'"\
          >\
        </div>\
        <div class="rc-body">\
          <span class="rc-category">' + getCategoryLabel(p.category) + '</span>\
          <h3 class="rc-name">' + p.name + '</h3>\
          <span class="rc-price">' + formatPrice(p.price) + '</span>\
          <a href="product-detail.html?id=' + p.id + '" class="rc-link">Xem chi tiết →</a>\
        </div>\
      </div>';
  }).join("");

  grid.innerHTML = html;
  section.style.display = "block";
}
