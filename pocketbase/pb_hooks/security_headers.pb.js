/// <reference path="../pb_data/types.d.ts" />

// Security headers for the app. The admin dashboard (/_/) and file downloads (/api/files/) keep
// PocketBase's own headers; everything else gets these.
routerUse((e) => {
  const path = e.request.url.path;
  const h = e.response.header();
  // Always HTTPS once seen over HTTPS (browsers ignore this over plain HTTP, e.g. local development).
  h.set("Strict-Transport-Security", "max-age=31536000");
  h.set("X-Content-Type-Options", "nosniff");
  // File links carry short-lived tokens: never pass the page address on to other sites.
  h.set("Referrer-Policy", "no-referrer");

  if (!path.startsWith("/_/") && !path.startsWith("/api/files/")) {
    // Only this site's own scripts, styles, fonts and data. blob: and data: images are photo previews.
    h.set(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:", // vite inlines small font files into the CSS
        "connect-src 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    );
    h.set("X-Frame-Options", "DENY");
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Permissions-Policy", "geolocation=(), microphone=(), payment=(), usb=()");
  }
  return e.next();
});
