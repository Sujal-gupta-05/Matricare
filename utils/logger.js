/**
 * Single shared logger (Pino). Use it instead of console.*
 *   - inside a request handler:  req.log.error({ err }, "what failed")   (carries the request id)
 *   - anywhere else:             logger.error({ err }, "what failed")
 */
const pino = require("pino");

const isProd = process.env.NODE_ENV === "production";

// MySQL error messages can embed the offending VALUE, e.g.
//   Duplicate entry '9876543210' for key 'uq_users_mobile'
// so for DB errors we normally log only the error code and the stack frames.
// These codes describe the schema/query, never user data, so their message is safe
// and is exactly what you need to debug (e.g. "Unknown column 'u.xyz'").
const SAFE_DB_MESSAGES = new Set([
  "ER_BAD_FIELD_ERROR", // Unknown column ...
  "ER_NO_SUCH_TABLE", // Table ... doesn't exist
  "ER_PARSE_ERROR", // SQL syntax error
  "ER_BAD_NULL_ERROR", // Column ... cannot be null
  "ER_WRONG_VALUE_COUNT_ON_ROW",
]);

function errSerializer(e) {
  const isDbError = typeof e.code === "string" && e.code.startsWith("ER_");
  const hideMessage = isDbError && !SAFE_DB_MESSAGES.has(e.code);
  return {
    type: e.name,
    code: e.code,
    message: hideMessage ? `DB error ${e.code}` : e.message,
    stack: hideMessage ? (e.stack || "").split("\n").slice(1).join("\n") : e.stack,
  };
}

const logger = pino({
  level: process.env.LOG_LEVEL || (isProd ? "info" : "debug"),

  // Pretty, coloured logs while developing; plain JSON lines in production.
  transport: isProd ? undefined : { target: "pino-pretty", options: { translateTime: "HH:MM:ss" } },

  // Never let these reach the logs, whatever object they appear in.
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
      "*.password",
      "*.confirmPassword",
    ],
    censor: "[redacted]",
  },

  serializers: { err: errSerializer },
});

// pino-http builds its own per-request logger with its own `err` serializer,
// so app.js passes this one to it too (otherwise raw DB messages would leak).
logger.errSerializer = errSerializer;

module.exports = logger;