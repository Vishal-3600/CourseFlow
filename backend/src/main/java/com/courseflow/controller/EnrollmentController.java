package com.courseflow.controller;

import com.courseflow.dto.*;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.EnrollmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/api/courses/{courseId}/enroll")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<EnrollmentResponse> selfEnroll(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enrollmentService.selfEnroll(courseId, user.getId()));
    }

    @PostMapping("/api/courses/{courseId}/enrollments")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<EnrollmentResponse> instructorEnroll(
            @PathVariable Long courseId,
            @Valid @RequestBody SingleEnrollRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enrollmentService.instructorEnroll(courseId, request.getEmail(), user.getId()));
    }

    @PostMapping("/api/courses/{courseId}/enrollments/bulk")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<List<BulkEnrollResult>> bulkEnroll(
            @PathVariable Long courseId,
            @RequestBody BulkEnrollRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(enrollmentService.bulkEnroll(courseId, request.getEmails(), user.getId()));
    }

    @GetMapping("/api/my/enrollments")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<List<EnrollmentResponse>> myEnrollments(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(enrollmentService.getMyEnrollments(user.getId()));
    }

    @GetMapping("/api/courses/{courseId}/enrollments")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<List<EnrollmentResponse>> courseEnrollments(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(enrollmentService.getCourseEnrollments(courseId, user.getId()));
    }

    @PostMapping("/api/enrollments/{enrollmentId}/lessons/{lessonId}/start")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<EnrollmentResponse> startLesson(
            @PathVariable Long enrollmentId,
            @PathVariable Long lessonId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(enrollmentService.startLesson(enrollmentId, lessonId, user.getId()));
    }

    @PostMapping("/api/enrollments/{enrollmentId}/lessons/{lessonId}/complete")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<EnrollmentResponse> completeLesson(
            @PathVariable Long enrollmentId,
            @PathVariable Long lessonId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(enrollmentService.completeLesson(enrollmentId, lessonId, user.getId()));
    }

    @PostMapping("/api/enrollments/{enrollmentId}/lessons/{lessonId}/progress")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<EnrollmentResponse> recordProgress(
            @PathVariable Long enrollmentId,
            @PathVariable Long lessonId,
            @RequestBody java.util.Map<String, Integer> body,
            @AuthenticationPrincipal CustomUserDetails user) {
        int watchedPercent = body != null && body.containsKey("watchedPercent") ? body.get("watchedPercent") : 0;
        return ResponseEntity.ok(enrollmentService.recordWatchProgress(enrollmentId, lessonId, watchedPercent, user.getId()));
    }
}
