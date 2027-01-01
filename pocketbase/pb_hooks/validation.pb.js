/// <reference path="../pb_data/types.d.ts" />

// Checks that hold however a record arrives (the app, a script, or someone calling the API directly).
// Limits live in limits.js. Each throws a 400 naming the field; nothing is saved.

// Records and things: a linked space (and a record's contact) must belong to the same house. The
// update rules only see the stored value, not the one being sent, so this checks the new value on every save.
onRecordValidate((e) => {
  const links = [
    ["space", "spaces", "Pick a space from this home."],
    ["contact", "contacts", "Pick a contact from this home."], // records only; things have no contact
  ];
  for (const [field, collection, message] of links) {
    const id = e.record.getString(field);
    if (!id) continue;
    let linked = null;
    try {
      linked = e.app.findRecordById(collection, id);
    } catch (_) {}
    if (!linked || linked.getString("house") !== e.record.getString("house")) {
      throw new ValidationError(field, message);
    }
  }
  e.next();
}, "entries", "items");

// Records: date range, cost ceiling, and the shape of details.
onRecordValidate((e) => {
  const { LIMITS, checkDetails, isDateBetween, daysFromToday } = require(`${__hooks}/limits.js`);
  const date = e.record.getString("entry_date").slice(0, 10);
  if (!isDateBetween(date, LIMITS.earliestDate, daysFromToday(LIMITS.recordDaysAhead))) {
    throw new ValidationError("entry_date", "Use a date from 1900 up to a year from today.");
  }
  if (e.record.getFloat("cost") > LIMITS.maxCost) {
    throw new ValidationError("cost", `Costs go up to £${LIMITS.maxCost}.`);
  }
  const problem = checkDetails("entry", JSON.parse(e.record.getString("details") || "null"));
  if (problem) throw new ValidationError("details", problem);
  e.next();
}, "entries");

// Things: the shape of details for their kind; a measurement needs at least one size.
onRecordValidate((e) => {
  const { checkDetails } = require(`${__hooks}/limits.js`);
  const details = JSON.parse(e.record.getString("details") || "null");
  const kind = e.record.get("kind");
  const problem = checkDetails(kind, details);
  if (problem) throw new ValidationError("details", problem);
  if (kind === "measurement") {
    const sizes = ["width", "height", "depth", "length"].filter((k) => details && details[k] !== undefined);
    if (sizes.length === 0) throw new ValidationError("details", "A measurement needs at least one size.");
  }
  e.next();
}, "items");

// Houses: year built up to this year; moved-in date from 1900 to a year ahead.
onRecordValidate((e) => {
  const { LIMITS, isDateBetween, daysFromToday } = require(`${__hooks}/limits.js`);
  const year = e.record.getInt("year_built");
  if (year && year > new Date().getUTCFullYear()) {
    throw new ValidationError("year_built", "Use a year up to this one.");
  }
  const movedIn = e.record.getString("moved_in").slice(0, 10);
  if (movedIn && !isDateBetween(movedIn, LIMITS.earliestDate, daysFromToday(LIMITS.recordDaysAhead))) {
    throw new ValidationError("moved_in", "Use a date from 1900 up to a year from today.");
  }
  e.next();
}, "houses");

// Spaces: a size belongs to rooms; a system has none.
onRecordValidate((e) => {
  if (e.record.getString("type") === "system") {
    const sized = ["length", "width", "height"].some((k) => e.record.getFloat(k) !== 0);
    if (sized) {
      throw new ValidationError("length", "Only rooms have a size.");
    }
  }
  e.next();
}, "spaces");

// Uploads: size and type from the file itself (not what the browser says), and the house's file allowance.
onRecordCreateRequest((e) => {
  const { LIMITS } = require(`${__hooks}/limits.js`);
  const file = e.record.getUnsavedFiles("file")[0];
  if (file) {
    if (file.size > LIMITS.fileBytes) {
      throw new BadRequestError("This file is over 10 MB.", { file: new ValidationError("file_too_big", "Files go up to 10 MB.") });
    }
    e.record.set("file_size", file.size);
    e.record.set("file_type", /\.pdf$/i.test(file.originalName) ? "pdf" : "image");

    // Which house is this for? Unknown or foreign owners are left for the access rules to refuse.
    let house = "";
    try {
      const entry = e.record.getString("entry");
      const item = e.record.getString("item");
      house = entry ? e.app.findRecordById("entries", entry).get("house") : item ? e.app.findRecordById("items", item).get("house") : "";
    } catch (_) {
      house = "";
    }
    if (house) {
      const row = new DynamicModel({ used: 0 });
      e.app
        .db()
        .newQuery(
          `SELECT COALESCE(SUM(a.file_size), 0) AS used
           FROM attachments a
           LEFT JOIN entries en ON en.id = a.entry
           LEFT JOIN items it ON it.id = a.item
           WHERE COALESCE(en.house, it.house) = {:house}`,
        )
        .bind({ house: house })
        .one(row);
      if (row.used + file.size > LIMITS.accountBytes) {
        throw new BadRequestError("This logbook has used its 2 GB of file space.", {
          file: new ValidationError("storage_full", "This logbook has used its 2 GB of file space."),
        });
      }
    }
  }
  e.next();
}, "attachments");

// Rate limits, set from code on every start: on in production, off with --dev (local development and
// the end-to-end tests, which sign in far faster than any person). Keyed by visitor IP; behind
// Cloudflare, trust CF-Connecting-IP (see BACKLOG.md) or every visitor shares Cloudflare's IPs.
onBootstrap((e) => {
  e.next();
  const settings = e.app.settings();
  settings.rateLimits.enabled = !e.app.isDev();
  settings.rateLimits.rules = [
    { label: "*:authWithPassword", audience: "", duration: 60, maxRequests: 10 }, // password guessing
    { label: "users:create", audience: "", duration: 3600, maxRequests: 10 }, // sign-ups
    { label: "/api/", audience: "", duration: 10, maxRequests: 300 }, // everything else, generously
  ];
  // Behind a proxy every visitor arrives from the proxy's address, so they would share one allowance.
  // Name the header carrying the real address, e.g. "X-Real-IP" on Railway, "CF-Connecting-IP" behind Cloudflare.
  const proxyHeaders = ($os.getenv("MANTEL_TRUSTED_PROXY_HEADERS") || "")
    .split(",")
    .map((h) => h.trim())
    .filter((h) => h);
  if (proxyHeaders.length > 0) settings.trustedProxy.headers = proxyHeaders;
  e.app.save(settings);
});

// Sign-ups can be closed (MANTEL_SIGNUPS=closed), e.g. while a deployment is for you alone.
// Accounts can still be created by a superuser in the dashboard.
onRecordCreateRequest((e) => {
  if ($os.getenv("MANTEL_SIGNUPS") === "closed" && !e.hasSuperuserAuth()) {
    throw new ForbiddenError("Sign-ups are closed.");
  }
  e.next();
}, "users");
