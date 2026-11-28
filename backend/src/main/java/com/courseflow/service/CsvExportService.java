package com.courseflow.service;

import com.courseflow.entity.Course;
import com.courseflow.entity.Enrollment;
import com.courseflow.repository.EnrollmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class CsvExportService {

    private final CourseService courseService;
    private final EnrollmentRepository enrollmentRepository;

    public CsvExportService(CourseService courseService, EnrollmentRepository enrollmentRepository) {
        this.courseService = courseService;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    public String exportCourseProgressCsv(Long courseId, Long instructorId) {
        Course course = courseService.getOwnedCourse(courseId, instructorId);
        List<Enrollment> enrollments = enrollmentRepository.findByCourseIdOrderByEnrolledAtAsc(courseId);

        StringBuilder sb = new StringBuilder();
        sb.append("Learner Name,Email,Course Title,Progress Status,Enrolled At,Last Activity At,Completed At\n");

        for (Enrollment e : enrollments) {
            sb.append(escapeCsv(e.getLearner().getName())).append(',');
            sb.append(escapeCsv(e.getLearner().getEmail())).append(',');
            sb.append(escapeCsv(course.getTitle())).append(',');
            sb.append(escapeCsv(e.getProgressStatus().name())).append(',');
            sb.append(escapeCsv(formatInstant(e.getEnrolledAt()))).append(',');
            sb.append(escapeCsv(formatInstant(e.getLastActivityAt()))).append(',');
            sb.append(escapeCsv(formatInstant(e.getCompletedAt()))).append('\n');
        }

        return sb.toString();
    }

    static String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        boolean needsQuotes = value.contains(",") || value.contains("\"")
                || value.contains("\n") || value.contains("\r");
        if (!needsQuotes) {
            return value;
        }
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private String formatInstant(Instant instant) {
        return instant == null ? "" : instant.toString();
    }
}
