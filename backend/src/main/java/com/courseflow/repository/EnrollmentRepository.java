package com.courseflow.repository;

import com.courseflow.entity.Enrollment;
import com.courseflow.entity.ProgressStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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
}
