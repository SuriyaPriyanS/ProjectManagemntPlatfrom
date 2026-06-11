# AuraPM – Project Management Platform

A production-ready, full-stack SaaS Project Management Platform built with **React 18 + Vite**, **Node.js / Express**, **Knex.js**, and **MySQL**. Features layered architecture, JWT authentication, RBAC, audit logging, and a premium Kanban-driven UI.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start (Docker)](#quick-start-docker)
- [Quick Start (Local)](#quick-start-local)
- [Environment Variables](#environment-variables)
- [Default Accounts](#default-accounts)
- [API Reference](#api-reference)
- [Running Tests](#running-tests)
- [Architecture Decisions](#architecture-decisions)

---

## ✨ Features

| Module | Description |
|--------|-------------|
| **Auth** | JWT access tokens (15m) + refresh tokens (7d) with rotation & reuse detection |
| **RBAC** | Database-driven role permissions: Admin, Manager, Member, Viewer |
| **Projects** | Full lifecycle management with status tracking and soft-delete |
| **Tasks** | Kanban board with status transitions, priority, assignees, and filters |
| **Users** | Invite flow, role assignment, soft deactivation |
| **Audit Logs** | Every write operation captured with IP, before/after snapshots |
| **Dashboard** | KPI cards, bar chart, pie chart, live activity feed |
| **Security** | bcrypt-12, helmet, CORS, rate limiting (5/15m auth, 100/15m API), Zod validation |

---

## 🛠 Tech Stack

**Backend**
- Node.js + Express 4
- Knex.js (query builder)
- MySQL 8.0 (production) / SQLite in-memory (tests)
- bcryptjs, jsonwebtoken, zod, helmet, express-rate-limit

**Frontend**
- React 18 + Vite 5
- Zustand (auth state) + TanStack Query v5 (server state)
- React Router v6
- Tailwind CSS 3 + custom glassmorphism
- Recharts, Lucide React, React Hook Form + Zod

---

## 📁 Project Structure

```
project-management-platform/
├── backend/
│   ├── src/
│   │   ├── config/       # DB connection, constants
│   │   ├── controllers/  # HTTP layer (auth, project, task, user)
│   │   ├── services/     # Business logic layer
│   │   ├── repositories/ # Knex.js data access layer
│   │   ├── middleware/   # auth, rbac, validate, rateLimiter, errorHandler
│   │   ├── routes/       # Express route definitions
│   │   ├── utils/        # jwt, logger, custom errors
│   │   └── app.js        # Express bootstrap
│   ├── migrations/       # Knex migrations
│   ├── seeds/            # Seed data
│   ├── tests/            # Jest + supertest integration tests
│   └── knexfile.js
├── frontend/
│   ├── src/
│   │   ├── components/   # Layout, ProtectedRoute
│   │   ├── pages/        # Login, Dashboard, Projects, ProjectDetails, Users
│   │   ├── services/     # Axios apiClient with interceptors
│   │   └── store/        # Zustand auth store
│   └── index.html
├── docker-compose.yml
├── .env.example
└── AuraPM_API.postman_collection.json
```

---

## 🐳 Quick Start (Docker)

> Requires Docker Desktop running.

```bash
# 1. Clone repository
git clone <repo-url>
cd project-management-platform

# 2. Configure environment
cp .env.example .env
# Edit .env with your values if needed (defaults work out of the box)

# 3. Start all services (MySQL + Backend + Frontend)
docker-compose up -d

# 4. Run database migrations & seed data
docker-compose exec backend npx knex migrate:latest
docker-compose exec backend npx knex seed:run

# 5. Access the app
# Frontend:  http://localhost:5173
# Backend:   http://localhost:3000/api/v1
# Health:    http://localhost:3000/health
```

---

## 💻 Quick Start (Local Development)

> Requires Node.js 18+, MySQL 8.0 running locally.

```bash
# --- Backend ---
cd backend
npm install
cp ../.env.example .env   # Edit DATABASE_URL to point to local MySQL

# Create the MySQL database
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS platform;"

# Run migrations and seeds
npx knex migrate:latest
npx knex seed:run

# Start dev server (nodemon)
npm run dev
# Runs at http://localhost:3000

# --- Frontend (separate terminal) ---
cd frontend
npm install
npm run dev
# Runs at http://localhost:5173
```

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql://root:secret@127.0.0.1:3306/platform` |
| `JWT_SECRET` | Access token signing key (min 64 chars) | *(see .env.example)* |
| `JWT_REFRESH_SECRET` | Refresh token signing key (min 64 chars) | *(see .env.example)* |
| `PORT` | Server port | `3000` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `BCRYPT_ROUNDS` | Password hashing cost factor | `12` |
| `VITE_API_BASE_URL` | Backend API URL for frontend | `http://localhost:3000/api/v1` |

---

## 👤 Default Accounts

Seeded by `npm run seed:run`:

| Email | Password | Role | Permissions |
|-------|----------|------|-------------|
| admin@platform.com | Password123! | Admin | Full access |
| manager@platform.com | Password123! | Manager | All except system admin |
| member@platform.com | Password123! | Member | Operational write |
| viewer@platform.com | Password123! | Viewer | Read-only + assigned tasks |

---

## 📡 API Reference

Import `AuraPM_API.postman_collection.json` into Postman.

Base URL: `http://localhost:3000/api/v1`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | No | Login, receive tokens |
| POST | `/auth/refresh` | No | Exchange refresh for new tokens |
| POST | `/auth/logout` | Yes | Invalidate refresh token |
| GET | `/auth/me` | Yes | Current user profile + permissions |
| GET | `/projects` | Yes | List projects (filterable) |
| POST | `/projects` | Yes | Create project |
| GET | `/projects/:id` | Yes | Project details + stats |
| PUT | `/projects/:id` | Yes | Update project |
| DELETE | `/projects/:id` | Yes | Soft-delete (archive) project |
| GET | `/projects/:id/tasks` | Yes | List tasks (Kanban) |
| POST | `/projects/:id/tasks` | Yes | Create task |
| GET | `/tasks/:id` | Yes | Get task details |
| PUT | `/tasks/:id` | Yes | Update task |
| PATCH | `/tasks/:id/status` | Yes | Quick-update status only |
| DELETE | `/tasks/:id` | Yes | Delete task |
| GET | `/users` | Yes | List all users |
| POST | `/users/invite` | Yes | Invite new member |
| GET | `/users/:id` | Yes | User profile |
| PUT | `/users/:id` | Yes | Update user |
| PUT | `/users/:id/roles` | Yes | Change user role |
| DELETE | `/users/:id` | Yes | Deactivate user |
| GET | `/users/audit` | Yes | Audit logs (Admin/Manager) |

---

## 🧪 Running Tests

Tests use Jest + Supertest against an **in-memory SQLite** database (no MySQL needed).

```bash
cd backend

# Run all tests
npm test

# Run with coverage report
npx jest --coverage

# Run specific test file
npx jest tests/auth.test.js
```

Test suites:
- `auth.test.js` – Login, token refresh, profile endpoint
- `projects.test.js` – CRUD, RBAC owner checks, stats, soft-delete
- `tasks.test.js` – Kanban transitions, assignee-only restrictions
- `users.test.js` – Invite, role assignment, deactivation
- `rbac.test.js` – Full permission matrix, input validation

---

## 🏗 Architecture Decisions

### Backend Layered Architecture
The backend strictly follows a 5-layer architecture for separation of concerns:

```
Request → Middleware → Controller → Service → Repository → Database
```

- **Controller**: Handles HTTP, validates with Zod, calls services. Zero business logic.
- **Service**: All business logic, transactions, role-based ownership checks, audit logging.
- **Repository**: Pure Knex.js query building. No logic.
- **Middleware**: Stacked independently — JWT auth, RBAC permission check, rate limiting.

### Security Trade-offs
- Access tokens stored in Zustand memory (not localStorage) to mitigate XSS.
- Refresh tokens stored in DB, rotated on every use with reuse-detection.
- RBAC enforced at middleware layer AND double-checked in service layer for owner-only rules (viewer's "own projects only", "assigned tasks only").

### Database
- SQLite for testing enables fast, isolated CI with no external dependencies.
- MySQL for production via the same Knex migration files.
- JSON snapshots in `audit_logs` stored as TEXT for SQLite compatibility.



![alt text](docker_deployment_flow.svg)

![alt text](request_lifecycle_flow.svg)