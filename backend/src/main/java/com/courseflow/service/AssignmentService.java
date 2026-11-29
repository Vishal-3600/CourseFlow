package com.courseflow.service;

import com.courseflow.dto.AssignmentSubmissionResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.AssignmentSubmissionRepository;
import com.courseflow.repository.EnrollmentRepository;
import com.courseflow.repository.LessonRepository;
import org.springframework.core.io.Resource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;

@Service
public class AssignmentService {

    private final AssignmentSubmissionRepository submissionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final CourseService courseService;
    private final FileStorageService fileStorageService;

    public AssignmentService(AssignmentSubmissionRepository submissionRepository,
                             EnrollmentRepository enrollmentRepository,
                             LessonRepository lessonRepository,
                             CourseService courseService,
                             FileStorageService fileStorageService) {
        this.submissionRepository = submissionRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
        this.courseService = courseService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public AssignmentSubmissionResponse submitAssignment(Long enrollmentId,
                                                         Long lessonId,
                                                         Long learnerId,
                                                         String submissionText,
                                                         MultipartFile file) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));
        if (!enrollment.getLearner().getId().equals(learnerId)) {
            throw new ResourceNotFoundException("Enrollment not found.");
        }

        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));
        if (!lesson.getCourse().getId().equals(enrollment.getCourse().getId())) {
            throw new BusinessRuleException("Lesson does not belong to this course.");
        }
        if (lesson.getAssignmentTitle() == null || lesson.getAssignmentTitle().isBlank()) {
            throw new BusinessRuleException("This lesson does not have an assignment.");
        }

        boolean hasText = submissionText != null && !submissionText.isBlank();
        boolean hasFile = file != null && !file.isEmpty();
        if (!hasText && !hasFile) {
            throw new BusinessRuleException("Please provide either a written answer or attach a file.");
        }

        AssignmentSubmission submission = submissionRepository
                .findByEnrollmentIdAndLessonId(enrollmentId, lessonId)
                .orElseGet(() -> new AssignmentSubmission(lesson, enrollment, enrollment.getLearner()));

        if (hasText) {
            submission.setSubmissionText(submissionText.trim());
        }
        if (hasFile) {
            FileStorageService.StoredFile stored = fileStorageService.store(file, "assignments");
            submission.setFilePath(stored.storedName());
            submission.setFileName(stored.originalName());
        }

        submission = submissionRepository.save(submission);

        // Update learner activity timestamp (do not regress COMPLETED)
        Instant now = Instant.now();
        if (enrollment.getProgressStatus() == ProgressStatus.NOT_STARTED) {
            enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
            enrollment.setStartedAt(now);
        }
        if (enrollment.getProgressStatus() != ProgressStatus.COMPLETED) {
            enrollment.setLastActivityAt(now);
            enrollmentRepository.save(enrollment);
        }

        return AssignmentSubmissionResponse.from(submission);
    }

    @Transactional(readOnly = true)
    public List<AssignmentSubmissionResponse> getMySubmissions(Long enrollmentId, Long learnerId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));
        if (!enrollment.getLearner().getId().equals(learnerId)) {
            throw new ResourceNotFoundException("Enrollment not found.");
        }
        return submissionRepository.findByEnrollmentId(enrollmentId)
                .stream()
                .map(AssignmentSubmissionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AssignmentSubmissionResponse> getLessonSubmissionsForInstructor(Long lessonId, Long instructorId) {
        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));
        courseService.getOwnedCourse(lesson.getCourse().getId(), instructorId);

        return submissionRepository.findByLessonIdOrderBySubmittedAtDesc(lessonId)
                .stream()
                .map(AssignmentSubmissionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SubmissionDownload getSubmissionFile(Long submissionId, Long userId, Role role) {
        AssignmentSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found."));

        boolean isSubmittingLearner = role == Role.LEARNER && submission.getLearner().getId().equals(userId);
        boolean isCourseOwner = role == Role.INSTRUCTOR
                && submission.getLesson().getCourse().getInstructor().getId().equals(userId);

        if (!isSubmittingLearner && !isCourseOwner) {
            throw new AccessDeniedException("You do not have permission to view this submission.");
        }
        if (submission.getFilePath() == null || submission.getFilePath().isBlank()) {
            throw new ResourceNotFoundException("No file attached to this submission.");
        }

        Resource resource = fileStorageService.loadAsResource("assignments", submission.getFilePath());
        return new SubmissionDownload(resource, submission.getFileName());
    }

    public record SubmissionDownload(Resource resource, String fileName) {}
}
