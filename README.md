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
