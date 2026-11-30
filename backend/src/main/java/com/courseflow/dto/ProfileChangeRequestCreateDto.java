package com.courseflow.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ProfileChangeRequestCreateDto {

    @NotBlank(message = "Requested name is required")
    @Size(max = 120, message = "Name must be at most 120 characters")
    private String requestedName;

    @NotBlank(message = "Requested email is required")
    @Email(message = "Must be a valid email address")
    @Size(max = 255, message = "Email must be at most 255 characters")
    private String requestedEmail;

    @Size(max = 500, message = "Reason must be at most 500 characters")
    private String reason;

    public String getRequestedName() {
        return requestedName;
    }

    public void setRequestedName(String requestedName) {
        this.requestedName = requestedName;
    }

    public String getRequestedEmail() {
        return requestedEmail;
    }

    public void setRequestedEmail(String requestedEmail) {
        this.requestedEmail = requestedEmail;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
