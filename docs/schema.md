# Database Schema

Schema is managed by Flyway (`backend/src/main/resources/db/migration/V1__init.sql`) using MySQL 8 types, `BIGINT` primary keys, UTC `TIMESTAMP(6)` columns, and explicit foreign keys/indexes.

## Core Tables

1. **`users`**: `id`, `name`, `email` (unique), `password_hash`, `role` (`INSTRUCTOR` | `LEARNER`), `created_at`, `updated_at`.
2. **`courses`**: `id`, `instructor_id` (FK `users`), `title`, `description`, `category`, `status` (`DRAFT` | `PUBLISHED` | `ARCHIVED`), `created_at`, `updated_at`. Indexed on `(instructor_id, status)`, `category`, `created_at`, `title`.
3. **`lessons`**: `id`, `course_id` (FK `courses`), `title`, `content`, `position`, `deleted_at` (soft-delete timestamp), `created_at`, `updated_at`. Indexed on `(course_id, position)`.
4. **`enrollments`**: `id`, `learner_id` (FK `users`), `course_id` (FK `courses`), `progress_status` (`NOT_STARTED` | `IN_PROGRESS` | `COMPLETED`), `enrolled_at`, `started_at`, `last_activity_at`, `completed_at`. Unique constraint on `(learner_id, course_id)`.
5. **`lesson_progress`**: `id`, `enrollment_id` (FK `enrollments`), `lesson_id` (FK `lessons`), `completed_at`. Unique constraint on `(enrollment_id, lesson_id)`.
6. **`course_activity_logs`**: `id`, `course_id` (FK `courses`), `actor_user_id` (FK `users`), `action`, `details`, `created_at`. Append-only (`updatable = false` on all columns); indexed on `(course_id, created_at)`.
7. **`alert_dismissals`**: `id`, `enrollment_id` (FK `enrollments`), `inactivity_period_last_activity_at`, `dismissed_by` (FK `users`), `dismissed_at`. Unique constraint on `(enrollment_id, inactivity_period_last_activity_at)` so dismissing one inactivity period never suppresses a future inactivity period after new learner activity.
