package com.courseflow.dto;

public class WeeklyCompletionResponse {
    private String weekStart;
    private String weekLabel;
    private long completions;

    public WeeklyCompletionResponse() {}

    public WeeklyCompletionResponse(String weekStart, String weekLabel, long completions) {
        this.weekStart = weekStart;
        this.weekLabel = weekLabel;
        this.completions = completions;
    }

    public String getWeekStart() { return weekStart; }
    public String getWeekLabel() { return weekLabel; }
    public long getCompletions() { return completions; }
}
