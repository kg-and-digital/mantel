/// <reference path="../pb_data/types.d.ts" />

// MVP schema: houses → spaces / entries → attachments.
// Every record hangs off a house; access is granted when house.user is the
// signed-in user. v2 (house_members) only needs these rule strings changed.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");

    const houses = new Collection({
      type: "base",
      name: "houses",
      listRule: "user = @request.auth.id",
      viewRule: "user = @request.auth.id",
      createRule: null, // created by the signup hook only
      updateRule: "user = @request.auth.id && @request.body.user:isset = false",
      deleteRule: null,
      fields: [
        { name: "user", type: "relation", collectionId: users.id, required: true, cascadeDelete: true, maxSelect: 1 },
        { name: "name", type: "text", required: true, max: 120 },
        { name: "address", type: "text", max: 500 },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_houses_user ON houses (user)"],
    });
    app.save(houses);

    const owned = "house.user = @request.auth.id";
    const spaces = new Collection({
      type: "base",
      name: "spaces",
      listRule: owned,
      viewRule: owned,
      createRule: owned,
      updateRule: `${owned} && @request.body.house:isset = false`,
      deleteRule: owned,
      fields: [
        { name: "house", type: "relation", collectionId: houses.id, required: true, cascadeDelete: true, maxSelect: 1 },
        { name: "name", type: "text", required: true, max: 80 },
        { name: "type", type: "select", required: true, maxSelect: 1, values: ["room", "system"] },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_spaces_house ON spaces (house)"],
    });
    app.save(spaces);

    // The space, if set, must belong to the same house.
    const sameHouseSpace = '(space = "" || space.house = house)';
    const entries = new Collection({
      type: "base",
      name: "entries",
      listRule: owned,
      viewRule: owned,
      createRule: `${owned} && ${sameHouseSpace}`,
      updateRule: `${owned} && @request.body.house:isset = false && ${sameHouseSpace}`,
      deleteRule: owned,
      fields: [
        { name: "house", type: "relation", collectionId: houses.id, required: true, cascadeDelete: true, maxSelect: 1 },
        // Not cascading: deleting a space clears the link and keeps the entry.
        { name: "space", type: "relation", collectionId: spaces.id, required: false, cascadeDelete: false, maxSelect: 1 },
        { name: "title", type: "text", required: true, max: 200 },
        { name: "entry_date", type: "date", required: true },
        {
          name: "category",
          type: "select",
          required: true,
          maxSelect: 1,
          values: ["maintenance", "repair", "improvement", "alteration", "other"],
        },
        { name: "notes", type: "text", max: 20000 },
        { name: "cost", type: "number", min: 0 },
        { name: "contractor_name", type: "text", max: 200 },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE INDEX idx_entries_house_date ON entries (house, entry_date)",
        "CREATE INDEX idx_entries_space ON entries (space)",
      ],
    });
    app.save(entries);

    const entryOwned = "entry.house.user = @request.auth.id";
    const attachments = new Collection({
      type: "base",
      name: "attachments",
      listRule: entryOwned,
      viewRule: entryOwned,
      createRule: entryOwned,
      updateRule: `${entryOwned} && @request.body.entry:isset = false`,
      deleteRule: entryOwned,
      fields: [
        { name: "entry", type: "relation", collectionId: entries.id, required: true, cascadeDelete: true, maxSelect: 1 },
        {
          name: "file",
          type: "file",
          required: true,
          maxSelect: 1,
          maxSize: 20 * 1024 * 1024,
          mimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
          thumbs: ["400x300"],
          protected: true,
        },
        { name: "file_name", type: "text", required: true, max: 255 },
        { name: "file_type", type: "select", required: true, maxSelect: 1, values: ["image", "pdf", "other"] },
        { name: "created", type: "autodate", onCreate: true },
      ],
      indexes: ["CREATE INDEX idx_attachments_entry ON attachments (entry)"],
    });
    app.save(attachments);
  },
  (app) => {
    for (const name of ["attachments", "entries", "spaces", "houses"]) {
      app.delete(app.findCollectionByNameOrId(name));
    }
  },
);
