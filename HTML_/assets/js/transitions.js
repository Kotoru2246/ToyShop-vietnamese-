/* ====================================================
   KidToy Land - Page Transitions & PWA Registration
   - Hiệu ứng chuyển trang mượt mà (fade + slide)
   - Loading spinner khi chuyển trang
   - Đăng ký Service Worker cho PWA
   ==================================================== */

(function () {
    "use strict";

    /* ===========================================================
       I. CONSTANTS
    =========================================================== */

    /** Thời gian chạy animation exit (ms) — khớp với CSS pageFadeOut */
    var EXIT_DURATION = 320;

    /** Thời gian tối thiểu hiển thị loader (ms) */
    var LOADER_MIN_TIME = 200;

    /** Selector các link nội bộ cần animation */
    var INTERNAL_LINK_SELECTOR = 'a[href]';

    /* ===========================================================
       II. LOADING OVERLAY
    =========================================================== */

    /**
     * Tạo loading overlay và chèn vào DOM
     * Hiển thị spinner ở giữa khi chuyển trang
     */
    function createLoader() {
        /* Nếu đã có loader thì không tạo lại */
        if (document.getElementById("pageLoader")) return;

        var loader = document.createElement("div");
        loader.id = "pageLoader";
        loader.className = "page-loader loader-hidden";
        loader.innerHTML =
            '<div class="loader-emoji">🧸</div>' +
            '<div class="loader-spinner"></div>' +
            '<div class="loader-text">Đang tải...</div>';

        document.body.insertBefore(loader, document.body.firstChild);
    }

    /** Hiện loading overlay */
    function showLoader() {
        var loader = document.getElementById("pageLoader");
        if (loader) loader.classList.remove("loader-hidden");
    }

    /** Ẩn loading overlay */
    function hideLoader() {
        var loader = document.getElementById("pageLoader");
        if (loader) loader.classList.add("loader-hidden");
    }

    /* ===========================================================
       III. CHECK INTERNAL LINK
    =========================================================== */

    /**
     * Kiểm tra xem một link có phải link nội bộ (cùng site) không
     * Bỏ qua: hash-only, javascript:, mailto:, tel:, blank, external
     */
    function isInternalPageLink(anchor) {
        /* Bỏ qua nếu không có href hoặc # only */
        var href = anchor.getAttribute("href");
        if (!href) return false;
        if (href === "#" || href.startsWith("#")) return false;
        if (href.startsWith("javascript:")) return false;
        if (href.startsWith("mailto:") || href.startsWith("tel:")) return false;

        /* Bỏ qua link mở tab mới */
        if (anchor.target === "_blank") return false;

        /* Bỏ qua nếu có download attribute */
        if (anchor.hasAttribute("download")) return false;

        /* Chỉ cho phép link cùng origin hoặc relative */
        try {
            var url = new URL(href, window.location.href);
            if (url.origin !== window.location.origin) return false;

            /* Chỉ xử lý các file .html (hoặc folder path) */
            var pathname = url.pathname;
            if (pathname === window.location.pathname && !url.hash) return false;
            if (pathname === window.location.pathname && url.hash) return false;
        } catch (e) {
            return false;
        }

        return true;
    }

    /* ===========================================================
       IV. PAGE EXIT ANIMATION
    =========================================================== */

    /**
     * Chạy animation exit khi click link nội bộ
     * Sau khi animation xong → navigate sang trang mới
     */
    function handleLinkClick(e) {
        var anchor = e.target.closest("a[href]");
        if (!anchor) return;
        if (!isInternalPageLink(anchor)) return;

        /* Bỏ qua nếu modifier keys (Ctrl+Click mở tab mới) */
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

        var href = anchor.getAttribute("href");

        e.preventDefault();

        /* Thêm class exit animation */
        document.body.classList.add("page-exit");

        /* Hiện loader */
        showLoader();

        /* Sau khi animation xong → chuyển trang */
        setTimeout(function () {
            window.location.href = href;
        }, EXIT_DURATION);
    }

    /* ===========================================================
       V. PAGE ENTER ANIMATION
    =========================================================== */

    /**
     * Khi trang mới load xong → chạy animation enter
     */
    function runEnterAnimation() {
        createLoader();

        /* Ẩn loader sau khi trang đã render */
        var startTime = performance.now();

        function finishEnter() {
            var elapsed = performance.now() - startTime;
            var remaining = Math.max(0, LOADER_MIN_TIME - elapsed);

            setTimeout(function () {
                hideLoader();
                document.body.classList.add("page-enter");

                /* Xóa class enter sau khi animation kết thúc */
                setTimeout(function () {
                    document.body.classList.remove("page-enter");
                }, 500);
            }, remaining);
        }

        /* Chờ trang render xong */
        if (document.readyState === "complete") {
            finishEnter();
        } else {
            window.addEventListener("load", finishEnter);
        }
    }

    /* ===========================================================
       VI. BIND EVENTS
    =========================================================== */

    function bindTransitionEvents() {
        /* Dùng event delegation trên document */
        document.addEventListener("click", handleLinkClick);
    }

    /* ===========================================================
       VII. HANDLE BACK/FORWARD NAVIGATION (popstate)
    =========================================================== */

    window.addEventListener("pageshow", function (e) {
        /* Khi quay lại từ bfcache */
        if (e.persisted) {
            document.body.classList.remove("page-exit");
            hideLoader();
            document.body.classList.add("page-enter");
            setTimeout(function () {
                document.body.classList.remove("page-enter");
            }, 500);
        }
    });

    /* ===========================================================
       VIII. SERVICE WORKER REGISTRATION
    =========================================================== */

    function registerServiceWorker() {
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.register("service-worker.js")
                .then(function (reg) {
                    console.log("[PWA] Service Worker registered:", reg.scope);
                })
                .catch(function (err) {
                    console.warn("[PWA] Service Worker registration failed:", err);
                });
        }
    }

    /* ===========================================================
       IX. INIT
    =========================================================== */

    function init() {
        runEnterAnimation();
        bindTransitionEvents();
        registerServiceWorker();
    }

    /* Chạy ngay khi DOM sẵn sàng */
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
