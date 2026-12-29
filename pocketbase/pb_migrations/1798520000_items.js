/// <reference path="../pb_data/types.d.ts" />

// Add-flow step B (foundations/add-flow-spec.md): "things the house has".
// items: appliances, finishes and documents, scoped to a house like entries.
// attachments: now belong to exactly one record (entry) OR one thing (item).
migrate(
  (app) => {
    const houses = app.findCollectionByNameOrId("houses");
    const spaces = app.findCollectionByNameOrId("spaces");

    const owned = "house.user = @request.auth.id";
    const sameHouseSpace = '(space = "" || space.house = house)';
    const items = new Collection({
      type: "base",
      name: "items",
      listRule: owned,
      viewRule: owned,
      createRule: `${owned} && ${sameHouseSpace}`,
      updateRule: `${owned} && @request.body.house:isset = false && ${sameHouseSpace}`,
      deleteRule: owned,
      fields: [
        { name: "house", type: "relation", collectionId: houses.id, required: true, cascadeDelete: true, maxSelect: 1 },
        // Optional: "" means the whole house. Not cascading (spaces can't be deleted anyway).
        { name: "space", type: "relation", collectionId: spaces.id, required: false, cascadeDelete: false, maxSelect: 1 },
        { name: "kind", type: "select", required: true, maxSelect: 1, values: ["appliance", "finish", "document"] },
        { name: "name", type: "text", required: true, max: 200 },
        // Kind-specific fields, defined in the app (web/src/lib/things.ts).
        { name: "details", type: "json", maxSize: 20000 },
        { name: "notes", type: "text", max: 20000 },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE INDEX idx_items_house ON items (house)",
        "CREATE INDEX idx_items_space ON items (space)",
      ],
    });
    app.save(items);

    const attachments = app.findCollectionByNameOrId("attachments");
    attachments.fields.getByName("entry").required = false;
    attachments.fields.add(
      new RelationField({ name: "item", collectionId: items.id, required: false, cascadeDelete: true, maxSelect: 1 }),
    );
    const ownedVia =
      '((entry != "" && entry.house.user = @request.auth.id) || (item != "" && item.house.user = @request.auth.id))';
    const exactlyOne = '((entry != "" && item = "") || (entry = "" && item != ""))';
    attachments.listRule = ownedVia;
    attachments.viewRule = ownedVia;
    attachments.createRule = `${ownedVia} && ${exactlyOne}`;
    attachments.updateRule = `${ownedVia} && @request.body.entry:isset = false && @request.body.item:isset = false`;
    attachments.deleteRule = ownedVia;
    attachments.indexes.push("CREATE INDEX idx_attachments_item ON attachments (item)");
    app.save(attachments);
  },
  (app) => {
    const entryOwned = "entry.house.user = @request.auth.id";
    const attachments = app.findCollectionByNameOrId("attachments");
    app.db().newQuery("DELETE FROM attachments WHERE entry = ''").execute();
    attachments.fields.removeByName("item");
    attachments.fields.getByName("entry").required = true;
    attachments.listRule = entryOwned;
    attachments.viewRule = entryOwned;
    attachments.createRule = entryOwned;
    attachments.updateRule = `${entryOwned} && @request.body.entry:isset = false`;
    attachments.deleteRule = entryOwned;
    attachments.indexes = attachments.indexes.filter((i) => !i.includes("idx_attachments_item"));
    app.save(attachments);
    app.delete(app.findCollectionByNameOrId("items"));
  },
);
