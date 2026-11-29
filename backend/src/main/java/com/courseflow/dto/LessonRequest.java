package com.courseflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LessonRequest {

    @NotBlank(message = "Title is required.")
    @Size(max = 200, message = "Title must be at most 200 characters.")
    private String title;

    @NotBlank(message = "Content is required.")
    private String content;

    @Size(max = 500)
    private String videoUrl;

    @Size(max = 500)
    private String pdfUrl;

    @Size(max = 200)
    private String assignmentTitle;

    private String assignmentDescription;

    public LessonRequest() {}

    public LessonRequest(String title, String content) {
        this.title = title;
        this.content = content;
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getPdfUrl() { return pdfUrl; }
    public void setPdfUrl(String pdfUrl) { this.pdfUrl = pdfUrl; }
    public String getAssignmentTitle() { return assignmentTitle; }
    public void setAssignmentTitle(String assignmentTitle) { this.assignmentTitle = assignmentTitle; }
    public String getAssignmentDescription() { return assignmentDescription; }
    public void setAssignmentDescription(String assignmentDescription) { this.assignmentDescription = assignmentDescription; }
}
