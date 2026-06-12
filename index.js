const express = require("express");
const app = express();
const db = require("./config/db");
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

app.listen(port, () => {
  console.log("✅ MatriCare running at http://localhost:8080");
});

app.get("/", (req, res) => {
  res.render("main");
});
app.get("/signup", (req, res) => {
  res.render("signup");
});

app.post("/signup", async (req, res) => {
  try {
    const { name, mobile, password, role } = req.body;

    // Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // SQL Query
    const sql = `
            INSERT INTO users(name, mobile, password, role)
            VALUES (?, ?, ?, ?)
        `;

    const values = [name, mobile, hashedPassword, role];

    await db.execute(sql, values);

    res.send("User Registered Successfully");
  } catch (err) {
    console.log(err);

    res.send("Signup Failed");
  }
});

app.get("/login", (req, res) => {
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

    // Find user
    const sql = `
            SELECT * FROM users
            WHERE mobile = ?
        `;

    const [users] = await db.execute(sql, [mobile]);

    console.log("USERS FOUND:", users);

    // User not found
    if (users.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const user = users[0];

    console.log("DB HASH:", user.password);

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);

    console.log("MATCH RESULT:", isMatch);

    if (!isMatch) {
      return res.status(401).json({ error: "Incorrect Password" });
    }

    // Store user in session

    req.session.user = {
      id: user.id,
      name: user.name,
      role: user.role,
    };

    // Check if profile exists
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

app.get("/setup-profile", isLoggedIn, async (req, res) => {
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );

  const profile = profiles.length > 0 ? profiles[0] : null;
  const editing = req.query.edit === "true";

  res.render("setUpProfile", {
    user: req.session.user,
    greeting,
    profile,
    editing,
  });
});

app.post("/setup-profile", isLoggedIn, async (req, res) => {
  try {
    const { age, height, weight, pregnancy_week, due_date, blood_group } =
      req.body;

    const [existing] = await db.execute(
      "SELECT * FROM mother_profiles WHERE user_id = ?",
      [req.session.user.id]
    );

    if (existing.length > 0) {
      // Update existing profile
      await db.execute(
        `UPDATE mother_profiles SET age=?, height=?, weight=?, pregnancy_week=?, due_date=?, blood_group=? WHERE user_id=?`,
        [
          age,
          height,
          weight,
          pregnancy_week,
          due_date,
          blood_group,
          req.session.user.id,
        ]
      );
    } else {
      // Insert new profile
      await db.execute(
        `INSERT INTO mother_profiles (user_id, age, height, pregnancy_week, due_date, blood_group, weight) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          req.session.user.id,
          age,
          height,
          pregnancy_week,
          due_date,
          blood_group,
          weight,
        ]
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

    let profile = null;

    if (profiles.length > 0) {
      profile = profiles[0];
    }

    const hour = new Date().getHours();

    let greeting = "Good Evening";

    if (hour < 12) {
      greeting = "Good Morning";
    } else if (hour < 17) {
      greeting = "Good Afternoon";
    }

    res.render("home", {
      user: req.session.user,
      profile,
      greeting,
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
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  res.render("yogaAndExercises", { user: req.session.user, profile, greeting });
});

app.get("/nutrition", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  res.render("nutrition", { user: req.session.user, profile, greeting });
});

app.get("/riskTracker", isLoggedIn, async (req, res) => {
  const [profiles] = await db.execute(
    "SELECT * FROM mother_profiles WHERE user_id = ?",
    [req.session.user.id]
  );
  const profile = profiles.length > 0 ? profiles[0] : null;
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  res.render("riskTracker", { user: req.session.user, profile, greeting });
});

// Fix tracker route mismatch
app.get("/tracker", isLoggedIn, async (req, res) => {
  res.redirect("/riskTracker");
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
    res.status(503).json({
      error:
        "Model server unavailable. It may still be starting — try again in a moment.",
    });
  }
});
