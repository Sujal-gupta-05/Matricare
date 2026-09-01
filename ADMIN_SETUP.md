# Admin Approval Module — Setup

## What's new vs what's modified

**New files**
- `database/migrations/001_admin_approval.sql` — run this once against your existing DB
- `models/Admin.js`, `models/AdminAction.js`
- `middleware/adminAuth.js`, `middleware/ashaApproval.js`
- `controllers/adminController.js`
- `routes/adminRoutes.js`
- `scripts/createAdmin.js`
- `public/admin.css`, `public/admin.js`
- `views/adminLogin.ejs`, `views/adminDashboard.ejs`, `views/adminAshaDetail.ejs`, `views/ashaPendingApproval.ejs`

**Modified files** (copy over your existing ones)
- `database/schema.sql` — updated so a *fresh* DB already includes the admin tables (you don't need the migration if you're starting from scratch)
- `models/AshaProfile.js` — added status/approval queries
- `controllers/ashaController.js` — profile save now redirects based on approval status; added `renderPendingApproval`
- `controllers/authController.js` — login now redirects a pending/rejected ASHA to the review page instead of her dashboard
- `routes/ashaRoutes.js` — dashboard routes now sit behind the new approval middleware
- `views/ashaSetupProfile.ejs` — added a small pending/rejected status banner
- `app.js` — mounts `adminRoutes` at `/admin`
- `package.json` — added `npm run create-admin`

## Install steps

1. Copy all the files above into your project (matching paths).
2. **Existing database?** Run the migration once:
   ```
   mysql -u youruser -p yourdb < database/migrations/001_admin_approval.sql
   ```
   (Or paste it into your TiDB Cloud SQL console.) It preserves all your existing data and marks any current ASHA rows as `approved` automatically, so nobody already using the app gets locked out.

   **Starting a brand-new database instead?** Just run the updated `database/schema.sql` — it already includes everything, skip the migration file.

3. Create your first admin account (there is no signup form for this on purpose):
   ```
   npm run create-admin -- "Your Name" "you@example.com" "a-strong-password"
   ```
4. Restart the app and log in at `/admin/login`.

## How it behaves

- A new ASHA who signs up and fills in her profile lands on `/asha/pending-approval` instead of her dashboard.
- Admin logs in at `/admin/login`, sees the pending queue at `/admin/dashboard`, opens an ASHA's detail page to Approve or Reject (with a reason).
- Approving/rejecting sends her an in-app notification (reuses your existing `notifications` table) and logs the decision in `admin_actions`.
- If rejected, she can edit her profile and resubmit — that automatically puts her back in the pending queue.
- Once approved, `/asha/home`, `/asha/mothers`, etc. all become reachable; until then, `middleware/ashaApproval.js` bounces her back to the status page even if she guesses the URL.
