package com.courseflow.service;

import com.courseflow.dto.CourseRequest;
import com.courseflow.dto.CourseResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {

    @Mock private CourseRepository courseRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private CourseActivityLogRepository activityLogRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private CourseService courseService;

    private User instructor;
    private User learner;
    private Course draftCourse;

    @BeforeEach
    void setUp() {
        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        learner = new User("Alice", "alice@example.com", "hash", Role.LEARNER);
        learner.setId(2L);

        draftCourse = new Course(instructor, "Java Basics", "Learn Java", "Programming");
        draftCourse.setId(10L);
        draftCourse.setCreatedAt(Instant.now());
        draftCourse.setUpdatedAt(Instant.now());
    }

    @Test
    void createCourse_success() {
        CourseRequest request = new CourseRequest("Java Basics", "Learn Java", "Programming");
        when(userRepository.findById(1L)).thenReturn(Optional.of(instructor));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> {
            Course c = inv.getArgument(0);
            c.setId(10L);
            c.setCreatedAt(Instant.now());
            c.setUpdatedAt(Instant.now());
            return c;
        });
        when(activityLogRepository.save(any())).thenReturn(null);
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(0L);
        when(enrollmentRepository.countByCourseId(10L)).thenReturn(0L);

        CourseResponse response = courseService.createCourse(request, 1L);

        assertNotNull(response);
        assertEquals("Java Basics", response.getTitle());
        assertEquals("Programming", response.getCategory());
        assertEquals(CourseStatus.DRAFT, response.getStatus());
        verify(courseRepository).save(any(Course.class));
        verify(activityLogRepository).save(any(CourseActivityLog.class));
    }

    @Test
    void createCourse_byLearner_throwsAccessDenied() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(learner));
        CourseRequest request = new CourseRequest("Test", "Desc", "Cat");

        assertThrows(AccessDeniedException.class,
                () -> courseService.createCourse(request, 2L));
    }

    @Test
    void publishCourse_withLessons_success() {
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(3L);
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));
        when(activityLogRepository.save(any())).thenReturn(null);
        when(enrollmentRepository.countByCourseId(10L)).thenReturn(0L);

        CourseResponse response = courseService.publishCourse(10L, 1L);

        assertEquals(CourseStatus.PUBLISHED, response.getStatus());
    }

    @Test
    void publishCourse_noLessons_throwsBusinessRule() {
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(0L);

        assertThrows(BusinessRuleException.class,
                () -> courseService.publishCourse(10L, 1L));
    }

    @Test
    void publishCourse_alreadyPublished_throwsBusinessRule() {
        draftCourse.setStatus(CourseStatus.PUBLISHED);
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));

        assertThrows(BusinessRuleException.class,
                () -> courseService.publishCourse(10L, 1L));
    }

    @Test
    void archiveCourse_onlyPublished() {
        draftCourse.setStatus(CourseStatus.PUBLISHED);
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));
        when(activityLogRepository.save(any())).thenReturn(null);
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(1L);
        when(enrollmentRepository.countByCourseId(10L)).thenReturn(0L);

        CourseResponse response = courseService.archiveCourse(10L, 1L);
        assertEquals(CourseStatus.ARCHIVED, response.getStatus());
    }

    @Test
    void archiveCourse_draft_throwsBusinessRule() {
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));

        assertThrows(BusinessRuleException.class,
                () -> courseService.archiveCourse(10L, 1L));
    }

    @Test
    void restoreCourse_onlyArchived() {
        draftCourse.setStatus(CourseStatus.ARCHIVED);
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));
        when(activityLogRepository.save(any())).thenReturn(null);
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(1L);
        when(enrollmentRepository.countByCourseId(10L)).thenReturn(0L);

        CourseResponse response = courseService.restoreCourse(10L, 1L);
        assertEquals(CourseStatus.PUBLISHED, response.getStatus());
    }

    @Test
    void restoreCourse_draft_throwsBusinessRule() {
        when(courseRepository.findByIdAndInstructorId(10L, 1L)).thenReturn(Optional.of(draftCourse));

        assertThrows(BusinessRuleException.class,
                () -> courseService.restoreCourse(10L, 1L));
    }

    @Test
    void getCourse_notFound_throws() {
        when(courseRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> courseService.getCourse(999L, 1L, Role.INSTRUCTOR));
    }

    @Test
    void getCourse_draftByLearner_throwsNotFound() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(draftCourse));

        assertThrows(ResourceNotFoundException.class,
                () -> courseService.getCourse(10L, 2L, Role.LEARNER));
    }

    @Test
    void getOwnedCourse_notOwned_throws() {
        when(courseRepository.findByIdAndInstructorId(10L, 999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> courseService.getOwnedCourse(10L, 999L));
    }
}
