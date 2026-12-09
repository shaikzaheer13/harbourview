# Harborview Clinic — Phase 4 deployment & demo

## Phase 4 features in this build
- Doctor portal: appointment queue, confirm/reject requests, complete/cancel confirmed appointments, patient list, weekly availability and time-slot management.
- Admin portal: live clinic statistics, all appointments with status management, patient directory, doctor directory, activate/deactivate doctor accounts.
- Patient portal remains available: doctor search, appointment booking, upcoming/past appointments and cancellation.

## Before deployment
1. Create/verify a MongoDB Atlas database and database user. In Atlas Network Access, allow your deployment provider to connect. For a student demo, `0.0.0.0/0` is easiest but less restrictive; remove it after the demo if not needed.
2. Do not commit `.env`, database passwords, or session secrets.
3. Do not run `npm run seed` on a database containing real data: the seed script resets demo collections. Use a fresh demo database if you need seeded sample accounts.

## Deploy backend on Render
1. Push the `harborview-clinic/` project to a GitHub repository.
2. In Render, create a **New Web Service** and connect the repository. Set Root Directory to `server`, Build Command to `npm install`, Start Command to `npm start`.
3. Add environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI` = your Atlas connection string (database name should be `harborview`)
   - `SESSION_SECRET` = a long random secret (Render can generate one)
   - `CLIENT_URL` = your exact deployed Vercel URL, e.g. `https://your-app.vercel.app`
   - `COOKIE_SAMESITE=none`
   Render supplies `PORT` automatically.
4. Deploy. Check `https://YOUR-API.onrender.com/api/health`; it should return JSON saying the API is running.

## Deploy frontend on Vercel
1. Import the same GitHub repository into Vercel. Set Root Directory to `client`. Framework preset: Vite. Build command `npm run build`; output directory `dist`.
2. Add environment variable `VITE_API_URL=https://YOUR-API.onrender.com` (no trailing `/api`).
3. Deploy. Copy the Vercel production URL into Render's `CLIENT_URL` exactly, save it, and redeploy the backend.
4. Test login in the deployed site. The API uses HTTP-only cookies; the backend is configured for credentialed CORS and cross-site cookies in production. Use HTTPS on both services.

## Local development note
The previous Windows error was Windows Application Control blocking Rollup's native binary, not a React bug. You can still deploy using Vercel's cloud build (Linux) without needing the local Vite dev server to work. Keep the known-good project dependencies in this ZIP; don't copy the temporary dependency edits from the manually modified local `package.json` into this project.

## Demo accounts (only if you seeded a fresh demo database)
- Admin: `admin@harborview.test` / `Admin@12345`
- Doctor: `sarah.mitchell@harborview.test` / `Doctor@12345`
- Patient: `alex.johnson@example.test` / `Patient@12345`
The seed script also creates additional demo doctors and patients.

## 4–5 minute screen-recording plan
1. **Intro (0:00–0:20):** show landing page and say this is Harborview Clinic, a role-based appointment management system built with React, Node/Express and MongoDB Atlas.
2. **Patient flow (0:20–1:20):** log in as patient; browse doctors; open a profile; choose date and available slot; book; show appointment in patient dashboard.
3. **Doctor flow (1:20–2:25):** log out; log in as doctor; show incoming request; confirm it; show patient list; change availability and save. If the appointment is for today or earlier, demonstrate completion; otherwise do not try to complete a future appointment.
4. **Admin flow (2:25–3:35):** log in as admin; show totals; inspect appointments; change a status; open doctor list and demonstrate activate/deactivate; show patient directory. Restore the doctor to active afterwards.
5. **Tech / conclusion (3:35–4:15):** show the deployed URL, briefly show MongoDB Atlas collections and Render health endpoint, then summarize role-based access, HTTP-only cookie authentication and prevention of double-booking. Do not show passwords, secrets, personal data or the Atlas connection string.

## Final checks before recording
- Test patient, doctor and admin login separately in a private/incognito browser session.
- Verify booking, confirm, cancellation and availability updates persist after refresh.
- Confirm the doctor account is active before the demo.
- Use demo data only; avoid recording real patient information.
- Record at 1080p, hide browser bookmarks/password manager, and keep the cursor movements slow.
