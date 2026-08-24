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
const modelScript = path.join(__dirname, "ml-service", "model_server.py");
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
    const [result] = await db.execute(sql, values);

    // Auto-login right after signup — create the session immediately
    // instead of sending the new user to /login to sign in again.
    req.session.user = {
      id: result.insertId,
      name,
      role,
    };

    const redirect = role === "asha" ? "/asha/setup-profile" : "/setup-profile";
    res.json({ success: true, redirect });
  } catch (err) {
    console.log(err);
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ error: "This mobile number is already registered. Please log in instead." });
    }
    res.status(500).json({ error: "Signup Failed" });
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
    // Belt-and-braces: also drop the (now meaningless) session cookie
    // from the browser so nothing lingers client-side after logout.
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

app.post("/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;

    const sql = `SELECT * FROM users WHERE mobile = ?`;
    const [users] = await db.execute(sql, [mobile]);

    if (users.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Incorrect Password" });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      role: user.role,
    };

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

async function getAshaProfile(userId) {
  const [rows] = await db.execute(
    "SELECT * FROM asha_profiles WHERE user_id = ?",
    [userId]
  );
  return rows.length > 0 ? rows[0] : null;
}

async function getMotherProfile(userId) {
  const [rows] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [userId]
  );
  return rows.length > 0 ? attachCurrentWeek(rows[0]) : null;
}

async function verifyMotherAccess(ashaId, motherId) {
  const [rows] = await db.execute(
    "SELECT * FROM asha_mother_mapping WHERE asha_id = ? AND mother_id = ? AND status = 'active'",
    [ashaId, motherId]
  );
  return rows.length > 0;
}

/**
 * Get (or lazily create) the chat_rooms row linking a mother and an asha.
 * With the new UNIQUE(mother_id, asha_id) constraint, two concurrent
 * calls can both miss the SELECT and both attempt the INSERT — one
 * wins, one now gets ER_DUP_ENTRY instead of a duplicate row. We catch
 * that and just re-select instead of crashing.
 */
async function getOrCreateChatRoom(motherId, ashaId) {
  const [existing] = await db.execute(
    "SELECT * FROM chat_rooms WHERE mother_id = ? AND asha_id = ?",
    [motherId, ashaId]
  );
  if (existing.length > 0) return existing[0];

  try {
    const [result] = await db.execute(
      "INSERT INTO chat_rooms (mother_id, asha_id) VALUES (?, ?)",
      [motherId, ashaId]
    );
    const [rows] = await db.execute("SELECT * FROM chat_rooms WHERE id = ?", [
      result.insertId,
    ]);
    return rows[0];
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      const [rows] = await db.execute(
        "SELECT * FROM chat_rooms WHERE mother_id = ? AND asha_id = ?",
        [motherId, ashaId]
      );
      return rows[0];
    }
    throw err;
  }
}

/**
 * True if sessionUserId (a users.id) is a participant of this chat room.
 * Uses LEFT JOIN on asha_profiles now that chat_rooms.asha_id can be
 * NULL (ON DELETE SET NULL if the ASHA's account is removed) — an
 * INNER JOIN would silently drop those rooms from the result and make
 * a legitimate mother lose access to her own chat history.
 */
