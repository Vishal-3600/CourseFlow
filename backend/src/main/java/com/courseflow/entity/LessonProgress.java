package com.courseflow.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "lesson_progress",
    uniqueConstraints = @UniqueConstraint(name = "uk_lesson_progress_enrollment_lesson", columnNames = {"enrollment_id", "lesson_id"})
)
public class LessonProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id", nullable = false)
    private Lesson lesson;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "watched_percent", nullable = false)
    private Integer watchedPercent = 0;

    public LessonProgress() {
    }

    public LessonProgress(Enrollment enrollment, Lesson lesson, Instant completedAt) {
        this.enrollment = enrollment;
        this.lesson = lesson;
        this.completedAt = completedAt;
        this.watchedPercent = completedAt != null ? 100 : 0;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public void setEnrollment(Enrollment enrollment) {
        this.enrollment = enrollment;
    }

    public Lesson getLesson() {
        return lesson;
    }

    public void setLesson(Lesson lesson) {
        this.lesson = lesson;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public Integer getWatchedPercent() {
        return watchedPercent == null ? 0 : watchedPercent;
    }

    public void setWatchedPercent(Integer watchedPercent) {
        this.watchedPercent = watchedPercent == null ? 0 : Math.max(0, Math.min(100, watchedPercent));
    }
}
