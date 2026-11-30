package com.courseflow.service;

import com.courseflow.dto.CourseEnrollmentCountResponse;
import com.courseflow.dto.DashboardSummaryResponse;
import com.courseflow.dto.LearnerPulseResponse;
import com.courseflow.dto.ProgressBreakdownResponse;
import com.courseflow.dto.WeeklyCompletionResponse;
import com.courseflow.entity.CourseStatus;
import com.courseflow.entity.Enrollment;
import com.courseflow.entity.ProgressStatus;
import com.courseflow.entity.Role;
import com.courseflow.repository.CourseRepository;
import com.courseflow.repository.EnrollmentRepository;
import com.courseflow.repository.LessonProgressRepository;
import com.courseflow.repository.LessonRepository;
import com.courseflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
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
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository lessonProgressRepository;

    public DashboardService(UserRepository userRepository,
                            CourseRepository courseRepository,
                            EnrollmentRepository enrollmentRepository,
                            LessonRepository lessonRepository,
                            LessonProgressRepository lessonProgressRepository) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
        this.lessonProgressRepository = lessonProgressRepository;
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

    @Transactional(readOnly = true)
    public LearnerPulseResponse getLearnerPulse(Long instructorId) {
        return getLearnerPulse(instructorId, Clock.systemUTC());
    }

    LearnerPulseResponse getLearnerPulse(Long instructorId, Clock clock) {
        Instant now = Instant.now(clock);
        Instant quietCutoff = now.minus(AlertService.INACTIVITY_THRESHOLD_DAYS, ChronoUnit.DAYS);

        List<Enrollment> enrollments = enrollmentRepository.findByCourseInstructorIdWithDetails(instructorId);
        if (enrollments.isEmpty()) {
            return new LearnerPulseResponse(0, 0, 0, 0, 0, List.of(), List.of());
        }

        List<Long> courseIds = enrollments.stream()
                .map(e -> e.getCourse().getId())
                .distinct()
                .toList();
        List<Long> enrollmentIds = enrollments.stream()
                .map(Enrollment::getId)
                .toList();

        Map<Long, Long> totalLessonsByCourse = new HashMap<>();
        for (Object[] row : lessonRepository.countActiveLessonsByCourseIds(courseIds)) {
            totalLessonsByCourse.put((Long) row[0], ((Number) row[1]).longValue());
        }

        Map<Long, Long> completedLessonsByEnrollment = new HashMap<>();
        for (Object[] row : lessonProgressRepository.countCompletedLessonsByEnrollmentIds(enrollmentIds)) {
            completedLessonsByEnrollment.put((Long) row[0], ((Number) row[1]).longValue());
        }

        long finishedCount = 0;
        long partwayCount = 0;
        long quietCount = 0;
        long notStartedCount = 0;

        Map<Long, long[]> perCourseCounts = new LinkedHashMap<>();
        Map<Long, String> courseTitles = new HashMap<>();
        Map<Long, CourseStatus> courseStatuses = new HashMap<>();
        List<LearnerPulseResponse.LearnerPulseItem> items = new ArrayList<>(enrollments.size());

        for (Enrollment e : enrollments) {
            Long cId = e.getCourse().getId();
            courseTitles.putIfAbsent(cId, e.getCourse().getTitle());
            courseStatuses.putIfAbsent(cId, e.getCourse().getStatus());
            long[] counts = perCourseCounts.computeIfAbsent(cId, k -> new long[5]); // total, fin, part, quiet, notStarted

            long totalLessons = totalLessonsByCourse.getOrDefault(cId, 0L);
            long completedLessons = completedLessonsByEnrollment.getOrDefault(e.getId(), 0L);
            int percent = totalLessons == 0 ? 0
                    : (int) Math.min(100, Math.round((completedLessons * 100.0) / totalLessons));

            LearnerPulseResponse.PulseCategory category;
            long daysQuiet = 0;
            if (e.getProgressStatus() == ProgressStatus.COMPLETED) {
                category = LearnerPulseResponse.PulseCategory.FINISHED;
                finishedCount++;
                counts[1]++;
            } else if (e.getProgressStatus() == ProgressStatus.IN_PROGRESS) {
                if (e.getLastActivityAt() != null && e.getLastActivityAt().isBefore(quietCutoff)) {
                    category = LearnerPulseResponse.PulseCategory.QUIET;
                    daysQuiet = Duration.between(e.getLastActivityAt(), now).toDays();
                    quietCount++;
                    counts[3]++;
                } else {
                    category = LearnerPulseResponse.PulseCategory.PARTWAY;
                    partwayCount++;
                    counts[2]++;
                }
            } else {
                category = LearnerPulseResponse.PulseCategory.NOT_STARTED;
                notStartedCount++;
                counts[4]++;
            }
            counts[0]++;

            items.add(new LearnerPulseResponse.LearnerPulseItem(
                    e.getId(),
                    cId,
                    e.getCourse().getTitle(),
                    e.getLearner().getId(),
                    e.getLearner().getName(),
                    e.getLearner().getEmail(),
                    e.getProgressStatus(),
                    category,
                    completedLessons,
                    totalLessons,
                    percent,
                    e.getLastActivityAt(),
                    e.getCompletedAt(),
                    e.getEnrolledAt(),
                    daysQuiet
            ));
        }

        List<LearnerPulseResponse.CoursePulseSummary> courseSummaries = new ArrayList<>(perCourseCounts.size());
        for (Map.Entry<Long, long[]> entry : perCourseCounts.entrySet()) {
            Long cId = entry.getKey();
            long[] c = entry.getValue();
            courseSummaries.add(new LearnerPulseResponse.CoursePulseSummary(
                    cId,
                    courseTitles.get(cId),
                    courseStatuses.get(cId),
                    c[0], c[1], c[2], c[3], c[4]
            ));
        }

        return new LearnerPulseResponse(
                enrollments.size(),
                finishedCount,
                partwayCount,
                quietCount,
                notStartedCount,
                courseSummaries,
                items
        );
    }
}
