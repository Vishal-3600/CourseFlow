package com.courseflow.service;

import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Map<String, Set<String>> ALLOWED_EXTENSIONS = Map.of(
            "covers", Set.of("jpg", "jpeg", "png", "webp", "gif"),
            "videos", Set.of("mp4", "webm", "mov", "m4v"),
            "pdfs", Set.of("pdf"),
            "assignments", Set.of("pdf", "doc", "docx", "txt", "zip", "png", "jpg", "jpeg")
    );

    private final Path uploadRoot;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public StoredFile store(MultipartFile file, String category) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please select a non-empty file to upload.");
        }
        Set<String> allowed = ALLOWED_EXTENSIONS.get(category);
        if (allowed == null) {
            throw new BusinessRuleException("Unsupported upload category: " + category);
        }

        String originalName = file.getOriginalFilename() == null ? "file" : Path.of(file.getOriginalFilename()).getFileName().toString();
        String ext = getExtension(originalName);
        if (!allowed.contains(ext)) {
            throw new BusinessRuleException("Invalid file type '." + ext + "' for " + category + ". Allowed: " + allowed);
        }

        String safeBase = originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String storedName = UUID.randomUUID() + "_" + safeBase;

        try {
            Path categoryDir = uploadRoot.resolve(category).normalize();
            Files.createDirectories(categoryDir);
            Path target = categoryDir.resolve(storedName).normalize();
            if (!target.startsWith(categoryDir)) {
                throw new BusinessRuleException("Invalid file path.");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(storedName, originalName, "/api/files/" + category + "/" + storedName);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file.", e);
        }
    }

    public Resource loadAsResource(String category, String filename) {
        if (!ALLOWED_EXTENSIONS.containsKey(category)) {
            throw new ResourceNotFoundException("File not found.");
        }
        try {
            Path categoryDir = uploadRoot.resolve(category).normalize();
            Path filePath = categoryDir.resolve(filename).normalize();
            if (!filePath.startsWith(categoryDir) || !Files.exists(filePath)) {
                throw new ResourceNotFoundException("File not found.");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not found.");
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("File not found.");
        }
    }

    private String getExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase();
    }

    public record StoredFile(String storedName, String originalName, String url) {}
}
