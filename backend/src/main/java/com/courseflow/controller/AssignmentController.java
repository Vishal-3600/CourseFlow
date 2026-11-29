package com.courseflow.controller;

import com.courseflow.dto.AssignmentSubmissionResponse;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.AssignmentService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
public class AssignmentController {

    private final AssignmentService assignmentService;

    public AssignmentController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @PostMapping(value = "/api/enrollments/{enrollmentId}/lessons/{lessonId}/submit",
                 consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<AssignmentSubmissionResponse> submit(
            @PathVariable Long enrollmentId,
            @PathVariable Long lessonId,
            @RequestParam(value = "submissionText", required = false) String submissionText,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(assignmentService.submitAssignment(
                enrollmentId, lessonId, user.getId(), submissionText, file));
    }

    @GetMapping("/api/enrollments/{enrollmentId}/submissions")
    @PreAuthorize("hasRole('LEARNER')")
    public ResponseEntity<List<AssignmentSubmissionResponse>> mySubmissions(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(assignmentService.getMySubmissions(enrollmentId, user.getId()));
    }

    @GetMapping("/api/lessons/{lessonId}/submissions")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<List<AssignmentSubmissionResponse>> lessonSubmissions(
            @PathVariable Long lessonId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(assignmentService.getLessonSubmissionsForInstructor(lessonId, user.getId()));
    }

    @GetMapping("/api/submissions/{submissionId}/file")
    public ResponseEntity<Resource> downloadSubmissionFile(
            @PathVariable Long submissionId,
            @AuthenticationPrincipal CustomUserDetails user) {
        AssignmentService.SubmissionDownload download =
                assignmentService.getSubmissionFile(submissionId, user.getId(), user.getRole());

        MediaType mediaType = MediaTypeFactory.getMediaType(download.resource())
                .orElse(MediaType.APPLICATION_OCTET_STREAM);

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + download.fileName() + "\"")
                .body(download.resource());
    }
}
