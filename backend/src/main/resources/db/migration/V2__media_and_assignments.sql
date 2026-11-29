-- V2: Add course cover image, lesson video/pdf/assignment fields, and assignment_submissions table

ALTER TABLE courses
    ADD COLUMN cover_image_url VARCHAR(500) NULL AFTER category;

ALTER TABLE lessons
    ADD COLUMN video_url VARCHAR(500) NULL AFTER content,
    ADD COLUMN pdf_url VARCHAR(500) NULL AFTER video_url,
    ADD COLUMN assignment_title VARCHAR(200) NULL AFTER pdf_url,
    ADD COLUMN assignment_description TEXT NULL AFTER assignment_title;

CREATE TABLE assignment_submissions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    lesson_id BIGINT NOT NULL,
    enrollment_id BIGINT NOT NULL,
    learner_id BIGINT NOT NULL,
    submission_text TEXT NULL,
    file_path VARCHAR(500) NULL,
    file_name VARCHAR(255) NULL,
    submitted_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_assignment_submissions PRIMARY KEY (id),
    CONSTRAINT uk_submission_enrollment_lesson UNIQUE (enrollment_id, lesson_id),
    CONSTRAINT fk_submissions_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id),
    CONSTRAINT fk_submissions_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments (id),
    CONSTRAINT fk_submissions_learner FOREIGN KEY (learner_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_submissions_lesson ON assignment_submissions (lesson_id);
CREATE INDEX idx_submissions_learner ON assignment_submissions (learner_id);
