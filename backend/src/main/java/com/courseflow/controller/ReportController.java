package com.courseflow.controller;

import com.courseflow.security.CustomUserDetails;
import com.courseflow.service.CsvExportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

@RestController
public class ReportController {

    private final CsvExportService csvExportService;

    public ReportController(CsvExportService csvExportService) {
        this.csvExportService = csvExportService;
    }

    @GetMapping("/api/courses/{courseId}/progress.csv")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<byte[]> exportProgressCsv(
            @PathVariable Long courseId,
            @AuthenticationPrincipal CustomUserDetails user) {
        String csv = csvExportService.exportCourseProgressCsv(courseId, user.getId());
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"course-" + courseId + "-progress.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(bytes);
    }
}
