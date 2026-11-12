require("dotenv").config();

const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const express = require("express");
const session = require("express-session");
const pinoHttp = require("pino-http");

// Validated config (exits with a clear message if something required is missing).
// Must come after dotenv.config() above.
const env = require("./config/env");
const logger = require("./utils/logger");

const authRoutes = require("./routes/authRoutes");
const motherRoutes = require("./routes/motherRoutes");
const ashaRoutes = require("./routes/ashaRoutes");
const chatRoutes = require("./routes/chatRoutes");
const adminRoutes = require("./routes/adminRoutes");
const ExpressError = require("./utils/ExpressError");

const app = express();
const PORT = env.PORT;
const isProd = env.NODE_ENV === "production";

// ── View engine & static assets ────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// ── Request logging (after static so CSS/JS files don't flood the log) ──
// Every request gets an id (req.id). Use req.log.* in handlers so log lines carry it.
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = req.headers["x-request-id"] || crypto.randomUUID();
      res.setHeader("x-request-id", id);
      return id;
    },
    serializers: {
      err: logger.errSerializer, // keep DB error text (it contains user values) out of the logs
      // Query strings are dropped: this app puts names/messages in them (?success=...).
      req: (req) => ({ id: req.id, method: req.method, url: req.url.split("?")[0] }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
    customProps: (req) => ({ userId: req.session && req.session.user ? req.session.user.id : undefined }),
  })
);

// ── Body parsing (size-capped) ────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

// Behind a proxy (Railway/Render) req.ip would otherwise be the proxy's,
// putting every visitor in the same rate-limit bucket.
app.set("trust proxy", 1);

// ── Sessions ──────────────────────────────────────────────────────
// Behind a proxy (e.g. Railway) Express must trust it, otherwise "secure"
// cookies are never set. Harmless locally: it only switches on in production.
if (isProd) app.set("trust proxy", 1);

app.use(
  session({
    secret: env.SESSION_SECRET, // validated in config/env.js, no hardcoded fallback
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd, // HTTPS-only cookie in production, plain HTTP still works on localhost
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
    },
  })
);

// ── Prevent browser bfcache from showing stale pages on Back/Forward ──
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});


// ── Auto-start Python ML server (local development only) ──────────
let modelProcess = null;

if (env.START_LOCAL_MODEL) {
  const modelScript = path.join(__dirname, "ml-service", "model_server.py");
  const pythonBin = process.platform === "win32" ? "python" : "python3";

  modelProcess = spawn(pythonBin, [modelScript], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(env.MODEL_PORT) },
  });

  modelProcess.on("error", (err) => {
    logger.error(
      { err },
      "Could not start model server — make sure Python3 and model_server.py are present"
    );
  });

  const shutdownModelServer = () => {
    if (modelProcess && !modelProcess.killed) {
      modelProcess.kill();
    }
  };

  process.on("exit", shutdownModelServer);
  process.on("SIGINT", () => {
    shutdownModelServer();
    process.exit();
  });
  process.on("SIGTERM", () => {
    shutdownModelServer();
    process.exit();
  });
}


// ── Routes ────────────────────────────────────────────────────────
// ── Health check (Render / UptimeRobot) ───────────────────────────

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "MatriCare server is running",
  });
});

app.get("/", (req, res) =>
  res.render("main", {
    user: req.session.user || null,
    loggedOut: req.query.loggedout === "1",
  })
);

app.use("/", authRoutes);
app.use("/", motherRoutes);
app.use("/asha", ashaRoutes);
app.use("/api/chat", chatRoutes);
app.use("/admin", adminRoutes);

// ── 404 + centralized error handling ────────────────────────────────
app.use((req, res, next) => {
  next(new ExpressError(404, "Page not found"));
});

// Every error in the app ends up here. Rules:
//   - the full error goes to the LOGS (with the request id)
//   - the browser only sees the message if it is a 4xx you wrote yourself
//   - any 5xx (DB errors, bugs...) shows a generic message + the request id
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.statusCode || err.status || 500;

  // 5xx = our bug / outage -> full error with stack. 4xx = the caller's fault -> one short line.
  if (status >= 500) req.log.error({ err }, "request failed");
  else req.log.warn({ status, reason: err.message }, "request rejected");

  const message = status < 500 ? err.message : "Something went wrong. Please try again.";

  // fetch()/API callers get JSON, browsers navigating to a page get the error page.
  if (req.originalUrl.startsWith("/api/") || req.is("json")) {
    return res.status(status).json({ error: message, requestId: req.id });
  }
  // "Back" link on the error page: send a logged-in person to THEIR home, not the public landing page.
  let homeUrl = "/";
  if (req.session && req.session.admin) homeUrl = "/admin/dashboard";
  else if (req.session && req.session.user) homeUrl = req.session.user.role === "asha" ? "/asha/home" : "/home";

  res.status(status).render("error", { status, message, requestId: req.id, homeUrl });
});

// Anything that slips past every handler is logged instead of vanishing.
process.on("unhandledRejection", (err) => logger.error({ err }, "unhandledRejection"));
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaughtException");
  setTimeout(() => process.exit(1), 200); // give the logger a moment to flush
});

app.listen(PORT, () => {
  logger.info(`MatriCare running at http://localhost:${PORT}`);
  // Which database is this app really talking to? (no password is printed)
  logger.info(`Database: ${env.DB_NAME} @ ${env.DB_HOST}`);
});