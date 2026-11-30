package com.courseflow.controller;

import com.courseflow.dto.*;
import com.courseflow.entity.CourseStatus;
import com.courseflow.entity.Role;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/analytics")
    public ResponseEntity<AdminAnalyticsResponse> analytics() {
        return ResponseEntity.ok(adminService.getPlatformAnalytics());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(adminService.listUsers(role, search));
    }

    @PostMapping("/users")
    public ResponseEntity<UserResponse> createUser(
            @Valid @RequestBody AdminCreateUserRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createUser(request, admin.getId()));
    }

    @PutMapping("/users/{userId}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long userId,
            @Valid @RequestBody AdminUpdateUserRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ResponseEntity.ok(adminService.updateUser(userId, request, admin.getId()));
    }

    @PostMapping("/users/{userId}/toggle-active")
    public ResponseEntity<UserResponse> toggleActive(
            @PathVariable Long userId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ResponseEntity.ok(adminService.toggleUserActive(userId, admin.getId()));
    }

    @GetMapping("/courses")
    public ResponseEntity<List<CourseResponse>> listCourses(
            @RequestParam(required = false) CourseStatus status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(adminService.listAllCourses(status, search));
    }

    @PostMapping("/courses/{courseId}/archive")
    public ResponseEntity<CourseResponse> archiveCourse(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ResponseEntity.ok(adminService.moderateArchiveCourse(courseId, admin.getId()));
    }

    @PostMapping("/courses/{courseId}/restore")
    public ResponseEntity<CourseResponse> restoreCourse(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ResponseEntity.ok(adminService.moderateRestoreCourse(courseId, admin.getId()));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<PlatformAuditLogResponse>> auditLogs() {
        return ResponseEntity.ok(adminService.getAuditLogs());
    }
}
