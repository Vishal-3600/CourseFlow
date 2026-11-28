package com.courseflow.dto;

public class BulkEnrollResult {
    private String email;
    private String status; // UNKNOWN_ADDRESS, ALREADY_ENROLLED, NEWLY_ENROLLED

    public BulkEnrollResult() {}

    public BulkEnrollResult(String email, String status) {
        this.email = email;
        this.status = status;
    }

    public String getEmail() { return email; }
    public String getStatus() { return status; }
}
