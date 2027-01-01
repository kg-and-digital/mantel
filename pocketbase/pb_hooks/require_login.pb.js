/// <reference path="../pb_data/types.d.ts" />

// Signed-out requests for records get 401 "Log in to continue." before any rule or query runs.
// The access rules already show a stranger nothing (an empty list, or 404); this is a second line
// of defence, so a mistake in a rule can never reach signed-out visitors.
//
// Default deny: every /api/collections/{collection}/... route and /api/batch needs a login, except
// the ways in listed below. Not covered, and unchanged: the app's pages, /api/health, file links
// (protected by their own short-lived tokens), and PocketBase's admin-only routes (they check for a
// superuser themselves).
routerUse((e) => {
  // Handlers can't see top-level names in this file, so everything lives in here.
  const PUBLIC_ACTIONS = [
    "auth-methods",
    "auth-with-password",
    "auth-with-oauth2",
    "auth-with-otp",
    "request-otp",
    "request-password-reset",
    "confirm-password-reset",
    "request-verification",
    "confirm-verification",
    "confirm-email-change",
  ];
  const path = e.request.url.path;
  const match = path.match(/^\/api\/collections\/([^/]+)\/(.*)$/);
  let needsLogin = path === "/api/batch" || path.startsWith("/api/batch/");
  if (match) {
    const [, collection, action] = match;
    const isSignUp = e.request.method === "POST" && (collection === "users" || collection === "_pb_users_auth_") && /^records\/?$/.test(action);
    needsLogin = !PUBLIC_ACTIONS.includes(action) && !isSignUp;
  }
  if (needsLogin && !e.auth) throw new UnauthorizedError("Log in to continue.");
  return e.next();
});
