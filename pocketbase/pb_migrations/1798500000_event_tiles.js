/// <reference path="../pb_data/types.d.ts" />

// Add-flow step A (foundations/add-flow-spec.md): the category "other" becomes
// "note", and events gain optional routine / done_by / details fields.
// details holds tile-specific values: guarantee_until, building_control, planning_ref.
migrate(
  (app) => {
    const entries = app.findCollectionByNameOrId("entries");
    const category = entries.fields.getByName("category");

    // Allow both values while existing records move across, then drop "other".
    category.values = ["maintenance", "repair", "improvement", "alteration", "other", "note"];
    app.save(entries);
    app.db().newQuery("UPDATE entries SET category = 'note' WHERE category = 'other'").execute();
    category.values = ["maintenance", "repair", "improvement", "alteration", "note"];

    entries.fields.add(new BoolField({ name: "routine" }));
    entries.fields.add(new SelectField({ name: "done_by", maxSelect: 1, values: ["me", "someone"] }));
    entries.fields.add(new JSONField({ name: "details", maxSize: 20000 }));
    app.save(entries);
  },
  (app) => {
    const entries = app.findCollectionByNameOrId("entries");
    const category = entries.fields.getByName("category");
    category.values = ["maintenance", "repair", "improvement", "alteration", "other", "note"];
    app.save(entries);
    app.db().newQuery("UPDATE entries SET category = 'other' WHERE category = 'note'").execute();
    category.values = ["maintenance", "repair", "improvement", "alteration", "other"];
    for (const name of ["routine", "done_by", "details"]) entries.fields.removeByName(name);
    app.save(entries);
  },
);
