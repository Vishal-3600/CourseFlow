package com.courseflow.repository;

import com.courseflow.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    Optional<LessonProgress> findByEnrollmentIdAndLessonId(Long enrollmentId, Long lessonId);
    List<LessonProgress> findByEnrollmentId(Long enrollmentId);
    long countByEnrollmentIdAndLessonDeletedAtIsNullAndCompletedAtIsNotNull(Long enrollmentId);

    @Query("SELECT lp.enrollment.id, COUNT(lp) FROM LessonProgress lp WHERE lp.enrollment.id IN :enrollmentIds AND lp.lesson.deletedAt IS NULL AND lp.completedAt IS NOT NULL GROUP BY lp.enrollment.id")
    List<Object[]> countCompletedLessonsByEnrollmentIds(@Param("enrollmentIds") List<Long> enrollmentIds);
}
