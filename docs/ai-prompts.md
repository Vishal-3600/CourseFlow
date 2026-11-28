# AI Prompts & Corrections Log

## Milestone Prompts Used
Followed the 16-milestone prompt plan (`ANTIGRAVITY_PROMPTS.md`, Prompts 0–15):
- **Prompt 0:** Architecture & implementation plan (`implementation-plan.md`).
- **Prompt 1:** Monorepo scaffold (Spring Boot 3.4.1 backend + Vite/React 19/Tailwind v3 frontend).
- **Prompt 2:** Flyway `V1__init.sql` schema, 7 JPA entities, 4 enums, and repositories.
- **Prompt 3:** JWT authentication, BCrypt, `SecurityConfig`, and `AuthSecurityIntegrationTest`.
- **Prompts 4–6:** Course lifecycle, lesson ordering/soft-delete, and enrollment/progress state machines.
- **Prompt 7:** Server-side search/filter/sort/pagination (`CourseSpecification` + batch count queries).
- **Prompt 8:** Bulk email enrollment outcomes and RFC-4180 CSV progress export.
- **Prompt 9:** Instructor dashboard analytics with UTC date boundaries and SQL aggregations.
- **Prompt 10:** Immutable course activity logs/comments and >14-day inactivity alerts with period-scoped dismissal.
- **Prompt 11:** 12 React pages integrated from the Google Stitch design system (`DESIGN.md`).
- **Prompts 12–15:** Integration review, demo seeder, deployment configs (`vercel.json`, `render.yaml`), and final audit.

## Real AI Output Issues & Fixes
1. **Duplicate controller method from `edit_file`:** Adding `@GetMapping` in `CourseController.java` matched `@PostMapping` four times, creating duplicate `list(...)` methods. Fixed by overwriting `CourseController.java` with a single `@GetMapping` endpoint.
2. **Effectively-final lambda compile error in `EnrollmentService.java`:** Reassigning `enrollment = enrollmentRepository.save(enrollment)` after using `enrollment` inside `orElseGet(() -> ...)` failed Java 21 compilation. Fixed by declaring `final Enrollment` and assigning the saved return value to a new local variable `saved`.
3. **Mockito strict stubbing mismatch in `CourseSearchTest`:** `when(cb.equal(any(), any()))` triggered a `PotentialStubbingProblem` against `CriteriaBuilder.equal(Expression, Object)` and varargs `cb.and(...)`. Fixed using `lenient()` with `any(Object.class)` and explicit vararg `Predicate.class` matchers.
