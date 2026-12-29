/// <reference path="../pb_data/types.d.ts" />

// Original upload size in bytes, shown beside documents (e.g. "2.4 MB").
migrate(
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    attachments.fields.add(new NumberField({ name: "file_size", min: 0, onlyInt: true }));
    app.save(attachments);
  },
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    attachments.fields.removeByName("file_size");
    app.save(attachments);
  },
);
