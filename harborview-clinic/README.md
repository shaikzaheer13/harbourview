# Harborview Clinic — Healthcare Appointment Management System

React (Vite) + Node/Express + MongoDB Atlas. Roles: **Patient**, **Doctor**, **Admin**.
Auth uses bcrypt-hashed passwords and a signed JWT in an **HTTP-only cookie** (no localStorage).

## Build status

| Phase | Scope | Status |
|-------|-------|--------|
| 1 | `server/` — config, models, auth, middleware, all controllers/routes, seed script | ✅ Complete |
| 2 | `client/` — Vite setup, router, auth context, API services, layouts, public pages, login/register | ✅ Complete |
| 3 | Patient dashboard + doctor browsing + booking workflow | ✅ Complete |
| 4 | Doctor dashboard, admin dashboard, deployment guide + demo recording plan | ✅ Implemented; deployment/testing required |

## Phase 4 — doctor and admin workflow

The doctor portal at `/doctor` includes appointment review and status actions, patient list, and availability management. The admin portal at `/admin` includes clinic statistics, appointment status management, patient directory, and doctor activation controls. See [DEPLOY_AND_DEMO.md](DEPLOY_AND_DEMO.md) for Render + Vercel deployment and a screen-recording plan.

## Phase 3 — patient workflow

The patient portal is available at `/patient` after signing in with a patient account. It shows appointment totals, upcoming and past appointments, appointment status, cancellation for eligible appointments, and patient profile details.

Doctor browsing is available at `/doctors`, including search and specialization filters, doctor profiles, and the booking entry point. The booking form loads live availability for the selected date from `GET /api/doctors/:id/availability?date=YYYY-MM-DD`, then creates an appointment through `POST /api/appointments`. A successful booking appears in the patient dashboard with Pending status. The backend enforces slot uniqueness and validates working days and past times.

Run the backend and frontend using the instructions below. Sign in with the demo patient account to test the Phase 3 workflow.

## 1. MongoDB Atlas setup

1. **Create a cluster** — sign in at <https://cloud.mongodb.com>, create a project, click **Create** → choose the free **M0** tier → pick a nearby region → Create.
2. **Create a database user** — *Security → Database Access → Add New Database User*. Choose password authentication, set a username and a strong password (avoid `@ : / ?` or URL-encode them), give role **Read and write to any database**.
3. **Network access** — *Security → Network Access → Add IP Address*. For local development use **Add Current IP Address**. (`0.0.0.0/0` allows everyone — fine for a short demo, not for production.)
4. **Get the connection string** — *Deployment → Database → Connect → Drivers (Node.js)*. Copy the `mongodb+srv://...` string.
5. **Add it to `server/.env`** — copy `server/.env.example` to `server/.env`, replace `<db_user>`/`<db_password>`, and keep the database name `harborview` before the `?`:
   ```
   MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.abcde.mongodb.net/harborview?retryWrites=true&w=majority
   SESSION_SECRET=<paste output of: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
   PORT=5000
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```
6. **Verify the connection** — run `npm run dev` in `server/`. You should see `✅ MongoDB connected: ... / harborview`. Then open <http://localhost:5000/api/health>.
   If it fails: check the IP allow-list, username/password, and that special characters in the password are URL-encoded.

Never commit `.env` (it is in `.gitignore`).

## 2. Run the backend

```bash
cd server
npm install
cp .env.example .env      # then edit it (see above)
npm run seed              # creates demo data (replaces existing clinic data!)
npm run dev               # http://localhost:5000
```

## 3. Run the frontend (second terminal)

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```
Keep the backend running too. The Vite dev server proxies `/api` to `http://localhost:5000`, so login cookies work with no extra setup.

## 4. Demo logins (local testing only)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@harborview.test | Admin@12345 |
| Doctor | sarah.mitchell@harborview.test (also james.carter, priya.sharma, michael.chen, emily.rodriguez, david.okafor) | Doctor@12345 |
| Patient | alex.johnson@example.test (also maria.garcia, liam.walker) | Patient@12345 |

## 5. API overview

All responses: `{ success, message?, data }`. Errors: `{ success:false, message, details? }`.

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` |
| Users | `GET/PUT /api/users/profile` · admin: `GET /api/users`, `PATCH /api/users/:id` (role patient↔admin, activate/deactivate) |
| Doctors | public: `GET /api/doctors?q=&specialization=`, `GET /api/doctors/:id`, `GET /api/doctors/:id/availability?date=YYYY-MM-DD` · doctor: `GET/PUT /api/doctors/me` · admin: `GET /api/doctors/admin/all`, `POST`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` |
| Availability | doctor: `GET/PUT /api/availability/me` (`availableDays`, `timeSlots`) |
| Specializations | public `GET /api/specializations` · admin `POST`, `PUT /:id`, `DELETE /:id` |
| Patients | admin: `GET /api/patients` · doctor: `GET /api/patients/my` · `GET /api/patients/:id` (admin, or a doctor with that patient) |
| Appointments | `POST /api/appointments` (patient) · `GET /api/appointments?status=&when=upcoming\|past&date=&q=` (auto-scoped by role) · `GET /:id` · `PATCH /:id/status` |
| Admin | `GET /api/admin/stats` |

### How double booking is prevented
`Appointment` has a **unique partial index** on `(doctor, appointmentDate, appointmentTime)` that applies while `slotActive` is true (every status except Cancelled). If two patients submit the same slot at the same moment, MongoDB lets exactly one insert succeed; the other gets a friendly `409`. Cancelling an appointment frees the slot.

### Status rules
- Patient: Pending/Confirmed → Cancelled (not for past dates)
- Doctor: Pending → Confirmed/Cancelled (reject) · Confirmed → Completed/Cancelled (completion only on/after the appointment date)
- Admin: any status

## Folder structure
```
harborview-clinic/
├─ server/  config/ controllers/ middleware/ models/ routes/ utils/ server.js
└─ client/  src/{components,pages,layouts,context,services,hooks,utils,config}
```
