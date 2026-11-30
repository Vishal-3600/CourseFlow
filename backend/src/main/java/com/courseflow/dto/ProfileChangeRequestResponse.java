package com.courseflow.dto;

import com.courseflow.entity.ProfileChangeRequest;
import com.courseflow.entity.ProfileChangeStatus;
import com.courseflow.entity.Role;

import java.time.Instant;

public class ProfileChangeRequestResponse {

    private Long id;
    private Long userId;
    private Role userRole;
    private String currentName;
    private String currentEmail;
    private String requestedName;
    private String requestedEmail;
    private String reason;
    private ProfileChangeStatus status;
    private String reviewedByName;
    private String reviewNote;
    private Instant createdAt;
    private Instant reviewedAt;

    public ProfileChangeRequestResponse(Long id, Long userId, Role userRole,
                                        String currentName, String currentEmail,
                                        String requestedName, String requestedEmail,
                                        String reason, ProfileChangeStatus status,
                                        String reviewedByName, String reviewNote,
                                        Instant createdAt, Instant reviewedAt) {
        this.id = id;
        this.userId = userId;
        this.userRole = userRole;
        this.currentName = currentName;
        this.currentEmail = currentEmail;
        this.requestedName = requestedName;
        this.requestedEmail = requestedEmail;
        this.reason = reason;
        this.status = status;
        this.reviewedByName = reviewedByName;
        this.reviewNote = reviewNote;
        this.createdAt = createdAt;
        this.reviewedAt = reviewedAt;
    }

    public static ProfileChangeRequestResponse from(ProfileChangeRequest req) {
        return new ProfileChangeRequestResponse(
                req.getId(),
                req.getUser().getId(),
                req.getUser().getRole(),
                req.getCurrentName(),
                req.getCurrentEmail(),
                req.getRequestedName(),
                req.getRequestedEmail(),
                req.getReason(),
                req.getStatus(),
                req.getReviewedBy() != null ? req.getReviewedBy().getName() : null,
                req.getReviewNote(),
                req.getCreatedAt(),
                req.getReviewedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Role getUserRole() {
        return userRole;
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

    public String getReviewedByName() {
        return reviewedByName;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }
}
