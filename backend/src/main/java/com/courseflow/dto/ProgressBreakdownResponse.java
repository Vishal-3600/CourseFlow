package com.courseflow.dto;

public class ProgressBreakdownResponse {
    private long notStarted;
    private long inProgress;
    private long completed;

    public ProgressBreakdownResponse() {}

    public ProgressBreakdownResponse(long notStarted, long inProgress, long completed) {
        this.notStarted = notStarted;
        this.inProgress = inProgress;
        this.completed = completed;
    }

    public long getNotStarted() { return notStarted; }
    public long getInProgress() { return inProgress; }
    public long getCompleted() { return completed; }
}
