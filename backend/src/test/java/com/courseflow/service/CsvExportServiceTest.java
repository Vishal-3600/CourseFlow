package com.courseflow.service;

import com.courseflow.entity.*;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.EnrollmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CsvExportServiceTest {

    @Mock private CourseService courseService;
    @Mock private EnrollmentRepository enrollmentRepository;

    @InjectMocks
    private CsvExportService csvExportService;

    @Test
    void exportCourseProgressCsv_escapesCommasQuotesAndNewlines() {
        User instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        Course course = new Course(instructor, "Java, \"Core\" Edition", "Desc", "Engineering");
        course.setId(10L);

        User learner = new User("Alice, \"A\"", "alice@example.com", "hash", Role.LEARNER);
        learner.setId(2L);

        Enrollment enrollment = new Enrollment(learner, course);
        enrollment.setId(50L);
        enrollment.setProgressStatus(ProgressStatus.IN_PROGRESS);
        enrollment.setEnrolledAt(Instant.parse("2026-01-10T10:00:00Z"));
        enrollment.setLastActivityAt(Instant.parse("2026-01-12T12:00:00Z"));

        when(courseService.getOwnedCourse(10L, 1L)).thenReturn(course);
        when(enrollmentRepository.findByCourseIdOrderByEnrolledAtAsc(10L)).thenReturn(List.of(enrollment));

        String csv = csvExportService.exportCourseProgressCsv(10L, 1L);
        String[] lines = csv.split("\n");

        assertEquals(2, lines.length);
        assertEquals("Learner Name,Email,Course Title,Progress Status,Enrolled At,Last Activity At,Completed At", lines[0]);
        assertEquals("\"Alice, \"\"A\"\"\",alice@example.com,\"Java, \"\"Core\"\" Edition\",IN_PROGRESS,2026-01-10T10:00:00Z,2026-01-12T12:00:00Z,", lines[1]);
    }

    @Test
    void exportCourseProgressCsv_escapesNewlinesInFields() {
        assertEquals("\"Line1\nLine2\"", CsvExportService.escapeCsv("Line1\nLine2"));
        assertEquals("\"Line1\r\nLine2\"", CsvExportService.escapeCsv("Line1\r\nLine2"));
        assertEquals("plain", CsvExportService.escapeCsv("plain"));
        assertEquals("", CsvExportService.escapeCsv(null));
    }

    @Test
    void exportCourseProgressCsv_wrongOwner_throwsNotFound() {
        when(courseService.getOwnedCourse(10L, 999L))
                .thenThrow(new ResourceNotFoundException("Course not found or you are not the owner."));

        assertThrows(ResourceNotFoundException.class,
                () -> csvExportService.exportCourseProgressCsv(10L, 999L));
    }
}
