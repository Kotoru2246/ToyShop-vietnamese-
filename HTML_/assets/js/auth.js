/* ====================================================
   KidToy Land - Auth JavaScript
   Chức năng: Đăng ký / Đăng nhập / Đăng xuất
   Lưu trạng thái: localStorage (không cần backend)
   Dùng chung cho tất cả các trang
   ==================================================== */

(function () {
  "use strict";

  /* ======================================================
     CONSTANTS & STORAGE KEYS
  ====================================================== */
  var USERS_KEY   = "kidtoy_users";      // Mảng users đã đăng ký
  var SESSION_KEY = "kidtoy_current_user"; // User đang đăng nhập

  /* ======================================================
     STORAGE HELPERS
  ====================================================== */

  /** Đọc danh sách users từ localStorage */
  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  /** Lưu danh sách users vào localStorage */
  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  /** Đọc user hiện tại đang đăng nhập */
  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch (e) {
      return null;
    }
  }

  /** Lưu user hiện tại vào localStorage */
  function setCurrentUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  /** Xóa user hiện tại (đăng xuất) */
  function clearCurrentUser() {
    localStorage.removeItem(SESSION_KEY);
  }

  /* ======================================================
     DOM HELPERS
  ====================================================== */

  /** Lấy phần tử DOM theo id, trả về null nếu không có */
  function el(id) {
    return document.getElementById(id);
  }

  /** Hiển thị thông báo lỗi/thành công trên form */
  function showAlert(alertEl, message, type) {
    alertEl.textContent = message;
    alertEl.className   = "auth-alert " + type;
  }

  /** Ẩn alert */
  function hideAlert(alertEl) {
    alertEl.className = "auth-alert";
    alertEl.textContent = "";
  }

  /** Đánh dấu input lỗi và hiển thị thông báo */
  function setFieldError(input, msgEl, message) {
    input.classList.add("error");
    if (msgEl) {
      msgEl.textContent = message;
      msgEl.classList.add("show");
    }
  }

  /** Xóa lỗi input */
  function clearFieldError(input, msgEl) {
    input.classList.remove("error");
    if (msgEl) {
      msgEl.textContent = "";
      msgEl.classList.remove("show");
    }
  }

  /** Xóa tất cả lỗi trong form */
  function clearFormErrors(formEl) {
    formEl.querySelectorAll(".auth-input.error").forEach(function (inp) {
      inp.classList.remove("error");
    });
    formEl.querySelectorAll(".auth-error-msg.show").forEach(function (msg) {
      msg.textContent = "";
      msg.classList.remove("show");
    });
  }

  /* ======================================================
     MODAL CONTROL
  ====================================================== */
  var overlay = el("authOverlay");
  var modal   = el("authModal");

  function openModal(showRegister) {
    if (!overlay || !modal) return;
    // Reset cả 2 form trước khi mở
    resetForms();
    if (showRegister) {
      modal.classList.add("show-register");
    } else {
      modal.classList.remove("show-register");
    }
    overlay.classList.add("active");
    // Focus vào input đầu tiên của form đang hiển thị
    setTimeout(function () {
      var activeForm = modal.classList.contains("show-register")
        ? el("regUsername")
        : el("loginUsername");
      if (activeForm) activeForm.focus();
    }, 120);
  }

  function closeModal() {
    if (!overlay) return;
    overlay.classList.remove("active");
  }

  /** Xóa dữ liệu và lỗi của cả 2 form */
  function resetForms() {
    var loginForm = el("authLoginForm");
    var regForm   = el("authRegForm");
    if (loginForm) {
      loginForm.reset();
      clearFormErrors(loginForm);
      hideAlert(el("loginAlert"));
    }
    if (regForm) {
      regForm.reset();
      clearFormErrors(regForm);
      hideAlert(el("regAlert"));
    }
  }

  /* ======================================================
     UI UPDATE — Header auth area
  ====================================================== */

  /**
   * Cập nhật khu vực auth trên header.
   * Hiển thị nút "Đăng nhập" hoặc avatar + tên + nút logout.
   */
  function updateAuthUI() {
    var area = el("authArea");
    if (!area) return;

    var user = getCurrentUser();

    if (user) {
      // Lấy chữ cái đầu của username làm avatar
      var initial = (user.username || "U").charAt(0).toUpperCase();
      area.innerHTML =
        '<div class="user-info">' +
          '<button class="btn-cart-icon" id="cartIconBtn"' +
              ' onclick="if(window.openCartModal)window.openCartModal()"' +
              ' title="Giỏ hàng">🛒' +
            '<span class="cart-badge" id="cartBadge" style="display:none">0</span>' +
          '</button>' +
          '<div class="user-avatar">' + initial + '</div>' +
          '<span class="user-greeting">Xin chào, ' + escapeHtml(user.username) + '</span>' +
          '<button class="btn-logout" id="btnLogout">Đăng xuất</button>' +
        '</div>';
      // Gắn sự kiện đăng xuất
      var logoutBtn = el("btnLogout");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
      }
    } else {
      area.innerHTML =
        '<button class="btn-login" id="btnOpenLogin">Đăng nhập</button>';
      var loginBtn = el("btnOpenLogin");
      if (loginBtn) {
        loginBtn.addEventListener("click", function () { openModal(false); });
      }
    }

    // Thông báo cho cart.js (và các module khác) về thay đổi auth
    document.dispatchEvent(new CustomEvent("authStateChanged", { detail: getCurrentUser() }));
    if (window.cartUpdateBadge) window.cartUpdateBadge();
  }

  /** Escape HTML để tránh XSS khi hiển thị dữ liệu từ user */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ======================================================
     VALIDATION HELPERS
  ====================================================== */

  /** Kiểm tra email hợp lệ */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  }

  /** Kiểm tra username hợp lệ (3-20 ký tự, chữ/số/gạch dưới) */
  function isValidUsername(username) {
    return /^[a-zA-Z0-9_]{3,20}$/.test(username.trim());
  }

  /* ======================================================
     ĐĂNG NHẬP (Login)
  ====================================================== */
  function handleLogin(e) {
    e.preventDefault();

    var usernameEl = el("loginUsername");
    var passwordEl = el("loginPassword");
    var alertEl    = el("loginAlert");
    var form       = el("authLoginForm");

    clearFormErrors(form);
    hideAlert(alertEl);

    var username = usernameEl.value.trim();
    var password = passwordEl.value;

    var valid = true;

    // Validation: không để trống
    if (!username) {
      setFieldError(usernameEl, el("loginUsernameErr"), "Vui lòng nhập username hoặc email.");
      valid = false;
    }
    if (!password) {
      setFieldError(passwordEl, el("loginPasswordErr"), "Vui lòng nhập mật khẩu.");
      valid = false;
    }
    if (!valid) return;

    // ── Tài khoản admin đặc biệt (hardcoded) ──────────────────────────────
    if (username === "admin123" && password === "123456") {
      var adminUser = { id: 0, username: "admin123", email: "admin@kidtoy.vn", isAdmin: true };
      setCurrentUser(adminUser);
      closeModal();
      updateAuthUI();
      showToast("👑 Xin chào, Admin! Đăng nhập thành công.");
      return;
    }

    // Kiểm tra trong danh sách users
    var users = getUsers();
    var found = users.find(function (u) {
      return (u.username === username || u.email === username) && u.password === password;
    });

    if (!found) {
      showAlert(alertEl, "❌ Sai username/email hoặc mật khẩu. Vui lòng thử lại.", "error");
      passwordEl.value = "";
      passwordEl.focus();
      return;
    }

    // Đăng nhập thành công
    var sessionUser = { id: found.id, username: found.username, email: found.email };
    setCurrentUser(sessionUser);
    closeModal();
    updateAuthUI();

    // Thông báo nhỏ "chào mừng"
    showToast("👋 Xin chào, " + found.username + "! Đăng nhập thành công.");
  }

  /* ======================================================
     HÀM TIỆN ÍCH PUBLIC — Kiểm tra admin
  ====================================================== */

  /** Kiểm tra user đang đăng nhập có phải admin không (dùng được từ file khác) */
  window.isAdmin = function () {
    return !!(getCurrentUser() && getCurrentUser().isAdmin);
  };

  /* ======================================================
     ĐĂNG KÝ (Register)
  ====================================================== */
  function handleRegister(e) {
    e.preventDefault();

    var usernameEl  = el("regUsername");
    var emailEl     = el("regEmail");
    var passwordEl  = el("regPassword");
    var confirmEl   = el("regConfirm");
    var alertEl     = el("regAlert");
    var form        = el("authRegForm");

    clearFormErrors(form);
    hideAlert(alertEl);

    var username = usernameEl.value.trim();
    var email    = emailEl.value.trim();
    var password = passwordEl.value;
    var confirm  = confirmEl.value;

    var valid = true;

    // Validation: username
    if (!username) {
      setFieldError(usernameEl, el("regUsernameErr"), "Vui lòng nhập username.");
      valid = false;
    } else if (!isValidUsername(username)) {
      setFieldError(usernameEl, el("regUsernameErr"), "Username 3-20 ký tự, chỉ dùng chữ, số, gạch dưới.");
      valid = false;
    }

    // Validation: email
    if (!email) {
      setFieldError(emailEl, el("regEmailErr"), "Vui lòng nhập email.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setFieldError(emailEl, el("regEmailErr"), "Email không hợp lệ.");
      valid = false;
    }

    // Validation: password
    if (!password) {
      setFieldError(passwordEl, el("regPasswordErr"), "Vui lòng nhập mật khẩu.");
      valid = false;
    } else if (password.length < 6) {
      setFieldError(passwordEl, el("regPasswordErr"), "Mật khẩu phải có ít nhất 6 ký tự.");
      valid = false;
    }

    // Validation: confirm password
    if (!confirm) {
      setFieldError(confirmEl, el("regConfirmErr"), "Vui lòng xác nhận mật khẩu.");
      valid = false;
    } else if (password && confirm !== password) {
      setFieldError(confirmEl, el("regConfirmErr"), "Mật khẩu xác nhận không khớp.");
      valid = false;
    }

    if (!valid) return;

    // Kiểm tra trùng username hoặc email
    var users = getUsers();
    var dupUser  = users.find(function (u) { return u.username === username; });
    var dupEmail = users.find(function (u) { return u.email === email; });

    if (dupUser) {
      setFieldError(usernameEl, el("regUsernameErr"), "Username này đã được sử dụng.");
      return;
    }
    if (dupEmail) {
      setFieldError(emailEl, el("regEmailErr"), "Email này đã được đăng ký.");
      return;
    }

    // Tạo user mới
    var newUser = {
      id:        Date.now(),
      username:  username,
      email:     email,
      password:  password,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    // Hiển thị thông báo thành công và chuyển sang form đăng nhập
    showAlert(alertEl, "✅ Đăng ký thành công! Đang chuyển sang đăng nhập...", "success");

    // Sau 1.5s chuyển sang form đăng nhập và điền sẵn username
    setTimeout(function () {
      modal.classList.remove("show-register");
      clearFormErrors(form);
      hideAlert(alertEl);
      el("authRegForm").reset();

      // Điền sẵn username vào form đăng nhập
      var loginUsernameEl = el("loginUsername");
      if (loginUsernameEl) loginUsernameEl.value = username;
      hideAlert(el("loginAlert"));
    }, 1500);
  }

  /* ======================================================
     ĐĂNG XUẤT (Logout)
  ====================================================== */
  function logout() {
    clearCurrentUser();
    updateAuthUI();
    showToast("👋 Bạn đã đăng xuất thành công.");
  }

  /* ======================================================
     TOAST NOTIFICATION (thông báo nhỏ góc màn hình)
  ====================================================== */
  function showToast(message) {
    // Xóa toast cũ nếu có
    var existing = document.querySelector(".auth-toast");
    if (existing) existing.remove();

    var toast = document.createElement("div");
    toast.className = "auth-toast";
    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger reflow để animation chạy
    toast.getBoundingClientRect();
    toast.classList.add("show");

    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.remove(); }, 400);
    }, 3000);
  }

  /* ======================================================
     KHỞI TẠO — Gắn sự kiện khi DOM sẵn sàng
  ====================================================== */
  function init() {
    // Cập nhật UI ngay khi tải trang (khôi phục trạng thái đăng nhập)
    updateAuthUI();

    // Đóng modal khi click overlay (bên ngoài modal)
    if (overlay) {
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closeModal();
      });
    }

    // Nút đóng (X)
    var closeBtn = el("authClose");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeModal);
    }

    // Phím Escape đóng modal
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
    });

    // Submit form đăng nhập
    var loginForm = el("authLoginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", handleLogin);
    }

    // Submit form đăng ký
    var regForm = el("authRegForm");
    if (regForm) {
      regForm.addEventListener("submit", handleRegister);
    }

    // Link chuyển sang form đăng ký
    var toRegLink = el("toRegister");
    if (toRegLink) {
      toRegLink.addEventListener("click", function (e) {
        e.preventDefault();
        var rf = el("authRegForm");
        var lf = el("authLoginForm");
        if (rf) { rf.reset(); clearFormErrors(rf); hideAlert(el("regAlert")); }
        if (lf) { clearFormErrors(lf); hideAlert(el("loginAlert")); }
        modal.classList.add("show-register");
        setTimeout(function () { var u = el("regUsername"); if (u) u.focus(); }, 80);
      });
    }

    // Link chuyển sang form đăng nhập
    var toLoginLink = el("toLogin");
    if (toLoginLink) {
      toLoginLink.addEventListener("click", function (e) {
        e.preventDefault();
        var rf = el("authRegForm");
        var lf = el("authLoginForm");
        if (rf) { rf.reset(); clearFormErrors(rf); hideAlert(el("regAlert")); }
        if (lf) { clearFormErrors(lf); hideAlert(el("loginAlert")); }
        modal.classList.remove("show-register");
        setTimeout(function () { var u = el("loginUsername"); if (u) u.focus(); }, 80);
      });
    }

    // Xóa lỗi khi user gõ lại vào input
    document.querySelectorAll(".auth-input").forEach(function (input) {
      input.addEventListener("input", function () {
        input.classList.remove("error");
        var errId = input.dataset.err;
        if (errId) {
          var errEl = el(errId);
          if (errEl) { errEl.textContent = ""; errEl.classList.remove("show"); }
        }
      });
    });
  }

  // Chạy init sau khi DOM load xong
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();

/* ======================================================
   TOAST STYLES (chèn vào <head> bằng JS để tránh phụ thuộc file)
====================================================== */
(function injectToastStyle() {
  var style = document.createElement("style");
  style.textContent =
    ".auth-toast{" +
      "position:fixed;" +
      "bottom:28px;" +
      "left:50%;" +
      "transform:translateX(-50%) translateY(20px);" +
      "background:#2d3436;" +
      "color:#fff;" +
      "padding:12px 26px;" +
      "border-radius:30px;" +
      "font-size:.9rem;" +
      "font-weight:600;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.22);" +
      "z-index:9999;" +
      "opacity:0;" +
      "transition:opacity .35s ease,transform .35s ease;" +
      "pointer-events:none;" +
      "white-space:nowrap;" +
    "}" +
    ".auth-toast.show{" +
      "opacity:1;" +
      "transform:translateX(-50%) translateY(0);" +
    "}";
  document.head.appendChild(style);
}());
