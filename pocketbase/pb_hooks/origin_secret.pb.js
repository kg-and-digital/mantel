/// <reference path="../pb_data/types.d.ts" />

// Only through Cloudflare. Railway has no firewall, so anyone could reach the app directly (the
// *.up.railway.app address, or Railway's servers with our domain name) and skip Cloudflare's
// protection. Cloudflare adds a secret header to every request it passes on (a Transform Rule sets
// X-Mantel-Origin); anything without it gets 403.
//
// Off unless MANTEL_ORIGIN_SECRET is set (local development, tests). The one exception is
// /api/health: Railway's own health check reaches the app directly, not through Cloudflare.
routerUse((e) => {
  const secret = $os.getenv("MANTEL_ORIGIN_SECRET");
  if (secret && e.request.url.path !== "/api/health") {
    const sent = e.request.header.get("X-Mantel-Origin");
    // Compared in constant time, so response timing gives nothing away about the secret.
    if (!sent || !$security.equal(sent, secret)) throw new ForbiddenError("Use the Mantel address.");
  }
  return e.next();
});
