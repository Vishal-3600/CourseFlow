package com.courseflow.repository;

import com.courseflow.entity.Enrollment;
import com.courseflow.entity.ProgressStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    Optional<Enrollment> findByLearnerIdAndCourseId(Long learnerId, Long courseId);
    boolean existsByLearnerIdAndCourseId(Long learnerId, Long courseId);
    List<Enrollment> findByLearnerIdOrderByEnrolledAtDesc(Long learnerId);
    List<Enrollment> findByCourseIdOrderByEnrolledAtAsc(Long courseId);
    long countByCourseId(Long courseId);
    long countByCourseInstructorIdAndProgressStatus(Long instructorId, ProgressStatus progressStatus);

    @Query("SELECT e.course.id, COUNT(e) FROM Enrollment e WHERE e.course.id IN :courseIds GROUP BY e.course.id")
    List<Object[]> countEnrollmentsByCourseIds(@Param("courseIds") List<Long> courseIds);

    @Query("SELECT COUNT(e) FROM Enrollment e WHERE e.course.instructor.id = :instructorId AND e.completedAt >= :start AND e.completedAt < :end")
    long countCompletionsBetween(@Param("instructorId") Long instructorId,
                                 @Param("start") Instant start,
                                 @Param("end") Instant end);

    @Query("SELECT c.id, c.title, COUNT(e) FROM Course c LEFT JOIN Enrollment e ON e.course.id = c.id WHERE c.instructor.id = :instructorId GROUP BY c.id, c.title ORDER BY COUNT(e) DESC")
    List<Object[]> countEnrollmentsGroupedByCourse(@Param("instructorId") Long instructorId);

    @Query("SELECT e.progressStatus, COUNT(e) FROM Enrollment e WHERE e.course.instructor.id = :instructorId GROUP BY e.progressStatus")
    List<Object[]> countEnrollmentsGroupedByProgressStatus(@Param("instructorId") Long instructorId);

    @Query("SELECT e.completedAt FROM Enrollment e WHERE e.course.instructor.id = :instructorId AND e.completedAt IS NOT NULL AND e.completedAt >= :since")
    List<Instant> findCompletedAtSince(@Param("instructorId") Long instructorId, @Param("since") Instant since);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.learner JOIN FETCH e.course WHERE e.course.instructor.id = :instructorId AND e.progressStatus = com.courseflow.entity.ProgressStatus.IN_PROGRESS AND e.lastActivityAt IS NOT NULL AND e.lastActivityAt < :cutoff ORDER BY e.lastActivityAt ASC")
    List<Enrollment> findInactiveByInstructor(@Param("instructorId") Long instructorId, @Param("cutoff") Instant cutoff);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.learner JOIN FETCH e.course WHERE e.course.instructor.id = :instructorId ORDER BY e.enrolledAt DESC")
    List<Enrollment> findByCourseInstructorIdWithDetails(@Param("instructorId") Long instructorId);

    long countByProgressStatus(ProgressStatus progressStatus);

    @Query("SELECT c.id, c.title, COUNT(e) FROM Course c LEFT JOIN Enrollment e ON e.course.id = c.id GROUP BY c.id, c.title ORDER BY COUNT(e) DESC")
    List<Object[]> countAllEnrollmentsGroupedByCourse();
}
