package com.courseflow.dto;

import com.courseflow.entity.CourseStatus;
import com.courseflow.entity.ProgressStatus;

import java.time.Instant;
import java.util.List;

public class LearnerPulseResponse {

    public enum PulseCategory {
        FINISHED,
        PARTWAY,
        QUIET,
        NOT_STARTED
    }

    public static class CoursePulseSummary {
        private Long courseId;
        private String courseTitle;
        private CourseStatus status;
        private long totalLearners;
        private long finishedCount;
        private long partwayCount;
        private long quietCount;
        private long notStartedCount;

        public CoursePulseSummary(Long courseId, String courseTitle, CourseStatus status,
                                  long totalLearners, long finishedCount, long partwayCount,
                                  long quietCount, long notStartedCount) {
            this.courseId = courseId;
            this.courseTitle = courseTitle;
            this.status = status;
            this.totalLearners = totalLearners;
            this.finishedCount = finishedCount;
            this.partwayCount = partwayCount;
            this.quietCount = quietCount;
            this.notStartedCount = notStartedCount;
        }

        public Long getCourseId() { return courseId; }
        public String getCourseTitle() { return courseTitle; }
        public CourseStatus getStatus() { return status; }
        public long getTotalLearners() { return totalLearners; }
        public long getFinishedCount() { return finishedCount; }
        public long getPartwayCount() { return partwayCount; }
        public long getQuietCount() { return quietCount; }
        public long getNotStartedCount() { return notStartedCount; }
    }

    public static class LearnerPulseItem {
        private Long enrollmentId;
        private Long courseId;
        private String courseTitle;
        private Long learnerId;
        private String learnerName;
        private String learnerEmail;
        private ProgressStatus progressStatus;
        private PulseCategory pulseCategory;
        private long completedLessons;
        private long totalLessons;
        private int progressPercent;
        private Instant lastActivityAt;
        private Instant completedAt;
        private Instant enrolledAt;
        private long daysQuiet;

        public LearnerPulseItem(Long enrollmentId, Long courseId, String courseTitle,
                                Long learnerId, String learnerName, String learnerEmail,
                                ProgressStatus progressStatus, PulseCategory pulseCategory,
                                long completedLessons, long totalLessons, int progressPercent,
                                Instant lastActivityAt, Instant completedAt, Instant enrolledAt,
                                long daysQuiet) {
            this.enrollmentId = enrollmentId;
            this.courseId = courseId;
            this.courseTitle = courseTitle;
            this.learnerId = learnerId;
            this.learnerName = learnerName;
            this.learnerEmail = learnerEmail;
            this.progressStatus = progressStatus;
            this.pulseCategory = pulseCategory;
            this.completedLessons = completedLessons;
            this.totalLessons = totalLessons;
            this.progressPercent = progressPercent;
            this.lastActivityAt = lastActivityAt;
            this.completedAt = completedAt;
            this.enrolledAt = enrolledAt;
            this.daysQuiet = daysQuiet;
        }

        public Long getEnrollmentId() { return enrollmentId; }
        public Long getCourseId() { return courseId; }
        public String getCourseTitle() { return courseTitle; }
        public Long getLearnerId() { return learnerId; }
        public String getLearnerName() { return learnerName; }
        public String getLearnerEmail() { return learnerEmail; }
        public ProgressStatus getProgressStatus() { return progressStatus; }
        public PulseCategory getPulseCategory() { return pulseCategory; }
        public long getCompletedLessons() { return completedLessons; }
        public long getTotalLessons() { return totalLessons; }
        public int getProgressPercent() { return progressPercent; }
        public Instant getLastActivityAt() { return lastActivityAt; }
        public Instant getCompletedAt() { return completedAt; }
        public Instant getEnrolledAt() { return enrolledAt; }
        public long getDaysQuiet() { return daysQuiet; }
    }

    private long totalCount;
    private long finishedCount;
    private long partwayCount;
    private long quietCount;
    private long notStartedCount;
    private List<CoursePulseSummary> courses;
    private List<LearnerPulseItem> learners;

    public LearnerPulseResponse(long totalCount, long finishedCount, long partwayCount,
                                long quietCount, long notStartedCount,
                                List<CoursePulseSummary> courses,
                                List<LearnerPulseItem> learners) {
        this.totalCount = totalCount;
        this.finishedCount = finishedCount;
        this.partwayCount = partwayCount;
        this.quietCount = quietCount;
        this.notStartedCount = notStartedCount;
        this.courses = courses;
        this.learners = learners;
    }

    public long getTotalCount() { return totalCount; }
    public long getFinishedCount() { return finishedCount; }
    public long getPartwayCount() { return partwayCount; }
    public long getQuietCount() { return quietCount; }
    public long getNotStartedCount() { return notStartedCount; }
    public List<CoursePulseSummary> getCourses() { return courses; }
    public List<LearnerPulseItem> getLearners() { return learners; }
}
