package com.courseflow.dto;

import com.courseflow.entity.PlatformAuditLog;

import java.time.Instant;

public class PlatformAuditLogResponse {
    private Long id;
    private Long actorId;
    private String actorName;
    private String actorRole;
    private String action;
    private String targetType;
    private Long targetId;
    private String details;
    private Instant createdAt;

    public PlatformAuditLogResponse() {}

    public static PlatformAuditLogResponse from(PlatformAuditLog log) {
        PlatformAuditLogResponse r = new PlatformAuditLogResponse();
        r.id = log.getId();
        if (log.getActorUser() != null) {
            r.actorId = log.getActorUser().getId();
            r.actorName = log.getActorUser().getName();
            r.actorRole = log.getActorUser().getRole().name();
        }
        r.action = log.getAction();
        r.targetType = log.getTargetType();
        r.targetId = log.getTargetId();
        r.details = log.getDetails();
        r.createdAt = log.getCreatedAt();
        return r;
    }

    public Long getId() { return id; }
    public Long getActorId() { return actorId; }
    public String getActorName() { return actorName; }
    public String getActorRole() { return actorRole; }
    public String getAction() { return action; }
    public String getTargetType() { return targetType; }
    public Long getTargetId() { return targetId; }
    public String getDetails() { return details; }
    public Instant getCreatedAt() { return createdAt; }
}
