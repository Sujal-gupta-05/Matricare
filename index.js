const express = require("express");
const app = express();
const db = require("./config/db");
const { generateAlerts, countAlerts, getThresholds } = require("./utils/alertEngine");
console.log(db);
const bcrypt = require("bcrypt");
const port = process.env.PORT || 8080;
const path = require("path");
const { spawn } = require("child_process");
const axios = require("axios");
const session = require("express-session");
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: "matricareSecretKey",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // set to true once served over HTTPS in production
      httpOnly: true, // prevents client-side JS from reading the session cookie
      sameSite: "lax", // basic CSRF hardening for cross-site requests
    },
  })
);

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

// ── Prevent browser bfcache from showing stale pages on Back/Forward ──
// Without this, hitting the Back button after login/logout just repaints
// a cached copy of the old page (e.g. login/signup) instead of asking the
// server again, so it looks like you're "still logged out" or "still on
// signup" even though the session state has actually changed.
app.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

app.listen(port, () => {
  console.log(`Server running on ${port}`);
});

app.get("/", (req, res) => {
  res.render("main");
});

// If someone is already logged in and lands on /signup or /login (e.g. by
// pressing Back), send them onward instead of showing the form again.
function isLoggedOut(req, res, next) {
  if (req.session.user) {
    return res.redirect("/home");
  }
  next();
}

app.get("/signup", isLoggedOut, (req, res) => {
  res.render("signup");
});

app.post("/signup", async (req, res) => {
  try {
    const { name, mobile, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = `INSERT INTO users(name, mobile, password, role) VALUES (?, ?, ?, ?)`;
    const values = [name, mobile, hashedPassword, role];
    await db.execute(sql, values);
    res.send("User Registered Successfully");
  } catch (err) {
    console.log(err);
    res.send("Signup Failed");
  }
});

app.get("/login", isLoggedOut, (req, res) => {
  res.render("login");
});

app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
      return res.send("Error logging out");
    }
    // Belt-and-suspenders: session.destroy() invalidates the session
    // server-side, but the browser may still hold the old cookie until a
    // new one is issued. Clearing it explicitly avoids any stale
    // session-id cookie lingering client-side.
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

app.post("/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;
    console.log("MOBILE:", mobile);
    console.log("PASSWORD:", password);

    const sql = `SELECT * FROM users WHERE mobile = ?`;
    const [users] = await db.execute(sql, [mobile]);
    console.log("USERS FOUND:", users);

    if (users.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const user = users[0];
    console.log("DB HASH:", user.password);

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("MATCH RESULT:", isMatch);

    if (!isMatch) {
      return res.status(401).json({ error: "Incorrect Password" });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      role: user.role,
    };

    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [user.id]
    );

    if (profiles.length === 0) {
      return res.json({ redirect: "/setup-profile" });
    }

    return res.json({ redirect: "/home" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Login Failed" });
  }
});

function isLoggedIn(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.redirect("/login");
  }
}

/**
 * Auth guard for AJAX/fetch endpoints (as opposed to full page loads).
 * A server-side redirect (used by isLoggedIn) is wrong here: fetch()
 * silently follows 302s and hands the caller the *login page's HTML*
 * with a 200 status, which breaks res.json() parsing on the client and
 * surfaces as a confusing "Unexpected token '<'" error instead of a
 * clean "please log in again" message. Returning 401 JSON lets the
 * client detect the expired session and redirect itself properly.
 */
function requireAuthApi(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ error: "Session expired. Please log in again.", redirect: "/login" });
  }
}

/**
 * Shared helper — fetches the latest assessment for the current user
 * and returns { latestAssessment, alertCount }.
 * Never throws; on DB error, returns safe defaults.
 */
