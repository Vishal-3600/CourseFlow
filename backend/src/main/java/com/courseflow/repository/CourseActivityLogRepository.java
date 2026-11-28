package com.courseflow.repository;

import com.courseflow.entity.CourseActivityLog;
import org.springframework.data.repository.Repository;

import java.util.List;

/**
 * Append-only repository for immutable course activity logs.
 * Intentionally extends {@link Repository} instead of JpaRepository so no update or delete methods exist.
 */
public interface CourseActivityLogRepository extends Repository<CourseActivityLog, Long> {
    CourseActivityLog save(CourseActivityLog log);
    List<CourseActivityLog> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<CourseActivityLog> findByCourseIdOrderByCreatedAtAsc(Long courseId);
}
