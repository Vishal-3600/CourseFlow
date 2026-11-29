-- V3: Track per-lesson video watch percentage (0-100)
ALTER TABLE lesson_progress
    ADD COLUMN watched_percent INT NOT NULL DEFAULT 0 AFTER completed_at;
