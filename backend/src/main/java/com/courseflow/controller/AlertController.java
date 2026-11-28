package com.courseflow.controller;

import com.courseflow.dto.InactiveAlertsListResponse;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.AlertService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/alerts")
@PreAuthorize("hasRole('INSTRUCTOR')")
public class AlertController {

    private final AlertService alertService;

    public AlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping("/inactive-learners")
    public ResponseEntity<InactiveAlertsListResponse> inactiveLearners(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(alertService.getInactiveAlerts(user.getId()));
    }

    @PostMapping("/{enrollmentId}/dismiss")
    public ResponseEntity<Void> dismiss(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal CustomUserDetails user) {
        alertService.dismissAlert(enrollmentId, user.getId());
        return ResponseEntity.noContent().build();
    }
}
