/// <reference path="../pb_data/types.d.ts" />

// Rooms no longer record a floor (decided 31-12-2026: fewer things to enter; put it in the name if wanted).
migrate(
  (app) => {
    const spaces = app.findCollectionByNameOrId("spaces");
    spaces.fields.removeByName("floor");
    app.save(spaces);
  },
  (app) => {
    const spaces = app.findCollectionByNameOrId("spaces");
    spaces.fields.add(
      new SelectField({
        name: "floor",
        maxSelect: 1,
        values: ["basement", "ground", "first", "second", "third", "loft", "outside"],
      }),
    );
    app.save(spaces);
  },
);
