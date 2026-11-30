package com.courseflow.service;

import com.courseflow.dto.CourseEnrollmentCountResponse;
import com.courseflow.dto.DashboardSummaryResponse;
import com.courseflow.dto.ProgressBreakdownResponse;
import com.courseflow.dto.WeeklyCompletionResponse;
import com.courseflow.entity.CourseStatus;
import com.courseflow.entity.ProgressStatus;
import com.courseflow.entity.Role;
import com.courseflow.repository.CourseRepository;
import com.courseflow.repository.EnrollmentRepository;
import com.courseflow.repository.LessonProgressRepository;
import com.courseflow.repository.LessonRepository;
import com.courseflow.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private LessonProgressRepository lessonProgressRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void getSummary_computesUtcMonthBoundariesAndMetrics() {
        Clock fixedClock = Clock.fixed(Instant.parse("2026-05-18T14:30:00Z"), ZoneOffset.UTC);
        Instant expectedStart = Instant.parse("2026-05-01T00:00:00Z");
        Instant expectedEnd = Instant.parse("2026-06-01T00:00:00Z");

        when(userRepository.countByRole(Role.LEARNER)).thenReturn(25L);
        when(courseRepository.countByInstructorIdAndStatus(1L, CourseStatus.PUBLISHED)).thenReturn(4L);
        when(enrollmentRepository.countCompletionsBetween(1L, expectedStart, expectedEnd)).thenReturn(9L);
        when(enrollmentRepository.countByCourseInstructorIdAndProgressStatus(1L, ProgressStatus.IN_PROGRESS))
                .thenReturn(11L);

        DashboardSummaryResponse summary = dashboardService.getSummary(1L, fixedClock);

        assertEquals(25L, summary.getTotalLearners());
        assertEquals(4L, summary.getPublishedCourses());
        assertEquals(9L, summary.getCompletionsThisMonth());
        assertEquals(11L, summary.getInProgressLearners());
    }

    @Test
    void getEnrollmentsByCourse_mapsAggregates() {
        when(enrollmentRepository.countEnrollmentsGroupedByCourse(1L))
                .thenReturn(List.of(
                        new Object[]{10L, "Java Basics", 15L},
                        new Object[]{11L, "Spring Boot", 8L}
                ));

        List<CourseEnrollmentCountResponse> result = dashboardService.getEnrollmentsByCourse(1L);

        assertEquals(2, result.size());
        assertEquals(10L, result.get(0).getCourseId());
        assertEquals("Java Basics", result.get(0).getCourseTitle());
        assertEquals(15L, result.get(0).getEnrollmentCount());
    }

    @Test
    void getProgressBreakdown_handlesMissingStatusesAsZero() {
        when(enrollmentRepository.countEnrollmentsGroupedByProgressStatus(1L))
                .thenReturn(List.of(
                        new Object[]{ProgressStatus.IN_PROGRESS, 7L},
                        new Object[]{ProgressStatus.COMPLETED, 3L}
                ));

        ProgressBreakdownResponse breakdown = dashboardService.getProgressBreakdown(1L);

        assertEquals(0L, breakdown.getNotStarted());
        assertEquals(7L, breakdown.getInProgress());
        assertEquals(3L, breakdown.getCompleted());
    }

    @Test
    void getCompletionsEightWeeks_bucketsIntoEightMondayWeeks() {
        // 2026-05-20 is a Wednesday; current week Monday is 2026-05-18
        // 7 weeks prior Monday is 2026-03-30
        Clock fixedClock = Clock.fixed(Instant.parse("2026-05-20T10:00:00Z"), ZoneOffset.UTC);
        Instant expectedSince = Instant.parse("2026-03-30T00:00:00Z");

        when(enrollmentRepository.findCompletedAtSince(1L, expectedSince))
                .thenReturn(List.of(
                        Instant.parse("2026-03-30T08:00:00Z"), // week 0 (2026-03-30)
                        Instant.parse("2026-04-02T23:59:59Z"), // week 0 (2026-03-30)
                        Instant.parse("2026-05-18T00:00:00Z")  // week 7 (2026-05-18)
                ));

        List<WeeklyCompletionResponse> weeks = dashboardService.getCompletionsEightWeeks(1L, fixedClock);

        assertEquals(8, weeks.size());
        assertEquals("2026-03-30", weeks.get(0).getWeekStart());
        assertEquals(2L, weeks.get(0).getCompletions());
        assertEquals(0L, weeks.get(1).getCompletions());
        assertEquals("2026-05-18", weeks.get(7).getWeekStart());
        assertEquals(1L, weeks.get(7).getCompletions());
    }
}
