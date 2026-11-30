package com.courseflow.dto;

import java.util.List;

public class AdminAnalyticsResponse {
    private long totalUsers;
    private long totalAdmins;
    private long totalInstructors;
    private long totalLearners;
    private long activeUsers;
    private long totalCourses;
    private long draftCourses;
    private long publishedCourses;
    private long archivedCourses;
    private long totalEnrollments;
    private long notStartedEnrollments;
    private long inProgressEnrollments;
    private long completedEnrollments;
    private List<CourseEnrollmentCountResponse> topCourses;

    public AdminAnalyticsResponse() {}

    public AdminAnalyticsResponse(long totalUsers, long totalAdmins, long totalInstructors, long totalLearners,
                                  long activeUsers, long totalCourses, long draftCourses, long publishedCourses,
                                  long archivedCourses, long totalEnrollments, long notStartedEnrollments,
                                  long inProgressEnrollments, long completedEnrollments,
                                  List<CourseEnrollmentCountResponse> topCourses) {
        this.totalUsers = totalUsers;
        this.totalAdmins = totalAdmins;
        this.totalInstructors = totalInstructors;
        this.totalLearners = totalLearners;
        this.activeUsers = activeUsers;
        this.totalCourses = totalCourses;
        this.draftCourses = draftCourses;
        this.publishedCourses = publishedCourses;
        this.archivedCourses = archivedCourses;
        this.totalEnrollments = totalEnrollments;
        this.notStartedEnrollments = notStartedEnrollments;
        this.inProgressEnrollments = inProgressEnrollments;
        this.completedEnrollments = completedEnrollments;
        this.topCourses = topCourses;
    }

    public long getTotalUsers() { return totalUsers; }
    public long getTotalAdmins() { return totalAdmins; }
    public long getTotalInstructors() { return totalInstructors; }
    public long getTotalLearners() { return totalLearners; }
    public long getActiveUsers() { return activeUsers; }
    public long getTotalCourses() { return totalCourses; }
    public long getDraftCourses() { return draftCourses; }
    public long getPublishedCourses() { return publishedCourses; }
    public long getArchivedCourses() { return archivedCourses; }
    public long getTotalEnrollments() { return totalEnrollments; }
    public long getNotStartedEnrollments() { return notStartedEnrollments; }
    public long getInProgressEnrollments() { return inProgressEnrollments; }
    public long getCompletedEnrollments() { return completedEnrollments; }
    public List<CourseEnrollmentCountResponse> getTopCourses() { return topCourses; }
}
