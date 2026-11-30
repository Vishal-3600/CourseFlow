package com.courseflow.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "profile_change_requests")
public class ProfileChangeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "current_name", nullable = false, length = 120)
    private String currentName;

    @Column(name = "current_email", nullable = false, length = 255)
    private String currentEmail;

    @Column(name = "requested_name", nullable = false, length = 120)
    private String requestedName;

    @Column(name = "requested_email", nullable = false, length = 255)
    private String requestedEmail;

    @Column(length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProfileChangeStatus status = ProfileChangeStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_id")
    private User reviewedBy;

    @Column(name = "review_note", length = 500)
    private String reviewNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    public ProfileChangeRequest() {
    }

    public ProfileChangeRequest(User user, String currentName, String currentEmail,
                                String requestedName, String requestedEmail, String reason) {
        this.user = user;
        this.currentName = currentName;
        this.currentEmail = currentEmail;
        this.requestedName = requestedName;
        this.requestedEmail = requestedEmail;
        this.reason = reason;
        this.status = ProfileChangeStatus.PENDING;
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
        if (this.status == null) {
            this.status = ProfileChangeStatus.PENDING;
        }
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public String getCurrentName() {
        return currentName;
    }

    public String getCurrentEmail() {
        return currentEmail;
    }

    public String getRequestedName() {
        return requestedName;
    }

    public String getRequestedEmail() {
        return requestedEmail;
    }

    public String getReason() {
        return reason;
    }

    public ProfileChangeStatus getStatus() {
        return status;
    }

    public void setStatus(ProfileChangeStatus status) {
        this.status = status;
    }

    public User getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(User reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(Instant reviewedAt) {
        this.reviewedAt = reviewedAt;
    }
}
