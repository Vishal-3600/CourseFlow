# Assignment 05 Submission Summary

- **Project:** CourseFlow — Enterprise Course Delivery & Enrollment Platform
- **Stack:** React 19, Vite 6, Tailwind CSS 3, Axios, Lucide React, Recharts | Java 21, Spring Boot 3.4.1, Spring Security (JWT), Spring Data JPA, Flyway, MySQL 8
- **Test Status:**
  - Backend: `.\mvnw.cmd test` — 71 tests run, 0 failures, 0 errors (unit + Spring Security MockMvc tests with Mockito; no local MySQL instance was available in this environment to execute Flyway migrations live against MySQL).
  - Frontend: `npm run build` — Vite production bundle built cleanly (`dist/`).
- **Demo Data:** Idempotent `DemoDataSeeder` (`APP_SEED_DEMO_DATA=true`) creates 1 instructor (`instructor@courseflow.demo` / `DemoInstructor123!`), 3 learners (`alice@courseflow.demo`, `bob@courseflow.demo`, `charlie@courseflow.demo` / `DemoLearner123!`), 4 courses (`PUBLISHED`, `DRAFT`, `ARCHIVED`), lessons, enrollments in all 3 progress states, activity logs, and an 18-day inactive enrollment for Bob.
- **Deployment Config:** `frontend/vercel.json` (Vercel SPA rewrites) and `render.yaml` (Render Java web service with `prod` profile and `/api/health`).
