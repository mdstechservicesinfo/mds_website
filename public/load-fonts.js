// Load the branded Google Fonts without delaying the first paint.
// The stylesheet is requested early via <link rel="preload"> in index.html,
// then applied after it loads. Using a same-origin script avoids inline event
// handlers that would conflict with a future enforced Content-Security-Policy.
(function loadMdsFonts() {
  var href = "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@300;400;500;600;700;800&display=swap";
  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.media = "print";
  link.addEventListener("load", function applyFonts() {
    link.media = "all";
  }, { once: true });
  document.head.appendChild(link);
})();