async function verifyRoomAccess(roomId, sessionUserId) {
  const [rows] = await db.execute(
    `SELECT cr.*, mp.user_id AS mother_user_id, ap.user_id AS asha_user_id
     FROM chat_rooms cr
     JOIN mother_profiles mp ON mp.id = cr.mother_id
     LEFT JOIN asha_profiles ap ON ap.id = cr.asha_id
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
 * @param {number} userId
 *
 * "Viewed" state is persisted on users.last_viewed_assessment_id (not the
 * session) so it survives logout/login — a fresh login must not bring the
 * badge back for an assessment the mother already looked at.
 */
async function getAlertData(userId) {
  try {
    const [rows] = await db.execute(
      `SELECT ra.*, u.last_viewed_assessment_id
       FROM risk_assessments ra
       JOIN users u ON u.id = ra.user_id
       WHERE ra.user_id = ?
       ORDER BY ra.assessed_at DESC
       LIMIT 1`,
      [userId]
    );
    const latestAssessment = rows.length > 0 ? rows[0] : null;
    let alertCount = countAlerts(latestAssessment);

    if (
      latestAssessment &&
      latestAssessment.last_viewed_assessment_id === latestAssessment.id
    ) {
      alertCount = 0;
    }

    return { latestAssessment, alertCount };
  } catch (err) {
    console.error("getAlertData error:", err.message);
    return { latestAssessment: null, alertCount: 0 };
  }
}

function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
}

/**
 * Pregnancy week is entered once at profile setup and, previously,
 * just sat there forever — it never advanced as real time passed.
 * due_date is derived from that same week at save time (see the
 * auto-calc script in setUpProfile.ejs: due_date = today + (40 -
 * week) * 7 days), so the *current* week can always be recovered
 * from due_date on every read. That keeps the number correct on
 * every login/page view without needing a cron job or extra column.
 */
function computeCurrentWeek(dueDate) {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  const today = new Date();
  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemaining = Math.round((due - today) / msPerDay);
  let week = Math.round(40 - daysRemaining / 7);
  if (week < 1) week = 1;
  if (week > 42) week = 42;
  return week;
}

// Mutates (and returns) a mother_profiles row so its pregnancy_week
// always reflects "today", not just the value typed in at setup time.
function attachCurrentWeek(profile) {
  if (profile && profile.due_date) {
    profile.pregnancy_week = computeCurrentWeek(profile.due_date);
  }
  return profile;
}

// ── Routes ──────────────────────────────────────────────────────

app.get("/setup-profile", isLoggedIn, async (req, res) => {
  const greeting = getGreeting();
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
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

/**
 * With mother_profiles.user_id now UNIQUE, a race between two
 * concurrent submits (double-click, retried request) can hit
 * ER_DUP_ENTRY on the INSERT branch even though the initial SELECT
 * found nothing. Caught below with a friendly message instead of a
 * raw 500.
 */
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
    if (err.code === "ER_DUP_ENTRY") {
      return res.redirect("/home");
    }
    res.send("Profile Save Failed");
  }
});

app.get("/home", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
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
  const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("yogaAndExercises", { user: req.session.user, profile, greeting, alertCount });
});

app.get("/nutrition", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("nutrition", { user: req.session.user, profile, greeting, alertCount });
});

app.get("/riskTracker", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
  const greeting = getGreeting();
  const { alertCount } = await getAlertData(req.session.user.id);
  res.render("riskTracker", { user: req.session.user, profile, greeting, alertCount });
});

app.get("/tracker", isLoggedIn, async (req, res) => {
  res.redirect("/riskTracker");
});

app.get("/alerts", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
    const greeting = getGreeting();

    const [rows] = await db.execute(
      `SELECT ra.*, u.last_viewed_assessment_id
       FROM risk_assessments ra
       JOIN users u ON u.id = ra.user_id
       WHERE ra.user_id = ?
       ORDER BY ra.assessed_at DESC
       LIMIT 1`,
      [req.session.user.id]
    );
    const latestAssessment = rows.length > 0 ? rows[0] : null;

    const alerts = generateAlerts(latestAssessment);
    const thresholds = getThresholds();

    // Was this exact assessment already looked at on a previous visit
    // to this page (even in an earlier login session)? If so, the
    // warning cards/summary below shouldn't show again — the reference
    // table still reflects the real status of every parameter either way.
    const alreadyViewed =
      !!latestAssessment &&
      latestAssessment.last_viewed_assessment_id === latestAssessment.id;

    // The mother is looking at these alerts right now — persist that
    // against her user row (not the session) so it survives logout/login,
    // and clears the sidebar badge here and on every other page.
    if (latestAssessment && !alreadyViewed) {
      await db.execute(
        "UPDATE users SET last_viewed_assessment_id = ? WHERE id = ?",
        [latestAssessment.id, req.session.user.id]
      );
    }
    const alertCount = 0;

    res.render("alerts", {
      user: req.session.user,
      profile,
      greeting,
      latestAssessment,
      alerts,
      alertCount,
      alreadyViewed,
      thresholds,
    });
  } catch (err) {
    console.error("ALERTS ERROR:", err);
    res.status(500).send("Could not load alerts.");
  }
});

/**
 * Proxy /predict to the Python model server, then persist the result.
 * mother_profiles.risk_status is a denormalized field the old schema
 * never kept in sync — nothing wrote to it after the initial profile
 * creation. TiDB has no triggers, so the sync happens here, in the
 * same request, wrapped in a transaction with the risk_assessments
 * INSERT so the two writes succeed or fail together.
 */
app.post("/predict", isLoggedIn, async (req, res) => {
  let response;
  try {
    const MODEL_SERVICE_URL = process.env.MODEL_SERVICE_URL || "http://127.0.0.1:5001";
    response = await axios.post(`${MODEL_SERVICE_URL}/predict`, req.body);
  }catch(err){
    return res.status(503).json({
      error:
        "Model server unavailable. It may still be starting — try again in a moment.",
    });
  }

  const data = response.data;
  const b = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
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

    await conn.execute(
      "UPDATE mother_profiles SET risk_status = ? WHERE user_id = ?",
      [data.label, req.session.user.id]
    );

    await conn.commit();
  } catch (dbErr) {
    await conn.rollback();
    console.error("Failed to save assessment:", dbErr.message);
    // Model already returned a result — still show it to the user,
    // just log that persistence failed rather than failing the request.
  } finally {
    conn.release();
  }

  res.json(data);
});

app.get("/history", isLoggedIn, async (req, res) => {
  try {
    const [profiles] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );
    const profile = profiles.length > 0 ? attachCurrentWeek(profiles[0]) : null;
    const greeting = getGreeting();
    const { alertCount } = await getAlertData(req.session.user.id);

    const [rows] = await db.execute(
      `SELECT * FROM risk_assessments
       WHERE user_id = ?
       ORDER BY assessed_at DESC
       LIMIT 30`,
      [req.session.user.id]
    );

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
    mothers.forEach(attachCurrentWeek);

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
    mothers.forEach(attachCurrentWeek);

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

/**
 * Adding a mother to an ASHA's list. The new uq_one_active_asha_per_mother
 * constraint (generated column on asha_mother_mapping) can now reject
 * this INSERT/UPDATE if the mother already has an active mapping with
 * a *different* ASHA — a case the old code never checked for, since it
 * only looked for an existing row scoped to (this asha_id, mother_id).
 * Both branches below now catch ER_DUP_ENTRY and explain the real reason.
 */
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

    try {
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
    } catch (mapErr) {
      if (mapErr.code === "ER_DUP_ENTRY") {
        return res.redirect(
          "/asha/mothers?error=" +
            encodeURIComponent("This mother is already assigned to another ASHA worker.")
        );
      }
      throw mapErr;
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
    const mother = attachCurrentWeek(mps[0]);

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

/**
 * appointments.asha_id can now be NULL (ON DELETE SET NULL), so the
 * old INNER JOIN to asha_profiles would silently drop any appointment
 * whose ASHA account was later removed — a mother would lose visibility
 * into her own past checkup. Switched to LEFT JOIN; views/appointments.ejs
 * should guard `a.asha_name` with a fallback (e.g. "ASHA no longer available").
 */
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
         LEFT JOIN asha_profiles ap ON ap.id = a.asha_id
         LEFT JOIN users u ON u.id = ap.user_id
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
// SHARED CHAT API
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