/* ====================================================
   KidToy Land - Service Worker
   Cache-first cho static assets, network-first cho pages
   Hỗ trợ offline fallback
   ==================================================== */

var CACHE_NAME = "kidtoy-v1";

/* Danh sách file cần cache khi install */
var PRECACHE_URLS = [
    /* HTML pages */
    "index.html",
    "products.html",
    "product-detail.html",
    "checkout.html",

    /* CSS */
    "style.css",
    "products.css",
    "product-detail.css",
    "checkout.css",
    "auth.css",
    "cart.css",
    "dashboard.css",
    "transitions.css",

    /* JavaScript */
    "products-data.js",
    "index.js",
    "products.js",
    "product-detail.js",
    "checkout.js",
    "auth.js",
    "cart.js",
    "dashboard.js",
    "transitions.js",

    /* PWA */
    "manifest.json",
    "icons/icon-192.png",
    "icons/icon-512.png",

    /* Offline fallback */
    "offline.html"
];

/* ===========================================================
   INSTALL - Cache các file cần thiết
=========================================================== */
self.addEventListener("install", function (event) {
    console.log("[SW] Installing...");
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function (cache) {
                console.log("[SW] Pre-caching " + PRECACHE_URLS.length + " assets");
                return cache.addAll(PRECACHE_URLS);
            })
            .then(function () {
                /* Kích hoạt ngay, không chờ SW cũ */
                return self.skipWaiting();
            })
    );
});

/* ===========================================================
   ACTIVATE - Xóa cache cũ
=========================================================== */
self.addEventListener("activate", function (event) {
    console.log("[SW] Activating...");
    event.waitUntil(
        caches.keys().then(function (cacheNames) {
            return Promise.all(
                cacheNames
                    .filter(function (name) { return name !== CACHE_NAME; })
                    .map(function (name) {
                        console.log("[SW] Deleting old cache:", name);
                        return caches.delete(name);
                    })
            );
        }).then(function () {
            /* Chiếm quyền kiểm soát tất cả tab */
            return self.clients.claim();
        })
    );
});

/* ===========================================================
   FETCH - Chiến lược: stale-while-revalidate cho static,
           network-first cho navigation (HTML)
=========================================================== */
self.addEventListener("fetch", function (event) {
    var request = event.request;

    /* Chỉ xử lý GET requests */
    if (request.method !== "GET") return;

    /* Bỏ qua chrome-extension, ws, etc. */
    if (!request.url.startsWith("http")) return;

    /* Navigation requests (HTML pages) → Network first */
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(function (response) {
                    /* Cache bản mới nhất */
                    var clone = response.clone();
                    caches.open(CACHE_NAME).then(function (cache) {
                        cache.put(request, clone);
                    });
                    return response;
                })
                .catch(function () {
                    /* Offline → thử cache */
                    return caches.match(request).then(function (cached) {
                        return cached || caches.match("offline.html");
                    });
                })
        );
        return;
    }

    /* Static assets (CSS, JS, images) → Stale-while-revalidate */
    event.respondWith(
        caches.match(request).then(function (cached) {
            var fetchPromise = fetch(request).then(function (response) {
                /* Chỉ cache responses thành công */
                if (response && response.status === 200 && response.type === "basic") {
                    var clone = response.clone();
                    caches.open(CACHE_NAME).then(function (cache) {
                        cache.put(request, clone);
                    });
                }
                return response;
            }).catch(function () {
                /* Network fail, nếu không có cache thì trả undefined */
                return undefined;
            });

            /* Trả cached ngay, cập nhật bản mới ở background */
            return cached || fetchPromise;
        })
    );
});
