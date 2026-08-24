require("dotenv").config();
const mysql = require("mysql2/promise");

// Local MySQL (e.g. XAMPP/WAMP on localhost) doesn't speak SSL, but the
// production DB (Railway/TiDB Cloud) does. Only turn SSL on when we're
// clearly not talking to a local database, so both environments work
// with the same code.
const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(
  (process.env.DB_HOST || "").toLowerCase()
);

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || (isLocalHost ? 3306 : 4000),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  ssl: isLocalHost
    ? undefined
    : {
        rejectUnauthorized: true,
      },

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = db;