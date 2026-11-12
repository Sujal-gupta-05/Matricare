/**
 * Validates environment variables ONCE at startup.
 * If something required is missing/invalid, the app refuses to boot with a
 * clear message instead of failing later in a confusing way.
 *
 * Must be required AFTER dotenv has loaded the .env file (see app.js).
 */
const Joi = require("joi");
const crypto = require("crypto");

const schema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "production", "test").default("development"),
  PORT: Joi.number().port().default(8080),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port(),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow("").default(""), // local XAMPP/WAMP root often has no password
  DB_NAME: Joi.string().required(),

  SESSION_SECRET: Joi.string().min(32),
    MODEL_SERVICE_URL: Joi.string().uri().default("http://127.0.0.1:5001"),
  MODEL_PORT: Joi.number().port().default(5001),
  START_LOCAL_MODEL: Joi.boolean().default(true),
  LOG_LEVEL: Joi.string().valid("fatal", "error", "warn", "info", "debug", "trace"),
}).unknown(true); // other variables on the machine are fine

const { value: env, error } = schema.validate(process.env, { abortEarly: false });

if (error) {
  // Only the messages are printed (they never contain the values themselves).
  console.error("Invalid environment configuration:");
  error.details.forEach((d) => console.error("  - " + d.message));
  process.exit(1);
}

if (!env.SESSION_SECRET) {
  if (env.NODE_ENV === "production") {
    console.error("SESSION_SECRET is required (min 32 chars) when NODE_ENV=production");
    process.exit(1);
  }
  // Development only: a random per-run secret. Sessions reset on every restart, which is fine locally.
  env.SESSION_SECRET = crypto.randomBytes(32).toString("hex");
}

module.exports = env;
