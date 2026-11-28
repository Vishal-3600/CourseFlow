package com.courseflow.repository;

import com.courseflow.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {
    List<Lesson> findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(Long courseId);
    Optional<Lesson> findByIdAndDeletedAtIsNull(Long id);
    long countByCourseIdAndDeletedAtIsNull(Long courseId);

    @Query("SELECT l.course.id, COUNT(l) FROM Lesson l WHERE l.course.id IN :courseIds AND l.deletedAt IS NULL GROUP BY l.course.id")
    List<Object[]> countActiveLessonsByCourseIds(@Param("courseIds") List<Long> courseIds);
}
