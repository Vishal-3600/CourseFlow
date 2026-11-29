package com.courseflow.service;

import com.courseflow.dto.AssignmentSubmissionResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.AssignmentSubmissionRepository;
import com.courseflow.repository.EnrollmentRepository;
import com.courseflow.repository.LessonRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssignmentServiceTest {

    @Mock private AssignmentSubmissionRepository submissionRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private CourseService courseService;
    @Mock private FileStorageService fileStorageService;

    @InjectMocks
    private AssignmentService assignmentService;

    private User instructor;
    private User otherInstructor;
    private User learner;
    private User otherLearner;
    private Course course;
    private Lesson lesson;
    private Enrollment enrollment;

    @BeforeEach
    void setUp() {
        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        otherInstructor = new User("Dr. Jones", "jones@example.com", "hash", Role.INSTRUCTOR);
        otherInstructor.setId(9L);

        learner = new User("Alice", "alice@example.com", "hash", Role.LEARNER);
        learner.setId(2L);

        otherLearner = new User("Bob", "bob@example.com", "hash", Role.LEARNER);
        otherLearner.setId(3L);

        course = new Course(instructor, "Security 101", "Desc", "Security");
        course.setId(10L);

        lesson = new Lesson(course, "Zero Trust", "Content", 1);
        lesson.setId(100L);
        lesson.setAssignmentTitle("Architecture Diagram");
        lesson.setAssignmentDescription("Upload your Zero Trust architecture PDF.");

        enrollment = new Enrollment(learner, course);
        enrollment.setId(50L);
        enrollment.setProgressStatus(ProgressStatus.NOT_STARTED);
    }

    @Test
    void submitAssignment_withFileAndText_succeeds() {
        MockMultipartFile file = new MockMultipartFile("file", "answer.pdf", "application/pdf", "pdf-bytes".getBytes());

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson));
        when(submissionRepository.findByEnrollmentIdAndLessonId(50L, 100L)).thenReturn(Optional.empty());
        when(fileStorageService.store(file, "assignments"))
                .thenReturn(new FileStorageService.StoredFile("uuid_answer.pdf", "answer.pdf", "/api/files/assignments/uuid_answer.pdf"));
        when(submissionRepository.save(any(AssignmentSubmission.class))).thenAnswer(inv -> {
            AssignmentSubmission s = inv.getArgument(0);
            s.setId(500L);
            s.setSubmittedAt(Instant.now());
            s.setUpdatedAt(Instant.now());
            return s;
        });

        AssignmentSubmissionResponse res = assignmentService.submitAssignment(50L, 100L, 2L, "Here is my work", file);

        assertEquals("Here is my work", res.getSubmissionText());
        assertEquals("answer.pdf", res.getFileName());
        assertTrue(res.isHasFile());
        assertEquals(ProgressStatus.IN_PROGRESS, enrollment.getProgressStatus());
    }

    @Test
    void submitAssignment_emptyPayload_throwsBusinessRule() {
        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson));

        assertThrows(BusinessRuleException.class,
                () -> assignmentService.submitAssignment(50L, 100L, 2L, "   ", null));
    }

    @Test
    void getLessonSubmissionsForInstructor_onlyCourseOwner() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson));
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);

        AssignmentSubmission s = new AssignmentSubmission(lesson, enrollment, learner);
        s.setId(500L);
        s.setSubmissionText("Done");
        s.setSubmittedAt(Instant.now());
        s.setUpdatedAt(Instant.now());

        when(submissionRepository.findByLessonIdOrderBySubmittedAtDesc(100L)).thenReturn(List.of(s));

        List<AssignmentSubmissionResponse> list = assignmentService.getLessonSubmissionsForInstructor(100L, 1L);
        assertEquals(1, list.size());
        assertEquals("Alice", list.get(0).getLearnerName());
    }

    @Test
    void getLessonSubmissionsForInstructor_wrongInstructor_throws() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson));
        when(courseService.getOwnedCourse(10L, 9L)).thenThrow(new ResourceNotFoundException("Not owner"));

        assertThrows(ResourceNotFoundException.class,
                () -> assignmentService.getLessonSubmissionsForInstructor(100L, 9L));
    }

    @Test
    void getSubmissionFile_otherLearnerBlocked() {
        AssignmentSubmission s = new AssignmentSubmission(lesson, enrollment, learner);
        s.setId(500L);
        s.setFilePath("uuid_answer.pdf");
        s.setFileName("answer.pdf");

        when(submissionRepository.findById(500L)).thenReturn(Optional.of(s));

        assertThrows(AccessDeniedException.class,
                () -> assignmentService.getSubmissionFile(500L, 3L, Role.LEARNER));
    }
}
