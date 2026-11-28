# CourseFlow — Enterprise Course Delivery & Enrollment Platform

CourseFlow is a full-stack modular monolith for internal company training and course delivery, built with **React 19 + Vite 6 + Tailwind CSS 3** and **Spring Boot 3.4.1 (Java 21) + MySQL 8 + Flyway**.

## Prerequisites

- **Java 21** (`JAVA_HOME` configured)
- **MySQL 8.x** running locally (or managed MySQL URL in production)
- **Node.js 20+** and **npm**
- Maven Wrapper (`./mvnw` / `mvnw.cmd`) is included in `backend/`

## Environment Variables

Copy `.env.example` and configure your environment:

| Variable | Description | Default |
|---|---|---|
| `DB_URL` | JDBC MySQL connection string | `jdbc:mysql://localhost:3306/courseflow` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | *(empty)* |
| `JWT_SECRET` | Secret key for signing HS256 JWTs (256-bit+) | `change-me-in-production` |
| `JWT_EXPIRATION` | Token lifetime in milliseconds | `86400000` (24h) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `APP_SEED_DEMO_INSTRUCTOR` | Seed only demo instructor account | `false` |
| `APP_SEED_DEMO_DATA` | Seed full demo courses/learners/enrollments/alerts | `false` |
| `VITE_API_BASE_URL` | Frontend API base URL (empty uses Vite `/api` proxy) | `http://localhost:8080` |

## Local Startup

### 1. Database
Create a MySQL 8 database named `courseflow`:
```sql
CREATE DATABASE courseflow;
```
Flyway automatically runs `backend/src/main/resources/db/migration/V1__init.sql` on startup.

### 2. Backend
```powershell
cd backend
$env:APP_SEED_DEMO_DATA = "true"
.\mvnw.cmd spring-boot:run
```
Backend starts on `http://localhost:8080`. Health check: `GET /api/health`.

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Frontend starts on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

## Demo Credentials (when `APP_SEED_DEMO_DATA=true`)

| Role | Email | Password |
|---|---|---|
| Instructor | `instructor@courseflow.demo` | `DemoInstructor123!` |
| Learner (Completed & In Progress) | `alice@courseflow.demo` | `DemoLearner123!` |
| Learner (18-Day Inactive Alert) | `bob@courseflow.demo` | `DemoLearner123!` |
| Learner (Not Started) | `charlie@courseflow.demo` | `DemoLearner123!` |

Public registration (`/api/auth/register`) **always** creates `LEARNER` accounts.

## Running Tests & Builds

```powershell
# Backend unit & security tests (71 tests)
cd backend
.\mvnw.cmd test

# Backend production JAR
.\mvnw.cmd clean package -DskipTests

# Frontend production bundle
cd frontend
npm run build
```

## API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Courses:** `GET /api/courses` (server-side search/filter/sort/pagination), `POST /api/courses`, `GET /api/courses/{id}`, `PUT /api/courses/{id}`, `POST /api/courses/{id}/publish|archive|restore`
- **Lessons:** `GET/POST /api/courses/{id}/lessons`, `PUT /api/lessons/{id}`, `PUT /api/courses/{id}/lessons/reorder`, `DELETE /api/lessons/{id}` (soft delete)
- **Enrollments & Progress:** `POST /api/courses/{id}/enroll`, `POST /api/courses/{id}/enrollments`, `POST /api/courses/{id}/enrollments/bulk`, `GET /api/my/enrollments`, `GET /api/courses/{id}/enrollments`, `POST /api/enrollments/{eid}/lessons/{lid}/start|complete`
- **Reports & Dashboard:** `GET /api/courses/{id}/progress.csv`, `GET /api/dashboard/summary|enrollments-by-course|progress-breakdown|completions-eight-weeks`
- **Activity & Alerts:** `GET /api/courses/{id}/activity`, `POST /api/courses/{id}/comments`, `GET /api/alerts/inactive-learners`, `POST /api/alerts/{enrollmentId}/dismiss`
- **Health:** `GET /api/health`

## Deployment Notes

- **Frontend (Vercel):** Set Root Directory to `frontend`, Build Command `npm run build`, Output Directory `dist`, and environment variable `VITE_API_BASE_URL` pointing to your deployed backend URL. `frontend/vercel.json` handles SPA rewrites.
- **Backend (Render):** Use `render.yaml` (Root Directory `backend`, `SPRING_PROFILES_ACTIVE=prod`, `ddl-auto=none` with Flyway enabled). Configure `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS`.
- **Free-tier notes:** Render free web services spin down after inactivity (cold start ~30–50s); MySQL requires an external managed database (e.g., Aiven, Railway, or TiDB Cloud).
