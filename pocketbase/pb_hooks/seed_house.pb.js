/// <reference path="../pb_data/types.d.ts" />

// On signup, create the user's house and its default spaces in one transaction.
// (JSVM handlers run in isolation, so everything they need lives inside them.)
onRecordAfterCreateSuccess((e) => {
  const defaults = [
    ["Kitchen", "room"],
    ["Bathroom", "room"],
    ["Living Room", "room"],
    ["Bedroom", "room"],
    ["Exterior/Roof", "system"],
    ["Heating", "system"],
    ["Plumbing", "system"],
    ["Electrical", "system"],
  ];

  e.app.runInTransaction((txApp) => {
    const house = new Record(txApp.findCollectionByNameOrId("houses"), {
      user: e.record.id,
      name: "My House",
    });
    txApp.save(house);

    const spaces = txApp.findCollectionByNameOrId("spaces");
    for (const [name, type] of defaults) {
      txApp.save(new Record(spaces, { house: house.id, name, type }));
    }
  });

  e.next();
}, "users");
