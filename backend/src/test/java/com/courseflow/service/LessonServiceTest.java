package com.courseflow.service;

import com.courseflow.dto.LessonRequest;
import com.courseflow.dto.LessonResponse;
import com.courseflow.dto.ReorderRequest;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.CourseActivityLogRepository;
import com.courseflow.repository.CourseRepository;
import com.courseflow.repository.LessonRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LessonServiceTest {

    @Mock private LessonRepository lessonRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private CourseService courseService;
    @Mock private CourseActivityLogRepository activityLogRepository;

    @InjectMocks
    private LessonService lessonService;

    private User instructor;
    private Course course;
    private Lesson lesson1;
    private Lesson lesson2;

    @BeforeEach
    void setUp() {
        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        course = new Course(instructor, "Java Basics", "Learn Java", "Programming");
        course.setId(10L);
        course.setCreatedAt(Instant.now());
        course.setUpdatedAt(Instant.now());

        lesson1 = new Lesson(course, "Introduction", "Welcome content", 1);
        lesson1.setId(100L);
        lesson1.setCreatedAt(Instant.now());
        lesson1.setUpdatedAt(Instant.now());

        lesson2 = new Lesson(course, "Variables", "Variables content", 2);
        lesson2.setId(101L);
        lesson2.setCreatedAt(Instant.now());
        lesson2.setUpdatedAt(Instant.now());
    }

    @Test
    void createLesson_success() {
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.countByCourseIdAndDeletedAtIsNull(10L)).thenReturn(2L);
        when(lessonRepository.save(any(Lesson.class))).thenAnswer(inv -> {
            Lesson l = inv.getArgument(0);
            l.setId(102L);
            l.setCreatedAt(Instant.now());
            l.setUpdatedAt(Instant.now());
            return l;
        });
        when(activityLogRepository.save(any())).thenReturn(null);

        LessonResponse response = lessonService.createLesson(10L,
                new LessonRequest("Loops", "Loops content"), 1L);

        assertNotNull(response);
        assertEquals("Loops", response.getTitle());
        assertEquals(3, response.getPosition()); // should be count+1 = 3
    }

    @Test
    void updateLesson_success() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.save(any(Lesson.class))).thenAnswer(inv -> inv.getArgument(0));
        when(activityLogRepository.save(any())).thenReturn(null);

        LessonResponse response = lessonService.updateLesson(100L,
                new LessonRequest("Updated Title", "Updated content"), 1L);

        assertEquals("Updated Title", response.getTitle());
    }

    @Test
    void updateLesson_notFound_throws() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> lessonService.updateLesson(999L, new LessonRequest("T", "C"), 1L));
    }

    @Test
    void reorderLessons_success() {
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(10L))
                .thenReturn(Arrays.asList(lesson1, lesson2));
        when(lessonRepository.saveAll(anyCollection())).thenReturn(List.of());
        when(activityLogRepository.save(any())).thenReturn(null);

        // Reverse order: lesson2 first, lesson1 second
        lessonService.reorderLessons(10L, new ReorderRequest(List.of(101L, 100L)), 1L);

        assertEquals(2, lesson1.getPosition());
        assertEquals(1, lesson2.getPosition());
    }

    @Test
    void reorderLessons_missingIds_throwsBusinessRule() {
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(10L))
                .thenReturn(Arrays.asList(lesson1, lesson2));

        // Only provide one ID when there are two active lessons
        assertThrows(BusinessRuleException.class,
                () -> lessonService.reorderLessons(10L, new ReorderRequest(List.of(100L)), 1L));
    }

    @Test
    void reorderLessons_duplicateIds_throwsBusinessRule() {
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(10L))
                .thenReturn(Arrays.asList(lesson1, lesson2));

        assertThrows(BusinessRuleException.class,
                () -> lessonService.reorderLessons(10L, new ReorderRequest(List.of(100L, 100L)), 1L));
    }

    @Test
    void softDeleteLesson_success() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(lesson1));
        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(lessonRepository.save(any(Lesson.class))).thenAnswer(inv -> inv.getArgument(0));
        when(activityLogRepository.save(any())).thenReturn(null);

        lessonService.softDeleteLesson(100L, 1L);

        assertNotNull(lesson1.getDeletedAt());
        assertTrue(lesson1.isDeleted());
    }

    @Test
    void softDeleteLesson_notFound_throws() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> lessonService.softDeleteLesson(999L, 1L));
    }

    @Test
    void getLessons_returnsList() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        doNothing().when(courseService).validateCourseVisibility(course, 1L, Role.INSTRUCTOR);
        when(lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(10L))
                .thenReturn(List.of(lesson1, lesson2));

        List<LessonResponse> lessons = lessonService.getLessons(10L, 1L, Role.INSTRUCTOR);

        assertEquals(2, lessons.size());
        assertEquals("Introduction", lessons.get(0).getTitle());
        assertEquals("Variables", lessons.get(1).getTitle());
    }
}
