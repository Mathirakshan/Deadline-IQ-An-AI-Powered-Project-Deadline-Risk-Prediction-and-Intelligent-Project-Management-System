# 🎯 DeadlineIQ — AI-Powered Project Management Platform

DeadlineIQ is a modern, full-stack project management platform that integrates intelligent risk prediction, task scheduling, reporting, and team collaboration into a single sleek interface. Built with React and Express, it features a glassmorphic design and uses a Sequelize/MySQL database back-end.

---

## 🚀 Key Features

*   **👥 Role-Based Authentication:** Clean sign-up, login, and profile management with designated roles (Admin, Manager, Member).
*   **📊 Interactive Dashboard:** High-level metrics showing total projects, tasks, team size, pending logs, and overall project completion status.
*   **📋 Project & Task Management:** Detailed project views with interactive Kanban-style task boards supporting task dragging, priority settings, assignees, and comment logging.
*   **🧠 AI-Powered Risk Prediction:** Advanced predictive analysis assessing project velocity, upcoming deadlines, overdue tasks, and budget status to determine risk percentage and provide tailored mitigation guidance.
*   **📈 Rich Reporting Page:** Instantly generate comprehensive project reports, complete with health scores, task completion rates, budget tracking, risk status, and exporting formats.
*   **👥 Team Collaboration:** View and manage project members, assign tasks directly, and communicate via task comments.

---

## 📂 Project Structure

```text
├── backend/                      # Express.js Server
│   ├── src/
│   │   ├── config/               # Database initialization & default seeder check
│   │   ├── controllers/          # Express route controllers (Auth, Project, Task, AI, etc.)
│   │   ├── middleware/           # Authentication validation & Error handling middlewares
│   │   ├── models/               # Sequelize Database Models (User, Project, Task, etc.)
│   │   ├── routes/               # API endpoint routing
│   │   ├── utils/                # Token generation & helper utilities
│   │   ├── app.js                # Express app setup (security policies, logging, CORS)
│   │   └── server.js             # Server startup, db creation check, & port listener
│   ├── .env.example              # Sample environment configuration file
│   └── package.json              # Backend package manifest & scripts
│
├── src/                          # Vite + React Frontend
│   ├── components/               # React components (Auth, Dashboard, TaskBoard, RiskPrediction, Reports, etc.)
│   ├── context/                  # AppContext.jsx (State management and backend API connections)
│   ├── App.jsx                   # Central page router & layout renderer
│   ├── index.css                 # Custom glassmorphic CSS design system
│   └── main.jsx                  # Application entry point
│
├── package.json                  # Root configurations & concurrent dev script
├── vite.config.js                # Vite build configuration
└── README.md                     # Document files (this file)
```

---

## 🛠️ Prerequisites

Before you start, make sure you have installed:
*   [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
*   [MySQL Server](https://dev.mysql.com/downloads/mysql/) running locally or hosted

---

## ⚙️ Installation & Setup

Follow these steps to set up and run the project locally.

### 1. Clone & Install Dependencies
First, open your terminal in the project root directory and run the following command to install both frontend and root-level dependencies:
```bash
npm install
```

Next, navigate to the `backend/` directory and install the server dependencies:
```bash
cd backend
npm install
cd ..
```

### 2. Configure Environment Variables
Inside the `backend/` folder, create a new file named `.env` and copy the configuration from `.env.example`. 

Here is what your `.env` should look like:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Security Configuration
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# Database Configuration
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=deadlineiq_db
DB_PORT=3306

# JWT Configuration
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=1d
```
> [!IMPORTANT]
> Make sure to update `DB_PASSWORD` with your local MySQL password.
> **Note:** The backend automatically handles database schema creation! There is no need to manually create the `deadlineiq_db` database in your MySQL client; the server creates it if it doesn't exist.

---

## 🏃 Running the Application

You can run the frontend and backend simultaneously with a single command from the project root directory:

```bash
npm run dev
```

This runs:
*   **Vite Frontend:** [http://localhost:5173](http://localhost:5173)
*   **Express Backend:** [http://localhost:5000](http://localhost:5000)

---

## 👥 Demo Credentials

The backend automatically seeds your database with demo users on its first boot. You can log in using any of the following accounts:

| Role | Email | Password | Description |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@deadlineiq.com` | `admin123` | Full administrative control. |
| **Manager** | `pm@deadlineiq.com` | `pm123456` | Project planning and management. |
| **Developer** | `dev@deadlineiq.com` | `dev12345` | Standard team member view. |

---

## 🛡️ API Endpoints Summary

The backend exposes the following endpoints (prefixed with `/api/v1`):

*   **Auth:** `/auth/register`, `/auth/login`, `/auth/profile`
*   **Projects:** `/projects` (CRUD), `/projects/:id/members`
*   **Tasks:** `/tasks` (CRUD), `/tasks/:id/comments`, `/tasks/:id/attachments`
*   **AI Predictions:** `/predictions` (Retrieval & creation)
*   **Reports:** `/reports` (CRUD & compile)