async function getAlertData(userId) {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM risk_assessments
       WHERE user_id = ?
       ORDER BY assessed_at DESC
       LIMIT 1`,
      [userId]
    );
    const latestAssessment = rows.length > 0 ? rows[0] : null;
    const alertCount = countAlerts(latestAssessment);
    return { latestAssessment, alertCount };
  } catch (err) {
    console.error("getAlertData error:", err.message);
    return { latestAssessment: null, alertCount: 0 };
  }
}

// ── Greeting helper ─────────────────────────────────────────────
function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
}

// ── Routes ──────────────────────────────────────────────────────

app.get("/setup-profile", isLoggedIn, async (req, res) => {
  const greeting = getGreeting();
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const editing = req.query.edit === "true";
  const { alertCount } = await getAlertData(req.session.user.id);

  res.render("setUpProfile", {
    user: req.session.user,
    greeting,
    profile,
    editing,
    alertCount,
  });
});

app.post("/setup-profile", isLoggedIn, async (req, res) => {
  try {
    const { age, height, weight, pregnancy_week, due_date, blood_group } = req.body;

    const [existing] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );

    if (existing.length > 0) {
      await db.execute(
        `UPDATE mother_profiles SET age=?, height=?, weight=?, pregnancy_week=?, due_date=?, blood_group=? WHERE user_id=?`,
        [age, height, weight, pregnancy_week, due_date, blood_group, req.session.user.id]
      );
    } else {
      await db.execute(
        `INSERT INTO mother_profiles (user_id, age, height, pregnancy_week, due_date, blood_group, weight) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.session.user.id, age, height, pregnancy_week, due_date, blood_group, weight]
      );
    }

    res.redirect("/home");
  } catch (err) {
    console.log(err);
    res.send("Profile Save Failed");
  }
});

app.get("/home", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? profiles[0] : null;
    const greeting = getGreeting();
    const { alertCount } = await getAlertData(req.session.user.id);

    res.render("home", {
      user: req.session.user,
      profile,
      greeting,
      alertCount,
    });
  } catch (err) {
    console.log("HOME ERROR");
    console.log(err);
    res.send(err.message);
  }
});

app.get("/yogaAndExercises", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("yogaAndExercises", { user: req.session.user, profile, greeting, alertCount });
});

app.get("/nutrition", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("nutrition", { user: req.session.user, profile, greeting, alertCount });
});

app.get("/riskTracker", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("riskTracker", { user: req.session.user, profile, greeting, alertCount });
});

// Fix tracker route mismatch
app.get("/tracker", isLoggedIn, async (req, res) => {
  res.redirect("/riskTracker");
});

// ── Alerts page ─────────────────────────────────────────────────
app.get("/alerts", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? profiles[0] : null;
    const greeting = getGreeting();

    // Fetch the most recent assessment
    const [rows] = await db.execute(
      `SELECT * FROM risk_assessments
       WHERE user_id = ?
       ORDER BY assessed_at DESC
       LIMIT 1`,
      [req.session.user.id]
    );
    const latestAssessment = rows.length > 0 ? rows[0] : null;

    // Generate structured alerts and count
    const alerts = generateAlerts(latestAssessment);
    const alertCount = alerts.length;
    const thresholds = getThresholds();

    res.render("alerts", {
      user: req.session.user,
      profile,
      greeting,
      latestAssessment,
      alerts,
      alertCount,
      thresholds,
    });
  } catch (err) {
    console.error("ALERTS ERROR:", err);
    res.status(500).send("Could not load alerts.");
  }
});

// Proxy /predict to the Python model server — save result to DB
app.post("/predict", requireAuthApi, async (req, res) => {
  try {
    const response = await axios.post(
      "http://127.0.0.1:5001/predict",
      req.body
    );
    const data = response.data;

    // Persist to risk_assessments
    try {
      const b = req.body;
      await db.execute(
        `INSERT INTO risk_assessments
          (user_id, age, gravida, para, living, abortion, death,
           systolic_bp, diastolic_bp, body_temp, heart_rate, rr,
           rbs, hb, hba1c,
           prediction, risk_label, prob_no_risk, prob_high_risk)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          req.session.user.id,
          b.Age, b.G, b.P, b.L, b.A, b.D,
          b.SystolicBP, b.DiastolicBP, b.BodyTemp, b.HeartRate, b.RR,
          b.RBS, b.HB, b.HBA1C,
          data.prediction,
          data.label,
          data.probability?.no_risk ?? null,
          data.probability?.high_risk ?? null,
        ]
      );
    } catch (dbErr) {
      console.error("Failed to save assessment:", dbErr.message);
    }

    res.json(data);
  } catch (err) {
    res.status(503).json({
      error:
        "Model server unavailable. It may still be starting — try again in a moment.",
    });
  }
});

// History page — last 30 assessments for the logged-in user
app.get("/history", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? profiles[0] : null;
    const greeting = getGreeting();
    const { alertCount } = await getAlertData(req.session.user.id);

    const [rows] = await db.execute(
      `SELECT * FROM risk_assessments
       WHERE user_id = ?
       ORDER BY assessed_at DESC
       LIMIT 30`,
      [req.session.user.id]
    );

    // Reverse so charts go oldest → newest
    const assessments = rows.slice().reverse();

    res.render("history", {
      user: req.session.user,
      profile,
      greeting,
      assessments,
      alertCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Could not load history.");
  }
});