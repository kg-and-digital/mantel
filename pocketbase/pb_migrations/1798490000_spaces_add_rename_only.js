/// <reference path="../pb_data/types.d.ts" />

// Spaces can be added and renamed, but not deleted, and a room can't become
// a system (or vice versa). Superusers can still change them in the dashboard.
migrate(
  (app) => {
    const spaces = app.findCollectionByNameOrId("spaces");
    spaces.updateRule =
      "house.user = @request.auth.id && @request.body.house:isset = false && @request.body.type:isset = false";
    spaces.deleteRule = null;
    app.save(spaces);
  },
  (app) => {
    const spaces = app.findCollectionByNameOrId("spaces");
    spaces.updateRule = "house.user = @request.auth.id && @request.body.house:isset = false";
    spaces.deleteRule = "house.user = @request.auth.id";
    app.save(spaces);
  },
);
