/// <reference path="../pb_data/types.d.ts" />

// First-run setup (foundations/home-setup-spec.md): home details on houses, and floor and size on rooms.
// Signup now creates only the house; the setup screens create the rooms and systems the owner picks.
migrate(
  (app) => {
    const houses = app.findCollectionByNameOrId("houses");
    houses.fields.add(
      new SelectField({
        name: "property_type",
        maxSelect: 1,
        values: ["detached", "semi_detached", "terraced", "end_terrace", "bungalow", "flat", "maisonette", "other"],
      }),
    );
    houses.fields.add(new NumberField({ name: "year_built", onlyInt: true, min: 1000, max: 2100 }));
    houses.fields.add(new DateField({ name: "moved_in" }));
    // Unique Property Reference Number (Great Britain): up to 12 digits.
    houses.fields.add(new TextField({ name: "uprn", max: 12, pattern: "^[0-9]+$" }));
    houses.fields.add(new BoolField({ name: "setup_complete" }));
    app.save(houses);
    // Houses from before this change already have their rooms.
    app.db().newQuery("UPDATE houses SET setup_complete = TRUE").execute();

    const spaces = app.findCollectionByNameOrId("spaces");
    spaces.fields.add(
      new SelectField({
        name: "floor",
        maxSelect: 1,
        values: ["basement", "ground", "first", "second", "third", "loft", "outside"],
      }),
    );
    // Room size in metres (rooms only; checked in pb_hooks/validation.pb.js).
    for (const name of ["length", "width", "height"]) {
      spaces.fields.add(new NumberField({ name, min: 0, max: 100 }));
    }
    app.save(spaces);
  },
  (app) => {
    const houses = app.findCollectionByNameOrId("houses");
    for (const name of ["property_type", "year_built", "moved_in", "uprn", "setup_complete"]) houses.fields.removeByName(name);
    app.save(houses);
    const spaces = app.findCollectionByNameOrId("spaces");
    for (const name of ["floor", "length", "width", "height"]) spaces.fields.removeByName(name);
    app.save(spaces);
  },
);
