package com.courseflow.service;

import com.courseflow.dto.ActivityLogResponse;
import com.courseflow.dto.InactiveAlertsListResponse;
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

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ActivityAndAlertServiceTest {

    @Mock private CourseActivityLogRepository activityLogRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private UserRepository userRepository;
    @Mock private AlertDismissalRepository alertDismissalRepository;

    @InjectMocks
    private ActivityService activityService;

    @InjectMocks
    private AlertService alertService;

    private User instructor;
    private User otherInstructor;
    private User enrolledLearner;
    private User unenrolledLearner;
    private Course course;
    private Clock fixedClock;
    private Instant now;

    @BeforeEach
    void setUp() {
        now = Instant.parse("2026-06-01T12:00:00Z");
        fixedClock = Clock.fixed(now, ZoneOffset.UTC);

        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        otherInstructor = new User("Dr. Jones", "jones@example.com", "hash", Role.INSTRUCTOR);
        otherInstructor.setId(9L);

        enrolledLearner = new User("Alice", "alice@example.com", "hash", Role.LEARNER);
        enrolledLearner.setId(2L);

        unenrolledLearner = new User("Bob", "bob@example.com", "hash", Role.LEARNER);
        unenrolledLearner.setId(3L);

        course = new Course(instructor, "Java Basics", "Desc", "Engineering");
        course.setId(10L);
        course.setStatus(CourseStatus.PUBLISHED);
    }

    @Test
    void addComment_byEnrolledLearner_succeeds() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentRepository.existsByLearnerIdAndCourseId(2L, 10L)).thenReturn(true);
        when(userRepository.findById(2L)).thenReturn(Optional.of(enrolledLearner));
        when(activityLogRepository.save(any(CourseActivityLog.class))).thenAnswer(inv -> inv.getArgument(0));

        ActivityLogResponse res = activityService.addComment(10L, "Great lesson!", 2L, Role.LEARNER);

        assertEquals(ActivityAction.COMMENT_ADDED, res.getAction());
        assertEquals("Great lesson!", res.getDetails());
        assertEquals("Alice", res.getActorName());
    }

    @Test
    void getCourseActivity_byUnenrolledLearner_throwsAccessDenied() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentRepository.existsByLearnerIdAndCourseId(3L, 10L)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> activityService.getCourseActivity(10L, 3L, Role.LEARNER));
    }

    @Test
    void getCourseActivity_byWrongInstructor_throwsAccessDenied() {
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));

        assertThrows(AccessDeniedException.class,
                () -> activityService.getCourseActivity(10L, 9L, Role.INSTRUCTOR));
    }

    @Test
    void inactiveAlerts_13Days_noAlert() {
        Enrollment e = buildInProgressEnrollment(50L, now.minus(13, ChronoUnit.DAYS));
        when(enrollmentRepository.findInactiveByInstructor(eq(1L), any())).thenReturn(List.of(e));

        InactiveAlertsListResponse res = alertService.getInactiveAlerts(1L, fixedClock);
        assertEquals(0, res.getActiveCount());
    }

    @Test
    void inactiveAlerts_exactly14Days_noAlert() {
        Enrollment e = buildInProgressEnrollment(50L, now.minus(14, ChronoUnit.DAYS));
        when(enrollmentRepository.findInactiveByInstructor(eq(1L), any())).thenReturn(List.of(e));

        InactiveAlertsListResponse res = alertService.getInactiveAlerts(1L, fixedClock);
        assertEquals(0, res.getActiveCount());
    }

    @Test
    void inactiveAlerts_15Days_qualifies() {
        Instant oldActivity = now.minus(15, ChronoUnit.DAYS);
        Enrollment e = buildInProgressEnrollment(50L, oldActivity);
        when(enrollmentRepository.findInactiveByInstructor(eq(1L), any())).thenReturn(List.of(e));
        when(alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(50L, oldActivity))
                .thenReturn(false);

        InactiveAlertsListResponse res = alertService.getInactiveAlerts(1L, fixedClock);
        assertEquals(1, res.getActiveCount());
        assertEquals(50L, res.getAlerts().get(0).getEnrollmentId());
        assertEquals(15L, res.getAlerts().get(0).getDaysInactive());
    }

    @Test
    void dismissAlert_thenNewActivityAndLaterInactivity_reappears() {
        Instant firstActivity = now.minus(15, ChronoUnit.DAYS);
        Enrollment e = buildInProgressEnrollment(50L, firstActivity);

        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(e));
        when(userRepository.findById(1L)).thenReturn(Optional.of(instructor));
        when(alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(50L, firstActivity))
                .thenReturn(false);

        // Dismiss first period
        alertService.dismissAlert(50L, 1L, fixedClock);
        verify(alertDismissalRepository).save(any(AlertDismissal.class));

        // Now dismissed for firstActivity
        when(alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(50L, firstActivity))
                .thenReturn(true);
        when(enrollmentRepository.findInactiveByInstructor(eq(1L), any())).thenReturn(List.of(e));
        assertEquals(0, alertService.getInactiveAlerts(1L, fixedClock).getActiveCount());

        // Learner re-engages at `now`, updating lastActivityAt; then 15 days later at `laterClock`
        e.setLastActivityAt(now);
        Clock laterClock = Clock.fixed(now.plus(15, ChronoUnit.DAYS), ZoneOffset.UTC);
        when(alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(50L, now))
                .thenReturn(false);

        InactiveAlertsListResponse laterAlerts = alertService.getInactiveAlerts(1L, laterClock);
        assertEquals(1, laterAlerts.getActiveCount());
    }

    @Test
    void dismissAlert_wrongInstructor_throwsNotFound() {
        Enrollment e = buildInProgressEnrollment(50L, now.minus(15, ChronoUnit.DAYS));
        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(e));

        assertThrows(ResourceNotFoundException.class,
                () -> alertService.dismissAlert(50L, 9L, fixedClock));
    }

    @Test
    void dismissAlert_notYetInactive_throwsBusinessRule() {
        Enrollment e = buildInProgressEnrollment(50L, now.minus(14, ChronoUnit.DAYS));
        when(enrollmentRepository.findById(50L)).thenReturn(Optional.of(e));

        assertThrows(BusinessRuleException.class,
                () -> alertService.dismissAlert(50L, 1L, fixedClock));
    }

    private Enrollment buildInProgressEnrollment(Long id, Instant lastActivityAt) {
        Enrollment e = new Enrollment(enrolledLearner, course);
        e.setId(id);
        e.setProgressStatus(ProgressStatus.IN_PROGRESS);
        e.setEnrolledAt(lastActivityAt.minus(2, ChronoUnit.DAYS));
        e.setStartedAt(lastActivityAt.minus(1, ChronoUnit.DAYS));
        e.setLastActivityAt(lastActivityAt);
        return e;
    }
}
