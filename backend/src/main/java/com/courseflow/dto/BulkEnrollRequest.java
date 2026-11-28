package com.courseflow.dto;

import java.util.List;

public class BulkEnrollRequest {
    private List<String> emails;

    public BulkEnrollRequest() {}

    public BulkEnrollRequest(List<String> emails) {
        this.emails = emails;
    }

    public List<String> getEmails() { return emails; }
    public void setEmails(List<String> emails) { this.emails = emails; }
}
