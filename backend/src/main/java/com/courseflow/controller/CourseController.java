package com.courseflow.controller;

import com.courseflow.dto.CourseRequest;
import com.courseflow.dto.CourseResponse;
import com.courseflow.dto.PagedResponse;
import com.courseflow.entity.CourseStatus;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.CourseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<CourseResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) CourseStatus status,
            @RequestParam(required = false) Long instructorId,
            @RequestParam(required = false, defaultValue = "createdAt") String sortBy,
            @RequestParam(required = false, defaultValue = "desc") String sortDir,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "10") int size,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.listCourses(
                search, category, status, instructorId, sortBy, sortDir, page, size,
                user.getId(), user.getRole()));
    }

    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseResponse> create(
            @Valid @RequestBody CourseRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(courseService.createCourse(request, user.getId()));
    }

    @GetMapping("/{courseId}")
    public ResponseEntity<CourseResponse> get(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.getCourse(courseId, user.getId(), user.getRole()));
    }

    @PutMapping("/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseResponse> update(
            @PathVariable Long courseId,
            @Valid @RequestBody CourseRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.updateCourse(courseId, request, user.getId()));
    }

    @PostMapping("/{courseId}/publish")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseResponse> publish(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.publishCourse(courseId, user.getId()));
    }

    @PostMapping("/{courseId}/archive")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseResponse> archive(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.archiveCourse(courseId, user.getId()));
    }

    @PostMapping("/{courseId}/restore")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseResponse> restore(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(courseService.restoreCourse(courseId, user.getId()));
    }
}
