package com.courseflow.dto;

public class CourseEnrollmentCountResponse {
    private Long courseId;
    private String courseTitle;
    private long enrollmentCount;

    public CourseEnrollmentCountResponse() {}

    public CourseEnrollmentCountResponse(Long courseId, String courseTitle, long enrollmentCount) {
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.enrollmentCount = enrollmentCount;
    }

    public Long getCourseId() { return courseId; }
    public String getCourseTitle() { return courseTitle; }
    public long getEnrollmentCount() { return enrollmentCount; }
}
