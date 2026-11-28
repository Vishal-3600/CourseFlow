package com.courseflow.dto;

import com.courseflow.entity.ActivityAction;
import com.courseflow.entity.CourseActivityLog;

import java.time.Instant;

public class ActivityLogResponse {
    private Long id;
    private Long courseId;
    private Long actorId;
    private String actorName;
    private String actorRole;
    private ActivityAction action;
    private String details;
    private Instant createdAt;

    public ActivityLogResponse() {}

    public static ActivityLogResponse from(CourseActivityLog log) {
        ActivityLogResponse r = new ActivityLogResponse();
        r.id = log.getId();
        r.courseId = log.getCourse().getId();
        if (log.getActorUser() != null) {
            r.actorId = log.getActorUser().getId();
            r.actorName = log.getActorUser().getName();
            r.actorRole = log.getActorUser().getRole().name();
        }
        r.action = log.getAction();
        r.details = log.getDetails();
        r.createdAt = log.getCreatedAt();
        return r;
    }

    public Long getId() { return id; }
    public Long getCourseId() { return courseId; }
    public Long getActorId() { return actorId; }
    public String getActorName() { return actorName; }
    public String getActorRole() { return actorRole; }
    public ActivityAction getAction() { return action; }
    public String getDetails() { return details; }
    public Instant getCreatedAt() { return createdAt; }
}
