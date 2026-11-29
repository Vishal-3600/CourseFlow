package com.courseflow.repository;

import com.courseflow.entity.AssignmentSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssignmentSubmissionRepository extends JpaRepository<AssignmentSubmission, Long> {
    Optional<AssignmentSubmission> findByEnrollmentIdAndLessonId(Long enrollmentId, Long lessonId);
    List<AssignmentSubmission> findByEnrollmentId(Long enrollmentId);
    List<AssignmentSubmission> findByLessonIdOrderBySubmittedAtDesc(Long lessonId);
}
