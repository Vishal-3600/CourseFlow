package com.courseflow.dto;

import jakarta.validation.constraints.Size;

public class ProfileChangeReviewDto {

    @Size(max = 500, message = "Review note must be at most 500 characters")
    private String reviewNote;

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }
}
