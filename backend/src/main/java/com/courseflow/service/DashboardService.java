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
import com.courseflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

/**
 * Instructor dashboard analytics service.
 * All date windows are computed in UTC against stored UTC timestamps.
 * Total learners is global across the single-tenant platform.
 */
@Service
public class DashboardService {

    private static final DateTimeFormatter WEEK_LABEL_FMT = DateTimeFormatter.ofPattern("MMM dd");

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public DashboardService(UserRepository userRepository,
                            CourseRepository courseRepository,
                            EnrollmentRepository enrollmentRepository) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(Long instructorId) {
        return getSummary(instructorId, Clock.systemUTC());
    }

    DashboardSummaryResponse getSummary(Long instructorId, Clock clock) {
        long totalLearners = userRepository.countByRole(Role.LEARNER);
        long publishedCourses = courseRepository.countByInstructorIdAndStatus(instructorId, CourseStatus.PUBLISHED);

        LocalDate todayUtc = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        Instant monthStart = todayUtc.withDayOfMonth(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant nextMonthStart = todayUtc.withDayOfMonth(1).plusMonths(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        long completionsThisMonth = enrollmentRepository.countCompletionsBetween(instructorId, monthStart, nextMonthStart);
        long inProgressLearners = enrollmentRepository.countByCourseInstructorIdAndProgressStatus(
                instructorId, ProgressStatus.IN_PROGRESS);

        return new DashboardSummaryResponse(totalLearners, publishedCourses, completionsThisMonth, inProgressLearners);
    }

    @Transactional(readOnly = true)
    public List<CourseEnrollmentCountResponse> getEnrollmentsByCourse(Long instructorId) {
        return enrollmentRepository.countEnrollmentsGroupedByCourse(instructorId)
                .stream()
                .map(row -> new CourseEnrollmentCountResponse(
                        (Long) row[0],
                        (String) row[1],
                        ((Number) row[2]).longValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProgressBreakdownResponse getProgressBreakdown(Long instructorId) {
        long notStarted = 0;
        long inProgress = 0;
        long completed = 0;

        for (Object[] row : enrollmentRepository.countEnrollmentsGroupedByProgressStatus(instructorId)) {
            ProgressStatus status = (ProgressStatus) row[0];
            long count = ((Number) row[1]).longValue();
            switch (status) {
                case NOT_STARTED -> notStarted = count;
                case IN_PROGRESS -> inProgress = count;
                case COMPLETED -> completed = count;
            }
        }

        return new ProgressBreakdownResponse(notStarted, inProgress, completed);
    }

    @Transactional(readOnly = true)
    public List<WeeklyCompletionResponse> getCompletionsEightWeeks(Long instructorId) {
        return getCompletionsEightWeeks(instructorId, Clock.systemUTC());
    }

    List<WeeklyCompletionResponse> getCompletionsEightWeeks(Long instructorId, Clock clock) {
        LocalDate todayUtc = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        LocalDate currentWeekMonday = todayUtc.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate firstWeekMonday = currentWeekMonday.minusWeeks(7);
        Instant since = firstWeekMonday.atStartOfDay().toInstant(ZoneOffset.UTC);

        List<Instant> completionTimestamps = enrollmentRepository.findCompletedAtSince(instructorId, since);

        Map<LocalDate, Long> bucketCounts = new LinkedHashMap<>();
        for (int i = 0; i < 8; i++) {
            bucketCounts.put(firstWeekMonday.plusWeeks(i), 0L);
        }

        for (Instant ts : completionTimestamps) {
            LocalDate date = ts.atZone(ZoneOffset.UTC).toLocalDate();
            LocalDate weekMonday = date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            if (bucketCounts.containsKey(weekMonday)) {
                bucketCounts.put(weekMonday, bucketCounts.get(weekMonday) + 1);
            }
        }

        List<WeeklyCompletionResponse> result = new ArrayList<>(8);
        for (Map.Entry<LocalDate, Long> entry : bucketCounts.entrySet()) {
            LocalDate weekStart = entry.getKey();
            result.add(new WeeklyCompletionResponse(
                    weekStart.toString(),
                    weekStart.format(WEEK_LABEL_FMT),
                    entry.getValue()));
        }
        return result;
    }
}
