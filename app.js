require("dotenv").config();

const path = require("path");
const { spawn } = require("child_process");
const express = require("express");
const session = require("express-session");

const authRoutes = require("./routes/authRoutes");
const motherRoutes = require("./routes/motherRoutes");
const ashaRoutes = require("./routes/ashaRoutes");
const chatRoutes = require("./routes/chatRoutes");
const adminRoutes = require("./routes/adminRoutes");
const ExpressError = require("./utils/ExpressError");

const app = express();
const PORT = process.env.PORT || 8080;

// ── View engine & static assets ────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// ── Body parsing ─────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Behind a proxy (Railway/Render) req.ip would otherwise be the proxy's,
// putting every visitor in the same rate-limit bucket.
app.set("trust proxy", 1);

// ── Sessions ──────────────────────────────────────────────────────
app.use(
  session({
    secret: process.env.SESSION_SECRET || "matricareSecretKey",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  })
);

// ── Prevent browser bfcache from showing stale pages on Back/Forward ──
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

// ── Auto-start the Python ML model server alongside Express ────────
const modelScript = path.join(__dirname, "ml-service", "model_server.py");
const pythonBin = process.platform === "win32" ? "python" : "python3";
const modelProcess = spawn(pythonBin, [modelScript], { stdio: "inherit" });

modelProcess.on("error", (err) => {
  console.error("Could not start model server:", err.message);
  console.error("   Make sure Python3 and model_server.py are present.");
});

const shutdownModelServer = () => modelProcess.kill();
process.on("exit", shutdownModelServer);
process.on("SIGINT", () => {
  shutdownModelServer();
  process.exit();
});
process.on("SIGTERM", () => {
  shutdownModelServer();
  process.exit();
});

// ── Routes ────────────────────────────────────────────────────────
app.get("/", (req, res) => res.render("main", { user: req.session.user || null }));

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
  const { statusCode = 500, message = "Something went wrong!" } = err;
  console.error(err);
  res.status(statusCode).send(message);
});

app.listen(PORT, () => {
  console.log(`✅ MatriCare running at http://localhost:${PORT}`);
});
