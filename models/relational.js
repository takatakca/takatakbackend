"use strict";
const db = require("../config/connectDb");

// Internal row operations shared by sessions and users. Identifiers are allowlisted
// and all values are bound separately. Conditional writes execute in one statement.
function repository(table, visible, hidden = []) {
  const columns = new Set([...visible, ...hidden]);
  function column(name) {
    if (!columns.has(name)) throw new Error("Unknown storage column");
    return '"' + name + '"';
  }
  function projection(fields = "") {
    const names = fields.split(" ").filter(Boolean);
    const explicit = names.filter(name => !name.startsWith("+"));
    const chosen = explicit.length ? explicit : visible;
    return [...new Set(["_id", ...chosen, ...names.map(name => name.replace(/^\+/, ""))])].map(column).join(", ");
  }
  function parameter(values, value) {
    values.push(value);
    return "$" + values.length;
  }
  function where(filter, values) {
    const terms = Object.entries(filter).map(([name, value]) => {
      if (name === "$or") return "(" + value.map(item => where(item, values)).join(" OR ") + ")";
      const key = column(name);
      if (value === null) return key + " IS NULL";
      if (typeof value === "object" && !(value instanceof Date)) {
        const [op] = Object.keys(value);
        if (Object.keys(value).length !== 1) throw new Error("Unsupported condition");
        if (op === "$exists" && value[op] === false) return key + " IS NULL";
        const comparator = { $lt: "<", $lte: "<=", $gt: ">" }[op];
        if (!comparator) throw new Error("Unsupported comparison");
        return key + " " + comparator + " " + parameter(values, value[op]);
      }
      return key + " = " + parameter(values, value);
    });
    if (!terms.length) throw new Error("Missing row filter");
    return terms.join(" AND ");
  }
  function selectable(run) {
    return { select: run, then: (resolve, reject) => run("").then(resolve, reject) };
  }
  function read(filter, limit, many) {
    return selectable(async fields => {
      const args = [];
      const sql = "SELECT " + projection(fields) + " FROM " + table + " WHERE " + where(filter, args) +
        " LIMIT " + parameter(args, limit);
      const { rows } = await db.query(sql, args);
      return many ? rows : rows[0] || null;
    });
  }
  function update(filter, changes, fields) {
    if (!filter._id) throw new Error("Conditional writes require a primary key");
    const args = [];
    const sets = [];
    for (const [op, entries] of Object.entries(changes)) {
      for (const [name, value] of Object.entries(entries)) {
        const key = column(name);
        let rhs;
        switch (op) {
          case "$set": rhs = parameter(args, value); break;
          case "$unset": rhs = "NULL"; break;
          case "$inc": rhs = key + " + " + parameter(args, value); break;
          case "$push": rhs = key + " || " + parameter(args, JSON.stringify([value])) + "::jsonb"; break;
          default: throw new Error("Unknown storage operation");
        }
        sets.push(key + " = " + rhs);
      }
    }
    if (columns.has("updatedAt")) sets.push('"updatedAt" = now()');
    const sql = "UPDATE " + table + " SET " + sets.join(", ") + " WHERE " + where(filter, args);
    return db.query(fields === undefined ? sql : sql + " RETURNING " + projection(fields), args);
  }
  return {
    findOne: filter => read(filter, 1, false),
    findById: id => read({ _id: id }, 1, false),
    find: filter => ({ limit: count => read(filter, count, true) }),
    findOneAndUpdate: (filter, changes) => selectable(async fields =>
      (await update(filter, changes, fields)).rows[0] || null),
    async updateOne(filter, changes) { return { matchedCount: (await update(filter, changes)).rowCount }; },
    async deleteOne(filter) {
      if (!filter._id) throw new Error("Deletion requires a primary key");
      const args = [];
      return db.query("DELETE FROM " + table + " WHERE " + where(filter, args), args);
    },
    async create(record, client = db, staging = false) {
      const target = staging ? "pg_temp.stage_" + table.split(".")[1] : table;
      const names = Object.keys(record);
      const values = names.map(name => name === "activity" ? JSON.stringify(record[name]) : record[name]);
      const sql = "INSERT INTO " + target + " (" + names.map(column).join(", ") + ") VALUES (" +
        names.map((_, i) => "$" + (i + 1)).join(", ") + ") RETURNING _id";
      return (await client.query(sql, values)).rows[0];
    },
  };
}
module.exports = repository;
