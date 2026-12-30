/// <reference path="../pb_data/types.d.ts" />

// Totals and counts computed by SQLite, so the app no longer downloads every record to add them up.
// Views store nothing: each request runs the query against the live tables, so they're never stale.
migrate(
  (app) => {
    // The owner comes straight from houses.user and is compared as a plain value, so the rule holds
    // whatever field type PocketBase infers for a view column (it can't infer `house` through a UNION,
    // and "house.user" then quietly matched visitors with no account). Signed-in only, as a second guard.
    const owned = '@request.auth.id != "" && user = @request.auth.id';

    // One row per space ('' = whole house): records, things and measurements.
    const spaceCounts = new Collection({
      type: "view",
      name: "space_counts",
      listRule: owned,
      viewRule: owned,
      viewQuery: `
        SELECT (c.house || ':' || c.space) AS id, c.house, h.user, c.space,
               SUM(c.records) AS records, SUM(c.things) AS things, SUM(c.measurements) AS measurements
        FROM (
          SELECT house, space, 1 AS records, 0 AS things, 0 AS measurements FROM entries
          UNION ALL
          SELECT house, space, 0, kind != 'measurement', kind = 'measurement' FROM items
        ) c
        JOIN houses h ON h.id = c.house
        GROUP BY c.house, c.space`,
    });
    app.save(spaceCounts);

    // Spend in whole pence per space, category and year, for the spend bar and its filters.
    // entry_date is stored as the chosen day at 00:00 UTC, so its first four characters are the year.
    const spend = new Collection({
      type: "view",
      name: "spend_totals",
      listRule: owned,
      viewRule: owned,
      viewQuery: `
        SELECT (e.house || ':' || e.space || ':' || e.category || ':' || substr(e.entry_date, 1, 4)) AS id,
               e.house, h.user, e.space, e.category, substr(e.entry_date, 1, 4) AS year,
               SUM(CAST(ROUND(e.cost * 100) AS INTEGER)) AS pence, COUNT(*) AS costed
        FROM entries e
        JOIN houses h ON h.id = e.house
        WHERE e.cost > 0
        GROUP BY e.house, e.space, e.category, year`,
    });
    app.save(spend);
  },
  (app) => {
    for (const name of ["spend_totals", "space_counts"]) app.delete(app.findCollectionByNameOrId(name));
  },
);
