/// <reference path="../pb_data/types.d.ts" />

// Contacts: the contractors and suppliers a house uses (v2 spec B, decided 01-01-2027).
// A record links to one contact instead of a typed contractor name. Existing names become
// contacts, one per name per house (ignoring case and spaces at the ends), then the text field goes.
migrate(
  (app) => {
    const houses = app.findCollectionByNameOrId("houses");
    const owned = "house.user = @request.auth.id";
    const contacts = new Collection({
      type: "base",
      name: "contacts",
      listRule: owned,
      viewRule: owned,
      createRule: owned,
      updateRule: `${owned} && @request.body.house:isset = false`,
      deleteRule: owned,
      fields: [
        { name: "house", type: "relation", collectionId: houses.id, required: true, cascadeDelete: true, maxSelect: 1 },
        { name: "business_name", type: "text", required: true, max: 200 },
        { name: "contact_name", type: "text", max: 200 },
        { name: "address", type: "text", max: 500 },
        { name: "phone", type: "text", max: 40, pattern: "^[0-9+() .-]+$" },
        { name: "email", type: "email" },
        { name: "website", type: "url" },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_contacts_house ON contacts (house)"],
    });
    app.save(contacts);

    const entries = app.findCollectionByNameOrId("entries");
    // Not cascading: removing a contact keeps its records and just unlinks them.
    entries.fields.add(
      new RelationField({ name: "contact", collectionId: contacts.id, required: false, cascadeDelete: false, maxSelect: 1 }),
    );
    entries.indexes.push("CREATE INDEX idx_entries_contact ON entries (contact)");
    app.save(entries);

    const names = arrayOf(new DynamicModel({ house: "", name: "", match: "" }));
    app
      .db()
      .newQuery(
        `SELECT house, MIN(TRIM(contractor_name)) AS name, LOWER(TRIM(contractor_name)) AS "match"
           FROM entries WHERE TRIM(contractor_name) != ''
          GROUP BY house, LOWER(TRIM(contractor_name))`,
      )
      .all(names);
    for (const row of names) {
      const contact = new Record(contacts, { house: row.house, business_name: row.name.slice(0, 200) });
      app.save(contact);
      app
        .db()
        .newQuery("UPDATE entries SET contact = {:contact} WHERE house = {:house} AND LOWER(TRIM(contractor_name)) = {:match}")
        .bind({ contact: contact.id, house: row.house, match: row.match })
        .execute();
    }

    entries.fields.removeByName("contractor_name");
    app.save(entries);
  },
  (app) => {
    const entries = app.findCollectionByNameOrId("entries");
    entries.fields.add(new TextField({ name: "contractor_name", max: 200 }));
    app.save(entries);
    app
      .db()
      .newQuery(
        "UPDATE entries SET contractor_name = COALESCE((SELECT business_name FROM contacts WHERE contacts.id = entries.contact), '')",
      )
      .execute();
    entries.fields.removeByName("contact");
    entries.indexes = entries.indexes.filter((i) => !i.includes("idx_entries_contact"));
    app.save(entries);
    app.delete(app.findCollectionByNameOrId("contacts"));
  },
);
