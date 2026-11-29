package com.courseflow.dto;

import com.courseflow.entity.AssignmentSubmission;

import java.time.Instant;

public class AssignmentSubmissionResponse {
    private Long id;
    private Long lessonId;
    private Long enrollmentId;
    private Long learnerId;
    private String learnerName;
    private String learnerEmail;
    private String submissionText;
    private String fileName;
    private boolean hasFile;
    private Instant submittedAt;
    private Instant updatedAt;

    public AssignmentSubmissionResponse() {}

    public static AssignmentSubmissionResponse from(AssignmentSubmission s) {
        AssignmentSubmissionResponse r = new AssignmentSubmissionResponse();
        r.id = s.getId();
        r.lessonId = s.getLesson().getId();
        r.enrollmentId = s.getEnrollment().getId();
        r.learnerId = s.getLearner().getId();
        r.learnerName = s.getLearner().getName();
        r.learnerEmail = s.getLearner().getEmail();
        r.submissionText = s.getSubmissionText();
        r.fileName = s.getFileName();
        r.hasFile = s.getFilePath() != null && !s.getFilePath().isBlank();
        r.submittedAt = s.getSubmittedAt();
        r.updatedAt = s.getUpdatedAt();
        return r;
    }

    public Long getId() { return id; }
    public Long getLessonId() { return lessonId; }
    public Long getEnrollmentId() { return enrollmentId; }
    public Long getLearnerId() { return learnerId; }
    public String getLearnerName() { return learnerName; }
    public String getLearnerEmail() { return learnerEmail; }
    public String getSubmissionText() { return submissionText; }
    public String getFileName() { return fileName; }
    public boolean isHasFile() { return hasFile; }
    public Instant getSubmittedAt() { return submittedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
