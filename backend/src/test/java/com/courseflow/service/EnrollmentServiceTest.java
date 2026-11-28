package com.courseflow.service;

import com.courseflow.dto.BulkEnrollResult;
import com.courseflow.dto.EnrollmentResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ConflictException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EnrollmentServiceTest {

    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private LessonProgressRepository lessonProgressRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private EnrollmentService enrollmentService;

    private User instructor;
    private User learner;
    private Course publishedCourse;
    private Course draftCourse;
    private Enrollment enrollment;
    private Lesson lesson1;
    private Lesson lesson2;

    @BeforeEach
    void setUp() {
        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        learner = new User("Alice", "alice@example.com", "hash", Role.LEARNER);
        learner.setId(2L);

        publishedCourse = new Course(instructor, "Java Basics", "Learn Java", "Programming");
        publishedCourse.setId(10L);
        publishedCourse.setStatus(CourseStatus.PUBLISHED);
        publishedCourse.setCreatedAt(Instant.now());
        publishedCourse.setUpdatedAt(Instant.now());

        draftCourse = new Course(instructor, "Draft Course", "Desc", "Cat");
        draftCourse.setId(11L);
        draftCourse.setCreatedAt(Instant.now());
        draftCourse.setUpdatedAt(Instant.now());

        enrollment = new Enrollment(learner, publishedCourse);
        enrollment.setId(50L);
        enrollment.setEnrolledAt(Instant.now());

        lesson1 = new Lesson(publishedCourse, "Lesson 1", "Content 1", 1);
        lesson1.setId(100L);
        lesson1.setCreatedAt(Instant.now());
        lesson1.setUpdatedAt(Instant.now());

        lesson2 = new Lesson(publishedCourse, "Lesson 2", "Content 2", 2);
        lesson2.setId(101L);
        lesson2.setCreatedAt(Instant.now());
        lesson2.setUpdatedAt(Instant.now());
    }

    @Test
    void selfEnroll_success() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(learner));
        when(courseRepository.findById(10L)).thenReturn(Optional.of(publishedCourse));
        when(enrollmentRepository.existsByLearnerIdAndCourseId(2L, 10L)).thenReturn(false);
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> {
            Enrollment e = inv.getArgument(0);
            e.setId(50L);
            e.setEnrolledAt(Instant.now());
            return e;
        });
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(2L);
        when(lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(50L)).thenReturn(0L);

        EnrollmentResponse response = enrollmentService.selfEnroll(10L, 2L);

        assertNotNull(response);
        assertEquals(ProgressStatus.NOT_STARTED, response.getProgressStatus());
        assertEquals(10L, response.getCourseId());
    }

    @Test
    void selfEnroll_draftCourse_throwsBusinessRule() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(learner));
        when(courseRepository.findById(11L)).thenReturn(Optional.of(draftCourse));

        assertThrows(BusinessRuleException.class,
                () -> enrollmentService.selfEnroll(11L, 2L));
    }

    @Test
    void selfEnroll_alreadyEnrolled_throwsConflict() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(learner));
        when(courseRepository.findById(10L)).thenReturn(Optional.of(publishedCourse));
        when(enrollmentRepository.existsByLearnerIdAndCourseId(2L, 10L)).thenReturn(true);

        assertThrows(ConflictException.class,
                () -> enrollmentService.selfEnroll(10L, 2L));
    }

    @Test
    void selfEnroll_instructorAccount_throwsBusinessRule() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(instructor));

        assertThrows(BusinessRuleException.class,
                () -> enrollmentService.selfEnroll(10L, 1L));
    }

    @Test
    void startLesson_transitionsToInProgress() {
        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));
        when(lessonProgressRepository.findByEnrollmentIdAndLessonId(50L, 100L))
                .thenReturn(Optional.empty());
        when(lessonProgressRepository.save(any(LessonProgress.class))).thenAnswer(inv -> inv.getArgument(0));
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(2L);
        when(lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(50L)).thenReturn(0L);

        EnrollmentResponse response = enrollmentService.startLesson(50L, 100L, 2L);

        assertEquals(ProgressStatus.IN_PROGRESS, response.getProgressStatus());
        assertNotNull(enrollment.getStartedAt());
    }

    @Test
    void completeLesson_allDone_autoCompletes() {
        enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
        enrollment.setStartedAt(Instant.now());

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));
        when(lessonProgressRepository.findByEnrollmentIdAndLessonId(50L, 100L))
                .thenReturn(Optional.of(new LessonProgress(enrollment, lesson1, null)));
        when(lessonProgressRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));
        // 1 active lesson, and after completing it, 1 completed = auto-complete
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(1L);
        when(lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(50L)).thenReturn(1L);

        EnrollmentResponse response = enrollmentService.completeLesson(50L, 100L, 2L);

        assertEquals(ProgressStatus.COMPLETED, response.getProgressStatus());
        assertNotNull(enrollment.getCompletedAt());
    }

    @Test
    void completeLesson_notAllDone_staysInProgress() {
        enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
        enrollment.setStartedAt(Instant.now());

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));
        when(lessonProgressRepository.findByEnrollmentIdAndLessonId(50L, 100L))
                .thenReturn(Optional.of(new LessonProgress(enrollment, lesson1, null)));
        when(lessonProgressRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));
        // 2 active lessons, only 1 completed
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(2L);
        when(lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(50L)).thenReturn(1L);

        EnrollmentResponse response = enrollmentService.completeLesson(50L, 100L, 2L);

        assertEquals(ProgressStatus.IN_PROGRESS, response.getProgressStatus());
        assertNull(enrollment.getCompletedAt());
    }

    @Test
    void completeLesson_alreadyCompleted_throwsBusinessRule() {
        enrollment.setProgressStatus(ProgressStatus.COMPLETED);
        enrollment.setCompletedAt(Instant.now());

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));

        assertThrows(BusinessRuleException.class,
                () -> enrollmentService.completeLesson(50L, 100L, 2L));
    }

    @Test
    void startLesson_wrongCourse_throwsBusinessRule() {
        Course otherCourse = new Course(instructor, "Other", "Desc", "Cat");
        otherCourse.setId(99L);
        Lesson otherLesson = new Lesson(otherCourse, "Other Lesson", "Content", 1);
        otherLesson.setId(200L);
        otherLesson.setCreatedAt(Instant.now());
        otherLesson.setUpdatedAt(Instant.now());

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(enrollment));
        when(lessonRepository.findByIdAndDeletedAtIsNull(200L)).thenReturn(Optional.of(otherLesson));

        assertThrows(BusinessRuleException.class,
                () -> enrollmentService.startLesson(50L, 200L, 2L));
    }

    @Test
    void bulkEnroll_mixedResults() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(publishedCourse));

        User learner2 = new User("Bob", "bob@example.com", "hash", Role.LEARNER);
        learner2.setId(3L);

        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(learner));
        when(userRepository.findByEmailIgnoreCase("bob@example.com")).thenReturn(Optional.of(learner2));
        when(userRepository.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());

        when(enrollmentRepository.existsByLearnerIdAndCourseId(2L, 10L)).thenReturn(true); // alice already enrolled
        when(enrollmentRepository.existsByLearnerIdAndCourseId(3L, 10L)).thenReturn(false); // bob not enrolled
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));

        List<BulkEnrollResult> results = enrollmentService.bulkEnroll(10L,
                List.of("alice@example.com", "bob@example.com", "unknown@example.com"), 1L);

        assertEquals(3, results.size());
        assertEquals("ALREADY_ENROLLED", results.get(0).getStatus());
        assertEquals("NEWLY_ENROLLED", results.get(1).getStatus());
        assertEquals("UNKNOWN_ADDRESS", results.get(2).getStatus());
    }

    @Test
    void instructorEnroll_success() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(publishedCourse));
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(learner));
        when(enrollmentRepository.existsByLearnerIdAndCourseId(2L, 10L)).thenReturn(false);
        when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> {
            Enrollment e = inv.getArgument(0);
            e.setId(51L);
            e.setEnrolledAt(Instant.now());
            return e;
        });
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(2L);
        when(lessonProgressRepository.countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(51L)).thenReturn(0L);

        EnrollmentResponse response = enrollmentService.instructorEnroll(10L, "alice@example.com", 1L);

        assertNotNull(response);
        assertEquals(ProgressStatus.NOT_STARTED, response.getProgressStatus());
    }

    @Test
    void instructorEnroll_notOwner_throwsNotFound() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(publishedCourse));

        assertThrows(ResourceNotFoundException.class,
                () -> enrollmentService.instructorEnroll(10L, "alice@example.com", 999L));
    }
}
