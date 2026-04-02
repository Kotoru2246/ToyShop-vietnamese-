/* ====================================================
   KidToy Land - Mobile JS
   - Inject bottom navigation bar
   - Highlight active tab
   - Cart badge trên bottom nav
   - Nút giỏ hàng / tài khoản trong bottom nav
   - Hamburger fallback cho Firefox cũ
   ==================================================== */
(function () {
    'use strict';

    var SESSION_KEY = 'kidtoy_current_user';
    var CART_PREFIX  = 'kidtoy_cart_';

    /* ================================================================
       HELPERS
    ================================================================ */

    /** Lấy thông tin user đang đăng nhập (hoặc null) */
    function getCurrentUser() {
        try {
            var raw = localStorage.getItem(SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    /** Đếm tổng số lượng sản phẩm trong giỏ hàng */
    function getCartCount() {
        var user = getCurrentUser();
        if (!user || !user.id) return 0;
        try {
            var raw = localStorage.getItem(CART_PREFIX + user.id);
            var items = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(items)) return 0;
            return items.reduce(function (sum, item) {
                return sum + (Number(item.qty) || Number(item.quantity) || 1);
            }, 0);
        } catch (e) {
            return 0;
        }
    }

    /** Xác định trang hiện tại từ URL */
    function getCurrentPage() {
        var path = window.location.pathname;
        var href = window.location.href;

        if (/checkout\.html/i.test(path) || /checkout\.html/i.test(href)) return 'checkout';
        if (/product-detail\.html/i.test(path) || /product-detail\.html/i.test(href)) return 'product-detail';
        if (/products\.html/i.test(path) || /products\.html/i.test(href)) return 'products';

        // index.html hoặc thư mục gốc
        if (/index\.html/i.test(path) || /\/$/.test(path) || path === '' || /index\.html/i.test(href)) return 'home';
        // Fallback: nếu path kết thúc bởi / hoặc rỗng (thư mục)
        if (/HTML_\/?$/i.test(path) || /HTML_\/?$/i.test(href)) return 'home';

        return 'home';
    }

    /* ================================================================
       BOTTOM NAVIGATION: INJECT HTML
    ================================================================ */

    function injectBottomNav() {
        // Không inject nếu đã có
        if (document.getElementById('mobBottomNav')) return;

        var nav = document.createElement('nav');
        nav.className = 'mob-bottomnav';
        nav.id = 'mobBottomNav';
        nav.setAttribute('aria-label', 'Điều hướng di động');

        nav.innerHTML = [
            '<div class="mob-bottomnav-inner">',

            '  <a href="index.html" class="mob-nav-item" id="mobTabHome" data-tab="home" aria-label="Trang chủ">',
            '    <span class="mob-nav-icon">🏠</span>',
            '    <span class="mob-nav-label">Trang chủ</span>',
            '  </a>',

            '  <a href="products.html" class="mob-nav-item" id="mobTabProducts" data-tab="products" aria-label="Sản phẩm">',
            '    <span class="mob-nav-icon">📦</span>',
            '    <span class="mob-nav-label">Sản phẩm</span>',
            '  </a>',

            '  <button type="button" class="mob-nav-item" id="mobCartBtn" data-tab="cart" aria-label="Giỏ hàng">',
            '    <span class="mob-nav-icon-wrap">',
            '      <span class="mob-nav-icon">🛒</span>',
            '      <span id="mobCartBadge" class="mob-cart-badge" aria-label="Số sản phẩm trong giỏ"></span>',
            '    </span>',
            '    <span class="mob-nav-label">Giỏ hàng</span>',
            '  </button>',

            '  <button type="button" class="mob-nav-item" id="mobAccountBtn" data-tab="account" aria-label="Tài khoản">',
            '    <span class="mob-nav-icon">👤</span>',
            '    <span class="mob-nav-label">Tài khoản</span>',
            '  </button>',

            '</div>'
        ].join('\n');

        document.body.appendChild(nav);
        document.body.classList.add('has-bottom-nav');
    }

    /* ================================================================
       ĐÁNH DẤU TAB ĐANG ACTIVE
    ================================================================ */

    function markActiveTab() {
        var page = getCurrentPage();

        // Map từ tên trang sang id tab
        var tabMap = {
            'home': 'mobTabHome',
            'products': 'mobTabProducts',
            'product-detail': 'mobTabProducts',  // products là parent
            'checkout': null                       // không active tab nào
        };

        var activeId = tabMap[page];
        if (!activeId) return;

        var el = document.getElementById(activeId);
        if (el) {
            el.classList.add('active');
        }
    }

    /* ================================================================
       CẬP NHẬT BADGE GIỎ HÀNG TRÊN BOTTOM NAV
    ================================================================ */

    function updateMobCartBadge() {
        var badge = document.getElementById('mobCartBadge');
        if (!badge) return;

        var count = getCartCount();
        if (count > 0) {
            badge.style.display = 'flex';
            badge.textContent = count > 99 ? '99+' : String(count);
        } else {
            badge.style.display = 'none';
            badge.textContent = '';
        }
    }

    /* ================================================================
       GẮN SỰ KIỆN CHO BOTTOM NAV
    ================================================================ */

    function bindBottomNavEvents() {
        var cartBtn = document.getElementById('mobCartBtn');
        var accountBtn = document.getElementById('mobAccountBtn');

        /* -- Nút Giỏ Hàng: mở cart modal -- */
        if (cartBtn) {
            cartBtn.addEventListener('click', function (e) {
                e.preventDefault();

                // Thử click vào nút mở giỏ hàng của header
                var triggers = [
                    document.getElementById('btnCartIcon'),
                    document.querySelector('.btn-cart-icon'),
                    document.querySelector('[data-action="open-cart"]'),
                    document.querySelector('.cart-toggle')
                ];

                var found = false;
                for (var i = 0; i < triggers.length; i++) {
                    if (triggers[i]) {
                        triggers[i].click();
                        found = true;
                        break;
                    }
                }

                if (!found) {
                    // Dispatch CustomEvent để cart.js lắng nghe
                    document.dispatchEvent(new CustomEvent('openCart'));
                }
            });
        }

        /* -- Nút Tài Khoản: mở auth modal hoặc dashboard -- */
        if (accountBtn) {
            accountBtn.addEventListener('click', function (e) {
                e.preventDefault();

                var user = getCurrentUser();

                if (user) {
                    // Đã đăng nhập → mở dashboard nếu có, hoặc hiển thị user menu
                    var userInfoBtn = document.querySelector('.user-info');
                    var logoutBtn = document.querySelector('#btnLogout, .btn-logout');

                    // Thử click vào user-info để toggle menu
                    if (userInfoBtn) {
                        userInfoBtn.click();
                        return;
                    }
                }

                // Chưa đăng nhập → mở modal đăng nhập
                var loginTriggers = [
                    document.getElementById('btnLogin'),
                    document.querySelector('.btn-login'),
                    document.querySelector('[data-action="login"]')
                ];

                for (var i = 0; i < loginTriggers.length; i++) {
                    if (loginTriggers[i]) {
                        loginTriggers[i].click();
                        break;
                    }
                }
            });
        }
    }

    /* ================================================================
       HAMBURGER FALLBACK (Firefox cũ không hỗ trợ :has())
    ================================================================ */

    function setupHamburgerFallback() {
        // Chỉ áp dụng trên trang có hamburger (index.html)
        var toggle = document.getElementById('menu-toggle');
        if (!toggle) return;

        // Kiểm tra xem browser có hỗ trợ :has() không
        var supportsHas = false;
        try {
            document.querySelector(':has(body)');
            supportsHas = true;
        } catch (e) {
            supportsHas = false;
        }

        if (supportsHas) return; // CSS :has() đã xử lý → không cần fallback

        var nav = document.querySelector('.nav');
        var overlay = document.getElementById('navOverlay');

        toggle.addEventListener('change', function () {
            if (this.checked) {
                document.body.classList.add('nav-open');
                if (nav) nav.classList.add('open');
            } else {
                document.body.classList.remove('nav-open');
                if (nav) nav.classList.remove('open');
            }
        });

        // Đóng menu khi click overlay
        if (overlay) {
            overlay.addEventListener('click', function () {
                toggle.checked = false;
                document.body.classList.remove('nav-open');
                if (nav) nav.classList.remove('open');
            });
        }

        // Đóng menu khi nhấn Escape
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && toggle.checked) {
                toggle.checked = false;
                document.body.classList.remove('nav-open');
                if (nav) nav.classList.remove('open');
            }
        });
    }

    /* ================================================================
       LẮNG NGHE SỰ KIỆN CẬP NHẬT GIỎ HÀNG
    ================================================================ */

    function listenCartEvents() {
        // cart.js dispatch 'cartUpdated' sau mỗi thao tác
        document.addEventListener('cartUpdated', function () {
            updateMobCartBadge();
        });

        // auth.js dispatch 'authStateChanged' khi đăng nhập/xuất
        document.addEventListener('authStateChanged', function () {
            updateMobCartBadge();
        });

        // Storage event: tab khác thay đổi giỏ hàng
        window.addEventListener('storage', function (e) {
            if (e.key && e.key.indexOf(CART_PREFIX) === 0) {
                updateMobCartBadge();
            }
        });
    }

    /* ================================================================
       CẢITH TIỆN TRẢI NGHIỆM CHẠM
    ================================================================ */

    function touchImprovements() {
        // Smooth scroll với momentum trên iOS
        document.documentElement.style.setProperty('-webkit-overflow-scrolling', 'touch');

        // Ngăn double-tap zoom trên các element interactive
        var interactiveEls = document.querySelectorAll('a, button, .product-card, .category-card');
        for (var i = 0; i < interactiveEls.length; i++) {
            interactiveEls[i].style.touchAction = 'manipulation';
        }
    }

    /* ================================================================
       KIỂM TRA MÀN HÌNH MOBILE
    ================================================================ */

    function isMobile() {
        return window.innerWidth <= 768 ||
            (window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
    }

    /* ================================================================
       KHỞI ĐỘNG
    ================================================================ */

    function init() {
        if (!isMobile()) {
            // Lắng nghe khi resize (từ desktop sang mobile hoặc ngược lại)
            window.addEventListener('resize', function () {
                if (isMobile() && !document.getElementById('mobBottomNav')) {
                    run();
                }
            });
            return;
        }

        run();
    }

    function run() {
        injectBottomNav();
        markActiveTab();
        updateMobCartBadge();
        bindBottomNavEvents();
        setupHamburgerFallback();
        listenCartEvents();
        touchImprovements();
    }

    /* Chạy khi DOM sẵn sàng */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
