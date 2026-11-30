package com.courseflow.controller;

import com.courseflow.dto.CourseEnrollmentCountResponse;
import com.courseflow.dto.DashboardSummaryResponse;
import com.courseflow.dto.LearnerPulseResponse;
import com.courseflow.dto.ProgressBreakdownResponse;
import com.courseflow.dto.WeeklyCompletionResponse;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasRole('INSTRUCTOR')")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryResponse> summary(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(dashboardService.getSummary(user.getId()));
    }

    @GetMapping("/enrollments-by-course")
    public ResponseEntity<List<CourseEnrollmentCountResponse>> enrollmentsByCourse(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(dashboardService.getEnrollmentsByCourse(user.getId()));
    }

    @GetMapping("/progress-breakdown")
    public ResponseEntity<ProgressBreakdownResponse> progressBreakdown(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(dashboardService.getProgressBreakdown(user.getId()));
    }

    @GetMapping("/completions-eight-weeks")
    public ResponseEntity<List<WeeklyCompletionResponse>> completionsEightWeeks(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(dashboardService.getCompletionsEightWeeks(user.getId()));
    }

    @GetMapping("/learner-pulse")
    public ResponseEntity<LearnerPulseResponse> learnerPulse(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(dashboardService.getLearnerPulse(user.getId()));
    }
}
