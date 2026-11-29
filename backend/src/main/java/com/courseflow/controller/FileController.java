package com.courseflow.controller;

import com.courseflow.service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService fileStorageService;

    public FileController(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/upload")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Map<String, String>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("category") String category) {
        if (!"covers".equals(category) && !"videos".equals(category) && !"pdfs".equals(category)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid category."));
        }
        FileStorageService.StoredFile stored = fileStorageService.store(file, category);
        return ResponseEntity.ok(Map.of(
                "url", stored.url(),
                "fileName", stored.originalName()
        ));
    }

    @GetMapping("/{category}/{filename:.+}")
    public ResponseEntity<Resource> serveFile(
            @PathVariable String category,
            @PathVariable String filename) {
        if ("assignments".equals(category)) {
            return ResponseEntity.status(403).build();
        }
        Resource resource = fileStorageService.loadAsResource(category, filename);
        MediaType mediaType = MediaTypeFactory.getMediaType(resource)
                .orElse(MediaType.APPLICATION_OCTET_STREAM);

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
