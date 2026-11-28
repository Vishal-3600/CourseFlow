package com.courseflow.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class SingleEnrollRequest {

    @NotBlank(message = "Learner email is required.")
    @Email(message = "Please enter a valid email address.")
    private String email;

    public SingleEnrollRequest() {}

    public SingleEnrollRequest(String email) {
        this.email = email;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
}
