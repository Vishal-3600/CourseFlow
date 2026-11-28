# Architecture

CourseFlow is structured as a **modular monolith** with strict server-side authorization and clean layering:

## Backend (`backend/src/main/java/com/courseflow/`)
- **Controllers (`controller/`):** Thin HTTP adapters validating DTOs with Jakarta Bean Validation and extracting the authenticated user via `@AuthenticationPrincipal CustomUserDetails`.
- **Services (`service/`):** Transactional business logic, ownership verification (`CourseService.getOwnedCourse`), course lifecycle state machine (`DRAFT -> PUBLISHED -> ARCHIVED -> PUBLISHED`), enrollment/lesson progress state machine (`NOT_STARTED -> IN_PROGRESS -> COMPLETED`), SQL dashboard aggregations, CSV escaping, and 14-day inactivity alert computation.
- **Repositories (`repository/`):** Spring Data JPA repositories with `JpaSpecificationExecutor<Course>` (`CourseSpecification`) for dynamic server-side search/filter/pagination, batch `GROUP BY` count queries to prevent N+1 queries, and an append-only `CourseActivityLogRepository` extending `Repository` (exposing only `save` and `findBy...`, with no update or delete methods).
- **Security (`security/`, `config/`):** Stateless JWT bearer authentication (`JwtTokenProvider` using JJWT 0.12.6 with SHA-256 key derivation, `JwtAuthenticationFilter`), BCrypt password hashing, method-level `@PreAuthorize` role checks, and explicit CORS configuration.

## Frontend (`frontend/src/`)
- **Routing (`App.jsx`, `ProtectedRoute.jsx`):** Separate route trees and navigation for `INSTRUCTOR` (`/instructor/*`) and `LEARNER` (`/learner/*`).
- **API Client (`api/client.js`):** Axios instance attaching the JWT bearer token from `localStorage` and handling 401 redirects.
- **UI (`pages/`, `components/`):** Built with React 19, Tailwind CSS 3, Lucide icons, and Recharts (dashboard charts), following the Google Stitch design tokens.
