/// <reference path="../pb_data/types.d.ts" />

// Measurements belong to a room: not a system, and not the whole house.
// Checked on every save (create and update), whichever fields the request sent.
onRecordValidate((e) => {
  if (e.record.get("kind") === "measurement") {
    const spaceId = e.record.get("space");
    const space = spaceId ? e.app.findRecordById("spaces", spaceId) : null;
    if (!space || space.get("type") !== "room") {
      throw new ValidationError("space", "Measurements belong to a room.");
    }
  }
  e.next();
}, "items");
