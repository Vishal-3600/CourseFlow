package com.courseflow;

import com.courseflow.entity.*;
import com.courseflow.repository.CourseActivityLogRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.time.Instant;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.*;

class EntityModelTest {

    @Test
    void enumsMatchPrdValues() {
        assertEquals(3, Role.values().length);
        assertNotNull(Role.valueOf("ADMIN"));
        assertNotNull(Role.valueOf("INSTRUCTOR"));
        assertNotNull(Role.valueOf("LEARNER"));

        assertEquals(3, CourseStatus.values().length);
        assertNotNull(CourseStatus.valueOf("DRAFT"));
        assertNotNull(CourseStatus.valueOf("PUBLISHED"));
        assertNotNull(CourseStatus.valueOf("ARCHIVED"));

        assertEquals(3, ProgressStatus.values().length);
        assertNotNull(ProgressStatus.valueOf("NOT_STARTED"));
        assertNotNull(ProgressStatus.valueOf("IN_PROGRESS"));
        assertNotNull(ProgressStatus.valueOf("COMPLETED"));
    }

    @Test
    void courseAndEnrollmentDefaultStates() {
        User instructor = new User("Jane Doe", "jane@company.com", "hash", Role.INSTRUCTOR);
        Course course = new Course(instructor, "Java 21", "Modern Java", "Engineering");
        assertEquals(CourseStatus.DRAFT, course.getStatus());

        User learner = new User("John Smith", "john@company.com", "hash", Role.LEARNER);
        Enrollment enrollment = new Enrollment(learner, course);
        assertEquals(ProgressStatus.NOT_STARTED, enrollment.getProgressStatus());
    }

    @Test
    void lessonSoftDeleteTracksDeletedAt() {
        Course course = new Course();
        Lesson lesson = new Lesson(course, "Intro", "Content", 1);
        assertFalse(lesson.isDeleted());

        lesson.setDeletedAt(Instant.now());
        assertTrue(lesson.isDeleted());
    }

    @Test
    void activityLogRepositoryExposesNoDeleteMethods() {
        Method[] methods = CourseActivityLogRepository.class.getMethods();
        boolean hasDeleteMethod = Arrays.stream(methods)
                .anyMatch(m -> m.getName().toLowerCase().contains("delete"));
        assertFalse(hasDeleteMethod, "CourseActivityLogRepository must not expose delete methods");
    }
}
