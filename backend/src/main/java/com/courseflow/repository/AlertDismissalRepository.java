package com.courseflow.repository;

import com.courseflow.entity.AlertDismissal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Optional;

public interface AlertDismissalRepository extends JpaRepository<AlertDismissal, Long> {
    boolean existsByEnrollmentIdAndInactivityPeriodLastActivityAt(Long enrollmentId, Instant lastActivityAt);
    Optional<AlertDismissal> findByEnrollmentIdAndInactivityPeriodLastActivityAt(Long enrollmentId, Instant lastActivityAt);
}
