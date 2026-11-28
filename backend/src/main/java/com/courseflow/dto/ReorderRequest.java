package com.courseflow.dto;

import java.util.List;

public class ReorderRequest {
    private List<Long> lessonIds;

    public ReorderRequest() {}

    public ReorderRequest(List<Long> lessonIds) {
        this.lessonIds = lessonIds;
    }

    public List<Long> getLessonIds() { return lessonIds; }
    public void setLessonIds(List<Long> lessonIds) { this.lessonIds = lessonIds; }
}
