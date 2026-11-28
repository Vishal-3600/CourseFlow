package com.courseflow.dto;

import java.time.Instant;

public class InactiveAlertResponse {
    private Long enrollmentId;
    private Long courseId;
    private String courseTitle;
    private Long learnerId;
    private String learnerName;
    private String learnerEmail;
    private Instant lastActivityAt;
    private long daysInactive;

    public InactiveAlertResponse() {}

    public InactiveAlertResponse(Long enrollmentId, Long courseId, String courseTitle,
                                 Long learnerId, String learnerName, String learnerEmail,
                                 Instant lastActivityAt, long daysInactive) {
        this.enrollmentId = enrollmentId;
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.learnerId = learnerId;
        this.learnerName = learnerName;
        this.learnerEmail = learnerEmail;
        this.lastActivityAt = lastActivityAt;
        this.daysInactive = daysInactive;
    }

    public Long getEnrollmentId() { return enrollmentId; }
    public Long getCourseId() { return courseId; }
    public String getCourseTitle() { return courseTitle; }
    public Long getLearnerId() { return learnerId; }
    public String getLearnerName() { return learnerName; }
    public String getLearnerEmail() { return learnerEmail; }
    public Instant getLastActivityAt() { return lastActivityAt; }
    public long getDaysInactive() { return daysInactive; }
}
