const db = require("../config/db");

async function findByEmail(email) {
  const [rows] = await db.execute("SELECT * FROM admins WHERE email = ?", [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await db.execute("SELECT * FROM admins WHERE id = ?", [id]);
  return rows[0] || null;
}

/** Used only by scripts/createAdmin.js — there is no public signup route for admins. */
async function create({ name, email, hashedPassword }) {
  const [result] = await db.execute(
    "INSERT INTO admins (name, email, password) VALUES (?, ?, ?)",
    [name, email, hashedPassword]
  );
  return result.insertId;
}

module.exports = { findByEmail, findById, create };
