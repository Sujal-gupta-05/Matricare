const express = require("express");
const app = express();
const db = require("./config/db");
const { generateAlerts, countAlerts, getThresholds } = require("./utils/alertEngine");
console.log(db);
const bcrypt = require("bcrypt");
const port = 8080;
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
      secure: false,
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

// If an ASHA user somehow lands on a mother-only page, send them home.
const MOTHER_ONLY_PATHS = [
  "/home",
  "/setup-profile",
  "/yogaAndExercises",
  "/nutrition",
  "/riskTracker",
  "/tracker",
  "/alerts",
  "/history",
  "/predict",
  "/appointments",
  "/chat",
];
app.use((req, res, next) => {
  if (
    req.session.user &&
    req.session.user.role === "asha" &&
    MOTHER_ONLY_PATHS.includes(req.path)
  ) {
    return res.redirect("/asha/home");
  }
  next();
});

app.listen(port, () => {
  console.log("✅ MatriCare running at http://localhost:8080");
});

app.get("/", (req, res) => {
  res.render("main");
});

// If someone is already logged in and lands on /signup or /login (e.g. by
// pressing Back), send them onward instead of showing the form again.
function isLoggedOut(req, res, next) {
  if (req.session.user) {
    return res.redirect(req.session.user.role === "asha" ? "/asha/home" : "/home");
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
    if (err.code === "ER_DUP_ENTRY") {
      return res.send("This mobile number is already registered. Please log in instead.");
    }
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

    // ── ASHA workers get routed to their own setup/dashboard ──
    if (user.role === "asha") {
      const [ashaProfiles] = await db.execute(
        "SELECT * FROM asha_profiles WHERE user_id = ?",
        [user.id]
      );
      if (ashaProfiles.length === 0) {
        return res.json({ redirect: "/asha/setup-profile" });
      }
      return res.json({ redirect: "/asha/home" });
    }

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

function isMother(req, res, next) {
  if (req.session.user && req.session.user.role === "mother") return next();
  return res.status(403).send("This page is only available to mothers.");
}

function isAsha(req, res, next) {
  if (req.session.user && req.session.user.role === "asha") return next();
  return res.status(403).send("This page is only available to ASHA workers.");
}

/** Fetch the asha_profiles row for a given users.id (or null). */
async function getAshaProfile(userId) {
  const [rows] = await db.execute(
    "SELECT * FROM asha_profiles WHERE user_id = ?",
    [userId]
  );
  return rows.length > 0 ? rows[0] : null;
}

/** Fetch the mother_profiles row for a given users.id (or null). */
async function getMotherProfile(userId) {
  const [rows] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [userId]
  );
  return rows.length > 0 ? rows[0] : null;
}

/** True if this ASHA currently has an active mapping to this mother_profiles.id */
async function verifyMotherAccess(ashaId, motherId) {
  const [rows] = await db.execute(
    "SELECT * FROM asha_mother_mapping WHERE asha_id = ? AND mother_id = ? AND status = 'active'",
    [ashaId, motherId]
  );
  return rows.length > 0;
}

/** Get (or lazily create) the chat_rooms row linking a mother and an asha. */
async function getOrCreateChatRoom(motherId, ashaId) {
  const [existing] = await db.execute(
    "SELECT * FROM chat_rooms WHERE mother_id = ? AND asha_id = ?",
    [motherId, ashaId]
  );
  if (existing.length > 0) return existing[0];
  const [result] = await db.execute(
    "INSERT INTO chat_rooms (mother_id, asha_id) VALUES (?, ?)",
    [motherId, ashaId]
  );
  const [rows] = await db.execute("SELECT * FROM chat_rooms WHERE id = ?", [
    result.insertId,
  ]);
  return rows[0];
}

/** True if sessionUserId (a users.id) is a participant of this chat room. Returns the room row (with owning user ids) or null. */
async function verifyRoomAccess(roomId, sessionUserId) {
  const [rows] = await db.execute(
    `SELECT cr.*, mp.user_id AS mother_user_id, ap.user_id AS asha_user_id
     FROM chat_rooms cr
     JOIN mother_profiles mp ON mp.id = cr.mother_id
     JOIN asha_profiles ap ON ap.id = cr.asha_id
     WHERE cr.id = ?`,
    [roomId]
  );
  if (rows.length === 0) return null;
  const room = rows[0];
  if (room.mother_user_id !== sessionUserId && room.asha_user_id !== sessionUserId) {
    return null;
  }
  return room;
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
app.post("/predict", isLoggedIn, async (req, res) => {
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

// ══════════════════════════════════════════════════════════════
// ASHA WORKER ROUTES
// ══════════════════════════════════════════════════════════════

// ── ASHA profile setup ──────────────────────────────────────────
app.get("/asha/setup-profile", isLoggedIn, isAsha, async (req, res) => {
  const greeting = getGreeting();
  const ashaProfile = await getAshaProfile(req.session.user.id);
  const editing = req.query.edit === "true";
  res.render("ashaSetupProfile", {
    user: req.session.user,
    greeting,
    ashaProfile,
    editing,
  });
});

app.post("/asha/setup-profile", isLoggedIn, isAsha, async (req, res) => {
  try {
    const { employee_code, district, village, health_center, qualification, phone } =
      req.body;
    const existing = await getAshaProfile(req.session.user.id);

    if (existing) {
      await db.execute(
        `UPDATE asha_profiles
         SET employee_code=?, district=?, village=?, health_center=?, qualification=?, phone=?
         WHERE user_id=?`,
        [employee_code, district, village, health_center, qualification, phone, req.session.user.id]
      );
    } else {
      await db.execute(
        `INSERT INTO asha_profiles (user_id, employee_code, district, village, health_center, qualification, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.session.user.id, employee_code, district, village, health_center, qualification, phone]
      );
    }
    res.redirect("/asha/home");
  } catch (err) {
    console.error(err);
    res.send("Could not save ASHA profile — that employee code may already be registered.");
  }
});

// ── ASHA dashboard ───────────────────────────────────────────────
app.get("/asha/home", isLoggedIn, isAsha, async (req, res) => {
  try {
    const greeting = getGreeting();
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const [mothers] = await db.execute(
      `SELECT mp.id AS mother_id, u.name, u.mobile, mp.pregnancy_week, mp.due_date, mp.risk_status,
              (SELECT ra.risk_label FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_label,
              (SELECT ra.prediction FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_prediction,
              (SELECT ra.assessed_at FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_assessed_at
       FROM asha_mother_mapping amm
       JOIN mother_profiles mp ON mp.id = amm.mother_id
       JOIN users u ON u.id = mp.user_id
       WHERE amm.asha_id = ? AND amm.status = 'active'
       ORDER BY latest_prediction DESC, u.name ASC`,
      [ashaProfile.id]
    );

    const totalMothers = mothers.length;
    const highRiskCount = mothers.filter((m) => m.latest_prediction === 1).length;

    const [apptRows] = await db.execute(
      `SELECT COUNT(*) AS cnt FROM appointments
       WHERE asha_id = ? AND status IN ('Pending','Confirmed') AND appointment_date >= CURDATE()`,
      [ashaProfile.id]
    );
    const upcomingAppointments = apptRows[0].cnt;

    const [msgRows] = await db.execute(
      `SELECT COUNT(*) AS cnt
       FROM chat_messages cm
       JOIN chat_rooms cr ON cr.id = cm.room_id
       WHERE cr.asha_id = ? AND cm.sender_id != ? AND cm.is_read = 0`,
      [ashaProfile.id, req.session.user.id]
    );
    const unreadMessages = msgRows[0].cnt;

    res.render("ashaHome", {
      user: req.session.user,
      greeting,
      ashaProfile,
      mothers,
      totalMothers,
      highRiskCount,
      upcomingAppointments,
      unreadMessages,
    });
  } catch (err) {
    console.error("ASHA HOME ERROR:", err);
    res.status(500).send(err.message);
  }
});

// ── My Mothers: list + add ────────────────────────────────────────
app.get("/asha/mothers", isLoggedIn, isAsha, async (req, res) => {
  try {
    const greeting = getGreeting();
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const [mothers] = await db.execute(
      `SELECT mp.id AS mother_id, u.name, u.mobile, mp.pregnancy_week, mp.due_date, mp.blood_group,
              (SELECT ra.risk_label FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_label,
              (SELECT ra.prediction FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_prediction
       FROM asha_mother_mapping amm
       JOIN mother_profiles mp ON mp.id = amm.mother_id
       JOIN users u ON u.id = mp.user_id
       WHERE amm.asha_id = ? AND amm.status = 'active'
       ORDER BY u.name ASC`,
      [ashaProfile.id]
    );

    res.render("ashaMothers", {
      user: req.session.user,
      greeting,
      ashaProfile,
      mothers,
      error: req.query.error,
      success: req.query.success,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

app.post("/asha/mothers/add", isLoggedIn, isAsha, async (req, res) => {
  try {
    const { mobile } = req.body;
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const [users] = await db.execute(
      "SELECT * FROM users WHERE mobile = ? AND role = 'mother'",
      [mobile]
    );
    if (users.length === 0) {
      return res.redirect(
        "/asha/mothers?error=" + encodeURIComponent("No mother account found with that mobile number.")
      );
    }
    const motherUser = users[0];

    const motherProfile = await getMotherProfile(motherUser.id);
    if (!motherProfile) {
      return res.redirect(
        "/asha/mothers?error=" + encodeURIComponent("This mother hasn't completed her pregnancy profile yet.")
      );
    }

    const [existingMap] = await db.execute(
      "SELECT * FROM asha_mother_mapping WHERE asha_id = ? AND mother_id = ?",
      [ashaProfile.id, motherProfile.id]
    );

    if (existingMap.length > 0) {
      if (existingMap[0].status === "active") {
        return res.redirect(
          "/asha/mothers?error=" + encodeURIComponent("This mother is already in your list.")
        );
      }
      await db.execute(
        "UPDATE asha_mother_mapping SET status='active', assigned_date=CURDATE() WHERE id=?",
        [existingMap[0].id]
      );
    } else {
      await db.execute(
        "INSERT INTO asha_mother_mapping (asha_id, mother_id, status) VALUES (?, ?, 'active')",
        [ashaProfile.id, motherProfile.id]
      );
    }

    await getOrCreateChatRoom(motherProfile.id, ashaProfile.id);

    await db.execute(
      "INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)",
      [
        motherUser.id,
        "ASHA Assigned",
        `${req.session.user.name} is now your ASHA worker and can view your health logs.`,
      ]
    );

    res.redirect(
      "/asha/mothers?success=" + encodeURIComponent(`${motherUser.name} has been added to your list.`)
    );
  } catch (err) {
    console.error(err);
    res.redirect("/asha/mothers?error=" + encodeURIComponent("Something went wrong. Please try again."));
  }
});

// ── Mother detail (profile + full risk history) ───────────────────
app.get("/asha/mothers/:motherId", isLoggedIn, isAsha, async (req, res) => {
  try {
    const motherId = req.params.motherId;
    const greeting = getGreeting();
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const hasAccess = await verifyMotherAccess(ashaProfile.id, motherId);
    if (!hasAccess) return res.status(403).send("You don't have access to this mother's records.");

    const [mps] = await db.execute(
      `SELECT mp.*, u.name, u.mobile FROM mother_profiles mp JOIN users u ON u.id = mp.user_id WHERE mp.id = ?`,
      [motherId]
    );
    if (mps.length === 0) return res.status(404).send("Mother not found.");
    const mother = mps[0];

    const [rows] = await db.execute(
      `SELECT * FROM risk_assessments WHERE user_id = ? ORDER BY assessed_at DESC LIMIT 30`,
      [mother.user_id]
    );
    const assessments = rows.slice().reverse();

    const [appointments] = await db.execute(
      `SELECT * FROM appointments WHERE mother_id = ? AND asha_id = ? ORDER BY appointment_date DESC, appointment_time DESC LIMIT 10`,
      [motherId, ashaProfile.id]
    );

    res.render("ashaMotherDetail", {
      user: req.session.user,
      greeting,
      ashaProfile,
      mother,
      assessments,
      appointments,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

// ── Appointments: list + schedule + update status ─────────────────
app.get("/asha/appointments", isLoggedIn, isAsha, async (req, res) => {
  try {
    const greeting = getGreeting();
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const [mothers] = await db.execute(
      `SELECT mp.id AS mother_id, u.name FROM asha_mother_mapping amm
       JOIN mother_profiles mp ON mp.id = amm.mother_id
       JOIN users u ON u.id = mp.user_id
       WHERE amm.asha_id = ? AND amm.status = 'active' ORDER BY u.name ASC`,
      [ashaProfile.id]
    );

    const [appointments] = await db.execute(
      `SELECT a.*, u.name AS mother_name, u.mobile AS mother_mobile
       FROM appointments a
       JOIN mother_profiles mp ON mp.id = a.mother_id
       JOIN users u ON u.id = mp.user_id
       WHERE a.asha_id = ?
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      [ashaProfile.id]
    );

    res.render("ashaAppointments", {
      user: req.session.user,
      greeting,
      ashaProfile,
      mothers,
      appointments,
      error: req.query.error,
      success: req.query.success,
      presetMotherId: req.query.mother_id || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

app.post("/asha/appointments", isLoggedIn, isAsha, async (req, res) => {
  try {
    const { mother_id, appointment_date, appointment_time, purpose, hospital, notes } = req.body;
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const hasAccess = await verifyMotherAccess(ashaProfile.id, mother_id);
    if (!hasAccess) {
      return res.redirect("/asha/appointments?error=" + encodeURIComponent("Invalid mother selected."));
    }

    await db.execute(
      `INSERT INTO appointments (mother_id, asha_id, appointment_date, appointment_time, purpose, hospital, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [mother_id, ashaProfile.id, appointment_date, appointment_time, purpose, hospital, notes]
    );

    const [mps] = await db.execute("SELECT user_id FROM mother_profiles WHERE id = ?", [mother_id]);
    if (mps.length > 0) {
      await db.execute(
        "INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)",
        [
          mps[0].user_id,
          "New Appointment",
          `Your ASHA worker scheduled a check-up on ${appointment_date} at ${appointment_time}.`,
        ]
      );
    }

    res.redirect("/asha/appointments?success=" + encodeURIComponent("Appointment scheduled."));
  } catch (err) {
    console.error(err);
    res.redirect("/asha/appointments?error=" + encodeURIComponent("Could not schedule appointment."));
  }
});

app.post("/asha/appointments/:id/status", isLoggedIn, isAsha, async (req, res) => {
  try {
    const { status } = req.body;
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const [rows] = await db.execute("SELECT * FROM appointments WHERE id = ? AND asha_id = ?", [
      req.params.id,
      ashaProfile.id,
    ]);
    if (rows.length === 0) {
      return res.redirect("/asha/appointments?error=" + encodeURIComponent("Appointment not found."));
    }

    await db.execute("UPDATE appointments SET status = ? WHERE id = ?", [status, req.params.id]);

    const [mps] = await db.execute("SELECT user_id FROM mother_profiles WHERE id = ?", [
      rows[0].mother_id,
    ]);
    if (mps.length > 0) {
      await db.execute(
        "INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)",
        [
          mps[0].user_id,
          "Appointment Update",
          `Your appointment on ${rows[0].appointment_date} is now marked as ${status}.`,
        ]
      );
    }

    res.redirect("/asha/appointments?success=" + encodeURIComponent("Appointment updated."));
  } catch (err) {
    console.error(err);
    res.redirect("/asha/appointments?error=" + encodeURIComponent("Could not update appointment."));
  }
});

// ── ASHA opens the chat thread with one specific mother ────────────
app.get("/asha/chat/:motherId", isLoggedIn, isAsha, async (req, res) => {
  try {
    const greeting = getGreeting();
    const ashaProfile = await getAshaProfile(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const hasAccess = await verifyMotherAccess(ashaProfile.id, req.params.motherId);
    if (!hasAccess) return res.status(403).send("You don't have access to this mother's chat.");

    const [mps] = await db.execute(
      "SELECT mp.*, u.name FROM mother_profiles mp JOIN users u ON u.id = mp.user_id WHERE mp.id = ?",
      [req.params.motherId]
    );
    if (mps.length === 0) return res.status(404).send("Mother not found.");
    const mother = mps[0];

    const room = await getOrCreateChatRoom(mother.id, ashaProfile.id);

    res.render("ashaChat", { user: req.session.user, greeting, ashaProfile, mother, room });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

// ══════════════════════════════════════════════════════════════
// MOTHER-SIDE: Appointments & Chat with her ASHA
// ══════════════════════════════════════════════════════════════

app.get("/appointments", isLoggedIn, isMother, async (req, res) => {
  try {
    const greeting = getGreeting();
    const profile = await getMotherProfile(req.session.user.id);
    const { alertCount } = await getAlertData(req.session.user.id);

    let appointments = [];
    if (profile) {
      const [rows] = await db.execute(
        `SELECT a.*, u.name AS asha_name, ap.phone AS asha_phone
         FROM appointments a
         JOIN asha_profiles ap ON ap.id = a.asha_id
         JOIN users u ON u.id = ap.user_id
         WHERE a.mother_id = ?
         ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
        [profile.id]
      );
      appointments = rows;
    }

    res.render("appointments", { user: req.session.user, greeting, profile, alertCount, appointments });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

app.get("/chat", isLoggedIn, isMother, async (req, res) => {
  try {
    const greeting = getGreeting();
    const profile = await getMotherProfile(req.session.user.id);
    const { alertCount } = await getAlertData(req.session.user.id);

    if (!profile) return res.redirect("/setup-profile");

    const [maps] = await db.execute(
      `SELECT amm.*, ap.id AS asha_profile_id, ap.health_center, ap.phone, u.name AS asha_name
       FROM asha_mother_mapping amm
       JOIN asha_profiles ap ON ap.id = amm.asha_id
       JOIN users u ON u.id = ap.user_id
       WHERE amm.mother_id = ? AND amm.status = 'active'
       ORDER BY amm.assigned_date DESC LIMIT 1`,
      [profile.id]
    );

    if (maps.length === 0) {
      return res.render("chat", { user: req.session.user, greeting, profile, alertCount, asha: null, room: null });
    }

    const asha = maps[0];
    const room = await getOrCreateChatRoom(profile.id, asha.asha_profile_id);

    res.render("chat", { user: req.session.user, greeting, profile, alertCount, asha, room });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

// ══════════════════════════════════════════════════════════════
// SHARED CHAT API — used by both the mother chat page and the
// ASHA chat page. Access is verified per-room on every call.
// ══════════════════════════════════════════════════════════════

app.get("/api/chat/:roomId/messages", isLoggedIn, async (req, res) => {
  try {
    const room = await verifyRoomAccess(req.params.roomId, req.session.user.id);
    if (!room) return res.status(403).json({ error: "Access denied" });

    const [messages] = await db.execute(
      `SELECT cm.*, u.name AS sender_name FROM chat_messages cm
       JOIN users u ON u.id = cm.sender_id
       WHERE cm.room_id = ? ORDER BY cm.sent_at ASC`,
      [req.params.roomId]
    );

    // Mark incoming messages (from the other party) as read
    await db.execute(
      "UPDATE chat_messages SET is_read = 1 WHERE room_id = ? AND sender_id != ?",
      [req.params.roomId, req.session.user.id]
    );

    res.json({ messages, currentUserId: req.session.user.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load messages" });
  }
});

app.post("/api/chat/:roomId/send", isLoggedIn, async (req, res) => {
  try {
    const room = await verifyRoomAccess(req.params.roomId, req.session.user.id);
    if (!room) return res.status(403).json({ error: "Access denied" });

    const message = (req.body.message || "").trim();
    if (!message) return res.status(400).json({ error: "Empty message" });

    await db.execute(
      "INSERT INTO chat_messages (room_id, sender_id, message) VALUES (?, ?, ?)",
      [req.params.roomId, req.session.user.id, message]
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not send message" });
  }
});