package com.courseflow.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Append-only immutable course activity log entry.
 * Updates and deletes are intentionally disallowed by the repository and service layers.
 */
@Entity
@Table(name = "course_activity_logs")
public class CourseActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false, updatable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_user_id", updatable = false)
    private User actorUser;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40, updatable = false)
    private ActivityAction action;

    @Column(columnDefinition = "TEXT", updatable = false)
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public CourseActivityLog() {
    }

    public CourseActivityLog(Course course, User actorUser, ActivityAction action, String details) {
        this.course = course;
        this.actorUser = actorUser;
        this.action = action;
        this.details = details;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Course getCourse() {
        return course;
    }

    public User getActorUser() {
        return actorUser;
    }

    public ActivityAction getAction() {
        return action;
    }

    public String getDetails() {
        return details;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
