/// <reference path="../pb_data/types.d.ts" />

// Categories become Maintenance, Project and Note (foundations/add-flow-spec.md).
// Repairs are non-routine maintenance; improvements and alterations are projects.
migrate(
  (app) => {
    const entries = app.findCollectionByNameOrId("entries");
    const category = entries.fields.getByName("category");

    category.values = ["maintenance", "repair", "improvement", "alteration", "note", "project"];
    app.save(entries);
    app.db().newQuery("UPDATE entries SET category = 'maintenance', routine = 0 WHERE category = 'repair'").execute();
    app.db().newQuery("UPDATE entries SET category = 'project' WHERE category IN ('improvement', 'alteration')").execute();

    category.values = ["maintenance", "project", "note"];
    app.save(entries);
  },
  (app) => {
    // Lossy: repairs stay maintenance, and every project returns as an improvement.
    const entries = app.findCollectionByNameOrId("entries");
    const category = entries.fields.getByName("category");
    category.values = ["maintenance", "repair", "improvement", "alteration", "note", "project"];
    app.save(entries);
    app.db().newQuery("UPDATE entries SET category = 'improvement' WHERE category = 'project'").execute();
    category.values = ["maintenance", "repair", "improvement", "alteration", "note"];
    app.save(entries);
  },
);
