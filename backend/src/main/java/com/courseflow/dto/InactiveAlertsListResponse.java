package com.courseflow.dto;

import java.util.List;

public class InactiveAlertsListResponse {
    private int activeCount;
    private List<InactiveAlertResponse> alerts;

    public InactiveAlertsListResponse() {}

    public InactiveAlertsListResponse(List<InactiveAlertResponse> alerts) {
        this.alerts = alerts;
        this.activeCount = alerts.size();
    }

    public int getActiveCount() { return activeCount; }
    public List<InactiveAlertResponse> getAlerts() { return alerts; }
}
