package com.courseflow.dto;

import com.courseflow.entity.Course;
import com.courseflow.entity.CourseStatus;

import java.time.Instant;

public class CourseResponse {
    private Long id;
    private String title;
    private String description;
    private String category;
    private String coverImageUrl;
    private CourseStatus status;
    private Long instructorId;
    private String instructorName;
    private long lessonCount;
    private long enrollmentCount;
    private Instant createdAt;
    private Instant updatedAt;

    public CourseResponse() {}

    public static CourseResponse from(Course course, long lessonCount, long enrollmentCount) {
        CourseResponse r = new CourseResponse();
        r.id = course.getId();
        r.title = course.getTitle();
        r.description = course.getDescription();
        r.category = course.getCategory();
        r.coverImageUrl = course.getCoverImageUrl();
        r.status = course.getStatus();
        r.instructorId = course.getInstructor().getId();
        r.instructorName = course.getInstructor().getName();
        r.lessonCount = lessonCount;
        r.enrollmentCount = enrollmentCount;
        r.createdAt = course.getCreatedAt();
        r.updatedAt = course.getUpdatedAt();
        return r;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getCategory() { return category; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public CourseStatus getStatus() { return status; }
    public Long getInstructorId() { return instructorId; }
    public String getInstructorName() { return instructorName; }
    public long getLessonCount() { return lessonCount; }
    public long getEnrollmentCount() { return enrollmentCount; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
