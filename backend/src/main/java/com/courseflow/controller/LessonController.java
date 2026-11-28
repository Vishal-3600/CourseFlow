package com.courseflow.controller;

import com.courseflow.dto.LessonRequest;
import com.courseflow.dto.LessonResponse;
import com.courseflow.dto.ReorderRequest;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.LessonService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @GetMapping("/api/courses/{courseId}/lessons")
    public ResponseEntity<List<LessonResponse>> getLessons(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(lessonService.getLessons(courseId, user.getId(), user.getRole()));
    }

    @PostMapping("/api/courses/{courseId}/lessons")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<LessonResponse> create(
            @PathVariable Long courseId,
            @Valid @RequestBody LessonRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(lessonService.createLesson(courseId, request, user.getId()));
    }

    @PutMapping("/api/lessons/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<LessonResponse> update(
            @PathVariable Long lessonId,
            @Valid @RequestBody LessonRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(lessonService.updateLesson(lessonId, request, user.getId()));
    }

    @PutMapping("/api/courses/{courseId}/lessons/reorder")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Void> reorder(
            @PathVariable Long courseId,
            @RequestBody ReorderRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        lessonService.reorderLessons(courseId, request, user.getId());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/api/lessons/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Void> delete(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal CustomUserDetails user) {
        lessonService.softDeleteLesson(lessonId, user.getId());
        return ResponseEntity.noContent().build();
    }
}
