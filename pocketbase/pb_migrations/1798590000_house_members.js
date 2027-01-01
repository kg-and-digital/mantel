/// <reference path="../pb_data/types.d.ts" />

// Household sharing, data side only (decided 01-01-2027; see BACKLOG.md "Paid plans").
// houses.members: other people who can view and edit everything in the house. The owner stays in
// houses.user and alone can edit the house itself. A role belongs to a person's link with one house,
// so roles are fields on the house (members now; viewers later), never on the user.
// Nobody can change members through the API yet: the update rule refuses "members" (and, tested, the
// "members+" and "members-" forms too). Until invites exist, only a superuser can add someone.
//
// Every rule that said "owner of the house" now says "owner or member of the house". New collections
// should use the same expression.
const OWNER = (path) => `${path}user = @request.auth.id`;
// Tested on 0.40.6: "members ?=" quietly matches nobody, so it's "members.id ?=". That compares an empty
// members list as "", which equals a signed-out visitor's id, so the rule also requires a signed-in user.
const MEMBER = (path) =>
  `(@request.auth.id != "" && (${path}user = @request.auth.id || ${path}members.id ?= @request.auth.id))`;
const RULES = ["listRule", "viewRule", "createRule", "updateRule", "deleteRule"];
const PATHS = { spaces: ["house."], entries: ["house."], items: ["house."], contacts: ["house."], attachments: ["entry.house.", "item.house."] };

// The views list one row per person who can see it (the owner, then each member), so their rule
// stays a plain "user = me" comparison (see 1798540000_count_views.js for why).
const READERS = `(
          SELECT id AS house, user FROM houses
          UNION ALL
          SELECT h.id, m.value FROM houses h, json_each(CASE WHEN json_valid(h.members) THEN h.members ELSE '[]' END) m
        ) r`;
const SPACE_COUNTS = (withMembers) => `
        SELECT (${withMembers ? "r.user || ':' || " : ""}c.house || ':' || c.space) AS id, c.house, ${withMembers ? "r.user" : "h.user"}, c.space,
               SUM(c.records) AS records, SUM(c.things) AS things, SUM(c.measurements) AS measurements
        FROM (
          SELECT house, space, 1 AS records, 0 AS things, 0 AS measurements FROM entries
          UNION ALL
          SELECT house, space, 0, kind != 'measurement', kind = 'measurement' FROM items
        ) c
        JOIN ${withMembers ? `${READERS} ON r.house = c.house` : "houses h ON h.id = c.house"}
        GROUP BY ${withMembers ? "r.user, " : ""}c.house, c.space`;
const SPEND_TOTALS = (withMembers) => `
        SELECT (${withMembers ? "r.user || ':' || " : ""}e.house || ':' || e.space || ':' || e.category || ':' || substr(e.entry_date, 1, 4)) AS id,
               e.house, ${withMembers ? "r.user" : "h.user"}, e.space, e.category, substr(e.entry_date, 1, 4) AS year,
               SUM(CAST(ROUND(e.cost * 100) AS INTEGER)) AS pence, COUNT(*) AS costed
        FROM entries e
        JOIN ${withMembers ? `${READERS} ON r.house = e.house` : "houses h ON h.id = e.house"}
        WHERE e.cost > 0
        GROUP BY ${withMembers ? "r.user, " : ""}e.house, e.space, e.category, year`;

function rewrite(app, from, to) {
  for (const [name, paths] of Object.entries(PATHS)) {
    const collection = app.findCollectionByNameOrId(name);
    for (const rule of RULES) {
      let text = collection[rule];
      if (text === null || text === undefined) continue;
      for (const path of paths) text = text.split(from(path)).join(to(path));
      collection[rule] = text;
    }
    app.save(collection);
  }
}

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const houses = app.findCollectionByNameOrId("houses");
    houses.fields.add(
      // Not cascading: deleting a member's account just takes them off the list.
      new RelationField({ name: "members", collectionId: users.id, required: false, cascadeDelete: false, maxSelect: 20 }),
    );
    houses.listRule = MEMBER("");
    houses.viewRule = MEMBER("");
    houses.updateRule = "user = @request.auth.id && @request.body.user:isset = false && @request.body.members:isset = false";
    app.save(houses);

    rewrite(app, OWNER, MEMBER);

    const spaceCounts = app.findCollectionByNameOrId("space_counts");
    spaceCounts.viewQuery = SPACE_COUNTS(true);
    app.save(spaceCounts);
    const spend = app.findCollectionByNameOrId("spend_totals");
    spend.viewQuery = SPEND_TOTALS(true);
    app.save(spend);
  },
  (app) => {
    const spaceCounts = app.findCollectionByNameOrId("space_counts");
    spaceCounts.viewQuery = SPACE_COUNTS(false);
    app.save(spaceCounts);
    const spend = app.findCollectionByNameOrId("spend_totals");
    spend.viewQuery = SPEND_TOTALS(false);
    app.save(spend);

    rewrite(app, MEMBER, OWNER);

    const houses = app.findCollectionByNameOrId("houses");
    houses.listRule = OWNER("");
    houses.viewRule = OWNER("");
    houses.updateRule = "user = @request.auth.id && @request.body.user:isset = false";
    houses.fields.removeByName("members");
    app.save(houses);
  },
);
