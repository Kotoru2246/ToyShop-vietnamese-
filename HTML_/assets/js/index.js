/* ====================================================
   KidToy Land - index.js
   Xử lý điều hướng từ trang chủ sang trang sản phẩm
   ==================================================== */

(function () {

  var searchInput = document.getElementById("homeSearchInput");
  var searchBtn   = document.getElementById("homeSearchBtn");

  /**
   * Chuyển sang products.html với từ khóa tìm kiếm dạng query string.
   * Ví dụ: products.html?search=xe+lego
   * Nếu ô tìm kiếm trống → chuyển sang products.html (không filter)
   */
  function goSearch() {
    var kw = searchInput ? searchInput.value.trim() : "";
    if (kw !== "") {
      // encodeURIComponent đảm bảo ký tự đặc biệt & tiếng Việt được mã hóa đúng
      window.location.href = "products.html?search=" + encodeURIComponent(kw);
    } else {
      window.location.href = "products.html";
    }
  }

  // Bấm nút tìm kiếm
  if (searchBtn) {
    searchBtn.addEventListener("click", goSearch);
  }

  // Nhấn Enter trong ô tìm kiếm
  if (searchInput) {
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") goSearch();
    });
  }

})();
