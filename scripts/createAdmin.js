/**
 * Creates an admin account. This is the ONLY way an admin account gets
 * created — there is deliberately no signup route for it — so it's a
 * script you run yourself on the server/your machine, not a web form.
 *
 * Usage:
 *   node scripts/createAdmin.js "Full Name" "email@example.com" "aStrongPassword"
 */
require("dotenv").config();
const bcrypt = require("bcrypt");

const db = require("../config/db");
const Admin = require("../models/Admin");

async function main() {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.error("Usage: node scripts/createAdmin.js \"Full Name\" \"email@example.com\" \"password\"");
    process.exitCode = 1;
    return;
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exitCode = 1;
    return;
  }

  const existing = await Admin.findByEmail(email);
  if (existing) {
    console.error(`An admin with email "${email}" already exists.`);
    process.exitCode = 1;
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const id = await Admin.create({ name, email, hashedPassword });

  console.log(`✅ Admin created (id ${id}). Log in at /admin/login with:`);
  console.log(`   Email: ${email}`);
}

main()
  .catch((err) => {
    console.error("Failed to create admin:", err);
    process.exitCode = 1;
  })
  .finally(() => db.end());
