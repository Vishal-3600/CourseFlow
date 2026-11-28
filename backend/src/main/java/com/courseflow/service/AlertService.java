package com.courseflow.service;

import com.courseflow.dto.InactiveAlertResponse;
import com.courseflow.dto.InactiveAlertsListResponse;
import com.courseflow.entity.AlertDismissal;
import com.courseflow.entity.Enrollment;
import com.courseflow.entity.ProgressStatus;
import com.courseflow.entity.User;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.AlertDismissalRepository;
import com.courseflow.repository.EnrollmentRepository;
import com.courseflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class AlertService {

    static final long INACTIVITY_THRESHOLD_DAYS = 14;

    private final EnrollmentRepository enrollmentRepository;
    private final AlertDismissalRepository alertDismissalRepository;
    private final UserRepository userRepository;

    public AlertService(EnrollmentRepository enrollmentRepository,
                        AlertDismissalRepository alertDismissalRepository,
                        UserRepository userRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.alertDismissalRepository = alertDismissalRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public InactiveAlertsListResponse getInactiveAlerts(Long instructorId) {
        return getInactiveAlerts(instructorId, Clock.systemUTC());
    }

    InactiveAlertsListResponse getInactiveAlerts(Long instructorId, Clock clock) {
        Instant now = Instant.now(clock);
        Instant cutoff = now.minus(INACTIVITY_THRESHOLD_DAYS, ChronoUnit.DAYS);

        List<Enrollment> candidates = enrollmentRepository.findInactiveByInstructor(instructorId, cutoff);

        List<InactiveAlertResponse> alerts = candidates.stream()
                .filter(e -> e.getProgressStatus() == ProgressStatus.IN_PROGRESS)
                .filter(e -> e.getLastActivityAt() != null && e.getLastActivityAt().isBefore(cutoff))
                .filter(e -> !alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(
                        e.getId(), e.getLastActivityAt()))
                .map(e -> new InactiveAlertResponse(
                        e.getId(),
                        e.getCourse().getId(),
                        e.getCourse().getTitle(),
                        e.getLearner().getId(),
                        e.getLearner().getName(),
                        e.getLearner().getEmail(),
                        e.getLastActivityAt(),
                        Duration.between(e.getLastActivityAt(), now).toDays()
                ))
                .toList();

        return new InactiveAlertsListResponse(alerts);
    }

    @Transactional
    public void dismissAlert(Long enrollmentId, Long instructorId) {
        dismissAlert(enrollmentId, instructorId, Clock.systemUTC());
    }

    void dismissAlert(Long enrollmentId, Long instructorId, Clock clock) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found."));

        if (!enrollment.getCourse().getInstructor().getId().equals(instructorId)) {
            throw new ResourceNotFoundException("Enrollment not found or you are not the course owner.");
        }

        Instant cutoff = Instant.now(clock).minus(INACTIVITY_THRESHOLD_DAYS, ChronoUnit.DAYS);
        if (enrollment.getProgressStatus() != ProgressStatus.IN_PROGRESS
                || enrollment.getLastActivityAt() == null
                || !enrollment.getLastActivityAt().isBefore(cutoff)) {
            throw new BusinessRuleException("This enrollment does not currently qualify for an inactivity alert.");
        }

        if (alertDismissalRepository.existsByEnrollmentIdAndInactivityPeriodLastActivityAt(
                enrollmentId, enrollment.getLastActivityAt())) {
            return; // already dismissed for this inactivity period
        }

        User instructor = userRepository.findById(instructorId)
                .orElseThrow(() -> new ResourceNotFoundException("Instructor not found."));

        alertDismissalRepository.save(new AlertDismissal(
                enrollment,
                enrollment.getLastActivityAt(),
                instructor
        ));
    }
}
