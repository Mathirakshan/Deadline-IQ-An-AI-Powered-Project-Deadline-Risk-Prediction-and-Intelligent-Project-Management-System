# DeadlineIQ — AI-Powered Project Management Platform

DeadlineIQ is a full-stack project management and deadline risk intelligence platform featuring a **BoardUI (Tailwind CSS v4 + React Aria + Remix Icon)** interface, an **Express + Sequelize** API server, and full deployment readiness for **Render** (separate frontend Static Site & backend Web Service) and **TiDB Cloud Serverless**.

---

## Project Structure

```text
├── frontend/                   # Standalone Vite + React 19 + BoardUI + Tailwind v4 app (Render Static Site)
│   ├── src/
│   │   ├── components/
│   │   │   ├── application/    # Installed BoardUI blocks (theme-toggle, stat-cards, data-table, agent-thinking)
│   │   │   ├── base/           # Installed BoardUI primitives (button, input, select, modal, drawer, table, toast, etc.)
│   │   │   ├── foundations/    # BoardUI direction, scroll-fade, template-copy, chevrons
│   │   │   ├── Auth.jsx        # Sign in, sign up, 6-digit OTP verification & password reset (InputOtp)
│   │   │   ├── Dashboard.jsx   # KPI cards, Recharts velocity & risk charts, critical queue, daily log
│   │   │   ├── ProjectList.jsx # Grid / Table toggle, filters, create/edit Modal, AlertDialog
│   │   │   ├── ProjectDetails.jsx # Breadcrumb, delivery meters, AI risk guidance, task table
│   │   │   ├── TaskBoard.jsx   # Drag-and-drop Kanban board + slide-out Task Detail Drawer
│   │   │   ├── TeamPage.jsx    # Directory, workload meters, skills chips, profile Drawer
│   │   │   ├── RiskPrediction.jsx # What-If Simulator sliders, AgentThinking indicator, snapshot history
│   │   │   ├── ReportsPage.jsx # Executive/Risk/Velocity/Defects tabs, CSV export, print view
│   │   │   ├── Settings.jsx    # Profile, Theme + runtime OKLCH Accent picker, Alert SwitchCards, Security
│   │   │   ├── GlobalCommandPalette.jsx # ⌘K / Ctrl+K quick navigation & actions palette
│   │   │   ├── Sidebar.jsx     # Floating collapsible BoardUI sidebar
│   │   │   └── Navbar.jsx      # Sticky header, history buttons, notifications & profile popovers
│   │   ├── config/api.js       # Dynamic VITE_API_URL config
│   │   ├── context/AppContext.jsx
│   │   ├── styles/             # BoardUI theme.css, typography.css, globals.css
│   │   └── utils/              # cx.ts, accent.ts (literal OKLCH presets), formatters.js
│   ├── .env.example
│   ├── tsconfig.json           # `@/*` -> `./src/*` alias
│   ├── vite.config.js
│   └── package.json
│
├── backend/                    # Standalone Express + Sequelize + mysql2 API (Render Web Service -> TiDB Cloud)
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js     # TiDB Cloud Serverless TLS/SSL + DATABASE_URL + local MySQL support
│   │   │   └── seeder.js       # Safe demo user seeding (email_verified: true)
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/email.service.js
│   │   ├── utils/
│   │   ├── app.js              # Multi-origin CORS, Helmet, rate limit (trust proxy), DB-backed healthcheck
│   │   └── server.js           # Safe sync mode (`safe`/`alter`/`none`), 0.0.0.0 binding, SIGTERM shutdown
│   ├── .env.example
│   └── package.json
│
├── render.yaml                 # Render Blueprint deploying both services independently
└── package.json                # Root helper scripts for local development
```

---

## Local Development

### 1. Install Dependencies

```bash
npm run install:all
```

Or separately:

```bash
npm install --prefix frontend
npm install --prefix backend
```

### 2. Configure Environment Variables

- Copy `backend/.env.example` → `backend/.env` and fill in your local MySQL or TiDB Cloud credentials plus `JWT_SECRET`.
- Copy `frontend/.env.example` → `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`).

### 3. Run Both Services

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/v1`
- **Healthcheck:** `http://localhost:5000/api/v1/healthcheck`

---

## Deploying to Render + TiDB Cloud Serverless

### Step 1: Create a TiDB Cloud Serverless Cluster

1. Sign in to [TiDB Cloud](https://tidbcloud.com/) and create a free **Serverless** cluster.
2. Create a database named `deadlineiq_db` (or use your preferred name).
3. Click **Connect** → choose **Node.js** / **General** and copy your connection string (`mysql://<USER>:<PASSWORD>@gateway01.<region>.prod.aws.tidbcloud.com:4000/deadlineiq_db`).

### Step 2: Deploy via Render Blueprint (`render.yaml`) — Recommended

1. Push this repository to GitHub.
2. In [Render](https://render.com/), go to **New → Blueprint** and select this repository.
3. Render creates two services automatically from [`render.yaml`](./render.yaml):
   - **`deadlineiq-api`** (Node Web Service, Root Directory: `backend`, Health Check: `/api/v1/healthcheck`)
   - **`deadlineiq-web`** (Static Site, Root Directory: `frontend`, Publish Path: `dist`, SPA rewrite `/* → /index.html`)
4. Set the required environment variables in Render Dashboard:
   - **`deadlineiq-api`:**
     - `DATABASE_URL`: your TiDB Cloud Serverless URI
     - `DB_SSL`: `true`
     - `DB_SSL_REJECT_UNAUTHORIZED`: `true`
     - `DB_AUTO_CREATE`: `false`
     - `DB_SYNC_MODE`: `safe`
     - `CORS_ORIGIN`: `https://<your-frontend>.onrender.com` (comma-separate multiple origins if needed)
     - Optional SMTP vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) for email OTP
   - **`deadlineiq-web`:**
     - `VITE_API_URL`: `https://<your-backend>.onrender.com/api/v1`
5. Trigger a redeploy on `deadlineiq-web` after setting `VITE_API_URL` so Vite embeds the production API URL into the bundle.

### Demo Credentials (seeded automatically when `RUN_SEEDER=true`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@deadlineiq.com` | `admin123` |
| **Project Manager** | `pm@deadlineiq.com` | `pm123456` |
| **Developer** | `dev@deadlineiq.com` | `dev12345` |

---

## BoardUI Skill & Design System

The BoardUI agent skill was installed via:

```bash
npx boardui@latest skill --client codex
```

All UI views follow BoardUI rules:
- Semantic tokens only (`bg-background-full`, `bg-background-primary-default`, `text-text-primary`, `border-border-button-default`, `chart-1`–`chart-5`, `accent-50`–`accent-950`)
- Composite typography utilities (`text-title-1-medium`, `text-title-3-semibold`, `text-body-medium`, `text-caption-1-regular`, etc.)
- Real installed BoardUI components in `frontend/src/components/base/` and `frontend/src/components/application/`
- `cx()` class merging from `@/utils/cx` and icons from `@remixicon/react`
- Automatic light/dark mode via `.dark` class on `<html>` with zero raw `dark:` color overrides
- Runtime accent color switching using literal `oklch(...)` values in `frontend/src/utils/accent.ts`
