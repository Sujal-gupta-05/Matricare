# MatriCare

MatriCare is a healthcare platform designed to support pregnant women and ASHA workers. Mothers can track their pregnancy, log health readings, and get an instant risk assessment, while ASHA workers get a dashboard to monitor the mothers assigned to them, view alerts, and chat directly with them.

# Features

- User authentication (separate Mother and ASHA worker roles, with auto-login on signup)
- Maternal risk tracking — enter clinical readings (BP, sugar, hemoglobin, etc.) and get an instant ML-based risk assessment, with plain-language explanations for each parameter
- Risk history — a timeline of past assessments
- Automatic alerts when a mother's readings cross unsafe thresholds
- Pregnancy profile — auto-updating gestational week and a trimester progress tracker
- Nutrition guidance
- Yoga & exercise recommendations
- ASHA dashboard — view assigned mothers, their risk status, and appointments
- In-app chat between a mother and her ASHA worker
- Appointment scheduling

# Architecture

The app follows an MVC layout:

- `app.js` — entry point: wires up sessions, static assets, routers, and error handling.
- `routes/` — defines URLs and which middleware/controller handles each one.
- `controllers/` — request handling logic (reads input, calls models, renders a view or sends JSON).
- `models/` — all SQL lives here, one file per table (`User`, `MotherProfile`, `AshaProfile`, `RiskAssessment`, `AshaMotherMapping`, `Appointment`, `ChatRoom`, `ChatMessage`, `Notification`).
- `middleware/auth.js` — `isLoggedIn`, `isLoggedOut`, `isMother`, `isAsha` route guards.
- `utils/` — shared helpers: `wrapAsync` (async error forwarding), `ExpressError`, `pregnancy.js` (greeting/gestational-week math), `alerts.js` (sidebar alert badge), `alertEngine.js` (clinical thresholds).
- `views/`, `public/` — EJS templates and static assets (unchanged).
- `ml-service/` — the Python risk-prediction model server, auto-started by `app.js`.

# Tech Stack

**Frontend**
- HTML, CSS, JavaScript
- EJS (server-rendered templates)

**Backend**
- Node.js
- Express.js
- express-session (authentication/session handling)
- bcrypt (password hashing)

**Database**
- MySQL (via mysql2)

**Machine Learning Service**
- Python, Flask
- scikit-learn (Random Forest model for risk prediction)
- pandas, joblib
- Runs as a separate service, called from the Node backend via axios

**Deployment**
- Railway
