/// <reference path="../pb_data/types.d.ts" />

// On signup, create the user's house. Its rooms and systems come from the first-run setup screens.
onRecordAfterCreateSuccess((e) => {
  const house = new Record(e.app.findCollectionByNameOrId("houses"), {
    user: e.record.id,
    name: "My House",
    setup_complete: false,
  });
  e.app.save(house);
  e.next();
}, "users");
