/// <reference path="../pb_data/types.d.ts" />

// Uploads: 10 MB per file (was 20 MB), and attachments can no longer be edited, only added and removed,
// so the server-set file size and type (pb_hooks/validation.pb.js) can't be overwritten afterwards.
migrate(
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    attachments.fields.getByName("file").maxSize = 10 * 1024 * 1024;
    attachments.updateRule = null;
    app.save(attachments);
  },
  (app) => {
    const attachments = app.findCollectionByNameOrId("attachments");
    attachments.fields.getByName("file").maxSize = 20 * 1024 * 1024;
    attachments.updateRule =
      '((entry != "" && entry.house.user = @request.auth.id) || (item != "" && item.house.user = @request.auth.id))' +
      " && @request.body.entry:isset = false && @request.body.item:isset = false";
    app.save(attachments);
  },
);
