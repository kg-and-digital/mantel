/// <reference path="../pb_data/types.d.ts" />

// Server-side limits and checks, shared by the hooks (require(`${__hooks}/limits.js`)).
// The app checks the same things in the browser for friendly messages (web/src/lib/limits.ts),
// but these are the ones that hold against anyone calling the API directly.
// web/src/lib/limits.test.ts keeps the two in step.

const LIMITS = {
  fileBytes: 10 * 1024 * 1024, // per file
  // All files in one house. MANTEL_ACCOUNT_BYTES overrides it (the access-rule tests use a tiny allowance).
  accountBytes: Number($os.getenv("MANTEL_ACCOUNT_BYTES")) || 2 * 1024 * 1024 * 1024,
  maxCost: 10000000, // £
  maxSize: 100000, // a measurement, in its own unit
  text: 200, // a short detail such as a make or a reference
  earliestDate: "1900-01-01",
  latestDetailDate: "2100-12-31", // warranties and expiry dates can run decades ahead
  recordDaysAhead: 366, // a record's own date: at most about a year ahead
};

const text = { type: "text" };
const date = { type: "date" };
const choice = (values) => ({ type: "choice", values });
const size = { type: "size" };

/** The details each kind may hold; mirrors web/src/lib/things.ts and lib/measurements.ts. */
const DETAILS = {
  entry: { guarantee_until: date },
  appliance: {
    make: text,
    model: text,
    serial: text,
    acquired_on: date,
    bought_from: text,
    price: { type: "money" },
    warranty_until: date,
  },
  finish: {
    material: choice(["paint", "wallpaper", "tile", "flooring", "other"]),
    brand: text,
    colour: text,
    code: text,
    finish_type: choice(["matt", "eggshell", "satin", "gloss"]),
    size: text,
    where_used: text,
  },
  document: {
    doc_kind: choice(["certificate", "guarantee", "manual", "survey", "other"]),
    issued_by: text,
    reference: text,
    issued_on: date,
    expires_on: date,
  },
  measurement: {
    width: size,
    height: size,
    depth: size,
    length: size,
    unit: choice(["cm", "mm", "m", "in"]),
  },
};

/** A real calendar date "YYYY-MM-DD" between the given bounds (inclusive). */
function isDateBetween(value, earliest, latest) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  const real = parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d;
  return real && value >= earliest && value <= latest;
}

/** "" when details are acceptable for this schema, otherwise a message. */
function checkDetails(schemaName, details) {
  if (details === null || details === undefined || details === "") return "";
  const schema = DETAILS[schemaName];
  if (!schema) return "Unknown kind.";
  if (typeof details !== "object" || Array.isArray(details)) return "Details must be an object.";
  for (const key of Object.keys(details)) {
    const rule = schema[key];
    const value = details[key];
    if (!rule) return `Unknown detail "${key}".`;
    if (rule.type === "text" && !(typeof value === "string" && value.length <= LIMITS.text)) {
      return `"${key}" must be text of up to ${LIMITS.text} characters.`;
    }
    if (rule.type === "date" && !isDateBetween(value, LIMITS.earliestDate, LIMITS.latestDetailDate)) {
      return `"${key}" must be a date between ${LIMITS.earliestDate} and ${LIMITS.latestDetailDate}.`;
    }
    if (rule.type === "choice" && !rule.values.includes(value)) return `"${key}" isn't one of the allowed values.`;
    if (rule.type === "money" && !(typeof value === "number" && isFinite(value) && value >= 0 && value <= LIMITS.maxCost)) {
      return `"${key}" must be an amount from 0 to ${LIMITS.maxCost}.`;
    }
    if (rule.type === "size" && !(typeof value === "number" && isFinite(value) && value > 0 && value <= LIMITS.maxSize)) {
      return `"${key}" must be a size above 0 and up to ${LIMITS.maxSize}.`;
    }
  }
  return "";
}

/** Today plus n days, as "YYYY-MM-DD" (UTC). */
function daysFromToday(n) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

module.exports = { LIMITS, DETAILS, isDateBetween, checkDetails, daysFromToday };
