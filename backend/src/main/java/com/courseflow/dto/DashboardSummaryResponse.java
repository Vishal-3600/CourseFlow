package com.courseflow.dto;

public class DashboardSummaryResponse {
    private long totalLearners;
    private long publishedCourses;
    private long completionsThisMonth;
    private long inProgressLearners;

    public DashboardSummaryResponse() {}

    public DashboardSummaryResponse(long totalLearners, long publishedCourses,
                                    long completionsThisMonth, long inProgressLearners) {
        this.totalLearners = totalLearners;
        this.publishedCourses = publishedCourses;
        this.completionsThisMonth = completionsThisMonth;
        this.inProgressLearners = inProgressLearners;
    }

    public long getTotalLearners() { return totalLearners; }
    public long getPublishedCourses() { return publishedCourses; }
    public long getCompletionsThisMonth() { return completionsThisMonth; }
    public long getInProgressLearners() { return inProgressLearners; }
}
