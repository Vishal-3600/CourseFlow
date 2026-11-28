package com.courseflow.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "alert_dismissals",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_dismissals_enrollment_period",
        columnNames = {"enrollment_id", "inactivity_period_last_activity_at"}
    )
)
public class AlertDismissal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @Column(name = "inactivity_period_last_activity_at", nullable = false)
    private Instant inactivityPeriodLastActivityAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dismissed_by", nullable = false)
    private User dismissedBy;

    @Column(name = "dismissed_at", nullable = false, updatable = false)
    private Instant dismissedAt;

    public AlertDismissal() {
    }

    public AlertDismissal(Enrollment enrollment, Instant inactivityPeriodLastActivityAt, User dismissedBy) {
        this.enrollment = enrollment;
        this.inactivityPeriodLastActivityAt = inactivityPeriodLastActivityAt;
        this.dismissedBy = dismissedBy;
    }

    @PrePersist
    protected void onCreate() {
        if (this.dismissedAt == null) {
            this.dismissedAt = Instant.now();
        }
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

    public Instant getInactivityPeriodLastActivityAt() {
        return inactivityPeriodLastActivityAt;
    }

    public void setInactivityPeriodLastActivityAt(Instant inactivityPeriodLastActivityAt) {
        this.inactivityPeriodLastActivityAt = inactivityPeriodLastActivityAt;
    }

    public User getDismissedBy() {
        return dismissedBy;
    }

    public void setDismissedBy(User dismissedBy) {
        this.dismissedBy = dismissedBy;
    }

    public Instant getDismissedAt() {
        return dismissedAt;
    }

    public void setDismissedAt(Instant dismissedAt) {
        this.dismissedAt = dismissedAt;
    }
}
