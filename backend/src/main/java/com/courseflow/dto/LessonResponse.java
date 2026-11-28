package com.courseflow.dto;

import com.courseflow.entity.Lesson;

import java.time.Instant;

public class LessonResponse {
    private Long id;
    private Long courseId;
    private String title;
    private String content;
    private int position;
    private Instant createdAt;
    private Instant updatedAt;

    public LessonResponse() {}

    public static LessonResponse from(Lesson lesson) {
        LessonResponse r = new LessonResponse();
        r.id = lesson.getId();
        r.courseId = lesson.getCourse().getId();
        r.title = lesson.getTitle();
        r.content = lesson.getContent();
        r.position = lesson.getPosition();
        r.createdAt = lesson.getCreatedAt();
        r.updatedAt = lesson.getUpdatedAt();
        return r;
    }

    public Long getId() { return id; }
    public Long getCourseId() { return courseId; }
    public String getTitle() { return title; }
    public String getContent() { return content; }
    public int getPosition() { return position; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
