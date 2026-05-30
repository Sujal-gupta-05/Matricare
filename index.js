const express = require("express");
const app = express();
const port = 8080;
const path = require("path");
const { spawn } = require("child_process");
const axios = require("axios");

// ── Auto-start Python model server ──────────────────────────────
const modelScript = path.join(__dirname, "model_server.py");
const python = process.platform === "win32" ? "python" : "python3";
const modelProc = spawn(python, [modelScript], { stdio: "inherit" });

modelProc.on("error", (err) => {
  console.error("❌ Could not start model server:", err.message);
  console.error("   Make sure Python3 and model_server.py are present.");
});

// Kill Python cleanly when Node exits
process.on("exit", () => modelProc.kill());
process.on("SIGINT", () => {
  modelProc.kill();
  process.exit();
});
process.on("SIGTERM", () => {
  modelProc.kill();
  process.exit();
});
// ────────────────────────────────────────────────────────────────

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.listen(port, () => {
  console.log("✅ MatriCare running at http://localhost:8080");
});

app.get("/", (req, res) => {
  res.render("main");
});
app.get("/signup", (req, res) => {
  res.render("signup");
});
app.get("/login", (req, res) => {
  res.render("login");
});
app.get("/home", (req, res) => {
  res.render("home");
});
app.get("/yogaAndExercises", (req, res) => {
  res.render("yogaAndExercises");
});
app.get("/nutrition", (req, res) => {
  res.render("nutrition");
});
app.get("/riskTracker", (req, res) => {
  res.render("riskTracker");
});

// Proxy /predict to the Python model server
app.post("/predict", async (req, res) => {
  try {
    const response = await axios.post(
      "http://127.0.0.1:5001/predict",
      req.body
    );
    res.json(response.data);
  } catch (err) {
    res
      .status(503)
      .json({
        error:
          "Model server unavailable. It may still be starting — try again in a moment.",
      });
  }
});
