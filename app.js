
require("dotenv").config();

const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const express = require("express");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const db = require("./config/db");
const pinoHttp = require("pino-http");

// Validated config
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

// ── Request logging ────────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = req.headers["x-request-id"] || crypto.randomUUID();
      res.setHeader("x-request-id", id);
      return id;
    },
    serializers: {
      err: logger.errSerializer,
      req: (req) => ({
        id: req.id,
        method: req.method,
        url: req.url.split("?")[0],
      }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
    customProps: (req) => ({
      userId: req.session && req.session.user
        ? req.session.user.id
        : undefined,
    }),
  })
);

// ── Body parsing ───────────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

// Behind a proxy (Render/Railway)
app.set("trust proxy", 1);

// ── Sessions ───────────────────────────────────────────────────────
if (isProd) app.set("trust proxy", 1);

// Persistent MySQL session store using the existing TiDB connection pool
const sessionStore = new MySQLStore({}, db);

app.use(
  session({
    store: sessionStore,
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

// ── Prevent browser bfcache from showing stale pages ───────────────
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

// ── Routes ─────────────────────────────────────────────────────────

// Health check (Render / UptimeRobot)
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

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.statusCode || err.status || 500;

  if (status >= 500) req.log.error({ err }, "request failed");
  else req.log.warn({ status, reason: err.message }, "request rejected");

  const message = status < 500
    ? err.message
    : "Something went wrong. Please try again.";

  if (req.originalUrl.startsWith("/api/") || req.is("json")) {
    return res.status(status).json({
      error: message,
      requestId: req.id,
    });
  }

  let homeUrl = "/";
  if (req.session && req.session.admin) {
    homeUrl = "/admin/dashboard";
  } else if (req.session && req.session.user) {
    homeUrl = req.session.user.role === "asha"
      ? "/asha/home"
      : "/home";
  }

  res.status(status).render("error", {
    status,
    message,
    requestId: req.id,
    homeUrl,
  });
});

// ── Process-level error handling ────────────────────────────────────
process.on("unhandledRejection", (err) =>
  logger.error({ err }, "unhandledRejection")
);

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaughtException");
  setTimeout(() => process.exit(1), 200);
});

// ── Start server ───────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`MatriCare running at http://localhost:${PORT}`);
  logger.info(`Database: ${env.DB_NAME} @ ${env.DB_HOST}`);
});
