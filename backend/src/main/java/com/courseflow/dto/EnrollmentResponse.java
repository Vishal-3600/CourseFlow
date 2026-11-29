package com.courseflow.dto;

import com.courseflow.entity.Enrollment;
import com.courseflow.entity.ProgressStatus;

import java.time.Instant;

public class EnrollmentResponse {
    private Long id;
    private Long learnerId;
    private String learnerName;
    private String learnerEmail;
    private Long courseId;
    private String courseTitle;
    private ProgressStatus progressStatus;
    private Instant enrolledAt;
    private Instant startedAt;
    private Instant lastActivityAt;
    private Instant completedAt;
    private long completedLessons;
    private long totalLessons;
    private java.util.List<Long> completedLessonIds;
    private java.util.Map<Long, Integer> lessonWatchProgress;

    public EnrollmentResponse() {}

    public static EnrollmentResponse from(Enrollment e, long completedLessons, long totalLessons) {
        return from(e, completedLessons, totalLessons, java.util.List.of(), java.util.Map.of());
    }

    public static EnrollmentResponse from(Enrollment e, long completedLessons, long totalLessons, java.util.List<Long> completedLessonIds) {
        return from(e, completedLessons, totalLessons, completedLessonIds, java.util.Map.of());
    }

    public static EnrollmentResponse from(Enrollment e, long completedLessons, long totalLessons,
                                          java.util.List<Long> completedLessonIds,
                                          java.util.Map<Long, Integer> lessonWatchProgress) {
        EnrollmentResponse r = new EnrollmentResponse();
        r.id = e.getId();
        r.learnerId = e.getLearner().getId();
        r.learnerName = e.getLearner().getName();
        r.learnerEmail = e.getLearner().getEmail();
        r.courseId = e.getCourse().getId();
        r.courseTitle = e.getCourse().getTitle();
        r.progressStatus = e.getProgressStatus();
        r.enrolledAt = e.getEnrolledAt();
        r.startedAt = e.getStartedAt();
        r.lastActivityAt = e.getLastActivityAt();
        r.completedAt = e.getCompletedAt();
        r.completedLessons = completedLessons;
        r.totalLessons = totalLessons;
        r.completedLessonIds = completedLessonIds;
        r.lessonWatchProgress = lessonWatchProgress;
        return r;
    }

    public Long getId() { return id; }
    public Long getLearnerId() { return learnerId; }
    public String getLearnerName() { return learnerName; }
    public String getLearnerEmail() { return learnerEmail; }
    public Long getCourseId() { return courseId; }
    public String getCourseTitle() { return courseTitle; }
    public ProgressStatus getProgressStatus() { return progressStatus; }
    public Instant getEnrolledAt() { return enrolledAt; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getLastActivityAt() { return lastActivityAt; }
    public Instant getCompletedAt() { return completedAt; }
    public long getCompletedLessons() { return completedLessons; }
    public long getTotalLessons() { return totalLessons; }
    public java.util.List<Long> getCompletedLessonIds() { return completedLessonIds; }
    public java.util.Map<Long, Integer> getLessonWatchProgress() { return lessonWatchProgress; }
}
