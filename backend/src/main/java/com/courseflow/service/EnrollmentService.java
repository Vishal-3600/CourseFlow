package com.courseflow.service;

import com.courseflow.dto.*;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ConflictException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    public EnrollmentService(EnrollmentRepository enrollmentRepository,
                             LessonProgressRepository lessonProgressRepository,
                             LessonRepository lessonRepository,
                             CourseRepository courseRepository,
                             UserRepository userRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EnrollmentResponse selfEnroll(Long courseId, Long learnerId) {
        User learner = userRepository.findById(learnerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (learner.getRole() != Role.LEARNER) {
            throw new BusinessRuleException("Only learner accounts can enroll in courses.");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new BusinessRuleException("Can only enroll in published courses.");
        }
        if (enrollmentRepository.existsByLearnerIdAndCourseId(learnerId, courseId)) {
            throw new ConflictException("Already enrolled in this course.");
        }

        Enrollment enrollment = new Enrollment(learner, course);
        Enrollment saved = enrollmentRepository.save(enrollment);
        return toResponse(saved);
    }

    @Transactional
    public EnrollmentResponse instructorEnroll(Long courseId, String learnerEmail, Long instructorId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (!course.getInstructor().getId().equals(instructorId)) {
            throw new ResourceNotFoundException("Course not found or you are not the owner.");
        }
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new BusinessRuleException("Can only enroll learners in published courses.");
        }

        String normalized = learnerEmail.trim().toLowerCase();
        User learner = userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("No learner account found with email: " + normalized));
        if (learner.getRole() != Role.LEARNER) {
            throw new BusinessRuleException("Cannot enroll a non-learner account.");
        }
        if (enrollmentRepository.existsByLearnerIdAndCourseId(learner.getId(), courseId)) {
            throw new ConflictException("Learner is already enrolled in this course.");
        }

        Enrollment enrollment = new Enrollment(learner, course);
        Enrollment saved = enrollmentRepository.save(enrollment);
        return toResponse(saved);
    }

    @Transactional
    public List<BulkEnrollResult> bulkEnroll(Long courseId, List<String> emails, Long instructorId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (!course.getInstructor().getId().equals(instructorId)) {
            throw new ResourceNotFoundException("Course not found or you are not the owner.");
        }
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new BusinessRuleException("Can only enroll learners in published courses.");
        }

        if (emails == null || emails.isEmpty()) {
            return List.of();
        }

        Set<String> processed = new LinkedHashSet<>();
        List<BulkEnrollResult> results = new ArrayList<>();

        for (String rawEmail : emails) {
            String normalized = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
            if (normalized.isEmpty() || !processed.add(normalized)) {
                continue; // skip empty or duplicate entries
            }

            Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalized);
            if (userOpt.isEmpty() || userOpt.get().getRole() != Role.LEARNER) {
                results.add(new BulkEnrollResult(rawEmail.trim(), "UNKNOWN_ADDRESS"));
                continue;
            }

            User learner = userOpt.get();
            if (enrollmentRepository.existsByLearnerIdAndCourseId(learner.getId(), courseId)) {
                results.add(new BulkEnrollResult(rawEmail.trim(), "ALREADY_ENROLLED"));
                continue;
            }

            Enrollment enrollment = new Enrollment(learner, course);
            enrollmentRepository.save(enrollment);
            results.add(new BulkEnrollResult(rawEmail.trim(), "NEWLY_ENROLLED"));
        }

        return results;
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(Long learnerId) {
        return enrollmentRepository.findByLearnerIdOrderByEnrolledAtDesc(learnerId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getCourseEnrollments(Long courseId, Long instructorId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        if (!course.getInstructor().getId().equals(instructorId)) {
            throw new ResourceNotFoundException("Course not found or you are not the owner.");
        }
        return enrollmentRepository.findByCourseIdOrderByEnrolledAtAsc(courseId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public EnrollmentResponse startLesson(Long enrollmentId, Long lessonId, Long learnerId) {
        final Enrollment enrollment = getOwnedEnrollment(enrollmentId, learnerId);
        final Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));

        if (!lesson.getCourse().getId().equals(enrollment.getCourse().getId())) {
            throw new BusinessRuleException("Lesson does not belong to this course.");
        }
        if (enrollment.getProgressStatus() == ProgressStatus.COMPLETED) {
            throw new BusinessRuleException("Cannot record activity on a completed enrollment.");
        }

        Instant now = Instant.now();

        // Create lesson_progress record if it doesn't exist
        lessonProgressRepository.findByEnrollmentIdAndLessonId(enrollmentId, lessonId)
                .orElseGet(() -> lessonProgressRepository.save(new LessonProgress(enrollment, lesson, null)));

        // Transition NOT_STARTED -> IN_PROGRESS
        if (enrollment.getProgressStatus() == ProgressStatus.NOT_STARTED) {
            enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
            enrollment.setStartedAt(now);
        }
        enrollment.setLastActivityAt(now);
        Enrollment saved = enrollmentRepository.save(enrollment);

        return toResponse(saved);
    }

    @Transactional
    public EnrollmentResponse completeLesson(Long enrollmentId, Long lessonId, Long learnerId) {
        final Enrollment enrollment = getOwnedEnrollment(enrollmentId, learnerId);
        final Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));

        if (!lesson.getCourse().getId().equals(enrollment.getCourse().getId())) {
            throw new BusinessRuleException("Lesson does not belong to this course.");
        }
        if (enrollment.getProgressStatus() == ProgressStatus.COMPLETED) {
            throw new BusinessRuleException("Enrollment is already completed.");
        }

        Instant now = Instant.now();

        // Transition NOT_STARTED -> IN_PROGRESS if first activity
        if (enrollment.getProgressStatus() == ProgressStatus.NOT_STARTED) {
            enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
            enrollment.setStartedAt(now);
        }

        // Mark lesson complete
        LessonProgress progress = lessonProgressRepository.findByEnrollmentIdAndLessonId(enrollmentId, lessonId)
                .orElseGet(() -> new LessonProgress(enrollment, lesson, null));
        progress.setWatchedPercent(100);
        if (progress.getCompletedAt() == null) {
            progress.setCompletedAt(now);
        }
        lessonProgressRepository.save(progress);

        enrollment.setLastActivityAt(now);

        // Check if all active lessons are complete
        long activeLessonCount = lessonRepository.countByCourseIdAndDeletedAtIsNull(enrollment.getCourse().getId());
        long completedLessonCount = lessonProgressRepository
                .countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(enrollmentId);

        if (activeLessonCount > 0 && completedLessonCount >= activeLessonCount) {
            enrollment.setProgressStatus(ProgressStatus.COMPLETED);
            enrollment.setCompletedAt(now);
        }

        Enrollment saved = enrollmentRepository.save(enrollment);
        return toResponse(saved);
    }

    @Transactional
    public EnrollmentResponse recordWatchProgress(Long enrollmentId, Long lessonId, int watchedPercent, Long learnerId) {
        final Enrollment enrollment = getOwnedEnrollment(enrollmentId, learnerId);
        final Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));

        if (!lesson.getCourse().getId().equals(enrollment.getCourse().getId())) {
            throw new BusinessRuleException("Lesson does not belong to this course.");
        }

        int clamped = Math.max(0, Math.min(100, watchedPercent));
        if (enrollment.getProgressStatus() == ProgressStatus.COMPLETED) {
            return toResponse(enrollment);
        }

        Instant now = Instant.now();
        if (enrollment.getProgressStatus() == ProgressStatus.NOT_STARTED) {
            enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
            enrollment.setStartedAt(now);
        }
        enrollment.setLastActivityAt(now);

        LessonProgress progress = lessonProgressRepository.findByEnrollmentIdAndLessonId(enrollmentId, lessonId)
                .orElseGet(() -> new LessonProgress(enrollment, lesson, null));
        int nextPercent = Math.max(progress.getWatchedPercent(), clamped);
        progress.setWatchedPercent(nextPercent);

        if (nextPercent >= 100 && progress.getCompletedAt() == null) {
            progress.setCompletedAt(now);
        }
        lessonProgressRepository.save(progress);

        if (nextPercent >= 100) {
            long activeLessonCount = lessonRepository.countByCourseIdAndDeletedAtIsNull(enrollment.getCourse().getId());
            long completedLessonCount = lessonProgressRepository
                    .countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(enrollmentId);
            if (activeLessonCount > 0 && completedLessonCount >= activeLessonCount) {
                enrollment.setProgressStatus(ProgressStatus.COMPLETED);
                enrollment.setCompletedAt(now);
            }
        }

        Enrollment saved = enrollmentRepository.save(enrollment);
        return toResponse(saved);
    }

    private Enrollment getOwnedEnrollment(Long enrollmentId, Long learnerId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));
        if (!enrollment.getLearner().getId().equals(learnerId)) {
            throw new ResourceNotFoundException("Enrollment not found.");
        }
        return enrollment;
    }

    private EnrollmentResponse toResponse(Enrollment enrollment) {
        long totalLessons = lessonRepository.countByCourseIdAndDeletedAtIsNull(enrollment.getCourse().getId());
        List<LessonProgress> progressList = lessonProgressRepository.findByEnrollmentId(enrollment.getId());
        List<Long> completedLessonIds = progressList.stream()
                .filter(lp -> lp.getCompletedAt() != null && lp.getLesson().getDeletedAt() == null)
                .map(lp -> lp.getLesson().getId())
                .toList();
        Map<Long, Integer> watchMap = progressList.stream()
                .filter(lp -> lp.getLesson().getDeletedAt() == null)
                .collect(Collectors.toMap(
                        lp -> lp.getLesson().getId(),
                        lp -> lp.getCompletedAt() != null ? 100 : lp.getWatchedPercent(),
                        Math::max
                ));
        long completedLessons = completedLessonIds.isEmpty()
                ? lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(enrollment.getId())
                : completedLessonIds.size();
        return EnrollmentResponse.from(enrollment, completedLessons, totalLessons, completedLessonIds, watchMap);
    }
}
