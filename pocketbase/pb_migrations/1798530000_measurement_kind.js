/// <reference path="../pb_data/types.d.ts" />

// Measurements (foundations/add-flow-spec.md): a fourth kind of thing, shown on its own tab per space.
// Sizes live in items.details ({ width, height, depth | length, unit }), so only the kind list changes.
migrate(
  (app) => {
    const items = app.findCollectionByNameOrId("items");
    items.fields.getByName("kind").values = ["appliance", "finish", "document", "measurement"];
    app.save(items);
  },
  (app) => {
    // Through the app, not raw SQL, so their attachments cascade too.
    for (const record of app.findRecordsByFilter("items", "kind = 'measurement'")) app.delete(record);
    const items = app.findCollectionByNameOrId("items");
    items.fields.getByName("kind").values = ["appliance", "finish", "document"];
    app.save(items);
  },
);
